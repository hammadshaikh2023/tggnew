import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Square,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Award,
  Plus,
  Target,
  Users,
} from 'lucide-react';
import { SafetyDrill } from '../../../types/safety';
import { drillService } from '../../../services/safety/drillService';
import { UserSession } from '../../../types/auth';

interface ActiveDrillStopwatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  drill: SafetyDrill;
  onSuccess: () => void;
  session: UserSession;
}

export const ActiveDrillStopwatchModal: React.FC<ActiveDrillStopwatchModalProps> = ({
  isOpen,
  onClose,
  drill,
  onSuccess,
  session,
}) => {
  const [isRunning, setIsRunning] = useState(drill.status === 'IN_PROGRESS');
  const [elapsedSeconds, setElapsedSeconds] = useState(
    drill.actualEvacuationTimeSeconds || 0
  );
  const [observationText, setObservationText] = useState('');
  const [observationLocation, setObservationLocation] = useState('Stairwell B');
  const [isFlaggedRisk, setIsFlaggedRisk] = useState(false);
  const [participantsCount, setParticipantsCount] = useState(drill.participantsSummary?.studentsExpected || 850);
  const [drillRating, setDrillRating] = useState<'EXCELLENT' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT' | 'UNSATISFACTORY'>('SATISFACTORY');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [showCompletionForm, setShowCompletionForm] = useState(false);
  const [correctiveTitle, setCorrectiveTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning]);

  if (!isOpen) return null;

  const targetSecs = drill.targetEvacuationTimeSeconds || 180;

  const handleStart = () => {
    drillService.startDrill(drill.id, session);
    setIsRunning(true);
  };

  const handleStop = () => {
    setIsRunning(false);
    setShowCompletionForm(true);
    // Auto-suggest rating based on target
    if (elapsedSeconds <= targetSecs * 0.85) {
      setDrillRating('EXCELLENT');
    } else if (elapsedSeconds <= targetSecs) {
      setDrillRating('SATISFACTORY');
    } else if (elapsedSeconds <= targetSecs * 1.25) {
      setDrillRating('NEEDS_IMPROVEMENT');
    } else {
      setDrillRating('UNSATISFACTORY');
    }
  };

  const handleAddObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!observationText.trim()) return;

    drillService.addObservation(
      drill.id,
      {
        category: isFlaggedRisk ? 'PROCEDURE_COMPLIANCE' : 'ASSEMBLY_CONDUCT',
        description: `[${observationLocation}] ${observationText.trim()}`,
        severity: isFlaggedRisk ? 'CRITICAL' : 'INFO',
      },
      session
    );

    setObservationText('');
    setIsFlaggedRisk(false);
  };

  const handleFinalize = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newActions = [];
      if (correctiveTitle.trim()) {
        const d = new Date();
        d.setDate(d.getDate() + 14);
        newActions.push({
          title: correctiveTitle.trim(),
          description: `Identified during drill ${drill.drillNumber}: ${summaryNotes || 'Corrective remediation needed'}`,
          priority: 'HIGH' as const,
          assignedToName: 'Campus Facilities / Safety Lead',
          dueDate: d.toISOString().split('T')[0],
        });
      }

      drillService.completeDrill(
        drill.id,
        {
          actualEvacuationSeconds: elapsedSeconds,
          participantsCount: Number(participantsCount) || 800,
          rating: drillRating,
          summaryNotes: summaryNotes || `Drill completed in ${elapsedSeconds} seconds. Target was ${targetSecs}s.`,
          newCorrectiveActions: newActions,
        },
        session
      );

      onSuccess();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Emergency Drill Command Console</h2>
              <p className="text-xs text-slate-400">
                {drill.drillNumber} • {drill.title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stopwatch Bar */}
        <div className="p-6 bg-slate-950 text-white flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-800">
          <div>
            <span className="text-xs text-slate-400 uppercase tracking-widest font-semibold block mb-1">
              Active Evacuation Elapsed Time
            </span>
            <div className="text-5xl font-mono font-black text-emerald-400 tracking-wider">
              {formatTime(elapsedSeconds)}
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
              <Target className="w-3.5 h-3.5 text-indigo-400" />
              Target Benchmark: {Math.floor(drill.targetEvacuationSeconds / 60)}m {drill.targetEvacuationSeconds % 60}s ({drill.targetEvacuationSeconds}s)
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isRunning && elapsedSeconds === 0 ? (
              <button
                type="button"
                onClick={handleStart}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 text-sm transition-all"
              >
                <Play className="w-5 h-5 fill-current" />
                Sound Alarm & Start
              </button>
            ) : isRunning ? (
              <button
                type="button"
                onClick={handleStop}
                className="px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 text-sm transition-all"
              >
                <Square className="w-5 h-5 fill-current" />
                Stop & All Accounted
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowCompletionForm(true)}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-xs"
              >
                Finalize Record
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {!showCompletionForm ? (
            <>
              {/* Add Observation */}
              <form onSubmit={handleAddObservation} className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Log Real-Time Marshal Observation
                  </span>
                  <label className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isFlaggedRisk}
                      onChange={(e) => setIsFlaggedRisk(e.target.checked)}
                      className="rounded text-rose-600 focus:ring-rose-500"
                    />
                    Flag as Safety Hazard / Bottleneck
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={observationLocation}
                    onChange={(e) => setObservationLocation(e.target.value)}
                    placeholder="Location / Zone"
                    className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <input
                    type="text"
                    value={observationText}
                    onChange={(e) => setObservationText(e.target.value)}
                    placeholder="e.g. Exit door 2-B opened smoothly; zero crowding"
                    className="sm:col-span-2 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Record Note
                  </button>
                </div>
              </form>

              {/* Existing Observations */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Drill Timeline Observations ({drill.observations.length})
                </h4>
                {drill.observations.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No observations logged yet.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {drill.observations.map((obs) => (
                      <div
                        key={obs.id}
                        className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                          obs.isFlaggedRisk
                            ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200'
                            : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {obs.isFlaggedRisk ? (
                          <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold">{obs.location}</span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(obs.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </span>
                          </div>
                          <p className="mt-0.5">{obs.observation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Completion Form */
            <form onSubmit={handleFinalize} className="space-y-4">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-lg flex items-center gap-3">
                <Award className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div className="text-xs text-indigo-900 dark:text-indigo-200">
                  <span className="font-bold">Evacuation Halted at {formatTime(elapsedSeconds)} ({elapsedSeconds} seconds).</span>
                  <br />
                  Complete the certified post-drill evaluation and corrective plan below.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Participants Mustered *
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="number"
                      required
                      value={participantsCount}
                      onChange={(e) => setParticipantsCount(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Exercise Official Performance Rating *
                  </label>
                  <select
                    value={drillRating}
                    onChange={(e) => setDrillRating(e.target.value as 'EXCELLENT' | 'SATISFACTORY' | 'NEEDS_IMPROVEMENT' | 'UNSATISFACTORY')}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  >
                    <option value="EXCELLENT">EXCELLENT (Exceeded Target & Zero Anomalies)</option>
                    <option value="SATISFACTORY">SATISFACTORY (Met Compliance Benchmark)</option>
                    <option value="NEEDS_IMPROVEMENT">NEEDS IMPROVEMENT (Minor Bottlenecks)</option>
                    <option value="UNSATISFACTORY">UNSATISFACTORY (Exceeded Benchmark / Failures)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Post-Exercise Summary & Findings
                </label>
                <textarea
                  rows={2}
                  value={summaryNotes}
                  onChange={(e) => setSummaryNotes(e.target.value)}
                  placeholder="Summary of student behavior, teacher muster reporting speed, and perimeter security performance..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Generate Corrective Action Plan (CAP) Item (Optional)
                </label>
                <input
                  type="text"
                  value={correctiveTitle}
                  onChange={(e) => setCorrectiveTitle(e.target.value)}
                  placeholder="e.g. Repair magnetic latch on Gymnasium emergency double exit"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCompletionForm(false)}
                  className="px-4 py-2 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Back to Stopwatch
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-md transition-colors"
                >
                  {submitting ? 'Certifying...' : 'Certify & Complete Drill'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  Target,
  Shield,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { SafetyDrillType } from '../../../types/safety';
import { drillService } from '../../../services/safety/drillService';
import { UserSession } from '../../../types/auth';

interface ScheduleDrillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const ScheduleDrillModal: React.FC<ScheduleDrillModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<SafetyDrillType>('FIRE_EVACUATION');
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [scheduledStartTime, setScheduledStartTime] = useState('10:00');
  const [targetSeconds, setTargetSeconds] = useState(240);
  const [coordinatorName, setCoordinatorName] = useState(session.name || 'Safety Coordinator');
  const [objectives, setObjectives] = useState(
    'Verify primary stairwell clearance rates, classroom teacher muster reports, and PA system audibility across all floors.'
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !scheduledDate) {
      setError('Please provide drill title and scheduled date.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      drillService.scheduleDrill(
        {
          campusId: session.campusId || 'campus-main',
          title: title.trim(),
          type,
          scheduledDate,
          scheduledStartTime,
          targetEvacuationSeconds: Number(targetSeconds) || 240,
          coordinatorId: session.userId,
          coordinatorName: coordinatorName.trim(),
          assignedZones: ['zone-1', 'zone-2', 'zone-3', 'zone-4'],
          assignedAssemblyPoints: ['ap-1', 'ap-2', 'ap-3'],
          objectives: objectives.split('\n').filter((o) => o.trim().length > 0),
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to schedule drill.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-700 to-blue-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <Target className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Schedule Campus Emergency Drill</h2>
              <p className="text-xs text-indigo-100">
                Plan regulatory fire, evacuation, earthquake, or shelter-in-place exercises
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Drill Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q4 Mandatory Whole-Campus Evacuation Exercise"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Exercise Type *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as SafetyDrillType)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="FIRE_EVACUATION">Fire Evacuation Drill</option>
                <option value="EARTHQUAKE_DROP_COVER_HOLD">Earthquake (Drop, Cover & Hold)</option>
                <option value="LOCKDOWN">Lockdown / Active Shelter</option>
                <option value="SHELTER_IN_PLACE">Severe Weather Shelter-in-Place</option>
                <option value="HAZMAT_CONTAINMENT">Hazardous Material Incident Drill</option>
                <option value="MEDICAL_SURGE">Medical Mass Casualty Simulation</option>
                <option value="REUNIFICATION_SIMULATION">Parent Reunification Exercise</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Evacuation Benchmark
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  min={60}
                  max={1200}
                  step={15}
                  value={targetSeconds}
                  onChange={(e) => setTargetSeconds(Number(e.target.value))}
                  className="w-full pl-9 pr-14 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-mono">
                  {Math.floor(targetSeconds / 60)}m {targetSeconds % 60}s
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Scheduled Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Scheduled Start Time
              </label>
              <input
                type="time"
                value={scheduledStartTime}
                onChange={(e) => setScheduledStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Lead Safety Coordinator *
            </label>
            <input
              type="text"
              required
              value={coordinatorName}
              onChange={(e) => setCoordinatorName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Exercise Objectives & Evaluation Criteria
            </label>
            <textarea
              rows={3}
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
              placeholder="List specific evaluation points..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-md transition-colors"
            >
              {submitting ? 'Scheduling...' : 'Confirm Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

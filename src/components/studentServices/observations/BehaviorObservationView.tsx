import React, { useState, useEffect } from 'react';
import { Sparkles, Plus, Search, Calendar, User, CheckCircle2, MessageSquare } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentBehaviorObservation } from '../../../types/studentServices';
import { studentObservationService } from '../../../services/studentServices/studentObservationService';
import { studentService } from '../../../services/students/studentService';

interface BehaviorObservationViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const BehaviorObservationView: React.FC<BehaviorObservationViewProps> = ({
  session,
  campusId,
}) => {
  const [observations, setObservations] = useState<StudentBehaviorObservation[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New observation state
  const availableStudents = studentService.getStudents({
    campusId: campusId === 'all' ? undefined : campusId,
  }).students;
  const [selectedStudentId, setSelectedStudentId] = useState(availableStudents[0]?.id || '');
  const [context, setContext] = useState<StudentBehaviorObservation['context']>('CLASSROOM_INSTRUCTION');
  const [tone, setTone] = useState<StudentBehaviorObservation['tone']>('POSITIVE_PROGRESS');
  const [observedBehavior, setObservedBehavior] = useState('');
  const [recommendedFollowUp, setRecommendedFollowUp] = useState('');

  const loadData = () => {
    setObservations(
      studentObservationService.getObservations({
        organizationId: session?.organizationId,
        campusId: campusId === 'all' ? undefined : campusId,
      })
    );
  };

  useEffect(() => {
    loadData();
    const unsub = studentObservationService.subscribe(loadData);
    return unsub;
  }, [campusId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!observedBehavior.trim()) return;

    const student = availableStudents.find((s) => s.id === selectedStudentId) || availableStudents[0];
    if (!student) return;

    studentObservationService.recordObservation(
      {
        organizationId: student.organizationId,
        campusId: student.campusId,
        studentId: student.id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toTimeString().substring(0, 5),
        observerUserId: session?.userId || 'usr_staff',
        observerUserName: session?.fullName || 'Staff Member',
        observerRole: session?.activeRole || 'teacher',
        context,
        observedBehavior: observedBehavior.trim(),
        tone,
        recommendedFollowUp: recommendedFollowUp.trim() || 'Continue regular classroom monitoring.',
      },
      session
    );

    setObservedBehavior('');
    setRecommendedFollowUp('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Behavior & Engagement Observations</h3>
          <p className="text-xs text-slate-500">Neutral, observable behavioral progress and constructive classroom observations</p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Record Observation
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {observations.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">No observations recorded yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {observations.map((obs) => (
              <div key={obs.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-slate-50/50 transition">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{obs.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({obs.admissionNumber})</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        obs.tone === 'POSITIVE_PROGRESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : obs.tone === 'GROWTH_CONCERN'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {obs.tone.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      · Context: {obs.context.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-slate-800 leading-relaxed font-medium">{obs.observedBehavior}</p>
                  {obs.recommendedFollowUp && (
                    <p className="text-slate-500 text-[11px]">
                      <strong>Follow-up Recommendation:</strong> {obs.recommendedFollowUp}
                    </p>
                  )}
                  <div className="text-[11px] text-slate-400 flex items-center gap-4 pt-1">
                    <span>Observer: {obs.observerUserName} ({obs.observerRole})</span>
                    <span>Date: {obs.date} at {obs.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Record Observation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Record Student Observation</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs text-slate-700">
              <div>
                <label className="block font-semibold mb-1">Student</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNumber}) · {s.gradeLevel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Context</label>
                  <select
                    value={context}
                    onChange={(e) => setContext(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  >
                    <option value="CLASSROOM_INSTRUCTION">Classroom Instruction</option>
                    <option value="GROUP_COLLABORATION">Group Collaboration</option>
                    <option value="RECESS_FREE_TIME">Recess / Free Time</option>
                    <option value="EXAMINATION_ASSESSMENT">Assessment</option>
                    <option value="CAFETERIA_LUNCH">Cafeteria / Lunch</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Tone</label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  >
                    <option value="POSITIVE_PROGRESS">Positive Progress</option>
                    <option value="GROWTH_CONCERN">Growth Concern</option>
                    <option value="CONSTRUCTIVE">Constructive</option>
                    <option value="DISENGAGEMENT">Disengagement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Observable Event Description</label>
                <textarea
                  value={observedBehavior}
                  onChange={(e) => setObservedBehavior(e.target.value)}
                  placeholder="Record factually observable events without psychological assumptions..."
                  rows={3}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Recommended Follow-up</label>
                <input
                  type="text"
                  value={recommendedFollowUp}
                  onChange={(e) => setRecommendedFollowUp(e.target.value)}
                  placeholder="e.g. Discuss at weekly team check-in, commend student"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-slate-900 text-white rounded-xl font-bold"
                >
                  Save Observation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

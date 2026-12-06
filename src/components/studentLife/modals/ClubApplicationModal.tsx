import React, { useState } from 'react';
import { X, Users, Send } from 'lucide-react';
import { StudentClub } from '../../../types/studentLife';
import { studentClubService } from '../../../services/studentLife/studentClubService';
import { studentService } from '../../../services/students/studentService';
import { UserSession } from '../../../types/auth';

interface ClubApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplied: () => void;
  clubs: StudentClub[];
  preselectedClubId?: string;
  session?: UserSession | null;
}

export const ClubApplicationModal: React.FC<ClubApplicationModalProps> = ({
  isOpen,
  onClose,
  onApplied,
  clubs,
  preselectedClubId,
  session,
}) => {
  const [selectedClubId, setSelectedClubId] = useState(preselectedClubId || clubs[0]?.id || '');
  const [selectedStudentId, setSelectedStudentId] = useState('std_001');
  const [statement, setStatement] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const allStudents = studentService.getAllStudents();
  const selectedClub = clubs.find((c) => c.id === selectedClubId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedClubId) {
      setError('Please select a club to join.');
      return;
    }
    if (!selectedStudentId) {
      setError('Please select a student.');
      return;
    }

    try {
      studentClubService.applyForClub(
        {
          clubId: selectedClubId,
          studentId: selectedStudentId,
          statement: statement.trim() || undefined,
        },
        session
      );
      onApplied();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit club application.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Apply for Club Membership</h2>
              <p className="text-xs text-slate-500">Submit intent statement for faculty review</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Club / Society
            </label>
            <select
              value={selectedClubId}
              onChange={(e) => setSelectedClubId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.clubName} ({c.currentMemberCount}/{c.maxCapacity} members · Fee: ${c.membershipFee})
                </option>
              ))}
            </select>
          </div>

          {selectedClub && (
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">{selectedClub.clubName}</div>
              <div>Advisor: {selectedClub.facultyAdvisorName}</div>
              <div>
                Meets: {selectedClub.meetingSchedule.recurrence} on {selectedClub.meetingSchedule.dayOfWeek}s ({selectedClub.meetingSchedule.startTime}–{selectedClub.meetingSchedule.endTime})
              </div>
              <div>Room: {selectedClub.meetingSchedule.roomOrFacility}</div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Applicant Student
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber} · {s.gradeLevel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Motivation Statement / Experience
            </label>
            <textarea
              rows={3}
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder="Describe your interest in this club, relevant experience, or project ideas..."
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Submit Application
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

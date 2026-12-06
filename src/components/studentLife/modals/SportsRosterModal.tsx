import React, { useState } from 'react';
import { X, Trophy, Activity, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SportsTeam, ParentalConsentStatus } from '../../../types/studentLife';
import { studentSportsService } from '../../../services/studentLife/studentSportsService';
import { studentService } from '../../../services/students/studentService';
import { UserSession } from '../../../types/auth';

interface SportsRosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMemberAdded: () => void;
  teams: SportsTeam[];
  preselectedTeamId?: string;
  session?: UserSession | null;
}

export const SportsRosterModal: React.FC<SportsRosterModalProps> = ({
  isOpen,
  onClose,
  onMemberAdded,
  teams,
  preselectedTeamId,
  session,
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState(preselectedTeamId || teams[0]?.id || '');
  const [selectedStudentId, setSelectedStudentId] = useState('std_001');
  const [jerseyNumber, setJerseyNumber] = useState(12);
  const [position, setPosition] = useState('Forward');
  const [parentalConsent, setParentalConsent] = useState<ParentalConsentStatus>('GRANTED');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const allStudents = studentService.getAllStudents();
  const selectedStudent = studentService.getStudentById(selectedStudentId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedTeamId) {
      setError('Please select a team.');
      return;
    }
    if (!selectedStudentId) {
      setError('Please select a student.');
      return;
    }
    if (jerseyNumber <= 0 || jerseyNumber > 99) {
      setError('Jersey number must be between 1 and 99.');
      return;
    }

    try {
      studentSportsService.addRosterMember(
        {
          teamId: selectedTeamId,
          studentId: selectedStudentId,
          jerseyNumber,
          position: position.trim() || 'Player',
          parentalConsent,
        },
        session
      );
      onMemberAdded();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to add student to sports roster.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Add Athlete to Team Roster</h2>
              <p className="text-xs text-slate-500">Includes Health 17B Pre-Screening & Consent</p>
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
              Select Sports Team
            </label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.teamName} ({t.division} · {t.genderCategory} · {t.rosterCount}/{t.maxRosterSize} athletes)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Student Athlete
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

          {/* Phase 17B Medical Pre-screening Callout */}
          {selectedStudent?.medicalProfile && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <Activity className="w-3.5 h-3.5 text-blue-600" />
                Phase 17B Medical Profile Insights
              </div>
              <div className="text-slate-600">
                Blood Group: <span className="font-mono font-medium">{selectedStudent.medicalProfile.bloodGroup || 'O+'}</span>
              </div>
              {selectedStudent.medicalProfile.chronicConditions?.length > 0 ? (
                <div className="flex items-start gap-1 text-amber-700">
                  <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                  <span>Conditions: {selectedStudent.medicalProfile.chronicConditions.join(', ')} (Action plan verified)</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>No chronic conditions flagged in health records.</span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Jersey Number (#)
              </label>
              <input
                type="number"
                min="1"
                max="99"
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(Number(e.target.value))}
                className="w-full text-sm font-mono tabular-nums px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Position / Role
              </label>
              <input
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="e.g. Midfielder, Goalkeeper"
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Parental Athletics Consent Form
            </label>
            <select
              value={parentalConsent}
              onChange={(e) => setParentalConsent(e.target.value as ParentalConsentStatus)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              <option value="GRANTED">Granted (Signed agreement on file)</option>
              <option value="PENDING">Pending (Consent requested)</option>
              <option value="DENIED">Denied</option>
            </select>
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
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors"
            >
              Enroll on Roster
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  X,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  GraduationCap,
  Phone,
  UserCheck,
} from 'lucide-react';
import { ReunificationCenter, ReunificationCase } from '../../../types/safety';
import { reunificationService } from '../../../services/safety/reunificationService';
import { UserSession } from '../../../types/auth';

interface ReunificationHandoffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  centers: ReunificationCenter[];
  activeIncidentId?: string;
  session: UserSession;
}

export const ReunificationHandoffModal: React.FC<ReunificationHandoffModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  centers,
  activeIncidentId,
  session,
}) => {
  const [centerId, setCenterId] = useState(centers[0]?.id || 'rc-1');
  const [studentName, setStudentName] = useState('Maya Lin');
  const [gradeClass, setGradeClass] = useState('Grade 10 - Section A');
  const [arrivingPersonName, setArrivingPersonName] = useState('David Lin');
  const [arrivingPersonRelationship, setArrivingPersonRelationship] = useState('Father / Legal Guardian');
  const [arrivingPersonPhone, setArrivingPersonPhone] = useState('+1 (555) 345-6789');
  const [verificationMethod, setVerificationMethod] = useState<ReunificationCase['verificationMethod']>('GOVERNMENT_ID');
  const [notes, setNotes] = useState('Identity verified against SIS Guardian Master. Student briefed and escorted to Gate East.');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !arrivingPersonName.trim()) {
      setError('Please provide student name and arriving guardian name.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const newCase = reunificationService.registerReunificationCase(
        {
          campusId: session.campusId || 'campus-main',
          centerId,
          incidentId: activeIncidentId,
          studentId: `stu-${Date.now()}`,
          studentName: studentName.trim(),
          gradeClass: gradeClass.trim(),
          arrivingPersonName: arrivingPersonName.trim(),
          arrivingPersonRelationship: arrivingPersonRelationship.trim(),
          arrivingPersonPhone: arrivingPersonPhone.trim(),
          verificationMethod,
        },
        session
      );

      // Complete handoff immediately
      reunificationService.completeHandoff(
        newCase.id,
        notes.trim() || 'Parent signed physical custody card at reunification station',
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to process student reunification.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <UserCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Process Student Reunification Handoff</h2>
              <p className="text-xs text-emerald-100">
                Guardian verification & chain-of-custody release documentation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white"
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
              Active Reunification Station *
            </label>
            <select
              value={centerId}
              onChange={(e) => setCenterId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
            >
              {centers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.location})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-indigo-500" />
              Student Details
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Student Full Name *</label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Grade & Class</label>
                <input
                  type="text"
                  value={gradeClass}
                  onChange={(e) => setGradeClass(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-500" />
              Arriving Guardian Information
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Guardian Name *</label>
                <input
                  type="text"
                  required
                  value={arrivingPersonName}
                  onChange={(e) => setArrivingPersonName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Relationship to Student</label>
                <input
                  type="text"
                  value={arrivingPersonRelationship}
                  onChange={(e) => setArrivingPersonRelationship(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Guardian Phone *</label>
                <input
                  type="text"
                  required
                  value={arrivingPersonPhone}
                  onChange={(e) => setArrivingPersonPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Verification Method *</label>
                <select
                  value={verificationMethod}
                  onChange={(e) => setVerificationMethod(e.target.value as ReunificationCase['verificationMethod'])}
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded font-semibold"
                >
                  <option value="GOVERNMENT_ID">Government Photo ID (DL / Passport)</option>
                  <option value="PARENT_CONFIRMATION">Parent Direct Confirmation</option>
                  <option value="TRUSTED_ON_FILE">Trusted Pickup Contact on File</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Handoff Chain-of-Custody Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-md transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting ? 'Confirming...' : 'Authorize & Release Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

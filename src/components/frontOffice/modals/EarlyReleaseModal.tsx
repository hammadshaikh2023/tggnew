import React, { useState } from 'react';
import {
  X,
  Clock,
  User,
  GraduationCap,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldAlert,
} from 'lucide-react';
import { EarlyReleaseReasonCategory } from '../../../types/frontOffice';
import { studentPickupService } from '../../../services/frontOffice/studentPickupService';
import { UserSession } from '../../../types/auth';

interface EarlyReleaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onSuccess: () => void;
}

export const EarlyReleaseModal: React.FC<EarlyReleaseModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [studentName, setStudentName] = useState('Maya Lin');
  const [gradeClass, setGradeClass] = useState('Grade 8-A');
  const [requestingGuardianName, setRequestingGuardianName] = useState('David Lin (Father)');
  const [pickupPersonName, setPickupPersonName] = useState('David Lin');
  const [pickupPersonRelationship, setPickupPersonRelationship] = useState('Father');
  const [pickupPersonPhone, setPickupPersonPhone] = useState('+1 (555) 301-4491');
  const [requestedTime, setRequestedTime] = useState(
    new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [reasonCategory, setReasonCategory] =
    useState<EarlyReleaseReasonCategory>('MEDICAL');
  const [reasonDetails, setReasonDetails] = useState('Specialist orthodontic appointment.');

  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!studentName.trim()) {
      setError('Please provide student name.');
      return;
    }
    if (!pickupPersonName.trim()) {
      setError('Please provide pickup person name.');
      return;
    }

    try {
      studentPickupService.requestEarlyRelease(
        {
          organizationId: session.organizationId,
          campusId: session.campusId || 'campus_tgg_main',
          campusName: 'Main Campus',
          studentId: `stu_${studentName.toLowerCase().replace(/\s+/g, '_')}`,
          studentName: studentName.trim(),
          gradeClass: gradeClass.trim(),
          requestingGuardianId: 'grd_lead',
          requestingGuardianName: requestingGuardianName.trim(),
          pickupPersonName: pickupPersonName.trim(),
          pickupPersonRelationship: pickupPersonRelationship.trim(),
          pickupPersonPhone: pickupPersonPhone.trim(),
          requestedTime,
          reasonCategory,
          reasonDetails: reasonDetails.trim() || undefined,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to request early release.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-amber-200" />
            <div>
              <h2 className="text-base font-bold">Request Early Student Release Gate Pass</h2>
              <p className="text-xs text-amber-100">
                Authorized departure pass with guardian verification and gate checkout
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-amber-200 hover:text-white hover:bg-amber-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2.5 text-rose-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Student Full Name *
              </label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Grade & Class *
              </label>
              <input
                type="text"
                required
                value={gradeClass}
                onChange={(e) => setGradeClass(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Requesting Parent / Guardian *
            </label>
            <input
              type="text"
              required
              value={requestingGuardianName}
              onChange={(e) => setRequestingGuardianName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
            />
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
              Pickup Person Details
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={pickupPersonName}
                  onChange={(e) => setPickupPersonName(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Relationship *
                </label>
                <input
                  type="text"
                  required
                  value={pickupPersonRelationship}
                  onChange={(e) => setPickupPersonRelationship(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Contact Phone *
              </label>
              <input
                type="tel"
                required
                value={pickupPersonPhone}
                onChange={(e) => setPickupPersonPhone(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason Category *
              </label>
              <select
                value={reasonCategory}
                onChange={(e) => setReasonCategory(e.target.value as EarlyReleaseReasonCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              >
                <option value="MEDICAL">Medical / Doctor Appointment</option>
                <option value="FAMILY_EMERGENCY">Family Emergency</option>
                <option value="OFFICIAL_APPOINTMENT">Official / Visa / Passport</option>
                <option value="AUTHORIZED_ACTIVITY">School Authorized Activity</option>
                <option value="TRANSPORT_CHANGE">Transport Schedule Change</option>
                <option value="OTHER">Other Reason</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Requested Departure Time *
              </label>
              <input
                type="datetime-local"
                required
                value={requestedTime}
                onChange={(e) => setRequestedTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confidential Reason Details
            </label>
            <textarea
              rows={2}
              value={reasonDetails}
              onChange={(e) => setReasonDetails(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Generate Release Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

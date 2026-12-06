import React, { useState } from 'react';
import {
  X,
  UserCheck,
  Shield,
  Calendar,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { studentPickupService } from '../../../services/frontOffice/studentPickupService';
import { UserSession } from '../../../types/auth';

interface AuthorizePickupModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onSuccess: () => void;
}

export const AuthorizePickupModal: React.FC<AuthorizePickupModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [studentName, setStudentName] = useState('');
  const [gradeClass, setGradeClass] = useState('Grade 4-B');
  const [authorizedPersonName, setAuthorizedPersonName] = useState('');
  const [relationship, setRelationship] = useState('Grandparent');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [idVerificationRequirement, setIdVerificationRequirement] = useState<
    'GOVERNMENT_ID' | 'PARENT_CONFIRMATION' | 'TRUSTED_ON_FILE'
  >('GOVERNMENT_ID');
  const [effectiveDate, setEffectiveDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [expiryDate, setExpiryDate] = useState('');
  const [pickupTimeWindow, setPickupTimeWindow] = useState('14:30 - 15:30 (After School Dismissal)');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!studentName.trim()) {
      setError('Please provide the student full name.');
      return;
    }
    if (!authorizedPersonName.trim()) {
      setError('Please provide the authorized person full name.');
      return;
    }
    if (!phone.trim()) {
      setError('Please provide a contact phone number for the authorized person.');
      return;
    }

    try {
      studentPickupService.createAuthorization(
        {
          organizationId: session.organizationId,
          campusId: session.campusId || 'campus_tgg_main',
          studentId: `stu_${studentName.toLowerCase().replace(/\s+/g, '_')}`,
          studentName: studentName.trim(),
          gradeClass: gradeClass.trim(),
          authorizedPersonName: authorizedPersonName.trim(),
          relationship: relationship.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          idVerificationRequirement,
          effectiveDate,
          expiryDate: expiryDate.trim() || undefined,
          pickupTimeWindow: pickupTimeWindow.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save authorization.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-teal-200" />
            <div>
              <h2 className="text-base font-bold">Register Authorized Pickup Person</h2>
              <p className="text-xs text-teal-100">
                Grant formal verified security authorization for child pickup
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-teal-200 hover:text-white hover:bg-teal-800 transition-colors"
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
                placeholder="e.g. Leo Harrison"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Grade / Class *
              </label>
              <input
                type="text"
                required
                value={gradeClass}
                onChange={(e) => setGradeClass(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Authorized Person Name *
              </label>
              <input
                type="text"
                required
                value={authorizedPersonName}
                onChange={(e) => setAuthorizedPersonName(e.target.value)}
                placeholder="e.g. Patricia Harrison"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Relationship to Student *
              </label>
              <input
                type="text"
                required
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="e.g. Grandmother, Nanny, Aunt"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +1 (555) 782-9901"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. patricia@example.com"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Effective Start Date *
              </label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expiry Date (Optional)
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Security ID Verification Requirement
            </label>
            <select
              value={idVerificationRequirement}
              onChange={(e) =>
                setIdVerificationRequirement(
                  e.target.value as 'GOVERNMENT_ID' | 'PARENT_CONFIRMATION' | 'TRUSTED_ON_FILE'
                )
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
            >
              <option value="GOVERNMENT_ID">Physical Government ID Required at Gate</option>
              <option value="PARENT_CONFIRMATION">Parent Phone Call Confirmation Required</option>
              <option value="TRUSTED_ON_FILE">Trusted Regular Pickup On File (Photo Verification)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes & Restrictions
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Authorized for Fridays only"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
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
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save Authorization
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

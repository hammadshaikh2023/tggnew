/**
 * The Great Garden School OS - Assessment Unlock Modal (Phase 11A)
 * Enforces administrative justification and compliance logging when unlocking a locked assessment.
 */

import React, { useState } from 'react';
import { X, Unlock, AlertTriangle, ShieldCheck } from 'lucide-react';
import { AssessmentModel } from '../../types/exam';
import { UserSession } from '../../types/auth';
import { assessmentService } from '../../services/exams/assessmentService';
import { useToast } from '../ui/Toast';

interface AssessmentUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  assessment: AssessmentModel | null;
  session: UserSession;
  onSuccess: (unlocked: AssessmentModel) => void;
}

export const AssessmentUnlockModal: React.FC<AssessmentUnlockModalProps> = ({
  isOpen,
  onClose,
  assessment,
  session,
  onSuccess,
}) => {
  const { addToast } = useToast();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !assessment) return null;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!reason.trim() || reason.trim().length < 5) {
      setError('Please provide a descriptive reason (minimum 5 characters).');
      return;
    }

    try {
      const unlocked = assessmentService.unlockAssessment(assessment.id, reason, session);
      addToast(`Assessment "${unlocked.name}" unlocked. State returned to CONFIGURING.`, 'info');
      onSuccess(unlocked);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to unlock assessment.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-700/40 rounded-lg text-white">
              <Unlock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Unlock Assessment Configuration</h2>
              <p className="text-xs text-amber-100">Audit Compliance Security Check</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-amber-200 hover:text-white rounded-lg p-1 hover:bg-amber-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleUnlock} className="p-6 space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-2">
            <div className="flex items-center space-x-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Administrative Notice</span>
            </div>
            <p>
              Assessment <strong>{assessment.name} ({assessment.code})</strong> was locked by{' '}
              <strong>{assessment.lockedByName || 'Staff'}</strong> on{' '}
              {assessment.lockedAt ? new Date(assessment.lockedAt).toLocaleString() : 'earlier'}.
            </p>
            <p>
              Unlocking this assessment returns its state to <strong>CONFIGURING</strong>, permitting changes to
              subject weights, maximum marks, and sub-components. All unlock events are permanently recorded in the
              institutional audit trail.
            </p>
          </div>

          {error && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              Justification / Reason for Unlocking <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="e.g., Academic board approved addition of Oral Viva component (10m) to English literature..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              required
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Logged by: <strong>{session.name}</strong> ({session.activeRole})
            </p>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-200 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg flex items-center space-x-2 transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Confirm Unlock</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Homework Cancellation Modal
 * Enforces mandatory cancellation reason and updates assignment status.
 */

import React, { useState } from 'react';
import { AlertTriangle, AlertCircle } from 'lucide-react';
import { HomeworkModel } from '../../types/homework';
import { UserSession } from '../../types/auth';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { homeworkService } from '../../services/homework/homeworkService';

interface HomeworkCancelModalProps {
  isOpen: boolean;
  onClose: () => void;
  homework: HomeworkModel | null;
  session: UserSession | null;
  onCancelled: (updated: HomeworkModel) => void;
}

export const HomeworkCancelModal: React.FC<HomeworkCancelModalProps> = ({
  isOpen,
  onClose,
  homework,
  session,
  onCancelled,
}) => {
  if (!homework) return null;

  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = () => {
    if (!session) return;
    if (!reason.trim()) {
      setError('A cancellation reason is required for administrative audit compliance.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = homeworkService.cancelHomework(homework.id, reason.trim(), session);
    setIsSubmitting(false);

    if (!res.success || !res.data) {
      setError(res.error || 'Failed to cancel homework assignment.');
      return;
    }

    onCancelled(res.data);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cancel Homework Assignment"
      description={`Are you sure you want to cancel "${homework.title}"?`}
      size="md"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            Keep Assignment
          </Button>
          <Button variant="destructive" size="sm" onClick={handleConfirm} disabled={isSubmitting}>
            {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs text-slate-800">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold">Cancellation Impacts:</h4>
            <p className="text-[11px] leading-relaxed">
              This action will mark the assignment as cancelled across the faculty dashboard, student portal, and parent view.
              An audit event will be permanently recorded.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Cancellation Reason (Mandatory Audit Justification)
          </label>
          <textarea
            rows={3}
            required
            className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 text-xs text-slate-800"
            placeholder="e.g. Scope merged with Unit 2 Project, or schedule adjusted due to unforeseen sports carnival..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
};

/**
 * The Great Garden School OS - Homework Due Date Extension Modal
 * Enables changing due dates with mandatory audit reason and version bump.
 */

import React, { useState } from 'react';
import { Calendar, Clock, AlertTriangle, AlertCircle } from 'lucide-react';
import { HomeworkModel } from '../../types/homework';
import { UserSession } from '../../types/auth';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { homeworkService } from '../../services/homework/homeworkService';

interface HomeworkDueDateModalProps {
  isOpen: boolean;
  onClose: () => void;
  homework: HomeworkModel | null;
  session: UserSession | null;
  onSaved: (updated: HomeworkModel) => void;
}

export const HomeworkDueDateModal: React.FC<HomeworkDueDateModalProps> = ({
  isOpen,
  onClose,
  homework,
  session,
  onSaved,
}) => {
  if (!homework) return null;

  const [newDueDate, setNewDueDate] = useState(homework.dueDate);
  const [reason, setReason] = useState('Extended deadline by 48 hours following student cohort request.');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const holidayAlert = homeworkService.checkHolidayConflict(newDueDate, homework.organizationId, homework.academicYearId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    if (!newDueDate) {
      setError('Please select a valid new due date.');
      return;
    }
    if (!reason.trim()) {
      setError('Please provide a reason for changing the assignment due date.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const res = homeworkService.changeDueDate(homework.id, newDueDate, reason.trim(), session);
    setIsSubmitting(false);

    if (!res.success || !res.data) {
      setError(res.error || 'Failed to update due date.');
      return;
    }

    onSaved(res.data);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Change Assignment Due Date"
      description={`Update submission deadline for "${homework.title}" (${homework.subjectName}).`}
      size="md"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Updating...' : 'Confirm New Due Date'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-800">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {holidayAlert.warningMessage && (
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{holidayAlert.warningMessage}</span>
          </div>
        )}

        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
          <span className="text-slate-500">Current Due Date:</span>
          <strong className="text-slate-900 font-mono text-sm">{homework.dueDate} ({homework.dueTime || '23:59'})</strong>
        </div>

        <Input
          label="New Submission Due Date"
          type="date"
          required
          value={newDueDate}
          onChange={(e) => setNewDueDate(e.target.value)}
        />

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Reason for Deadline Alteration (Mandatory Audit Log)
          </label>
          <textarea
            rows={3}
            required
            className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 text-xs text-slate-800"
            placeholder="e.g. Extended by 48 hours for additional laboratory data collection..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
};

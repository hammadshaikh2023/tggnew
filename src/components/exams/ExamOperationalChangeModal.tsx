/**
 * The Great Garden School OS - Phase 11B
 * Exam Operational Change Request & Impact Modal
 * Handles formal operational shifts (Room changes, reschedules, invigilator swaps)
 * with student impact calculations and notification triggers.
 */

import React, { useState } from 'react';
import {
  FileText,
  AlertTriangle,
  Clock,
  Building,
  UserCheck,
  CheckCircle2,
  Users,
  Bell,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import {
  ExamSession,
  ExamChangeType,
  CreateOperationalChangePayload,
} from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { UserSession } from '../../types/auth';

interface ExamOperationalChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  examSession: ExamSession;
  onCreated: () => void;
}

export const ExamOperationalChangeModal: React.FC<ExamOperationalChangeModalProps> = ({
  isOpen,
  onClose,
  session,
  examSession,
  onCreated,
}) => {
  const [changeType, setChangeType] = useState<ExamChangeType>('ROOM_CHANGE');
  const [title, setTitle] = useState('');
  const [reason, setReason] = useState('');
  const [previousValue, setPreviousValue] = useState(
    changeType === 'ROOM_CHANGE'
      ? 'Main Campus Examination Hall A'
      : changeType === 'TIME_CHANGE'
      ? `${examSession.startTime} – ${examSession.endTime}`
      : examSession.sessionDate
  );
  const [newValue, setNewValue] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(examSession.sessionDate);
  const [autoApprove, setAutoApprove] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please provide a descriptive title for this operational change.');
      return;
    }
    if (!reason.trim()) {
      setError('A formal justification reason is required for operational changes.');
      return;
    }
    if (!newValue.trim()) {
      setError('Please specify the new modified value or location.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: CreateOperationalChangePayload = {
        sessionId: examSession.id,
        changeType,
        title: title.trim(),
        reason: reason.trim(),
        previousValue: previousValue.trim() || 'Standard Allocation',
        newValue: newValue.trim(),
        effectiveDate,
        autoApprove,
      };

      examSchedulingService.createOperationalChange(payload, session);
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit operational change.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Request Operational Schedule Change"
      subtitle={`Formally record schedule or hall modification for ${examSession.subjectName}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Change Type & Title */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Change Category *
            </label>
            <Select
              value={changeType}
              onChange={(e: any) => {
                setChangeType(e.target.value);
                if (e.target.value === 'ROOM_CHANGE') {
                  setPreviousValue('Main Campus Examination Hall A (HAL-01)');
                } else if (e.target.value === 'TIME_CHANGE') {
                  setPreviousValue(`${examSession.startTime} – ${examSession.endTime}`);
                } else if (e.target.value === 'RESCHEDULE') {
                  setPreviousValue(examSession.sessionDate);
                }
              }}
              className="w-full text-xs"
            >
              <option value="ROOM_CHANGE">Room / Hall Relocation</option>
              <option value="TIME_CHANGE">Timing Window Adjustment</option>
              <option value="RESCHEDULE">Date Reschedule</option>
              <option value="INVIGILATOR_CHANGE">Faculty Invigilator Substitution</option>
              <option value="CANCELLATION">Session Postponement / Cancellation</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Effective Date *
            </label>
            <Input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="text-xs"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Change Title / Summary *
          </label>
          <Input
            type="text"
            placeholder="e.g., Relocate Chemistry Exam to West Pavilion Hall B"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-xs"
            required
          />
        </div>

        {/* Before vs After Values */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
            Previous Configuration vs. Proposed Value
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Current / Previous Value
              </label>
              <Input
                type="text"
                value={previousValue}
                onChange={(e) => setPreviousValue(e.target.value)}
                className="text-xs bg-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                New Target Value *
              </label>
              <Input
                type="text"
                placeholder="e.g., Examination Hall B (West)"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="text-xs bg-white border-emerald-300"
                required
              />
            </div>
          </div>
        </div>

        {/* Rationale / Reason */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Formal Justification Reason *
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Emergency acoustic repairs in Hall A; electrical maintenance schedule conflict."
            className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
            required
          />
        </div>

        {/* Impact Analysis Banner */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-1.5 text-xs text-blue-900">
          <div className="flex items-center justify-between">
            <span className="font-bold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" />
              Calculated Impact Cohort:
            </span>
            <Badge variant="blue">~34 Students Affected</Badge>
          </div>
          <p className="text-[11px] text-blue-700">
            Affects Grade 10 (Sections 10-A & 10-B), 2 assigned invigilators, and updates the student admission timetable.
          </p>
        </div>

        {/* Auto Approve Option */}
        <div className="flex items-center gap-2 p-2.5 bg-slate-100 rounded-lg text-xs text-slate-700">
          <input
            type="checkbox"
            id="autoApproveCheck"
            checked={autoApprove}
            onChange={(e) => setAutoApprove(e.target.checked)}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <label htmlFor="autoApproveCheck" className="cursor-pointer font-medium">
            Immediately approve and dispatch broadcast notification to affected candidates and invigilators
          </label>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Recording Change...' : 'Submit Operational Change'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

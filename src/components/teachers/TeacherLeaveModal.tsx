import React, { useState } from 'react';
import { Calendar, CheckCircle, XCircle, AlertCircle, Clock } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Teacher, TeacherLeaveRequest } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';

interface TeacherLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacher?: Teacher | null;
  reviewRequest?: TeacherLeaveRequest | null;
  onSuccess: () => void;
}

export const TeacherLeaveModal: React.FC<TeacherLeaveModalProps> = ({
  isOpen,
  onClose,
  teacher,
  reviewRequest,
  onSuccess,
}) => {
  const session = authService.getSession();
  const leaveTypes = teacherService.getLeaveTypes();

  // Mode: Reviewing an existing request vs Submitting a new one
  const isReviewMode = !!reviewRequest;

  // New Request Form State
  const [leaveTypeId, setLeaveTypeId] = useState(leaveTypes[0]?.id || 'lt_annual');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [totalDays, setTotalDays] = useState(1);
  const [reason, setReason] = useState('');

  // Review Form State
  const [reviewNotes, setReviewNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher) return;
    setErrorMsg(null);

    if (!reason.trim()) {
      setErrorMsg('Please enter the reason for the leave application.');
      return;
    }

    try {
      teacherService.submitLeaveRequest(
        {
          teacherId: teacher.id,
          leaveTypeId,
          startDate,
          endDate,
          totalDays: Number(totalDays),
          reason: reason.trim(),
        },
        session
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit leave request.');
    }
  };

  const handleReviewAction = (action: 'Approved' | 'Rejected') => {
    if (!reviewRequest) return;
    try {
      teacherService.reviewLeaveRequest(reviewRequest.id, action, reviewNotes.trim() || 'Reviewed by supervisor.', session);
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to review request.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isReviewMode ? `Review Leave Request — ${reviewRequest?.teacherName}` : `Apply for Leave — ${teacher?.fullName}`}
      description={
        isReviewMode
          ? 'Evaluate faculty leave request, inspect period coverage, and record decision.'
          : 'Submit absence request for administrative and supervisor authorization.'
      }
      size="md"
    >
      <div className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {isReviewMode && reviewRequest ? (
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-800">{reviewRequest.leaveTypeName}</span>
                <Badge variant={reviewRequest.status === 'Approved' ? 'emerald' : reviewRequest.status === 'Pending' ? 'amber' : 'rose'}>
                  {reviewRequest.status}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-600">
                <strong>Duration:</strong> {reviewRequest.startDate} to {reviewRequest.endDate} ({reviewRequest.totalDays} day{reviewRequest.totalDays > 1 ? 's' : ''})
              </p>
              <p className="text-[11px] text-slate-600">
                <strong>Reason:</strong> {reviewRequest.reason}
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Supervisor Approval / Rejection Notes
              </label>
              <textarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Specify substitute coverage or approval remarks..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleReviewAction('Rejected')}
                leftIcon={<XCircle className="w-4 h-4" />}
              >
                Reject Request
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleReviewAction('Approved')}
                leftIcon={<CheckCircle className="w-4 h-4" />}
              >
                Approve Leave
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitNew} className="space-y-4">
            <Select
              label="Leave Category"
              value={leaveTypeId}
              onChange={(e) => setLeaveTypeId(e.target.value)}
              options={leaveTypes.map((l) => ({ value: l.id, label: `${l.name} (${l.daysAllowedPerYear} days allowed)` }))}
            />

            <div className="grid grid-cols-3 gap-2">
              <Input
                label="Start Date"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                label="End Date"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
              <Input
                label="Total Days"
                type="number"
                min="0.5"
                step="0.5"
                max="60"
                required
                value={totalDays}
                onChange={(e) => setTotalDays(Number(e.target.value))}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Reason & Coverage Plan
              </label>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe reason for leave and any classroom substitute arrangements..."
                className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button variant="outline" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" leftIcon={<Clock className="w-4 h-4" />}>
                Submit Leave Application
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};

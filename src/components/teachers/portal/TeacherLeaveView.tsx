import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Plus,
  Clock,
  CheckCircle,
  AlertCircle,
  Briefcase,
  XCircle,
  FileText,
  ShieldAlert,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { teacherLeaveService } from '../../../services/teachers/teacherLeaveService';
import { TeacherLeaveRequestItem, TeacherLeaveBalanceItem } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface TeacherLeaveViewProps {
  session: UserSession | null;
}

export const TeacherLeaveView: React.FC<TeacherLeaveViewProps> = ({ session }) => {
  const teacher = teacherPortalService.getTeacherForSession(session);
  const teacherId = teacher?.id || 't_001';

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Form State
  const [applyLeaveTypeId, setApplyLeaveTypeId] = useState<string>('lt_casual');
  const [applyStartDate, setApplyStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [applyEndDate, setApplyEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [applyHalfDay, setApplyHalfDay] = useState<'none' | 'first_half' | 'second_half'>('none');
  const [applyReason, setApplyReason] = useState<string>('');
  const [emergencyName, setEmergencyName] = useState<string>('');
  const [emergencyPhone, setEmergencyPhone] = useState<string>('');
  const [emergencyRel, setEmergencyRel] = useState<string>('');

  const leaveTypes = useMemo(() => teacherLeaveService.getLeaveTypes(), []);

  // Fetch balances
  const leaveBalances = useMemo(() => {
    return teacherLeaveService.getBalancesForTeacher(teacherId, 'ay_2026_2027');
  }, [teacherId, feedback]);

  // Fetch teacher's own requests
  const leaveRequests = useMemo(() => {
    return teacherLeaveService.getRequests({ teacherId });
  }, [teacherId, feedback]);

  // Dynamic preview
  const applyCalcPreview = useMemo(() => {
    if (!applyStartDate || !applyEndDate) return { workingDays: 0, totalCalendarDays: 0 };
    return teacherLeaveService.calculateLeaveWorkingDays(
      applyStartDate,
      applyEndDate,
      applyHalfDay,
      teacher?.campusId || 'campus_tgg_main'
    );
  }, [applyStartDate, applyEndDate, applyHalfDay, teacher?.campusId]);

  const conflictPreview = useMemo(() => {
    if (!teacherId || !applyLeaveTypeId || !applyStartDate || !applyEndDate) return null;
    return teacherLeaveService.checkLeaveConflicts(
      teacherId,
      applyStartDate,
      applyEndDate,
      applyLeaveTypeId,
      applyHalfDay
    );
  }, [teacherId, applyLeaveTypeId, applyStartDate, applyEndDate, applyHalfDay]);

  const handleOpenApplyModal = () => {
    setApplyReason('');
    setFeedback(null);
    setIsModalOpen(true);
  };

  const handleSubmitApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyReason.trim()) {
      setFeedback({ text: 'Please specify the reason for the leave application.', type: 'error' });
      return;
    }

    try {
      setFeedback(null);
      teacherLeaveService.submitLeaveRequest(
        {
          teacherId,
          leaveTypeId: applyLeaveTypeId,
          startDate: applyStartDate,
          endDate: applyEndDate,
          halfDayOption: applyHalfDay,
          reason: applyReason,
          emergencyContact: emergencyName
            ? { name: emergencyName, phone: emergencyPhone, relation: emergencyRel }
            : undefined,
        },
        session
      );

      setIsModalOpen(false);
      setFeedback({
        text: 'Leave application submitted successfully for administrative review.',
        type: 'success',
      });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to submit leave request.', type: 'error' });
    }
  };

  const handleCancelRequest = (requestId: string) => {
    try {
      teacherLeaveService.cancelLeaveRequest(requestId, session);
      setFeedback({ text: 'Leave request cancelled.', type: 'success' });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to cancel request.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Faculty Leave Entitlements & Absence Requests</h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Monitor institutional leave quotas, apply for time off, and track administrative review status.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenApplyModal}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Apply for Leave
        </Button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center gap-2.5 font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Quota Balance Meters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {leaveBalances.map((b) => (
          <div key={b.leaveTypeId} className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block truncate">
              {b.leaveTypeName}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-emerald-700">{b.remaining}</span>
              <span className="text-xs text-slate-400 font-bold">/ {b.allocated + b.carriedForward} Days</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full"
                style={{
                  width: `${Math.min(100, (b.remaining / Math.max(1, b.allocated + b.carriedForward)) * 100)}%`,
                }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pt-1 font-medium">
              <span>Used: {b.used}d</span>
              {b.pending > 0 && <span className="text-amber-600 font-bold">Pending: {b.pending}d</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Requests History */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-slate-900">My Leave Applications & Audit Trail</h3>

        {leaveRequests.length === 0 ? (
          <p className="text-slate-400 text-xs py-6 text-center">No leave applications submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {leaveRequests.map((req) => {
              const isPending = ['Submitted', 'Under Review'].includes(req.status);

              return (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{req.leaveTypeName}</span>
                      <Badge
                        variant={
                          req.status === 'Approved'
                            ? 'emerald'
                            : req.status === 'Rejected'
                            ? 'rose'
                            : req.status === 'Cancelled'
                            ? 'slate'
                            : 'amber'
                        }
                        size="sm"
                      >
                        {req.status}
                      </Badge>
                      <Badge variant={req.isPaid ? 'emerald' : 'slate'} size="sm">
                        {req.isPaid ? 'Paid' : 'Unpaid'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      <strong>Duration:</strong> {req.startDate} to {req.endDate} ({req.totalDays} working day
                      {req.totalDays > 1 ? 's' : ''})
                      {req.halfDayOption !== 'none' && ` • ${req.halfDayOption.replace('_', ' ')}`}
                    </p>
                    <p className="text-[11px] text-slate-600 italic">
                      <strong>Reason:</strong> "{req.reason}"
                    </p>
                    {req.reviewNotes && (
                      <p className="text-[10px] text-emerald-800 font-semibold pt-1">
                        Supervisor Feedback: {req.reviewNotes} (by {req.reviewedByName})
                      </p>
                    )}
                  </div>

                  {isPending && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-rose-700 border-rose-200 hover:bg-rose-50 self-start sm:self-center"
                      onClick={() => handleCancelRequest(req.id)}
                    >
                      Withdraw Request
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Apply Leave Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Apply for Faculty Leave">
        <form onSubmit={handleSubmitApply} className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Leave Policy <span className="text-rose-500">*</span>
            </label>
            <select
              value={applyLeaveTypeId}
              onChange={(e) => setApplyLeaveTypeId(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
              required
            >
              {leaveTypes.map((lt) => (
                <option key={lt.id} value={lt.id}>
                  {lt.name} ({lt.isPaid ? 'Paid' : 'Unpaid'} — {lt.annualAllocation} days/yr)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={applyStartDate}
                onChange={(e) => setApplyStartDate(e.target.value)}
                className="w-full py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={applyEndDate}
                onChange={(e) => setApplyEndDate(e.target.value)}
                className="w-full py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Half-Day Option</label>
            <select
              value={applyHalfDay}
              onChange={(e) => setApplyHalfDay(e.target.value as any)}
              className="w-full py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
            >
              <option value="none">Full Day Application</option>
              <option value="first_half">First Half (Morning Session)</option>
              <option value="second_half">Second Half (Afternoon Session)</option>
            </select>
          </div>

          {/* Working Days Calculation */}
          <div className="p-3 bg-teal-50 border border-teal-200 rounded-2xl space-y-1">
            <div className="flex justify-between items-center text-teal-900 font-bold">
              <span>Calculated Working Days:</span>
              <span className="text-sm">{applyCalcPreview.workingDays} Working Day{applyCalcPreview.workingDays > 1 ? 's' : ''}</span>
            </div>
            <p className="text-[11px] text-teal-700">
              Calendar days: {applyCalcPreview.totalCalendarDays} (Excludes {applyCalcPreview.weekendDays} weekends, {applyCalcPreview.holidayDays} holidays)
            </p>
          </div>

          {conflictPreview && conflictPreview.hasConflict && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 space-y-1">
              <span className="font-bold flex items-center gap-1">
                <AlertCircle className="w-4 h-4 text-rose-600" /> Validation Conflicts:
              </span>
              {conflictPreview.errors.map((err, i) => (
                <p key={i} className="text-[11px]">• {err}</p>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reason & Academic Coverage Notes <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              value={applyReason}
              onChange={(e) => setApplyReason(e.target.value)}
              placeholder="e.g. Attending national education conference / Urgent personal commitment..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={conflictPreview?.hasConflict}
            >
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

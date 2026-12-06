import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  Search,
  Filter,
  Download,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Calendar,
  UserCheck,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherLeaveService } from '../../../services/teachers/teacherLeaveService';
import { teacherService } from '../../../services/teachers/teacherService';
import { TeacherLeaveRequestItem, TeacherLeaveTypeItem } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface LeaveRequestsTabProps {
  session: UserSession | null;
  selectedCampus: string;
  isApplyModalOpen: boolean;
  onCloseApplyModal: () => void;
  onOpenApplyModal: () => void;
}

export const LeaveRequestsTab: React.FC<LeaveRequestsTabProps> = ({
  session,
  selectedCampus,
  isApplyModalOpen,
  onCloseApplyModal,
  onOpenApplyModal,
}) => {
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Review Modal State
  const [selectedRequest, setSelectedRequest] = useState<TeacherLeaveRequestItem | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [isReviewModalOpen, setIsReviewModalOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Apply Form State
  const [applyTeacherId, setApplyTeacherId] = useState<string>('');
  const [applyLeaveTypeId, setApplyLeaveTypeId] = useState<string>('');
  const [applyStartDate, setApplyStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [applyEndDate, setApplyEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [applyHalfDay, setApplyHalfDay] = useState<'none' | 'first_half' | 'second_half'>('none');
  const [applyReason, setApplyReason] = useState<string>('');
  const [emergencyName, setEmergencyName] = useState<string>('');
  const [emergencyPhone, setEmergencyPhone] = useState<string>('');
  const [emergencyRel, setEmergencyRel] = useState<string>('');

  const departments = useMemo(() => teacherService.getDepartments(), []);
  const allTeachers = useMemo(() => teacherService.getTeachers({ page: 1, pageSize: 200 }).teachers, []);
  const leaveTypes = useMemo(() => teacherLeaveService.getLeaveTypes(), []);

  // Filtered requests list
  const requests = useMemo(() => {
    return teacherLeaveService.getRequests({
      campusId: selectedCampus,
      departmentId: departmentFilter,
      status: statusFilter,
      leaveTypeId: leaveTypeFilter,
    }).filter((r) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        r.teacherName.toLowerCase().includes(q) ||
        r.employeeId.toLowerCase().includes(q) ||
        r.leaveTypeName.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q)
      );
    });
  }, [selectedCampus, departmentFilter, statusFilter, leaveTypeFilter, searchQuery]);

  // Working days preview in apply modal
  const applyCalcPreview = useMemo(() => {
    if (!applyStartDate || !applyEndDate) return { workingDays: 0, totalCalendarDays: 0 };
    return teacherLeaveService.calculateLeaveWorkingDays(
      applyStartDate,
      applyEndDate,
      applyHalfDay,
      selectedCampus
    );
  }, [applyStartDate, applyEndDate, applyHalfDay, selectedCampus]);

  // Conflict check preview in apply modal
  const conflictPreview = useMemo(() => {
    if (!applyTeacherId || !applyLeaveTypeId || !applyStartDate || !applyEndDate) return null;
    return teacherLeaveService.checkLeaveConflicts(
      applyTeacherId,
      applyStartDate,
      applyEndDate,
      applyLeaveTypeId,
      applyHalfDay
    );
  }, [applyTeacherId, applyLeaveTypeId, applyStartDate, applyEndDate, applyHalfDay]);

  const handleOpenReview = (req: TeacherLeaveRequestItem, action: 'approve' | 'reject') => {
    setSelectedRequest(req);
    setReviewAction(action);
    setReviewNotes(action === 'approve' ? 'Approved by Academic Administration.' : 'Declined due to scheduling constraints.');
    setIsReviewModalOpen(true);
  };

  const handleExecuteReview = () => {
    if (!selectedRequest) return;

    try {
      setFeedback(null);
      teacherLeaveService.reviewLeaveRequest(
        selectedRequest.id,
        reviewAction,
        reviewNotes,
        session
      );
      setIsReviewModalOpen(false);
      setSelectedRequest(null);
      setFeedback({
        text: `Leave request #${selectedRequest.id} successfully ${reviewAction}d.`,
        type: 'success',
      });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Error reviewing leave request.', type: 'error' });
    }
  };

  const handleSubmitApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTeacherId || !applyLeaveTypeId || !applyStartDate || !applyEndDate || !applyReason.trim()) {
      setFeedback({ text: 'Please fill in all mandatory application fields.', type: 'error' });
      return;
    }

    try {
      setFeedback(null);
      teacherLeaveService.submitLeaveRequest(
        {
          teacherId: applyTeacherId,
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

      onCloseApplyModal();
      setApplyReason('');
      setFeedback({ text: 'Leave application submitted successfully.', type: 'success' });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to submit leave application.', type: 'error' });
    }
  };

  const handleExportCsv = () => {
    const csv = teacherLeaveService.exportLeaveRequestsToCsv({
      campusId: selectedCampus,
      departmentId: departmentFilter,
      status: statusFilter,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Faculty_Leave_Applications_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Approved':
        return <Badge variant="emerald" size="sm">APPROVED</Badge>;
      case 'Submitted':
      case 'Under Review':
        return <Badge variant="amber" size="sm">PENDING</Badge>;
      case 'Rejected':
        return <Badge variant="rose" size="sm">REJECTED</Badge>;
      case 'Cancelled':
        return <Badge variant="slate" size="sm">CANCELLED</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Controls & Filter Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by faculty name, leave type, reason..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Export CSV
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenApplyModal}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              New Leave Request
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={leaveTypeFilter}
              onChange={(e) => setLeaveTypeFilter(e.target.value)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold"
            >
              <option value="all">All Leave Types</option>
              {leaveTypes.map((lt) => (
                <option key={lt.id} value={lt.id}>
                  {lt.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="Submitted">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>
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

      {/* Requests Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Faculty Applicant</th>
                <th className="py-3.5 px-4">Leave Policy & Compensation</th>
                <th className="py-3.5 px-4">Leave Duration</th>
                <th className="py-3.5 px-4 text-center">Working Days</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4">Reason & Justification</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No leave requests found matching current filter selections.
                  </td>
                </tr>
              ) : (
                requests.map((req) => {
                  const isPending = ['Submitted', 'Under Review'].includes(req.status);
                  const isSelf = session?.userId === req.teacherId && session?.activeRole === 'teacher';

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div>
                            <p className="font-bold text-slate-900 leading-tight">{req.teacherName}</p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              {req.employeeId} • {req.departmentName}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">{req.leaveTypeName}</p>
                        <Badge variant={req.isPaid ? 'emerald' : 'slate'} size="sm">
                          {req.isPaid ? 'PAID LEAVE' : 'UNPAID'}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        {req.startDate} to {req.endDate}
                        {req.halfDayOption !== 'none' && (
                          <span className="text-[10px] text-purple-700 block font-sans">
                            ({req.halfDayOption.replace('_', ' ')})
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center font-bold text-slate-800">
                        {req.totalDays} Day{req.totalDays > 1 ? 's' : ''}
                      </td>

                      <td className="py-3 px-4 text-center">{getStatusBadge(req.status)}</td>

                      <td className="py-3 px-4 max-w-xs truncate">
                        <span className="text-slate-600 truncate block text-[11px]" title={req.reason}>
                          {req.reason}
                        </span>
                        {req.reviewNotes && (
                          <span className="text-[10px] text-emerald-700 block truncate">
                            Note: {req.reviewNotes}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        {isPending ? (
                          isSelf ? (
                            <span className="text-[11px] text-amber-700 italic">Self-approval prohibited</span>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-rose-700 border-rose-200 hover:bg-rose-50"
                                onClick={() => handleOpenReview(req, 'reject')}
                              >
                                Decline
                              </Button>
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleOpenReview(req, 'approve')}
                              >
                                Approve
                              </Button>
                            </div>
                          )
                        ) : (
                          <span className="text-[11px] text-slate-400 font-semibold">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {selectedRequest && (
        <Modal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          title={`Review Leave Application: ${selectedRequest.teacherName}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <p>Faculty: <strong>{selectedRequest.teacherName}</strong> ({selectedRequest.employeeId})</p>
              <p>Policy: <strong>{selectedRequest.leaveTypeName}</strong> ({selectedRequest.isPaid ? 'Paid' : 'Unpaid'})</p>
              <p>Interval: <strong>{selectedRequest.startDate} to {selectedRequest.endDate}</strong> ({selectedRequest.totalDays} working days)</p>
              <p className="text-slate-600 italic">"{selectedRequest.reason}"</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Administrative Review Notes <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Enter justification or instructions for department head / substitute..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsReviewModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant={reviewAction === 'approve' ? 'primary' : 'destructive'}
                size="sm"
                onClick={handleExecuteReview}
              >
                {reviewAction === 'approve' ? 'Authorize Leave' : 'Decline Application'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Apply Leave Modal */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={onCloseApplyModal}
        title="Submit Faculty Leave Application"
      >
        <form onSubmit={handleSubmitApply} className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Faculty Member <span className="text-rose-500">*</span>
            </label>
            <select
              value={applyTeacherId}
              onChange={(e) => setApplyTeacherId(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
              required
            >
              <option value="">Select Faculty Member...</option>
              {allTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} ({t.employeeId} - {t.departmentName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Leave Policy <span className="text-rose-500">*</span>
            </label>
            <select
              value={applyLeaveTypeId}
              onChange={(e) => setApplyLeaveTypeId(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
              required
            >
              <option value="">Select Leave Type...</option>
              {leaveTypes.map((lt) => (
                <option key={lt.id} value={lt.id}>
                  {lt.name} ({lt.isPaid ? 'Paid' : 'Unpaid'} - {lt.annualAllocation} days/yr)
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

          {/* Working Days & Conflict Live Feedback */}
          <div className="p-3 bg-teal-50 border border-teal-200 rounded-2xl space-y-1">
            <div className="flex justify-between items-center text-teal-900 font-bold">
              <span>Calculated Working Days:</span>
              <span className="text-sm">{applyCalcPreview.workingDays} Day{applyCalcPreview.workingDays > 1 ? 's' : ''}</span>
            </div>
            <p className="text-[11px] text-teal-700">
              Calendar days: {applyCalcPreview.totalCalendarDays} (Excludes {applyCalcPreview.weekendDays} weekends, {applyCalcPreview.holidayDays} holidays)
            </p>
          </div>

          {conflictPreview && conflictPreview.hasConflict && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 space-y-1">
              <span className="font-bold flex items-center gap-1"><AlertCircle className="w-4 h-4 text-rose-600" /> Validation Conflicts:</span>
              {conflictPreview.errors.map((err, i) => (
                <p key={i} className="text-[11px]">• {err}</p>
              ))}
            </div>
          )}

          {conflictPreview && conflictPreview.warnings.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 space-y-1">
              <span className="font-bold flex items-center gap-1"><AlertCircle className="w-4 h-4 text-amber-600" /> Advisories:</span>
              {conflictPreview.warnings.map((w, i) => (
                <p key={i} className="text-[11px]">• {w}</p>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reason & Academic Justification <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              value={applyReason}
              onChange={(e) => setApplyReason(e.target.value)}
              placeholder="e.g. Attending STEM Pedagogy Summit / Medical procedure..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={onCloseApplyModal}>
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

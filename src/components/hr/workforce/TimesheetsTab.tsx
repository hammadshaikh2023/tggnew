import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertTriangle,
  Plus,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  FileText,
  User,
  Check,
} from 'lucide-react';
import { TimesheetEntry, TimesheetStatus } from '../../../types/workforceOperations';
import { Employee } from '../../../types/employee';
import { UserSession } from '../../../types/auth';
import { timesheetService } from '../../../services/hr/timesheetService';
import { employeeService } from '../../../services/hr/employeeService';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface TimesheetsTabProps {
  session: UserSession | null;
}

export const TimesheetsTab: React.FC<TimesheetsTabProps> = ({ session }) => {
  const [entries, setEntries] = useState<TimesheetEntry[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TimesheetStatus | 'ALL'>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');

  // Modals
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewTargetEntry, setReviewTargetEntry] = useState<TimesheetEntry | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | 'return'>('approve');
  const [reviewNotes, setReviewNotes] = useState('');

  // New Timesheet Form
  const [formEmployeeId, setFormEmployeeId] = useState('');
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formCategory, setFormCategory] = useState('Curriculum Planning');
  const [formActivity, setFormActivity] = useState('');
  const [formStartTime, setFormStartTime] = useState('09:00');
  const [formEndTime, setFormEndTime] = useState('11:30');
  const [formNotes, setFormNotes] = useState('');

  const loadData = () => {
    setEntries(timesheetService.getEntries());
    const allEmps = employeeService.getAllEmployees();
    setEmployees(allEmps);
    if (!formEmployeeId && allEmps.length > 0) {
      setFormEmployeeId(allEmps[0].id);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = timesheetService.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, []);

  const filteredEntries = entries.filter((e) => {
    const matchesStatus = statusFilter === 'ALL' || e.approvalStatus === statusFilter;
    const matchesDate = !dateFilter || e.date === dateFilter;
    const matchesSearch =
      searchQuery === '' ||
      e.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.taskActivity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.projectOrCategory.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesDate && matchesSearch;
  });

  const handleOpenReview = (entry: TimesheetEntry, action: 'approve' | 'reject' | 'return') => {
    setReviewTargetEntry(entry);
    setReviewAction(action);
    setReviewNotes(action === 'approve' ? 'Hours and task deliverables verified.' : 'Clarification needed on logged activity.');
    setIsReviewModalOpen(true);
  };

  const handleConfirmReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTargetEntry) return;
    try {
      timesheetService.reviewEntry(reviewTargetEntry.id, reviewAction, reviewNotes, session);
      setIsReviewModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to review timesheet');
    }
  };

  const handleLogTimesheet = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((e) => e.id === formEmployeeId);
    if (!emp) return;

    try {
      timesheetService.createEntry(
        {
          organizationId: emp.organizationId,
          campusId: emp.campusId,
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          employeeName: emp.fullName,
          departmentName: emp.departmentName,
          date: formDate,
          projectOrCategory: formCategory,
          taskActivity: formActivity,
          startTime: formStartTime,
          endTime: formEndTime,
          notes: formNotes,
          submitImmediately: true,
        },
        session
      );
      setIsLogModalOpen(false);
      setFormActivity('');
      setFormNotes('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to log timesheet entry');
    }
  };

  const getStatusBadge = (status: TimesheetStatus) => {
    switch (status) {
      case 'APPROVED':
        return (
          <Badge variant="emerald" size="xs" dot>
            APPROVED
          </Badge>
        );
      case 'SUBMITTED':
        return (
          <Badge variant="amber" size="xs" dot>
            PENDING APPROVAL
          </Badge>
        );
      case 'RETURNED':
        return (
          <Badge variant="blue" size="xs">
            RETURNED
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge variant="rose" size="xs">
            REJECTED
          </Badge>
        );
      case 'DRAFT':
      default:
        return <Badge variant="slate" size="xs">DRAFT</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Workforce Timesheets & Activity Logs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Structured task tracking for institutional projects, lab maintenance, syllabus planning, and facility duties.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsLogModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Log Timesheet Entry
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search activity, employee, project..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="RETURNED">Returned for Revision</option>
          <option value="REJECTED">Rejected</option>
        </select>

        <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="text-xs bg-transparent border-0 focus:ring-0 p-0 text-slate-700 cursor-pointer"
          />
          {dateFilter && (
            <button
              onClick={() => setDateFilter('')}
              className="text-[10px] text-slate-400 hover:text-slate-600 ml-1"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Main Table */}
      <Card className="overflow-hidden border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category / Task</th>
                <th className="py-3 px-4">Time Interval</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Attendance Reconciliation</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    No timesheet records found for the current query.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((item) => {
                  const recon = timesheetService.reconcileWithAttendance(item.employeeId, item.date);
                  const durationHours = (item.durationMinutes / 60).toFixed(1);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{item.employeeName}</p>
                        <p className="text-[10px] text-slate-400">
                          {item.employeeCode} • {item.departmentName}
                        </p>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-700">
                        {item.date}
                      </td>

                      <td className="py-3 px-4 max-w-[220px]">
                        <span className="font-semibold text-slate-900 block truncate">
                          {item.projectOrCategory}
                        </span>
                        <span className="text-[11px] text-slate-600 block truncate" title={item.taskActivity}>
                          {item.taskActivity}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-800">
                        {item.startTime} - {item.endTime}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900">{durationHours}h</span>
                        <span className="text-[10px] text-slate-400 block">
                          ({item.durationMinutes}m)
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {recon.isAligned ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            <Check className="w-3 h-3" />
                            Aligned ({Math.round(recon.attendanceWorkedMinutes / 60)}h on clock)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                            <AlertTriangle className="w-3 h-3" />
                            Diff: {recon.discrepancyMinutes}m
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">{getStatusBadge(item.approvalStatus)}</td>

                      <td className="py-3 px-4 text-right">
                        {item.approvalStatus === 'SUBMITTED' ? (
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="xs"
                              className="text-emerald-700 hover:bg-emerald-50"
                              onClick={() => handleOpenReview(item, 'approve')}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="ghost"
                              size="xs"
                              className="text-amber-700 hover:bg-amber-50"
                              onClick={() => handleOpenReview(item, 'return')}
                            >
                              Return
                            </Button>
                            <Button
                              variant="ghost"
                              size="xs"
                              className="text-rose-700 hover:bg-rose-50"
                              onClick={() => handleOpenReview(item, 'reject')}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {item.approvalStatus === 'APPROVED' ? `By ${item.approvedByName || 'Supervisor'}` : 'Closed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Log Timesheet Modal */}
      {isLogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-slate-900">
              Log Activity Timesheet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Record project or operational task details for administrative approval.
            </p>

            <form onSubmit={handleLogTimesheet} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employee
                </label>
                <select
                  value={formEmployeeId}
                  onChange={(e) => setFormEmployeeId(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.employeeCode} - {emp.departmentName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Activity Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Curriculum Planning">Curriculum Planning</option>
                    <option value="Exam Paper Marking">Exam Paper Marking</option>
                    <option value="Laboratory Setup">Laboratory Setup</option>
                    <option value="Campus Facility Oversight">Facility Oversight</option>
                    <option value="Student Guidance">Student Guidance</option>
                    <option value="Faculty Development">Faculty Workshop</option>
                    <option value="Extracurricular Coaching">Extracurricular Coaching</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Task Deliverable / Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Conducted physics apparatus calibration"
                  value={formActivity}
                  onChange={(e) => setFormActivity(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Internal Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Additional context or outcome notes..."
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsLogModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Submit Timesheet
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {isReviewModalOpen && reviewTargetEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-slate-900">
              {reviewAction === 'approve'
                ? 'Approve Timesheet'
                : reviewAction === 'return'
                ? 'Return Timesheet for Revision'
                : 'Reject Timesheet'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {reviewTargetEntry.employeeName} • {reviewTargetEntry.projectOrCategory} ({reviewTargetEntry.durationMinutes}m)
            </p>

            <form onSubmit={handleConfirmReview} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supervisor Notes & Remarks
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsReviewModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={reviewAction === 'approve' ? 'primary' : 'outline'}
                  size="sm"
                >
                  Confirm {reviewAction.toUpperCase()}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

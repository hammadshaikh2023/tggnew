import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Plus,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  FileText,
  User,
  GraduationCap,
  Layers,
  ChevronRight,
  BookOpen,
  Briefcase,
} from 'lucide-react';
import {
  WorkforceLeaveType,
  WorkforceLeavePolicy,
  WorkforceLeaveBalance,
  WorkforceLeaveRequest,
  WorkforceLeaveStatus,
} from '../../../types/workforceOperations';
import { Employee } from '../../../types/employee';
import { UserSession } from '../../../types/auth';
import { workforceLeaveService } from '../../../services/hr/workforceLeaveService';
import { employeeService } from '../../../services/hr/employeeService';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface WorkforceLeaveTabProps {
  session: UserSession | null;
}

export const WorkforceLeaveTab: React.FC<WorkforceLeaveTabProps> = ({ session }) => {
  const [subTab, setSubTab] = useState<'requests' | 'balances' | 'policies'>('requests');
  const [requests, setRequests] = useState<WorkforceLeaveRequest[]>([]);
  const [balances, setBalances] = useState<WorkforceLeaveBalance[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<WorkforceLeaveType[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Filters for requests
  const [statusFilter, setStatusFilter] = useState<WorkforceLeaveStatus | 'ALL'>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewTargetRequest, setReviewTargetRequest] = useState<WorkforceLeaveRequest | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [reviewNotes, setReviewNotes] = useState('');

  // Balance adjustment modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustTargetBalance, setAdjustTargetBalance] = useState<WorkforceLeaveBalance | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number>(1);
  const [adjustReason, setAdjustReason] = useState('');

  // New leave application form state
  const [applyEmployeeId, setApplyEmployeeId] = useState('');
  const [applyLeaveTypeId, setApplyLeaveTypeId] = useState('');
  const [applyStartDate, setApplyStartDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [applyEndDate, setApplyEndDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [applyHalfDay, setApplyHalfDay] = useState<'none' | 'first_half' | 'second_half'>('none');
  const [applyReason, setApplyReason] = useState('');
  const [applyEmergName, setApplyEmergName] = useState('');
  const [applyEmergPhone, setApplyEmergPhone] = useState('');

  const loadData = () => {
    setRequests(workforceLeaveService.getRequests());
    setBalances(workforceLeaveService.getBalances());
    setLeaveTypes(workforceLeaveService.getLeaveTypes());
    const allEmps = employeeService.getAllEmployees();
    setEmployees(allEmps);
    if (!applyEmployeeId && allEmps.length > 0) {
      setApplyEmployeeId(allEmps[0].id);
    }
    if (!applyLeaveTypeId && leaveTypes.length > 0) {
      setApplyLeaveTypeId(leaveTypes[0].id);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = workforceLeaveService.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, []);

  const departments = employeeService.getDepartments();

  // Filter requests
  const filteredRequests = requests.filter((r) => {
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesDept = departmentFilter === 'ALL' || r.departmentId === departmentFilter;
    const matchesSearch =
      searchQuery === '' ||
      r.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.leaveTypeName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesDept && matchesSearch;
  });

  const handleOpenReviewModal = (req: WorkforceLeaveRequest, action: 'approve' | 'reject') => {
    setReviewTargetRequest(req);
    setReviewAction(action);
    setReviewNotes(action === 'approve' ? 'Approved based on operational review.' : 'Operational staffing constraints.');
    setIsReviewModalOpen(true);
  };

  const handleConfirmReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTargetRequest) return;
    try {
      workforceLeaveService.reviewLeave(reviewTargetRequest.id, reviewAction, reviewNotes, session);
      setIsReviewModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to review leave application');
    }
  };

  const handleOpenAdjustModal = (bal: WorkforceLeaveBalance) => {
    setAdjustTargetBalance(bal);
    setAdjustAmount(1);
    setAdjustReason('Administrative adjustment / Tenure credit');
    setIsAdjustModalOpen(true);
  };

  const handleConfirmAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTargetBalance) return;
    try {
      workforceLeaveService.adjustBalance(adjustTargetBalance.id, adjustAmount, adjustReason, session);
      setIsAdjustModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to adjust balance');
    }
  };

  const handleApplyLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((e) => e.id === applyEmployeeId);
    if (!emp) return;

    try {
      workforceLeaveService.applyLeave(
        {
          organizationId: emp.organizationId,
          campusId: emp.campusId,
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          employeeName: emp.fullName,
          departmentId: emp.departmentId,
          departmentName: emp.departmentName,
          designationName: emp.designationName,
          isTeachingFaculty: emp.isTeachingFaculty,
          teacherId: emp.teacherId,
          leaveTypeId: applyLeaveTypeId || leaveTypes[0]?.id,
          startDate: applyStartDate,
          endDate: applyEndDate,
          halfDayOption: applyHalfDay,
          reason: applyReason,
          emergencyContact: applyEmergName
            ? { name: applyEmergName, phone: applyEmergPhone, relation: 'Family' }
            : undefined,
        },
        session
      );
      setIsApplyModalOpen(false);
      setApplyReason('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to submit leave application');
    }
  };

  const getStatusBadge = (status: WorkforceLeaveStatus) => {
    switch (status) {
      case 'APPROVED':
        return (
          <Badge variant="emerald" size="xs" dot>
            APPROVED
          </Badge>
        );
      case 'SUBMITTED':
      case 'UNDER_REVIEW':
        return (
          <Badge variant="amber" size="xs" dot>
            PENDING REVIEW
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge variant="rose" size="xs" dot>
            REJECTED
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge variant="slate" size="xs">
            CANCELLED
          </Badge>
        );
      default:
        return <Badge variant="slate" size="xs">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 border-b sm:border-b-0 border-slate-200 pb-2 sm:pb-0">
          {[
            { id: 'requests', label: `Leave Applications (${requests.length})`, icon: FileText },
            { id: 'balances', label: `Leave Balances (${balances.length})`, icon: Layers },
            { id: 'policies', label: `Leave Policies (${leaveTypes.length})`, icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id as any)}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-purple-50 text-purple-700 border border-purple-200'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsApplyModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Submit Leave Request
        </Button>
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 1: LEAVE APPLICATIONS */}
      {/* ========================================================================= */}
      {subTab === 'requests' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by staff, code, or leave type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">All Application Statuses</option>
              <option value="SUBMITTED">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Requests Table */}
          <Card className="overflow-hidden border-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 border-b border-slate-200 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Applicant</th>
                    <th className="py-3 px-4">Leave Type</th>
                    <th className="py-3 px-4">Date Range</th>
                    <th className="py-3 px-4">Working Days</th>
                    <th className="py-3 px-4">Status & Substitutes</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRequests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        No leave applications match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-[10px]">
                              {req.employeeName
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">{req.employeeName}</p>
                              <p className="text-[10px] text-slate-400">
                                {req.employeeCode} • {req.departmentName}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800">{req.leaveTypeName}</span>
                          <span className="block text-[10px] text-slate-400">
                            {req.isPaid ? 'Paid Leave' : 'Unpaid Leave'}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1 font-mono text-slate-800 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {req.startDate} to {req.endDate}
                          </div>
                          {req.halfDayOption !== 'none' && (
                            <span className="text-[9px] text-purple-600 bg-purple-50 px-1 rounded">
                              {req.halfDayOption.replace(/_/g, ' ')}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900">{req.totalDays}</span> day(s)
                          <span className="block text-[10px] text-slate-400">
                            ({req.workingDaysCount} working days)
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="space-y-1">
                            {getStatusBadge(req.status)}
                            {req.isTeachingFaculty && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-cyan-700 bg-cyan-50 px-1.5 py-0.5 rounded">
                                <GraduationCap className="w-3 h-3" />
                                {req.substituteAlertCreated ? 'Sub Alert Active' : 'Instructional Faculty'}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4 max-w-[220px]">
                          <p className="truncate text-slate-700" title={req.reason}>
                            {req.reason}
                          </p>
                          {req.reviewedByName && (
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Reviewed by {req.reviewedByName}
                            </p>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          {req.status === 'SUBMITTED' || req.status === 'UNDER_REVIEW' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="ghost"
                                size="xs"
                                className="text-emerald-700 hover:bg-emerald-50"
                                onClick={() => handleOpenReviewModal(req, 'approve')}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="ghost"
                                size="xs"
                                className="text-rose-700 hover:bg-rose-50"
                                onClick={() => handleOpenReviewModal(req, 'reject')}
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">
                              {req.status === 'APPROVED' ? 'Finalized' : 'Closed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: LEAVE BALANCES LEDGER */}
      {/* ========================================================================= */}
      {subTab === 'balances' && (
        <div className="space-y-4">
          <Card className="overflow-hidden border-slate-200">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Accrual & Balance Ledger (Session 2026-2027)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Authoritative balance record: opening entitlement, usage, pending reservations, and administrative adjustments.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 border-b border-slate-200 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Leave Type</th>
                    <th className="py-3 px-4">Opening</th>
                    <th className="py-3 px-4">Used</th>
                    <th className="py-3 px-4">Pending</th>
                    <th className="py-3 px-4">Adjusted</th>
                    <th className="py-3 px-4">Remaining</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {balances.map((bal) => (
                    <tr key={bal.id} className="hover:bg-slate-50/75 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{bal.employeeName}</p>
                        <p className="text-[10px] text-slate-400">
                          {bal.employeeCode} • {bal.departmentName}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {bal.leaveTypeName}
                      </td>
                      <td className="py-3 px-4 font-mono">{bal.opening}d</td>
                      <td className="py-3 px-4 font-mono text-purple-700 font-semibold">{bal.used}d</td>
                      <td className="py-3 px-4 font-mono text-amber-700">{bal.pending}d</td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {bal.adjusted >= 0 ? `+${bal.adjusted}` : bal.adjusted}d
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-emerald-700 font-mono text-sm">
                          {bal.remaining}d
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => handleOpenAdjustModal(bal)}
                        >
                          Adjust
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: LEAVE POLICIES */}
      {/* ========================================================================= */}
      {subTab === 'policies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {leaveTypes.map((type) => (
            <Card key={type.id} className="p-5 border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                  {type.code}
                </span>
                <Badge variant={type.isPaid ? 'emerald' : 'slate'} size="xs">
                  {type.isPaid ? 'PAID' : 'UNPAID'}
                </Badge>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900">{type.name}</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{type.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Annual Allocation</span>
                  <span className="font-semibold text-slate-800">{type.annualAllocation} Days</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Max Consecutive</span>
                  <span className="font-semibold text-slate-800">{type.maxConsecutiveDays} Days</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Notice Period</span>
                  <span className="font-semibold text-slate-800">{type.minimumNoticeDays} Day(s)</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Carryover Allowed</span>
                  <span className="font-semibold text-slate-800">
                    {type.carryForwardAllowed ? `Up to ${type.maxCarryForwardDays}d` : 'No'}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Apply Leave Modal */}
      {isApplyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900">
              Submit Leave Application
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Multi-tenant leave voucher request with automatic working-day & holiday deductions.
            </p>

            <form onSubmit={handleApplyLeave} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employee Identity
                </label>
                <select
                  value={applyEmployeeId}
                  onChange={(e) => setApplyEmployeeId(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.employeeCode} - {emp.departmentName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Leave Type
                </label>
                <select
                  value={applyLeaveTypeId}
                  onChange={(e) => setApplyLeaveTypeId(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {leaveTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.annualAllocation}d/year - {t.isPaid ? 'Paid' : 'Unpaid'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={applyStartDate}
                    onChange={(e) => setApplyStartDate(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={applyEndDate}
                    onChange={(e) => setApplyEndDate(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Half-Day Specification
                </label>
                <select
                  value={applyHalfDay}
                  onChange={(e) => setApplyHalfDay(e.target.value as any)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="none">Full Day(s)</option>
                  <option value="first_half">First Half Only (Morning)</option>
                  <option value="second_half">Second Half Only (Afternoon)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Absence
                </label>
                <textarea
                  rows={2}
                  required
                  value={applyReason}
                  onChange={(e) => setApplyReason(e.target.value)}
                  placeholder="Provide documented operational reason..."
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Emergency Contact Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={applyEmergName}
                    onChange={(e) => setApplyEmergName(e.target.value)}
                    placeholder="e.g. Next of kin"
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Emergency Phone
                  </label>
                  <input
                    type="tel"
                    value={applyEmergPhone}
                    onChange={(e) => setApplyEmergPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsApplyModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Submit Application
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Leave Modal */}
      {isReviewModalOpen && reviewTargetRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-slate-900">
              {reviewAction === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {reviewTargetRequest.employeeName} • {reviewTargetRequest.leaveTypeName} ({reviewTargetRequest.totalDays} days)
            </p>

            {reviewTargetRequest.isTeachingFaculty && reviewAction === 'approve' && (
              <div className="mt-3 p-3 bg-cyan-50 border border-cyan-200 rounded-xl text-xs text-cyan-800">
                <span className="font-semibold block">Faculty Substitute Rule:</span>
                Approving this request will automatically inspect {reviewTargetRequest.employeeName}’s master timetable and raise a substitute coverage alert for academic administration.
              </div>
            )}

            <form onSubmit={handleConfirmReview} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supervisor / HR Review Notes
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                  Confirm {reviewAction === 'approve' ? 'Approval' : 'Rejection'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Balance Modal */}
      {isAdjustModalOpen && adjustTargetBalance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-slate-900">
              Adjust Leave Balance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {adjustTargetBalance.employeeName} • {adjustTargetBalance.leaveTypeName} (Current remaining: {adjustTargetBalance.remaining}d)
            </p>

            <form onSubmit={handleConfirmAdjust} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Adjustment Days (Positive to Credit, Negative to Debit)
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  New projected remaining: {adjustTargetBalance.remaining + adjustAmount} days
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Audit Justification Reason
                </label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Unused prior year carryover or executive bonus"
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAdjustModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Ledger Adjustment
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

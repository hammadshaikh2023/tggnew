import React, { useState, useEffect } from 'react';
import {
  UserMinus,
  Search,
  Plus,
  CheckCircle2,
  FileCheck,
  AlertTriangle,
  GraduationCap,
  History,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  StudentWithdrawalRequest,
  WithdrawalStatus,
  ExitClearanceRecord,
} from '../../types/studentOfficialRecords';
import { studentLifecycleTransitionService } from '../../services/students/studentLifecycleTransitionService';
import { studentClearanceService } from '../../services/students/studentClearanceService';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';
import { ClearanceMatrixModal } from './ClearanceMatrixModal';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';

export const WithdrawalClearanceTab: React.FC = () => {
  const [withdrawals, setWithdrawals] = useState<StudentWithdrawalRequest[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<WithdrawalStatus | 'all'>('all');

  const [selectedClearance, setSelectedClearance] = useState<ExitClearanceRecord | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // New Withdrawal State
  const allStudents = studentService.getAllStudents().filter((s) => s.status === 'active');
  const [studentId, setStudentId] = useState(allStudents[0]?.id || '');
  const [reasonCategory, setReasonCategory] = useState<StudentWithdrawalRequest['reasonCategory']>('relocation');
  const [detailedReason, setDetailedReason] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);

  const reload = () => {
    const list = studentLifecycleTransitionService.getWithdrawalRequests({
      status: statusFilter,
      search: search.trim() || undefined,
    });
    setWithdrawals(list);
  };

  useEffect(() => {
    reload();
    const unsub = studentLifecycleTransitionService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [search, statusFilter]);

  const handleOpenClearance = (w: StudentWithdrawalRequest) => {
    if (w.clearanceId) {
      const clr = studentClearanceService.getClearanceById(w.clearanceId);
      if (clr) {
        setSelectedClearance(clr);
        return;
      }
    }
    const clr = studentClearanceService.getClearanceByStudentId(w.studentId);
    setSelectedClearance(clr || null);
  };

  const handleFinalize = (withdrawalId: string) => {
    const session = authService.getSession();
    try {
      studentLifecycleTransitionService.finalizeWithdrawal(withdrawalId, false, session);
      reload();
    } catch (err: any) {
      const confirmOverride = window.confirm(
        `${err.message}\n\nDo you want to proceed with an Administrative Override to finalize this student withdrawal and archive record?`
      );
      if (confirmOverride) {
        studentLifecycleTransitionService.finalizeWithdrawal(withdrawalId, true, session);
        reload();
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !detailedReason.trim()) return;

    const session = authService.getSession();
    studentLifecycleTransitionService.submitWithdrawalRequest(
      {
        studentId,
        reasonCategory,
        detailedReason,
        requestedBy: 'school',
        effectiveDate,
      },
      session
    );

    setIsSubmitModalOpen(false);
    setDetailedReason('');
    reload();
  };

  const getStatusBadge = (status: WithdrawalStatus) => {
    switch (status) {
      case 'finalized':
        return <Badge variant="emerald" size="xs">FINALIZED & ARCHIVED</Badge>;
      case 'clearance_in_progress':
        return <Badge variant="purple" size="xs">CLEARANCE IN PROGRESS</Badge>;
      case 'approved':
        return <Badge variant="blue" size="xs">APPROVED</Badge>;
      case 'under_review':
        return <Badge variant="amber" size="xs">UNDER REVIEW</Badge>;
      case 'submitted':
        return <Badge variant="slate" size="xs">SUBMITTED</Badge>;
      case 'rejected':
      case 'cancelled':
        return <Badge variant="rose" size="xs">{status.toUpperCase()}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Search, Filter & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search student, admission number, reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-slate-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Statuses</option>
            <option value="clearance_in_progress">Clearance In Progress</option>
            <option value="finalized">Finalized & Archived</option>
            <option value="submitted">Submitted</option>
            <option value="approved">Approved</option>
          </select>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsSubmitModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Submit Withdrawal Request
        </Button>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <CardHeader className="py-4 px-6 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Formal Student Withdrawal & Institutional Exit Records</CardTitle>
            <CardDescription className="text-xs">
              Finalizing withdrawal certifies multi-department clearance, archives the student folder, and links to Alumni Foundation.
            </CardDescription>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            {withdrawals.filter((w) => w.status === 'clearance_in_progress').length} In Clearance Queue
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-4">Student & Admission</th>
                  <th className="py-3 px-4">Departure Category</th>
                  <th className="py-3 px-4">Initiated By</th>
                  <th className="py-3 px-4">Effective Date</th>
                  <th className="py-3 px-4">Clearance Status</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {withdrawals.length > 0 ? (
                  withdrawals.map((w) => {
                    const clr = w.clearanceId ? studentClearanceService.getClearanceById(w.clearanceId) : undefined;
                    return (
                      <tr key={w.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono">
                          <span className="font-bold text-slate-900 block">{w.studentName}</span>
                          <span className="text-[11px] text-slate-500">{w.admissionNumber} · {w.classSectionName}</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-800 capitalize block">
                            {w.reasonCategory.replace('_', ' ')}
                          </span>
                          <span className="text-[11px] text-slate-500 max-w-xs truncate block" title={w.detailedReason}>
                            {w.detailedReason}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-slate-700 capitalize">
                          {w.requestedBy === 'parent' ? `${w.parentName || 'Parent'} (Guardian)` : 'School Administration'}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {w.effectiveDate}
                        </td>

                        <td className="py-3.5 px-4">
                          {clr ? (
                            <button
                              onClick={() => handleOpenClearance(w)}
                              className="flex items-center gap-1.5 text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  clr.overallStatus === 'cleared'
                                    ? 'bg-emerald-500'
                                    : clr.overallStatus === 'blocked'
                                    ? 'bg-rose-500'
                                    : 'bg-amber-500'
                                }`}
                              />
                              <span className="capitalize">{clr.overallStatus}</span>
                              <span className="text-[10px] text-slate-400 font-mono underline ml-1">
                                (View Matrix)
                              </span>
                            </button>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {getStatusBadge(w.status)}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleOpenClearance(w)}
                              leftIcon={<FileCheck className="w-3 h-3" />}
                            >
                              Clearance
                            </Button>

                            {w.status !== 'finalized' && (
                              <Button
                                variant="primary"
                                size="xs"
                                onClick={() => handleFinalize(w.id)}
                                leftIcon={<CheckCircle2 className="w-3 h-3" />}
                              >
                                Finalize & Exit
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No withdrawal requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* New Withdrawal Modal */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Submit Formal Student Withdrawal Request"
        description="Initiates official exit clearance and triggers archiving procedures."
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setIsSubmitModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmit}
              leftIcon={<UserMinus className="w-4 h-4" />}
            >
              Submit & Open Clearance
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <Select
            label="Student"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            options={allStudents.map((s) => ({
              value: s.id,
              label: `${s.fullName} (${s.admissionNumber} · ${s.classSectionName})`,
            }))}
          />

          <Select
            label="Withdrawal Primary Reason"
            value={reasonCategory}
            onChange={(e) => setReasonCategory(e.target.value as any)}
            options={[
              { value: 'relocation', label: 'Family Relocation / Moving City' },
              { value: 'financial', label: 'Financial Circumstances' },
              { value: 'medical', label: 'Medical / Health Considerations' },
              { value: 'other_school', label: 'Transfer to Specialized Institution' },
              { value: 'dissatisfaction', label: 'Academic Curriculum Preference' },
              { value: 'completed', label: 'Completion of Intended Program' },
              { value: 'other', label: 'Other Personal Reasons' },
            ]}
          />

          <Input
            label="Effective Departure Date"
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Detailed Reason & Administrative Notes
            </label>
            <textarea
              rows={3}
              placeholder="Provide background context for records..."
              value={detailedReason}
              onChange={(e) => setDetailedReason(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 outline-none focus:border-slate-900"
              required
            />
          </div>
        </form>
      </Modal>

      {/* Clearance Modal */}
      <ClearanceMatrixModal
        isOpen={!!selectedClearance}
        onClose={() => setSelectedClearance(null)}
        clearance={selectedClearance}
        onUpdated={reload}
      />
    </div>
  );
};

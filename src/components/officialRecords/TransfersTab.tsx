import React, { useState, useEffect } from 'react';
import {
  ArrowRightLeft,
  Search,
  Plus,
  Building,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileCheck,
  Award,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  StudentTransferRequest,
  TransferRequestStatus,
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

export const TransfersTab: React.FC = () => {
  const [transfers, setTransfers] = useState<StudentTransferRequest[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TransferRequestStatus | 'all'>('all');

  const [selectedClearance, setSelectedClearance] = useState<ExitClearanceRecord | null>(null);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);

  // New Request Form State
  const allStudents = studentService.getAllStudents().filter((s) => s.status === 'active');
  const [studentId, setStudentId] = useState(allStudents[0]?.id || '');
  const [transferType, setTransferType] = useState<'internal_campus' | 'class_section' | 'external_school'>('internal_campus');
  const [targetCampusName, setTargetCampusName] = useState('West Wing Campus');
  const [targetClassSectionName, setTargetClassSectionName] = useState('Section 10-B');
  const [destinationSchoolName, setDestinationSchoolName] = useState('');
  const [destinationSchoolCity, setDestinationSchoolCity] = useState('');
  const [reason, setReason] = useState('Family relocation closer to West Wing campus facility.');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [issueTc, setIssueTc] = useState(true);

  const reload = () => {
    const list = studentLifecycleTransitionService.getTransferRequests({
      status: statusFilter,
      search: search.trim() || undefined,
    });
    setTransfers(list);
  };

  useEffect(() => {
    reload();
    const unsub = studentLifecycleTransitionService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [search, statusFilter]);

  const handleOpenClearance = (transfer: StudentTransferRequest) => {
    if (transfer.clearanceId) {
      const clr = studentClearanceService.getClearanceById(transfer.clearanceId);
      if (clr) {
        setSelectedClearance(clr);
        return;
      }
    }
    // Fallback: lookup by student
    const clr = studentClearanceService.getClearanceByStudentId(transfer.studentId);
    setSelectedClearance(clr || null);
  };

  const handleFinalize = (transferId: string) => {
    const session = authService.getSession();
    try {
      studentLifecycleTransitionService.finalizeTransfer(transferId, false, session);
      reload();
    } catch (err: any) {
      const confirmOverride = window.confirm(
        `${err.message}\n\nDo you want to proceed with an Administrative Override to finalize this transfer anyway?`
      );
      if (confirmOverride) {
        studentLifecycleTransitionService.finalizeTransfer(transferId, true, session);
        reload();
      }
    }
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;

    const session = authService.getSession();
    studentLifecycleTransitionService.requestTransfer(
      {
        studentId,
        transferType,
        targetCampusId: transferType === 'internal_campus' ? 'campus_tgg_west' : undefined,
        targetCampusName: transferType === 'internal_campus' ? targetCampusName : undefined,
        targetClassSectionName: transferType === 'class_section' ? targetClassSectionName : undefined,
        destinationSchoolName: transferType === 'external_school' ? destinationSchoolName : undefined,
        destinationSchoolCity: transferType === 'external_school' ? destinationSchoolCity : undefined,
        reason,
        effectiveDate,
        issueTransferCertificate: issueTc,
      },
      session
    );

    setIsRequestModalOpen(false);
    reload();
  };

  const getStatusBadge = (status: TransferRequestStatus) => {
    switch (status) {
      case 'completed':
        return <Badge variant="emerald" size="xs">COMPLETED</Badge>;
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
            <option value="all">All Request Statuses</option>
            <option value="clearance_in_progress">Clearance In Progress</option>
            <option value="completed">Completed & Finalized</option>
            <option value="approved">Approved</option>
            <option value="submitted">Submitted</option>
          </select>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsRequestModalOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Initiate Transfer Request
        </Button>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <CardHeader className="py-4 px-6 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Campus Relocation & Inter-School Transfers</CardTitle>
            <CardDescription className="text-xs">
              Every departure is governed by multi-department clearance (Finance, Transport, Library, Academic, Administration).
            </CardDescription>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            {transfers.filter((t) => t.status === 'clearance_in_progress').length} In Clearance Queue
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-4">Student & Admission</th>
                  <th className="py-3 px-4">Transfer Type</th>
                  <th className="py-3 px-4">Origin & Destination</th>
                  <th className="py-3 px-4">Effective Date</th>
                  <th className="py-3 px-4">Clearance Status</th>
                  <th className="py-3 px-4">Request Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transfers.length > 0 ? (
                  transfers.map((t) => {
                    const clr = t.clearanceId ? studentClearanceService.getClearanceById(t.clearanceId) : undefined;
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono">
                          <span className="font-bold text-slate-900 block">{t.studentName}</span>
                          <span className="text-[11px] text-slate-500">{t.admissionNumber}</span>
                        </td>

                        <td className="py-3.5 px-4 font-semibold text-slate-800 capitalize">
                          {t.transferType.replace('_', ' ')}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <span className="text-slate-500 text-[10px] block">
                              From: {t.sourceCampusName} ({t.currentClassSectionName})
                            </span>
                            <span className="font-bold text-slate-800 text-[11px] block">
                              To: {t.destinationSchoolName || t.targetCampusName || t.targetClassSectionName || 'Assigned Section'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {t.effectiveDate}
                        </td>

                        <td className="py-3.5 px-4">
                          {clr ? (
                            <button
                              onClick={() => handleOpenClearance(t)}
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
                                (Review Matrix)
                              </span>
                            </button>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {getStatusBadge(t.status)}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleOpenClearance(t)}
                              leftIcon={<FileCheck className="w-3 h-3" />}
                            >
                              Clearance
                            </Button>

                            {t.status !== 'completed' && (
                              <Button
                                variant="primary"
                                size="xs"
                                onClick={() => handleFinalize(t.id)}
                                leftIcon={<CheckCircle2 className="w-3 h-3" />}
                              >
                                Finalize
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
                      No transfer requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* New Request Modal */}
      <Modal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        title="Initiate Official Student Transfer"
        description="Formal transfer routing across campuses or to external accredited institutions."
        size="lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setIsRequestModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmitRequest}
              leftIcon={<ArrowRightLeft className="w-4 h-4" />}
            >
              Submit Transfer & Open Clearance
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitRequest} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              label="Transfer Nature"
              value={transferType}
              onChange={(e) => setTransferType(e.target.value as any)}
              options={[
                { value: 'internal_campus', label: 'Internal Campus Relocation' },
                { value: 'class_section', label: 'Internal Section Reassignment' },
                { value: 'external_school', label: 'External School Departure' },
              ]}
            />
          </div>

          {transferType === 'internal_campus' && (
            <Select
              label="Destination Campus"
              value={targetCampusName}
              onChange={(e) => setTargetCampusName(e.target.value)}
              options={[
                { value: 'West Wing Campus', label: 'West Wing Campus' },
                { value: 'East Botanical Campus', label: 'East Botanical Campus' },
                { value: 'North Valley Campus', label: 'North Valley Campus' },
              ]}
            />
          )}

          {transferType === 'class_section' && (
            <Select
              label="Target Class Section"
              value={targetClassSectionName}
              onChange={(e) => setTargetClassSectionName(e.target.value)}
              options={[
                { value: 'Section 10-A (STEM Honors)', label: 'Section 10-A (STEM Honors)' },
                { value: 'Section 10-B (Humanities & Arts)', label: 'Section 10-B (Humanities & Arts)' },
                { value: 'Section 10-C (Global Studies)', label: 'Section 10-C (Global Studies)' },
              ]}
            />
          )}

          {transferType === 'external_school' && (
            <div className="space-y-3">
              <Input
                label="Destination School & City"
                placeholder="e.g. Cambridge International School, London"
                value={destinationSchoolName}
                onChange={(e) => setDestinationSchoolName(e.target.value)}
                required
              />

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="issueTc"
                  checked={issueTc}
                  onChange={(e) => setIssueTc(e.target.checked)}
                  className="rounded text-slate-900"
                />
                <label htmlFor="issueTc" className="text-slate-800 font-semibold cursor-pointer">
                  Auto-generate official School Transfer Certificate (TC) upon completion
                </label>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Effective Date"
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              required
            />
            <Input
              label="Reason for Relocation"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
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

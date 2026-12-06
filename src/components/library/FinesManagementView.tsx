/**
 * The Great Garden School OS - Library Fines, Waivers & Disputes (Phase 14B)
 * Comprehensive fine assessment, waiver requests, disputes, and Finance settlement:
 * - Direct integration with Finance invoices and receipts (no independent payment engine)
 * - Assessment for overdue, damaged, lost items, and admin processing
 * - Fine waiver workflow with review reasoning
 * - Dispute resolution workflow
 * - CSV export
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Clock,
  Plus,
  Filter,
  Download,
  CreditCard,
  ShieldAlert,
  FileText,
  BadgeCheck,
  XCircle,
  Receipt,
  HelpCircle,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { UserSession } from '../../types/auth';
import {
  LibraryFine,
  FineStatus,
  FineType,
  LibraryFineWaiver,
  LibraryFineDispute,
  LibraryMember,
} from '../../types/library';
import { libraryCirculationService } from '../../services/library/libraryCirculationService';
import { libraryService } from '../../services/library/libraryService';

interface FinesManagementViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const FinesManagementView: React.FC<FinesManagementViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [fines, setFines] = useState<LibraryFine[]>(libraryCirculationService.getFines());
  const [waivers, setWaivers] = useState<LibraryFineWaiver[]>(libraryCirculationService.getWaivers());
  const [disputes, setDisputes] = useState<LibraryFineDispute[]>(
    libraryCirculationService.getDisputes()
  );
  const [members, setMembers] = useState<LibraryMember[]>(libraryService.getAllMembers());

  const [mainTab, setMainTab] = useState<'FINES' | 'WAIVERS' | 'DISPUTES'>('FINES');
  const [statusFilter, setStatusFilter] = useState<FineStatus | 'OUTSTANDING' | 'ALL'>('OUTSTANDING');
  const [typeFilter, setTypeFilter] = useState<FineType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isManualAssessOpen, setIsManualAssessOpen] = useState(false);
  const [assessMemberId, setAssessMemberId] = useState('');
  const [assessType, setAssessType] = useState<FineType>('DAMAGED');
  const [assessAmountDollars, setAssessAmountDollars] = useState('15.00');
  const [assessReason, setAssessReason] = useState('');
  const [assessError, setAssessError] = useState<string | null>(null);

  // Settle via Finance Modal
  const [settlingFine, setSettlingFine] = useState<LibraryFine | null>(null);
  const [financeInvoiceId, setFinanceInvoiceId] = useState('INV-2026-0901');
  const [financeReceiptId, setFinanceReceiptId] = useState('REC-2026-4412');
  const [settleAmountDollars, setSettleAmountDollars] = useState('');

  // Review Waiver Modal
  const [reviewingWaiver, setReviewingWaiver] = useState<LibraryFineWaiver | null>(null);
  const [waiverApprovalNotes, setWaiverApprovalNotes] = useState('');

  // Status Notification
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const refresh = () => {
      setFines(libraryCirculationService.getFines());
      setWaivers(libraryCirculationService.getWaivers());
      setDisputes(libraryCirculationService.getDisputes());
      setMembers(libraryService.getAllMembers());
    };
    const unsub = libraryCirculationService.subscribe(refresh);
    return () => unsub();
  }, []);

  // Filter fines
  const filteredFines = fines.filter((f) => {
    if (selectedBranchId !== 'ALL' && f.branchId && f.branchId !== selectedBranchId) return false;
    if (typeFilter !== 'ALL' && f.type !== typeFilter) return false;

    if (statusFilter === 'OUTSTANDING') {
      if (f.outstandingAmountMinor <= 0) return false;
    } else if (statusFilter !== 'ALL') {
      if (f.status !== statusFilter) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = f.fineNumber.toLowerCase().includes(q);
      const matchMem = f.memberName.toLowerCase().includes(q) || f.memberNumber.toLowerCase().includes(q);
      const matchReason = f.reason.toLowerCase().includes(q);
      if (!matchNum && !matchMem && !matchReason) return false;
    }
    return true;
  });

  // Calculate totals
  const totalOutstandingMinor = fines.reduce((sum, f) => sum + f.outstandingAmountMinor, 0);
  const totalCollectedMinor = fines.reduce((sum, f) => sum + f.paidAmountMinor, 0);
  const totalWaivedMinor = fines.reduce((sum, f) => sum + f.waivedAmountMinor, 0);

  // Manual Fine Assessment
  const handleExecuteAssess = () => {
    if (!assessMemberId) {
      setAssessError('Please select a patron account.');
      return;
    }
    const cents = Math.round(parseFloat(assessAmountDollars) * 100);
    if (isNaN(cents) || cents <= 0) {
      setAssessError('Please enter a valid fine amount greater than $0.00.');
      return;
    }
    if (!assessReason.trim()) {
      setAssessError('Please provide a descriptive reason.');
      return;
    }

    const member = members.find((m) => m.id === assessMemberId);
    if (!member) return;

    const fine = libraryCirculationService.createFineRecord({
      memberId: member.id,
      memberNumber: member.memberNumber,
      memberName: member.fullName,
      memberType: member.memberType,
      studentId: member.admissionNumberOrEmpCode,
      branchId: selectedBranchId !== 'ALL' ? selectedBranchId : member.branchId,
      branchName: member.branchName,
      campusId: member.campusId,
      organizationId: member.organizationId,
      type: assessType,
      amountMinor: cents,
      currency: 'USD',
      reason: assessReason,
      session,
    });

    setActionMessage({
      type: 'success',
      text: `Fine #${fine.fineNumber} for $${(fine.amountMinor / 100).toFixed(2)} assessed to ${member.fullName}.`,
    });
    setIsManualAssessOpen(false);
    setAssessMemberId('');
    setAssessReason('');
    setAssessError(null);
  };

  // Settle via Finance
  const handleExecuteSettleWithFinance = () => {
    if (!settlingFine) return;
    const cents = settleAmountDollars
      ? Math.round(parseFloat(settleAmountDollars) * 100)
      : settlingFine.outstandingAmountMinor;

    const res = libraryCirculationService.settleFineWithFinance(
      settlingFine.id,
      {
        amountPaidMinor: cents,
        financeInvoiceId: financeInvoiceId || undefined,
        financeReceiptId: financeReceiptId || undefined,
      },
      session
    );

    if (res.success) {
      setActionMessage({
        type: 'success',
        text: `Settlement of $${(cents / 100).toFixed(2)} recorded linked to Finance receipt "${financeReceiptId}".`,
      });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Failed to settle fine.' });
    }
    setSettlingFine(null);
  };

  // Review Waiver
  const handleReviewWaiver = (approved: boolean) => {
    if (!reviewingWaiver) return;
    const res = libraryCirculationService.reviewWaiverRequest(
      reviewingWaiver.id,
      {
        status: approved ? 'APPROVED' : 'REJECTED',
        reviewNotes: waiverApprovalNotes || (approved ? 'Approved by librarian' : 'Declined'),
      },
      session
    );

    if (res.success) {
      setActionMessage({
        type: 'success',
        text: `Waiver request #${reviewingWaiver.id.substring(0, 8)} ${approved ? 'approved and applied' : 'rejected'}.`,
      });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Failed to review waiver.' });
    }
    setReviewingWaiver(null);
    setWaiverApprovalNotes('');
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Fine Number',
      'Status',
      'Type',
      'Borrower Name',
      'Member Number',
      'Original Amount ($)',
      'Paid ($)',
      'Waived ($)',
      'Outstanding ($)',
      'Reason',
      'Finance Invoice',
      'Finance Receipt',
      'Assessed Date',
    ];
    const rows = filteredFines.map((f) => [
      f.fineNumber,
      f.status,
      f.fineType,
      `"${f.memberName}"`,
      f.memberNumber,
      (f.amountMinor / 100).toFixed(2),
      (f.paidAmountMinor / 100).toFixed(2),
      (f.waivedAmountMinor / 100).toFixed(2),
      (f.outstandingAmountMinor / 100).toFixed(2),
      `"${f.reason}"`,
      f.financeInvoiceId || '',
      f.financeReceiptId || '',
      f.assessedAt?.split('T')[0],
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `library_fines_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Action Notification */}
      {actionMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span className="font-semibold">{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-xs font-bold opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Financial Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700">
            <span>Outstanding Fines</span>
            <AlertCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            ${(totalOutstandingMinor / 100).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Pending settlement via Finance</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>Collected & Settled</span>
            <BadgeCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-800 mt-2">
            ${(totalCollectedMinor / 100).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Linked to school invoices / receipts</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
            <span>Authorized Waivers</span>
            <Receipt className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-700 mt-2">
            ${(totalWaivedMinor / 100).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Approved relief / disputes</p>
        </div>
      </div>

      {/* Main Mode Tabs: Fines vs Waivers vs Disputes */}
      <div className="flex border-b border-slate-200 gap-2 text-xs font-semibold">
        <button
          onClick={() => setMainTab('FINES')}
          className={`py-2.5 px-4 border-b-2 transition-all cursor-pointer ${
            mainTab === 'FINES'
              ? 'border-indigo-600 text-indigo-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Fine Assessment & Ledger ({fines.length})
        </button>
        <button
          onClick={() => setMainTab('WAIVERS')}
          className={`py-2.5 px-4 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            mainTab === 'WAIVERS'
              ? 'border-indigo-600 text-indigo-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Waiver Applications</span>
          {waivers.filter((w) => w.status === 'PENDING').length > 0 && (
            <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              {waivers.filter((w) => w.status === 'PENDING').length}
            </span>
          )}
        </button>
        <button
          onClick={() => setMainTab('DISPUTES')}
          className={`py-2.5 px-4 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            mainTab === 'DISPUTES'
              ? 'border-indigo-600 text-indigo-700 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Patron Disputes</span>
          {disputes.filter((d) => d.status === 'OPEN').length > 0 && (
            <span className="bg-rose-100 text-rose-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              {disputes.filter((d) => d.status === 'OPEN').length}
            </span>
          )}
        </button>
      </div>

      {/* ======================================================== */}
      {/* FINES LEDGER VIEW */}
      {/* ======================================================== */}
      {mainTab === 'FINES' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 flex-1 max-w-md">
                <div className="relative w-full">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by fine #, patron, reason..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-xl px-3 py-2 font-medium focus:outline-none"
                >
                  <option value="ALL">All Fine Types</option>
                  <option value="OVERDUE">Overdue Borrowing</option>
                  <option value="DAMAGED_BOOK">Physical Book Damage</option>
                  <option value="LOST_BOOK_REPLACEMENT">Lost Item Replacement</option>
                  <option value="ADMINISTRATIVE">Administrative</option>
                </select>

                <Button
                  onClick={() => {
                    setIsManualAssessOpen(true);
                    setAssessError(null);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 px-4 py-2 rounded-xl shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Manual Assessment</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCSV}
                  className="text-xs text-slate-700 gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </Button>
              </div>
            </div>

            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 text-xs">
              {(
                [
                  { id: 'OUTSTANDING', label: 'Unpaid / Outstanding' },
                  { id: 'ALL', label: 'All Records' },
                  { id: 'PAID', label: 'Settled / Paid' },
                  { id: 'WAIVED', label: 'Waived' },
                  { id: 'DISPUTED', label: 'Disputed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id as any)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Fine # / Type</th>
                    <th className="py-3 px-4">Patron</th>
                    <th className="py-3 px-4">Reason & Details</th>
                    <th className="py-3 px-4">Amount & Status</th>
                    <th className="py-3 px-4">Finance Integration</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredFines.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No library fine records located.
                      </td>
                    </tr>
                  ) : (
                    filteredFines.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 align-top">
                          <div className="font-mono font-bold text-slate-900">{f.fineNumber}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{f.type}</div>
                          <div className="text-[10px] text-slate-400">
                            {f.assessedAt?.split('T')[0]}
                          </div>
                        </td>

                        <td className="py-3 px-4 align-top">
                          <div className="font-semibold text-slate-900">{f.memberName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {f.memberNumber} • {f.memberType}
                          </div>
                        </td>

                        <td className="py-3 px-4 align-top">
                          <div className="text-slate-800 font-medium">{f.reason}</div>
                          {f.loanNumber && (
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                              Linked Loan: {f.loanNumber}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 align-top">
                          <div className="font-bold text-slate-900 text-sm">
                            ${(f.outstandingAmountMinor / 100).toFixed(2)}
                            {f.outstandingAmountMinor !== f.amountMinor && (
                              <span className="text-[11px] font-normal text-slate-400 ml-1">
                                (of ${(f.amountMinor / 100).toFixed(2)})
                              </span>
                            )}
                          </div>
                          <div className="mt-1">
                            <Badge
                              variant={
                                f.status === 'PAID'
                                  ? 'emerald'
                                  : f.status === 'WAIVED'
                                  ? 'slate'
                                  : f.status === 'DISPUTED'
                                  ? 'amber'
                                  : 'rose'
                              }
                              size="xs"
                            >
                              {f.status}
                            </Badge>
                          </div>
                        </td>

                        <td className="py-3 px-4 align-top">
                          {f.financeReceiptId || f.financeInvoiceId ? (
                            <div className="text-[11px] font-mono text-emerald-800 space-y-0.5">
                              {f.financeReceiptId && <div>Rec: {f.financeReceiptId}</div>}
                              {f.financeInvoiceId && <div>Inv: {f.financeInvoiceId}</div>}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Unlinked</span>
                          )}
                        </td>

                        <td className="py-3 px-4 align-top text-right space-x-1 whitespace-nowrap">
                          {f.outstandingAmountMinor > 0 && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setSettlingFine(f);
                                setSettleAmountDollars((f.outstandingAmountMinor / 100).toFixed(2));
                              }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-2.5 py-1 gap-1"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Settle with Finance</span>
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* WAIVER APPLICATIONS VIEW */}
      {/* ======================================================== */}
      {mainTab === 'WAIVERS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Fine Waiver Applications</h3>
              <p className="text-xs text-slate-500">
                Staff/patron requests for partial or full fee forgiveness.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Fine #</th>
                  <th className="py-3 px-4">Patron</th>
                  <th className="py-3 px-4">Reason for Request</th>
                  <th className="py-3 px-4">Requested Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {waivers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No waiver requests on record.
                    </td>
                  </tr>
                ) : (
                  waivers.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 align-top font-mono font-bold text-slate-900">
                        {w.fineNumber}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-900">{w.memberName}</div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-xs">
                        <div className="text-slate-800">{w.reason}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Requested: {w.requestedAt?.split('T')[0]}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top font-bold text-slate-900">
                        ${(w.amountMinor / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <Badge
                          variant={
                            w.status === 'APPROVED'
                              ? 'emerald'
                              : w.status === 'REJECTED'
                              ? 'rose'
                              : 'amber'
                          }
                          size="xs"
                        >
                          {w.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 align-top text-right space-x-1 whitespace-nowrap">
                        {w.status === 'PENDING' && (
                          <Button
                            size="sm"
                            onClick={() => setReviewingWaiver(w)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-2.5 py-1"
                          >
                            Review Waiver
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* DISPUTES VIEW */}
      {/* ======================================================== */}
      {mainTab === 'DISPUTES' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Patron Fine Disputes</h3>
              <p className="text-xs text-slate-500">
                Formal disputes challenging book return timestamps or condition grades.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Fine #</th>
                  <th className="py-3 px-4">Patron</th>
                  <th className="py-3 px-4">Dispute Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Resolution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {disputes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No active disputes recorded.
                    </td>
                  </tr>
                ) : (
                  disputes.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 align-top font-mono font-bold text-slate-900">
                        {d.fineNumber}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-900">{d.memberName}</div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-sm">
                        <div className="text-slate-800">{d.reason}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Filed: {d.disputedAt?.split('T')[0]}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <Badge
                          variant={
                            d.status === 'RESOLVED'
                              ? 'emerald'
                              : d.status === 'REJECTED'
                              ? 'rose'
                              : 'amber'
                          }
                          size="xs"
                        >
                          {d.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 align-top text-xs text-slate-600">
                        {d.resolutionDetails || 'Pending investigation'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Fine Assessment Modal */}
      {isManualAssessOpen && (
        <Modal
          isOpen={isManualAssessOpen}
          onClose={() => setIsManualAssessOpen(false)}
          title="Manual Fine Assessment"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            {assessError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{assessError}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Select Library Patron:
              </label>
              <select
                value={assessMemberId}
                onChange={(e) => setAssessMemberId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
              >
                <option value="">-- Choose Member --</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.memberNumber} • {m.memberType})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Assessment Category:
              </label>
              <select
                value={assessType}
                onChange={(e) => setAssessType(e.target.value as FineType)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              >
                <option value="DAMAGED">Physical Damage (Torn pages, water, binding)</option>
                <option value="LOST">Lost Material Replacement Fee</option>
                <option value="REPLACEMENT">Book Replacement Surcharge</option>
                <option value="ADMINISTRATIVE">Administrative / Reprocessing Fee</option>
                <option value="OVERDUE">Manual Overdue Assessment</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Fine Amount ($ USD):
              </label>
              <input
                type="number"
                step="0.01"
                min="0.50"
                value={assessAmountDollars}
                onChange={(e) => setAssessAmountDollars(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Detailed Reason:
              </label>
              <input
                type="text"
                placeholder="e.g. Broken hardcover binding on Chemistry Textbook"
                value={assessReason}
                onChange={(e) => setAssessReason(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsManualAssessOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteAssess}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Assess Fine
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Settle with Finance Modal */}
      {settlingFine && (
        <Modal
          isOpen={!!settlingFine}
          onClose={() => setSettlingFine(null)}
          title={`Settle Fine #${settlingFine.fineNumber} via Finance`}
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <div>
                Patron: <span className="font-bold">{settlingFine.memberName}</span>
              </div>
              <div>
                Reason: <span>{settlingFine.reason}</span>
              </div>
              <div>
                Total Outstanding:{' '}
                <span className="font-bold text-rose-700">
                  ${(settlingFine.outstandingAmountMinor / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 text-xs flex items-start gap-2">
              <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                Fines integrate directly with the central School OS Finance ledger. Record the Finance Invoice or Cash Receipt reference below.
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Finance Receipt Reference #:
              </label>
              <input
                type="text"
                value={financeReceiptId}
                onChange={(e) => setFinanceReceiptId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Finance Invoice Reference # (Optional):
              </label>
              <input
                type="text"
                value={financeInvoiceId}
                onChange={(e) => setFinanceInvoiceId(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Amount Settled ($ USD):
              </label>
              <input
                type="number"
                step="0.01"
                value={settleAmountDollars}
                onChange={(e) => setSettleAmountDollars(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setSettlingFine(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteSettleWithFinance}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
              >
                Confirm Settlement
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Review Waiver Modal */}
      {reviewingWaiver && (
        <Modal
          isOpen={!!reviewingWaiver}
          onClose={() => setReviewingWaiver(null)}
          title="Review Fine Waiver Application"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <div>
                Fine #: <span className="font-mono">{reviewingWaiver.fineNumber}</span>
              </div>
              <div>
                Patron: <span className="font-bold">{reviewingWaiver.memberName}</span>
              </div>
              <div>
                Requested Waiver:{' '}
                <span className="font-bold text-slate-900">
                  ${(reviewingWaiver.amountMinor / 100).toFixed(2)}
                </span>
              </div>
              <div>
                Petition Reason: <i>"{reviewingWaiver.reason}"</i>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Librarian Review Notes:
              </label>
              <input
                type="text"
                placeholder="e.g. Documented medical leave confirmed with school nurse"
                value={waiverApprovalNotes}
                onChange={(e) => setWaiverApprovalNotes(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleReviewWaiver(false)}
                className="text-rose-700 border-rose-200 hover:bg-rose-50 font-bold"
              >
                Reject Waiver
              </Button>
              <Button
                size="sm"
                onClick={() => handleReviewWaiver(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Approve & Waive Fine
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

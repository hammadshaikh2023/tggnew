/**
 * The Great Garden School OS - Library Loan Registry & Overdue Manager (Phase 14B)
 * Comprehensive management of all active, overdue, returned, and recalled loans:
 * - Real-time filtering by status, branch, member type, and search queries
 * - Policy-governed renewals with max renewal validation and hold check
 * - Book recalls (expediting due dates)
 * - Declare Lost workflow (with institutional replacement cost calculation)
 * - On-demand Overnight / Overdue scanner triggering
 * - CSV export
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  Download,
  Filter,
  DollarSign,
  ShieldAlert,
  ArrowUpRight,
  Printer,
  FileSpreadsheet,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';
import { UserSession } from '../../types/auth';
import {
  LibraryLoan,
  LoanStatus,
  CopyCondition,
} from '../../types/library';
import { libraryCirculationService } from '../../services/library/libraryCirculationService';
import { libraryService } from '../../services/library/libraryService';

interface LoanRegistryViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const LoanRegistryView: React.FC<LoanRegistryViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [loans, setLoans] = useState<LibraryLoan[]>(libraryCirculationService.getLoans());
  const [statusFilter, setStatusFilter] = useState<LoanStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [memberTypeFilter, setMemberTypeFilter] = useState<string>('ALL');

  // Modals
  const [renewingLoan, setRenewingLoan] = useState<LibraryLoan | null>(null);
  const [renewDays, setRenewDays] = useState(14);
  const [recallingLoan, setRecallingLoan] = useState<LibraryLoan | null>(null);
  const [recallDays, setRecallDays] = useState(3);
  const [declaringLostLoan, setDeclaringLostLoan] = useState<LibraryLoan | null>(null);
  const [returningLoan, setReturningLoan] = useState<LibraryLoan | null>(null);
  const [returnCondition, setReturnCondition] = useState<CopyCondition>('GOOD');
  const [returnNotes, setReturnNotes] = useState('');

  // Overdue Scanner Modal
  const [isScannerRunning, setIsScannerRunning] = useState(false);
  const [scannerResult, setScannerResult] = useState<{
    totalScanned: number;
    newlyOverdue: number;
    finesUpdatedOrCreated: number;
    totalOverdue: number;
  } | null>(null);

  // Status message
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const refresh = () => {
      setLoans(libraryCirculationService.getLoans());
    };
    const unsub = libraryCirculationService.subscribe(refresh);
    return () => unsub();
  }, []);

  // Filter loans
  const filteredLoans = loans.filter((l) => {
    if (selectedBranchId !== 'ALL' && l.branchId !== selectedBranchId) return false;
    if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
    if (memberTypeFilter !== 'ALL' && l.memberType !== memberTypeFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNumber = l.loanNumber.toLowerCase().includes(q);
      const matchMember = l.memberName.toLowerCase().includes(q) || l.memberNumber.toLowerCase().includes(q);
      const matchBook = l.items.some(
        (i) =>
          i.bookTitle.toLowerCase().includes(q) ||
          i.accessionNumber.toLowerCase().includes(q) ||
          (i.barcode && i.barcode.toLowerCase().includes(q))
      );
      if (!matchNumber && !matchMember && !matchBook) return false;
    }
    return true;
  });

  const todayStr = new Date().toISOString().split('T')[0];

  // Actions
  const handleExecuteRenew = () => {
    if (!renewingLoan) return;
    const res = libraryCirculationService.renewLoan(
      renewingLoan.id,
      { customDays: Number(renewDays) },
      session
    );
    if (res.success) {
      setActionMessage({ type: 'success', text: `Loan #${renewingLoan.loanNumber} renewed successfully until ${res.loan?.dueDate}.` });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Renewal failed.' });
    }
    setRenewingLoan(null);
  };

  const handleExecuteRecall = () => {
    if (!recallingLoan) return;
    const res = libraryCirculationService.recallLoan(
      recallingLoan.id,
      {
        recallReason: 'Administrative recall for academic reserve or waiting reservation',
        expeditedDays: Number(recallDays),
      },
      session
    );
    if (res.success) {
      setActionMessage({ type: 'success', text: `Loan #${recallingLoan.loanNumber} recalled. Patron notified of expedited due date: ${res.loan?.dueDate}.` });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Recall failed.' });
    }
    setRecallingLoan(null);
  };

  const handleExecuteDeclareLost = () => {
    if (!declaringLostLoan) return;
    const copyId = declaringLostLoan.items[0]?.copyId;
    if (!copyId) return;

    const res = libraryCirculationService.declareLost(
      copyId,
      {
        loanId: declaringLostLoan.id,
        reason: 'Declared lost by patron/staff during registry review',
      },
      session
    );
    if (res.success) {
      setActionMessage({
        type: 'success',
        text: `Book marked LOST. Replacement fine of $${((res.fine?.amountMinor || 0) / 100).toFixed(2)} assessed.`,
      });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Failed to declare lost.' });
    }
    setDeclaringLostLoan(null);
  };

  const handleExecuteReturn = () => {
    if (!returningLoan) return;
    const copyId = returningLoan.items[0]?.copyId;
    if (!copyId) return;

    const res = libraryCirculationService.returnCopy(
      {
        copyIdentifier: copyId,
        returnCondition,
        conditionNotes: returnNotes,
      },
      session
    );
    if (res.success) {
      setActionMessage({ type: 'success', text: `Loan #${returningLoan.loanNumber} marked as returned.` });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Return failed.' });
    }
    setReturningLoan(null);
    setReturnNotes('');
  };

  // Run Overdue Scanner
  const handleRunScanner = () => {
    setIsScannerRunning(true);
    setTimeout(() => {
      const result = libraryCirculationService.processOverdueLoans(session);
      setScannerResult(result);
      setIsScannerRunning(false);
    }, 400);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Loan Number',
      'Status',
      'Borrower Name',
      'Member Number',
      'Member Type',
      'Book Title',
      'Accession Number',
      'Issue Date',
      'Due Date',
      'Return Date',
      'Renewal Count',
      'Branch',
    ];
    const rows = filteredLoans.map((l) => [
      l.loanNumber,
      l.status,
      `"${l.memberName}"`,
      l.memberNumber,
      l.memberType,
      `"${l.items[0]?.bookTitle || ''}"`,
      l.items[0]?.accessionNumber || '',
      l.issueDate,
      l.dueDate,
      l.returnDate || '',
      l.renewalCount,
      `"${l.branchName}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `library_loans_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const overdueCount = loans.filter((l) => l.status === 'OVERDUE').length;
  const activeCount = loans.filter((l) => l.status === 'ACTIVE').length;

  return (
    <div className="space-y-6">
      {/* Action Notification Banner */}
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

      {/* Control Bar: Filters, Scanner, CSV */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by loan #, member, title, accession #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Member Type Filter */}
            <select
              value={memberTypeFilter}
              onChange={(e) => setMemberTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-xs text-slate-700 rounded-xl px-3 py-2 font-medium focus:outline-none"
            >
              <option value="ALL">All Patron Types</option>
              <option value="STUDENT">Students</option>
              <option value="TEACHER">Teachers</option>
              <option value="STAFF">Staff</option>
            </select>

            {/* Run Overnight Scanner Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleRunScanner}
              disabled={isScannerRunning}
              className="text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50 gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScannerRunning ? 'animate-spin' : ''}`} />
              <span>Run Overdue Scanner</span>
            </Button>

            {/* Export CSV */}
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

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 text-xs">
          {(
            [
              { id: 'ALL', label: 'All Records', count: loans.length },
              { id: 'ACTIVE', label: 'Active Borrowed', count: activeCount },
              { id: 'OVERDUE', label: 'Overdue Items', count: overdueCount },
              {
                id: 'RECALLED',
                label: 'Recalled',
                count: loans.filter((l) => l.status === 'RECALLED').length,
              },
              {
                id: 'RETURNED',
                label: 'Returned History',
                count: loans.filter((l) => l.status === 'RETURNED').length,
              },
              {
                id: 'LOST',
                label: 'Declared Lost',
                count: loans.filter((l) => l.status === 'LOST').length,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? tab.id === 'OVERDUE'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  statusFilter === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Loans Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Loan # / Status</th>
                <th className="py-3 px-4">Book Title & Accession</th>
                <th className="py-3 px-4">Borrower Details</th>
                <th className="py-3 px-4">Dates & Overdue</th>
                <th className="py-3 px-4">Renewals</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No loan records found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredLoans.map((l) => {
                  const isPast = l.dueDate < todayStr && (l.status === 'ACTIVE' || l.status === 'OVERDUE');
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 align-top">
                        <div className="font-mono font-bold text-slate-900">{l.loanNumber}</div>
                        <div className="mt-1">
                          <Badge
                            variant={
                              l.status === 'ACTIVE'
                                ? 'emerald'
                                : l.status === 'OVERDUE'
                                ? 'rose'
                                : l.status === 'RECALLED'
                                ? 'amber'
                                : l.status === 'RETURNED'
                                ? 'blue'
                                : 'slate'
                            }
                            size="xs"
                          >
                            {l.status}
                          </Badge>
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="font-bold text-slate-900 line-clamp-1">
                          {l.items[0]?.bookTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          Acc: {l.items[0]?.accessionNumber} • BC: {l.items[0]?.barcode || 'N/A'}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{l.branchName}</div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-900">{l.memberName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {l.memberNumber} • {l.memberType}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="text-[11px]">
                          <span className="text-slate-400">Issued:</span> {l.issueDate}
                        </div>
                        <div
                          className={`text-[11px] font-semibold mt-0.5 ${
                            isPast ? 'text-rose-600 font-bold' : 'text-slate-800'
                          }`}
                        >
                          <span className="text-slate-400 font-normal">Due:</span> {l.dueDate}
                        </div>
                        {l.returnDate && (
                          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                            <span className="text-slate-400 font-normal">Returned:</span>{' '}
                            {l.returnDate}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top">
                        <span className="font-semibold text-slate-800">
                          {l.renewalCount} / {l.maxRenewalsAllowed}
                        </span>
                      </td>

                      <td className="py-3 px-4 align-top text-right space-x-1 whitespace-nowrap">
                        {(l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED') && (
                          <>
                            {/* Return Button */}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setReturningLoan(l);
                                setReturnCondition(l.items[0]?.issueCondition || 'GOOD');
                              }}
                              className="text-xs px-2.5 py-1 text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                            >
                              Check In
                            </Button>

                            {/* Renew Button */}
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={l.renewalCount >= l.maxRenewalsAllowed}
                              onClick={() => setRenewingLoan(l)}
                              className="text-xs px-2.5 py-1 text-slate-700 hover:bg-slate-100"
                            >
                              Renew
                            </Button>

                            {/* Recall Button */}
                            {l.status === 'ACTIVE' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setRecallingLoan(l)}
                                className="text-xs px-2.5 py-1 text-amber-700 border-amber-200 hover:bg-amber-50"
                              >
                                Recall
                              </Button>
                            )}

                            {/* Declare Lost */}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDeclaringLostLoan(l)}
                              className="text-xs px-2.5 py-1 text-rose-700 border-rose-200 hover:bg-rose-50"
                            >
                              Lost
                            </Button>
                          </>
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

      {/* Renew Modal */}
      {renewingLoan && (
        <Modal
          isOpen={!!renewingLoan}
          onClose={() => setRenewingLoan(null)}
          title="Renew Library Borrowing Loan"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <p className="text-slate-600">
              Extend the loan period for <span className="font-bold">{renewingLoan.memberName}</span>{' '}
              on book <span className="font-bold">{renewingLoan.items[0]?.bookTitle}</span>.
            </p>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <div>
                Current Due Date: <span className="font-bold">{renewingLoan.dueDate}</span>
              </div>
              <div>
                Renewals used:{' '}
                <span className="font-bold">
                  {renewingLoan.renewalCount} of {renewingLoan.maxRenewalsAllowed}
                </span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Extension Days:
              </label>
              <select
                value={renewDays}
                onChange={(e) => setRenewDays(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              >
                <option value={7}>7 Additional Days</option>
                <option value={14}>14 Additional Days (Standard)</option>
                <option value={21}>21 Additional Days</option>
                <option value={30}>30 Additional Days (Long term)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setRenewingLoan(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteRenew}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Confirm Renewal
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Recall Modal */}
      {recallingLoan && (
        <Modal
          isOpen={!!recallingLoan}
          onClose={() => setRecallingLoan(null)}
          title="Recall Library Material"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Recalling this title will shorten the patron's active due date and issue a priority recall notice.
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Days permitted before expedited return:
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={recallDays}
                onChange={(e) => setRecallDays(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setRecallingLoan(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteRecall}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold"
              >
                Send Recall Notice
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Declare Lost Modal */}
      {declaringLostLoan && (
        <Modal
          isOpen={!!declaringLostLoan}
          onClose={() => setDeclaringLostLoan(null)}
          title="Declare Book Copy as Lost"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                Declaring this copy as LOST will update catalog physical status to LOST and automatically assess a replacement fine to the borrower according to institutional fee policy.
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <div>
                Title: <span className="font-bold">{declaringLostLoan.items[0]?.bookTitle}</span>
              </div>
              <div>
                Accession #: <span className="font-mono">{declaringLostLoan.items[0]?.accessionNumber}</span>
              </div>
              <div>
                Borrower: <span className="font-bold">{declaringLostLoan.memberName}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setDeclaringLostLoan(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteDeclareLost}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                Confirm Lost & Assess Fine
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Return Modal */}
      {returningLoan && (
        <Modal
          isOpen={!!returningLoan}
          onClose={() => setReturningLoan(null)}
          title={`Check In Loan #${returningLoan.loanNumber}`}
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <div>
                Book: <span className="font-bold">{returningLoan.items[0]?.bookTitle}</span>
              </div>
              <div>
                Accession: <span className="font-mono">{returningLoan.items[0]?.accessionNumber}</span>
              </div>
              <div>
                Borrower: <span className="font-bold">{returningLoan.memberName}</span>
              </div>
              <div>
                Due Date: <span className="font-bold">{returningLoan.dueDate}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Condition on Return:
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {(['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'] as CopyCondition[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setReturnCondition(c)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold text-center border transition-all cursor-pointer ${
                      returnCondition === c
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Inspection / Condition Notes:
              </label>
              <input
                type="text"
                placeholder="Optional notes regarding return condition..."
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setReturningLoan(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleExecuteReturn}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
              >
                Complete Return
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Overnight Scanner Result Modal */}
      {scannerResult && (
        <Modal
          isOpen={!!scannerResult}
          onClose={() => setScannerResult(null)}
          title="Overnight Circulation Scanner Execution Report"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="flex items-center gap-3 p-3 bg-indigo-50 border border-indigo-200 rounded-xl">
              <div className="p-2 bg-indigo-600 text-white rounded-lg">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-indigo-950 text-sm">Batch Scan Complete</h4>
                <p className="text-xs text-indigo-700">
                  Overdue status and automated daily fine accrual rules evaluated.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-semibold block">Total Loans Scanned</span>
                <span className="text-lg font-bold text-slate-800">{scannerResult.totalScanned}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-semibold block">Newly Marked Overdue</span>
                <span className="text-lg font-bold text-rose-600">{scannerResult.newlyOverdue}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-semibold block">Fines Updated/Created</span>
                <span className="text-lg font-bold text-amber-600">
                  {scannerResult.finesUpdatedOrCreated}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-400 font-semibold block">Total Overdue Records</span>
                <span className="text-lg font-bold text-slate-800">{scannerResult.totalOverdue}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button size="sm" onClick={() => setScannerResult(null)} className="bg-slate-900 text-white">
                Acknowledge & Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

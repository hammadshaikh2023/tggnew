/**
 * The Great Garden School OS - Financial Reconciliation & Batches Hub
 * Phase 12C - Bank / Gateway Matching, Settlement Batches & Cash Counter Shifts
 */

import React, { useState, useEffect } from 'react';
import {
  Layers,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Building,
  DollarSign,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Plus,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { ReconciliationRecord, SettlementBatch, CashCollectionSession, BankTransferProof } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { paymentProviderService } from '../../services/finance/paymentProviderService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ReconciliationTabProps {
  session: UserSession | null;
}

export const ReconciliationTab: React.FC<ReconciliationTabProps> = ({ session }) => {
  const [subView, setSubView] = useState<'recon' | 'settlement' | 'cash_sessions' | 'bank_proofs'>('recon');

  const [reconRecords, setReconRecords] = useState<ReconciliationRecord[]>([]);
  const [settlementBatches, setSettlementBatches] = useState<SettlementBatch[]>([]);
  const [cashSessions, setCashSessions] = useState<CashCollectionSession[]>([]);
  const [bankProofs, setBankProofs] = useState<BankTransferProof[]>([]);
  const [selectedProofForReview, setSelectedProofForReview] = useState<BankTransferProof | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [proofFilter, setProofFilter] = useState<'all' | 'under_review' | 'verified' | 'rejected'>('all');

  // Open Cash Session modal
  const [isOpenSessionModalOpen, setIsOpenSessionModalOpen] = useState(false);
  const [openingFloatInput, setOpeningFloatInput] = useState('10000');

  // Close Cash Session modal
  const [closingSession, setClosingSession] = useState<CashCollectionSession | null>(null);
  const [actualCashCountInput, setActualCashCountInput] = useState('');
  const [closingNotes, setClosingNotes] = useState('');

  // Reconcile Record Modal
  const [matchingRecord, setMatchingRecord] = useState<ReconciliationRecord | null>(null);
  const [matchedAmountInput, setMatchedAmountInput] = useState('');
  const [matchStatus, setMatchStatus] = useState<ReconciliationRecord['status']>('matched');
  const [matchNotes, setMatchNotes] = useState('');

  const refreshData = () => {
    setReconRecords(paymentService.getReconciliationRecords());
    setSettlementBatches(paymentService.getSettlementBatches());
    setCashSessions(paymentService.getCashSessions());
    setBankProofs(paymentProviderService.getBankTransferProofs());
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleOpenCashSession = () => {
    try {
      const floatMinor = Math.round((parseFloat(openingFloatInput) || 0) * 100);
      paymentService.openCashSession(floatMinor, session);
      refreshData();
      setIsOpenSessionModalOpen(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCloseCashSession = () => {
    if (!closingSession) return;
    try {
      const actualCountMinor = Math.round((parseFloat(actualCashCountInput) || 0) * 100);
      paymentService.closeCashSession(closingSession.id, actualCountMinor, closingNotes, session);
      refreshData();
      setClosingSession(null);
      setActualCashCountInput('');
      setClosingNotes('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSaveReconRecord = () => {
    if (!matchingRecord) return;
    try {
      const actualSettledMinor = Math.round((parseFloat(matchedAmountInput) || 0) * 100);
      paymentService.updateReconciliationStatus(
        matchingRecord.id,
        matchStatus,
        actualSettledMinor,
        matchNotes,
        session
      );
      refreshData();
      setMatchingRecord(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setSubView('recon')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subView === 'recon' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Bank & Gateway Matching</span>
          </button>

          <button
            onClick={() => setSubView('settlement')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subView === 'settlement' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
            <span>Settlement Batches</span>
          </button>

          <button
            onClick={() => setSubView('cash_sessions')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subView === 'cash_sessions' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5 text-teal-600" />
            <span>Cash Counter Shifts</span>
          </button>

          <button
            onClick={() => setSubView('bank_proofs')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subView === 'bank_proofs' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building className="w-3.5 h-3.5 text-amber-600" />
            <span>Bank Deposit Slips</span>
            {bankProofs.filter((p) => p.status === 'under_review').length > 0 && (
              <span className="px-1.5 py-0.2 bg-amber-500 text-white rounded-full text-[10px] font-bold">
                {bankProofs.filter((p) => p.status === 'under_review').length}
              </span>
            )}
          </button>
        </div>

        {subView === 'cash_sessions' && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsOpenSessionModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-xs gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Open Cash Session</span>
          </Button>
        )}
      </div>

      {/* SUBVIEW 1: RECONCILIATION MATCHING */}
      {subView === 'recon' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Financial Clearing & Settlement Matching</h4>
                <p className="text-xs text-slate-500">
                  Matches internal receipts against bank deposits, payment gateway statements, and merchant fee deductions.
                </p>
              </div>
              <Badge variant="emerald" size="sm">
                {reconRecords.filter((r) => r.status === 'matched').length} Reconciled
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Payment Reference</th>
                    <th className="py-3 px-4">Bank / Channel Statement Ref</th>
                    <th className="py-3 px-4 text-right">Expected Amount</th>
                    <th className="py-3 px-4 text-right">Actual Settled</th>
                    <th className="py-3 px-4 text-right">Variance / Fees</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reconRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-900">{r.paymentNumber}</div>
                        <div className="text-[10px] text-slate-400 capitalize">{r.channel.replace('_', ' ')}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-mono font-semibold text-slate-800">{r.statementReference}</div>
                        <div className="text-[10px] text-slate-500">
                          {new Date(r.reconciliationDate).toLocaleDateString('en-GB')}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-800">
                        {MoneyUtil.format(r.expectedAmountMinor, r.currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        {MoneyUtil.format(r.actualSettledMinor, r.currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-semibold">
                        {r.discrepancyMinor === 0 ? (
                          <span className="text-emerald-700">0.00</span>
                        ) : (
                          <span className="text-rose-600">
                            {MoneyUtil.format(r.discrepancyMinor, r.currency)}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Badge
                          variant={r.status === 'matched' ? 'emerald' : r.status === 'disputed' ? 'rose' : 'amber'}
                          size="sm"
                        >
                          {r.status}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setMatchingRecord(r);
                            setMatchedAmountInput((r.actualSettledMinor / 100).toString());
                            setMatchStatus(r.status);
                            setMatchNotes(r.notes || '');
                          }}
                          className="text-[11px] py-1 px-2.5"
                        >
                          <span>Review</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 2: SETTLEMENT BATCHES */}
      {subView === 'settlement' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200">
              <h4 className="font-bold text-slate-900 text-sm">Online Gateway & Aggregator Payout Batches</h4>
              <p className="text-xs text-slate-500">
                Automated settlement schedules, MDR merchant charges, and net bank deposits.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Batch Number</th>
                    <th className="py-3 px-4">Provider & Period</th>
                    <th className="py-3 px-4 text-center">Transactions</th>
                    <th className="py-3 px-4 text-right">Gross Processed</th>
                    <th className="py-3 px-4 text-right">Gateway Fees</th>
                    <th className="py-3 px-4 text-right">Net Settled</th>
                    <th className="py-3 px-4 text-center">Batch Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {settlementBatches.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-900">{b.batchNumber}</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          Bank Ref: {b.settlementBankRef || 'N/A'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 uppercase">{b.provider}</div>
                        <div className="text-[11px] text-slate-500">
                          {b.startDate} to {b.endDate}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono font-semibold text-slate-800">
                        {b.transactionCount}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-800">
                        {MoneyUtil.format(b.grossAmountMinor, b.currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono text-rose-600 font-semibold">
                        -{MoneyUtil.format(b.feeAmountMinor, b.currency)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700 text-sm">
                        {MoneyUtil.format(b.netSettledMinor, b.currency)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Badge variant={b.status === 'settled' ? 'emerald' : 'amber'} size="sm">
                          {b.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: CASH COUNTER SESSIONS */}
      {subView === 'cash_sessions' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200">
              <h4 className="font-bold text-slate-900 text-sm">Physical Cash Desk Sessions & Shift Balancing</h4>
              <p className="text-xs text-slate-500">
                Opening floats, physical cash tallies, and automated overage/shortage variance checks.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Session Number</th>
                    <th className="py-3 px-4">Cashier & Timing</th>
                    <th className="py-3 px-4 text-right">Opening Float</th>
                    <th className="py-3 px-4 text-right">Cash Received</th>
                    <th className="py-3 px-4 text-right">Expected Total</th>
                    <th className="py-3 px-4 text-right">Actual Count</th>
                    <th className="py-3 px-4 text-right">Variance</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {cashSessions.map((cs) => {
                    const hasDiscrepancy = cs.cashVarianceMinor !== undefined && cs.cashVarianceMinor !== 0;

                    return (
                      <tr key={cs.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {cs.sessionNumber}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{cs.cashierName}</div>
                          <div className="text-[11px] text-slate-500">
                            Opened: {new Date(cs.openedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-slate-800">
                          {MoneyUtil.format(cs.openingFloatMinor, 'PKR')}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900">
                          {MoneyUtil.format(cs.totalCashCollectedMinor, 'PKR')}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                          {MoneyUtil.format(cs.expectedClosingMinor, 'PKR')}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-slate-800">
                          {cs.actualClosingCountMinor !== undefined
                            ? MoneyUtil.format(cs.actualClosingCountMinor, 'PKR')
                            : '—'}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono font-bold">
                          {cs.cashVarianceMinor !== undefined ? (
                            <span className={cs.cashVarianceMinor === 0 ? 'text-emerald-700' : 'text-rose-600'}>
                              {MoneyUtil.format(cs.cashVarianceMinor, 'PKR')}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <Badge
                            variant={cs.status === 'open' ? 'indigo' : cs.status === 'reconciled' ? 'emerald' : 'rose'}
                            size="sm"
                          >
                            {cs.status}
                          </Badge>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {cs.status === 'open' ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setClosingSession(cs);
                                setActualCashCountInput((cs.expectedClosingMinor / 100).toString());
                              }}
                              className="text-[11px] py-1 px-2.5 bg-slate-900 hover:bg-slate-800"
                            >
                              <Lock className="w-3.5 h-3.5 mr-1" />
                              <span>Close & Count</span>
                            </Button>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Session Closed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 4: BANK TRANSFER PROOFS QUEUE */}
      {subView === 'bank_proofs' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Parent Bank Deposit Slips Queue</h4>
                <p className="text-xs text-slate-500">
                  Review offline deposit slips uploaded by parents, compare against bank statements, and confirm payment generation.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {(['all', 'pending', 'verified', 'rejected'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setProofFilter(filter)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                      proofFilter === filter
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[11px]">
                    <th className="p-3">Deposit Slip #</th>
                    <th className="p-3">Bank Name</th>
                    <th className="p-3">Parent / Payer</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bankProofs
                    .filter((p) => (proofFilter === 'all' ? true : p.status === proofFilter))
                    .map((proof) => (
                      <tr key={proof.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3 font-mono font-bold text-slate-900">
                          {proof.depositSlipNumber}
                        </td>
                        <td className="p-3 text-slate-700 font-medium">{proof.bankName}</td>
                        <td className="p-3 text-slate-800">
                          <div>
                            <span className="font-semibold block">{proof.submittedByParentName}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              Student: {proof.studentId}
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">{proof.transactionDate}</td>
                        <td className="p-3 font-mono font-bold text-slate-900">
                          {MoneyUtil.format(proof.amountMinor, proof.currency)}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={
                              proof.status === 'verified'
                                ? 'emerald'
                                : proof.status === 'rejected'
                                ? 'rose'
                                : 'amber'
                            }
                            size="sm"
                          >
                            {proof.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          {proof.status === 'under_review' ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300"
                              onClick={() => {
                                setSelectedProofForReview(proof);
                                setRejectionReasonInput('');
                              }}
                            >
                              Review & Verify
                            </Button>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-mono">
                              {proof.paymentId || 'Settled'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}

                  {bankProofs.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        No bank deposit slips found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Review Bank Transfer Proof Modal */}
      {selectedProofForReview && (
        <Modal
          isOpen={Boolean(selectedProofForReview)}
          onClose={() => setSelectedProofForReview(null)}
          title={`Review Bank Transfer Slip (${selectedProofForReview.depositSlipNumber})`}
          description="Verify receipt against online bank ledger statement and generate confirmed payment."
          size="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Student ID:</span>
                <span className="font-mono font-bold text-slate-800">{selectedProofForReview.studentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Submitted By:</span>
                <span className="font-semibold text-slate-800">
                  {selectedProofForReview.submittedByParentName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bank & Reference:</span>
                <span className="font-mono text-slate-800">
                  {selectedProofForReview.bankName} • {selectedProofForReview.depositSlipNumber}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5">
                <span className="text-slate-500">Amount to Confirm:</span>
                <span className="font-mono font-black text-emerald-700 text-sm">
                  {MoneyUtil.format(selectedProofForReview.amountMinor, selectedProofForReview.currency)}
                </span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Optional Rejection Reason (If rejecting slip)
              </label>
              <input
                type="text"
                value={rejectionReasonInput}
                onChange={(e) => setRejectionReasonInput(e.target.value)}
                placeholder="e.g. Deposit slip amount does not match bank statement credit"
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-200">
              <Button
                variant="outline"
                size="sm"
                className="text-rose-600 hover:bg-rose-50 hover:border-rose-300"
                onClick={() => {
                  paymentProviderService.reviewBankTransferProof(
                    selectedProofForReview.id,
                    'reject',
                    session,
                    rejectionReasonInput || 'Deposit slip unverified against bank ledger'
                  );
                  setSelectedProofForReview(null);
                  refreshData();
                }}
              >
                Reject Slip
              </Button>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedProofForReview(null)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => {
                    paymentProviderService.reviewBankTransferProof(
                      selectedProofForReview.id,
                      'verify',
                      session
                    );
                    setSelectedProofForReview(null);
                    refreshData();
                  }}
                >
                  Verify & Generate Payment
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
      <Modal
        isOpen={isOpenSessionModalOpen}
        onClose={() => setIsOpenSessionModalOpen(false)}
        title="Open Daily Cash Counter Session"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Open a new cash counter shift for processing walk-in fee deposits. Set the physical opening cash float in the drawer.
          </p>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Opening Float Amount (PKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              value={openingFloatInput}
              onChange={(e) => setOpeningFloatInput(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setIsOpenSessionModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleOpenCashSession} className="bg-emerald-600 hover:bg-emerald-700">
              Confirm & Open Session
            </Button>
          </div>
        </div>
      </Modal>

      {/* Close Cash Session Modal */}
      <Modal
        isOpen={Boolean(closingSession)}
        onClose={() => setClosingSession(null)}
        title={`Close Cash Session (${closingSession?.sessionNumber})`}
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Opening Float:</span>
              <span className="font-mono font-bold text-slate-800">
                {MoneyUtil.format(closingSession?.openingFloatMinor || 0, 'PKR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Cash Collected:</span>
              <span className="font-mono font-bold text-slate-800">
                {MoneyUtil.format(closingSession?.totalCashCollectedMinor || 0, 'PKR')}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1 font-bold">
              <span className="text-slate-700">Expected Physical Drawer Total:</span>
              <span className="font-mono text-emerald-700">
                {MoneyUtil.format(closingSession?.expectedClosingMinor || 0, 'PKR')}
              </span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Actual Physical Cash Count (PKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              value={actualCashCountInput}
              onChange={(e) => setActualCashCountInput(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Session Closure Notes</label>
            <input
              type="text"
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="e.g., Physical count exact / Over by ₨ 200..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setClosingSession(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCloseCashSession} className="bg-slate-900 hover:bg-slate-800">
              Close Shift & Lock
            </Button>
          </div>
        </div>
      </Modal>

      {/* Review Reconciliation Record Modal */}
      <Modal
        isOpen={Boolean(matchingRecord)}
        onClose={() => setMatchingRecord(null)}
        title={`Reconciliation Review (${matchingRecord?.paymentNumber})`}
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-500">Expected Settlement:</span>
              <p className="font-mono font-bold text-slate-900">
                {MoneyUtil.format(matchingRecord?.expectedAmountMinor || 0, matchingRecord?.currency || 'PKR')}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Bank Reference:</span>
              <p className="font-mono font-semibold text-slate-800">{matchingRecord?.statementReference}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Actual Settled Amount (PKR)</label>
              <input
                type="number"
                value={matchedAmountInput}
                onChange={(e) => setMatchedAmountInput(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={matchStatus}
                onChange={(e) => setMatchStatus(e.target.value as any)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
              >
                <option value="matched">Matched (Fully Reconciled)</option>
                <option value="disputed">Disputed / Discrepancy Flagged</option>
                <option value="unmatched">Unmatched</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Auditor Reconciliation Notes</label>
            <textarea
              value={matchNotes}
              onChange={(e) => setMatchNotes(e.target.value)}
              rows={2}
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setMatchingRecord(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveReconRecord} className="bg-emerald-600 hover:bg-emerald-700">
              Save Status
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

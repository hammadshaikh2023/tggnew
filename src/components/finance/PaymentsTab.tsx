/**
 * The Great Garden School OS - Institutional Payments & Cash Desk Tab
 * Phase 12C - Payments, Allocations, Counter Operations & Bank Verifications
 */

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  Plus,
  ArrowUpRight,
  Receipt,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  DollarSign,
  Download,
  Building,
  MoreVertical,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Payment, OfficialReceipt, PaymentStatus, PaymentMethodType } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { RecordPaymentModal } from './RecordPaymentModal';
import { OfficialReceiptModal } from './OfficialReceiptModal';
import { AllocatePaymentModal } from './AllocatePaymentModal';
import { VerifyBankTransferModal } from './VerifyBankTransferModal';
import { ProcessChequeModal } from './ProcessChequeModal';
import { ReversePaymentModal } from './ReversePaymentModal';
import { RequestRefundModal } from './RequestRefundModal';

interface PaymentsTabProps {
  session: UserSession | null;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({ session }) => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [metrics, setMetrics] = useState<any>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');

  // Modals
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<OfficialReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  const [paymentToAllocate, setPaymentToAllocate] = useState<Payment | null>(null);
  const [isAllocateModalOpen, setIsAllocateModalOpen] = useState(false);

  const [paymentToVerify, setPaymentToVerify] = useState<Payment | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);

  const [paymentToProcessCheque, setPaymentToProcessCheque] = useState<Payment | null>(null);
  const [isProcessChequeOpen, setIsProcessChequeOpen] = useState(false);

  const [paymentToReverse, setPaymentToReverse] = useState<Payment | null>(null);
  const [isReverseModalOpen, setIsReverseModalOpen] = useState(false);

  const [paymentToRefund, setPaymentToRefund] = useState<Payment | null>(null);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);

  const refreshData = () => {
    setPayments(paymentService.getPayments());
    setMetrics(paymentService.getPaymentMetrics());
  };

  useEffect(() => {
    refreshData();
  }, []);

  const filteredPayments = payments.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (methodFilter !== 'all' && p.method !== methodFilter) return false;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchNum = p.paymentNumber.toLowerCase().includes(term);
      const matchStd = p.studentName.toLowerCase().includes(term);
      const matchAdm = p.admissionNumber.toLowerCase().includes(term);
      const matchPayer = p.payerName.toLowerCase().includes(term);
      const matchRef = p.externalReference?.toLowerCase().includes(term) || false;
      const matchRec = p.receiptNumber?.toLowerCase().includes(term) || false;
      return matchNum || matchStd || matchAdm || matchPayer || matchRef || matchRec;
    }
    return true;
  });

  const handleOpenReceiptForPayment = (payment: Payment) => {
    const rec = paymentService.getReceiptByPaymentId(payment.id);
    if (rec) {
      setSelectedReceipt(rec);
      setIsReceiptModalOpen(true);
    } else {
      alert('No official receipt found for this payment (e.g. pending clearance or failed).');
    }
  };

  const getStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'confirmed':
        return <Badge variant="emerald" size="sm">Confirmed</Badge>;
      case 'pending':
        return <Badge variant="amber" size="sm">Pending Verification</Badge>;
      case 'partially_refunded':
        return <Badge variant="indigo" size="sm">Partially Refunded</Badge>;
      case 'refunded':
        return <Badge variant="slate" size="sm">Fully Refunded</Badge>;
      case 'reversed':
        return <Badge variant="rose" size="sm">Reversed</Badge>;
      case 'failed':
        return <Badge variant="rose" size="sm">Failed / Rejected</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Collected</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-2">
            {MoneyUtil.format(metrics?.totalCollectedMinor || 0, 'PKR')}
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{metrics?.confirmedCount || 0} confirmed payments</span>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Today's Collections</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-2">
            {MoneyUtil.format(metrics?.todayCollectedMinor || 0, 'PKR')}
          </div>
          <p className="text-xs text-slate-500 mt-1">Cash desk & online gateway receipts</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unapplied Advances</span>
            <div className="p-2 bg-teal-50 text-teal-600 rounded-xl">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-teal-700 mt-2">
            {MoneyUtil.format(metrics?.unappliedAdvancesMinor || 0, 'PKR')}
          </div>
          <p className="text-xs text-slate-500 mt-1">Credit pool ready for invoice allocation</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending Clearance</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-amber-700 mt-2">
            {metrics?.pendingVerificationsCount || 0}
          </div>
          <p className="text-xs text-slate-500 mt-1">Bank slips & cheques awaiting verification</p>
        </div>
      </div>

      {/* Action Bar & Search / Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Payment #, Receipt #, Student, Admission #..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="partially_refunded">Partially Refunded</option>
              <option value="reversed">Reversed</option>
              <option value="failed">Failed / Rejected</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="p-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-700"
            >
              <option value="all">All Payment Methods</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash Desk</option>
              <option value="cheque">Cheque</option>
              <option value="online">Online Gateway</option>
              <option value="card">Point of Sale (POS)</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsRecordModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 gap-1.5 shadow-xs text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment</span>
          </Button>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Payment & Receipt</th>
                <th className="py-3 px-4">Student & Class</th>
                <th className="py-3 px-4">Payer & Contact</th>
                <th className="py-3 px-4">Method & Channel</th>
                <th className="py-3 px-4 text-right">Amount (PKR)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No payment records match the current filters.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => {
                  const hasUnapplied = payment.unappliedAmountMinor > 0;
                  const isBankPending =
                    payment.method === 'bank_transfer' &&
                    payment.bankDetails?.verificationStatus === 'unverified';
                  const isChequePending =
                    payment.method === 'cheque' &&
                    payment.chequeDetails?.clearanceStatus === 'received';

                  return (
                    <tr key={payment.id} className="hover:bg-slate-50 transition-colors">
                      {/* Payment & Receipt */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                          {payment.paymentNumber}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(payment.paymentDate).toLocaleDateString('en-GB')}
                        </div>
                        {payment.receiptNumber && (
                          <div className="font-mono text-[10px] text-emerald-700 font-semibold mt-0.5 flex items-center gap-1">
                            <Receipt className="w-3 h-3" />
                            {payment.receiptNumber}
                          </div>
                        )}
                      </td>

                      {/* Student & Class */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{payment.studentName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{payment.admissionNumber}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {payment.className || 'Academic Section'}
                        </div>
                      </td>

                      {/* Payer & Contact */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{payment.payerName}</div>
                        <div className="text-[11px] text-slate-500 capitalize">
                          {payment.payerRelationship}
                        </div>
                        {payment.payerContact?.phone && (
                          <div className="text-[10px] font-mono text-slate-400">
                            {payment.payerContact.phone}
                          </div>
                        )}
                      </td>

                      {/* Method & Channel */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 uppercase text-[11px] flex items-center gap-1">
                          {payment.method === 'bank_transfer' && <Building className="w-3.5 h-3.5 text-blue-600" />}
                          {payment.method === 'cash' && <DollarSign className="w-3.5 h-3.5 text-emerald-600" />}
                          {payment.method === 'cheque' && <FileText className="w-3.5 h-3.5 text-amber-600" />}
                          {payment.method === 'online' && <CreditCard className="w-3.5 h-3.5 text-indigo-600" />}
                          <span>{payment.method.replace('_', ' ')}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 capitalize">
                          {payment.channel.replace('_', ' ')}
                        </div>
                        {payment.externalReference && (
                          <div className="font-mono text-[10px] text-slate-400 truncate max-w-[130px]" title={payment.externalReference}>
                            Ref: {payment.externalReference}
                          </div>
                        )}
                      </td>

                      {/* Amount Details */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-mono font-bold text-slate-900 text-sm">
                          {MoneyUtil.format(payment.amountMinor, payment.currency)}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          Allocated: {MoneyUtil.format(payment.allocatedAmountMinor, payment.currency)}
                        </div>
                        {hasUnapplied && (
                          <div className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-sm inline-block mt-0.5">
                            Advance: {MoneyUtil.format(payment.unappliedAmountMinor, payment.currency)}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {getStatusBadge(payment.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {payment.receiptId && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenReceiptForPayment(payment)}
                              className="text-[11px] py-1 px-2 text-slate-700 hover:bg-slate-100"
                              title="View Official Printable Receipt"
                            >
                              <Receipt className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                              <span>Receipt</span>
                            </Button>
                          )}

                          {hasUnapplied && payment.status === 'confirmed' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setPaymentToAllocate(payment);
                                setIsAllocateModalOpen(true);
                              }}
                              className="text-[11px] py-1 px-2 text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                              title="Allocate Unapplied Advance to Invoices"
                            >
                              <span>Allocate</span>
                            </Button>
                          )}

                          {isBankPending && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setPaymentToVerify(payment);
                                setIsVerifyModalOpen(true);
                              }}
                              className="text-[11px] py-1 px-2 bg-blue-600 hover:bg-blue-700"
                            >
                              <span>Verify Slip</span>
                            </Button>
                          )}

                          {isChequePending && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setPaymentToProcessCheque(payment);
                                setIsProcessChequeOpen(true);
                              }}
                              className="text-[11px] py-1 px-2 bg-amber-600 hover:bg-amber-700"
                            >
                              <span>Clear Cheque</span>
                            </Button>
                          )}

                          {payment.status === 'confirmed' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setPaymentToRefund(payment);
                                  setIsRefundModalOpen(true);
                                }}
                                className="text-[11px] py-1 px-2 text-slate-600 hover:bg-slate-100"
                                title="Request Refund"
                              >
                                <span>Refund</span>
                              </Button>

                              <button
                                onClick={() => {
                                  setPaymentToReverse(payment);
                                  setIsReverseModalOpen(true);
                                }}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Administrative Reversal"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Wizard Modal */}
      <RecordPaymentModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        session={session}
        onPaymentRecorded={(newReceipt) => {
          refreshData();
          if (newReceipt) {
            setSelectedReceipt(newReceipt);
            setIsReceiptModalOpen(true);
          }
        }}
      />

      {/* Official Receipt Modal */}
      <OfficialReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        receipt={selectedReceipt}
        session={session}
        onReprintSuccess={(updated) => {
          setSelectedReceipt(updated);
          refreshData();
        }}
      />

      {/* Allocate Unapplied Advance Modal */}
      <AllocatePaymentModal
        isOpen={isAllocateModalOpen}
        onClose={() => setIsAllocateModalOpen(false)}
        payment={paymentToAllocate}
        session={session}
        onAllocationSuccess={refreshData}
      />

      {/* Verify Bank Transfer Modal */}
      <VerifyBankTransferModal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        payment={paymentToVerify}
        session={session}
        onSuccess={refreshData}
      />

      {/* Process Cheque Modal */}
      <ProcessChequeModal
        isOpen={isProcessChequeOpen}
        onClose={() => setIsProcessChequeOpen(false)}
        payment={paymentToProcessCheque}
        session={session}
        onSuccess={refreshData}
      />

      {/* Reverse Payment Modal */}
      <ReversePaymentModal
        isOpen={isReverseModalOpen}
        onClose={() => setIsReverseModalOpen(false)}
        payment={paymentToReverse}
        session={session}
        onSuccess={refreshData}
      />

      {/* Request Refund Modal */}
      <RequestRefundModal
        isOpen={isRefundModalOpen}
        onClose={() => setIsRefundModalOpen(false)}
        payment={paymentToRefund}
        session={session}
        onSuccess={refreshData}
      />
    </div>
  );
};

/**
 * The Great Garden School OS - Phase 12B
 * Canonical Invoice Detail Modal & Printable Document Preview
 */

import React, { useState } from 'react';
import {
  X,
  Printer,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock,
  Ban,
  FileText,
  DollarSign,
  PlusCircle,
  MinusCircle,
  ShieldCheck,
  Building,
  User,
  Calendar,
  AlertTriangle,
  Receipt,
  FileSpreadsheet,
  CreditCard,
} from 'lucide-react';
import { Invoice, CreditNote, DebitNote, LateFine, WriteOff, OfficialReceipt, PaymentAllocation } from '../../types/finance';
import { invoiceService } from '../../services/finance/invoiceService';
import { adjustmentService } from '../../services/finance/adjustmentService';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { UserSession } from '../../types/auth';
import { RecordPaymentModal } from './RecordPaymentModal';
import { OfficialReceiptModal } from './OfficialReceiptModal';

interface InvoiceDetailModalProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onInvoiceUpdated?: () => void;
}

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({
  invoice,
  isOpen,
  onClose,
  session,
  onInvoiceUpdated,
}) => {
  if (!isOpen || !invoice) return null;

  const [activeTab, setActiveTab] = useState<'invoice' | 'payments' | 'adjustments' | 'actions'>('invoice');

  // Payment & Receipt Modals state
  const [showRecordPaymentModal, setShowRecordPaymentModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<OfficialReceipt | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // Adjustment Modals state
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [creditAmountMinor, setCreditAmountMinor] = useState(100000);
  const [creditReason, setCreditReason] = useState('');
  const [creditCategory, setCreditCategory] = useState<CreditNote['category']>('concession');

  const [showDebitModal, setShowDebitModal] = useState(false);
  const [debitAmountMinor, setDebitAmountMinor] = useState(50000);
  const [debitReason, setDebitReason] = useState('');
  const [debitCategory, setDebitCategory] = useState<DebitNote['category']>('additional_facility');

  const [showFineModal, setShowFineModal] = useState(false);
  const [fineAmountMinor, setFineAmountMinor] = useState(50000);

  const [showWriteOffModal, setShowWriteOffModal] = useState(false);
  const [writeOffAmountMinor, setWriteOffAmountMinor] = useState(invoice.remainingBalanceMinor);
  const [writeOffReason, setWriteOffReason] = useState('');
  const [writeOffCategory, setWriteOffCategory] = useState<WriteOff['category']>('uncollectible');

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // Fetch adjustments & payment allocations attached to this invoice
  const creditNotes = adjustmentService.getCreditNotesForInvoice(invoice.id);
  const debitNotes = adjustmentService.getDebitNotesForInvoice(invoice.id);
  const fines = adjustmentService.getAllFines().filter((f) => f.invoiceId === invoice.id);
  const writeOffs = adjustmentService.getAllWriteOffs().filter((w) => w.invoiceId === invoice.id);
  const allocations = paymentService.getAllocationsForInvoice(invoice.id);

  const handleIssueDraft = () => {
    try {
      invoiceService.issueInvoice(invoice.id, session);
      onInvoiceUpdated?.();
      onClose();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleCancelInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      invoiceService.cancelInvoice(invoice.id, cancelReason, session);
      setShowCancelModal(false);
      onInvoiceUpdated?.();
      onClose();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleAddCreditNote = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      adjustmentService.createCreditNote(
        {
          invoiceId: invoice.id,
          amountMinor: creditAmountMinor,
          reason: creditReason,
          category: creditCategory,
          autoApprove: true,
        },
        session
      );
      setShowCreditModal(false);
      setCreditReason('');
      onInvoiceUpdated?.();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleAddDebitNote = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      adjustmentService.createDebitNote(
        {
          invoiceId: invoice.id,
          amountMinor: debitAmountMinor,
          reason: debitReason,
          category: debitCategory,
          autoApprove: true,
        },
        session
      );
      setShowDebitModal(false);
      setDebitReason('');
      onInvoiceUpdated?.();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleAddFine = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      adjustmentService.applyLateFine(
        {
          invoiceId: invoice.id,
          amountMinor: fineAmountMinor,
          calculationType: 'rule_based',
          daysOverdue: 7,
        },
        session
      );
      setShowFineModal(false);
      onInvoiceUpdated?.();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleAddWriteOff = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      adjustmentService.createWriteOff(
        {
          invoiceId: invoice.id,
          amountMinor: writeOffAmountMinor,
          reason: writeOffReason,
          category: writeOffCategory,
          autoApprove: true,
        },
        session
      );
      setShowWriteOffModal(false);
      setWriteOffReason('');
      onInvoiceUpdated?.();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return <Badge variant="emerald" size="sm">Paid in Full</Badge>;
      case 'partially_paid':
        return <Badge variant="sky" size="sm">Partially Paid</Badge>;
      case 'overdue':
        return <Badge variant="rose" size="sm">Overdue</Badge>;
      case 'issued':
        return <Badge variant="amber" size="sm">Issued (Unpaid)</Badge>;
      case 'draft':
        return <Badge variant="slate" size="sm">Draft</Badge>;
      case 'written_off':
        return <Badge variant="purple" size="sm">Written Off (Bad Debt)</Badge>;
      case 'cancelled':
        return <Badge variant="rose" size="sm">Cancelled / Void</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 print:border-none print:shadow-none print:m-0">
        {/* Modal Top Header (Screen Only) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-xl text-emerald-800">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 font-mono">
                  {invoice.invoiceNumber}
                </h3>
                {getStatusBadge(invoice.status)}
              </div>
              <p className="text-xs text-slate-500">
                Issued for {invoice.studentName} ({invoice.admissionNumber}) • {invoice.billingPeriodName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>Print / PDF</span>
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Selection Bar (Screen Only) */}
        <div className="flex items-center gap-4 px-6 border-b border-slate-200 bg-white text-xs font-semibold print:hidden">
          <button
            onClick={() => setActiveTab('invoice')}
            className={`py-3 border-b-2 transition-all ${
              activeTab === 'invoice'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Canonical Invoice Document
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`py-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'payments'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payments & Allocations</span>
            {allocations.length > 0 && (
              <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-bold">
                {allocations.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('adjustments')}
            className={`py-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'adjustments'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>Credit / Debit Notes & Fines</span>
            {(creditNotes.length > 0 || debitNotes.length > 0 || fines.length > 0 || writeOffs.length > 0) && (
              <span className="px-1.5 py-0.2 bg-slate-100 rounded-full text-[10px] text-slate-700 font-bold">
                {creditNotes.length + debitNotes.length + fines.length + writeOffs.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('actions')}
            className={`py-3 border-b-2 transition-all ${
              activeTab === 'actions'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Financial Adjustments & Actions
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 max-h-[78vh] overflow-y-auto">
          {activeTab === 'invoice' && (
            <div className="space-y-6">
              {/* Institution Header (Formal Invoice Document) */}
              <div className="border-b-2 border-slate-900 pb-6">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building className="w-6 h-6 text-emerald-700" />
                      <h1 className="text-xl font-black tracking-tight text-slate-900">
                        THE GREAT GARDEN SCHOOL
                      </h1>
                    </div>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">
                      Directorate of Finance & Student Billing Operations
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {invoice.campusName} • Tax Registration # NTN-892147-3 • ISO 9001:2015 Accredited
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Official Fee Invoice
                    </span>
                    <h2 className="text-2xl font-black font-mono text-slate-900">
                      {invoice.invoiceNumber}
                    </h2>
                    <div className="mt-1 flex sm:justify-end">
                      {getStatusBadge(invoice.status)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div>
                  <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-2">
                    Billed Student & Guardian
                  </h4>
                  <p className="text-sm font-bold text-slate-900">{invoice.studentName}</p>
                  <p className="text-slate-600">Admission No: <span className="font-mono font-bold">{invoice.admissionNumber}</span></p>
                  <p className="text-slate-600">Class & Section: <span className="font-semibold">{invoice.className} — {invoice.sectionName}</span></p>
                  {invoice.parentGuardianName && (
                    <p className="text-slate-600 mt-1">
                      Guardian: {invoice.parentGuardianName} {invoice.parentPhone && `(${invoice.parentPhone})`}
                    </p>
                  )}
                  {invoice.parentEmail && <p className="text-slate-500">{invoice.parentEmail}</p>}
                </div>

                <div className="space-y-1">
                  <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-2">
                    Invoice Terms & Schedule
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Billing Period:</span>
                    <span className="font-bold text-slate-800">{invoice.billingPeriodName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Academic Year:</span>
                    <span className="font-semibold text-slate-800">{invoice.academicYearName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Issue Date:</span>
                    <span className="font-mono font-semibold text-slate-800">{invoice.issueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Due Date:</span>
                    <span className="font-mono font-bold text-rose-700">{invoice.dueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Grace Period Ends:</span>
                    <span className="font-mono text-slate-700">{invoice.gracePeriodEndDate}</span>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-200 bg-slate-100/70 text-slate-700 font-bold">
                      <th className="py-2.5 px-3 w-10">#</th>
                      <th className="py-2.5 px-3">Fee Head / Description</th>
                      <th className="py-2.5 px-3 text-right">Unit Rate</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Gross</th>
                      <th className="py-2.5 px-3 text-right">Discount / Concession</th>
                      <th className="py-2.5 px-3 text-right">Net Line</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoice.lineItems.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-slate-800">{item.feeTypeName}</p>
                          {item.description && (
                            <p className="text-[11px] text-slate-500">{item.description}</p>
                          )}
                          <span className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-100 rounded text-slate-600">
                            {item.feeTypeCode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                          {MoneyUtil.formatMinor(item.unitAmountMinor, invoice.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-700">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-800">
                          {MoneyUtil.formatMinor(item.grossAmountMinor, invoice.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                          {item.discountDeductionMinor > 0 ? (
                            <div>
                              <span>-{MoneyUtil.formatMinor(item.discountDeductionMinor, invoice.currency)}</span>
                              {item.discountDescription && (
                                <p className="text-[10px] text-emerald-600">{item.discountDescription}</p>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {MoneyUtil.formatMinor(item.netAmountMinor, invoice.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Calculation Summary (Strict Integer Minor Arithmetic) */}
              <div className="flex flex-col sm:flex-row justify-between gap-6 pt-4 border-t border-slate-200">
                <div className="sm:max-w-xs space-y-2 text-xs">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                    Payment Instructions & Bank Accounts
                  </h4>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-[11px] text-slate-600">
                    <p className="font-bold text-slate-800">Standard Chartered Bank (Pakistan)</p>
                    <p>Account Title: <span className="font-semibold">The Great Garden School</span></p>
                    <p>IBAN: <span className="font-mono font-bold text-slate-900">PK36SCBL0000001123456701</span></p>
                    <p className="text-slate-500 pt-1">
                      Online payment gateway integration will be available soon. Please quote invoice number in transfer reference.
                    </p>
                  </div>
                  {invoice.notes && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-[11px]">
                      <span className="font-bold">Remarks: </span>
                      {invoice.notes}
                    </div>
                  )}
                </div>

                <div className="sm:w-80 space-y-1.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-600">Gross Subtotal:</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {MoneyUtil.formatMinor(invoice.grossSubtotalMinor, invoice.currency)}
                    </span>
                  </div>

                  {invoice.totalDiscountsMinor > 0 && (
                    <div className="flex justify-between py-1 text-emerald-700 border-b border-slate-100">
                      <span>Total Discounts & Scholarships:</span>
                      <span className="font-mono font-semibold">
                        -{MoneyUtil.formatMinor(invoice.totalDiscountsMinor, invoice.currency)}
                      </span>
                    </div>
                  )}

                  {invoice.totalLateFinesMinor > 0 && (
                    <div className="flex justify-between py-1 text-rose-700 border-b border-slate-100">
                      <span>Late Fines & Penalties:</span>
                      <span className="font-mono font-semibold">
                        +{MoneyUtil.formatMinor(invoice.totalLateFinesMinor, invoice.currency)}
                      </span>
                    </div>
                  )}

                  {invoice.totalDebitNotesMinor > 0 && (
                    <div className="flex justify-between py-1 text-indigo-700 border-b border-slate-100">
                      <span>Debit Notes (Surcharges):</span>
                      <span className="font-mono font-semibold">
                        +{MoneyUtil.formatMinor(invoice.totalDebitNotesMinor, invoice.currency)}
                      </span>
                    </div>
                  )}

                  {invoice.totalCreditNotesMinor > 0 && (
                    <div className="flex justify-between py-1 text-emerald-700 border-b border-slate-100">
                      <span>Credit Notes (Concessions):</span>
                      <span className="font-mono font-semibold">
                        -{MoneyUtil.formatMinor(invoice.totalCreditNotesMinor, invoice.currency)}
                      </span>
                    </div>
                  )}

                  {invoice.totalWriteOffsMinor > 0 && (
                    <div className="flex justify-between py-1 text-purple-700 border-b border-slate-100">
                      <span>Write-Offs (Bad Debt):</span>
                      <span className="font-mono font-semibold">
                        -{MoneyUtil.formatMinor(invoice.totalWriteOffsMinor, invoice.currency)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between py-2 border-t-2 border-slate-900 font-bold text-slate-900 text-sm">
                    <span>Net Total Payable:</span>
                    <span className="font-mono">
                      {MoneyUtil.formatMinor(invoice.netPayableMinor, invoice.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-emerald-700">
                    <span>Total Amount Paid:</span>
                    <span className="font-mono font-semibold">
                      {MoneyUtil.formatMinor(invoice.amountPaidMinor, invoice.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between py-2.5 bg-slate-900 text-white px-3 rounded-xl font-bold text-sm">
                    <span>Remaining Balance:</span>
                    <span className="font-mono text-emerald-400">
                      {MoneyUtil.formatMinor(invoice.remainingBalanceMinor, invoice.currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Audit Sign-off Block */}
              <div className="pt-6 border-t border-slate-200 grid grid-cols-2 text-[11px] text-slate-500">
                <div>
                  <p>Generated by: <span className="font-semibold text-slate-700">{invoice.createdByName}</span></p>
                  <p>Timestamp: {new Date(invoice.createdAt).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p>System Authorization: <span className="font-semibold text-slate-700">Audit-Verified</span></p>
                  <p>Document Ref: {invoice.id}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-6 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Payments & Fee Allocations</h4>
                  <p className="text-slate-500 mt-0.5">
                    Payments applied to this invoice via counter deposits, bank transfers, or advance credit applications.
                  </p>
                </div>

                {invoice.remainingBalanceMinor > 0 && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setShowRecordPaymentModal(true)}
                    className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Pay This Invoice</span>
                  </Button>
                )}
              </div>

              {/* Settlement Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-white rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Net Payable</span>
                  <div className="text-lg font-bold font-mono text-slate-900 mt-1">
                    {MoneyUtil.format(invoice.netPayableMinor, invoice.currency)}
                  </div>
                </div>

                <div className="p-4 bg-white rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Amount Paid</span>
                  <div className="text-lg font-bold font-mono text-emerald-600 mt-1">
                    {MoneyUtil.format(invoice.amountPaidMinor, invoice.currency)}
                  </div>
                </div>

                <div className="p-4 bg-white rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Remaining Balance</span>
                  <div className={`text-lg font-bold font-mono mt-1 ${invoice.remainingBalanceMinor > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {MoneyUtil.format(invoice.remainingBalanceMinor, invoice.currency)}
                  </div>
                </div>
              </div>

              {/* Allocation List */}
              <div className="space-y-3">
                <h5 className="font-bold text-slate-800">Allocation Records ({allocations.length})</h5>

                {allocations.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-slate-400">
                    No payment allocations recorded against this invoice yet.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Payment #</th>
                          <th className="py-2.5 px-3">Allocated Amount</th>
                          <th className="py-2.5 px-3">Allocated By</th>
                          <th className="py-2.5 px-3 text-right">Official Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {allocations.map((alloc) => {
                          const payment = paymentService.getPaymentById(alloc.paymentId);
                          const receipt = payment ? paymentService.getReceiptByPaymentId(payment.id) : null;

                          return (
                            <tr key={alloc.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono text-slate-700">
                                {new Date(alloc.allocationDate).toLocaleDateString('en-GB')}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                                {alloc.paymentNumber}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">
                                {MoneyUtil.format(alloc.allocatedAmountMinor, 'PKR')}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">
                                {alloc.allocatedByName}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {receipt ? (
                                  <button
                                    onClick={() => {
                                      setSelectedReceipt(receipt);
                                      setShowReceiptModal(true);
                                    }}
                                    className="font-mono text-emerald-700 hover:text-emerald-900 font-bold underline"
                                  >
                                    {receipt.receiptNumber}
                                  </button>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'adjustments' && (
            <div className="space-y-6 text-xs">
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-1">
                  Audited Adjustments & Non-Mutating Records
                </h4>
                <p className="text-slate-500 text-xs">
                  In accordance with institutional financial controls, historical invoice records are immutable.
                  All concessions, late penalties, surcharges, and bad debts are tracked via distinct financial instruments below.
                </p>
              </div>

              {/* Credit Notes Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <MinusCircle className="w-4 h-4 text-emerald-600" />
                    <span>Credit Notes (Fee Reductions & Concessions)</span>
                  </h5>
                  <Badge variant="emerald" size="sm">
                    Total Applied: -{MoneyUtil.formatMinor(invoice.totalCreditNotesMinor, invoice.currency)}
                  </Badge>
                </div>

                {creditNotes.length === 0 ? (
                  <p className="text-slate-400 italic p-3 bg-slate-50 rounded-lg">
                    No Credit Notes issued against this invoice.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {creditNotes.map((cn) => (
                      <div
                        key={cn.id}
                        className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900">{cn.creditNoteNumber}</span>
                            <Badge variant={cn.status === 'approved' ? 'emerald' : 'slate'} size="sm">
                              {cn.status}
                            </Badge>
                            <span className="text-slate-400">• {new Date(cn.createdAt).toLocaleDateString()}</span>
                          </div>
                          <p className="text-slate-700 mt-1">{cn.reason}</p>
                          <p className="text-[10px] text-slate-500">Issued by: {cn.createdByName}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold font-mono text-emerald-700">
                            -{MoneyUtil.formatMinor(cn.amountMinor, cn.currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Debit Notes Section */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <PlusCircle className="w-4 h-4 text-indigo-600" />
                    <span>Debit Notes (Additional Levies & Surcharges)</span>
                  </h5>
                  <Badge variant="indigo" size="sm">
                    Total Applied: +{MoneyUtil.formatMinor(invoice.totalDebitNotesMinor, invoice.currency)}
                  </Badge>
                </div>

                {debitNotes.length === 0 ? (
                  <p className="text-slate-400 italic p-3 bg-slate-50 rounded-lg">
                    No Debit Notes issued against this invoice.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {debitNotes.map((dn) => (
                      <div
                        key={dn.id}
                        className="p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900">{dn.debitNoteNumber}</span>
                            <Badge variant={dn.status === 'approved' ? 'indigo' : 'slate'} size="sm">
                              {dn.status}
                            </Badge>
                            <span className="text-slate-400">• {new Date(dn.createdAt).toLocaleDateString()}</span>
                          </div>
                          <p className="text-slate-700 mt-1">{dn.reason}</p>
                          <p className="text-[10px] text-slate-500">Issued by: {dn.createdByName}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold font-mono text-indigo-700">
                            +{MoneyUtil.formatMinor(dn.amountMinor, dn.currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Late Fines Section */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-rose-600" />
                    <span>Late Fines & Penalties</span>
                  </h5>
                  <Badge variant="rose" size="sm">
                    Total Applied: +{MoneyUtil.formatMinor(invoice.totalLateFinesMinor, invoice.currency)}
                  </Badge>
                </div>

                {fines.length === 0 ? (
                  <p className="text-slate-400 italic p-3 bg-slate-50 rounded-lg">
                    No late fines currently applied to this invoice.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {fines.map((f) => (
                      <div
                        key={f.id}
                        className="p-3 bg-rose-50/60 border border-rose-200 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant={f.status === 'applied' ? 'rose' : 'slate'} size="sm">
                              {f.status.toUpperCase()}
                            </Badge>
                            <span className="font-bold text-slate-800">
                              Overdue Assessment ({f.daysOverdue} Days past grace period)
                            </span>
                            <span className="text-slate-400">• {new Date(f.appliedAt).toLocaleDateString()}</span>
                          </div>
                          {f.waiverReason && (
                            <p className="text-emerald-700 text-[11px] mt-1">Waived: {f.waiverReason}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold font-mono text-rose-700">
                            +{MoneyUtil.formatMinor(f.amountMinor, f.currency)}
                          </span>
                          {f.status === 'applied' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const reason = prompt('Please enter justification for fine waiver:');
                                if (reason) {
                                  adjustmentService.waiveLateFine(f.id, reason, session);
                                  onInvoiceUpdated?.();
                                }
                              }}
                              className="text-[10px] text-emerald-700 hover:bg-emerald-50"
                            >
                              Waive Fine
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Write-offs Section */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    <span>Bad Debt Write-Offs</span>
                  </h5>
                  <Badge variant="purple" size="sm">
                    Total Written Off: -{MoneyUtil.formatMinor(invoice.totalWriteOffsMinor, invoice.currency)}
                  </Badge>
                </div>

                {writeOffs.length === 0 ? (
                  <p className="text-slate-400 italic p-3 bg-slate-50 rounded-lg">
                    No write-offs on record.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {writeOffs.map((wo) => (
                      <div
                        key={wo.id}
                        className="p-3 bg-purple-50/60 border border-purple-200 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900">{wo.writeOffNumber}</span>
                            <Badge variant={wo.status === 'approved' ? 'purple' : 'amber'} size="sm">
                              {wo.status}
                            </Badge>
                          </div>
                          <p className="text-slate-700 mt-1">{wo.reason}</p>
                          <p className="text-[10px] text-slate-500">
                            Requested by {wo.requestedByName} • Approved by {wo.approvedByName || 'Pending'}
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-bold font-mono text-purple-700">
                            -{MoneyUtil.formatMinor(wo.amountMinor, wo.currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'actions' && (
            <div className="space-y-6 text-xs">
              <div>
                <h4 className="font-bold text-slate-900 text-sm mb-1">
                  Financial Adjustment Actions
                </h4>
                <p className="text-slate-500 text-xs">
                  Issue adjustments and manage lifecycle transitions for {invoice.invoiceNumber}.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Draft Issue Card */}
                {invoice.status === 'draft' && (
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-amber-900 font-bold">
                      <Receipt className="w-4 h-4" />
                      <span>Issue Draft Invoice</span>
                    </div>
                    <p className="text-slate-600">
                      Convert this draft into an official issued financial document. Triggers student & parent notifications.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleIssueDraft}
                      className="bg-amber-600 hover:bg-amber-700"
                    >
                      Officially Issue Invoice
                    </Button>
                  </div>
                )}

                {/* Credit Note Action */}
                <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-900 font-bold">
                    <MinusCircle className="w-4 h-4 text-emerald-600" />
                    <span>Issue Credit Note</span>
                  </div>
                  <p className="text-slate-600">
                    Reduce outstanding balance due to fee concessions, backdated scholarship, or sibling discounts.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCreditModal(true)}
                    className="border-emerald-600 text-emerald-700 hover:bg-emerald-50"
                  >
                    Create Credit Note
                  </Button>
                </div>

                {/* Debit Note Action */}
                <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-indigo-900 font-bold">
                    <PlusCircle className="w-4 h-4 text-indigo-600" />
                    <span>Issue Debit Note</span>
                  </div>
                  <p className="text-slate-600">
                    Add surcharges or unbilled consumables (e.g. lab kits, bus route upgrades, property levies).
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDebitModal(true)}
                    className="border-indigo-600 text-indigo-700 hover:bg-indigo-50"
                  >
                    Create Debit Note
                  </Button>
                </div>

                {/* Late Fine Action */}
                <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-rose-900 font-bold">
                    <Clock className="w-4 h-4 text-rose-600" />
                    <span>Apply Late Fine / Penalty</span>
                  </div>
                  <p className="text-slate-600">
                    Charge an institutional late penalty for invoices overdue beyond grace period terms.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFineModal(true)}
                    disabled={invoice.remainingBalanceMinor <= 0}
                    className="border-rose-600 text-rose-700 hover:bg-rose-50"
                  >
                    Apply Late Fine
                  </Button>
                </div>

                {/* Bad Debt Write-Off Action */}
                <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-purple-900 font-bold">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    <span>Write Off Uncollectible Debt</span>
                  </div>
                  <p className="text-slate-600">
                    Write off uncollectible balances due to student withdrawal, compassionate grounds, or board resolution.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowWriteOffModal(true)}
                    disabled={invoice.remainingBalanceMinor <= 0}
                    className="border-purple-600 text-purple-700 hover:bg-purple-50"
                  >
                    Request Bad Debt Write-Off
                  </Button>
                </div>

                {/* Cancel Invoice */}
                {invoice.status !== 'cancelled' && invoice.amountPaidMinor === 0 && (
                  <div className="p-4 bg-slate-50 border border-slate-300 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-slate-800 font-bold">
                      <Ban className="w-4 h-4 text-rose-600" />
                      <span>Void / Cancel Invoice</span>
                    </div>
                    <p className="text-slate-600">
                      Permanently mark invoice as cancelled. Only permitted if no payments have been collected.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCancelModal(true)}
                      className="border-rose-300 text-rose-700 hover:bg-rose-50"
                    >
                      Void / Cancel Invoice
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end print:hidden">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close Document
          </Button>
        </div>
      </div>

      {/* Credit Note Modal */}
      {showCreditModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white max-w-md w-full rounded-xl shadow-xl p-6 space-y-4 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MinusCircle className="w-5 h-5 text-emerald-600" />
              Issue Credit Note
            </h3>
            <form onSubmit={handleAddCreditNote} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Credit Amount (₨)</label>
                <input
                  type="number"
                  min="1"
                  value={creditAmountMinor / 100}
                  onChange={(e) => setCreditAmountMinor(Math.round(parseFloat(e.target.value || '0') * 100))}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Category</label>
                <select
                  value={creditCategory}
                  onChange={(e: any) => setCreditCategory(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg"
                >
                  <option value="concession">Fee Concession / Discretionary</option>
                  <option value="scholarship_backdate">Scholarship Backdate</option>
                  <option value="fee_correction">Billing Correction</option>
                  <option value="withdrawal_adjustment">Withdrawal Adjustment</option>
                  <option value="duplicate_billing">Duplicate Rectification</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700">Justification / Reason</label>
                <textarea
                  value={creditReason}
                  onChange={(e) => setCreditReason(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg"
                  rows={3}
                  required
                  placeholder="Explain why this credit is being granted..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowCreditModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                  Approve & Apply Credit Note
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Debit Note Modal */}
      {showDebitModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white max-w-md w-full rounded-xl shadow-xl p-6 space-y-4 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-indigo-600" />
              Issue Debit Note
            </h3>
            <form onSubmit={handleAddDebitNote} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Debit Surcharge Amount (₨)</label>
                <input
                  type="number"
                  min="1"
                  value={debitAmountMinor / 100}
                  onChange={(e) => setDebitAmountMinor(Math.round(parseFloat(e.target.value || '0') * 100))}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="font-bold text-slate-700">Category</label>
                <select
                  value={debitCategory}
                  onChange={(e: any) => setDebitCategory(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg"
                >
                  <option value="additional_facility">Additional Facility / Lab Kit</option>
                  <option value="underbilled_fee">Underbilled Tuition Component</option>
                  <option value="late_penalty">Late Examination Levy</option>
                  <option value="damage_levy">Campus Property Damage Levy</option>
                  <option value="other">Other Surcharge</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700">Reason</label>
                <textarea
                  value={debitReason}
                  onChange={(e) => setDebitReason(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg"
                  rows={3}
                  required
                  placeholder="Specify reason for surcharge..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowDebitModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" className="bg-indigo-600 hover:bg-indigo-700">
                  Approve & Apply Debit Note
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Late Fine Modal */}
      {showFineModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white max-w-md w-full rounded-xl shadow-xl p-6 space-y-4 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-rose-600" />
              Apply Overdue Fine
            </h3>
            <form onSubmit={handleAddFine} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Fine Amount (₨)</label>
                <input
                  type="number"
                  min="1"
                  value={fineAmountMinor / 100}
                  onChange={(e) => setFineAmountMinor(Math.round(parseFloat(e.target.value || '0') * 100))}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm font-mono font-bold text-rose-700"
                  required
                />
              </div>
              <p className="text-slate-500 text-[11px]">
                This late fine will be appended to the invoice balance with institutional audit logs.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowFineModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" className="bg-rose-600 hover:bg-rose-700">
                  Apply Fine
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bad Debt Write-Off Modal */}
      {showWriteOffModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white max-w-md w-full rounded-xl shadow-xl p-6 space-y-4 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-600" />
              Bad Debt Write-Off Request
            </h3>
            <form onSubmit={handleAddWriteOff} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Write-Off Amount (₨)</label>
                <input
                  type="number"
                  min="1"
                  max={invoice.remainingBalanceMinor / 100}
                  value={writeOffAmountMinor / 100}
                  onChange={(e) => setWriteOffAmountMinor(Math.round(parseFloat(e.target.value || '0') * 100))}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm font-mono font-bold text-purple-700"
                  required
                />
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Max allowable: ₨ {(invoice.remainingBalanceMinor / 100).toLocaleString()}
                </p>
              </div>
              <div>
                <label className="font-bold text-slate-700">Category</label>
                <select
                  value={writeOffCategory}
                  onChange={(e: any) => setWriteOffCategory(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg"
                >
                  <option value="uncollectible">Uncollectible Exhausted Dues</option>
                  <option value="student_departed">Student Relocated / Emigrated</option>
                  <option value="compassionate">Compassionate Hardship Grounds</option>
                  <option value="dispute_settlement">Dispute Settlement</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700">Formal Justification</label>
                <textarea
                  value={writeOffReason}
                  onChange={(e) => setWriteOffReason(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg"
                  rows={3}
                  required
                  placeholder="Reference board resolution or executive sign-off..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowWriteOffModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" className="bg-purple-600 hover:bg-purple-700">
                  Approve Write-Off
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Invoice Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white max-w-md w-full rounded-xl shadow-xl p-6 space-y-4 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Ban className="w-5 h-5 text-rose-600" />
              Void / Cancel Invoice
            </h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to permanently void invoice <span className="font-mono font-bold text-slate-900">{invoice.invoiceNumber}</span>?
              This action will zero out the outstanding balance and cannot be undone.
            </p>
            <form onSubmit={handleCancelInvoice} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Cancellation Reason</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg"
                  rows={3}
                  required
                  placeholder="Explain why this invoice is being cancelled..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setShowCancelModal(false)}>
                  Go Back
                </Button>
                <Button variant="primary" size="sm" type="submit" className="bg-rose-600 hover:bg-rose-700">
                  Confirm Cancellation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Wizard */}
      <RecordPaymentModal
        isOpen={showRecordPaymentModal}
        onClose={() => setShowRecordPaymentModal(false)}
        session={session}
        preselectedStudentId={invoice.studentId}
        preselectedInvoiceId={invoice.id}
        onPaymentSuccess={(_newPayment, receipt) => {
          setShowRecordPaymentModal(false);
          onInvoiceUpdated?.();
          if (receipt) {
            setSelectedReceipt(receipt);
            setShowReceiptModal(true);
          }
        }}
      />

      {/* Official Receipt Viewer */}
      <OfficialReceiptModal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        receipt={selectedReceipt}
        session={session}
        onReprintSuccess={(updated) => setSelectedReceipt(updated)}
      />
    </div>
  );
};

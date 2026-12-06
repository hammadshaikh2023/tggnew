/**
 * The Great Garden School OS - Record Payment Wizard Modal
 * Phase 12C - Complete Payment Processing, Allocation & Instant Receipt Generation
 */

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  DollarSign,
  User,
  Calendar,
  Building,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  FileText,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { invoiceService } from '../../services/finance/invoiceService';
import { paymentService } from '../../services/finance/paymentService';
import { paymentProviderService } from '../../services/finance/paymentProviderService';
import { Invoice, OfficialReceipt, PaymentMethodType, PaymentChannel, PaymentProvider } from '../../types/finance';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  preselectedStudentId?: string;
  preselectedInvoiceId?: string;
  onPaymentRecorded: (receipt?: OfficialReceipt) => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  session,
  preselectedStudentId,
  preselectedInvoiceId,
  onPaymentRecorded,
}) => {
  const [step, setStep] = useState<'student' | 'details' | 'allocation' | 'review'>('student');

  // Student selection
  const [studentsWithDues, setStudentsWithDues] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(preselectedStudentId || '');
  const [studentInvoices, setStudentInvoices] = useState<Invoice[]>([]);

  // Payment details
  const [amountInput, setAmountInput] = useState<string>('50000');
  const [currency, setCurrency] = useState<string>('PKR');
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [payerName, setPayerName] = useState<string>('');
  const [payerRelationship, setPayerRelationship] = useState<'parent' | 'guardian' | 'student' | 'sponsor' | 'other'>('parent');
  const [payerEmail, setPayerEmail] = useState<string>('');
  const [payerPhone, setPayerPhone] = useState<string>('');
  const [method, setMethod] = useState<PaymentMethodType>('bank_transfer');
  const [channel, setChannel] = useState<PaymentChannel>('bank_transfer');
  const [provider, setProvider] = useState<PaymentProvider>('bank');
  const [externalRef, setExternalRef] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  // Bank Transfer details
  const [bankName, setBankName] = useState<string>('Habib Bank Limited (HBL)');
  const [depositSlipNumber, setDepositSlipNumber] = useState<string>('');
  const [accountTitle, setAccountTitle] = useState<string>('');
  const [accountMasked, setAccountMasked] = useState<string>('**** **** **** 1024');
  const [isBankVerified, setIsBankVerified] = useState<boolean>(true);

  // Cheque details
  const [chequeNumber, setChequeNumber] = useState<string>('');
  const [chequeBank, setChequeBank] = useState<string>('Standard Chartered');
  const [chequeDate, setChequeDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [drawerName, setDrawerName] = useState<string>('');

  // Dev simulation options
  const [simulatedOutcome, setSimulatedOutcome] = useState<'success' | 'failed' | 'timeout'>('success');

  // Allocation matrix: map of invoiceId -> amountMinor
  const [allocations, setAllocations] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    const summaries = invoiceService.getStudentArSummaries();
    setStudentsWithDues(summaries);

    if (preselectedStudentId) {
      setSelectedStudentId(preselectedStudentId);
      const invs = invoiceService.getInvoicesForStudent(preselectedStudentId).filter((i) => i.remainingBalanceMinor > 0);
      setStudentInvoices(invs);

      const target = summaries.find((s) => s.studentId === preselectedStudentId);
      if (target) {
        setPayerName(target.studentName ? `${target.studentName}'s Parent` : 'Parent Guardian');
      }

      if (preselectedInvoiceId) {
        const inv = invs.find((i) => i.id === preselectedInvoiceId);
        if (inv) {
          setAmountInput((inv.remainingBalanceMinor / 100).toString());
          setAllocations({ [inv.id]: inv.remainingBalanceMinor });
        }
      }

      setStep('details');
    } else if (summaries.length > 0) {
      setSelectedStudentId(summaries[0].studentId);
      const invs = invoiceService.getInvoicesForStudent(summaries[0].studentId).filter((i) => i.remainingBalanceMinor > 0);
      setStudentInvoices(invs);
      setPayerName(`${summaries[0].studentName}'s Parent`);
    }
  }, [isOpen, preselectedStudentId, preselectedInvoiceId]);

  const handleStudentSelect = (stdId: string) => {
    setSelectedStudentId(stdId);
    const invs = invoiceService.getInvoicesForStudent(stdId).filter((i) => i.remainingBalanceMinor > 0);
    setStudentInvoices(invs);
    const target = studentsWithDues.find((s) => s.studentId === stdId);
    if (target) {
      setPayerName(`${target.studentName}'s Parent`);
      const totalOutstanding = target.totalOutstandingMinor / 100;
      setAmountInput(totalOutstanding > 0 ? totalOutstanding.toString() : '50000');
    }
  };

  const amountMinor = Math.round((parseFloat(amountInput) || 0) * 100);

  // Auto Allocate to Oldest Invoices
  const handleAutoAllocate = () => {
    const sorted = [...studentInvoices].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    let remainingToDistribute = amountMinor;
    const newAlloc: Record<string, number> = {};

    for (const inv of sorted) {
      if (remainingToDistribute <= 0) break;
      const allocateForThis = Math.min(inv.remainingBalanceMinor, remainingToDistribute);
      newAlloc[inv.id] = allocateForThis;
      remainingToDistribute -= allocateForThis;
    }

    setAllocations(newAlloc);
  };

  const totalAllocatedMinor: number = (Object.values(allocations) as number[]).reduce(
    (sum: number, v: number) => sum + (Number(v) || 0),
    0
  );
  const unappliedCreditMinor: number = Math.max(0, amountMinor - totalAllocatedMinor);

  const handleSubmitPayment = async () => {
    setError(null);
    if (amountMinor <= 0) {
      setError('Please enter a valid payment amount greater than zero.');
      return;
    }
    if (!payerName.trim()) {
      setError('Payer name is required.');
      return;
    }
    if (totalAllocatedMinor > amountMinor) {
      setError('Total allocated amount cannot exceed the payment amount.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Dev simulator configuration if online gateway is chosen
      if (method === 'online' || provider === 'dev_provider') {
        paymentProviderService.getDevAdapter().simulatedOutcome = simulatedOutcome;
      }

      const allocationList: { invoiceId: string; amountMinor: number }[] = Object.entries(allocations)
        .filter(([_, amt]) => Number(amt) > 0)
        .map(([invoiceId, amt]) => ({
          invoiceId,
          amountMinor: Number(amt),
        }));

      const result = paymentService.recordPayment(
        {
          studentId: selectedStudentId,
          payerName,
          payerRelationship,
          payerContact: {
            email: payerEmail || undefined,
            phone: payerPhone || undefined,
          },
          paymentDate: new Date(paymentDate).toISOString(),
          amountMinor,
          currency,
          method,
          channel,
          provider,
          externalReference: externalRef || depositSlipNumber || chequeNumber || undefined,
          notes,
          allocations: allocationList,
          bankDetails:
            method === 'bank_transfer'
              ? {
                  bankName,
                  depositSlipNumber,
                  accountTitle,
                  accountNumberMasked: accountMasked,
                  verificationStatus: isBankVerified ? 'verified' : 'unverified',
                }
              : undefined,
          chequeDetails:
            method === 'cheque'
              ? {
                  chequeNumber,
                  bankName: chequeBank,
                  chequeDate,
                  drawerName: drawerName || payerName,
                }
              : undefined,
        },
        session
      );

      onPaymentRecorded(result.receipt);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to process payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden">
        {/* Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-600 text-white rounded-2xl shadow-xs">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Record Institutional Payment</h3>
              <p className="text-xs text-slate-500">
                Multi-channel counter payment, bank deposit verification, or online gateway simulation.
              </p>
            </div>
          </div>

          {/* Stepper Pill */}
          <div className="flex items-center gap-1 text-[11px] font-semibold bg-slate-200/80 p-1 rounded-xl">
            {(['student', 'details', 'allocation', 'review'] as const).map((s, idx) => (
              <button
                key={s}
                onClick={() => setStep(s)}
                className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
                  step === s ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {idx + 1}. {s}
              </button>
            ))}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: STUDENT SELECTION */}
          {step === 'student' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Select Student Account
                </label>
                <span className="text-xs text-slate-500">
                  {studentsWithDues.length} students with outstanding balances
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {studentsWithDues.map((item) => {
                  const isSelected = selectedStudentId === item.studentId;
                  return (
                    <div
                      key={item.studentId}
                      onClick={() => handleStudentSelect(item.studentId)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{item.studentName}</p>
                          <p className="text-[11px] font-mono text-slate-500">{item.admissionNumber}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.className}</p>
                        </div>
                        <Badge variant={item.totalOutstandingMinor > 0 ? 'rose' : 'emerald'} size="sm">
                          {MoneyUtil.format(item.totalOutstandingMinor, 'PKR')}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end pt-3">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setStep('details')}
                  className="bg-slate-900 hover:bg-slate-800 gap-1.5"
                >
                  <span>Continue to Details</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: PAYMENT DETAILS */}
          {step === 'details' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Amount Received <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="50000"
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="PKR">PKR (Pakistani Rupee)</option>
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="USD">USD (US Dollar)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Date</label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Payer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payer Name</label>
                  <input
                    type="text"
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="e.g., Amanda Lawrence"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Relationship</label>
                  <select
                    value={payerRelationship}
                    onChange={(e) => setPayerRelationship(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="parent">Parent</option>
                    <option value="guardian">Guardian</option>
                    <option value="student">Student</option>
                    <option value="sponsor">Corporate / NGO Sponsor</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Phone / Email</label>
                  <input
                    type="text"
                    value={payerPhone || payerEmail}
                    onChange={(e) => {
                      setPayerPhone(e.target.value);
                      setPayerEmail(e.target.value);
                    }}
                    placeholder="+92 300 1234567"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Method and Channel Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={method}
                    onChange={(e) => {
                      const m = e.target.value as PaymentMethodType;
                      setMethod(m);
                      if (m === 'cash') {
                        setChannel('cash_desk');
                        setProvider('manual');
                      } else if (m === 'bank_transfer') {
                        setChannel('bank_transfer');
                        setProvider('bank');
                      } else if (m === 'online') {
                        setChannel('online_gateway');
                        setProvider('dev_provider');
                      } else if (m === 'cheque') {
                        setChannel('admin_entry');
                        setProvider('manual');
                      }
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="bank_transfer">Bank Transfer (Deposit Slip / Wire / IBFT)</option>
                    <option value="cash">Cash (Counter Cash Desk)</option>
                    <option value="cheque">Cheque (Clearing House)</option>
                    <option value="online">Online Payment (Dev Simulation Gateway)</option>
                    <option value="card">Point of Sale (POS Terminal)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as PaymentChannel)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="bank_transfer">Bank Settlement</option>
                    <option value="cash_desk">Cash Counter Desk</option>
                    <option value="portal">Parent Web Portal</option>
                    <option value="online_gateway">Online Payment Gateway</option>
                    <option value="admin_entry">Manual Admin Ledger Entry</option>
                  </select>
                </div>
              </div>

              {/* Method-Specific Sub-Panels */}
              {method === 'bank_transfer' && (
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                    <Building className="w-4 h-4 text-emerald-600" />
                    <span>Bank Transfer Details</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-600 mb-1">Receiving / Drawer Bank</label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Deposit Slip / Reference #</label>
                      <input
                        type="text"
                        value={depositSlipNumber}
                        onChange={(e) => setDepositSlipNumber(e.target.value)}
                        placeholder="HBL-DEP-0091"
                        className="w-full p-2 rounded-lg border border-slate-300 font-mono text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-5">
                      <input
                        type="checkbox"
                        id="bank-verify-check"
                        checked={isBankVerified}
                        onChange={(e) => setIsBankVerified(e.target.checked)}
                        className="rounded-sm text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                      />
                      <label htmlFor="bank-verify-check" className="text-slate-700 font-semibold cursor-pointer">
                        Mark Verified Immediately
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {method === 'cheque' && (
                <div className="p-3.5 bg-amber-50/60 rounded-2xl border border-amber-200 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-amber-900 text-xs">
                    <FileText className="w-4 h-4 text-amber-600" />
                    <span>Cheque Instrument Tracking (Clearing Lifecycle)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-600 mb-1">Cheque Number</label>
                      <input
                        type="text"
                        value={chequeNumber}
                        onChange={(e) => setChequeNumber(e.target.value)}
                        placeholder="CHQ-990182"
                        className="w-full p-2 rounded-lg border border-slate-300 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Drawer Bank</label>
                      <input
                        type="text"
                        value={chequeBank}
                        onChange={(e) => setChequeBank(e.target.value)}
                        placeholder="Bank Alfalah"
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Cheque Date</label>
                      <input
                        type="date"
                        value={chequeDate}
                        onChange={(e) => setChequeDate(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Cheques are initialized in 'pending' status until cleared through the clearing house counter.
                  </p>
                </div>
              )}

              {method === 'online' && (
                <div className="p-3.5 bg-indigo-50/60 rounded-2xl border border-indigo-200 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-indigo-900 text-xs">
                    <Zap className="w-4 h-4 text-indigo-600" />
                    <span>Development Simulation Gateway (Test Mode)</span>
                  </div>
                  <p className="text-[11px] text-indigo-700">
                    [DEVELOPMENT SIMULATION - NO REAL MONEY MOVED]. Test instant confirmation, gateway decline, or timeout behaviors.
                  </p>
                  <div className="flex items-center gap-4 pt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="simOutcome"
                        value="success"
                        checked={simulatedOutcome === 'success'}
                        onChange={() => setSimulatedOutcome('success')}
                        className="text-emerald-600"
                      />
                      <span className="text-emerald-800 font-medium">Simulate Success (Instant Confirmation)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="simOutcome"
                        value="failed"
                        checked={simulatedOutcome === 'failed'}
                        onChange={() => setSimulatedOutcome('failed')}
                        className="text-rose-600"
                      />
                      <span className="text-rose-800 font-medium">Simulate Gateway Failure</span>
                    </label>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Internal Notes & Reference</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Deposited at school counter / Bank slip verified by accountant..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-200">
                <Button variant="outline" size="sm" onClick={() => setStep('student')}>
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    handleAutoAllocate();
                    setStep('allocation');
                  }}
                  className="bg-slate-900 hover:bg-slate-800 gap-1.5"
                >
                  <span>Proceed to Invoices Allocation</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: INVOICE ALLOCATION */}
          {step === 'allocation' && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-500">Total Payment Amount:</span>
                  <span className="font-mono font-bold text-slate-900 ml-2">
                    {MoneyUtil.format(amountMinor, currency)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAutoAllocate}
                    className="text-xs bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1" />
                    Auto-Allocate to Oldest
                  </Button>
                </div>
              </div>

              {/* Invoices List */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                  Unpaid Invoices for Student
                </span>

                {studentInvoices.length === 0 ? (
                  <div className="p-6 bg-slate-50 text-center rounded-2xl border border-slate-200 text-slate-500">
                    No outstanding invoices found for this student. The full payment amount will be safely credited as an unapplied advance balance.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200">
                    {studentInvoices.map((inv) => {
                      const currentAlloc = allocations[inv.id] || 0;
                      return (
                        <div key={inv.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-slate-50">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</span>
                              <Badge variant="amber" size="sm">
                                Due: {new Date(inv.dueDate).toLocaleDateString('en-GB')}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-slate-500">{inv.billingPeriodName || 'Standard Tuition'}</p>
                            <p className="text-[11px] text-slate-600 font-mono">
                              Remaining Balance: {MoneyUtil.format(inv.remainingBalanceMinor, inv.currency)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="text-slate-500 text-[11px]">Allocate (PKR):</label>
                            <input
                              type="number"
                              value={currentAlloc > 0 ? (currentAlloc / 100).toString() : ''}
                              onChange={(e) => {
                                const valMinor = Math.round((parseFloat(e.target.value) || 0) * 100);
                                setAllocations((prev) => ({
                                  ...prev,
                                  [inv.id]: Math.min(valMinor, inv.remainingBalanceMinor),
                                }));
                              }}
                              placeholder="0"
                              className="w-28 p-1.5 rounded-lg border border-slate-300 font-mono font-bold text-right text-xs"
                            />
                            <button
                              onClick={() => {
                                setAllocations((prev) => ({
                                  ...prev,
                                  [inv.id]: inv.remainingBalanceMinor,
                                }));
                              }}
                              className="text-[10px] text-emerald-700 hover:underline px-1"
                            >
                              Max
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Allocation Summary Bar */}
              <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs">
                <div>
                  <span className="text-slate-600">Total Allocated: </span>
                  <span className="font-mono font-bold text-slate-900">
                    {MoneyUtil.format(totalAllocatedMinor, currency)}
                  </span>
                </div>
                <div>
                  <span className="text-emerald-700 font-bold">Unapplied Advance Credit: </span>
                  <span className="font-mono font-bold text-emerald-800">
                    {MoneyUtil.format(unappliedCreditMinor, currency)}
                  </span>
                </div>
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-200">
                <Button variant="outline" size="sm" onClick={() => setStep('details')}>
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setStep('review')}
                  className="bg-slate-900 hover:bg-slate-800 gap-1.5"
                >
                  <span>Review & Confirm</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW & CONFIRM */}
          {step === 'review' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200 space-y-2">
                <h4 className="font-bold text-emerald-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Payment Confirmation Summary
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-500">Student:</span>
                    <p className="font-bold text-slate-900">
                      {studentsWithDues.find((s) => s.studentId === selectedStudentId)?.studentName}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Amount:</span>
                    <p className="font-mono font-bold text-emerald-700 text-sm">
                      {MoneyUtil.format(amountMinor, currency)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Method / Channel:</span>
                    <p className="font-semibold text-slate-800 uppercase">{method} / {channel}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Payer:</span>
                    <p className="font-semibold text-slate-800">{payerName}</p>
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  Immediate Automated Outcomes:
                </span>
                <ul className="list-disc list-inside space-y-1 text-slate-600 text-[11px]">
                  <li>
                    {totalAllocatedMinor > 0
                      ? `Immediately applies ${MoneyUtil.format(totalAllocatedMinor, currency)} to ${Object.keys(allocations).length} student invoices.`
                      : 'No invoices allocated directly.'}
                  </li>
                  {unappliedCreditMinor > 0 && (
                    <li className="text-emerald-700 font-semibold">
                      Stores {MoneyUtil.format(unappliedCreditMinor, currency)} as unapplied advance balance for subsequent billing runs.
                    </li>
                  )}
                  <li>Automatically issues an immutable Official Fee Receipt with audit hash.</li>
                  <li>Generates audit log entries under user account {session?.fullName || 'Cashier'}.</li>
                </ul>
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-200">
                <Button variant="outline" size="sm" onClick={() => setStep('allocation')}>
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSubmitPayment}
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSubmitting ? 'Recording & Issuing...' : 'Confirm & Issue Receipt'}</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

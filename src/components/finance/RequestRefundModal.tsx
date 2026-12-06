/**
 * The Great Garden School OS - Request Payment Refund Modal
 * Phase 12C - Refund Request Engine with Dual Approval Threshold Enforcement
 */

import React, { useState } from 'react';
import { RotateCcw, AlertTriangle, AlertCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Payment, PaymentRefund } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface RequestRefundModalProps {
  payment: Payment | null;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onSuccess: () => void;
}

export const RequestRefundModal: React.FC<RequestRefundModalProps> = ({
  payment,
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [amountInput, setAmountInput] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [category, setCategory] = useState<PaymentRefund['category']>('overpayment_return');
  const [method, setMethod] = useState<PaymentRefund['method']>('bank_transfer');
  const [destBank, setDestBank] = useState<string>('');
  const [destAccount, setDestAccount] = useState<string>('');
  const [destTitle, setDestTitle] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (payment) {
      const maxRefundable = (payment.amountMinor - payment.refundedAmountMinor) / 100;
      setAmountInput(maxRefundable.toString());
      setDestTitle(payment.payerName);
    }
  }, [payment]);

  if (!isOpen || !payment) return null;

  const maxRefundableMinor = payment.amountMinor - payment.refundedAmountMinor;
  const requestedMinor = Math.round((parseFloat(amountInput) || 0) * 100);
  const isDualApprovalRequired = requestedMinor >= 2500000; // >= 25,000 PKR

  const handleSubmit = () => {
    setError(null);
    if (requestedMinor <= 0) {
      setError('Refund amount must be greater than zero.');
      return;
    }
    if (requestedMinor > maxRefundableMinor) {
      setError(`Refund amount cannot exceed maximum refundable balance (${MoneyUtil.format(maxRefundableMinor, payment.currency)}).`);
      return;
    }
    if (!reason.trim()) {
      setError('A formal justification is mandatory for refund requests.');
      return;
    }

    setIsSubmitting(true);
    try {
      paymentService.requestRefund(
        {
          paymentId: payment.id,
          amountMinor: requestedMinor,
          reason,
          category,
          method,
          destinationDetails:
            method === 'bank_transfer'
              ? {
                  bankName: destBank,
                  accountNumber: destAccount,
                  accountTitle: destTitle,
                }
              : undefined,
        },
        session
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Refund request failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Request Refund (${payment.paymentNumber})`}
    >
      <div className="space-y-4 text-xs">
        {/* Payment Summary */}
        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex justify-between items-center">
          <div>
            <p className="font-bold text-slate-900">{payment.studentName} ({payment.admissionNumber})</p>
            <p className="text-[11px] text-slate-500">Paid: {MoneyUtil.format(payment.amountMinor, payment.currency)} via {payment.method}</p>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400">Max Refundable</span>
            <p className="font-mono font-bold text-emerald-700 text-sm">
              {MoneyUtil.format(maxRefundableMinor, payment.currency)}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Dual Approval Alert if applicable */}
        {isDualApprovalRequired && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-[11px]">
              <span className="font-bold">Institutional Dual Approval Threshold Triggered</span>
              <p className="mt-0.5 text-amber-800">
                Refunds equal to or exceeding ₨ 25,000 require independent secondary authorization by the Super Administrator or Principal before disbursement.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Refund Amount (PKR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Refund Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            >
              <option value="overpayment_return">Overpayment Return</option>
              <option value="security_deposit_refund">Security Deposit Refund (Graduation/Withdrawal)</option>
              <option value="scholarship_retroactive_credit">Retroactive Scholarship Adjustment</option>
              <option value="withdrawal_adjustment">Student Withdrawal Fee Pro-rata</option>
              <option value="sibling_discount_rebate">Retroactive Sibling Discount Rebate</option>
              <option value="other">Other Administrative Adjustment</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Disbursement Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as any)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            >
              <option value="bank_transfer">Direct Bank Transfer (IBFT)</option>
              <option value="cheque">Institutional Payee Cheque</option>
              <option value="cash">Counter Cash Payout</option>
              <option value="credit_advance">Credit Note (Advance Retention)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Payee Title / Account Name</label>
            <input
              type="text"
              value={destTitle}
              onChange={(e) => setDestTitle(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>

        {method === 'bank_transfer' && (
          <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bank Name</label>
              <input
                type="text"
                value={destBank}
                onChange={(e) => setDestBank(e.target.value)}
                placeholder="Meezan Bank Ltd"
                className="w-full p-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Account / IBAN</label>
              <input
                type="text"
                value={destAccount}
                onChange={(e) => setDestAccount(e.target.value)}
                placeholder="PK64MEZN000..."
                className="w-full p-2 rounded-lg border border-slate-300 font-mono text-xs"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Official Reason & Justification <span className="text-rose-500">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Explain context for refund request..."
            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Refund Request'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

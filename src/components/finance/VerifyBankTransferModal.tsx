/**
 * The Great Garden School OS - Verify Bank Transfer Modal
 * Phase 12C - Verify or Reject pending bank deposit slips
 */

import React, { useState } from 'react';
import { Building, CheckCircle2, XCircle, AlertCircle, FileText } from 'lucide-react';
import { Payment } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface VerifyBankTransferModalProps {
  payment: Payment | null;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onSuccess: () => void;
}

export const VerifyBankTransferModal: React.FC<VerifyBankTransferModalProps> = ({
  payment,
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [action, setAction] = useState<'verify' | 'reject'>('verify');
  const [notes, setNotes] = useState<string>('Deposit slip verified on bank portal');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const handleAction = () => {
    setError(null);
    if (action === 'reject' && !notes.trim()) {
      setError('A reason must be specified when rejecting a bank transfer.');
      return;
    }

    setIsSubmitting(true);
    try {
      paymentService.verifyBankTransfer(payment.id, action, notes, session);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Bank Transfer Verification (${payment.paymentNumber})`}
    >
      <div className="space-y-4 text-xs">
        {/* Transfer details card */}
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-bold text-slate-800 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-emerald-600" />
              {payment.bankDetails?.bankName || 'Direct Bank Transfer'}
            </span>
            <span className="font-mono font-bold text-slate-900 text-sm">
              {MoneyUtil.format(payment.amountMinor, payment.currency)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200">
            <div>Deposit Slip: <span className="font-mono font-semibold text-slate-900">{payment.bankDetails?.depositSlipNumber || payment.externalReference || 'N/A'}</span></div>
            <div>Account Title: <span className="font-semibold text-slate-900">{payment.bankDetails?.accountTitle || payment.payerName}</span></div>
            <div>Transfer Date: <span className="text-slate-900">{payment.bankDetails?.transferDate || new Date(payment.paymentDate).toLocaleDateString('en-GB')}</span></div>
            <div>Student: <span className="font-semibold text-slate-900">{payment.studentName} ({payment.admissionNumber})</span></div>
          </div>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Action Toggle */}
        <div className="space-y-1.5">
          <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
            Verification Decision
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setAction('verify');
                setNotes('Deposit slip verified on corporate bank statement');
              }}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-all ${
                action === 'verify'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-500/20'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verify & Confirm</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAction('reject');
                setNotes('Deposit slip invalid / funds not received');
              }}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-all ${
                action === 'reject'
                  ? 'bg-rose-50 border-rose-500 text-rose-900 ring-2 ring-rose-500/20'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <XCircle className="w-4 h-4 text-rose-600" />
              <span>Reject Slip</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Audit Trail Notes & Justification <span className="text-rose-500">*</span>
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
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
            onClick={handleAction}
            disabled={isSubmitting}
            className={action === 'verify' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}
          >
            {isSubmitting ? 'Processing...' : action === 'verify' ? 'Confirm Verification' : 'Reject Slip'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

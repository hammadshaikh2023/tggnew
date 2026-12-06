/**
 * The Great Garden School OS - Process Cheque Modal
 * Phase 12C - Clear Cheque or Record Dishonored/Bounced Cheque with Reversal
 */

import React, { useState } from 'react';
import { FileText, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import { Payment } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ProcessChequeModalProps {
  payment: Payment | null;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onSuccess: () => void;
}

export const ProcessChequeModal: React.FC<ProcessChequeModalProps> = ({
  payment,
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [action, setAction] = useState<'clear' | 'bounce'>('clear');
  const [bounceReason, setBounceReason] = useState<string>('Insufficient funds / Refer to drawer');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const handleAction = () => {
    setError(null);
    if (action === 'bounce' && !bounceReason.trim()) {
      setError('A reason must be recorded for bounced cheques.');
      return;
    }

    setIsSubmitting(true);
    try {
      paymentService.processChequeStatus(payment.id, action, bounceReason, session);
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
      title={`Process Cheque Clearance (${payment.chequeDetails?.chequeNumber || payment.paymentNumber})`}
    >
      <div className="space-y-4 text-xs">
        {/* Cheque Info Card */}
        <div className="p-4 bg-amber-50/50 rounded-2xl border border-amber-200 space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-bold text-amber-900 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-amber-600" />
              Cheque #{payment.chequeDetails?.chequeNumber}
            </span>
            <span className="font-mono font-bold text-slate-900 text-sm">
              {MoneyUtil.format(payment.amountMinor, payment.currency)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1 border-t border-amber-200/60">
            <div>Bank: <span className="font-semibold text-slate-900">{payment.chequeDetails?.bankName}</span></div>
            <div>Drawer: <span className="font-semibold text-slate-900">{payment.chequeDetails?.drawerName || payment.payerName}</span></div>
            <div>Cheque Date: <span className="text-slate-900">{payment.chequeDetails?.chequeDate}</span></div>
            <div>Student: <span className="font-semibold text-slate-900">{payment.studentName}</span></div>
          </div>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
            Clearing Action
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAction('clear')}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-all ${
                action === 'clear'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-500/20'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Mark Cleared (Funds Settled)</span>
            </button>

            <button
              type="button"
              onClick={() => setAction('bounce')}
              className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition-all ${
                action === 'bounce'
                  ? 'bg-rose-50 border-rose-500 text-rose-900 ring-2 ring-rose-500/20'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Mark Bounced (Reverse Payment)</span>
            </button>
          </div>
        </div>

        {action === 'bounce' && (
          <div className="space-y-2 p-3 bg-rose-50/60 rounded-xl border border-rose-200">
            <label className="block font-semibold text-rose-900">
              Cheque Dishonor / Bounce Reason <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={bounceReason}
              onChange={(e) => setBounceReason(e.target.value)}
              placeholder="e.g. Signature mismatch / Insufficient funds"
              className="w-full p-2 rounded-lg border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
            />
            <p className="text-[11px] text-rose-700 italic">
              Executing a cheque bounce will automatically restore the unpaid balances on any previously allocated invoices and log a formal Reversal record.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleAction}
            disabled={isSubmitting}
            className={action === 'clear' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}
          >
            {isSubmitting ? 'Updating...' : action === 'clear' ? 'Confirm Cheque Clearance' : 'Record Reversal'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

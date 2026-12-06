/**
 * The Great Garden School OS - Administrative Payment Reversal Modal
 * Phase 12C - Controlled reversal restoring invoice balances
 */

import React, { useState } from 'react';
import { RotateCcw, AlertTriangle, AlertCircle, ShieldAlert } from 'lucide-react';
import { Payment, PaymentReversal } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ReversePaymentModalProps {
  payment: Payment | null;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onSuccess: () => void;
}

export const ReversePaymentModal: React.FC<ReversePaymentModalProps> = ({
  payment,
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [reason, setReason] = useState<string>('');
  const [category, setCategory] = useState<PaymentReversal['category']>('administrative_correction');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const handleReverse = () => {
    setError(null);
    if (!reason.trim()) {
      setError('A comprehensive justification is required for payment reversal.');
      return;
    }

    setIsSubmitting(true);
    try {
      paymentService.executeAdministrativeReversal(payment.id, reason, category, session);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Reversal failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Execute Payment Reversal (${payment.paymentNumber})`}
    >
      <div className="space-y-4 text-xs">
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-rose-900">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold text-xs">Irreversible Financial Reversal Action</span>
            <p className="text-[11px] text-rose-800 leading-relaxed">
              Reversing payment <span className="font-mono font-bold">{payment.paymentNumber}</span> for{' '}
              <span className="font-bold">{MoneyUtil.format(payment.amountMinor, payment.currency)}</span> will invalidate its official receipt and immediately restore open balances on all linked invoices.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Reversal Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
          >
            <option value="administrative_correction">Administrative Correction (Erroneous Entry)</option>
            <option value="bounced_cheque">Bounced Cheque / Dishonored Instrument</option>
            <option value="failed_settlement">Failed Bank Settlement / Chargeback</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Mandatory Audit Justification <span className="text-rose-500">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Document detailed reason for reversing this financial transaction..."
            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleReverse}
            disabled={isSubmitting}
            className="bg-rose-600 hover:bg-rose-700"
          >
            {isSubmitting ? 'Executing Reversal...' : 'Authorize Reversal'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

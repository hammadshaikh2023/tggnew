/**
 * The Great Garden School OS - Allocate Unapplied Payment Modal
 * Phase 12C - Allocate existing unapplied advances to open invoices
 */

import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Layers,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Payment, Invoice } from '../../types/finance';
import { invoiceService } from '../../services/finance/invoiceService';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface AllocatePaymentModalProps {
  payment: Payment | null;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onAllocationSuccess: () => void;
}

export const AllocatePaymentModal: React.FC<AllocatePaymentModalProps> = ({
  payment,
  isOpen,
  onClose,
  session,
  onAllocationSuccess,
}) => {
  const [openInvoices, setOpenInvoices] = useState<Invoice[]>([]);
  const [allocations, setAllocations] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !payment) return;

    const invoices = invoiceService.getInvoicesForStudent(payment.studentId).filter((i) => i.remainingBalanceMinor > 0);
    setOpenInvoices(invoices);
    setAllocations({});
    setError(null);
  }, [isOpen, payment]);

  if (!isOpen || !payment) return null;

  const totalAllocatedMinor: number = (Object.values(allocations) as number[]).reduce(
    (sum: number, v: number) => sum + (Number(v) || 0),
    0
  );
  const remainingUnapplied: number = payment.unappliedAmountMinor - totalAllocatedMinor;

  const handleAutoAllocate = () => {
    let remainingToDistribute = payment.unappliedAmountMinor;
    const newAlloc: Record<string, number> = {};

    const sorted = [...openInvoices].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    for (const inv of sorted) {
      if (remainingToDistribute <= 0) break;
      const allocateForThis = Math.min(inv.remainingBalanceMinor, remainingToDistribute);
      newAlloc[inv.id] = allocateForThis;
      remainingToDistribute -= allocateForThis;
    }

    setAllocations(newAlloc);
  };

  const handleConfirmAllocation = () => {
    setError(null);
    if (totalAllocatedMinor <= 0) {
      setError('Please specify an amount to allocate to at least one invoice.');
      return;
    }
    if (totalAllocatedMinor > payment.unappliedAmountMinor) {
      setError('Total allocated exceeds available unapplied advance balance.');
      return;
    }

    setIsSubmitting(true);
    try {
      const allocationList: { invoiceId: string; amountMinor: number }[] = Object.entries(allocations)
        .filter(([_, amt]) => Number(amt) > 0)
        .map(([invoiceId, amt]) => ({
          invoiceId,
          amountMinor: Number(amt),
        }));

      paymentService.allocatePayment(payment.id, allocationList, session);
      onAllocationSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to allocate payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Allocate Advance Credit (${payment.paymentNumber})`}
    >
      <div className="space-y-4 text-xs">
        {/* Payment Summary */}
        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
          <div>
            <p className="font-bold text-slate-900">{payment.studentName} ({payment.admissionNumber})</p>
            <p className="text-[11px] text-slate-500">Payer: {payment.payerName} | Date: {new Date(payment.paymentDate).toLocaleDateString('en-GB')}</p>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400">Available Advance</span>
            <p className="font-mono font-bold text-emerald-700 text-sm">
              {MoneyUtil.format(payment.unappliedAmountMinor, payment.currency)}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-between items-center pt-1">
          <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
            Eligible Outstanding Invoices
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoAllocate}
            className="text-[11px] bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Auto Allocate
          </Button>
        </div>

        {openInvoices.length === 0 ? (
          <div className="p-6 bg-slate-50 text-center rounded-2xl border border-slate-200 text-slate-500">
            No unpaid invoices found for this student. The unapplied balance will remain available for future billing runs.
          </div>
        ) : (
          <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200 max-h-60 overflow-y-auto">
            {openInvoices.map((inv) => {
              const currentVal = allocations[inv.id] || 0;
              return (
                <div key={inv.id} className="p-3 flex items-center justify-between bg-white hover:bg-slate-50">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</span>
                      <Badge variant="amber" size="sm">
                        Due: {new Date(inv.dueDate).toLocaleDateString('en-GB')}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">{inv.billingPeriodName}</p>
                    <p className="text-[11px] text-slate-600 font-mono">
                      Remaining: {MoneyUtil.format(inv.remainingBalanceMinor, inv.currency)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={currentVal > 0 ? (currentVal / 100).toString() : ''}
                      onChange={(e) => {
                        const valMinor = Math.round((parseFloat(e.target.value) || 0) * 100);
                        setAllocations((prev) => ({
                          ...prev,
                          [inv.id]: Math.min(valMinor, inv.remainingBalanceMinor),
                        }));
                      }}
                      placeholder="0"
                      className="w-24 p-1.5 rounded-lg border border-slate-300 font-mono font-bold text-right text-xs"
                    />
                    <button
                      onClick={() => {
                        const maxToGive = Math.min(inv.remainingBalanceMinor, payment.unappliedAmountMinor);
                        setAllocations((prev) => ({
                          ...prev,
                          [inv.id]: maxToGive,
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

        {/* Totals */}
        <div className="p-3 bg-slate-100 rounded-xl flex justify-between items-center text-xs font-semibold">
          <div>
            <span className="text-slate-600">Allocated Now: </span>
            <span className="font-mono text-slate-900">{MoneyUtil.format(totalAllocatedMinor, payment.currency)}</span>
          </div>
          <div>
            <span className="text-slate-600">Remaining Unapplied: </span>
            <span className="font-mono text-emerald-700">{MoneyUtil.format(remainingUnapplied, payment.currency)}</span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleConfirmAllocation}
            disabled={isSubmitting || totalAllocatedMinor <= 0}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {isSubmitting ? 'Applying...' : 'Confirm Allocation'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

/**
 * The Great Garden School OS - Official School Fee Receipt Modal
 * Phase 12C - Printable Official 3-Section Institutional Receipt
 * 
 * Features:
 * - Institutional branding snapshot (School name, campus, address, NTN, contact).
 * - Receipt #, Payment #, Cashier Name, Date, Student & Class details.
 * - Itemized allocation breakdown + Unapplied advance credit notice.
 * - Reprint stamp & count indicator if reprinted.
 * - Print-optimized CSS styling with browser print triggers.
 */

import React, { useState } from 'react';
import {
  Printer,
  X,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  User,
  CreditCard,
  Building,
  RotateCcw,
  Download,
  AlertTriangle,
  Receipt as ReceiptIcon,
} from 'lucide-react';
import { OfficialReceipt } from '../../types/finance';
import { MoneyUtil } from '../../utils/money';
import { paymentService } from '../../services/finance/paymentService';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface OfficialReceiptModalProps {
  receipt: OfficialReceipt | null;
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onReprintSuccess?: (updatedReceipt: OfficialReceipt) => void;
}

export const OfficialReceiptModal: React.FC<OfficialReceiptModalProps> = ({
  receipt,
  isOpen,
  onClose,
  session,
  onReprintSuccess,
}) => {
  const [currentReceipt, setCurrentReceipt] = useState<OfficialReceipt | null>(receipt);
  const [isReprintModalOpen, setIsReprintModalOpen] = useState(false);
  const [reprintReason, setReprintReason] = useState('');
  const [isReprinting, setIsReprinting] = useState(false);
  const [reprintError, setReprintError] = useState<string | null>(null);

  React.useEffect(() => {
    setCurrentReceipt(receipt);
  }, [receipt]);

  if (!isOpen || !currentReceipt) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleConfirmReprint = () => {
    if (!reprintReason.trim()) {
      setReprintError('A recorded administrative reason is mandatory for receipt reprinting.');
      return;
    }
    setReprintError(null);
    setIsReprinting(true);

    try {
      const updated = paymentService.reprintReceipt(currentReceipt.id, reprintReason, session);
      setCurrentReceipt({ ...updated });
      if (onReprintSuccess) {
        onReprintSuccess(updated);
      }
      setIsReprintModalOpen(false);
      setReprintReason('');
    } catch (err: any) {
      setReprintError(err.message || 'Failed to record reprint.');
    } finally {
      setIsReprinting(false);
    }
  };

  const totalAllocated = currentReceipt.allocations.reduce((sum, a) => sum + a.amountMinor, 0);

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 print:p-0 print:bg-white">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden print:border-none print:shadow-none print:rounded-none">
          {/* Action Header - Hidden during print */}
          <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between print:hidden">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100">
                <ReceiptIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  Official Fee Receipt
                  <Badge variant={currentReceipt.status === 'valid' ? 'emerald' : 'rose'} size="sm">
                    {currentReceipt.status === 'valid' ? 'Verified Official' : 'Reversed'}
                  </Badge>
                  {currentReceipt.isReprint && (
                    <Badge variant="amber" size="sm">
                      Reprint #{currentReceipt.reprintCount}
                    </Badge>
                  )}
                </h3>
                <p className="text-xs text-slate-500 font-mono">{currentReceipt.receiptNumber}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsReprintModalOpen(true)}
                className="gap-1.5 text-xs text-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reprint</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handlePrint}
                className="gap-1.5 text-xs bg-slate-900 hover:bg-slate-800"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Copy</span>
              </Button>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors ml-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Printable Document Body */}
          <div id="printable-receipt-content" className="p-6 sm:p-8 space-y-6 text-slate-900 bg-white">
            {/* Watermark for reprints */}
            {currentReceipt.isReprint && (
              <div className="border-2 border-dashed border-amber-300 bg-amber-50/70 p-3 rounded-xl flex items-center justify-between text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-bold">OFFICIAL DUPLICATE / REPRINT</span> — Issued on{' '}
                    {new Date(currentReceipt.lastReprintedAt || '').toLocaleDateString('en-GB')} by{' '}
                    {currentReceipt.lastReprintedByName || 'Finance Counter'}.
                  </div>
                </div>
                <span className="font-mono font-bold text-amber-700">Copy #{currentReceipt.reprintCount}</span>
              </div>
            )}

            {/* Institution Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-black text-sm">
                    TG
                  </div>
                  <div>
                    <h1 className="text-lg font-black tracking-tight text-slate-900">
                      {currentReceipt.institutionalSnapshot.schoolName}
                    </h1>
                    <p className="text-xs font-semibold text-emerald-700">
                      {currentReceipt.institutionalSnapshot.campusName}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 max-w-sm mt-1">
                  {currentReceipt.institutionalSnapshot.address}
                </p>
                <p className="text-[11px] text-slate-500">
                  Tel: {currentReceipt.institutionalSnapshot.phone} | Email: {currentReceipt.institutionalSnapshot.email}
                </p>
                {currentReceipt.institutionalSnapshot.taxId && (
                  <p className="text-[11px] font-mono text-slate-500">
                    NTN / Tax Reg: {currentReceipt.institutionalSnapshot.taxId}
                  </p>
                )}
              </div>

              <div className="sm:text-right space-y-1 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 sm:min-w-[200px]">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  Official Receipt
                </span>
                <p className="text-sm font-mono font-bold text-slate-900">{currentReceipt.receiptNumber}</p>
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200 mt-1">
                  <div>Date: {new Date(currentReceipt.paymentDate).toLocaleDateString('en-GB')}</div>
                  <div className="font-mono">Ref: {currentReceipt.paymentNumber}</div>
                </div>
              </div>
            </div>

            {/* Student & Payer Information Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Student Name</span>
                <p className="font-bold text-slate-900 mt-0.5">{currentReceipt.studentName}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Admission Number</span>
                <p className="font-mono font-semibold text-slate-800 mt-0.5">{currentReceipt.admissionNumber}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Class & Section</span>
                <p className="font-medium text-slate-800 mt-0.5">{currentReceipt.classSectionName}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Paid By</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {currentReceipt.payerName} ({currentReceipt.payerRelationship})
                </p>
              </div>
            </div>

            {/* Itemized Allocation Table */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Settled Invoices & Fee Allocations
              </span>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100/75 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Invoice Number</th>
                      <th className="py-2.5 px-3">Billing Period</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3 text-right">Allocated Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {currentReceipt.allocations.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-3 px-3 text-slate-500 text-center italic">
                          No specific invoices allocated. Full amount retained as unapplied advance balance.
                        </td>
                      </tr>
                    ) : (
                      currentReceipt.allocations.map((alloc, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">{alloc.invoiceNumber}</td>
                          <td className="py-2.5 px-3 text-slate-600">{alloc.billingPeriodName || 'Standard Term'}</td>
                          <td className="py-2.5 px-3 text-slate-500 font-mono">
                            {alloc.invoiceDueDate ? new Date(alloc.invoiceDueDate).toLocaleDateString('en-GB') : '-'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                            {MoneyUtil.format(alloc.amountMinor, currentReceipt.currency)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary & Settlement Breakdown */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-2">
              <div className="text-xs space-y-1 bg-slate-50 p-3.5 rounded-xl border border-slate-200 sm:w-1/2">
                <div className="font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">
                  Payment Method Details
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-slate-500">Payment Method:</span>
                  <span className="font-semibold uppercase text-slate-800">{currentReceipt.paymentMethod}</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-slate-500">Channel:</span>
                  <span className="font-semibold text-slate-800 capitalize">{currentReceipt.paymentChannel.replace('_', ' ')}</span>
                </div>
                {currentReceipt.reference && (
                  <div className="flex justify-between py-0.5">
                    <span className="text-slate-500">Transaction / Slip Ref:</span>
                    <span className="font-mono font-semibold text-slate-800">{currentReceipt.reference}</span>
                  </div>
                )}
                <div className="flex justify-between py-0.5">
                  <span className="text-slate-500">Processing Cashier:</span>
                  <span className="font-medium text-slate-800">{currentReceipt.cashierName}</span>
                </div>
              </div>

              <div className="w-full sm:w-5/12 bg-slate-100/70 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Total Amount Paid:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {MoneyUtil.format(currentReceipt.amountMinor, currentReceipt.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Applied to Invoices:</span>
                  <span className="font-mono text-slate-800">
                    {MoneyUtil.format(totalAllocated, currentReceipt.currency)}
                  </span>
                </div>
                <div className="flex justify-between font-bold pt-2 border-t border-slate-300">
                  <span className="text-emerald-700">Unapplied Advance Credit:</span>
                  <span className="font-mono text-emerald-800">
                    {MoneyUtil.format(currentReceipt.unappliedCreditMinor, currentReceipt.currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Signature & Verification Block */}
            <div className="pt-8 grid grid-cols-2 gap-8 border-t border-slate-200 text-center text-xs">
              <div>
                <div className="h-10 border-b border-slate-300 w-3/4 mx-auto mb-1"></div>
                <p className="font-semibold text-slate-700">Depositor / Parent Signature</p>
                <p className="text-[10px] text-slate-400">Received with thanks</p>
              </div>
              <div>
                <div className="h-10 border-b border-slate-300 w-3/4 mx-auto mb-1 flex items-end justify-center">
                  <span className="text-[10px] font-mono text-slate-400 italic mb-1">System Verified Stamp</span>
                </div>
                <p className="font-semibold text-slate-700">Authorized Accounts Cashier</p>
                <p className="text-[10px] text-slate-400">{currentReceipt.institutionalSnapshot.schoolName}</p>
              </div>
            </div>

            {/* Legal Notice */}
            <p className="text-[10px] text-slate-400 text-center italic pt-4">
              This is a computer-generated institutional receipt from The Great Garden School OS. No manual alterations permitted.
              Any discrepancy must be reported to the Finance Department within 7 school working days.
            </p>
          </div>
        </div>
      </div>

      {/* Reprint Reason Modal */}
      <Modal
        isOpen={isReprintModalOpen}
        onClose={() => setIsReprintModalOpen(false)}
        title="Record Official Receipt Reprint"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            For financial compliance and audit trail integrity, any reprint of official receipts must be logged with an explicit administrative reason.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reprint Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={reprintReason}
              onChange={(e) => setReprintReason(e.target.value)}
              placeholder="e.g., Parent requested duplicate copy for tax filing / Original copy mislaid..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              rows={3}
            />
          </div>

          {reprintError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{reprintError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsReprintModalOpen(false)}
              disabled={isReprinting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmReprint}
              disabled={isReprinting}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {isReprinting ? 'Logging...' : 'Confirm & Mark Reprint'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

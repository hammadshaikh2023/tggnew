/**
 * The Great Garden School OS - Phase 12B
 * Student Portal - Fees & Invoices View
 */

import React, { useState } from 'react';
import {
  Receipt,
  Download,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileText,
  DollarSign,
  Building,
  Info,
} from 'lucide-react';
import { invoiceService } from '../../../services/finance/invoiceService';
import { Invoice } from '../../../types/finance';
import { MoneyUtil } from '../../../utils/money';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { InvoiceDetailModal } from '../../finance/InvoiceDetailModal';
import { UserSession } from '../../../types/auth';

interface StudentFeesViewProps {
  studentId: string;
  session: UserSession | null;
}

export const StudentFeesView: React.FC<StudentFeesViewProps> = ({ studentId, session }) => {
  const invoices = invoiceService.getInvoicesForStudent(studentId);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const totalBilledMinor = invoices.reduce((acc, i) => acc + i.netPayableMinor, 0);
  const totalPaidMinor = invoices.reduce((acc, i) => acc + i.amountPaidMinor, 0);
  const totalBalanceMinor = invoices.reduce((acc, i) => acc + i.remainingBalanceMinor, 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            Institutional Fee Invoices & Statements
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Official term fee statements, fee breakdowns, and verified payment records.
          </p>
        </div>

        <Badge variant={totalBalanceMinor === 0 ? 'emerald' : 'amber'} size="sm">
          {totalBalanceMinor === 0 ? 'All Accounts Cleared' : 'Pending Balance'}
        </Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl">
          <span className="text-[10px] uppercase font-bold text-slate-400">Total Billed Fees</span>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
            {MoneyUtil.formatMinor(totalBilledMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-slate-500">Academic Year 2026–2027</span>
        </div>

        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
          <span className="text-[10px] uppercase font-bold text-emerald-700">Total Cleared</span>
          <p className="text-2xl font-bold font-mono text-emerald-800 mt-1">
            {MoneyUtil.formatMinor(totalPaidMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-emerald-600 font-semibold">Official Receipts</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl">
          <span className="text-[10px] uppercase font-bold text-rose-600">Remaining Balance</span>
          <p className="text-2xl font-bold font-mono text-rose-700 mt-1">
            {MoneyUtil.formatMinor(totalBalanceMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-slate-500">Due via Bank Wire / Cashier</span>
        </div>
      </div>

      {/* Invoices List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center text-xs">
          <span className="font-bold text-slate-800">Issued Invoices ({invoices.length})</span>
          <span className="text-slate-500">Click any invoice to view detailed line-item statement</span>
        </div>

        <div className="divide-y divide-slate-100">
          {invoices.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No fee invoices issued for this academic session yet.
            </div>
          ) : (
            invoices.map((inv) => (
              <div
                key={inv.id}
                onClick={() => setSelectedInvoice(inv)}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 cursor-pointer transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {inv.invoiceNumber}
                    </span>
                    <Badge
                      variant={
                        inv.status === 'paid'
                          ? 'emerald'
                          : inv.status === 'overdue'
                          ? 'rose'
                          : 'amber'
                      }
                      size="xs"
                    >
                      {inv.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {inv.billingPeriodName} • Due Date:{' '}
                    <strong className="text-slate-800">{inv.dueDate}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-4 self-end sm:self-center">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">
                      Payable / Balance
                    </span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {MoneyUtil.formatMinor(inv.netPayableMinor, inv.currency)}
                    </span>
                    {inv.remainingBalanceMinor > 0 && (
                      <span className="block text-[11px] font-mono text-rose-600 font-semibold">
                        Due: {MoneyUtil.formatMinor(inv.remainingBalanceMinor, inv.currency)}
                      </span>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedInvoice(inv);
                    }}
                    className="flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Bill</span>
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Payment Information Notice */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 text-xs text-slate-600">
        <div className="flex items-center gap-2 text-slate-900 font-bold">
          <Info className="w-4 h-4 text-emerald-600" />
          <span>Payment Methods & Settlement Notice</span>
        </div>
        <p>
          Online payment gateway integration will be available soon. Tuitions can currently be settled via direct bank wire transfer to{' '}
          <strong className="text-slate-800">Standard Chartered Bank (IBAN: PK36SCBL0000001123456701)</strong> quoting the invoice number as reference, or directly at the school Accounts Cashier counter.
        </p>
      </div>

      {/* Invoice Detail Modal */}
      <InvoiceDetailModal
        invoice={selectedInvoice}
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        session={session}
      />
    </div>
  );
};

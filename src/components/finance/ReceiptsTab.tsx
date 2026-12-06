/**
 * The Great Garden School OS - Official Receipts Registry Tab
 * Phase 12C - Official Receipts, Reprint Auditing & Institutional Proof of Payment
 */

import React, { useState, useEffect } from 'react';
import {
  Receipt,
  Search,
  Printer,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  User,
  Calendar,
  Building,
  Filter,
} from 'lucide-react';
import { OfficialReceipt } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { OfficialReceiptModal } from './OfficialReceiptModal';

interface ReceiptsTabProps {
  session: UserSession | null;
}

export const ReceiptsTab: React.FC<ReceiptsTabProps> = ({ session }) => {
  const [receipts, setReceipts] = useState<OfficialReceipt[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'valid' | 'reversed'>('all');
  const [reprintFilter, setReprintFilter] = useState<'all' | 'originals' | 'reprints'>('all');

  const [selectedReceipt, setSelectedReceipt] = useState<OfficialReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  const refreshReceipts = () => {
    setReceipts(paymentService.getReceipts());
  };

  useEffect(() => {
    refreshReceipts();
  }, []);

  const filteredReceipts = receipts.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (reprintFilter === 'originals' && r.isReprint) return false;
    if (reprintFilter === 'reprints' && !r.isReprint) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        r.receiptNumber.toLowerCase().includes(q) ||
        r.paymentNumber.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.admissionNumber.toLowerCase().includes(q) ||
        r.payerName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-600" />
            Official Receipts Registry
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Institutional fee receipts with legal tax ID, allocation breakdown, and reprint audit verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            {receipts.filter((r) => r.status === 'valid').length} Valid Receipts
          </Badge>
          <Badge variant="amber" size="sm">
            {receipts.filter((r) => r.isReprint).length} Reprints
          </Badge>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Receipt #, Payment #, Student, Admission #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="p-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="valid">Valid Official</option>
            <option value="reversed">Reversed / Voided</option>
          </select>

          <select
            value={reprintFilter}
            onChange={(e) => setReprintFilter(e.target.value as any)}
            className="p-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-700"
          >
            <option value="all">All Copies</option>
            <option value="originals">Original Prints Only</option>
            <option value="reprints">Reprints / Duplicates Only</option>
          </select>
        </div>
      </div>

      {/* Receipts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Receipt Number</th>
                <th className="py-3 px-4">Student & Class</th>
                <th className="py-3 px-4">Payer & Cashier</th>
                <th className="py-3 px-4">Date & Method</th>
                <th className="py-3 px-4 text-right">Total Paid</th>
                <th className="py-3 px-4 text-center">Status & Print Log</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredReceipts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No receipts match the search criteria.
                  </td>
                </tr>
              ) : (
                filteredReceipts.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                        {rec.receiptNumber}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                        Payment: {rec.paymentNumber}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{rec.studentName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{rec.admissionNumber}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{rec.classSectionName}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{rec.payerName}</div>
                      <div className="text-[11px] text-slate-500 capitalize">{rec.payerRelationship}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Cashier: {rec.cashierName}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-slate-900 font-medium">
                        {new Date(rec.paymentDate).toLocaleDateString('en-GB')}
                      </div>
                      <div className="font-semibold text-slate-700 uppercase text-[10px] mt-0.5">
                        {rec.paymentMethod} • {rec.paymentChannel.replace('_', ' ')}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        {MoneyUtil.format(rec.amountMinor, rec.currency)}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {rec.allocations.length} invoices settled
                      </div>
                      {rec.unappliedCreditMinor > 0 && (
                        <div className="text-[10px] text-emerald-700 font-mono font-semibold">
                          Advance: {MoneyUtil.format(rec.unappliedCreditMinor, rec.currency)}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <Badge variant={rec.status === 'valid' ? 'emerald' : 'rose'} size="sm">
                          {rec.status === 'valid' ? 'Valid' : 'Reversed'}
                        </Badge>
                        {rec.isReprint && (
                          <Badge variant="amber" size="sm">
                            Reprint #{rec.reprintCount}
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setSelectedReceipt(rec);
                          setIsReceiptModalOpen(true);
                        }}
                        className="bg-slate-900 hover:bg-slate-800 text-[11px] py-1 px-2.5 gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>View & Print</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Receipt Modal */}
      <OfficialReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        receipt={selectedReceipt}
        session={session}
        onReprintSuccess={(updated) => {
          setSelectedReceipt(updated);
          refreshReceipts();
        }}
      />
    </div>
  );
};

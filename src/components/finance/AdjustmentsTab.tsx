/**
 * The Great Garden School OS - Phase 12B
 * Central Adjustments (Credit Notes, Debit Notes, Late Fines, Write-Offs) Tab
 */

import React, { useState, useEffect } from 'react';
import {
  MinusCircle,
  PlusCircle,
  Clock,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileText,
  User,
  Calendar,
  XCircle,
} from 'lucide-react';
import { adjustmentService } from '../../services/finance/adjustmentService';
import { CreditNote, DebitNote, LateFine, WriteOff } from '../../types/finance';
import { MoneyUtil } from '../../utils/money';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { UserSession } from '../../types/auth';

interface AdjustmentsTabProps {
  session: UserSession | null;
}

export const AdjustmentsTab: React.FC<AdjustmentsTabProps> = ({ session }) => {
  const [subTab, setSubTab] = useState<'credit_notes' | 'debit_notes' | 'late_fines' | 'write_offs'>('credit_notes');

  const [creditNotes, setCreditNotes] = useState<CreditNote[]>(() => adjustmentService.getAllCreditNotes());
  const [debitNotes, setDebitNotes] = useState<DebitNote[]>(() => adjustmentService.getAllDebitNotes());
  const [fines, setFines] = useState<LateFine[]>(() => adjustmentService.getAllFines());
  const [writeOffs, setWriteOffs] = useState<WriteOff[]>(() => adjustmentService.getAllWriteOffs());

  const reload = () => {
    setCreditNotes(adjustmentService.getAllCreditNotes());
    setDebitNotes(adjustmentService.getAllDebitNotes());
    setFines(adjustmentService.getAllFines());
    setWriteOffs(adjustmentService.getAllWriteOffs());
  };

  useEffect(() => {
    const unsub = adjustmentService.subscribe(() => {
      reload();
    });
    return unsub;
  }, []);

  const handleWaiveFine = (fineId: string) => {
    const reason = prompt('Please enter justification for waiving this overdue penalty:');
    if (reason) {
      try {
        adjustmentService.waiveLateFine(fineId, reason, session);
        reload();
      } catch (e: any) {
        alert(e.message);
      }
    }
  };

  const handleApproveWriteOff = (woId: string) => {
    if (confirm('Approve this Bad Debt Write-Off? This will deduct the remaining balance from the invoice.')) {
      try {
        adjustmentService.approveWriteOff(woId, session);
        reload();
      } catch (e: any) {
        alert(e.message);
      }
    }
  };

  const handleRejectWriteOff = (woId: string) => {
    const reason = prompt('Rejection reason:');
    if (reason) {
      try {
        adjustmentService.rejectWriteOff(woId, reason, session);
        reload();
      } catch (e: any) {
        alert(e.message);
      }
    }
  };

  const handleVoidCreditNote = (cnId: string) => {
    const reason = prompt('Reason for voiding this Credit Note:');
    if (reason) {
      try {
        adjustmentService.voidCreditNote(cnId, reason, session);
        reload();
      } catch (e: any) {
        alert(e.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            Financial Adjustments & Audit Instruments
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Non-mutating ledger corrections: formal Credit Notes, Debit Notes, late fee assessments, and bad debt write-offs.
          </p>
        </div>

        {/* SubTab switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setSubTab('credit_notes')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              subTab === 'credit_notes'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MinusCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>Credit Notes ({creditNotes.length})</span>
          </button>

          <button
            onClick={() => setSubTab('debit_notes')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              subTab === 'debit_notes'
                ? 'bg-white text-indigo-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5 text-indigo-600" />
            <span>Debit Notes ({debitNotes.length})</span>
          </button>

          <button
            onClick={() => setSubTab('late_fines')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              subTab === 'late_fines'
                ? 'bg-white text-rose-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-rose-600" />
            <span>Late Fines ({fines.length})</span>
          </button>

          <button
            onClick={() => setSubTab('write_offs')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
              subTab === 'write_offs'
                ? 'bg-white text-purple-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Write-Offs ({writeOffs.length})</span>
          </button>
        </div>
      </div>

      {/* Credit Notes View */}
      {subTab === 'credit_notes' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-emerald-50/30 flex justify-between items-center text-xs">
            <div>
              <h4 className="font-bold text-emerald-950">Active Credit Notes Ledger</h4>
              <p className="text-emerald-800 text-[11px]">
                Reduces student invoice balance without mutating historical line items.
              </p>
            </div>
            <Badge variant="emerald" size="sm">
              Total Concessions: -{MoneyUtil.formatMinor(
                creditNotes
                  .filter((c) => c.status === 'approved')
                  .reduce((acc, c) => acc + c.amountMinor, 0),
                'PKR'
              )}
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3 px-4">Credit Note #</th>
                  <th className="py-3 px-4">Invoice Ref</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Reason / Justification</th>
                  <th className="py-3 px-4 text-right">Credit Amount</th>
                  <th className="py-3 px-4">Issued By</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {creditNotes.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No Credit Notes issued yet.
                    </td>
                  </tr>
                ) : (
                  creditNotes.map((cn) => (
                    <tr key={cn.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{cn.creditNoteNumber}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{cn.invoiceNumber}</td>
                      <td className="py-3 px-4 capitalize font-semibold text-slate-700">
                        {cn.category.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{cn.reason}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                        -{MoneyUtil.formatMinor(cn.amountMinor, cn.currency)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{cn.createdByName}</td>
                      <td className="py-3 px-4 text-slate-500 font-mono">
                        {new Date(cn.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant={cn.status === 'approved' ? 'emerald' : cn.status === 'void' ? 'rose' : 'slate'} size="sm">
                          {cn.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {cn.status === 'approved' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleVoidCreditNote(cn.id)}
                            className="text-[10px] text-rose-700 hover:bg-rose-50"
                          >
                            Void
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Debit Notes View */}
      {subTab === 'debit_notes' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-indigo-50/30 flex justify-between items-center text-xs">
            <div>
              <h4 className="font-bold text-indigo-950">Active Debit Notes Ledger</h4>
              <p className="text-indigo-800 text-[11px]">
                Levies supplemental charges, lab breakage, or course additions onto existing invoice balances.
              </p>
            </div>
            <Badge variant="indigo" size="sm">
              Total Surcharges: +{MoneyUtil.formatMinor(
                debitNotes
                  .filter((d) => d.status === 'approved')
                  .reduce((acc, d) => acc + d.amountMinor, 0),
                'PKR'
              )}
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3 px-4">Debit Note #</th>
                  <th className="py-3 px-4">Invoice Ref</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Reason / Description</th>
                  <th className="py-3 px-4 text-right">Debit Amount</th>
                  <th className="py-3 px-4">Issued By</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {debitNotes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No Debit Notes issued yet.
                    </td>
                  </tr>
                ) : (
                  debitNotes.map((dn) => (
                    <tr key={dn.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{dn.debitNoteNumber}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{dn.invoiceNumber}</td>
                      <td className="py-3 px-4 capitalize font-semibold text-slate-700">
                        {dn.category.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{dn.reason}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-indigo-700">
                        +{MoneyUtil.formatMinor(dn.amountMinor, dn.currency)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{dn.createdByName}</td>
                      <td className="py-3 px-4 text-slate-500 font-mono">
                        {new Date(dn.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant={dn.status === 'approved' ? 'indigo' : 'slate'} size="sm">
                          {dn.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Late Fines View */}
      {subTab === 'late_fines' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-rose-50/30 flex justify-between items-center text-xs">
            <div>
              <h4 className="font-bold text-rose-950">Late Fines & Penalties Ledger</h4>
              <p className="text-rose-800 text-[11px]">
                Statutory late payment penalties assessed on invoices past the grace period.
              </p>
            </div>
            <Badge variant="rose" size="sm">
              Total Fines Applied: +{MoneyUtil.formatMinor(
                fines.filter((f) => f.status === 'applied').reduce((acc, f) => acc + f.amountMinor, 0),
                'PKR'
              )}
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3 px-4">Invoice Ref</th>
                  <th className="py-3 px-4">Calculation Type</th>
                  <th className="py-3 px-4 text-center">Days Overdue</th>
                  <th className="py-3 px-4 text-right">Fine Amount</th>
                  <th className="py-3 px-4">Applied Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Waiver Justification</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fines.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No late fines recorded.
                    </td>
                  </tr>
                ) : (
                  fines.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{f.invoiceNumber}</td>
                      <td className="py-3 px-4 capitalize text-slate-700">{f.calculationType.replace('_', ' ')}</td>
                      <td className="py-3 px-4 text-center font-mono text-slate-800 font-semibold">{f.daysOverdue} d</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-700">
                        +{MoneyUtil.formatMinor(f.amountMinor, f.currency)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono">{new Date(f.appliedAt).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant={f.status === 'applied' ? 'rose' : 'emerald'} size="sm">
                          {f.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{f.waiverReason || '—'}</td>
                      <td className="py-3 px-4 text-center">
                        {f.status === 'applied' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleWaiveFine(f.id)}
                            className="text-[10px] text-emerald-700 hover:bg-emerald-50"
                          >
                            Waive Fine
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bad Debt Write-Offs View */}
      {subTab === 'write_offs' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-purple-50/30 flex justify-between items-center text-xs">
            <div>
              <h4 className="font-bold text-purple-950">Bad Debt Write-Off Register</h4>
              <p className="text-purple-800 text-[11px]">
                Board-authorized cancellations of uncollectible balances for withdrawn or hardship cases.
              </p>
            </div>
            <Badge variant="purple" size="sm">
              Total Approved Write-Off: -{MoneyUtil.formatMinor(
                writeOffs
                  .filter((w) => w.status === 'approved')
                  .reduce((acc, w) => acc + w.amountMinor, 0),
                'PKR'
              )}
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <tr>
                  <th className="py-3 px-4">Write-Off #</th>
                  <th className="py-3 px-4">Invoice Ref</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Reason / Board Resolution</th>
                  <th className="py-3 px-4 text-right">Amount Written Off</th>
                  <th className="py-3 px-4">Requested By</th>
                  <th className="py-3 px-4">Approved By</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {writeOffs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No write-offs on record.
                    </td>
                  </tr>
                ) : (
                  writeOffs.map((wo) => (
                    <tr key={wo.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{wo.writeOffNumber}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{wo.invoiceNumber}</td>
                      <td className="py-3 px-4 capitalize font-semibold text-slate-700">
                        {wo.category.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{wo.reason}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-purple-700">
                        -{MoneyUtil.formatMinor(wo.amountMinor, wo.currency)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{wo.requestedByName}</td>
                      <td className="py-3 px-4 text-slate-600 font-medium">{wo.approvedByName || 'Pending'}</td>
                      <td className="py-3 px-4 text-center">
                        <Badge
                          variant={
                            wo.status === 'approved'
                              ? 'purple'
                              : wo.status === 'rejected'
                              ? 'rose'
                              : 'amber'
                          }
                          size="sm"
                        >
                          {wo.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {wo.status === 'pending_approval' && (
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleApproveWriteOff(wo.id)}
                              className="text-[10px] text-emerald-700 hover:bg-emerald-50"
                            >
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRejectWriteOff(wo.id)}
                              className="text-[10px] text-rose-700 hover:bg-rose-50"
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

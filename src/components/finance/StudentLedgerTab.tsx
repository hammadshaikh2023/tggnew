/**
 * The Great Garden School OS - Unified Student & Family Financial Ledger
 * Phase 12C - Chronological audit trail & running receivable balance
 */

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Printer,
  User,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  Calendar,
  CheckCircle2,
  Sparkles,
  Building,
} from 'lucide-react';
import { LedgerEntry, Invoice, Payment } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { invoiceService } from '../../services/finance/invoiceService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface StudentLedgerTabProps {
  session: UserSession | null;
}

export const StudentLedgerTab: React.FC<StudentLedgerTabProps> = ({ session }) => {
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);

  useEffect(() => {
    const arSummaries = invoiceService.getStudentArSummaries();
    setStudents(arSummaries);
    if (arSummaries.length > 0) {
      setSelectedStudentId(arSummaries[0].studentId);
    }
  }, []);

  useEffect(() => {
    if (selectedStudentId) {
      const ledger = paymentService.getStudentLedger(selectedStudentId);
      setLedgerEntries(ledger);
    }
  }, [selectedStudentId]);

  const selectedStudent = students.find((s) => s.studentId === selectedStudentId);

  const totalDebitsMinor = ledgerEntries.reduce((sum, e) => sum + e.debitMinor, 0);
  const totalCreditsMinor = ledgerEntries.reduce((sum, e) => sum + e.creditMinor, 0);
  const finalBalanceMinor = ledgerEntries.length > 0 ? ledgerEntries[ledgerEntries.length - 1].runningBalanceMinor : 0;

  const handlePrintStatement = () => {
    window.print();
  };

  const getEntryBadge = (type: LedgerEntry['type']) => {
    switch (type) {
      case 'invoice':
        return <Badge variant="slate" size="sm">Invoice</Badge>;
      case 'payment':
        return <Badge variant="emerald" size="sm">Payment</Badge>;
      case 'refund':
        return <Badge variant="indigo" size="sm">Refund Payout</Badge>;
      case 'reversal':
        return <Badge variant="rose" size="sm">Reversal</Badge>;
      case 'credit_note':
        return <Badge variant="teal" size="sm">Credit Note</Badge>;
      case 'debit_note':
        return <Badge variant="amber" size="sm">Debit Note</Badge>;
      default:
        return <Badge variant="slate" size="sm">{type}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Student Selector Bar - Hidden in Print */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-700 uppercase">Student Account:</label>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="p-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-800 min-w-[280px]"
          >
            {students.map((s) => (
              <option key={s.studentId} value={s.studentId}>
                {s.studentName} ({s.admissionNumber}) — {s.className}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrintStatement}
            className="text-xs gap-1.5 text-slate-700"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Official Statement</span>
          </Button>
        </div>
      </div>

      {/* Account Overview Cards */}
      {selectedStudent && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 print:grid-cols-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs print:shadow-none">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Invoiced (Debits)</span>
            <div className="text-xl font-bold font-mono text-slate-900 mt-1">
              {MoneyUtil.format(totalDebitsMinor, 'PKR')}
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs print:shadow-none">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Received (Credits)</span>
            <div className="text-xl font-bold font-mono text-emerald-600 mt-1">
              {MoneyUtil.format(totalCreditsMinor, 'PKR')}
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs print:shadow-none">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Net Outstanding Balance</span>
            <div className={`text-xl font-bold font-mono mt-1 ${finalBalanceMinor > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
              {MoneyUtil.format(finalBalanceMinor, 'PKR')}
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs print:shadow-none">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Unapplied Advance Credit</span>
            <div className="text-xl font-bold font-mono text-teal-600 mt-1">
              {MoneyUtil.format(
                paymentService
                  .getPaymentsForStudent(selectedStudent.studentId)
                  .reduce((sum, p) => sum + p.unappliedAmountMinor, 0),
                'PKR'
              )}
            </div>
          </div>
        </div>
      )}

      {/* Statement Sheet / Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden print:border-none print:shadow-none">
        {/* Printable Institution Header */}
        <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-black text-xs">
                TG
              </div>
              <h3 className="font-black text-slate-900 tracking-tight text-base">
                The Great Garden School OS — Student Financial Statement
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Plot 12, Sector F-8/2, Garden Avenue | NTN: NTN-8819204-7
            </p>
          </div>

          {selectedStudent && (
            <div className="text-left sm:text-right text-xs">
              <div className="font-bold text-slate-900 text-sm">{selectedStudent.studentName}</div>
              <div className="font-mono text-slate-600">Admission No: {selectedStudent.admissionNumber}</div>
              <div className="text-slate-500">Class: {selectedStudent.className}</div>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Reference Number</th>
                <th className="py-3 px-4">Transaction Details</th>
                <th className="py-3 px-4 text-right">Debit (₨)</th>
                <th className="py-3 px-4 text-right">Credit (₨)</th>
                <th className="py-3 px-4 text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {ledgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No financial ledger transactions recorded for this student account.
                  </td>
                </tr>
              ) : (
                ledgerEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-800">
                      {new Date(entry.entryDate).toLocaleDateString('en-GB')}
                    </td>
                    <td className="py-3 px-4">{getEntryBadge(entry.type)}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {entry.referenceNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-sm">
                      {entry.description}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                      {entry.debitMinor > 0 ? MoneyUtil.format(entry.debitMinor, 'PKR') : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                      {entry.creditMinor > 0 ? MoneyUtil.format(entry.creditMinor, 'PKR') : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      <span className={entry.runningBalanceMinor > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                        {MoneyUtil.format(entry.runningBalanceMinor, 'PKR')}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold text-xs">
              <tr>
                <td colSpan={4} className="py-3 px-4 text-slate-700 text-right uppercase tracking-wider">
                  Account Statement Totals:
                </td>
                <td className="py-3 px-4 text-right font-mono text-slate-900">
                  {MoneyUtil.format(totalDebitsMinor, 'PKR')}
                </td>
                <td className="py-3 px-4 text-right font-mono text-emerald-700">
                  {MoneyUtil.format(totalCreditsMinor, 'PKR')}
                </td>
                <td className="py-3 px-4 text-right font-mono text-slate-900 text-sm">
                  {MoneyUtil.format(finalBalanceMinor, 'PKR')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

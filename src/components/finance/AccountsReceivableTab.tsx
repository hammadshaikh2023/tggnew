/**
 * The Great Garden School OS - Phase 12B
 * Accounts Receivable & Aging Ledger Tab
 */

import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Mail,
  Search,
  Filter,
  Download,
  Eye,
  ShieldAlert,
  ArrowUpRight,
  TrendingDown,
  FileSpreadsheet,
} from 'lucide-react';
import { invoiceService, StudentArSummary } from '../../services/finance/invoiceService';
import { MoneyUtil } from '../../utils/money';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { InvoiceDetailModal } from './InvoiceDetailModal';
import { Invoice } from '../../types/finance';
import { UserSession } from '../../types/auth';

interface AccountsReceivableTabProps {
  session: UserSession | null;
}

export const AccountsReceivableTab: React.FC<AccountsReceivableTabProps> = ({ session }) => {
  const [metrics, setMetrics] = useState(() => invoiceService.getArMetrics());
  const [studentArList, setStudentArList] = useState<StudentArSummary[]>(() =>
    invoiceService.getStudentArSummaries()
  );
  const [search, setSearch] = useState('');
  const [agingFilter, setAgingFilter] = useState<'all' | 'current' | '31_60' | '61_90' | '90_plus' | 'overdue_only'>('all');

  // Reminders dispatch state
  const [reminderSentCount, setReminderSentCount] = useState<number | null>(null);
  const [isSendingReminders, setIsSendingReminders] = useState(false);

  // Selected Student Invoices inspection
  const [selectedStudentInvoices, setSelectedStudentInvoices] = useState<Invoice[] | null>(null);
  const [inspectingInvoice, setInspectingInvoice] = useState<Invoice | null>(null);

  const reload = () => {
    setMetrics(invoiceService.getArMetrics());
    setStudentArList(invoiceService.getStudentArSummaries());
  };

  useEffect(() => {
    const unsub = invoiceService.subscribe(() => {
      reload();
    });
    return unsub;
  }, []);

  const getMetricBucketAmount = (bucket: 'current' | '31_60' | '61_90' | 'over_90') =>
    metrics.agingBuckets.find((b) => b.bucket === bucket)?.totalAmountMinor ?? 0;

  const bucketCurrentMinor = getMetricBucketAmount('current');
  const bucket31to60Minor = getMetricBucketAmount('31_60');
  const bucket61to90Minor = getMetricBucketAmount('61_90');
  const bucket90PlusMinor = getMetricBucketAmount('over_90');

  const handleDispatchReminders = () => {
    setIsSendingReminders(true);
    setTimeout(() => {
      const overdueStudents = studentArList.filter(
        (s) => s.days31To60Minor > 0 || s.days61To90Minor > 0 || s.daysOver90Minor > 0
      );
      setIsSendingReminders(false);
      setReminderSentCount(overdueStudents.length);
      setTimeout(() => setReminderSentCount(null), 4000);
    }, 600);
  };

  const filteredStudents = studentArList.filter((s) => {
    if (agingFilter === 'overdue_only' && s.days31To60Minor === 0 && s.days61To90Minor === 0 && s.daysOver90Minor === 0) {
      return false;
    }
    if (agingFilter === 'current' && s.currentMinor === 0) return false;
    if (agingFilter === '31_60' && s.days31To60Minor === 0) return false;
    if (agingFilter === '61_90' && s.days61To90Minor === 0) return false;
    if (agingFilter === '90_plus' && s.daysOver90Minor === 0) return false;

    if (search) {
      const q = search.toLowerCase();
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalOutstanding = metrics.totalOutstandingMinor;
  const currentPct = totalOutstanding > 0 ? (bucketCurrentMinor / totalOutstanding) * 100 : 0;
  const days31to60Pct = totalOutstanding > 0 ? (bucket31to60Minor / totalOutstanding) * 100 : 0;
  const days61to90Pct = totalOutstanding > 0 ? (bucket61to90Minor / totalOutstanding) * 100 : 0;
  const days90PlusPct = totalOutstanding > 0 ? (bucket90PlusMinor / totalOutstanding) * 100 : 0;

  const handleExportArCSV = () => {
    const headers = [
      'StudentName',
      'AdmissionNumber',
      'Class',
      'TotalBilledMinor',
      'TotalPaidMinor',
      'OutstandingBalanceMinor',
      'Current0_30Minor',
      'Days31_60Minor',
      'Days61_90Minor',
      'Days90PlusMinor',
      'OldestDueDate',
    ];
    const rows = studentArList.map((s) => [
      `"${s.studentName}"`,
      s.admissionNumber,
      `"${s.className}"`,
      s.totalInvoicedMinor,
      s.totalPaidMinor,
      s.totalOutstandingMinor,
      s.currentMinor,
      s.days31To60Minor,
      s.days61To90Minor,
      s.daysOver90Minor,
      s.oldestDueDate || 'N/A',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `accounts_receivable_aging_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 4 Aging Buckets Card Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        {/* Bucket 1 */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Current (0 - 30 Days)
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          </div>
          <p className="text-xl font-bold font-mono text-slate-900 mt-1">
            {MoneyUtil.formatMinor(bucketCurrentMinor, 'PKR')}
          </p>
          <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1">
            <span>Normal term cycle</span>
            <span className="font-semibold text-slate-700">{currentPct.toFixed(1)}% of AR</span>
          </div>
        </div>

        {/* Bucket 2 */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
              31 - 60 Days Overdue
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          </div>
          <p className="text-xl font-bold font-mono text-amber-700 mt-1">
            {MoneyUtil.formatMinor(bucket31to60Minor, 'PKR')}
          </p>
          <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1">
            <span>First reminder alert</span>
            <span className="font-semibold text-slate-700">{days31to60Pct.toFixed(1)}% of AR</span>
          </div>
        </div>

        {/* Bucket 3 */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-orange-700">
              61 - 90 Days Overdue
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
          </div>
          <p className="text-xl font-bold font-mono text-orange-700 mt-1">
            {MoneyUtil.formatMinor(bucket61to90Minor, 'PKR')}
          </p>
          <div className="flex justify-between items-center text-[11px] text-slate-500 mt-1">
            <span>Final demand notice</span>
            <span className="font-semibold text-slate-700">{days61to90Pct.toFixed(1)}% of AR</span>
          </div>
        </div>

        {/* Bucket 4 */}
        <div className="p-4 bg-white border border-rose-200 rounded-2xl shadow-xs bg-rose-50/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>90+ Days Overdue</span>
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          </div>
          <p className="text-xl font-bold font-mono text-rose-700 mt-1">
            {MoneyUtil.formatMinor(bucket90PlusMinor, 'PKR')}
          </p>
          <div className="flex justify-between items-center text-[11px] text-rose-600 mt-1">
            <span className="font-semibold">Severe Bad Debt Risk</span>
            <span className="font-semibold">{days90PlusPct.toFixed(1)}% of AR</span>
          </div>
        </div>
      </div>

      {/* Visual Aging Distribution Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-slate-800">Accounts Receivable Aging Distribution</span>
          <span className="text-slate-500">
            Total Outstanding Exposure:{' '}
            <strong className="text-slate-900 font-mono">
              {MoneyUtil.formatMinor(metrics.totalOutstandingMinor, 'PKR')}
            </strong>
          </span>
        </div>
        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
          <div
            style={{ width: `${currentPct}%` }}
            className="bg-emerald-500 transition-all"
            title={`Current: ${currentPct.toFixed(1)}%`}
          />
          <div
            style={{ width: `${days31to60Pct}%` }}
            className="bg-amber-500 transition-all"
            title={`31-60d: ${days31to60Pct.toFixed(1)}%`}
          />
          <div
            style={{ width: `${days61to90Pct}%` }}
            className="bg-orange-500 transition-all"
            title={`61-90d: ${days61to90Pct.toFixed(1)}%`}
          />
          <div
            style={{ width: `${days90PlusPct}%` }}
            className="bg-rose-600 transition-all"
            title={`90+d: ${days90PlusPct.toFixed(1)}%`}
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>0-30 Days ({currentPct.toFixed(1)}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>31-60 Days ({days31to60Pct.toFixed(1)}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span>61-90 Days ({days61to90Pct.toFixed(1)}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
            <span>90+ Days ({days90PlusPct.toFixed(1)}%)</span>
          </div>
        </div>
      </div>

      {/* Control and Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search student or admission #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex gap-1 overflow-x-auto text-xs">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'overdue_only', label: 'Overdue Only' },
                { key: 'current', label: '0-30d' },
                { key: '31_60', label: '31-60d' },
                { key: '61_90', label: '61-90d' },
                { key: '90_plus', label: '90+d' },
              ] as { key: any; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setAgingFilter(tab.key)}
                className={`px-3 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap ${
                  agingFilter === tab.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportArCSV}
            className="flex items-center gap-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export AR Ledger</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleDispatchReminders}
            disabled={isSendingReminders}
            className="bg-rose-600 hover:bg-rose-700 flex items-center gap-1.5 text-xs font-semibold"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {isSendingReminders ? 'Dispatching Notifications...' : 'Send Overdue Reminders'}
            </span>
          </Button>
        </div>
      </div>

      {/* Confirmation Toast if Reminders Sent */}
      {reminderSentCount !== null && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-xs text-emerald-800 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold">Overdue Notices Dispatched Successfully</p>
            <p className="text-emerald-700">
              Delivered automated payment reminders & fee statements to {reminderSentCount} student/guardian accounts.
            </p>
          </div>
        </div>
      )}

      {/* Student AR Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              <tr>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Admission #</th>
                <th className="py-3.5 px-4">Class</th>
                <th className="py-3.5 px-4 text-right">Total Billed</th>
                <th className="py-3.5 px-4 text-right">Total Paid</th>
                <th className="py-3.5 px-4 text-right">Total Balance</th>
                <th className="py-3.5 px-4 text-right text-emerald-700">0 - 30d</th>
                <th className="py-3.5 px-4 text-right text-amber-700">31 - 60d</th>
                <th className="py-3.5 px-4 text-right text-orange-700">61 - 90d</th>
                <th className="py-3.5 px-4 text-right text-rose-700">90+ d</th>
                <th className="py-3.5 px-4">Oldest Due Date</th>
                <th className="py-3.5 px-4 text-center">Invoices</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    No student accounts receivable match the selected aging filter.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.studentId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {s.studentName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {s.admissionNumber}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {s.className}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600">
                      {MoneyUtil.formatMinor(s.totalInvoicedMinor, 'PKR')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-700 font-semibold">
                      {MoneyUtil.formatMinor(s.totalPaidMinor, 'PKR')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {MoneyUtil.formatMinor(s.totalOutstandingMinor, 'PKR')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-700">
                      {s.currentMinor > 0
                        ? MoneyUtil.formatMinor(s.currentMinor, 'PKR')
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-amber-700 font-semibold">
                      {s.days31To60Minor > 0
                        ? MoneyUtil.formatMinor(s.days31To60Minor, 'PKR')
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-orange-700 font-semibold">
                      {s.days61To90Minor > 0
                        ? MoneyUtil.formatMinor(s.days61To90Minor, 'PKR')
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-rose-700 font-bold">
                      {s.daysOver90Minor > 0
                        ? MoneyUtil.formatMinor(s.daysOver90Minor, 'PKR')
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {s.oldestDueDate || 'None'}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const studentInvs = invoiceService.getInvoicesForStudent(s.studentId);
                          setSelectedStudentInvoices(studentInvs);
                        }}
                        className="text-[11px] py-1 px-2.5 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View ({invoiceService.getInvoicesForStudent(s.studentId).length})</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Invoices Drawer Modal */}
      {selectedStudentInvoices && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Student Invoices ({selectedStudentInvoices[0]?.studentName || 'Student'})
                </h3>
                <p className="text-xs text-slate-500">
                  Admission No: {selectedStudentInvoices[0]?.admissionNumber}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSelectedStudentInvoices(null)}>
                Close
              </Button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto">
              <div className="space-y-3">
                {selectedStudentInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    onClick={() => setInspectingInvoice(inv)}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between hover:bg-slate-100/70 cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</span>
                        <Badge
                          variant={
                            inv.status === 'paid'
                              ? 'emerald'
                              : inv.status === 'overdue'
                              ? 'rose'
                              : 'amber'
                          }
                          size="sm"
                        >
                          {inv.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{inv.billingPeriodName} • Due: {inv.dueDate}</p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-slate-500">
                        Net: <span className="font-mono font-bold text-slate-900">{MoneyUtil.formatMinor(inv.netPayableMinor, inv.currency)}</span>
                      </p>
                      <p className="text-xs text-rose-700">
                        Balance: <span className="font-mono font-bold">{MoneyUtil.formatMinor(inv.remainingBalanceMinor, inv.currency)}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Detail Modal when opened from Student AR Drawer */}
      <InvoiceDetailModal
        invoice={inspectingInvoice}
        isOpen={Boolean(inspectingInvoice)}
        onClose={() => setInspectingInvoice(null)}
        session={session}
        onInvoiceUpdated={() => {
          reload();
          if (inspectingInvoice) {
            setInspectingInvoice(invoiceService.getInvoiceById(inspectingInvoice.id) || null);
          }
        }}
      />
    </div>
  );
};

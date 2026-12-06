/**
 * The Great Garden School OS - Phase 12B
 * Invoices & Canonical Financial Ledger Tab
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Filter,
  Download,
  Receipt,
  FileSpreadsheet,
  AlertCircle,
  Clock,
  CheckCircle2,
  DollarSign,
  Printer,
  ChevronRight,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import { Invoice, InvoiceStatus } from '../../types/finance';
import { invoiceService } from '../../services/finance/invoiceService';
import { billingPeriodService } from '../../services/finance/billingPeriodService';
import { classSectionService } from '../../services/academic/classSectionService';
import { MoneyUtil } from '../../utils/money';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { InvoiceDetailModal } from './InvoiceDetailModal';
import { CreateAdHocInvoiceModal } from './CreateAdHocInvoiceModal';
import { NewBillingRunWizardModal } from './NewBillingRunWizardModal';
import { UserSession } from '../../types/auth';

interface InvoicesTabProps {
  session: UserSession | null;
}

export const InvoicesTab: React.FC<InvoicesTabProps> = ({ session }) => {
  const [invoices, setInvoices] = useState<Invoice[]>(() => invoiceService.getInvoices());
  const [arMetrics, setArMetrics] = useState(() => invoiceService.getArMetrics());

  // Filter state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [periodFilter, setPeriodFilter] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Modals
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isAdHocOpen, setIsAdHocOpen] = useState(false);
  const [isBillingRunOpen, setIsBillingRunOpen] = useState(false);

  const periods = billingPeriodService.getAll();
  const classes = classSectionService.getAllClasses();

  const reload = () => {
    const data = invoiceService.getInvoices({
      search: search || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      classId: classFilter !== 'all' ? classFilter : undefined,
      billingPeriodId: periodFilter !== 'all' ? periodFilter : undefined,
      overdueOnly: overdueOnly || undefined,
    });
    setInvoices(data);
    setArMetrics(invoiceService.getArMetrics());
  };

  useEffect(() => {
    reload();
  }, [search, statusFilter, classFilter, periodFilter, overdueOnly]);

  useEffect(() => {
    const unsub = invoiceService.subscribe(() => {
      reload();
    });
    return unsub;
  }, []);

  const handleOpenInvoice = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setIsDetailOpen(true);
  };

  const getStatusBadge = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return <Badge variant="emerald" size="sm">Paid</Badge>;
      case 'partially_paid':
        return <Badge variant="sky" size="sm">Partial</Badge>;
      case 'overdue':
        return <Badge variant="rose" size="sm">Overdue</Badge>;
      case 'issued':
        return <Badge variant="amber" size="sm">Issued</Badge>;
      case 'draft':
        return <Badge variant="slate" size="sm">Draft</Badge>;
      case 'written_off':
        return <Badge variant="purple" size="sm">Written Off</Badge>;
      case 'cancelled':
        return <Badge variant="rose" size="sm">Cancelled</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'InvoiceNumber',
      'StudentName',
      'AdmissionNumber',
      'Class',
      'BillingPeriod',
      'IssueDate',
      'DueDate',
      'Status',
      'GrossMinor',
      'DiscountsMinor',
      'NetPayableMinor',
      'PaidMinor',
      'BalanceMinor',
    ];
    const rows = invoices.map((i) => [
      i.invoiceNumber,
      `"${i.studentName}"`,
      i.admissionNumber,
      `"${i.className}"`,
      `"${i.billingPeriodName}"`,
      i.issueDate,
      i.dueDate,
      i.status,
      i.grossSubtotalMinor,
      i.totalDiscountsMinor,
      i.netPayableMinor,
      i.amountPaidMinor,
      i.remainingBalanceMinor,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `institutional_invoices_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* AR Metrics Overview Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400">Total Billed</span>
          <p className="text-lg sm:text-xl font-bold font-mono text-slate-900 mt-0.5">
            {MoneyUtil.formatMinor(arMetrics.totalBilledMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-slate-500">{arMetrics.activeInvoicesCount} Active Invoices</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] uppercase font-bold text-emerald-600">Total Collected</span>
          <p className="text-lg sm:text-xl font-bold font-mono text-emerald-700 mt-0.5">
            {MoneyUtil.formatMinor(arMetrics.totalCollectedMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-emerald-600 font-semibold">{arMetrics.collectionRatePercentage}% Realized</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] uppercase font-bold text-amber-600">Total Outstanding</span>
          <p className="text-lg sm:text-xl font-bold font-mono text-amber-700 mt-0.5">
            {MoneyUtil.formatMinor(arMetrics.totalOutstandingMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-slate-500">Gross AR Balance</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] uppercase font-bold text-rose-600">Overdue Portfolio</span>
          <p className="text-lg sm:text-xl font-bold font-mono text-rose-700 mt-0.5">
            {MoneyUtil.formatMinor(arMetrics.totalOverdueMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-rose-600 font-semibold">Action Required</span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[10px] uppercase font-bold text-purple-600">Bad Debt Written-Off</span>
          <p className="text-lg sm:text-xl font-bold font-mono text-purple-700 mt-0.5">
            {MoneyUtil.formatMinor(arMetrics.totalWrittenOffMinor, 'PKR')}
          </p>
          <span className="text-[11px] text-slate-500">Board Approved</span>
        </div>
      </div>

      {/* Control Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search invoice, student, admission #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white transition-all"
            />
          </div>

          {/* Class Filter */}
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="p-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
          >
            <option value="all">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Billing Period */}
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="p-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
          >
            <option value="all">All Periods</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Overdue checkbox */}
          <label className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 cursor-pointer pl-1">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <span>Overdue Only</span>
          </label>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsBillingRunOpen(true)}
            className="flex items-center gap-1.5 text-xs border-emerald-600 text-emerald-700 hover:bg-emerald-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Launch Billing Run</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAdHocOpen(true)}
            className="flex items-center gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Ad-Hoc Invoice</span>
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {(
          [
            { key: 'all', label: 'All Invoices' },
            { key: 'issued', label: 'Issued' },
            { key: 'partially_paid', label: 'Partially Paid' },
            { key: 'overdue', label: 'Overdue' },
            { key: 'paid', label: 'Paid in Full' },
            { key: 'draft', label: 'Drafts' },
            { key: 'written_off', label: 'Written Off' },
            { key: 'cancelled', label: 'Cancelled' },
          ] as { key: InvoiceStatus | 'all'; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap ${
              statusFilter === tab.key
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              <tr>
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Student & Guardian</th>
                <th className="py-3.5 px-4">Class & Section</th>
                <th className="py-3.5 px-4">Billing Period</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4 text-right">Gross Subtotal</th>
                <th className="py-3.5 px-4 text-right">Net Payable</th>
                <th className="py-3.5 px-4 text-right">Paid</th>
                <th className="py-3.5 px-4 text-right">Remaining Balance</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No invoices matching the specified filter criteria.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => handleOpenInvoice(inv)}
                    className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {inv.invoiceNumber}
                      {inv.isAdHoc && (
                        <span className="block text-[10px] text-indigo-600 font-sans font-semibold">
                          Ad-Hoc
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{inv.studentName}</p>
                      <p className="text-[11px] font-mono text-slate-500">{inv.admissionNumber}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {inv.className}
                      <span className="block text-[11px] text-slate-500">{inv.sectionName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {inv.billingPeriodName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {inv.dueDate}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600">
                      {MoneyUtil.formatMinor(inv.grossSubtotalMinor, inv.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {MoneyUtil.formatMinor(inv.netPayableMinor, inv.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-emerald-700">
                      {inv.amountPaidMinor > 0 ? MoneyUtil.formatMinor(inv.amountPaidMinor, inv.currency) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-700">
                      {MoneyUtil.formatMinor(inv.remainingBalanceMinor, inv.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {getStatusBadge(inv.status)}
                    </td>
                    <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenInvoice(inv)}
                        className="text-[11px] py-1 px-2.5 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Detail & Printable Document Modal */}
      <InvoiceDetailModal
        invoice={selectedInvoice}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedInvoice(null);
        }}
        session={session}
        onInvoiceUpdated={() => {
          reload();
          if (selectedInvoice) {
            setSelectedInvoice(invoiceService.getInvoiceById(selectedInvoice.id) || null);
          }
        }}
      />

      {/* Create Ad-Hoc Invoice Modal */}
      <CreateAdHocInvoiceModal
        isOpen={isAdHocOpen}
        onClose={() => setIsAdHocOpen(false)}
        session={session}
        onSuccess={() => reload()}
      />

      {/* Bulk Billing Run Wizard Modal */}
      <NewBillingRunWizardModal
        isOpen={isBillingRunOpen}
        onClose={() => setIsBillingRunOpen(false)}
        session={session}
        onRunCompleted={() => reload()}
      />
    </div>
  );
};

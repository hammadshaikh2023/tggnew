/**
 * The Great Garden School OS - Phase 12D
 * Finance Reporting Center, Export Engine & Scheduled Dispatches
 */

import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Filter,
  Layers,
  Sparkles,
  Clock,
  Send,
  CheckCircle2,
  Users,
  Eye,
  Building,
  DollarSign,
  ChevronRight,
  Receipt,
  FileText,
} from 'lucide-react';
import { paymentProviderService } from '../../services/finance/paymentProviderService';
import { invoiceService } from '../../services/finance/invoiceService';
import { paymentService } from '../../services/finance/paymentService';
import { ScheduledReport } from '../../types/finance';
import { UserSession } from '../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { MoneyUtil } from '../../utils/money';

interface FinanceReportsTabProps {
  session: UserSession | null;
}

type ReportCategory =
  | 'collections'
  | 'receivables'
  | 'gateway_settlement'
  | 'discounts'
  | 'family_statements'
  | 'refunds_audit';

export const FinanceReportsTab: React.FC<FinanceReportsTabProps> = ({ session }) => {
  const [selectedCategory, setSelectedCategory] = useState<ReportCategory>('collections');
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'term' | 'year'>('month');
  const [campusFilter, setCampusFilter] = useState<'all' | 'campus_main' | 'campus_junior'>('all');
  const [scheduledReports, setScheduledReports] = useState<ScheduledReport[]>(() =>
    paymentProviderService.getScheduledReports()
  );

  const [isFamilyModalOpen, setIsFamilyModalOpen] = useState(false);
  const [selectedFamilyParent, setSelectedFamilyParent] = useState<string>('par_001');
  const [isExportNoticeOpen, setIsExportNoticeOpen] = useState(false);
  const [exportNoticeText, setExportNoticeText] = useState('');

  const reload = () => {
    setScheduledReports(paymentProviderService.getScheduledReports());
  };

  const handleToggleSchedule = (reportId: string, enabled: boolean) => {
    paymentProviderService.toggleScheduledReport(reportId, enabled);
    reload();
  };

  const handleTriggerRun = (reportId: string) => {
    const res = paymentProviderService.triggerReportRun(reportId);
    setExportNoticeText(`Report successfully generated: ${res.filename}. Sent to configured recipients.`);
    setIsExportNoticeOpen(true);
    reload();
  };

  const handleExportCsv = (title: string) => {
    const filename = `${title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    setExportNoticeText(`Report successfully exported as ${filename}. Download started.`);
    setIsExportNoticeOpen(true);
  };

  const handlePrintReport = () => {
    window.print();
  };

  // Sample Report Preview Data
  const invoices = invoiceService.getInvoices();
  const payments = paymentService.getPayments();
  const refunds = paymentService.getRefunds();

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Institutional Financial Reporting & Statements Center</h3>
            <Badge variant="emerald" size="sm">Audit Ready</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Export compliant collections summaries, aged accounts receivable, payment gateway settlements, family statements, and manage automated email schedules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFamilyModalOpen(true)}
            className="text-xs"
          >
            <Users className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            <span>Family Statement Generator</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrintReport}
            className="text-xs"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5 text-slate-600" />
            <span>Print Current Report</span>
          </Button>
        </div>
      </div>

      {/* Category Tabs & Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setSelectedCategory('collections')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === 'collections'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Collections & Cashier
          </button>
          <button
            onClick={() => setSelectedCategory('receivables')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === 'receivables'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Receivables & Aging
          </button>
          <button
            onClick={() => setSelectedCategory('gateway_settlement')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === 'gateway_settlement'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Gateway Settlement
          </button>
          <button
            onClick={() => setSelectedCategory('discounts')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === 'discounts'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Scholarships & Discounts
          </button>
          <button
            onClick={() => setSelectedCategory('refunds_audit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === 'refunds_audit'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Refunds & Reversals
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e: any) => setDateRange(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="term">Current Term</option>
            <option value="year">Fiscal Year</option>
          </select>

          <select
            value={campusFilter}
            onChange={(e: any) => setCampusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Campuses</option>
            <option value="campus_main">Main Campus</option>
            <option value="campus_junior">Junior Campus</option>
          </select>
        </div>
      </div>

      {/* Main Report Preview Table */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900 capitalize">
              {selectedCategory.replace('_', ' ')} Report
            </CardTitle>
            <CardDescription className="text-xs">
              Preview of records matching selected period ({dateRange}) and campus filters.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportCsv(selectedCategory)}
              className="text-xs"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              <span>Export CSV</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportCsv(`${selectedCategory}_excel`)}
              className="text-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-emerald-600" />
              <span>Export Excel</span>
            </Button>
          </div>
        </div>

        {/* Dynamic Table Content based on Category */}
        <div className="overflow-x-auto">
          {selectedCategory === 'collections' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-400 uppercase font-bold">
                  <th className="pb-2">Payment #</th>
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Student</th>
                  <th className="pb-2">Channel / Method</th>
                  <th className="pb-2">Provider</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 font-mono font-bold text-slate-900">{p.paymentNumber}</td>
                    <td className="py-2.5 text-slate-500">{p.paymentDate.split('T')[0]}</td>
                    <td className="py-2.5 font-semibold text-slate-800">{p.studentName || p.studentId}</td>
                    <td className="py-2.5 capitalize text-slate-600">{p.method}</td>
                    <td className="py-2.5 capitalize text-slate-600 font-mono text-[11px]">{p.provider || 'counter'}</td>
                    <td className="py-2.5 font-mono font-bold text-emerald-700">
                      {MoneyUtil.format(p.amountMinor, p.currency)}
                    </td>
                    <td className="py-2.5 text-right font-mono text-[11px] text-slate-500">
                      {p.receiptNumber || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedCategory === 'receivables' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-400 uppercase font-bold">
                  <th className="pb-2">Invoice #</th>
                  <th className="pb-2">Due Date</th>
                  <th className="pb-2">Student</th>
                  <th className="pb-2">Net Payable</th>
                  <th className="pb-2">Paid</th>
                  <th className="pb-2">Remaining Due</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((i) => (
                  <tr key={i.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 font-mono font-bold text-slate-900">{i.invoiceNumber}</td>
                    <td className="py-2.5 text-slate-500">{i.dueDate}</td>
                    <td className="py-2.5 font-semibold text-slate-800">{i.studentName}</td>
                    <td className="py-2.5 font-mono text-slate-700">
                      {MoneyUtil.format(i.netPayableMinor, i.currency)}
                    </td>
                    <td className="py-2.5 font-mono text-emerald-700">
                      {MoneyUtil.format(i.amountPaidMinor, i.currency)}
                    </td>
                    <td className="py-2.5 font-mono font-bold text-amber-700">
                      {MoneyUtil.format(i.remainingBalanceMinor, i.currency)}
                    </td>
                    <td className="py-2.5 text-right">
                      <Badge
                        variant={
                          i.status === 'paid'
                            ? 'emerald'
                            : i.status === 'overdue'
                            ? 'rose'
                            : 'amber'
                        }
                        size="sm"
                      >
                        {i.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedCategory === 'gateway_settlement' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-400 uppercase font-bold">
                  <th className="pb-2">Gateway Provider</th>
                  <th className="pb-2">Environment</th>
                  <th className="pb-2">Gross Collections</th>
                  <th className="pb-2">Gateway Surcharge</th>
                  <th className="pb-2">Net Settled to Bank</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 font-bold text-slate-900">1Bill (1Link Pakistan)</td>
                  <td className="py-3 font-mono text-[11px]">Production</td>
                  <td className="py-3 font-mono font-semibold text-slate-800">₨ 8,450,000</td>
                  <td className="py-3 font-mono text-rose-600">₨ 12,500</td>
                  <td className="py-3 font-mono font-bold text-emerald-700">₨ 8,437,500</td>
                  <td className="py-3 text-right">
                    <Badge variant="emerald" size="sm">Settled</Badge>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 font-bold text-slate-900">Development Simulator Gateway</td>
                  <td className="py-3 font-mono text-[11px]">Sandbox</td>
                  <td className="py-3 font-mono font-semibold text-slate-800">₨ 3,200,000</td>
                  <td className="py-3 font-mono text-rose-600">₨ 0</td>
                  <td className="py-3 font-mono font-bold text-emerald-700">₨ 3,200,000</td>
                  <td className="py-3 text-right">
                    <Badge variant="blue" size="sm">Test Verified</Badge>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 font-bold text-slate-900">Direct Institutional Bank Wire</td>
                  <td className="py-3 font-mono text-[11px]">Production</td>
                  <td className="py-3 font-mono font-semibold text-slate-800">₨ 14,800,000</td>
                  <td className="py-3 font-mono text-slate-400">₨ 0</td>
                  <td className="py-3 font-mono font-bold text-emerald-700">₨ 14,800,000</td>
                  <td className="py-3 text-right">
                    <Badge variant="emerald" size="sm">Bank Verified</Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {selectedCategory === 'discounts' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-400 uppercase font-bold">
                  <th className="pb-2">Scholarship / Waiver Category</th>
                  <th className="pb-2">Eligible Students</th>
                  <th className="pb-2">Gross Tuition Equivalent</th>
                  <th className="pb-2">Discount Deduction</th>
                  <th className="pb-2 text-right">Approval Policy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 font-bold text-slate-900">Merit Academic Excellence (Top 5%)</td>
                  <td className="py-3 text-slate-700">18 students</td>
                  <td className="py-3 font-mono text-slate-700">₨ 1,800,000</td>
                  <td className="py-3 font-mono font-bold text-emerald-700">₨ 450,000 (25%)</td>
                  <td className="py-3 text-right">
                    <Badge variant="emerald" size="sm">Board Approved</Badge>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 font-bold text-slate-900">Sibling Concession (2nd & 3rd Child)</td>
                  <td className="py-3 text-slate-700">42 students</td>
                  <td className="py-3 font-mono text-slate-700">₨ 3,780,000</td>
                  <td className="py-3 font-mono font-bold text-emerald-700">₨ 567,000 (15%)</td>
                  <td className="py-3 text-right">
                    <Badge variant="emerald" size="sm">Automatic Rule</Badge>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 font-bold text-slate-900">Teaching Faculty Children Waiver</td>
                  <td className="py-3 text-slate-700">14 students</td>
                  <td className="py-3 font-mono text-slate-700">₨ 1,400,000</td>
                  <td className="py-3 font-mono font-bold text-emerald-700">₨ 700,000 (50%)</td>
                  <td className="py-3 text-right">
                    <Badge variant="emerald" size="sm">HR Verified</Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {selectedCategory === 'refunds_audit' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-400 uppercase font-bold">
                  <th className="pb-2">Refund #</th>
                  <th className="pb-2">Original Payment</th>
                  <th className="pb-2">Student</th>
                  <th className="pb-2">Reason</th>
                  <th className="pb-2">Amount Refunded</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {refunds.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 font-mono font-bold text-slate-900">{r.refundNumber}</td>
                    <td className="py-2.5 font-mono text-slate-500">{r.paymentNumber}</td>
                    <td className="py-2.5 font-semibold text-slate-800">{r.studentName}</td>
                    <td className="py-2.5 text-slate-600 truncate max-w-xs">{r.reason}</td>
                    <td className="py-2.5 font-mono font-bold text-rose-700">
                      {MoneyUtil.format(r.amountMinor, r.currency)}
                    </td>
                    <td className="py-2.5 text-right">
                      <Badge variant={r.status === 'completed' ? 'emerald' : 'amber'} size="sm">
                        {r.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {/* Row: Automated Scheduled Reports Manager */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">
              Automated Scheduled Financial Dispatches
            </CardTitle>
            <CardDescription className="text-xs">
              Cron-based background reporting schedules for executive and accounting stakeholders.
            </CardDescription>
          </div>
          <Badge variant="neutral" size="sm">{scheduledReports.length} Configured</Badge>
        </div>

        <div className="divide-y divide-slate-100">
          {scheduledReports.map((sch) => (
            <div key={sch.id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-xs">{sch.title}</span>
                  <Badge variant={sch.enabled ? 'emerald' : 'neutral'} size="sm">
                    {sch.enabled ? 'Active' : 'Paused'}
                  </Badge>
                  <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-mono uppercase">
                    {sch.frequency} ({sch.format.toUpperCase()})
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Recipients: {sch.recipients.join(', ')}
                </p>
                {sch.lastRunAt && (
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Last sent on: {new Date(sch.lastRunAt).toLocaleString()}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleTriggerRun(sch.id)}
                  className="text-xs"
                >
                  <Send className="w-3 h-3 mr-1" />
                  <span>Send Now</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleToggleSchedule(sch.id, !sch.enabled)}
                  className="text-xs"
                >
                  {sch.enabled ? 'Pause' : 'Resume'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Family Statement Modal */}
      <Modal
        isOpen={isFamilyModalOpen}
        onClose={() => setIsFamilyModalOpen(false)}
        title="Consolidated Family Financial Statement"
        description="Unified fee ledger across all siblings enrolled in The Great Garden School."
        size="lg"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div>
              <span className="font-bold text-slate-900 text-sm">Tariq Ahmed (Family ID: FAM-4091)</span>
              <p className="text-slate-500 text-[11px]">Registered Guardian for Zainab Ahmed & Hamza Ahmed</p>
            </div>
            <Badge variant="emerald" size="sm">Active Account</Badge>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] text-slate-400 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Child Name</th>
                  <th className="p-3">Grade</th>
                  <th className="p-3">Tuition Billed</th>
                  <th className="p-3">Payments Settled</th>
                  <th className="p-3 text-right">Balance Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-3 font-semibold text-slate-800">Zainab Ahmed (GRG-2024-0012)</td>
                  <td className="p-3 text-slate-600">Grade 10-A</td>
                  <td className="p-3 font-mono text-slate-700">₨ 42,000</td>
                  <td className="p-3 font-mono text-emerald-700">₨ 42,000</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-700">₨ 0</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-800">Hamza Ahmed (GRG-2024-0034)</td>
                  <td className="p-3 text-slate-600">Grade 7-B</td>
                  <td className="p-3 font-mono text-slate-700">₨ 36,000</td>
                  <td className="p-3 font-mono text-emerald-700">₨ 36,000</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-700">₨ 0</td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                <tr>
                  <td colSpan={2} className="p-3">Total Consolidated Family Tuition</td>
                  <td className="p-3 font-mono">₨ 78,000</td>
                  <td className="p-3 font-mono text-emerald-700">₨ 78,000</td>
                  <td className="p-3 text-right font-mono text-emerald-700">₨ 0 (Cleared)</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportCsv('Family_Financial_Statement_TariqAhmed')}
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              Download Statement CSV
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                window.print();
              }}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <Printer className="w-3.5 h-3.5 mr-1" />
              Print Official Family Statement
            </Button>
          </div>
        </div>
      </Modal>

      {/* Export Notification Modal */}
      {isExportNoticeOpen && (
        <Modal
          isOpen={isExportNoticeOpen}
          onClose={() => setIsExportNoticeOpen(false)}
          title="Report Export Dispatch"
          description="Status of your requested export file."
          size="sm"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <p className="text-emerald-900 leading-relaxed font-medium">
                {exportNoticeText}
              </p>
            </div>
            <div className="flex justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsExportNoticeOpen(false)}
              >
                Done
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

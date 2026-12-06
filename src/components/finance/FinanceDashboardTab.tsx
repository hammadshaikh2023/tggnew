/**
 * The Great Garden School OS - Phase 12D
 * Finance Executive Dashboard, Intelligence & Advanced Financial Analytics
 */

import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CreditCard,
  Building,
  RotateCcw,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowUpRight,
  TrendingDown,
  ShieldAlert,
  Bell,
  Download,
  Users,
  PieChart,
  BarChart3,
  Sparkles,
  ChevronRight,
  Receipt,
  Clock,
} from 'lucide-react';
import { paymentProviderService } from '../../services/finance/paymentProviderService';
import { invoiceService } from '../../services/finance/invoiceService';
import { paymentService } from '../../services/finance/paymentService';
import { UserSession } from '../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { MoneyUtil } from '../../utils/money';

interface FinanceDashboardTabProps {
  session: UserSession | null;
  onNavigateTab?: (tab: string) => void;
}

export const FinanceDashboardTab: React.FC<FinanceDashboardTabProps> = ({
  session,
  onNavigateTab,
}) => {
  const [timeHorizon, setTimeHorizon] = useState<'today' | 'week' | 'month' | 'term' | 'year'>('month');
  const [analytics, setAnalytics] = useState(() => paymentProviderService.getExecutiveAnalytics('month'));
  const [alerts, setAlerts] = useState(() => paymentProviderService.getFinanceAlerts());

  const reload = () => {
    setAnalytics(paymentProviderService.getExecutiveAnalytics(timeHorizon));
    setAlerts(paymentProviderService.getFinanceAlerts());
  };

  useEffect(() => {
    setAnalytics(paymentProviderService.getExecutiveAnalytics(timeHorizon));
  }, [timeHorizon]);

  const handleResolveAlert = (alertId: string) => {
    paymentProviderService.resolveAlert(alertId);
    setAlerts(paymentProviderService.getFinanceAlerts());
  };

  const activeAlerts = alerts.filter((a) => !a.resolved);

  return (
    <div className="space-y-6">
      {/* Executive Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Institutional Finance Intelligence & Executive Dashboard</h3>
            <Badge variant="emerald" size="sm">Real-Time Ledger Sync</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Consolidated overview of institutional billing, collections, aging receivables, payment gateway settlements, cashier performance, and scholarship impacts.
          </p>
        </div>

        {/* Time Horizon Selector */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shrink-0">
          {(['today', 'week', 'month', 'term', 'year'] as const).map((h) => (
            <button
              key={h}
              onClick={() => setTimeHorizon(h)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                timeHorizon === h
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {h === 'year' ? 'Fiscal Year' : h === 'term' ? 'Current Term' : h}
            </button>
          ))}
        </div>
      </div>

      {/* Real-time Alerts Banner if any active alerts */}
      {activeAlerts.length > 0 && (
        <div className="space-y-2">
          {activeAlerts.map((alt) => (
            <div
              key={alt.id}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                alt.severity === 'high' || alt.severity === 'critical'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : alt.severity === 'medium'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-blue-50 border-blue-200 text-blue-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Bell
                  className={`w-4 h-4 shrink-0 ${
                    alt.severity === 'high'
                      ? 'text-rose-600'
                      : alt.severity === 'medium'
                      ? 'text-amber-600'
                      : 'text-blue-600'
                  }`}
                />
                <div>
                  <strong className="font-bold mr-1.5">{alt.title}:</strong>
                  <span>{alt.message}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {alt.actionLabel && onNavigateTab && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs bg-white/80 hover:bg-white"
                    onClick={() => {
                      if (alt.actionUrl) onNavigateTab(alt.actionUrl);
                    }}
                  >
                    <span>{alt.actionLabel}</span>
                    <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs opacity-75 hover:opacity-100"
                  onClick={() => handleResolveAlert(alt.id)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4 Primary Metric Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Billed */}
        <Card className="p-4 bg-white hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Total Tuition Billed
            </span>
            <div className="p-2 bg-blue-50 rounded-xl">
              <Receipt className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 font-mono">
              {MoneyUtil.format(analytics.totalBilledMinor, 'PKR')}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-600" />
            <span>Across 2 campuses & 645 students</span>
          </p>
        </Card>

        {/* Total Net Collected */}
        <Card className="p-4 bg-white hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Net Realized Collections
            </span>
            <div className="p-2 bg-emerald-50 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700 font-mono">
              {MoneyUtil.format(analytics.netCollectedMinor, 'PKR')}
            </span>
          </div>
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-slate-500">
              Rate:{' '}
              <strong className="text-emerald-700">
                {analytics.collectionRatePercent.toFixed(1)}%
              </strong>
            </span>
            <span className="text-slate-400">
              Refunds: {MoneyUtil.format(analytics.totalRefundedMinor, 'PKR')}
            </span>
          </div>
        </Card>

        {/* Total Outstanding Receivables */}
        <Card className="p-4 bg-white hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Outstanding Receivables
            </span>
            <div className="p-2 bg-amber-50 rounded-xl">
              <DollarSign className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-700 font-mono">
              {MoneyUtil.format(analytics.totalOutstandingMinor, 'PKR')}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Overdue: <strong>{MoneyUtil.format(analytics.totalOverdueMinor, 'PKR')}</strong></span>
            <span className="text-rose-600 font-semibold">Action Required</span>
          </p>
        </Card>

        {/* Gateway & Operational Efficiency */}
        <Card className="p-4 bg-white hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Gateway & Ledger Speed
            </span>
            <div className="p-2 bg-indigo-50 rounded-xl">
              <CreditCard className="w-4 h-4 text-indigo-600" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-indigo-900 font-mono">
              {analytics.paymentSuccessRatePercent}%
            </span>
            <span className="text-xs text-slate-500 font-semibold">Success</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Avg Days to Pay: <strong>{analytics.averageDaysToPay} days</strong></span>
            <span className="text-emerald-600 font-semibold">Healthy</span>
          </p>
        </Card>
      </div>

      {/* Row 2: Collection Trend Chart & Payment Method Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Collection Trend */}
        <Card className="lg:col-span-2 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                Tuition Billed vs Collections Realized
              </CardTitle>
              <CardDescription className="text-xs">
                Monthly progression of gross billings, realized settlements, and residual unpaid balances.
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-blue-500 rounded-sm"></span>
                <span className="text-slate-600">Billed</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-sm"></span>
                <span className="text-slate-600">Collected</span>
              </span>
            </div>
          </div>

          {/* Simple Clean Bar Chart */}
          <div className="space-y-3 pt-2">
            {analytics.collectionTrend.map((item) => {
              const maxBilled = 45000000;
              const billedPct = Math.min(100, Math.round((item.billedMinor / maxBilled) * 100));
              const collectedPct = Math.min(100, Math.round((item.collectedMinor / maxBilled) * 100));
              const rate = ((item.collectedMinor / item.billedMinor) * 100).toFixed(0);

              return (
                <div key={item.period} className="space-y-1 text-xs">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-slate-700 w-28">{item.period}</span>
                    <span className="text-slate-500">
                      Collected: <strong>{MoneyUtil.format(item.collectedMinor, 'PKR')}</strong> / Billed:{' '}
                      {MoneyUtil.format(item.billedMinor, 'PKR')}
                    </span>
                    <span className="font-bold text-emerald-700 font-mono">{rate}%</span>
                  </div>

                  <div className="w-full bg-slate-100 rounded-full h-3 flex overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-l-full transition-all duration-500"
                      style={{ width: `${collectedPct}%` }}
                    />
                    <div
                      className="bg-blue-300 h-full opacity-60 rounded-r-full"
                      style={{ width: `${Math.max(0, billedPct - collectedPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Payment Channel Breakdown */}
        <Card className="p-5 space-y-4">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">
              Payment Method Distribution
            </CardTitle>
            <CardDescription className="text-xs">
              Collections by payment instrument and gateway channel.
            </CardDescription>
          </div>

          <div className="space-y-3 pt-1">
            {Object.entries(analytics.methodCounts).map(([method, data]: [string, any]) => {
              const pct = analytics.totalCollectedMinor > 0
                ? ((data.amountMinor / analytics.totalCollectedMinor) * 100).toFixed(1)
                : '0';

              return (
                <div key={method} className="space-y-1 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-700 capitalize">
                      {method.replace('_', ' ')}
                    </span>
                    <span className="font-mono text-slate-900 font-bold">
                      {MoneyUtil.format(data.amountMinor, 'PKR')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{data.count} transactions</span>
                    <span>{pct}% of total</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className="bg-indigo-600 h-full rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {Object.keys(analytics.methodCounts).length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4">
                No payment transactions recorded yet.
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Row 3: Campus Breakdown & Aging Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Campus Comparison */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                Campus Financial Performance
              </CardTitle>
              <CardDescription className="text-xs">
                Comparative collections and outstanding dues between Main and Junior Campuses.
              </CardDescription>
            </div>
            <Building className="w-4 h-4 text-slate-400" />
          </div>

          <div className="divide-y divide-slate-100">
            {analytics.campusBreakdown.map((c) => (
              <div key={c.campusId} className="py-3.5 space-y-2 first:pt-0 last:pb-0">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-xs">{c.campusName}</span>
                  <Badge
                    variant={c.collectionRatePercent >= 75 ? 'emerald' : 'amber'}
                    size="sm"
                  >
                    {c.collectionRatePercent}% Collected
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-xl">
                  <div>
                    <span className="text-slate-400 block">Billed</span>
                    <strong className="text-slate-800 font-mono">
                      {MoneyUtil.format(c.billedMinor, 'PKR')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Collected</span>
                    <strong className="text-emerald-700 font-mono">
                      {MoneyUtil.format(c.collectedMinor, 'PKR')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Outstanding</span>
                    <strong className="text-amber-700 font-mono">
                      {MoneyUtil.format(c.outstandingMinor, 'PKR')}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Aging Receivables Breakdown */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                Receivables Aging Buckets
              </CardTitle>
              <CardDescription className="text-xs">
                Risk assessment of outstanding invoices by delinquency timeline.
              </CardDescription>
            </div>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3 pt-1 text-xs">
            {analytics.agingSummary.map((b) => (
              <div key={b.bucket} className="space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-semibold text-slate-700">{b.label}</span>
                  <span className="font-mono font-bold text-slate-900">
                    {MoneyUtil.format(b.totalAmountMinor, 'PKR')}
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>{b.invoiceCount} invoices</span>
                  <span>{b.studentCount} students</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className={`h-full rounded-full ${
                      b.bucket === 'current'
                        ? 'bg-emerald-500'
                        : b.bucket === '31_60'
                        ? 'bg-amber-500'
                        : b.bucket === '61_90'
                        ? 'bg-orange-500'
                        : 'bg-rose-500'
                    }`}
                    style={{
                      width: `${
                        analytics.totalOutstandingMinor > 0
                          ? Math.min(100, (b.totalAmountMinor / analytics.totalOutstandingMinor) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Row 4: Grade Level Performance Table */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">
              Grade & Class Collection Analysis
            </CardTitle>
            <CardDescription className="text-xs">
              Fee realization and outstanding delinquency grouped by academic grade.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => onNavigateTab && onNavigateTab('accounts_receivable')}
          >
            Detailed AR Ledger
            <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] text-slate-400 uppercase font-bold">
                <th className="pb-2">Grade Level</th>
                <th className="pb-2">Students</th>
                <th className="pb-2">Tuition Billed</th>
                <th className="pb-2">Realized Collections</th>
                <th className="pb-2">Outstanding Dues</th>
                <th className="pb-2 text-right">Collection Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.gradeAnalytics.map((g) => (
                <tr key={g.grade} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 font-bold text-slate-800">{g.grade}</td>
                  <td className="py-2.5 text-slate-600">{g.students}</td>
                  <td className="py-2.5 font-mono text-slate-700">
                    {MoneyUtil.format(g.billedMinor, 'PKR')}
                  </td>
                  <td className="py-2.5 font-mono font-semibold text-emerald-700">
                    {MoneyUtil.format(g.collectedMinor, 'PKR')}
                  </td>
                  <td className="py-2.5 font-mono font-semibold text-amber-700">
                    {MoneyUtil.format(g.outstandingMinor, 'PKR')}
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 bg-slate-100 rounded-full h-1.5 hidden sm:block">
                        <div
                          className="bg-emerald-600 h-full rounded-full"
                          style={{ width: `${g.collectionRate}%` }}
                        />
                      </div>
                      <span className="font-mono font-bold text-slate-900">
                        {g.collectionRate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

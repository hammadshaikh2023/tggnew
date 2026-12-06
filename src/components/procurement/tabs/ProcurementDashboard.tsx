import React from 'react';
import {
  FileText,
  FileCheck2,
  Clock,
  Send,
  Truck,
  Package,
  AlertTriangle,
  Layers,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  Scale,
  Briefcase,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { procurementAnalyticsService } from '../../../services/procurement/procurementAnalyticsService';
import { MoneyUtil } from '../../../utils/money';

interface ProcurementDashboardProps {
  session?: UserSession | null;
  onNavigateTab: (tab: any) => void;
  onOpenDataQuality: () => void;
  onOpenCorrection: () => void;
}

export const ProcurementDashboard: React.FC<ProcurementDashboardProps> = ({
  session,
  onNavigateTab,
  onOpenDataQuality,
  onOpenCorrection,
}) => {
  const kpis = procurementAnalyticsService.getKPIs(session?.campusId);
  const deptSpend = procurementAnalyticsService.getSpendByDepartment(session?.campusId);
  const catSpend = procurementAnalyticsService.getSpendByCategory(session?.campusId);
  const vendorFacts = procurementAnalyticsService.getVendorPerformanceFacts(session?.campusId);

  return (
    <div className="space-y-6">
      {/* Top Banner Alert / Notice */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Phase 18B Active
              </span>
              <span className="text-xs text-slate-400">Authorized Purchasing & Supply Chain</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Procurement, Sourcing & Goods Receiving Master
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Multi-tenant vendor directory, multi-tier requisition approvals, RFQ quotation comparisons,
              versioned purchase orders, and physical intake with canonical Inventory & Asset integration.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onNavigateTab('requisitions')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              New Requisition
            </button>
            <button
              onClick={() => onNavigateTab('orders')}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition-colors flex items-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Purchase Orders
            </button>
          </div>
        </div>

        {/* Factual Operational Observations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800 text-xs">
          <div className="flex items-center gap-2.5 text-slate-300">
            <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span>
              <strong className="text-white font-semibold">{kpis.pendingApprovalsCount} requisitions</strong> awaiting approval
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-300">
            <div className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
            <span>
              <strong className="text-white font-semibold">{kpis.overdueDeliveriesCount} purchase orders</strong> overdue
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-300">
            <div className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
            <span>
              <strong className="text-white font-semibold">{kpis.goodsAwaitingInspectionCount} goods receipts</strong> under inspection
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-slate-300">
            <div className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
            <span>
              <strong className="text-white font-semibold">{kpis.unmatchedInvoicesCount} invoices</strong> requiring reconciliation
            </span>
          </div>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => onNavigateTab('requisitions')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Requisitions</span>
            <FileText className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.openRequisitionsCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span className="text-amber-600 font-semibold">{kpis.pendingApprovalsCount}</span> pending review
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('rfq')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Active RFQs</span>
            <Send className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.activeRFQsCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {kpis.quotationsReceivedCount} quotations logged
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('orders')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Open POs</span>
            <Clock className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.openPOsCount}</div>
          <div className="text-[11px] text-rose-600 font-semibold mt-1">
            {kpis.overdueDeliveriesCount} overdue
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('receiving')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Intake Docks</span>
            <Truck className="w-4 h-4 text-teal-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.partialReceiptsCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {kpis.goodsAwaitingInspectionCount} in inspection
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('three-way-match')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Reconciled</span>
            <Scale className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {kpis.unmatchedInvoicesCount > 0 ? (
              <span className="text-rose-600 font-bold">{kpis.unmatchedInvoicesCount} Var</span>
            ) : (
              '100%'
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Three-way matching</div>
        </div>

        <div
          onClick={() => onNavigateTab('orders')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-400 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">PO Value</span>
            <TrendingUp className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-base font-bold text-slate-900 truncate">
            {MoneyUtil.format(kpis.totalProcurementValueMinor, 'USD')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 truncate">
            Recvd: {MoneyUtil.format(kpis.totalReceivedValueMinor, 'USD')}
          </div>
        </div>
      </div>

      {/* Analytics Breakdown: Department Spend & Vendor Reliability Facts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Departmental Spend Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Committed Spend by Department</h3>
              <p className="text-xs text-slate-500">Authorized purchase orders breakdown</p>
            </div>
            <button
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              Report <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5">
            {deptSpend.map((ds, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-800">{ds.departmentName}</span>
                  <span className="font-semibold text-slate-900">
                    {MoneyUtil.format(ds.totalMinor, 'USD')} ({ds.percentage}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, ds.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sourcing Category Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Sourcing by Category</h3>
              <p className="text-xs text-slate-500">Distribution across supplies, equipment & services</p>
            </div>
            <button
              onClick={() => onNavigateTab('vendors')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              Vendors <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {catSpend.map((cs, idx) => (
              <div key={idx} className="p-3 rounded-lg border border-slate-100 bg-slate-50/60">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">{cs.category}</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {MoneyUtil.format(cs.totalMinor, 'USD')}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">{cs.count} orders placed</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Vendor Delivery Performance Facts Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Vendor Delivery Performance Facts</h3>
            <p className="text-xs text-slate-500">
              Descriptive operational records: on-time fulfillment, inspection rejects, and average transit duration.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('vendors')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0"
          >
            Vendor Master <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Vendor</th>
                <th className="py-2.5 px-3 text-center">Orders</th>
                <th className="py-2.5 px-3 text-center">Delivered</th>
                <th className="py-2.5 px-3 text-center">On-Time</th>
                <th className="py-2.5 px-3 text-center">Late</th>
                <th className="py-2.5 px-3 text-center">Rejects / Damage</th>
                <th className="py-2.5 px-3 text-center">Avg Transit</th>
                <th className="py-2.5 px-3 text-right">Committed Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vendorFacts.slice(0, 6).map((fact) => (
                <tr key={fact.vendorId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                    <div>{fact.vendorName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{fact.vendorCode}</div>
                  </td>
                  <td className="py-2.5 px-3 text-center font-medium">{fact.totalPurchaseOrders}</td>
                  <td className="py-2.5 px-3 text-center font-medium">{fact.deliveredOrders}</td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">
                      {fact.onTimeDeliveries}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {fact.lateDeliveries > 0 ? (
                      <span className="text-rose-700 font-semibold bg-rose-50 px-2 py-0.5 rounded-full">
                        {fact.lateDeliveries}
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {fact.rejectedQuantities + fact.damagedQuantities > 0 ? (
                      <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-full">
                        {fact.rejectedQuantities + fact.damagedQuantities} units
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-600">
                    {fact.averageDeliveryDurationDays > 0 ? `${fact.averageDeliveryDurationDays} days` : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                    {MoneyUtil.format(fact.totalPurchaseValueMinor, 'USD')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

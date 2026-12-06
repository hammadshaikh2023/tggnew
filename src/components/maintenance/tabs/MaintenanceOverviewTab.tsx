import React from 'react';
import {
  Wrench,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  Play,
  ArrowRight,
  Briefcase,
  CheckSquare,
  FileText,
  Building,
} from 'lucide-react';
import {
  MaintenanceWorkOrder,
  MaintenanceRequest,
  MaintenanceAlert,
} from '../../../types/maintenance';
import { maintenanceAnalyticsService } from '../../../services/maintenance/maintenanceAnalyticsService';
import { UserSession } from '../../../types/auth';

interface MaintenanceOverviewTabProps {
  workOrders: MaintenanceWorkOrder[];
  requests: MaintenanceRequest[];
  alerts: MaintenanceAlert[];
  onSelectWorkOrder: (wo: MaintenanceWorkOrder) => void;
  onSelectRequest: (req: MaintenanceRequest) => void;
  onOpenRequestModal: () => void;
  onOpenWorkOrderModal: () => void;
  onOpenPreventiveModal: () => void;
  onOpenInspectionModal: () => void;
  session?: UserSession | null;
}

export const MaintenanceOverviewTab: React.FC<MaintenanceOverviewTabProps> = ({
  workOrders,
  requests,
  alerts,
  onSelectWorkOrder,
  onSelectRequest,
  onOpenRequestModal,
  onOpenWorkOrderModal,
  onOpenPreventiveModal,
  onOpenInspectionModal,
  session,
}) => {
  const kpis = maintenanceAnalyticsService.getDashboardKpis(session?.organizationId, session?.campusId);
  const categoryBreakdown = maintenanceAnalyticsService.getCategoryBreakdown(session?.organizationId, session?.campusId);

  const urgentRequests = requests.filter(
    (r) =>
      (r.priority === 'CRITICAL' || r.priority === 'URGENT') &&
      (r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW')
  );

  const formatMoney = (cents: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'URGENT':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-emerald-400" />
            Facilities & Maintenance Operations Hub
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Operational work orders, preventive routines, safety inspections, vendor AMCs & asset downtime tracking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenRequestModal}
            className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Wrench className="w-4 h-4" />
            Report Issue
          </button>

          <button
            onClick={onOpenWorkOrderModal}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Briefcase className="w-4 h-4" />
            Dispatch Work Order
          </button>

          <button
            onClick={onOpenPreventiveModal}
            className="px-3 py-2 bg-purple-600/80 hover:bg-purple-600 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4" />
            Schedule PM
          </button>

          <button
            onClick={onOpenInspectionModal}
            className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <CheckSquare className="w-4 h-4" />
            Safety Inspection
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Open Work Orders */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Open WOs</span>
            <Briefcase className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.openWorkOrdersCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span className="text-rose-600 font-bold">{kpis.criticalUrgentCount}</span> urgent
          </div>
        </div>

        {/* SLA Compliance */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">SLA Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.slaComplianceRate}%</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {kpis.overdueWorkOrdersCount} overdue
          </div>
        </div>

        {/* Pending Requests */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Awaiting Triage</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.pendingRequestsCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">Staff intake queue</div>
        </div>

        {/* PM Compliance */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">PM Ratio</span>
            <Calendar className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.preventiveRatio}%</div>
          <div className="text-[11px] text-slate-500 mt-1">{kpis.preventiveComplianceRate}% compliance</div>
        </div>

        {/* Active Downtime */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Downtime</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.activeDowntimeHours}h</div>
          <div className="text-[11px] text-slate-500 mt-1">MTTR: {kpis.mttrHours}h avg</div>
        </div>

        {/* Operational Cost YTD Ref */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Ops Cost Ref</span>
            <DollarSign className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatMoney(kpis.totalCostReferenceYtd)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">YTD operational reference</div>
        </div>
      </div>

      {/* Urgent Requests Alert Banner (if any) */}
      {urgentRequests.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <h3 className="text-xs font-bold text-rose-950 uppercase tracking-wider">
                Urgent Staff Maintenance Requests Awaiting Triage ({urgentRequests.length})
              </h3>
            </div>
            <span className="text-[11px] text-rose-700 font-semibold">Immediate Action Required</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
            {urgentRequests.slice(0, 4).map((r) => (
              <div
                key={r.id}
                onClick={() => onSelectRequest(r)}
                className="p-3 bg-white border border-rose-200 rounded-xl hover:shadow-sm cursor-pointer transition-all flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-rose-800">{r.requestNumber}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
                      {r.priority}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">{r.title}</h4>
                  <p className="text-[11px] text-slate-500">{r.locationDetails}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-rose-500 shrink-0" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Work Orders & Category Rollup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Work Orders (2 Cols) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Active Work Orders</h3>
              <p className="text-xs text-slate-500">Live operational execution status</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">WO Number</th>
                  <th className="py-2.5 px-3">Title & Location</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Technician</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workOrders.slice(0, 6).map((wo) => (
                  <tr
                    key={wo.id}
                    onClick={() => onSelectWorkOrder(wo)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{wo.workOrderNumber}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900 line-clamp-1">{wo.title}</div>
                      <div className="text-[11px] text-slate-400">{wo.locationDetails}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadge(wo.priority)}`}>
                        {wo.priority}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {wo.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {wo.assignedTechnicianName || <span className="text-slate-400 italic">Unassigned</span>}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-emerald-700 font-semibold hover:underline">View</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category Breakdown & Facilities Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Category Breakdown</h3>
            <p className="text-xs text-slate-500">Distribution by maintenance discipline</p>
          </div>

          <div className="space-y-3">
            {categoryBreakdown.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-800">{cat.category}</span>
                  <span className="text-slate-500 font-mono">
                    {cat.count} WOs ({formatMoney(cat.costMinor)})
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(10, (cat.count / (workOrders.length || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Standard SLA window:</span>
            <span className="font-bold text-slate-700">4h - 48h by priority</span>
          </div>
        </div>
      </div>
    </div>
  );
};

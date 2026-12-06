import React, { useState } from 'react';
import {
  Briefcase,
  Search,
  Filter,
  Plus,
  Clock,
  CheckCircle,
  Play,
  Pause,
  AlertTriangle,
  Wrench,
  DollarSign,
} from 'lucide-react';
import { MaintenanceWorkOrder, WorkOrderStatus, MaintenancePriority } from '../../../types/maintenance';
import { UserSession } from '../../../types/auth';

interface WorkOrdersTabProps {
  workOrders: MaintenanceWorkOrder[];
  onSelectWorkOrder: (wo: MaintenanceWorkOrder) => void;
  onOpenCreateModal: () => void;
  session?: UserSession | null;
}

export const WorkOrdersTab: React.FC<WorkOrdersTabProps> = ({
  workOrders,
  onSelectWorkOrder,
  onOpenCreateModal,
  session,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  const filtered = workOrders.filter((wo) => {
    if (statusFilter !== 'ALL' && wo.status !== statusFilter) return false;
    if (priorityFilter !== 'ALL' && wo.priority !== priorityFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        wo.workOrderNumber.toLowerCase().includes(q) ||
        wo.title.toLowerCase().includes(q) ||
        wo.locationDetails.toLowerCase().includes(q) ||
        (wo.assignedTechnicianName && wo.assignedTechnicianName.toLowerCase().includes(q)) ||
        (wo.assetName && wo.assetName.toLowerCase().includes(q)) ||
        (wo.categoryName && wo.categoryName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'URGENT':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'NORMAL':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'COMPLETED':
      case 'VERIFIED':
      case 'CLOSED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'ON_HOLD':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'ASSIGNED':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const formatMoney = (cents: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by WO #, title, location, or technician..."
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 border border-slate-300 rounded-xl"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open (Unassigned)</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
            <option value="VERIFIED">Verified</option>
            <option value="CLOSED">Closed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs px-3 py-2 border border-slate-300 rounded-xl"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="NORMAL">Normal</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Dispatch Work Order
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">WO Number</th>
                <th className="py-3 px-4">Title & Details</th>
                <th className="py-3 px-4">Category / Source</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">SLA Status</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Cost Ref</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-slate-400">
                    No work orders found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((wo) => (
                  <tr
                    key={wo.id}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => onSelectWorkOrder(wo)}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{wo.workOrderNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 line-clamp-1">{wo.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {wo.campusName} • {wo.locationDetails}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{wo.categoryName}</div>
                      <div className="text-[10px] text-slate-400">{wo.sourceType.replace(/_/g, ' ')}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadge(wo.priority)}`}>
                        {wo.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">
                        {wo.assignedTechnicianName || <span className="text-slate-400 italic">Unassigned</span>}
                      </div>
                      <div className="text-[10px] text-slate-400">{wo.assignedTeamName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        wo.slaStatus === 'MET' ? 'bg-emerald-100 text-emerald-800' :
                        wo.slaStatus === 'OVERDUE' || wo.slaStatus === 'BREACHED' ? 'bg-rose-100 text-rose-800' :
                        wo.slaStatus === 'DUE_SOON' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {wo.slaStatus || 'ON_TRACK'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(wo.status)}`}>
                        {wo.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700">
                      {formatMoney(wo.costReferences?.actualTotal || wo.costReferences?.estimatedTotal)}
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onSelectWorkOrder(wo)}
                        className="px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-[11px] font-semibold transition-colors"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

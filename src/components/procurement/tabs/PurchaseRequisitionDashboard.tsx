import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { PurchaseRequisition } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { requisitionService } from '../../../services/procurement/requisitionService';
import { MoneyUtil } from '../../../utils/money';

interface PurchaseRequisitionDashboardProps {
  session?: UserSession | null;
  onSelectRequisition: (req: PurchaseRequisition) => void;
  onOpenCreate: () => void;
}

export const PurchaseRequisitionDashboard: React.FC<PurchaseRequisitionDashboardProps> = ({
  session,
  onSelectRequisition,
  onOpenCreate,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const requisitions = requisitionService.getAllRequisitions({
    search,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
  });

  const draftsCount = requisitions.filter((r) => r.status === 'DRAFT').length;
  const submittedCount = requisitions.filter((r) => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW').length;
  const approvedCount = requisitions.filter((r) => r.status === 'APPROVED' || r.status === 'SOURCING').length;
  const completedCount = requisitions.filter((r) => r.status === 'ORDERED' || r.status === 'COMPLETED').length;

  return (
    <div className="space-y-4">
      {/* Top Lifecycle KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Drafts</span>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-bold text-slate-800">{draftsCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Editable requests</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-amber-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{submittedCount}</div>
          <div className="text-[10px] text-amber-700 mt-0.5">Awaiting authorization</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Approved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{approvedCount}</div>
          <div className="text-[10px] text-emerald-700 mt-0.5">Ready for Sourcing / PO</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-indigo-600 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Ordered / Done</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{completedCount}</div>
          <div className="text-[10px] text-indigo-700 mt-0.5">Active POs & Completed</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search requisition #, purpose, department, requester..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="APPROVED">Approved</option>
            <option value="SOURCING">Sourcing</option>
            <option value="ORDERED">Ordered</option>
            <option value="RETURNED">Returned</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>

        <button
          onClick={onOpenCreate}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Requisition
        </button>
      </div>

      {/* Requisitions List Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3.5">Requisition #</th>
                <th className="py-3 px-3.5">Date & Priority</th>
                <th className="py-3 px-3.5">Department & Requester</th>
                <th className="py-3 px-3.5">Purpose & Lines</th>
                <th className="py-3 px-3.5">Status</th>
                <th className="py-3 px-3.5 text-right">Est. Total</th>
                <th className="py-3 px-3.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requisitions.map((req) => (
                <tr
                  key={req.id}
                  onClick={() => onSelectRequisition(req)}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-3.5 font-mono font-bold text-slate-900">
                    {req.requisitionNumber}
                  </td>
                  <td className="py-3 px-3.5">
                    <div>{req.requestDate}</div>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full inline-block mt-0.5 ${
                        req.priority === 'URGENT'
                          ? 'bg-rose-100 text-rose-800'
                          : req.priority === 'HIGH'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {req.priority}
                    </span>
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="font-semibold text-slate-800">{req.departmentName}</div>
                    <div className="text-[11px] text-slate-500">{req.requesterName}</div>
                  </td>
                  <td className="py-3 px-3.5 max-w-xs">
                    <div className="truncate font-medium text-slate-900">{req.purpose}</div>
                    <div className="text-[11px] text-slate-500">
                      {req.lines.length} {req.lines.length === 1 ? 'line item' : 'line items'}
                      {req.budgetCode && ` • ${req.budgetCode}`}
                    </div>
                  </td>
                  <td className="py-3 px-3.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        req.status === 'APPROVED' || req.status === 'ORDERED' || req.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'SUBMITTED' || req.status === 'UNDER_REVIEW'
                          ? 'bg-amber-100 text-amber-800'
                          : req.status === 'RETURNED'
                          ? 'bg-purple-100 text-purple-800'
                          : req.status === 'REJECTED' || req.status === 'CANCELLED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-right font-bold text-slate-900">
                    {MoneyUtil.format(req.estimatedTotal, req.currency)}
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <span className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center justify-center gap-0.5">
                      Review <ChevronRight className="w-3.5 h-3.5" />
                    </span>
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

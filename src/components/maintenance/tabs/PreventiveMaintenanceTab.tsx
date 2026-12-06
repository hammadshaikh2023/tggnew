import React, { useState } from 'react';
import {
  Calendar,
  Search,
  Plus,
  Play,
  Pause,
  Clock,
  Building,
  Wrench,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { PreventiveMaintenanceSchedule } from '../../../types/maintenance';
import { preventiveMaintenanceService } from '../../../services/maintenance/preventiveMaintenanceService';
import { UserSession } from '../../../types/auth';

interface PreventiveMaintenanceTabProps {
  schedules: PreventiveMaintenanceSchedule[];
  onSelectSchedule: (schedule: PreventiveMaintenanceSchedule) => void;
  onOpenCreateModal: () => void;
  onRefresh: () => void;
  session?: UserSession | null;
}

export const PreventiveMaintenanceTab: React.FC<PreventiveMaintenanceTabProps> = ({
  schedules,
  onSelectSchedule,
  onOpenCreateModal,
  onRefresh,
  session,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = schedules.filter((s) => {
    if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        s.scheduleNumber.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.targetAssetName && s.targetAssetName.toLowerCase().includes(q)) ||
        (s.facilityBuildingName && s.facilityBuildingName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleQuickDispatch = (scheduleId: string, occId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = preventiveMaintenanceService.generateWorkOrderForOccurrence(scheduleId, occId, session);
      alert(`Work Order ${res.workOrderNumber} dispatched successfully!`);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header and Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by schedule #, asset, or title..."
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 border border-slate-300 rounded-xl"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Preventive Schedule
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Schedule #</th>
                <th className="py-3 px-4">Routine Title</th>
                <th className="py-3 px-4">Target Asset / Facility</th>
                <th className="py-3 px-4">Frequency</th>
                <th className="py-3 px-4">Next Due Date</th>
                <th className="py-3 px-4">Assigned Team</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-400">
                    No preventive maintenance schedules match the criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const nextOcc = s.occurrences.find((o) => o.status === 'SCHEDULED');
                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                      onClick={() => onSelectSchedule(s)}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">{s.scheduleNumber}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-1">{s.description}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800 font-medium">{s.targetAssetName || s.facilityBuildingName || 'School Site'}</div>
                        <div className="text-[10px] text-slate-400">{s.targetType.replace(/_/g, ' ')}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                          {s.frequencyType} ({s.intervalValue}x)
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-purple-900">{s.nextDueDate}</td>
                      <td className="py-3 px-4 text-slate-700">{s.assignedTeamName || 'General Facilities'}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {nextOcc && (
                            <button
                              onClick={(e) => handleQuickDispatch(s.id, nextOcc.id, e)}
                              className="px-2.5 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-lg text-[11px] font-semibold transition-colors"
                            >
                              Dispatch WO
                            </button>
                          )}
                          <button
                            onClick={() => onSelectSchedule(s)}
                            className="px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-[11px] font-semibold transition-colors"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

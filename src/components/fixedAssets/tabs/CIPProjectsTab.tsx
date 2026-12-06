import React, { useState } from 'react';
import {
  HardHat,
  Search,
  Filter,
  DollarSign,
  Plus,
  ArrowRight,
  Layers,
  Calendar,
  Building,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import {
  CapitalWorkInProgressProject,
  CIPProjectStatus,
} from '../../../types/fixedAssetAccounting';
import { cipProjectService } from '../../../services/fixedAssetAccounting/cipProjectService';
import { UserSession } from '../../../types/auth';

interface CIPProjectsTabProps {
  session: UserSession;
  selectedCampusId: string;
  onOpenCreateProjectModal: () => void;
  onOpenAddCostModal: (project: CapitalWorkInProgressProject) => void;
  onOpenCapitalizeModal: (project: CapitalWorkInProgressProject) => void;
}

export const CIPProjectsTab: React.FC<CIPProjectsTabProps> = ({
  session,
  selectedCampusId,
  onOpenCreateProjectModal,
  onOpenAddCostModal,
  onOpenCapitalizeModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  const projects = cipProjectService.getProjects(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId,
    statusFilter === 'all' ? undefined : (statusFilter as CIPProjectStatus),
    searchQuery
  );

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Construction & Capital Work In Progress (CIP)</h2>
          <p className="text-xs text-slate-400">
            Track multi-stage building improvements, infrastructure works, and capitalize accumulated costs
          </p>
        </div>

        <button
          onClick={onOpenCreateProjectModal}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-amber-600/20 flex items-center gap-1.5 self-start md:self-auto"
        >
          <HardHat className="w-3.5 h-3.5" />
          + New CIP Project
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search projects by name, number, manager..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value="all">All CIP Statuses</option>
            <option value="ACTIVE">Active (In Construction)</option>
            <option value="READY_FOR_CAPITALIZATION">Ready for Capitalization</option>
            <option value="CAPITALIZED">Capitalized into Fixed Assets</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div className="flex items-center justify-end text-xs text-slate-400">
          Showing <strong className="text-white mx-1">{projects.length}</strong> capital projects
        </div>
      </div>

      {/* Projects List */}
      <div className="space-y-4">
        {projects.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
            No capital work in progress projects found matching the filter criteria.
          </div>
        ) : (
          projects.map((p) => {
            const isExpanded = expandedProjectId === p.id;
            const percentSpent = Math.min(
              100,
              Math.round((p.accumulatedCostsMinor / Math.max(1, p.approvedBudgetMinor)) * 100)
            );
            return (
              <div
                key={p.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all space-y-4 p-5"
              >
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
                      <HardHat className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {p.projectNumber}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                          Target: {p.targetAssetClassName}
                        </span>
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${
                            p.status === 'CAPITALIZED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : p.status === 'READY_FOR_CAPITALIZATION'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          }`}
                        >
                          {p.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-1">{p.name}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>{p.campusName}</span>
                        <span>•</span>
                        <span>Manager: {p.projectManager}</span>
                        <span>•</span>
                        <span>Target: {p.expectedCompletionDate}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex flex-col items-end">
                    <span className="text-xs text-slate-400 block">Accumulated WIP Costs (1590)</span>
                    <span className="text-xl font-bold font-mono text-amber-400">
                      ${(p.accumulatedCostsMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-slate-500 block">
                      Budget: ${(p.approvedBudgetMinor / 100).toLocaleString()} ({percentSpent}% utilized)
                    </span>

                    <div className="flex items-center gap-2 mt-3">
                      {p.status !== 'CAPITALIZED' && (
                        <>
                          <button
                            onClick={() => onOpenAddCostModal(p)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add Cost Item
                          </button>
                          <button
                            onClick={() => onOpenCapitalizeModal(p)}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-emerald-600/20"
                          >
                            Capitalize to Fixed Asset
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setExpandedProjectId(isExpanded ? null : p.id)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg text-xs font-medium transition-colors"
                      >
                        {isExpanded ? 'Hide Ledger' : `View Ledger (${p.costItems.length})`}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Budget Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Budget Execution Progress</span>
                    <span>{percentSpent}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        percentSpent > 90 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${percentSpent}%` }}
                    />
                  </div>
                </div>

                {/* Description */}
                {p.description && (
                  <p className="text-xs text-slate-300 bg-slate-950/40 p-3 rounded-xl border border-slate-850">
                    {p.description}
                  </p>
                )}

                {/* Capitalized Asset Reference */}
                {p.capitalizedAssetNumber && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 flex items-center justify-between">
                    <span>Capitalized into operating fixed asset: <strong>{p.capitalizedAssetNumber}</strong></span>
                    <span className="font-mono text-[11px]">Transferred from CIP Account 1590 ✓</span>
                  </div>
                )}

                {/* Expandable Cost Items Ledger */}
                {isExpanded && (
                  <div className="border-t border-slate-800 pt-3 space-y-2">
                    <span className="text-xs font-semibold text-slate-300 block">
                      Accumulated Cost Items ({p.costItems.length})
                    </span>
                    <div className="divide-y divide-slate-850 rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden text-xs">
                      {p.costItems.map((item) => (
                        <div key={item.id} className="p-3 flex items-center justify-between">
                          <div>
                            <span className="text-white font-medium block">{item.description}</span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span>Ref: {item.sourceReference}</span>
                              {item.vendorName && <span>• Vendor: {item.vendorName}</span>}
                              <span>• Date: {item.date}</span>
                            </span>
                          </div>
                          <span className="font-mono font-bold text-amber-400">
                            ${(item.amountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

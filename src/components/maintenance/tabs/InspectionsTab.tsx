import React, { useState } from 'react';
import {
  CheckSquare,
  Search,
  Plus,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Building,
  User,
  Shield,
  Briefcase,
} from 'lucide-react';
import { MaintenanceInspection, InspectionType, InspectionStatus } from '../../../types/maintenance';
import { UserSession } from '../../../types/auth';

interface InspectionsTabProps {
  inspections: MaintenanceInspection[];
  onSelectInspection: (insp: MaintenanceInspection) => void;
  onOpenCreateModal: () => void;
  onViewWorkOrder?: (woId: string) => void;
  session?: UserSession | null;
}

export const InspectionsTab: React.FC<InspectionsTabProps> = ({
  inspections,
  onSelectInspection,
  onOpenCreateModal,
  onViewWorkOrder,
  session,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filtered = inspections.filter((i) => {
    if (typeFilter !== 'ALL' && i.inspectionType !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        i.inspectionNumber.toLowerCase().includes(q) ||
        i.checklistName.toLowerCase().includes(q) ||
        i.locationDetails.toLowerCase().includes(q) ||
        i.inspectorName.toLowerCase().includes(q) ||
        (i.assetName && i.assetName.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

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
              placeholder="Search by inspection #, checklist, or location..."
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs px-3 py-2 border border-slate-300 rounded-xl"
          >
            <option value="ALL">All Inspection Types</option>
            <option value="ROUTINE_SAFETY">Routine Safety</option>
            <option value="FIRE_LIFE_SAFETY">Fire & Life Safety</option>
            <option value="PRE_MAINTENANCE">Pre-Maintenance</option>
            <option value="POST_MAINTENANCE">Post-Maintenance</option>
            <option value="AUDIT_COMPLIANCE">Compliance Audit</option>
          </select>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Conduct Safety Inspection
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Inspection #</th>
                <th className="py-3 px-4">Checklist / Type</th>
                <th className="py-3 px-4">Location / Asset</th>
                <th className="py-3 px-4">Inspector</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4">Deficiencies</th>
                <th className="py-3 px-4 text-right">Corrective Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-400">
                    No inspections recorded matching filters.
                  </td>
                </tr>
              ) : (
                filtered.map((insp) => (
                  <tr
                    key={insp.id}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => onSelectInspection(insp)}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{insp.inspectionNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{insp.checklistName}</div>
                      <div className="text-[10px] text-slate-400">{insp.inspectionType.replace(/_/g, ' ')}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{insp.locationDetails}</div>
                      {insp.assetName && <div className="text-[10px] text-emerald-700">{insp.assetName}</div>}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{insp.inspectorName}</td>
                    <td className="py-3 px-4 text-slate-600">{insp.inspectionDate}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        insp.overallStatus === 'PASS' ? 'bg-emerald-100 text-emerald-800' :
                        insp.overallStatus === 'PASS_WITH_REMARKS' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {insp.overallStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {insp.deficienciesCount > 0 ? (
                        <span className="font-bold text-rose-700">{insp.deficienciesCount} defect(s)</span>
                      ) : (
                        <span className="text-emerald-700 font-medium">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      {insp.followUpWorkOrderNumber ? (
                        <button
                          onClick={() => onViewWorkOrder && insp.followUpWorkOrderId && onViewWorkOrder(insp.followUpWorkOrderId)}
                          className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-[11px] font-semibold"
                        >
                          WO {insp.followUpWorkOrderNumber}
                        </button>
                      ) : (
                        <button
                          onClick={() => onSelectInspection(insp)}
                          className="px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-[11px] font-semibold"
                        >
                          Review
                        </button>
                      )}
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

/**
 * The Great Garden School OS - Admissions Operational SLA Queue View
 * Phase 16D: Factual operational SLA tracking, bottleneck identification, and turnaround management.
 * Strictly non-punitive and descriptive.
 */

import React, { useState } from 'react';
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Search,
  User,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Building2,
  Calendar,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { AdmissionSlaRecord, SlaStatus, SlaItemType } from '../../../types/admissionsIntelligence';
import { admissionSlaService } from '../../../services/admissions/admissionSlaService';

interface AdmissionsSlaQueueViewProps {
  session: UserSession | null;
  onNavigateEntity?: (entityType: string, entityId: string) => void;
}

export const AdmissionsSlaQueueView: React.FC<AdmissionsSlaQueueViewProps> = ({
  session,
  onNavigateEntity,
}) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const [selectedCampusId, setSelectedCampusId] = useState<string>(session?.campusId || 'all');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const effectiveCampusId = selectedCampusId === 'all' ? undefined : selectedCampusId;

  const records = admissionSlaService.evaluateSlaRecords(orgId, effectiveCampusId);
  const rules = admissionSlaService.getRules();

  // Filter records
  const filtered = records.filter((r) => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && r.itemType !== typeFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        r.entityReference.toLowerCase().includes(q) ||
        r.slaRuleName.toLowerCase().includes(q) ||
        (r.assignedUserName && r.assignedUserName.toLowerCase().includes(q)) ||
        (r.exactCause && r.exactCause.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const overdueCount = records.filter((r) => r.status === 'OVERDUE').length;
  const dueSoonCount = records.filter((r) => r.status === 'DUE_SOON').length;
  const onTrackCount = records.filter((r) => r.status === 'ON_TRACK').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-amber-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Phase 16D Operational SLAs
              </span>
              <span className="text-xs text-amber-200">Process Bottleneck Monitoring</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight mt-1 text-white">
              Admissions Operational Service Level Agreements (SLA)
            </h1>
            <p className="text-sm text-slate-300 mt-0.5">
              Continuous monitoring of administrative review turnaround, inquiry follow-ups, and offer expirations.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedCampusId}
              onChange={(e) => setSelectedCampusId(e.target.value)}
              className="bg-transparent text-white focus:outline-hidden font-medium cursor-pointer"
            >
              <option value="all" className="bg-slate-800 text-white">All Campuses</option>
              <option value="campus_tgg_main" className="bg-slate-800 text-white">Main Campus</option>
              <option value="campus_tgg_north" className="bg-slate-800 text-white">North Campus</option>
            </select>
          </div>
        </div>

        {/* SLA Status Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800">
          <div
            onClick={() => setStatusFilter('OVERDUE')}
            className={`p-3 rounded-xl border cursor-pointer transition ${
              statusFilter === 'OVERDUE'
                ? 'bg-rose-950 border-rose-500'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800'
            }`}
          >
            <span className="text-[11px] font-medium text-rose-300 block">Overdue Action Items</span>
            <span className="text-2xl font-black text-rose-400 font-mono mt-0.5 block">
              {overdueCount}
            </span>
            <span className="text-[10px] text-slate-400">Exceeded standard target</span>
          </div>

          <div
            onClick={() => setStatusFilter('DUE_SOON')}
            className={`p-3 rounded-xl border cursor-pointer transition ${
              statusFilter === 'DUE_SOON'
                ? 'bg-amber-950 border-amber-500'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800'
            }`}
          >
            <span className="text-[11px] font-medium text-amber-300 block">Due Soon</span>
            <span className="text-2xl font-black text-amber-300 font-mono mt-0.5 block">
              {dueSoonCount}
            </span>
            <span className="text-[10px] text-slate-400">Within warning window</span>
          </div>

          <div
            onClick={() => setStatusFilter('ON_TRACK')}
            className={`p-3 rounded-xl border cursor-pointer transition ${
              statusFilter === 'ON_TRACK'
                ? 'bg-emerald-950 border-emerald-500'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800'
            }`}
          >
            <span className="text-[11px] font-medium text-emerald-300 block">On Track</span>
            <span className="text-2xl font-black text-emerald-400 font-mono mt-0.5 block">
              {onTrackCount}
            </span>
            <span className="text-[10px] text-slate-400">Within standard targets</span>
          </div>

          <div
            onClick={() => setStatusFilter('ALL')}
            className={`p-3 rounded-xl border cursor-pointer transition ${
              statusFilter === 'ALL'
                ? 'bg-slate-700 border-indigo-500'
                : 'bg-slate-800/60 border-slate-700/80 hover:bg-slate-800'
            }`}
          >
            <span className="text-[11px] font-medium text-slate-300 block">Total Monitored</span>
            <span className="text-2xl font-black text-white font-mono mt-0.5 block">
              {records.length}
            </span>
            <span className="text-[10px] text-slate-400">Active pipeline entities</span>
          </div>
        </div>
      </div>

      {/* Target Standards Overview Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
          Configured Operational SLA Standards
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {rules.map((rule) => (
            <div key={rule.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-900 block truncate">{rule.name}</span>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                <span>Target: <strong className="text-slate-800 font-mono">{rule.targetHours}h</strong></span>
                <span>Warn: <strong className="text-amber-600 font-mono">{rule.warningHours}h before</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 grow max-w-xl">
          <div className="relative grow">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by entity, applicant name, officer, cause..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-700"
          >
            <option value="ALL">All Item Types</option>
            <option value="PROSPECT_CONTACT">Prospect Contact (24h)</option>
            <option value="APPLICATION_REVIEW">Application Review (48h)</option>
            <option value="DOCUMENT_VERIFICATION">Document Verification (72h)</option>
            <option value="OFFER_RESPONSE">Offer Response (7 days)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="OVERDUE">Overdue Only</option>
            <option value="DUE_SOON">Due Soon Only</option>
            <option value="ON_TRACK">On Track Only</option>
          </select>
        </div>

        <span className="text-xs text-slate-500">
          Showing <strong>{filtered.length}</strong> items
        </span>
      </div>

      {/* SLA Queue Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold uppercase tracking-wider text-[10px] text-slate-500">
              <tr>
                <th className="py-3 px-4">Entity & Reference</th>
                <th className="py-3 px-3">SLA Standard</th>
                <th className="py-3 px-3">Assigned Staff</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Elapsed / Due</th>
                <th className="py-3 px-4">Exact Cause & Operational Bottleneck</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No SLA items matching current filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const statusStyles: Record<SlaStatus, string> = {
                    OVERDUE: 'bg-rose-100 text-rose-800 border-rose-300 font-extrabold',
                    DUE_SOON: 'bg-amber-100 text-amber-800 border-amber-300 font-bold',
                    ON_TRACK: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-medium',
                    COMPLETED: 'bg-blue-100 text-blue-800 border-blue-300',
                    PAUSED: 'bg-slate-100 text-slate-600 border-slate-300',
                    NOT_APPLICABLE: 'bg-slate-100 text-slate-500 border-slate-300',
                  };

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{r.entityReference}</span>
                        <span className="text-[10px] text-slate-400 font-mono block">
                          {r.entityType} &bull; {r.campusName}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-800 block">{r.slaRuleName}</span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="text-slate-800 block font-medium">
                          {r.assignedUserName || 'Unassigned Staff'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] uppercase border inline-block ${
                            statusStyles[r.status]
                          }`}
                        >
                          {r.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono">
                        <span className="font-bold text-slate-900 block">{r.elapsedHours}h elapsed</span>
                        <span className="text-[10px] text-slate-400 block">
                          {r.remainingHours > 0 ? `${r.remainingHours}h remaining` : `${Math.abs(r.remainingHours)}h late`}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <p className="text-slate-600 text-[11px] leading-tight max-w-md">
                          {r.exactCause || 'In queue awaiting routine review'}
                        </p>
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

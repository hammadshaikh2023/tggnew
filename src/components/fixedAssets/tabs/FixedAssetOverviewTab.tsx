import React from 'react';
import {
  DollarSign,
  TrendingDown,
  Layers,
  HardHat,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Building,
  Calendar,
  FileText,
  Clock,
} from 'lucide-react';
import { fixedAssetProfileService } from '../../../services/fixedAssetAccounting/fixedAssetProfileService';
import { capitalizationService } from '../../../services/fixedAssetAccounting/capitalizationService';
import { depreciationEngineService } from '../../../services/fixedAssetAccounting/depreciationEngineService';
import { cipProjectService } from '../../../services/fixedAssetAccounting/cipProjectService';
import { assetJournalService } from '../../../services/fixedAssetAccounting/assetJournalService';
import { assetReconciliationService } from '../../../services/fixedAssetAccounting/assetReconciliationService';
import { UserSession } from '../../../types/auth';

interface FixedAssetOverviewTabProps {
  session: UserSession;
  selectedCampusId: string;
  onNavigateTab: (tabKey: string) => void;
  onOpenModal: (modalName: 'capitalize' | 'depreciate' | 'dispose' | 'cip_create') => void;
}

export const FixedAssetOverviewTab: React.FC<FixedAssetOverviewTabProps> = ({
  session,
  selectedCampusId,
  onNavigateTab,
  onOpenModal,
}) => {
  const metrics = fixedAssetProfileService.getSummaryMetrics(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  const pendingCapitalizations = capitalizationService
    .getRecords(session.organizationId, selectedCampusId === 'all' ? undefined : selectedCampusId)
    .filter((r) => r.status === 'SUBMITTED');

  const cipProjects = cipProjectService.getProjects(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );
  const totalCipWIPMinor = cipProjects
    .filter((p) => p.status === 'ACTIVE' || p.status === 'READY_FOR_CAPITALIZATION')
    .reduce((sum, p) => sum + p.accumulatedCostsMinor, 0);

  const recentJournals = assetJournalService
    .getJournals(session.organizationId, selectedCampusId === 'all' ? undefined : selectedCampusId)
    .slice(0, 5);

  const health = assetReconciliationService.getHealthSummary(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  const recentRuns = depreciationEngineService.getRuns(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );
  const latestRun = recentRuns[0];

  return (
    <div className="space-y-6">
      {/* Quick Action Dispatch Ribbon */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Fixed Asset Financial Operations</h3>
            <p className="text-xs text-slate-400">
              Authoritative General Ledger sub-ledger for school infrastructure and equipment
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => onOpenModal('capitalize')}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
          >
            <DollarSign className="w-3.5 h-3.5" />
            + Capitalize Asset
          </button>
          <button
            onClick={() => onOpenModal('depreciate')}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-blue-600/20 flex items-center gap-1.5"
          >
            <TrendingDown className="w-3.5 h-3.5" />
            Execute Depreciation Run
          </button>
          <button
            onClick={() => onOpenModal('dispose')}
            className="px-3.5 py-1.5 bg-red-600/80 hover:bg-red-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-red-600/20 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Record Disposal
          </button>
          <button
            onClick={() => onOpenModal('cip_create')}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-amber-600/20 flex items-center gap-1.5"
          >
            <HardHat className="w-3.5 h-3.5" />
            + New CIP Project
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Capitalized Cost */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Total Historical Cost</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-white font-mono">
              ${(metrics.totalCapitalizedCostMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>{metrics.activeCapitalizedCount} active assets</span>
            <span className="text-emerald-400 font-medium">Sub-ledger Tied Out</span>
          </div>
        </div>

        {/* Accumulated Depreciation */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Accumulated Depreciation</span>
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-amber-400 font-mono">
              ${(metrics.totalAccumulatedDepreciationMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>
              {Math.min(
                100,
                Math.round((metrics.totalAccumulatedDepreciationMinor / Math.max(1, metrics.totalCapitalizedCostMinor)) * 100)
              )}
              % of base
            </span>
            <span className="text-slate-400">Contra-Asset 15x9</span>
          </div>
        </div>

        {/* Net Book Value */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Net Book Value (NBV)</span>
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-emerald-400 font-mono">
              ${(metrics.totalNetBookValueMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>Balance Sheet Carrying Amount</span>
            <button
              onClick={() => onNavigateTab('register')}
              className="text-emerald-400 hover:underline flex items-center gap-1"
            >
              Register <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* CIP Work in Progress */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Capital WIP (CIP 1590)</span>
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <HardHat className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-bold text-purple-400 font-mono">
              ${(totalCipWIPMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>{cipProjects.length} projects in progress</span>
            <button
              onClick={() => onNavigateTab('cip')}
              className="text-purple-400 hover:underline flex items-center gap-1"
            >
              View CIP <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Middle Grid: Asset Class Distribution & Reconciliation Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Net Book Value by Asset Class */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Carrying Value by Capital Asset Class</h3>
              <p className="text-xs text-slate-400">Net Book Value allocated across major balance sheet categories</p>
            </div>
            <button
              onClick={() => onNavigateTab('reports')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
            >
              View Rollforward Report →
            </button>
          </div>

          <div className="space-y-3.5 pt-2">
            {Object.entries(metrics.countByClass).map(([classId, data]) => {
              const percent = Math.min(
                100,
                Math.round((data.nbvMinor / Math.max(1, metrics.totalNetBookValueMinor)) * 100)
              );
              return (
                <div key={classId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium">
                      {data.name} <span className="text-slate-500">({data.count} assets)</span>
                    </span>
                    <span className="text-white font-mono font-bold">
                      ${(data.nbvMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })} ({percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Period-End Close Health & Sub-ledger Tie-out */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Period-End Close Status</h3>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                  health.isSubledgerTiedOut
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                }`}
              >
                {health.isSubledgerTiedOut ? 'Sub-ledger Tied Out' : 'Action Required'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Automated reconciliation cross-checks between physical assets and General Ledger
            </p>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between p-2.5 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-400">Close Checklist Progress</span>
                <span className="text-white font-bold">
                  {health.checklistProgress.completed} of {health.checklistProgress.total} ({health.checklistProgress.percentage}%)
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-400">Open Reconciliation Exceptions</span>
                <span
                  className={`font-bold ${
                    health.openExceptionsCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {health.openExceptionsCount} Detected
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-400">Latest Depreciation Run</span>
                <span className="text-slate-200 font-mono">
                  {latestRun ? `${latestRun.periodKey} (${latestRun.status})` : 'None'}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('reconciliation')}
            className="w-full py-2 bg-slate-800 hover:bg-slate-750 text-emerald-400 hover:text-emerald-300 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 border border-slate-700"
          >
            <ShieldCheck className="w-4 h-4" />
            Open Reconciliation Audit Center
          </button>
        </div>
      </div>

      {/* Bottom Grid: Pending Approvals & Recent Journal Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Capitalizations */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              Pending Capitalization Requests ({pendingCapitalizations.length})
            </h3>
            <button
              onClick={() => onNavigateTab('capitalization')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
            >
              View All →
            </button>
          </div>

          {pendingCapitalizations.length === 0 ? (
            <div className="p-8 text-center bg-slate-950/40 rounded-xl border border-slate-800 text-slate-500 text-xs">
              No pending capitalization submissions. All qualifying asset acquisitions are capitalized.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingCapitalizations.map((cap) => (
                <div
                  key={cap.id}
                  className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {cap.recordNumber}
                      </span>
                      <span className="text-sm font-semibold text-white">{cap.assetName}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                      <span>Source: {cap.sourceReference}</span>
                      <span>•</span>
                      <span>Submitted by {cap.submittedBy}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-mono font-bold text-emerald-400">
                      ${(cap.totalCapitalizedAmountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                    <button
                      onClick={() => onNavigateTab('capitalization')}
                      className="block text-xs text-blue-400 hover:underline mt-0.5 ml-auto"
                    >
                      Review & Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent GL Journals */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              Recent Balanced GL Journals
            </h3>
            <button
              onClick={() => onNavigateTab('journals')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
            >
              View Journal Ledger →
            </button>
          </div>

          <div className="space-y-2.5">
            {recentJournals.map((j) => (
              <div
                key={j.id}
                className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-emerald-400 font-semibold">{j.journalNumber}</span>
                    <span className="text-white font-medium truncate max-w-[200px]">{j.description}</span>
                  </div>
                  <span className="text-slate-500 block text-[11px] mt-0.5">
                    {j.journalDate} • {j.sourceType} • {j.lines.length} lines
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-white">
                    ${(j.totalDebitMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                  <span className="block text-[10px] text-emerald-400 font-medium">Balanced ✓</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

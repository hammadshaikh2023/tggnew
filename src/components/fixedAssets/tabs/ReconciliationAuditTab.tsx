import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Clock,
  ArrowRight,
  Building,
  Layers,
  FileText,
  DollarSign,
  CheckSquare,
} from 'lucide-react';
import {
  ReconciliationException,
  PeriodEndChecklistItem,
} from '../../../types/fixedAssetAccounting';
import { assetReconciliationService } from '../../../services/fixedAssetAccounting/assetReconciliationService';
import { UserSession } from '../../../types/auth';

interface ReconciliationAuditTabProps {
  session: UserSession;
  selectedCampusId: string;
  onNavigateTab: (tabKey: string) => void;
  onSuccess: () => void;
}

export const ReconciliationAuditTab: React.FC<ReconciliationAuditTabProps> = ({
  session,
  selectedCampusId,
  onNavigateTab,
  onSuccess,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{
    scanCompletedAt: string;
    newExceptionsFound: number;
    openExceptionsCount: number;
    isBalanced: boolean;
  } | null>(null);

  const exceptions = assetReconciliationService.getExceptions();
  const openExceptions = exceptions.filter((e) => e.status === 'OPEN');
  const checklist = assetReconciliationService.getChecklist();
  const health = assetReconciliationService.getHealthSummary(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  const handleRunScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const res = assetReconciliationService.runReconciliationScan(
        session.organizationId,
        selectedCampusId === 'all' ? undefined : selectedCampusId
      );
      setScanResult(res);
      setIsScanning(false);
      onSuccess();
    }, 600);
  };

  const handleResolveException = (id: string) => {
    assetReconciliationService.resolveException(id, session.fullName);
    onSuccess();
  };

  const handleToggleChecklistStep = (item: PeriodEndChecklistItem) => {
    const nextStatus = item.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';
    assetReconciliationService.updateChecklistItem(item.stepNumber, nextStatus, session.fullName);
    onSuccess();
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Reconciliation & Period-End Close Audit Center</h2>
          <p className="text-xs text-slate-400">
            Real-time data integrity audits between operational asset registers and General Ledger accounts
          </p>
        </div>

        <button
          onClick={handleRunScan}
          disabled={isScanning}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? 'Running Audit Scan...' : 'Execute Live Reconciliation Scan'}
        </button>
      </div>

      {/* Health Overview Banner */}
      <div
        className={`p-5 rounded-2xl border flex items-center justify-between flex-wrap gap-4 ${
          health.isSubledgerTiedOut
            ? 'bg-emerald-500/10 border-emerald-500/20'
            : 'bg-amber-500/10 border-amber-500/20'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`p-3 rounded-xl border ${
              health.isSubledgerTiedOut
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
            }`}
          >
            {health.isSubledgerTiedOut ? (
              <ShieldCheck className="w-6 h-6" />
            ) : (
              <AlertTriangle className="w-6 h-6" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              {health.isSubledgerTiedOut
                ? 'Fixed Asset Sub-ledger Reconciled & Tied Out'
                : 'Reconciliation Discrepancies Require Attention'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {openExceptions.length === 0
                ? 'All physical assets, capitalization journals, and depreciation schedules balance with GL balances.'
                : `${openExceptions.length} active exceptions detected across operational assets and financial ledgers.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div>
            <span className="text-slate-400 block text-[11px]">Open Exceptions</span>
            <span
              className={`text-base font-bold ${
                openExceptions.length > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {openExceptions.length}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Checklist Progress</span>
            <span className="text-base font-bold text-white">
              {health.checklistProgress.percentage}%
            </span>
          </div>
        </div>
      </div>

      {scanResult && (
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between text-xs text-slate-300">
          <span>
            Audit Scan completed at <strong>{new Date(scanResult.scanCompletedAt).toLocaleTimeString()}</strong>.
            Found <strong>{scanResult.newExceptionsFound}</strong> new anomalies.
          </span>
          <span className="text-emerald-400 font-semibold font-mono">Verified Sub-Ledger Integrity</span>
        </div>
      )}

      {/* Two Column Layout: Open Exceptions & Period-End Close Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Open Reconciliation Exceptions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Audit Exceptions & Discrepancies ({openExceptions.length})
            </h3>
            <span className="text-xs text-slate-400">Auto-detected anomalies</span>
          </div>

          {openExceptions.length === 0 ? (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
              Zero open reconciliation exceptions. Operational asset register matches financial profiles.
            </div>
          ) : (
            <div className="space-y-3">
              {openExceptions.map((exc) => (
                <div
                  key={exc.id}
                  className="p-4 bg-slate-900 border border-slate-800 rounded-2xl hover:border-slate-700 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                            exc.severity === 'CRITICAL'
                              ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {exc.severity}
                        </span>
                        <span className="text-xs font-mono text-slate-400">{exc.entityNumber}</span>
                      </div>
                      <h4 className="text-sm font-bold text-white mt-1">{exc.title}</h4>
                      <p className="text-xs text-slate-300 mt-1">{exc.description}</p>
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-950/60 rounded-xl border border-slate-850 text-xs text-slate-400 flex items-center justify-between">
                    <div>
                      <span className="text-slate-500 font-medium">Suggested Action: </span>
                      <span>{exc.suggestedAction}</span>
                    </div>
                    <button
                      onClick={() => handleResolveException(exc.id)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg text-xs font-semibold transition-colors shrink-0 ml-2"
                    >
                      Mark Resolved ✓
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Period-End Close Checklist */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              Fiscal Period-End Close Checklist
            </h3>
            <span className="text-xs text-slate-400">
              {health.checklistProgress.completed} of {health.checklistProgress.total} completed
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl divide-y divide-slate-800 overflow-hidden shadow-xl">
            {checklist.map((item) => (
              <div
                key={item.stepNumber}
                className="p-4 hover:bg-slate-850/50 transition-colors flex items-start gap-3.5"
              >
                <button
                  onClick={() => handleToggleChecklistStep(item)}
                  className={`mt-0.5 p-1 rounded-lg border transition-colors ${
                    item.status === 'COMPLETED'
                      ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">
                      Step {item.stepNumber}: {item.title}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                        item.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : item.status === 'IN_PROGRESS'
                          ? 'bg-blue-500/10 text-blue-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{item.description}</p>
                  {item.notes && (
                    <span className="text-[11px] text-slate-500 block mt-1 italic">
                      Note: {item.notes}
                    </span>
                  )}
                  {item.completedByName && (
                    <span className="text-[10px] text-emerald-400/80 block mt-0.5">
                      Completed by {item.completedByName} ({new Date(item.completedAt || '').toLocaleDateString()})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

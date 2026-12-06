import React from 'react';
import { X, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import { operationsAnalyticsService } from '../../../services/operations/operationsAnalyticsService';

interface AssetInventoryDataQualityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResolved?: () => void;
}

export const AssetInventoryDataQualityModal: React.FC<AssetInventoryDataQualityModalProps> = ({
  isOpen,
  onClose,
  onResolved,
}) => {
  const issues = operationsAnalyticsService.getDataQualityIssues();

  if (!isOpen) return null;

  const handleResolve = (id: string) => {
    operationsAnalyticsService.resolveDataQualityIssue(id);
    onResolved?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Asset & Inventory Data Quality Engine</h2>
              <p className="text-xs text-slate-500">
                Automated diagnostics for serial collisions, missing units, and orphaned records
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
          {issues.length === 0 ? (
            <div className="p-8 text-center text-slate-400 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">Zero Data Quality Issues Detected</p>
              <p className="text-xs text-slate-500">
                All school asset tags, serial numbers, locations, and inventory balances are healthy.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {issues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    issue.severity === 'ERROR'
                      ? 'bg-rose-50/60 border-rose-200'
                      : 'bg-amber-50/60 border-amber-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                          issue.severity === 'ERROR'
                            ? 'bg-rose-200 text-rose-800'
                            : 'bg-amber-200 text-amber-800'
                        }`}
                      >
                        {issue.domain} · {issue.issueType.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800">
                        {issue.recordIdentifier}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium">{issue.description}</p>
                    <p className="text-[11px] text-slate-500">Suggested Action: {issue.suggestedAction}</p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {issue.status === 'RESOLVED' ? (
                      <span className="text-xs font-semibold text-emerald-600 bg-emerald-100 px-3 py-1.5 rounded-xl flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Resolved
                      </span>
                    ) : (
                      <button
                        onClick={() => handleResolve(issue.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors"
                      >
                        Mark Reviewed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

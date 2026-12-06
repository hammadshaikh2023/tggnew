import React, { useState } from 'react';
import { X, ShieldAlert, CheckCircle2, RotateCw, AlertTriangle, ChevronRight } from 'lucide-react';
import { ProcurementDataQualityIssue } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { procurementDataQualityService } from '../../../services/procurement/procurementDataQualityService';

interface ProcurementDataQualityModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: any) => void;
}

export const ProcurementDataQualityModal: React.FC<ProcurementDataQualityModalProps> = ({
  session,
  isOpen,
  onClose,
  onNavigateTab,
}) => {
  const [issues, setIssues] = useState<ProcurementDataQualityIssue[]>(() =>
    procurementDataQualityService.getIssues()
  );
  const [isAuditing, setIsAuditing] = useState(false);

  if (!isOpen) return null;

  const handleRunAudit = () => {
    setIsAuditing(true);
    setTimeout(() => {
      const results = procurementDataQualityService.runAudit(session);
      setIssues([...results]);
      setIsAuditing(false);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-slate-200 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Procurement Data Quality Audit Engine</h2>
              <p className="text-xs text-slate-500">
                Automated detection of duplicate entities, orphan lines, unposted stock, and broken financial references
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleRunAudit}
              disabled={isAuditing}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isAuditing ? 'animate-spin' : ''}`} />
              Run Audit
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Issues List */}
        <div className="overflow-y-auto space-y-3 flex-1 pr-1 text-xs">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                issue.severity === 'ERROR'
                  ? 'border-rose-200 bg-rose-50/20'
                  : 'border-amber-200 bg-amber-50/20'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    issue.severity === 'ERROR' ? 'text-rose-600' : 'text-amber-600'
                  }`}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{issue.issueType.replace(/_/g, ' ')}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                        issue.severity === 'ERROR'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {issue.severity}
                    </span>
                    <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1 rounded">
                      Domain: {issue.domain}
                    </span>
                    <span className="font-mono text-[10px] text-indigo-700 font-bold">
                      {issue.recordIdentifier}
                    </span>
                  </div>

                  <p className="text-slate-700 mt-1">{issue.description}</p>
                  <p className="text-slate-500 mt-0.5 font-medium">
                    <strong>Suggested Action:</strong> {issue.suggestedAction}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  onClose();
                  if (issue.domain === 'VENDOR') onNavigateTab('vendors');
                  else if (issue.domain === 'REQUISITION') onNavigateTab('requisitions');
                  else if (issue.domain === 'PO') onNavigateTab('orders');
                  else if (issue.domain === 'GOODS_RECEIPT') onNavigateTab('receiving');
                  else if (issue.domain === 'FINANCE') onNavigateTab('three-way-match');
                }}
                className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-white border border-slate-200 rounded-lg shrink-0 flex items-center gap-0.5"
              >
                Inspect <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {issues.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <div className="font-bold text-slate-700">All Procurement Master Records Clean</div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                No duplicate vendor identities, orphan lines, or unposted goods receipts detected.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Wrench,
  Search,
} from 'lucide-react';
import { FrontOfficeDataQualityIssue } from '../../../types/frontOffice';
import { frontOfficeDataQualityService } from '../../../services/frontOffice/frontOfficeDataQualityService';
import { UserSession } from '../../../types/auth';

interface FrontOfficeDataQualityTabProps {
  session: UserSession;
}

export const FrontOfficeDataQualityTab: React.FC<FrontOfficeDataQualityTabProps> = ({ session }) => {
  const organizationId = session.organizationId;
  const [issues, setIssues] = useState<FrontOfficeDataQualityIssue[]>(() =>
    frontOfficeDataQualityService.getIssues(organizationId)
  );
  const [isScanning, setIsScanning] = useState(false);

  const handleRunScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const refreshed = frontOfficeDataQualityService.getIssues(organizationId);
      setIssues([...refreshed]);
      setIsScanning(false);
    }, 400);
  };

  const handleResolve = (issueId: string) => {
    const success = frontOfficeDataQualityService.resolveIssue(issueId, session);
    if (success) {
      setIssues(frontOfficeDataQualityService.getIssues(organizationId));
    }
  };

  const criticalCount = issues.filter((i) => i.severity === 'CRITICAL').length;
  const warningCount = issues.filter((i) => i.severity === 'WARNING').length;
  const infoCount = issues.filter((i) => i.severity === 'INFO').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Front Office Data Quality & Access Integrity</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated perimeter anomaly detector, unreturned badge reconciler, and orphan visitor log auditing
          </p>
        </div>

        <button
          onClick={handleRunScan}
          disabled={isScanning}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-sm self-start sm:self-auto"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? 'Auditing Database...' : 'Run Integrity Scan'}
        </button>
      </div>

      {/* KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Anomalies
          </span>
          <div className="text-xl font-black text-slate-900 mt-0.5">{issues.length}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Critical Issues
          </span>
          <div className="text-xl font-black text-rose-700 mt-0.5">{criticalCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Warnings
          </span>
          <div className="text-xl font-black text-amber-600 mt-0.5">{warningCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            System Integrity
          </span>
          <div className="text-xl font-black text-emerald-700 mt-0.5">
            {issues.length === 0 ? '100%' : `${Math.max(70, 100 - issues.length * 6)}%`}
          </div>
        </div>
      </div>

      {/* Issues List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden divide-y divide-slate-200">
        {issues.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Perimeter Registry Perfectly Synchronized</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              All active physical badges, student gate release passes, visitor logs, and duty guard entries are consistent with no detected orphaned or duplicate records.
            </p>
          </div>
        ) : (
          issues.map((issue) => {
            const isCrit = issue.severity === 'CRITICAL';
            const isWarn = issue.severity === 'WARNING';

            return (
              <div key={issue.id} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isCrit
                          ? 'bg-rose-100 text-rose-700'
                          : isWarn
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isCrit ? (
                        <AlertTriangle className="w-5 h-5" />
                      ) : isWarn ? (
                        <AlertTriangle className="w-5 h-5" />
                      ) : (
                        <Info className="w-5 h-5" />
                      )}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{issue.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isCrit
                              ? 'bg-rose-100 text-rose-800'
                              : isWarn
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {issue.severity}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {issue.issueType}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{issue.description}</p>

                      <div className="text-xs text-emerald-800 font-semibold bg-emerald-50/80 p-2 rounded-lg border border-emerald-100 mt-2">
                        Suggested Action: {issue.suggestedAction}
                      </div>

                      <div className="text-[10px] text-slate-400 font-mono pt-1">
                        Detected: {new Date(issue.detectedAt).toLocaleString()} • Ref:{' '}
                        {issue.entityNumber || issue.entityId}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleResolve(issue.id)}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm shrink-0 self-end md:self-auto"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    Auto-Repair Issue
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

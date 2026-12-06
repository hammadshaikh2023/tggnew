import React, { useState } from 'react';
import {
  TrendingUp,
  Clock,
  DollarSign,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  BarChart3,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { maintenanceAnalyticsService, MaintenanceDashboardKpis } from '../../../services/maintenance/maintenanceAnalyticsService';
import { MaintenanceDataQualityIssue } from '../../../types/maintenance';
import { UserSession } from '../../../types/auth';

interface MaintenanceAnalyticsTabProps {
  session?: UserSession | null;
}

export const MaintenanceAnalyticsTab: React.FC<MaintenanceAnalyticsTabProps> = ({ session }) => {
  const [kpis, setKpis] = useState<MaintenanceDashboardKpis>(() =>
    maintenanceAnalyticsService.getDashboardKpis(session?.organizationId, session?.campusId)
  );
  const [categories, setCategories] = useState(() =>
    maintenanceAnalyticsService.getCategoryBreakdown(session?.organizationId, session?.campusId)
  );
  const [dqIssues, setDqIssues] = useState<MaintenanceDataQualityIssue[]>(() =>
    maintenanceAnalyticsService.getDataQualityIssues(session?.organizationId)
  );
  const [isScanning, setIsScanning] = useState(false);

  const handleScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const issues = maintenanceAnalyticsService.runDataQualityScan(session?.organizationId);
      setDqIssues(issues);
      setIsScanning(false);
    }, 600);
  };

  const handleRectify = (id: string) => {
    const note = prompt('Enter resolution notes for this audit issue:');
    if (!note) return;
    try {
      maintenanceAnalyticsService.rectifyIssue(id, note);
      setDqIssues(maintenanceAnalyticsService.getDataQualityIssues(session?.organizationId));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const formatMoney = (cents: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };

  return (
    <div className="space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Mean Time to Repair</span>
            <Clock className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.mttrHours} hours</div>
          <p className="text-xs text-slate-500 mt-1">Average corrective turnaround</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">SLA Met Compliance</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.slaComplianceRate}%</div>
          <p className="text-xs text-slate-500 mt-1">Completed within deadline</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Recorded Downtime</span>
            <ShieldAlert className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.activeDowntimeHours} hours</div>
          <p className="text-xs text-slate-500 mt-1">Equipment and room offline</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">YTD Maintenance Cost Ref</span>
            <DollarSign className="w-5 h-5 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{formatMoney(kpis.totalCostReferenceYtd)}</div>
          <p className="text-xs text-slate-500 mt-1">Labor + Parts + Vendor services</p>
        </div>
      </div>

      {/* Category Cost Analysis & Preventive Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Cost & Volume by Discipline</h3>
            <p className="text-xs text-slate-500">Breakdown across facilities categories</p>
          </div>

          <div className="space-y-3">
            {categories.map((c) => (
              <div key={c.category} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-800">
                  <span>{c.category}</span>
                  <span className="font-mono">{formatMoney(c.costMinor)} ({c.count} WOs)</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(8, (c.costMinor / (kpis.totalCostReferenceYtd || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Maintenance Model: PM vs Corrective */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Maintenance Strategy Mix</h3>
            <p className="text-xs text-slate-500">Preventive Maintenance vs Corrective Break-Fix</p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-purple-900">Preventive Scheduled:</span>
              <span className="font-bold text-purple-900">{kpis.preventiveRatio}%</span>
            </div>
            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex">
              <div style={{ width: `${kpis.preventiveRatio}%` }} className="bg-purple-600 h-full" />
              <div style={{ width: `${100 - kpis.preventiveRatio}%` }} className="bg-blue-500 h-full" />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-blue-900">Corrective Break-Fix:</span>
              <span className="font-bold text-blue-900">{100 - kpis.preventiveRatio}%</span>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Industry best practice for educational campuses recommends maintaining above a 60% preventive maintenance ratio to prevent unexpected classroom disruptions.
          </p>
        </div>
      </div>

      {/* Data Quality Scanner & Rectification Center */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Maintenance Data Integrity & Audit Verification
            </h3>
            <p className="text-xs text-slate-500">
              Scans for incomplete work orders, parts consumption anomalies, and orphaned asset records
            </p>
          </div>

          <button
            onClick={handleScan}
            disabled={isScanning}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-2 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning ? 'Running Scan...' : 'Run Audit Scan'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Rule / Code</th>
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">Entity #</th>
                <th className="py-2.5 px-3">Issue Description</th>
                <th className="py-2.5 px-3">Suggested Remediation</th>
                <th className="py-2.5 px-3 text-right">Status / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dqIssues.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-slate-400">
                    No data quality discrepancies detected. All maintenance records meet audit standards.
                  </td>
                </tr>
              ) : (
                dqIssues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{issue.ruleCode}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        issue.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {issue.severity}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{issue.entityNumber}</td>
                    <td className="py-2.5 px-3 text-slate-700">{issue.description}</td>
                    <td className="py-2.5 px-3 text-slate-500 text-[11px]">{issue.suggestedAction}</td>
                    <td className="py-2.5 px-3 text-right">
                      {issue.rectified ? (
                        <span className="text-emerald-700 font-semibold flex items-center justify-end gap-1 text-[11px]">
                          <Check className="w-3.5 h-3.5" /> Rectified
                        </span>
                      ) : (
                        <button
                          onClick={() => handleRectify(issue.id)}
                          className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg text-[11px] font-semibold transition-colors"
                        >
                          Rectify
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

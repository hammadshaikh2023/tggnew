import React, { useState, useEffect } from 'react';
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Search,
  Filter,
  RefreshCw,
  XCircle,
  FileCheck2,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { StudentHealthAlert, HealthDataQualityIssue } from '../../types/health';

interface StudentHealthAlertCenterProps {
  session: UserSession | null;
  campusId?: string;
  onNavigateTab?: (tabId: string) => void;
}

export const StudentHealthAlertCenter: React.FC<StudentHealthAlertCenterProps> = ({
  session,
  campusId,
  onNavigateTab,
}) => {
  const [alerts, setAlerts] = useState<StudentHealthAlert[]>([]);
  const [dqIssues, setDqIssues] = useState<HealthDataQualityIssue[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'alerts' | 'diagnostics'>('alerts');
  const [searchQuery, setSearchQuery] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  const loadData = () => {
    setAlerts(studentHealthService.getHealthAlerts({ campusId }));
    setDqIssues(studentHealthService.scanHealthDataIntegrity(session?.organizationId, campusId));
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, [campusId]);

  const handleResolveAlert = (id: string) => {
    studentHealthService.resolveAlert(id, session);
    loadData();
  };

  const handleRunScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      loadData();
      setIsScanning(false);
    }, 400);
  };

  const filteredAlerts = alerts.filter((a) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        a.studentName.toLowerCase().includes(q) ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredIssues = dqIssues.filter((i) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        i.studentName.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-600" />
            Student Health Alert Center & Data Quality Engine
          </h3>
          <p className="text-xs text-slate-500">
            Real-time critical safety flags, medication authorization expiries, clinic follow-ups, and orphaned records
          </p>
        </div>

        <button
          onClick={handleRunScan}
          disabled={isScanning}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          Run Health Integrity Scan
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('alerts')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeSubTab === 'alerts'
              ? 'bg-amber-100 text-amber-900'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Active Health Alerts ({alerts.filter((a) => !a.isResolved).length})
        </button>
        <button
          onClick={() => setActiveSubTab('diagnostics')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeSubTab === 'diagnostics'
              ? 'bg-blue-100 text-blue-900'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          Health Data Quality Issues ({dqIssues.length})
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter alerts and diagnostics..."
          className="w-full text-xs pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900"
        />
      </div>

      {activeSubTab === 'alerts' ? (
        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
              All health alerts are currently resolved.
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`bg-white rounded-2xl border p-4 shadow-xs transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  alert.severity === 'CRITICAL'
                    ? 'border-rose-200 bg-rose-50/20'
                    : alert.severity === 'HIGH'
                    ? 'border-amber-200 bg-amber-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800'
                          : alert.severity === 'HIGH'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span className="font-mono text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                      {alert.alertType.replace(/_/g, ' ')}
                    </span>
                    <span className="font-bold text-slate-900 text-xs">{alert.studentName}</span>
                    <span className="text-[11px] text-slate-400">({alert.classSection})</span>
                  </div>

                  <h4 className="font-bold text-slate-900 text-xs">{alert.title}</h4>
                  <p className="text-xs text-slate-600">{alert.description}</p>
                  <p className="text-[11px] text-blue-700 font-semibold">
                    Action: {alert.actionRequired}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!alert.isResolved ? (
                    <button
                      onClick={() => handleResolveAlert(alert.id)}
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs transition cursor-pointer"
                    >
                      Resolve Alert
                    </button>
                  ) : (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                      Resolved
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredIssues.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
              Integrity verification complete. 0 data anomalies, orphaned records, or missing contacts.
            </div>
          ) : (
            filteredIssues.map((issue) => (
              <div
                key={issue.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                      {issue.code}
                    </span>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                        issue.severity === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {issue.severity}
                    </span>
                    <h4 className="font-bold text-slate-900 text-xs">{issue.title}</h4>
                    <span className="text-slate-500 text-xs">({issue.studentName})</span>
                  </div>
                  <p className="text-xs text-slate-600">{issue.description}</p>
                  <p className="text-[11px] text-blue-700 font-semibold">
                    Suggested Action: {issue.suggestedAction}
                  </p>
                </div>

                <div className="text-[11px] text-slate-400 font-mono">
                  Detected: {new Date(issue.detectedAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  ShieldAlert,
  ChevronRight,
} from 'lucide-react';
import { ProcurementAlert } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { procurementAlertService } from '../../../services/procurement/procurementAlertService';

interface ProcurementAlertCenterProps {
  session?: UserSession | null;
  onNavigateTab: (tab: any) => void;
}

export const ProcurementAlertCenter: React.FC<ProcurementAlertCenterProps> = ({
  session,
  onNavigateTab,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  const [alerts, setAlerts] = useState<ProcurementAlert[]>(() =>
    procurementAlertService.getAllAlerts()
  );

  const filtered = alerts.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    if (severityFilter && a.severity !== severityFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.message.toLowerCase().includes(q) ||
        (a.referenceNumber && a.referenceNumber.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleResolve = (id: string) => {
    try {
      procurementAlertService.resolveAlert(id, session);
      setAlerts(procurementAlertService.getAllAlerts());
    } catch (err: any) {
      alert(err.message || 'Error resolving alert');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Procurement Alert & Compliance Center</h2>
            <p className="text-xs text-slate-500">
              Factual operational exceptions: pending requisitions, overdue deliveries, expiring vendor licenses, and matching variances.
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xl font-bold text-slate-900">{alerts.filter((a) => a.status === 'OPEN').length}</span>
          <span className="text-xs text-slate-400 block">Open Actionable Alerts</span>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search alert title, message, reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="WARNING">Warning</option>
            <option value="INFO">Info</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>
      </div>

      {/* Alert Cards List */}
      <div className="space-y-3">
        {filtered.map((alert) => (
          <div
            key={alert.id}
            className={`bg-white rounded-xl border p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
              alert.severity === 'CRITICAL'
                ? 'border-rose-200 bg-rose-50/10'
                : alert.severity === 'WARNING'
                ? 'border-amber-200 bg-amber-50/10'
                : 'border-slate-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  alert.severity === 'CRITICAL'
                    ? 'bg-rose-100 text-rose-700'
                    : alert.severity === 'WARNING'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-sky-100 text-sky-700'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-900 text-xs">{alert.title}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      alert.severity === 'CRITICAL'
                        ? 'bg-rose-100 text-rose-800'
                        : alert.severity === 'WARNING'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {alert.severity}
                  </span>
                  <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                    {alert.category}
                  </span>
                  {alert.referenceNumber && (
                    <span className="text-[10px] font-mono text-indigo-700 font-bold">
                      Ref: {alert.referenceNumber}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 mt-1">{alert.message}</p>
                <div className="text-[10px] text-slate-400 mt-1.5">
                  Logged: {new Date(alert.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {alert.status === 'OPEN' ? (
                <button
                  onClick={() => handleResolve(alert.id)}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                </button>
              ) : (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                  Resolved
                </span>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200 text-xs text-slate-400">
            No procurement alerts matching filters.
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle,
  Clock,
  Filter,
  ArrowRight,
  Briefcase,
  Wrench,
} from 'lucide-react';
import { MaintenanceAlert, MaintenanceAlertSeverity } from '../../../types/maintenance';
import { maintenanceAlertService } from '../../../services/maintenance/maintenanceAlertService';
import { UserSession } from '../../../types/auth';

interface MaintenanceAlertCenterTabProps {
  alerts: MaintenanceAlert[];
  onRefresh: () => void;
  session?: UserSession | null;
}

export const MaintenanceAlertCenterTab: React.FC<MaintenanceAlertCenterTabProps> = ({
  alerts,
  onRefresh,
  session,
}) => {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [showResolved, setShowResolved] = useState(false);

  const filtered = alerts.filter((a) => {
    if (!showResolved && a.isResolved) return false;
    if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
    return true;
  });

  const handleResolve = (id: string) => {
    try {
      maintenanceAlertService.resolveAlert(id, session?.fullName || 'Facilities Staff');
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getSeverityBadge = (s: MaintenanceAlertSeverity) => {
    switch (s) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'HIGH':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'MEDIUM':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Maintenance & Facilities Alert Center</h2>
            <p className="text-xs text-slate-500">Live operational exception stream and SLA monitor</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="text-xs px-3 py-1.5 border border-slate-300 rounded-xl"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Only</option>
            <option value="HIGH">High Only</option>
            <option value="MEDIUM">Medium Only</option>
          </select>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4"
            />
            Show Resolved
          </label>
        </div>
      </div>

      {/* Alerts Stream */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
            No active alerts matching current filters. All facilities systems operating within nominal parameters.
          </div>
        ) : (
          filtered.map((alert) => (
            <div
              key={alert.id}
              className={`bg-white border rounded-2xl p-4 shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                alert.severity === 'CRITICAL' ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-xl shrink-0 ${
                  alert.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-600' :
                  alert.severity === 'HIGH' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                }`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getSeverityBadge(alert.severity)}`}>
                      {alert.severity}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-700">{alert.entityNumber}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900">{alert.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{alert.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{alert.campusName}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {!alert.isResolved ? (
                  <button
                    onClick={() => handleResolve(alert.id)}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    Resolve Alert
                  </button>
                ) : (
                  <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    Resolved by {alert.resolvedBy}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

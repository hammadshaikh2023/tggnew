import React, { useState } from 'react';
import {
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Filter,
} from 'lucide-react';
import { operationsAnalyticsService } from '../../../services/operations/operationsAnalyticsService';
import { OperationsAlert, OperationsAlertCategory } from '../../../types/assetInventory';
import { UserSession } from '../../../types/auth';

interface OperationsAlertCenterProps {
  session?: UserSession | null;
}

export const OperationsAlertCenter: React.FC<OperationsAlertCenterProps> = ({ session }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('OPEN');
  const [resolveNote, setResolveNote] = useState('');
  const [resolvingAlertId, setResolvingAlertId] = useState<string | null>(null);

  const alerts = operationsAnalyticsService.getAlerts({
    campusId: session?.campusId,
    category: selectedCategory || undefined,
    status: selectedStatus || undefined,
  });

  const handleAcknowledge = (id: string) => {
    operationsAnalyticsService.acknowledgeAlert(id, session);
  };

  const handleResolve = (id: string) => {
    operationsAnalyticsService.resolveAlert(id, resolveNote.trim() || 'Resolved by operations staff', session);
    setResolvingAlertId(null);
    setResolveNote('');
  };

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-slate-700">Filter By Category:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-slate-200 p-2 bg-white"
          >
            <option value="">All Alert Categories</option>
            <option value="STOCK">Stock Reorder & Critical</option>
            <option value="ASSET">Asset Status & Damage</option>
            <option value="WARRANTY">Warranty Expiration</option>
            <option value="VERIFICATION">Audit Discrepancies</option>
            <option value="STOCKTAKE">Stocktake Variance</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-700">Status:</span>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setSelectedStatus('OPEN')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                selectedStatus === 'OPEN' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Open
            </button>
            <button
              onClick={() => setSelectedStatus('ACKNOWLEDGED')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                selectedStatus === 'ACKNOWLEDGED' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Acknowledged
            </button>
            <button
              onClick={() => setSelectedStatus('RESOLVED')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                selectedStatus === 'RESOLVED' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Resolved
            </button>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No Operations Alerts Found</p>
            <p className="text-xs text-slate-500">
              There are no {selectedStatus.toLowerCase()} alerts in the selected category.
            </p>
          </div>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className={`bg-white p-5 rounded-2xl border transition-all shadow-xs space-y-3 ${
                alert.severity === 'CRITICAL'
                  ? 'border-rose-200 bg-rose-50/20'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                      alert.severity === 'CRITICAL'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {alert.severity} · {alert.category}
                  </span>
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{alert.title}</h4>
                </div>

                <span className="text-[11px] text-slate-400 font-mono">
                  {alert.createdAt.replace('T', ' ').substring(0, 16)}
                </span>
              </div>

              <p className="text-xs text-slate-700">{alert.message}</p>

              {resolvingAlertId === alert.id ? (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <label className="block font-semibold text-slate-700">Resolution Remarks</label>
                  <input
                    type="text"
                    value={resolveNote}
                    onChange={(e) => setResolveNote(e.target.value)}
                    placeholder="Action taken, purchase order reference, or technician update..."
                    className="w-full text-xs rounded-lg border border-slate-200 p-2 bg-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setResolvingAlertId(null)}
                      className="px-3 py-1 text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleResolve(alert.id)}
                      className="px-3 py-1 bg-emerald-700 text-white rounded-lg font-semibold hover:bg-emerald-800"
                    >
                      Confirm Resolution
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500 font-mono">
                    Status: <strong className="text-slate-800">{alert.status}</strong>
                    {alert.resolutionNotes && ` · Notes: ${alert.resolutionNotes}`}
                  </span>

                  <div className="flex items-center gap-2">
                    {alert.status === 'OPEN' && (
                      <button
                        onClick={() => handleAcknowledge(alert.id)}
                        className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        Acknowledge
                      </button>
                    )}

                    {alert.status !== 'RESOLVED' && (
                      <button
                        onClick={() => setResolvingAlertId(alert.id)}
                        className="px-3 py-1 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Resolve Alert
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Admissions Operational Alert Center
 * Phase 16D: Real-time anomaly detection, capacity limits, SLA breaches, offer expirations & resolution workflow.
 */

import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Search,
  RefreshCw,
  Clock,
  Layers,
  Award,
  Sparkles,
  Check,
  X,
  FileText,
  User,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { AdmissionAlert, AlertCategory, AlertSeverity } from '../../../types/admissionsIntelligence';
import { admissionAlertService } from '../../../services/admissions/admissionAlertService';

interface AdmissionsAlertCenterProps {
  session: UserSession | null;
}

export const AdmissionsAlertCenter: React.FC<AdmissionsAlertCenterProps> = ({ session }) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const [selectedCampusId, setSelectedCampusId] = useState<string>(session?.campusId || 'all');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [resolvedFilter, setResolvedFilter] = useState<string>('UNRESOLVED');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Resolution Modal State
  const [selectedAlertForResolve, setSelectedAlertForResolve] = useState<AdmissionAlert | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const effectiveCampusId = selectedCampusId === 'all' ? undefined : selectedCampusId;

  const alerts = admissionAlertService.getAlerts({
    organizationId: orgId,
    campusId: effectiveCampusId,
    severity: severityFilter === 'ALL' ? undefined : (severityFilter as AlertSeverity),
    category: categoryFilter === 'ALL' ? undefined : (categoryFilter as AlertCategory),
    isResolved: resolvedFilter === 'ALL' ? undefined : resolvedFilter === 'RESOLVED',
    searchQuery: searchQuery || undefined,
  });

  const handleLiveScan = () => {
    admissionAlertService.runLiveScan(orgId, effectiveCampusId);
    setRefreshKey((p) => p + 1);
  };

  const handleAcknowledge = (alertId: string) => {
    admissionAlertService.acknowledgeAlert(alertId, session);
    setRefreshKey((p) => p + 1);
  };

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlertForResolve || !resolutionNotes.trim()) return;

    admissionAlertService.resolveAlert(selectedAlertForResolve.id, resolutionNotes, session);
    setSelectedAlertForResolve(null);
    setResolutionNotes('');
    setRefreshKey((p) => p + 1);
  };

  const criticalCount = alerts.filter((a) => a.severity === 'CRITICAL' && !a.isResolved).length;
  const warningCount = alerts.filter((a) => a.severity === 'WARNING' && !a.isResolved).length;
  const unresolvedCount = alerts.filter((a) => !a.isResolved).length;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-rose-950 via-slate-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-rose-900/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
                Phase 16D Anomaly & Health Monitor
              </span>
              <span className="text-xs text-rose-200">Operational Integrity</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight mt-1 text-white">
              Admissions Operational Alert & Anomaly Center
            </h1>
            <p className="text-sm text-slate-300 mt-0.5">
              Continuous validation of grade capacities, SLA deadlines, expiring offers, and missing enrollment conversions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLiveScan}
              className="flex items-center gap-1.5 bg-rose-800 hover:bg-rose-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm"
              title="Scan all applications and offerings for anomalies"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Run Live Integrity Scan</span>
            </button>
          </div>
        </div>

        {/* Status Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800">
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-[11px] font-medium text-slate-400 block">Unresolved Alerts</span>
            <span className="text-2xl font-black text-white font-mono mt-0.5 block">
              {unresolvedCount}
            </span>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-[11px] font-medium text-rose-400 block">Critical Attention</span>
            <span className="text-2xl font-black text-rose-400 font-mono mt-0.5 block">
              {criticalCount}
            </span>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-[11px] font-medium text-amber-400 block">Operational Warnings</span>
            <span className="text-2xl font-black text-amber-300 font-mono mt-0.5 block">
              {warningCount}
            </span>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-[11px] font-medium text-emerald-400 block">Resolved / Addressed</span>
            <span className="text-2xl font-black text-emerald-300 font-mono mt-0.5 block">
              {alerts.filter((a) => a.isResolved).length}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 grow max-w-2xl">
          <div className="relative grow">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search alerts by title, entity, reason..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-rose-500"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-700"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Only</option>
            <option value="WARNING">Warning Only</option>
            <option value="INFO">Info Only</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-700"
          >
            <option value="ALL">All Categories</option>
            <option value="CAPACITY">Capacity (90%+ Limit)</option>
            <option value="SLA">SLA Turnaround</option>
            <option value="OFFER">Offer Expiration</option>
            <option value="ENROLLMENT">Enrollment Conversion</option>
            <option value="DATA_QUALITY">Data Quality</option>
          </select>

          <select
            value={resolvedFilter}
            onChange={(e) => setResolvedFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-700"
          >
            <option value="UNRESOLVED">Unresolved Only</option>
            <option value="RESOLVED">Resolved Only</option>
            <option value="ALL">All (Including History)</option>
          </select>
        </div>

        <span className="text-xs text-slate-500">
          Showing <strong>{alerts.length}</strong> operational alerts
        </span>
      </div>

      {/* Alerts Stream */}
      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-900">All Operational Systems Normal</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No active anomalies or capacity warnings detected across current admissions offerings and pipelines.
            </p>
          </div>
        ) : (
          alerts.map((alt) => {
            const sevColors: Record<AlertSeverity, { border: string; bg: string; text: string; badge: string }> = {
              CRITICAL: {
                border: 'border-rose-300',
                bg: 'bg-rose-50/50',
                text: 'text-rose-900',
                badge: 'bg-rose-100 text-rose-800 border-rose-300',
              },
              WARNING: {
                border: 'border-amber-300',
                bg: 'bg-amber-50/40',
                text: 'text-amber-900',
                badge: 'bg-amber-100 text-amber-800 border-amber-300',
              },
              INFO: {
                border: 'border-blue-200',
                bg: 'bg-blue-50/30',
                text: 'text-blue-900',
                badge: 'bg-blue-100 text-blue-800 border-blue-200',
              },
            };

            const styling = sevColors[alt.severity];

            return (
              <div
                key={alt.id}
                className={`p-4 rounded-2xl border ${styling.border} ${styling.bg} transition shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                <div className="space-y-1 grow">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${styling.badge}`}
                    >
                      {alt.severity}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-slate-500 bg-white/80 px-2 py-0.5 rounded-md border border-slate-200">
                      {alt.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      Ref: {alt.entityReference}
                    </span>
                    {alt.isResolved && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        Resolved
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{alt.title}</h3>
                  <p className="text-xs text-slate-600">{alt.reason}</p>

                  <div className="text-[11px] text-indigo-700 font-medium pt-1">
                    <strong>Recommended Action:</strong> {alt.actionRecommendation}
                  </div>

                  {alt.isResolved && alt.resolutionNotes && (
                    <div className="mt-2 p-2 bg-emerald-50/80 rounded-lg text-[10px] text-emerald-800 border border-emerald-200">
                      <strong>Resolution Notes:</strong> {alt.resolutionNotes} (by {alt.resolvedByUserName || 'Staff'})
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  {!alt.isAcknowledged && !alt.isResolved && (
                    <button
                      onClick={() => handleAcknowledge(alt.id)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 font-semibold text-slate-700 text-xs transition"
                    >
                      Acknowledge
                    </button>
                  )}

                  {!alt.isResolved && (
                    <button
                      onClick={() => {
                        setSelectedAlertForResolve(alt);
                        setResolutionNotes('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-white text-xs transition shadow-xs"
                    >
                      Resolve Alert
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Resolve Modal */}
      {selectedAlertForResolve && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Resolve Operational Alert
              </h2>
              <button
                onClick={() => setSelectedAlertForResolve(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResolve} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <strong className="text-slate-900 block">{selectedAlertForResolve.title}</strong>
                <p className="text-slate-600 text-[11px] mt-0.5">{selectedAlertForResolve.reason}</p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Resolution Action & Outcome Notes *
                </label>
                <textarea
                  rows={3}
                  required
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="e.g. Contacted parent, confirmed acceptance date extension; or verified uploaded certificate."
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedAlertForResolve(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-white shadow-sm"
                >
                  Confirm Resolution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

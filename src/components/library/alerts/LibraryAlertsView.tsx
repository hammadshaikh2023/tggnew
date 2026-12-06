/**
 * The Great Garden School OS - Library Operational Alerts & Threshold Configuration (Phase 14D)
 * Automated anomaly detection:
 * - Overdue spikes & fine accumulation
 * - Physical missing copy spikes & stocktake accuracy drops
 * - Digital resource license expiration alerts
 * - Reservation waitlist bottlenecks
 * - Damaged book maintenance backlogs
 * - Configurable operational trigger thresholds
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Sliders,
  RefreshCw,
  Clock,
  ShieldCheck,
  Building2,
  BookOpen,
  ArrowRight,
  Check,
  Info,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { libraryAlertService } from '../../../services/library/libraryAlertService';
import { LibraryOperationalAlert, LibraryAlertThresholds } from '../../../types/library';
import { UserSession } from '../../../types/auth';

interface LibraryAlertsViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const LibraryAlertsView: React.FC<LibraryAlertsViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [alerts, setAlerts] = useState<LibraryOperationalAlert[]>([]);
  const [thresholds, setThresholds] = useState<LibraryAlertThresholds>(
    libraryAlertService.getThresholds()
  );
  const [activeTab, setActiveTab] = useState<'FEED' | 'THRESHOLDS'>('FEED');
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ACTIVE');
  const [isScanning, setIsScanning] = useState(false);
  const [scanSummary, setScanSummary] = useState<string | null>(null);

  // Resolution modal state
  const [selectedAlert, setSelectedAlert] = useState<LibraryOperationalAlert | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);

  const loadAlerts = () => {
    const list = libraryAlertService.getAlerts(
      selectedBranchId !== 'ALL' ? selectedBranchId : undefined
    );
    setAlerts(list);
    setThresholds(libraryAlertService.getThresholds());
  };

  useEffect(() => {
    loadAlerts();
    const unsub = libraryAlertService.subscribe(loadAlerts);
    return () => unsub();
  }, [selectedBranchId]);

  // Run real-time scan
  const handleRunScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const newAlerts = libraryAlertService.runAnomalyScan();
      setScanSummary(
        `Anomaly scan completed: Evaluated loans, inventory, reservations, and licenses. ${newAlerts.length} total operational alerts active.`
      );
      setIsScanning(false);
      setTimeout(() => setScanSummary(null), 6000);
    }, 200);
  };

  // Acknowledge alert
  const handleAcknowledge = (alertId: string) => {
    libraryAlertService.acknowledgeAlert(alertId, session);
  };

  // Resolve alert
  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlert || !resolutionNotes.trim()) return;

    libraryAlertService.resolveAlert(selectedAlert.id, resolutionNotes.trim(), session);
    setIsResolveModalOpen(false);
    setSelectedAlert(null);
    setResolutionNotes('');
  };

  // Save thresholds
  const handleSaveThresholds = (e: React.FormEvent) => {
    e.preventDefault();
    libraryAlertService.updateThresholds(thresholds, session);
    alert('Operational alert thresholds updated and active.');
  };

  // Filtered alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (filterSeverity !== 'ALL' && a.severity !== filterSeverity) return false;
      if (filterStatus === 'ACTIVE' && (a.status === 'RESOLVED' || a.status === 'DISMISSED'))
        return false;
      if (filterStatus === 'RESOLVED' && a.status !== 'RESOLVED') return false;
      return true;
    });
  }, [alerts, filterSeverity, filterStatus]);

  const criticalCount = alerts.filter(
    (a) => a.severity === 'CRITICAL' && a.status !== 'RESOLVED'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Operational Anomalies & Real-Time Alerts
            </h2>
            {criticalCount > 0 && (
              <Badge variant="rose" size="xs">
                {criticalCount} Critical
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated monitoring for overdue spikes, inventory discrepancy thresholds, license expirations, and stack maintenance backlogs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleRunScan}
            disabled={isScanning}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-3 rounded-xl flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span>Run Anomaly Scan</span>
          </Button>

          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('FEED')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                activeTab === 'FEED' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Alerts Feed ({alerts.filter((a) => a.status !== 'RESOLVED').length})
            </button>
            <button
              onClick={() => setActiveTab('THRESHOLDS')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                activeTab === 'THRESHOLDS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Threshold Rules
            </button>
          </div>
        </div>
      </div>

      {scanSummary && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{scanSummary}</span>
        </div>
      )}

      {activeTab === 'FEED' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex items-center justify-between gap-4 bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-500 font-medium">Severity:</span>
              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <span className="text-slate-500 font-medium ml-2">Status:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium"
              >
                <option value="ACTIVE">Active & Acknowledged</option>
                <option value="RESOLVED">Resolved Only</option>
                <option value="ALL">Everything</option>
              </select>
            </div>

            <span className="text-slate-400 font-mono text-[11px]">
              {filteredAlerts.length} alerts matching
            </span>
          </div>

          {/* Alert Cards Feed */}
          <div className="space-y-3">
            {filteredAlerts.length === 0 ? (
              <Card className="p-8 text-center text-xs text-slate-400">
                No active operational alerts matching current filters. All library parameters are within threshold benchmarks.
              </Card>
            ) : (
              filteredAlerts.map((a) => (
                <div
                  key={a.id}
                  className={`p-4 rounded-xl border transition-all text-xs ${
                    a.status === 'RESOLVED'
                      ? 'bg-slate-50/70 border-slate-200 opacity-80'
                      : a.severity === 'CRITICAL'
                      ? 'bg-rose-50/40 border-rose-200'
                      : a.severity === 'HIGH'
                      ? 'bg-amber-50/40 border-amber-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={
                            a.severity === 'CRITICAL'
                              ? 'rose'
                              : a.severity === 'HIGH'
                              ? 'amber'
                              : 'slate'
                          }
                          size="xs"
                        >
                          {a.severity}
                        </Badge>
                        <span className="font-bold text-slate-900">{a.title}</span>
                        <span className="text-[11px] text-slate-400">
                          Facility: <strong>{a.branchName}</strong>
                        </span>
                      </div>
                      <p className="text-slate-600 mt-1">{a.description}</p>
                      {a.resolutionNotes && (
                        <p className="text-[11px] text-emerald-700 bg-emerald-50 p-2 rounded-lg border border-emerald-200 mt-2">
                          <strong>Resolution:</strong> {a.resolutionNotes} (by {a.resolvedByName} on{' '}
                          {a.resolvedAt?.split('T')[0]})
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      {a.status === 'NEW' && (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(a.id)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          Acknowledge
                        </button>
                      )}

                      {a.status !== 'RESOLVED' && (
                        <Button
                          onClick={() => {
                            setSelectedAlert(a);
                            setIsResolveModalOpen(true);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-1 px-3 rounded-lg"
                        >
                          Resolve Alert
                        </Button>
                      )}

                      {a.status === 'RESOLVED' && (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* THRESHOLDS CONFIGURATION */}
      {activeTab === 'THRESHOLDS' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              Automated Anomaly Threshold Parameters
            </CardTitle>
            <CardDescription className="text-xs">
              Define operational sensitivity triggers. The system scans active circulation and inventory data against these parameters.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveThresholds} className="space-y-4 text-xs max-w-xl">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  Overdue Loan Count Trigger (per facility)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={thresholds.overdueLoansCountTrigger}
                    onChange={(e) =>
                      setThresholds({
                        ...thresholds,
                        overdueLoansCountTrigger: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  />
                  <span className="text-slate-500">
                    overdue copies trigger high-priority overdue alert
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  Hold Reservation Bottleneck Queue Size
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={thresholds.reservationQueueBottleneckCount}
                    onChange={(e) =>
                      setThresholds({
                        ...thresholds,
                        reservationQueueBottleneckCount: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  />
                  <span className="text-slate-500">
                    patrons waiting on single title flags title acquisition request
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  Digital Resource License Expiration Notice (Days)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={7}
                    max={90}
                    value={thresholds.digitalLicenseExpiryDaysNotice}
                    onChange={(e) =>
                      setThresholds({
                        ...thresholds,
                        digitalLicenseExpiryDaysNotice: parseInt(e.target.value) || 7,
                      })
                    }
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  />
                  <span className="text-slate-500">
                    days prior to expiry triggers procurement renewal notice
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  Minimum Certified Stocktake Accuracy (%)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={70}
                    max={99}
                    value={thresholds.inventoryAccuracyMinimumPercent}
                    onChange={(e) =>
                      setThresholds({
                        ...thresholds,
                        inventoryAccuracyMinimumPercent: parseInt(e.target.value) || 85,
                      })
                    }
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  />
                  <span className="text-slate-500">
                    percent accuracy below which audit flags supervisory investigation
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">
                  Damaged Copy Maintenance Backlog Limit
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={thresholds.damagedCopiesMaintenanceLimit}
                    onChange={(e) =>
                      setThresholds({
                        ...thresholds,
                        damagedCopiesMaintenanceLimit: parseInt(e.target.value) || 5,
                      })
                    }
                    className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  />
                  <span className="text-slate-500">
                    copies needing repair before triggering binding workshop alert
                  </span>
                </div>
              </div>

              <div className="pt-3">
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-xl text-xs"
                >
                  Save & Apply Thresholds
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* RESOLVE ALERT MODAL */}
      {isResolveModalOpen && selectedAlert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Resolve Operational Alert
            </h3>
            <p className="text-slate-600">
              Resolving alert: <strong className="text-slate-900">{selectedAlert.title}</strong>
            </p>

            <form onSubmit={handleResolveSubmit} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Corrective Action / Resolution Note <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={3}
                  placeholder="e.g. Dispatched overdue notices via parent portal, transferred 2 additional copies to junior library..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsResolveModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl"
                >
                  Confirm Resolution
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * The Great Garden School OS - Attendance Sync Center & Offline Manager (Phase 8D)
 * Comprehensive synchronization hub featuring live connection metrics, queue inspector,
 * conflict review, offline roster caches manager, and edge failure testing workbench.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  AlertTriangle,
  Database,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  FileSpreadsheet,
  Download,
  Trash2,
  Play,
  RotateCcw,
  Sparkles,
  Sliders,
  ShieldAlert,
  Server,
  FileCheck,
  Smartphone,
  Eye,
  Info,
  Calendar,
  Users,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  SyncStateMetrics,
  SyncQueueOperation,
  SyncConflictRecord,
  CachedClassRoster,
  OfflineAuditEvent,
} from '../../types/attendanceOffline';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { syncQueueService } from '../../services/attendance/offline/syncQueueService';
import { networkStatusService } from '../../services/attendance/offline/networkStatusService';
import { offlineStorageEngine } from '../../services/attendance/offline/offlineStorageEngine';
import { offlineRosterCacheService } from '../../services/attendance/offline/offlineRosterCacheService';
import { classSectionService } from '../../services/academic/classSectionService';
import { academicYearService } from '../../services/academic/academicYearService';
import { AttendanceConflictModal } from './AttendanceConflictModal';

interface AttendanceSyncCenterTabProps {
  session: UserSession | null;
  onNavigateToMark?: (classId?: string, sectionId?: string, date?: string) => void;
}

export const AttendanceSyncCenterTab: React.FC<AttendanceSyncCenterTabProps> = ({
  session,
  onNavigateToMark,
}) => {
  const [metrics, setMetrics] = useState<SyncStateMetrics | null>(null);
  const [queueOperations, setQueueOperations] = useState<SyncQueueOperation[]>([]);
  const [conflicts, setConflicts] = useState<SyncConflictRecord[]>([]);
  const [cachedRosters, setCachedRosters] = useState<CachedClassRoster[]>([]);
  const [auditLogs, setAuditLogs] = useState<OfflineAuditEvent[]>([]);

  // Active view tab inside Sync Center
  const [activeSection, setActiveSection] = useState<
    'queue' | 'conflicts' | 'rosters' | 'audit' | 'simulation'
  >('queue');

  // Conflict modal state
  const [selectedConflict, setSelectedConflict] = useState<SyncConflictRecord | null>(null);
  const [isConflictModalOpen, setIsConflictModalOpen] = useState<boolean>(false);

  // Inspector modal for queue item payload
  const [inspectingOp, setInspectingOp] = useState<SyncQueueOperation | null>(null);

  // Manual Roster Caching selector state
  const [cacheCampusId, setCacheCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );
  const [cacheClassId, setCacheClassId] = useState<string>('cls_g10');
  const [cacheSectionId, setCacheSectionId] = useState<string>('sec_10a');
  const [isCachingRoster, setIsCachingRoster] = useState<boolean>(false);

  // Simulation settings local copy
  const [simConfig, setSimConfig] = useState(networkStatusService.getSimulationConfig());

  // Toast / Feedback
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const classes = useMemo(() => classSectionService.getClasses(), []);
  const sections = useMemo(() => {
    return classSectionService.getSections({ classId: cacheClassId, campusId: cacheCampusId });
  }, [cacheClassId, cacheCampusId]);

  useEffect(() => {
    if (sections.length > 0 && !sections.some((s) => s.id === cacheSectionId)) {
      setCacheSectionId(sections[0].id);
    }
  }, [sections, cacheSectionId]);

  // Load all initial state & subscribe to sync updates
  const refreshData = async () => {
    const orgId = session?.organizationId;
    const [m, q, c, r, a] = await Promise.all([
      syncQueueService.getSyncMetrics(),
      offlineStorageEngine.getQueueOperations(orgId),
      offlineStorageEngine.getConflicts(orgId),
      offlineRosterCacheService.getAllCachedRosters(orgId),
      offlineStorageEngine.getOfflineAuditLogs(orgId),
    ]);
    setMetrics(m);
    setQueueOperations(q);
    setConflicts(c);
    setCachedRosters(r);
    setAuditLogs(a);
    setSimConfig(networkStatusService.getSimulationConfig());
  };

  useEffect(() => {
    refreshData();

    const unsubSync = syncQueueService.subscribe(() => {
      refreshData();
    });

    const handleConflictUpdate = () => refreshData();
    window.addEventListener('tgg_sync_conflicts_updated', handleConflictUpdate);
    window.addEventListener('tgg_network_state_change', handleConflictUpdate);

    return () => {
      unsubSync();
      window.removeEventListener('tgg_sync_conflicts_updated', handleConflictUpdate);
      window.removeEventListener('tgg_network_state_change', handleConflictUpdate);
    };
  }, [session]);

  const handleTriggerSync = async () => {
    setFeedback(null);
    try {
      const res = await syncQueueService.syncNow();
      setFeedback({
        type: 'success',
        message: `Sync execution completed: ${res.syncedCount} records synced, ${res.conflictCount} conflicts flagged.`,
      });
      await refreshData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Sync failed.' });
    }
  };

  const handleRetryFailed = async () => {
    setFeedback(null);
    try {
      await syncQueueService.retryFailedOperations();
      setFeedback({ type: 'success', message: 'Failed operations reset and re-queued for sync.' });
      await refreshData();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Retry failed.' });
    }
  };

  const handleManualCacheRoster = async () => {
    try {
      setIsCachingRoster(true);
      const ayId = academicYearService.getCurrentAcademicYear()?.id || 'ay_2026_2027';
      const cached = await offlineRosterCacheService.cacheRoster(
        session?.organizationId || 'org_the_great_garden',
        cacheCampusId,
        ayId,
        cacheClassId,
        cacheSectionId
      );
      if (cached) {
        setFeedback({
          type: 'success',
          message: `Class roster for ${cached.className} - ${cached.sectionName} cached successfully (${cached.totalStudents} students).`,
        });
        await refreshData();
      } else {
        setFeedback({ type: 'error', message: 'Roster not found for the selected section.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to cache roster.' });
    } finally {
      setIsCachingRoster(false);
    }
  };

  const handlePurgeRoster = async (roster: CachedClassRoster) => {
    await offlineRosterCacheService.purgeCachedRoster(
      roster.organizationId,
      roster.campusId,
      roster.academicYearId,
      roster.classId,
      roster.sectionId
    );
    setFeedback({ type: 'success', message: `Purged offline cache for ${roster.className} - ${roster.sectionName}.` });
    await refreshData();
  };

  const handleDismissOp = async (opId: string) => {
    await syncQueueService.dismissOperation(opId);
    setFeedback({ type: 'success', message: 'Operation removed from queue.' });
    await refreshData();
  };

  const handleUpdateSim = (partial: Partial<typeof simConfig>) => {
    networkStatusService.updateSimulationConfig(partial);
    setSimConfig(networkStatusService.getSimulationConfig());
    refreshData();
  };

  const handleResetSim = () => {
    networkStatusService.resetSimulation();
    setSimConfig(networkStatusService.getSimulationConfig());
    setFeedback({ type: 'success', message: 'Network simulation reset to real browser status.' });
    refreshData();
  };

  const unresolvedConflicts = useMemo(() => conflicts.filter((c) => !c.isResolved), [conflicts]);

  return (
    <div className="space-y-6">
      {/* Top Offline & Sync Status Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`p-3 rounded-2xl border ${
                metrics?.isOnline
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
              }`}
            >
              {metrics?.isOnline ? <Wifi className="w-6 h-6" /> : <WifiOff className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Offline & Sync Engine Center</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    metrics?.connectionState === 'online'
                      ? 'bg-emerald-100 text-emerald-800'
                      : metrics?.connectionState === 'reconnecting'
                      ? 'bg-blue-100 text-blue-800'
                      : metrics?.connectionState === 'unstable'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {metrics?.connectionState.toUpperCase()}
                </span>
                {simConfig.simulatedState !== 'real' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
                    SIMULATION ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {metrics?.isOnline
                  ? 'Cloud synchronization active. All local edits reconciled authoritatively.'
                  : 'Device is offline. Local IndexedDB persistence active — all roll calls will sync automatically upon reconnection.'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={refreshData}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleTriggerSync}
              isLoading={metrics?.isSyncing}
              disabled={!metrics?.isOnline}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${metrics?.isSyncing ? 'animate-spin' : ''}`} />}
            >
              Sync Now ({metrics?.pendingCount || 0})
            </Button>
          </div>
        </div>

        {/* 4-Column KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 block">Pending In Queue</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold text-slate-900">{metrics?.pendingCount || 0}</span>
              <span className="text-[11px] text-slate-500">operations</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 block">Sync Conflicts</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className={`text-xl font-bold ${
                  unresolvedConflicts.length > 0 ? 'text-amber-600' : 'text-slate-900'
                }`}
              >
                {unresolvedConflicts.length}
              </span>
              <span className="text-[11px] text-slate-500">unresolved</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 block">Cached Rosters</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-bold text-slate-900">{metrics?.cachedRosterCount || 0}</span>
              <span className="text-[11px] text-slate-500">class sections</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 block">Storage Engine</span>
            <div className="flex items-center gap-1.5 mt-1">
              <Database className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs font-bold text-emerald-700">IndexedDB Active</span>
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-xs hover:underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Sub Navigation Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSection('queue')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
            activeSection === 'queue'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Queue Inspector</span>
          {metrics && metrics.pendingCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[10px]">
              {metrics.pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSection('conflicts')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
            activeSection === 'conflicts'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Reconciliation & Conflicts</span>
          {unresolvedConflicts.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px]">
              {unresolvedConflicts.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSection('rosters')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
            activeSection === 'rosters'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Offline Rosters Cache</span>
          <span className="px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 text-[10px]">
            {cachedRosters.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSection('audit')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
            activeSection === 'audit'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Offline Audit Logs</span>
        </button>

        <button
          onClick={() => setActiveSection('simulation')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
            activeSection === 'simulation'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'text-purple-700 hover:bg-purple-50 border border-purple-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Failure & Edge Test Workbench</span>
        </button>
      </div>

      {/* SECTION 1: QUEUE INSPECTOR */}
      {activeSection === 'queue' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Synchronizer Operations Queue</h3>
                <p className="text-xs text-slate-500">
                  Transactions captured on local device waiting for remote server reconciliation.
                </p>
              </div>
              {queueOperations.some((q) => q.status === 'failed') && (
                <Button size="xs" variant="outline" onClick={handleRetryFailed}>
                  Retry All Failed
                </Button>
              )}
            </div>

            {queueOperations.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="font-semibold text-slate-700">Sync Queue is Clear</p>
                <p className="text-xs max-w-sm mx-auto">
                  All local attendance registers and roll calls are fully synchronized with the school central server.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {queueOperations.map((op) => (
                  <div key={op.operationId} className="p-4 hover:bg-slate-50 transition-colors space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            op.status === 'synced'
                              ? 'bg-emerald-100 text-emerald-800'
                              : op.status === 'syncing'
                              ? 'bg-blue-100 text-blue-800 animate-pulse'
                              : op.status === 'conflict'
                              ? 'bg-amber-100 text-amber-800'
                              : op.status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {op.status.toUpperCase()}
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          {op.payload.session.className} - {op.payload.session.sectionName}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">({op.payload.session.date})</span>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setInspectingOp(op)}
                          leftIcon={<Eye className="w-3 h-3" />}
                        >
                          Inspect Payload ({op.payload.records.length})
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => handleDismissOp(op.operationId)}
                          leftIcon={<Trash2 className="w-3 h-3 text-slate-400" />}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/60">
                      <div>
                        <span className="text-slate-400 block">Operation ID:</span>
                        <span className="font-mono text-slate-700">{op.operationId.substr(0, 16)}...</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Marked By:</span>
                        <span>{op.userName} ({op.userRole})</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Created Timestamp:</span>
                        <span>{new Date(op.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Retries / Limit:</span>
                        <span className={op.retryCount > 0 ? 'text-amber-700 font-bold' : ''}>
                          {op.retryCount} / {op.maxRetries}
                        </span>
                      </div>
                    </div>

                    {op.lastError && (
                      <div className="p-2 bg-red-50 text-red-800 rounded-lg text-xs flex items-center gap-2 border border-red-200">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Error: {op.lastError.message}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: CONFLICTS & RECONCILIATION REVIEW */}
      {activeSection === 'conflicts' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Attendance Conflict Review Queue</h3>
                <p className="text-xs text-slate-500">
                  Resolves discrepancies when server records changed or registers were locked while device was offline.
                </p>
              </div>
            </div>

            {conflicts.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="font-semibold text-slate-700">No Active Conflicts</p>
                <p className="text-xs max-w-sm mx-auto">
                  There are no synchronization conflicts. All offline registers merged cleanly with the central server.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {conflicts.map((conflict) => (
                  <div key={conflict.conflictId} className="p-4 hover:bg-slate-50 transition-colors space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            conflict.isResolved
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          {conflict.isResolved ? 'RESOLVED' : 'UNRESOLVED'}
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          {conflict.className} - {conflict.sectionName}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">({conflict.date})</span>
                        {conflict.studentName && (
                          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                            {conflict.studentName}
                          </span>
                        )}
                      </div>

                      {!conflict.isResolved ? (
                        <Button
                          size="xs"
                          variant="primary"
                          onClick={() => {
                            setSelectedConflict(conflict);
                            setIsConflictModalOpen(true);
                          }}
                          leftIcon={<AlertTriangle className="w-3.5 h-3.5" />}
                        >
                          Review & Resolve
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Resolved via <span className="font-semibold text-slate-700">{conflict.resolutionAction}</span>
                        </span>
                      )}
                    </div>

                    <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200/60 text-xs text-amber-950 flex items-start gap-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Reason: </span>
                        <span>{conflict.reason}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: OFFLINE ROSTER CACHES */}
      {activeSection === 'rosters' && (
        <div className="space-y-4">
          {/* Pre-download / Cache new roster card */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pre-Cache Class Roster for Offline Use</h3>
                <p className="text-xs text-slate-500">
                  Download students roster securely into IndexedDB so attendance can be taken without cellular data.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Campus</label>
                <Select
                  value={cacheCampusId}
                  onChange={(e) => setCacheCampusId(e.target.value)}
                  options={[
                    { value: 'campus_tgg_main', label: 'Main Campus (Senior & Middle)' },
                    { value: 'campus_tgg_primary', label: 'City Campus (Primary & KG)' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Class / Grade</label>
                <Select
                  value={cacheClassId}
                  onChange={(e) => setCacheClassId(e.target.value)}
                  options={classes.map((c) => ({ value: c.id, label: c.name }))}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Section</label>
                <Select
                  value={cacheSectionId}
                  onChange={(e) => setCacheSectionId(e.target.value)}
                  options={sections.map((s) => ({ value: s.id, label: s.name }))}
                />
              </div>

              <div className="flex items-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleManualCacheRoster}
                  isLoading={isCachingRoster}
                  leftIcon={<Download className="w-4 h-4" />}
                  className="w-full"
                >
                  Download Roster
                </Button>
              </div>
            </div>
          </div>

          {/* Cached Rosters Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Locally Stored Class Rosters</h3>
              <span className="text-xs text-slate-500 font-semibold">{cachedRosters.length} Cached Rosters</span>
            </div>

            {cachedRosters.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <Users className="w-10 h-10 text-slate-400 mx-auto" />
                <p className="font-semibold text-slate-700">No Rosters Cached Locally</p>
                <p className="text-xs max-w-sm mx-auto">
                  Download a class roster above or open a register in Mark Attendance while online to cache it automatically.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {cachedRosters.map((roster) => (
                  <div key={roster.key} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {roster.className} - {roster.sectionName}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                          {roster.totalStudents} Active Students
                        </span>
                        <span className="text-xs text-slate-400 font-mono">Ver: {roster.rosterVersion}</span>
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span>Cached: {new Date(roster.cachedAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>Expires: {new Date(roster.expiresAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>Campus: {roster.campusName}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {onNavigateToMark && (
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => onNavigateToMark(roster.classId, roster.sectionId)}
                          leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                        >
                          Mark Now
                        </Button>
                      )}
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => handlePurgeRoster(roster)}
                        leftIcon={<Trash2 className="w-3.5 h-3.5 text-red-500" />}
                      >
                        Purge
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: OFFLINE AUDIT LOGS */}
      {activeSection === 'audit' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Offline Synchronization Audit Logs</h3>
                <p className="text-xs text-slate-500">
                  Immutable client and server timeline of attendance recordings, retries, and reconciliations.
                </p>
              </div>
            </div>

            {auditLogs.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <p className="font-semibold text-slate-700">No Offline Audit Events Recorded</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-4 hover:bg-slate-50 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 font-mono">{log.eventType}</span>
                      <span className="text-slate-500">{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="text-slate-600 flex items-center gap-2">
                      <span>By: <strong className="text-slate-800">{log.userName}</strong> ({log.userRole})</span>
                    </div>
                    <pre className="p-2 bg-slate-50 rounded border border-slate-200/80 font-mono text-[10px] text-slate-700 overflow-x-auto">
                      {JSON.stringify(log.details, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 5: FAILURE & EDGE TEST WORKBENCH */}
      {activeSection === 'simulation' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <h4 className="font-bold text-purple-950">Development & Quality Assurance Simulation Workbench</h4>
              <p className="text-purple-800">
                Test and verify all network drops, server errors, concurrent edits, student transfer conflicts, and session lock rejections without altering physical network cards.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Simulation Card 1: Network Mode */}
            <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Network Connectivity State</h4>
              <div className="space-y-2">
                {[
                  { value: 'real', label: 'Real Browser Status (Live)' },
                  { value: 'force_offline', label: 'Force Device Offline (Simulated Disconnection)' },
                  { value: 'force_online', label: 'Force Online (Simulated Wi-Fi Connected)' },
                  { value: 'slow_network', label: 'Slow 3G / Unstable Network' },
                  { value: 'server_error', label: 'Server 503 Outage / Remote Drop' },
                ].map((item) => (
                  <label
                    key={item.value}
                    className="flex items-center gap-2 text-xs text-slate-700 p-2 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200"
                  >
                    <input
                      type="radio"
                      name="simState"
                      value={item.value}
                      checked={simConfig.simulatedState === item.value}
                      onChange={(e) => handleUpdateSim({ simulatedState: e.target.value as any })}
                      className="text-purple-600 focus:ring-purple-500"
                    />
                    <span className="font-medium">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Simulation Card 2: Edge Scenarios */}
            <div className="p-5 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Edge Conflict Scenarios</h4>
              <div className="space-y-2.5 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simConfig.simulateLockedSession}
                    onChange={(e) => handleUpdateSim({ simulateLockedSession: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Simulate Session Locked by Admin while Offline</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simConfig.simulateServerUpdateConflict}
                    onChange={(e) => handleUpdateSim({ simulateServerUpdateConflict: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Simulate Concurrent Server Update by Another Staff</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simConfig.simulateStudentTransferred}
                    onChange={(e) => handleUpdateSim({ simulateStudentTransferred: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Simulate Student Transferred / Enrollment Changed</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simConfig.simulatePermissionRevoked}
                    onChange={(e) => handleUpdateSim({ simulatePermissionRevoked: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Simulate Marking Permission Revoked</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simConfig.simulateSyncDrop}
                    onChange={(e) => handleUpdateSim({ simulateSyncDrop: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Simulate Network Timeout Mid-Flight during Batch Sync</span>
                </label>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <Button size="xs" variant="outline" onClick={handleResetSim} leftIcon={<RotateCcw className="w-3 h-3" />}>
                  Reset All Simulation Flags
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payload Inspector Modal */}
      {inspectingOp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Queue Payload Inspector</h3>
              <button
                onClick={() => setInspectingOp(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 bg-white/10 rounded"
              >
                Close
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>Class: <strong>{inspectingOp.payload.session.className} - {inspectingOp.payload.session.sectionName}</strong></div>
                <div>Date: <strong>{inspectingOp.payload.session.date}</strong></div>
                <div>Action: <strong>{inspectingOp.payload.action}</strong></div>
                <div>Records: <strong>{inspectingOp.payload.records.length} students</strong></div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2">Student Attendance Entries:</h4>
                <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {inspectingOp.payload.records.map((r, idx) => (
                    <div key={idx} className="p-2 flex items-center justify-between text-xs hover:bg-slate-50">
                      <span>{r.studentName} (Roll: {r.rollNumber})</span>
                      <span className="font-bold uppercase px-2 py-0.5 bg-slate-100 rounded text-slate-800">
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conflict Resolution Modal */}
      <AttendanceConflictModal
        isOpen={isConflictModalOpen}
        onClose={() => {
          setIsConflictModalOpen(false);
          setSelectedConflict(null);
        }}
        conflict={selectedConflict}
        session={session}
        onResolved={refreshData}
      />
    </div>
  );
};

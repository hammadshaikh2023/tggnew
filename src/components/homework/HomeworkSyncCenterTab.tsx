/**
 * The Great Garden School OS - Homework Sync Center (Phase 9D)
 * Complete visual management console for offline homework drafting,
 * student submission queues, conflict diff inspection, and mobile API diagnostics.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  AlertTriangle,
  FileText,
  Send,
  CheckCircle2,
  Database,
  Smartphone,
  ShieldCheck,
  Trash2,
  Play,
  Layers,
  ArrowRight,
  Clock,
  Sparkles,
  DownloadCloud,
  HardDrive,
  Info,
  Check,
  X,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { homeworkOfflineService } from '../../services/homework/offline/homeworkOfflineService';
import { syncQueueService } from '../../services/attendance/offline/syncQueueService';
import { offlineStorageEngine } from '../../services/attendance/offline/offlineStorageEngine';
import { networkStatusService } from '../../services/attendance/offline/networkStatusService';
import { homeworkMobileApiService } from '../../services/homework/mobile/homeworkMobileApiService';
import {
  OfflineHomeworkDraft,
  OfflineSubmissionDraft,
  HomeworkStorageDiagnostics,
  HomeworkSyncConflictRecord,
} from '../../types/homeworkOffline';
import { SyncQueueOperation, SyncConflictRecord } from '../../types/attendanceOffline';
import { authService } from '../../services/auth/authService';

export const HomeworkSyncCenterTab: React.FC = () => {
  const currentSession = authService.getSession();
  const [diagnostics, setDiagnostics] = useState<HomeworkStorageDiagnostics | null>(null);
  const [drafts, setDrafts] = useState<OfflineHomeworkDraft[]>([]);
  const [submissions, setSubmissions] = useState<OfflineSubmissionDraft[]>([]);
  const [queueOps, setQueueOps] = useState<SyncQueueOperation[]>([]);
  const [conflicts, setConflicts] = useState<SyncConflictRecord[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [networkState, setNetworkState] = useState<'online' | 'offline'>(
    typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline'
  );
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'queue' | 'conflicts' | 'cache' | 'mobile_api'>('overview');
  const [selectedConflict, setSelectedConflict] = useState<SyncConflictRecord | null>(null);
  const [apiEndpoint, setApiEndpoint] = useState<string>('/api/v1/homework/mobile/config');
  const [apiResponse, setApiResponse] = useState<any>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const loadData = async () => {
    const orgId = currentSession?.organizationId;
    const diag = await homeworkOfflineService.getDiagnostics(orgId);
    setDiagnostics(diag);

    const d = await homeworkOfflineService.getTeacherDrafts(orgId);
    setDrafts(d);

    const s = await homeworkOfflineService.getStudentSubmissionDrafts(undefined, orgId);
    setSubmissions(s);

    const q = await offlineStorageEngine.getQueueOperations(orgId);
    setQueueOps(q);

    const c = await offlineStorageEngine.getAllConflicts(orgId);
    setConflicts(c.filter((item) => !item.isResolved));
  };

  useEffect(() => {
    loadData();

    const unsubHw = homeworkOfflineService.subscribe(() => loadData());
    const unsubQueue = syncQueueService.subscribe(() => loadData());

    const handleOnline = () => setNetworkState('online');
    const handleOffline = () => setNetworkState('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubHw();
      unsubQueue();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [currentSession]);

  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setSyncStatusMsg('Synchronizing pending operations with server...');
    try {
      const res = await syncQueueService.triggerSync();
      setSyncStatusMsg(`Sync completed! ${res.syncedCount} synced, ${res.conflictCount} conflicts, ${res.failedCount} errors.`);
      await loadData();
    } catch (err: any) {
      setSyncStatusMsg(`Sync failed: ${err?.message || 'Network error'}`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncStatusMsg(null), 5000);
    }
  };

  const handlePrepopulateCache = async () => {
    if (!currentSession?.organizationId) return;
    const count = await homeworkOfflineService.cacheActiveHomeworkForOffline(currentSession.organizationId);
    setSyncStatusMsg(`Successfully cached ${count} active homework assignments for 7-day offline access.`);
    await loadData();
    setTimeout(() => setSyncStatusMsg(null), 4000);
  };

  const handleSanitizeSharedDevice = async () => {
    if (!currentSession?.userId) return;
    if (confirm('This will remove all local offline drafts created by the current account from this browser. Continue?')) {
      const res = await offlineStorageEngine.clearUserOfflineDrafts(currentSession.userId);
      setSyncStatusMsg(`Device sanitized: cleared ${res.clearedDrafts} teacher drafts and ${res.clearedSubmissions} student submission drafts.`);
      await loadData();
      setTimeout(() => setSyncStatusMsg(null), 4000);
    }
  };

  const handleResolveConflict = async (conflict: SyncConflictRecord, action: 'USE_SERVER' | 'USE_LOCAL_OVERWRITE' | 'DISCARD_LOCAL') => {
    await offlineStorageEngine.resolveConflict(
      conflict.conflictId,
      action as any,
      currentSession?.userId || 'admin_user',
      currentSession?.fullName || 'Administrator',
      `Resolved via Homework Sync Center using strategy ${action}`
    );
    setSelectedConflict(null);
    setSyncStatusMsg(`Conflict #${conflict.conflictId.slice(-6)} resolved successfully.`);
    await loadData();
    setTimeout(() => setSyncStatusMsg(null), 4000);
  };

  const handleRunApiTest = async () => {
    setApiLoading(true);
    try {
      if (apiEndpoint === '/api/v1/homework/mobile/config') {
        const res = await homeworkMobileApiService.getMobileConfig();
        setApiResponse(res);
      } else if (apiEndpoint === '/api/v1/homework/feed') {
        if (currentSession) {
          const res = await homeworkMobileApiService.getHomeworkFeed({ organizationId: currentSession.organizationId, limit: 5 }, currentSession);
          setApiResponse(res);
        }
      } else if (apiEndpoint === '/api/v1/homework/sync/batch') {
        if (currentSession) {
          const res = await homeworkMobileApiService.syncBatch({
            idempotencyKey: `test_batch_${Date.now()}`,
            organizationId: currentSession.organizationId,
            campusId: currentSession.campusId,
            userId: currentSession.userId,
            userRole: currentSession.activeRole,
            clientTimestamp: new Date().toISOString(),
            drafts: [],
            submissions: [],
            reviews: [],
          });
          setApiResponse(res);
        }
      }
    } catch (e: any) {
      setApiResponse({ error: e?.message || 'API request failed' });
    } finally {
      setApiLoading(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Sync Engine Controller */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Database className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold tracking-tight">Homework Offline & Sync Center</h2>
              <Badge variant={networkState === 'online' ? 'emerald' : 'rose'} size="sm">
                {networkState === 'online' ? (
                  <span className="flex items-center gap-1">
                    <Wifi className="w-3 h-3" /> Online
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <WifiOff className="w-3 h-3" /> Offline Mode
                  </span>
                )}
              </Badge>
            </div>
            <p className="text-xs text-slate-300">
              Enterprise IndexedDB v3 background queue, student submission safeguards, version conflict engine & mobile API bridge.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrepopulateCache}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs"
            >
              <DownloadCloud className="w-3.5 h-3.5 mr-1.5" /> Cache for Offline
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleTriggerSync}
              disabled={isSyncing || networkState === 'offline'}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Force Sync Now'}
            </Button>
          </div>
        </div>

        {syncStatusMsg && (
          <div className="mt-4 p-3 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-200 text-xs flex items-center gap-2 animate-in fade-in duration-200">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>{syncStatusMsg}</span>
          </div>
        )}

        {/* Diagnostic Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-5 border-t border-slate-700/60">
          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/80">
            <span className="text-[11px] font-medium text-slate-400 block">Pending Sync</span>
            <span className="text-xl font-bold text-amber-400 mt-0.5 block">
              {queueOps.filter((q) => q.status === 'pending').length}
            </span>
            <span className="text-[10px] text-slate-400">Queue operations</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/80">
            <span className="text-[11px] font-medium text-slate-400 block">Teacher Drafts</span>
            <span className="text-xl font-bold text-white mt-0.5 block">{drafts.length}</span>
            <span className="text-[10px] text-slate-400">Local assignments</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/80">
            <span className="text-[11px] font-medium text-slate-400 block">Student Drafts</span>
            <span className="text-xl font-bold text-sky-400 mt-0.5 block">{submissions.length}</span>
            <span className="text-[10px] text-slate-400">Local submissions</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/80">
            <span className="text-[11px] font-medium text-slate-400 block">Active Conflicts</span>
            <span className={`text-xl font-bold mt-0.5 block ${conflicts.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {conflicts.length}
            </span>
            <span className="text-[10px] text-slate-400">{conflicts.length > 0 ? 'Action required' : 'All clear'}</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/80">
            <span className="text-[11px] font-medium text-slate-400 block">Cached Library</span>
            <span className="text-xl font-bold text-purple-400 mt-0.5 block">{diagnostics?.totalCachedAssignments || 0}</span>
            <span className="text-[10px] text-slate-400">Read-only offline</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/80">
            <span className="text-[11px] font-medium text-slate-400 block">Storage Used</span>
            <span className="text-xl font-bold text-emerald-400 mt-0.5 block">
              {formatBytes(diagnostics?.estimatedStorageBytes || 0)}
            </span>
            <span className="text-[10px] text-slate-400">IndexedDB v3</span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeSubTab === 'overview'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" /> Storage & Drafts Overview
        </button>

        <button
          onClick={() => setActiveSubTab('queue')}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeSubTab === 'queue'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" /> Sync Operations Queue ({queueOps.length})
        </button>

        <button
          onClick={() => setActiveSubTab('conflicts')}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeSubTab === 'conflicts'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" /> Conflict Resolver ({conflicts.length})
        </button>

        <button
          onClick={() => setActiveSubTab('cache')}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeSubTab === 'cache'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <HardDrive className="w-3.5 h-3.5" /> Offline Cache & Shared Device Security
        </button>

        <button
          onClick={() => setActiveSubTab('mobile_api')}
          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeSubTab === 'mobile_api'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" /> Mobile REST API Explorer
        </button>
      </div>

      {/* Subtab 1: Overview */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Teacher Offline Drafts Card */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Teacher Local Drafts</h3>
              </div>
              <Badge variant="emerald" size="xs">
                {drafts.length} Local Drafts
              </Badge>
            </div>

            {drafts.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-100 rounded-xl text-slate-500 text-xs">
                No local drafts in browser storage. Teachers can compose assignments while offline and queue them for publication.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {drafts.map((d) => (
                  <div
                    key={d.localDraftId}
                    className="p-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">{d.title}</span>
                        <Badge variant="slate" size="xs">
                          {d.className}
                        </Badge>
                        <Badge variant={d.syncStatus === 'pending_sync' ? 'amber' : 'slate'} size="xs">
                          {d.syncStatus.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {d.subjectName} • Due: {d.dueDate} • Saved {new Date(d.localUpdatedAt).toLocaleTimeString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {d.syncStatus !== 'pending_sync' && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => currentSession && homeworkOfflineService.queueTeacherDraftForPublish(d, currentSession)}
                          className="text-[11px] h-7"
                        >
                          <Send className="w-3 h-3 mr-1 text-emerald-600" /> Publish
                        </Button>
                      )}
                      <button
                        onClick={() => homeworkOfflineService.deleteTeacherDraft(d.localDraftId)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Student Offline Submissions Card */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">Student Offline Submissions</h3>
              </div>
              <Badge variant="sky" size="xs">
                {submissions.length} In-Progress
              </Badge>
            </div>

            {submissions.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-100 rounded-xl text-slate-500 text-xs">
                No student submissions in browser queue. When students work offline, their answers and attachments are protected here.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {submissions.map((s) => (
                  <div
                    key={s.localDraftId}
                    className="p-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">{s.homeworkTitle || 'Assignment'}</span>
                        <Badge variant="sky" size="xs">
                          {s.studentName}
                        </Badge>
                        <Badge variant={s.status === 'pending_sync' ? 'amber' : 'slate'} size="xs">
                          {s.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Class: {s.className} • Files: {s.attachments?.length || 0} • Saved {new Date(s.localUpdatedAt).toLocaleTimeString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {s.status !== 'pending_sync' && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => currentSession && homeworkOfflineService.queueStudentSubmissionForSync(s, currentSession, 'finalize_submit')}
                          className="text-[11px] h-7"
                        >
                          <Send className="w-3 h-3 mr-1 text-sky-600" /> Queue Finalize
                        </Button>
                      )}
                      <button
                        onClick={() => homeworkOfflineService.deleteStudentSubmissionDraft(s.localDraftId)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtab 2: Operations Queue */}
      {activeSubTab === 'queue' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Synchronizer Transaction Queue</h3>
              <p className="text-xs text-slate-500">
                Single-flight, sequential mutex queue preventing race conditions and duplicated records.
              </p>
            </div>
            <Badge variant="slate" size="sm">
              {queueOps.length} Transactions
            </Badge>
          </div>

          {queueOps.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-slate-800">Queue is completely empty</p>
              <p className="text-slate-400 mt-0.5">All offline homework drafts and submissions are 100% in sync with the server.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">Operation ID / Type</th>
                    <th className="p-3">Entity / Target</th>
                    <th className="p-3">User & Role</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Retries</th>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {queueOps.map((op) => (
                    <tr key={op.operationId} className="hover:bg-slate-50/80">
                      <td className="p-3 font-mono text-[11px]">
                        <span className="font-bold text-slate-900 block">{op.operationType}</span>
                        <span className="text-slate-400 text-[10px]">{op.operationId.slice(0, 16)}...</span>
                      </td>
                      <td className="p-3">
                        <span className="font-medium text-slate-800 block">{op.entityType}</span>
                        <span className="text-[11px] text-slate-500">ID: {op.entityId}</span>
                      </td>
                      <td className="p-3 text-slate-700">
                        <span className="font-medium">{op.userName}</span>
                        <span className="text-[10px] text-slate-400 block uppercase">{op.userRole}</span>
                      </td>
                      <td className="p-3">
                        <Badge
                          variant={
                            op.status === 'synced'
                              ? 'emerald'
                              : op.status === 'conflict'
                              ? 'rose'
                              : op.status === 'syncing'
                              ? 'sky'
                              : 'amber'
                          }
                          size="xs"
                        >
                          {op.status}
                        </Badge>
                      </td>
                      <td className="p-3 text-slate-600">
                        {op.retryCount} / {op.maxRetries}
                      </td>
                      <td className="p-3 text-slate-500 text-[11px]">{new Date(op.createdAt).toLocaleTimeString()}</td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => offlineStorageEngine.removeQueueOperation(op.operationId)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Remove from queue"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Subtab 3: Conflict Resolver */}
      {activeSubTab === 'conflicts' && (
        <div className="space-y-4">
          {conflicts.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-slate-500 text-xs">
              <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-sm text-slate-900">Zero Synchronization Conflicts</p>
              <p className="text-slate-400 mt-1 max-w-md mx-auto">
                No version clashes or deadline collisions detected. The system uses strict server timestamps and idempotency tokens.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-1 space-y-2 bg-white p-4 rounded-2xl border border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">Unresolved Conflicts</h4>
                {conflicts.map((c) => (
                  <div
                    key={c.conflictId}
                    onClick={() => setSelectedConflict(c)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      selectedConflict?.conflictId === c.conflictId
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="rose" size="xs">
                        {c.conflictType}
                      </Badge>
                      <span className="text-[10px] text-slate-400">{new Date(c.detectedAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="font-bold text-slate-900 mt-1 truncate">{c.reason}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Entity: {c.localSessionId}</p>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                {selectedConflict ? (
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Conflict Details & Resolution</h4>
                        <p className="text-[11px] text-slate-500">{selectedConflict.reason}</p>
                      </div>
                      <Badge variant="rose" size="sm">
                        {selectedConflict.conflictType}
                      </Badge>
                    </div>

                    {/* Diff Inspector */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-2">
                        <span className="text-[11px] font-bold text-amber-900 block">Offline Local Draft (Client)</span>
                        <pre className="p-2 bg-white/80 rounded border border-amber-200 text-[10px] font-mono overflow-x-auto text-slate-700">
                          {JSON.stringify(selectedConflict.localValue, null, 2)}
                        </pre>
                      </div>

                      <div className="p-3 bg-sky-50/60 border border-sky-200 rounded-xl space-y-2">
                        <span className="text-[11px] font-bold text-sky-900 block">Server Authority State</span>
                        <pre className="p-2 bg-white/80 rounded border border-sky-200 text-[10px] font-mono overflow-x-auto text-slate-700">
                          {JSON.stringify(selectedConflict.serverValue, null, 2)}
                        </pre>
                      </div>
                    </div>

                    {/* Resolution Strategies */}
                    <div className="pt-2 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700 block">Choose Resolution Strategy:</span>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleResolveConflict(selectedConflict, 'USE_SERVER')}
                          className="bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                        >
                          <Check className="w-3 h-3 mr-1" /> Accept Server Version
                        </Button>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleResolveConflict(selectedConflict, 'USE_LOCAL_OVERWRITE')}
                          className="bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                        >
                          <ArrowRight className="w-3 h-3 mr-1" /> Force Overwrite with Local
                        </Button>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleResolveConflict(selectedConflict, 'DISCARD_LOCAL')}
                          className="bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                        >
                          <X className="w-3 h-3 mr-1" /> Discard Local Draft
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-400 text-xs">
                    Select a conflict on the left to inspect the state diff and choose a resolution strategy.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtab 4: Cache & Shared Device Security */}
      {activeSubTab === 'cache' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-900">Offline Reading Library Cache</h3>
            </div>
            <p className="text-slate-600">
              Pre-fetches active syllabus homework assignments, descriptions, and teacher worksheets into local IndexedDB so
              students and parents can study without active Wi-Fi or cellular network connections.
            </p>

            <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200 space-y-2">
              <div className="flex items-center justify-between text-purple-900 font-bold">
                <span>Cached Assignments:</span>
                <span>{diagnostics?.totalCachedAssignments || 0} Records</span>
              </div>
              <p className="text-[11px] text-purple-700">Cache expiration window: 7 days rolling. Automatically refreshed on reconnection.</p>
            </div>

            <Button variant="primary" size="sm" onClick={handlePrepopulateCache} className="w-full bg-purple-600 hover:bg-purple-700 text-white">
              <DownloadCloud className="w-3.5 h-3.5 mr-1.5" /> Refresh Offline Library
            </Button>
          </div>

          {/* Shared Device Sanitization */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-bold text-slate-900">Shared Device Privacy Protection</h3>
            </div>
            <p className="text-slate-600">
              When using school-owned shared tablets or lab computers, logout triggers automatic deletion of private drafts so
              the next student or teacher cannot view unsubmitted homework answers or teacher notes.
            </p>

            <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1">
              <span className="font-bold text-rose-900 block">Active Device User Session:</span>
              <p className="text-[11px] text-rose-700">
                User: {currentSession?.fullName} ({currentSession?.activeRole})
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSanitizeSharedDevice}
              className="w-full text-rose-600 border-rose-200 hover:bg-rose-50"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Wipe Account Drafts from Device
            </Button>
          </div>
        </div>
      )}

      {/* Subtab 5: Mobile REST API Explorer */}
      {activeSubTab === 'mobile_api' && (
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Native Mobile & PWA REST Gateway</h3>
            </div>
            <Badge variant="indigo" size="xs">
              REST v1.4.0
            </Badge>
          </div>
          <p className="text-slate-600">
            Simulated native HTTP endpoints for Flutter / React Native clients, supporting ETag caching, background sync tokens, and batch envelopes.
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={apiEndpoint}
              onChange={(e) => setApiEndpoint(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-hidden"
            >
              <option value="/api/v1/homework/mobile/config">GET /api/v1/homework/mobile/config</option>
              <option value="/api/v1/homework/feed">GET /api/v1/homework/feed</option>
              <option value="/api/v1/homework/sync/batch">POST /api/v1/homework/sync/batch</option>
            </select>

            <Button
              variant="primary"
              size="sm"
              onClick={handleRunApiTest}
              disabled={apiLoading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Play className="w-3.5 h-3.5 mr-1.5" /> {apiLoading ? 'Executing...' : 'Execute Request'}
            </Button>
          </div>

          {apiResponse && (
            <div className="space-y-1.5 pt-2">
              <span className="text-[11px] font-bold text-slate-700 block">Response JSON:</span>
              <pre className="p-4 bg-slate-900 text-emerald-400 rounded-xl text-[11px] font-mono max-h-96 overflow-y-auto leading-relaxed">
                {JSON.stringify(apiResponse, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

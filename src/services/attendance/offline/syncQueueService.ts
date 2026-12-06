/**
 * The Great Garden School OS - Synchronization Queue Engine (Phase 8D)
 * Coordinates atomic batch execution, local locking mutexes, exponential backoff retries,
 * conflict registration, and live synchronization metrics.
 */

import {
  SyncQueueOperation,
  SyncStateMetrics,
  ServerBatchSyncRequest,
} from '../../../types/attendanceOffline';
import { offlineStorageEngine } from './offlineStorageEngine';
import { serverAttendanceSyncService } from './serverAttendanceSyncService';
import { serverHomeworkSyncService } from '../../homework/offline/serverHomeworkSyncService';
import { networkStatusService } from './networkStatusService';
import { offlineRosterCacheService } from './offlineRosterCacheService';
import { authService } from '../../auth/authService';

type SyncProgressListener = (metrics: SyncStateMetrics) => void;

export class SyncQueueService {
  private static instance: SyncQueueService;
  private isSyncing = false;
  private isMutexLocked = false;
  private lastSuccessfulSyncAt: string | null = null;
  private listeners: SyncProgressListener[] = [];
  private autoSyncInterval: NodeJS.Timeout | null = null;

  private constructor() {
    this.init();
  }

  public static getInstance(): SyncQueueService {
    if (!SyncQueueService.instance) {
      SyncQueueService.instance = new SyncQueueService();
    }
    return SyncQueueService.instance;
  }

  private init(): void {
    if (typeof window === 'undefined') return;

    // 1. Auto-sync on network reconnection
    networkStatusService.subscribe((state, isOnline) => {
      if (isOnline && state === 'online') {
        this.syncNow().catch((err) => console.warn('Auto-sync on reconnect error:', err));
      }
    });

    // 2. Auto-sync on window focus
    window.addEventListener('focus', () => {
      if (networkStatusService.isOnline() && !this.isSyncing) {
        this.syncNow().catch(() => {});
      }
    });

    // 3. Periodic background sync check (every 30s)
    this.autoSyncInterval = setInterval(() => {
      if (networkStatusService.isOnline() && !this.isSyncing) {
        this.syncPendingBatches().catch(() => {});
      }
    }, 30000);
  }

  public isCurrentlySyncing(): boolean {
    return this.isSyncing;
  }

  public getLastSyncTime(): string | null {
    return this.lastSuccessfulSyncAt;
  }

  /**
   * Acquire local in-memory lock to guarantee single-flight synchronization
   */
  private acquireLock(): boolean {
    if (this.isMutexLocked) return false;
    this.isMutexLocked = true;
    return true;
  }

  private releaseLock(): void {
    this.isMutexLocked = false;
  }

  /**
   * Execute full synchronization for all pending queue items
   */
  public async syncNow(): Promise<{
    processedCount: number;
    syncedCount: number;
    conflictCount: number;
    failedCount: number;
  }> {
    if (!networkStatusService.isOnline()) {
      return { processedCount: 0, syncedCount: 0, conflictCount: 0, failedCount: 0 };
    }

    if (!this.acquireLock()) {
      return { processedCount: 0, syncedCount: 0, conflictCount: 0, failedCount: 0 };
    }

    this.isSyncing = true;
    this.notify();

    let processedCount = 0;
    let totalSynced = 0;
    let totalConflicts = 0;
    let totalFailed = 0;

    try {
      const session = authService.getSession();
      const orgId = session?.organizationId;
      const queue = await offlineStorageEngine.getQueueOperations(orgId);

      // Only process pending or retryable failed items
      const pendingOperations = queue.filter(
        (op) => op.status === 'pending' || (op.status === 'failed' && op.isRetryable && op.retryCount < op.maxRetries)
      );

      for (const op of pendingOperations) {
        processedCount++;
        op.status = 'syncing';
        op.lastAttemptAt = new Date().toISOString();
        await offlineStorageEngine.updateQueueOperation(op);
        this.notify();

        try {
          const isHomeworkOp =
            op.entityType === 'HOMEWORK_ASSIGNMENT' ||
            op.entityType === 'HOMEWORK_SUBMISSION' ||
            op.entityType === 'HOMEWORK_REVIEW' ||
            !!op.payload.homeworkDraft ||
            !!op.payload.submissionDraft ||
            !!op.payload.reviewDraft;

          if (isHomeworkOp) {
            const hwRes = await serverHomeworkSyncService.processQueuedOperation(op);
            if (hwRes.status === 'synced') {
              op.status = 'synced';
              totalSynced++;
              await offlineStorageEngine.removeQueueOperation(op.operationId);
            } else if (hwRes.status === 'conflict') {
              op.status = 'conflict';
              op.isRetryable = false;
              totalConflicts++;
              await offlineStorageEngine.updateQueueOperation(op);
            } else {
              op.status = 'rejected';
              op.isRetryable = false;
              totalFailed++;
              await offlineStorageEngine.updateQueueOperation(op);
            }
          } else if (op.payload.session) {
            const syncRequest: ServerBatchSyncRequest = {
              idempotencyKey: op.idempotencyKey,
              organizationId: op.payload.session.organizationId,
              campusId: op.payload.session.campusId,
              academicYearId: op.payload.session.academicYearId,
              classId: op.payload.session.classId,
              sectionId: op.payload.session.sectionId,
              date: op.payload.session.date,
              attendanceType: op.payload.session.attendanceType,
              action: op.payload.action as any,
              clientTimestamp: op.createdAt,
              rosterVersion: op.payload.session.rosterVersion,
              markedById: op.userId,
              markedByName: op.userName,
              markedByRole: op.userRole,
              lockReason: op.payload.session.lockReason,
              records: (op.payload.records || []).map((r) => ({
                localRecordId: r.localRecordId,
                studentId: r.studentId,
                enrollmentId: r.enrollmentId,
                status: r.status,
                checkInTime: r.checkInTime,
                checkOutTime: r.checkOutTime,
                notes: r.notes,
                isConfidentialNote: r.isConfidentialNote,
                localUpdatedAt: r.localUpdatedAt,
              })),
            };

            const response = await serverAttendanceSyncService.processSyncBatch(syncRequest);

            // Handle conflicts returned by server
            if (response.conflicts && response.conflicts.length > 0) {
              for (const c of response.conflicts) {
                c.localSessionId = op.payload.session.localSessionId;
                await offlineStorageEngine.saveConflict(c);
              }
              totalConflicts += response.conflicts.length;
            }

            if (response.status === 'full_success' || response.status === 'partial_success') {
              op.status = response.conflictCount > 0 ? 'conflict' : 'synced';
              totalSynced += response.syncedCount;

              // Update local session
              const localSess = await offlineStorageEngine.getSession(op.payload.session.localSessionId);
              if (localSess) {
                localSess.syncStatus = op.status;
                localSess.localStatus = 'SYNCED';
                localSess.serverSessionId = response.serverSessionId;
                localSess.lastSyncedAt = response.serverTimestamp;
                await offlineStorageEngine.saveSession(localSess);
              }

              // Update local records
              const localRecs = await offlineStorageEngine.getRecordsBySession(op.payload.session.localSessionId);
              for (const r of localRecs) {
                const resItem = response.recordResults.find((res) => res.studentId === r.studentId);
                if (resItem) {
                  r.syncState = resItem.status === 'synced' ? 'synced' : resItem.status === 'conflict' ? 'conflict' : 'rejected';
                  r.serverRecordId = resItem.serverRecordId;
                }
              }
              await offlineStorageEngine.saveRecords(localRecs);

              await offlineStorageEngine.removeQueueOperation(op.operationId);
            } else if (response.status === 'conflict') {
              op.status = 'conflict';
              op.isRetryable = false;
              await offlineStorageEngine.updateQueueOperation(op);
            } else {
              op.status = 'rejected';
              op.isRetryable = false;
              totalFailed++;
              await offlineStorageEngine.updateQueueOperation(op);
            }
          }
        } catch (err: any) {
          // Network drop, timeout, or transient error
          op.retryCount++;
          op.lastError = {
            code: 'SYNC_NETWORK_ERROR',
            message: err?.message || 'Network communication failure during sync.',
            timestamp: new Date().toISOString(),
          };

          // Exponential backoff calculation: (2^retry) * 1000ms
          const backoffDelay = Math.pow(2, op.retryCount) * 1000;
          op.nextRetryAt = new Date(Date.now() + backoffDelay).toISOString();

          if (op.retryCount >= op.maxRetries) {
            op.status = 'failed';
            op.isRetryable = false;
          } else {
            op.status = 'pending';
            op.isRetryable = true;
          }

          totalFailed++;
          await offlineStorageEngine.updateQueueOperation(op);
        }
      }

      this.lastSuccessfulSyncAt = new Date().toISOString();
      await offlineStorageEngine.setMetadata('lastSuccessfulSyncAt', this.lastSuccessfulSyncAt);
    } finally {
      this.isSyncing = false;
      this.releaseLock();
      this.notify();
    }

    return { processedCount, syncedCount: totalSynced, conflictCount: totalConflicts, failedCount: totalFailed };
  }

  private async syncPendingBatches(): Promise<void> {
    const queue = await offlineStorageEngine.getQueueOperations();
    const hasPending = queue.some((q) => q.status === 'pending');
    if (hasPending) {
      await this.syncNow();
    }
  }

  public async retryFailedOperations(): Promise<void> {
    const queue = await offlineStorageEngine.getQueueOperations();
    const failed = queue.filter((q) => q.status === 'failed' || q.status === 'rejected');

    for (const item of failed) {
      item.status = 'pending';
      item.retryCount = 0;
      item.isRetryable = true;
      item.lastError = undefined;
      await offlineStorageEngine.updateQueueOperation(item);
    }

    await this.syncNow();
  }

  public async triggerSync(): Promise<{
    processedCount: number;
    syncedCount: number;
    conflictCount: number;
    failedCount: number;
  }> {
    return this.syncNow();
  }

  public async enqueueOperation(op: SyncQueueOperation): Promise<void> {
    await offlineStorageEngine.enqueueOperation(op);
    this.notify();
  }

  public async dismissOperation(operationId: string): Promise<void> {
    await offlineStorageEngine.removeQueueOperation(operationId);
    this.notify();
  }

  /**
   * Aggregate complete live sync metrics for UI headers, widgets, and Sync Center
   */
  public async getSyncMetrics(): Promise<SyncStateMetrics> {
    const session = authService.getSession();
    const orgId = session?.organizationId;

    const queue = await offlineStorageEngine.getQueueOperations(orgId);
    const conflicts = await offlineStorageEngine.getConflicts(orgId);
    const rosters = await offlineRosterCacheService.getAllCachedRosters(orgId);
    const records = await offlineStorageEngine.getAllRecords(orgId);

    const pendingCount = queue.filter((q) => q.status === 'pending' || q.status === 'syncing').length;
    const failedCount = queue.filter((q) => q.status === 'failed' || q.status === 'rejected').length;
    const unresolvedConflicts = conflicts.filter((c) => !c.isResolved);

    return {
      connectionState: networkStatusService.getState(),
      isOnline: networkStatusService.isOnline(),
      isSyncing: this.isSyncing,
      lastSuccessfulSyncAt: this.lastSuccessfulSyncAt,
      pendingCount,
      failedCount,
      conflictCount: unresolvedConflicts.length,
      cachedRosterCount: rosters.length,
      totalOfflineRecordsCount: records.length,
      unresolvedConflicts,
      isBackgroundSyncSupported: typeof window !== 'undefined' && 'SyncManager' in window,
      isIndexedDBAvailable: offlineStorageEngine.isIndexedDBAvailable(),
    };
  }

  public subscribe(listener: SyncProgressListener): () => void {
    this.listeners.push(listener);
    this.getSyncMetrics().then(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.getSyncMetrics().then((metrics) => {
      this.listeners.forEach((fn) => {
        try {
          fn(metrics);
        } catch (err) {
          console.error('Sync listener error:', err);
        }
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('tgg_sync_state_updated', {
            detail: metrics,
          })
        );
      }
    });
  }
}

export const syncQueueService = SyncQueueService.getInstance();

/**
 * The Great Garden School OS - IndexedDB Offline Storage Engine (Phase 8D)
 * High-performance, transactional browser storage layer with multi-store indexing,
 * tenant isolation, data minimization, and automated expiration cleanup.
 */

import {
  OfflineAttendanceSession,
  OfflineAttendanceRecord,
  SyncQueueOperation,
  SyncConflictRecord,
  CachedClassRoster,
  OfflineAuditEvent,
} from '../../../types/attendanceOffline';
import {
  OfflineHomeworkDraft,
  OfflineSubmissionDraft,
  OfflineHomeworkReviewDraft,
  OfflineCachedHomeworkItem,
  HomeworkSyncConflictRecord,
} from '../../../types/homeworkOffline';

const DB_NAME = 'TheGreatGarden_SchoolOS_OfflineDB_v2';
const DB_VERSION = 3;

const STORES = {
  SESSIONS: 'offlineAttendanceSessions',
  RECORDS: 'offlineAttendanceRecords',
  SYNC_QUEUE: 'syncQueue',
  CONFLICTS: 'syncConflicts',
  ROSTERS: 'cachedClassRosters',
  METADATA: 'offlineMetadata',
  AUDIT: 'offlineAuditLogs',
  HOMEWORK_DRAFTS: 'offlineHomeworkDrafts',
  HOMEWORK_SUBMISSIONS: 'offlineHomeworkSubmissions',
  HOMEWORK_REVIEWS: 'offlineHomeworkReviews',
  CACHED_HOMEWORK: 'cachedHomeworkList',
};

export class OfflineStorageEngine {
  private static instance: OfflineStorageEngine;
  private db: IDBDatabase | null = null;
  private isReady = false;
  private initPromise: Promise<boolean> | null = null;

  // In-memory fallback if IndexedDB is blocked (e.g. strict security container)
  private memoryStores: {
    sessions: Map<string, OfflineAttendanceSession>;
    records: Map<string, OfflineAttendanceRecord>;
    queue: Map<string, SyncQueueOperation>;
    conflicts: Map<string, SyncConflictRecord>;
    rosters: Map<string, CachedClassRoster>;
    metadata: Map<string, unknown>;
    audit: Map<string, OfflineAuditEvent>;
    homeworkDrafts: Map<string, OfflineHomeworkDraft>;
    homeworkSubmissions: Map<string, OfflineSubmissionDraft>;
    homeworkReviews: Map<string, OfflineHomeworkReviewDraft>;
    cachedHomework: Map<string, OfflineCachedHomeworkItem>;
  } = {
    sessions: new Map(),
    records: new Map(),
    queue: new Map(),
    conflicts: new Map(),
    rosters: new Map(),
    metadata: new Map(),
    audit: new Map(),
    homeworkDrafts: new Map(),
    homeworkSubmissions: new Map(),
    homeworkReviews: new Map(),
    cachedHomework: new Map(),
  };

  private constructor() {
    this.init();
  }

  public static getInstance(): OfflineStorageEngine {
    if (!OfflineStorageEngine.instance) {
      OfflineStorageEngine.instance = new OfflineStorageEngine();
    }
    return OfflineStorageEngine.instance;
  }

  public async init(): Promise<boolean> {
    if (this.isReady && this.db) return true;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise<boolean>((resolve) => {
      if (typeof window === 'undefined' || !('indexedDB' in window)) {
        console.warn('IndexedDB not supported in current environment. Using memory storage fallback.');
        this.isReady = true;
        resolve(true);
        return;
      }

      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;

          // 1. Offline Sessions Store
          if (!db.objectStoreNames.contains(STORES.SESSIONS)) {
            const sessStore = db.createObjectStore(STORES.SESSIONS, { keyPath: 'localSessionId' });
            sessStore.createIndex('syncStatus', 'syncStatus', { unique: false });
            sessStore.createIndex('date', 'date', { unique: false });
            sessStore.createIndex('organizationId', 'organizationId', { unique: false });
          }

          // 2. Offline Records Store
          if (!db.objectStoreNames.contains(STORES.RECORDS)) {
            const recStore = db.createObjectStore(STORES.RECORDS, { keyPath: 'localRecordId' });
            recStore.createIndex('localSessionId', 'localSessionId', { unique: false });
            recStore.createIndex('studentId', 'studentId', { unique: false });
            recStore.createIndex('syncState', 'syncState', { unique: false });
            recStore.createIndex('idempotencyKey', 'idempotencyKey', { unique: false });
          }

          // 3. Sync Queue Store
          if (!db.objectStoreNames.contains(STORES.SYNC_QUEUE)) {
            const queueStore = db.createObjectStore(STORES.SYNC_QUEUE, { keyPath: 'operationId' });
            queueStore.createIndex('status', 'status', { unique: false });
            queueStore.createIndex('idempotencyKey', 'idempotencyKey', { unique: true });
            queueStore.createIndex('createdAt', 'createdAt', { unique: false });
          }

          // 4. Conflicts Store
          if (!db.objectStoreNames.contains(STORES.CONFLICTS)) {
            const confStore = db.createObjectStore(STORES.CONFLICTS, { keyPath: 'conflictId' });
            confStore.createIndex('isResolved', 'isResolved', { unique: false });
            confStore.createIndex('localSessionId', 'localSessionId', { unique: false });
          }

          // 5. Cached Rosters Store
          if (!db.objectStoreNames.contains(STORES.ROSTERS)) {
            const rosterStore = db.createObjectStore(STORES.ROSTERS, { keyPath: 'key' });
            rosterStore.createIndex('expiresAt', 'expiresAt', { unique: false });
          }

          // 6. Metadata Store
          if (!db.objectStoreNames.contains(STORES.METADATA)) {
            db.createObjectStore(STORES.METADATA, { keyPath: 'key' });
          }

          // 7. Audit Store
          if (!db.objectStoreNames.contains(STORES.AUDIT)) {
            const auditStore = db.createObjectStore(STORES.AUDIT, { keyPath: 'id' });
            auditStore.createIndex('timestamp', 'timestamp', { unique: false });
            auditStore.createIndex('eventType', 'eventType', { unique: false });
          }

          // 8. Offline Homework Drafts Store
          if (!db.objectStoreNames.contains(STORES.HOMEWORK_DRAFTS)) {
            const hwStore = db.createObjectStore(STORES.HOMEWORK_DRAFTS, { keyPath: 'localDraftId' });
            hwStore.createIndex('teacherId', 'teacherId', { unique: false });
            hwStore.createIndex('organizationId', 'organizationId', { unique: false });
            hwStore.createIndex('syncStatus', 'syncStatus', { unique: false });
            hwStore.createIndex('dueDate', 'dueDate', { unique: false });
          }

          // 9. Offline Homework Submissions Store
          if (!db.objectStoreNames.contains(STORES.HOMEWORK_SUBMISSIONS)) {
            const subStore = db.createObjectStore(STORES.HOMEWORK_SUBMISSIONS, { keyPath: 'localDraftId' });
            subStore.createIndex('studentId', 'studentId', { unique: false });
            subStore.createIndex('homeworkId', 'homeworkId', { unique: false });
            subStore.createIndex('status', 'status', { unique: false });
            subStore.createIndex('organizationId', 'organizationId', { unique: false });
          }

          // 10. Offline Homework Reviews Store
          if (!db.objectStoreNames.contains(STORES.HOMEWORK_REVIEWS)) {
            const revStore = db.createObjectStore(STORES.HOMEWORK_REVIEWS, { keyPath: 'localReviewId' });
            revStore.createIndex('teacherId', 'teacherId', { unique: false });
            revStore.createIndex('homeworkId', 'homeworkId', { unique: false });
            revStore.createIndex('submissionId', 'submissionId', { unique: false });
          }

          // 11. Cached Homework List Store
          if (!db.objectStoreNames.contains(STORES.CACHED_HOMEWORK)) {
            const cacheStore = db.createObjectStore(STORES.CACHED_HOMEWORK, { keyPath: 'id' });
            cacheStore.createIndex('expiresAt', 'expiresAt', { unique: false });
            cacheStore.createIndex('classId', 'classId', { unique: false });
          }
        };

        request.onsuccess = (event) => {
          this.db = (event.target as IDBOpenDBRequest).result;
          this.isReady = true;
          resolve(true);
        };

        request.onerror = (err) => {
          console.warn('Failed to open IndexedDB:', err);
          this.isReady = true;
          resolve(false);
        };
      } catch (err) {
        console.warn('IndexedDB initial exception:', err);
        this.isReady = true;
        resolve(false);
      }
    });

    return this.initPromise;
  }

  public isIndexedDBAvailable(): boolean {
    return this.db !== null;
  }

  // =========================================================================
  // OFFLINE ATTENDANCE SESSIONS
  // =========================================================================

  public async saveSession(session: OfflineAttendanceSession): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.SESSIONS, 'readwrite');
        const store = tx.objectStore(STORES.SESSIONS);
        const req = store.put(session);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.sessions.set(session.localSessionId, session);
  }

  public async getSession(localSessionId: string): Promise<OfflineAttendanceSession | null> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.SESSIONS, 'readonly');
        const store = tx.objectStore(STORES.SESSIONS);
        const req = store.get(localSessionId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    }
    return this.memoryStores.sessions.get(localSessionId) || null;
  }

  public async findSession(
    organizationId: string,
    campusId: string,
    classId: string,
    sectionId: string,
    date: string,
    attendanceType: string
  ): Promise<OfflineAttendanceSession | null> {
    const sessions = await this.getAllSessions(organizationId);
    return (
      sessions.find(
        (s) =>
          s.campusId === campusId &&
          s.classId === classId &&
          s.sectionId === sectionId &&
          s.date === date &&
          s.attendanceType === attendanceType
      ) || null
    );
  }

  public async getAllSessions(organizationId?: string): Promise<OfflineAttendanceSession[]> {
    await this.init();
    let result: OfflineAttendanceSession[] = [];
    if (this.db) {
      result = await new Promise<OfflineAttendanceSession[]>((resolve) => {
        const tx = this.db!.transaction(STORES.SESSIONS, 'readonly');
        const store = tx.objectStore(STORES.SESSIONS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      result = Array.from(this.memoryStores.sessions.values());
    }

    if (organizationId) {
      return result.filter((s) => s.organizationId === organizationId);
    }
    return result;
  }

  // =========================================================================
  // OFFLINE ATTENDANCE RECORDS
  // =========================================================================

  public async saveRecords(records: OfflineAttendanceRecord[]): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.RECORDS, 'readwrite');
        const store = tx.objectStore(STORES.RECORDS);
        records.forEach((r) => store.put(r));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
    records.forEach((r) => this.memoryStores.records.set(r.localRecordId, r));
  }

  public async getRecordsBySession(localSessionId: string): Promise<OfflineAttendanceRecord[]> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.RECORDS, 'readonly');
        const store = tx.objectStore(STORES.RECORDS);
        const index = store.index('localSessionId');
        const req = index.getAll(localSessionId);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    }
    return Array.from(this.memoryStores.records.values()).filter((r) => r.localSessionId === localSessionId);
  }

  public async getAllRecords(organizationId?: string): Promise<OfflineAttendanceRecord[]> {
    await this.init();
    let result: OfflineAttendanceRecord[] = [];
    if (this.db) {
      result = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.RECORDS, 'readonly');
        const store = tx.objectStore(STORES.RECORDS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      result = Array.from(this.memoryStores.records.values());
    }

    if (organizationId) {
      return result.filter((r) => r.organizationId === organizationId);
    }
    return result;
  }

  // =========================================================================
  // SYNC QUEUE OPERATIONS
  // =========================================================================

  public async enqueueOperation(op: SyncQueueOperation): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.SYNC_QUEUE, 'readwrite');
        const store = tx.objectStore(STORES.SYNC_QUEUE);
        const req = store.put(op);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.queue.set(op.operationId, op);
  }

  public async getQueueOperations(organizationId?: string): Promise<SyncQueueOperation[]> {
    await this.init();
    let result: SyncQueueOperation[] = [];
    if (this.db) {
      result = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.SYNC_QUEUE, 'readonly');
        const store = tx.objectStore(STORES.SYNC_QUEUE);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      result = Array.from(this.memoryStores.queue.values());
    }

    if (organizationId) {
      result = result.filter((o) => o.organizationId === organizationId);
    }
    return result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  public async updateQueueOperation(op: SyncQueueOperation): Promise<void> {
    return this.enqueueOperation(op);
  }

  public async removeQueueOperation(operationId: string): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.SYNC_QUEUE, 'readwrite');
        const store = tx.objectStore(STORES.SYNC_QUEUE);
        const req = store.delete(operationId);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.queue.delete(operationId);
  }

  // =========================================================================
  // CACHED ROSTERS
  // =========================================================================

  public async saveCachedRoster(roster: CachedClassRoster): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.ROSTERS, 'readwrite');
        const store = tx.objectStore(STORES.ROSTERS);
        const req = store.put(roster);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.rosters.set(roster.key, roster);
  }

  public async getCachedRoster(key: string): Promise<CachedClassRoster | null> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.ROSTERS, 'readonly');
        const store = tx.objectStore(STORES.ROSTERS);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    }
    return this.memoryStores.rosters.get(key) || null;
  }

  public async getAllCachedRosters(organizationId?: string): Promise<CachedClassRoster[]> {
    await this.init();
    let result: CachedClassRoster[] = [];
    if (this.db) {
      result = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.ROSTERS, 'readonly');
        const store = tx.objectStore(STORES.ROSTERS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      result = Array.from(this.memoryStores.rosters.values());
    }

    if (organizationId) {
      return result.filter((r) => r.organizationId === organizationId);
    }
    return result;
  }

  public async deleteCachedRoster(key: string): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.ROSTERS, 'readwrite');
        const store = tx.objectStore(STORES.ROSTERS);
        const req = store.delete(key);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
      });
    }
    this.memoryStores.rosters.delete(key);
  }

  // =========================================================================
  // SYNC CONFLICTS
  // =========================================================================

  public async saveConflict(conflict: SyncConflictRecord): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.CONFLICTS, 'readwrite');
        const store = tx.objectStore(STORES.CONFLICTS);
        const req = store.put(conflict);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.conflicts.set(conflict.conflictId, conflict);
  }

  public async getConflicts(organizationId?: string): Promise<SyncConflictRecord[]> {
    await this.init();
    let result: SyncConflictRecord[] = [];
    if (this.db) {
      result = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.CONFLICTS, 'readonly');
        const store = tx.objectStore(STORES.CONFLICTS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      result = Array.from(this.memoryStores.conflicts.values());
    }

    if (organizationId) {
      result = result.filter((c) => c.organizationId === organizationId);
    }
    return result;
  }

  public async getAllConflicts(organizationId?: string): Promise<SyncConflictRecord[]> {
    return this.getConflicts(organizationId);
  }

  public async resolveConflict(
    conflictId: string,
    resolution: Partial<SyncConflictRecord> | string,
    resolvedById?: string,
    resolvedByName?: string,
    resolutionReason?: string
  ): Promise<void> {
    await this.init();
    const conflicts = await this.getConflicts();
    const existing = conflicts.find((c) => c.conflictId === conflictId);
    if (!existing) return;

    const resObj =
      typeof resolution === 'string'
        ? {
            resolutionAction: resolution as any,
            resolvedById,
            resolvedByName,
            resolutionReason,
          }
        : resolution;

    const updated: SyncConflictRecord = {
      ...existing,
      ...resObj,
      isResolved: true,
      resolvedAt: new Date().toISOString(),
    };

    await this.saveConflict(updated);
  }

  // =========================================================================
  // OFFLINE AUDIT LOGS
  // =========================================================================

  public async logOfflineAudit(event: OfflineAuditEvent): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.AUDIT, 'readwrite');
        const store = tx.objectStore(STORES.AUDIT);
        store.put(event);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    this.memoryStores.audit.set(event.id, event);
  }

  public async getOfflineAuditLogs(organizationId?: string): Promise<OfflineAuditEvent[]> {
    await this.init();
    let result: OfflineAuditEvent[] = [];
    if (this.db) {
      result = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.AUDIT, 'readonly');
        const store = tx.objectStore(STORES.AUDIT);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      result = Array.from(this.memoryStores.audit.values());
    }

    if (organizationId) {
      result = result.filter((a) => a.organizationId === organizationId);
    }
    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  // =========================================================================
  // METADATA & CLEANUP
  // =========================================================================

  public async getMetadata<T>(key: string): Promise<T | null> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.METADATA, 'readonly');
        const store = tx.objectStore(STORES.METADATA);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result ? req.result.value : null);
        req.onerror = () => resolve(null);
      });
    }
    return (this.memoryStores.metadata.get(key) as T) || null;
  }

  public async setMetadata<T>(key: string, value: T): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.METADATA, 'readwrite');
        const store = tx.objectStore(STORES.METADATA);
        store.put({ key, value, updatedAt: new Date().toISOString() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    this.memoryStores.metadata.set(key, value);
  }

  public async clearAllExpiredData(): Promise<{ clearedRosters: number; clearedLogs: number }> {
    await this.init();
    const now = new Date().toISOString();
    const rosters = await this.getAllCachedRosters();
    let clearedRosters = 0;

    for (const r of rosters) {
      if (r.expiresAt && r.expiresAt < now) {
        await this.deleteCachedRoster(r.key);
        clearedRosters++;
      }
    }

    return { clearedRosters, clearedLogs: 0 };
  }

  public async clearTenantData(organizationId: string): Promise<void> {
    await this.init();
    const sessions = await this.getAllSessions(organizationId);
    const records = await this.getAllRecords(organizationId);
    const rosters = await this.getAllCachedRosters(organizationId);
    const queue = await this.getQueueOperations(organizationId);

    // Delete isolated records
    for (const r of rosters) await this.deleteCachedRoster(r.key);
    for (const q of queue) await this.removeQueueOperation(q.operationId);

    if (this.db) {
      const tx = this.db.transaction([STORES.SESSIONS, STORES.RECORDS], 'readwrite');
      const sessStore = tx.objectStore(STORES.SESSIONS);
      const recStore = tx.objectStore(STORES.RECORDS);
      sessions.forEach((s) => sessStore.delete(s.localSessionId));
      records.forEach((r) => recStore.delete(r.localRecordId));
    } else {
      sessions.forEach((s) => this.memoryStores.sessions.delete(s.localSessionId));
      records.forEach((r) => this.memoryStores.records.delete(r.localRecordId));
    }
  }

  // =========================================================================
  // OFFLINE HOMEWORK DRAFTS (TEACHER)
  // =========================================================================

  public async saveHomeworkDraft(draft: OfflineHomeworkDraft): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_DRAFTS, 'readwrite');
        const store = tx.objectStore(STORES.HOMEWORK_DRAFTS);
        const req = store.put(draft);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.homeworkDrafts.set(draft.localDraftId, draft);
  }

  public async getHomeworkDraft(localDraftId: string): Promise<OfflineHomeworkDraft | null> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_DRAFTS, 'readonly');
        const store = tx.objectStore(STORES.HOMEWORK_DRAFTS);
        const req = store.get(localDraftId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    }
    return this.memoryStores.homeworkDrafts.get(localDraftId) || null;
  }

  public async getAllHomeworkDrafts(organizationId?: string, teacherId?: string): Promise<OfflineHomeworkDraft[]> {
    await this.init();
    let drafts: OfflineHomeworkDraft[] = [];
    if (this.db) {
      drafts = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_DRAFTS, 'readonly');
        const store = tx.objectStore(STORES.HOMEWORK_DRAFTS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      drafts = Array.from(this.memoryStores.homeworkDrafts.values());
    }

    if (organizationId) {
      drafts = drafts.filter((d) => d.organizationId === organizationId);
    }
    if (teacherId) {
      drafts = drafts.filter((d) => d.teacherId === teacherId);
    }
    return drafts.sort((a, b) => new Date(b.localUpdatedAt).getTime() - new Date(a.localUpdatedAt).getTime());
  }

  public async deleteHomeworkDraft(localDraftId: string): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_DRAFTS, 'readwrite');
        const store = tx.objectStore(STORES.HOMEWORK_DRAFTS);
        store.delete(localDraftId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    this.memoryStores.homeworkDrafts.delete(localDraftId);
  }

  // =========================================================================
  // OFFLINE SUBMISSION DRAFTS (STUDENT)
  // =========================================================================

  public async saveSubmissionDraft(submission: OfflineSubmissionDraft): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_SUBMISSIONS, 'readwrite');
        const store = tx.objectStore(STORES.HOMEWORK_SUBMISSIONS);
        const req = store.put(submission);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.homeworkSubmissions.set(submission.localDraftId, submission);
  }

  public async getSubmissionDraft(localDraftId: string): Promise<OfflineSubmissionDraft | null> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_SUBMISSIONS, 'readonly');
        const store = tx.objectStore(STORES.HOMEWORK_SUBMISSIONS);
        const req = store.get(localDraftId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    }
    return this.memoryStores.homeworkSubmissions.get(localDraftId) || null;
  }

  public async getAllSubmissionDrafts(studentId?: string, organizationId?: string): Promise<OfflineSubmissionDraft[]> {
    await this.init();
    let submissions: OfflineSubmissionDraft[] = [];
    if (this.db) {
      submissions = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_SUBMISSIONS, 'readonly');
        const store = tx.objectStore(STORES.HOMEWORK_SUBMISSIONS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      submissions = Array.from(this.memoryStores.homeworkSubmissions.values());
    }

    if (organizationId) {
      submissions = submissions.filter((s) => s.organizationId === organizationId);
    }
    if (studentId) {
      submissions = submissions.filter((s) => s.studentId === studentId);
    }
    return submissions.sort((a, b) => new Date(b.localUpdatedAt).getTime() - new Date(a.localUpdatedAt).getTime());
  }

  public async deleteSubmissionDraft(localDraftId: string): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_SUBMISSIONS, 'readwrite');
        const store = tx.objectStore(STORES.HOMEWORK_SUBMISSIONS);
        store.delete(localDraftId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    this.memoryStores.homeworkSubmissions.delete(localDraftId);
  }

  // =========================================================================
  // OFFLINE HOMEWORK REVIEWS (TEACHER GRADING)
  // =========================================================================

  public async saveHomeworkReviewDraft(review: OfflineHomeworkReviewDraft): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve, reject) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_REVIEWS, 'readwrite');
        const store = tx.objectStore(STORES.HOMEWORK_REVIEWS);
        const req = store.put(review);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
    this.memoryStores.homeworkReviews.set(review.localReviewId, review);
  }

  public async getAllHomeworkReviewDrafts(teacherId?: string, organizationId?: string): Promise<OfflineHomeworkReviewDraft[]> {
    await this.init();
    let reviews: OfflineHomeworkReviewDraft[] = [];
    if (this.db) {
      reviews = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_REVIEWS, 'readonly');
        const store = tx.objectStore(STORES.HOMEWORK_REVIEWS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      reviews = Array.from(this.memoryStores.homeworkReviews.values());
    }

    if (organizationId) {
      reviews = reviews.filter((r) => r.organizationId === organizationId);
    }
    if (teacherId) {
      reviews = reviews.filter((r) => r.teacherId === teacherId);
    }
    return reviews;
  }

  public async deleteHomeworkReviewDraft(localReviewId: string): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.HOMEWORK_REVIEWS, 'readwrite');
        const store = tx.objectStore(STORES.HOMEWORK_REVIEWS);
        store.delete(localReviewId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    this.memoryStores.homeworkReviews.delete(localReviewId);
  }

  // =========================================================================
  // CACHED READ-ONLY HOMEWORK LIST (FOR OFFLINE BROWSING)
  // =========================================================================

  public async cacheHomeworkList(items: OfflineCachedHomeworkItem[]): Promise<void> {
    await this.init();
    if (this.db) {
      return new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.CACHED_HOMEWORK, 'readwrite');
        const store = tx.objectStore(STORES.CACHED_HOMEWORK);
        items.forEach((it) => store.put(it));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
    items.forEach((it) => this.memoryStores.cachedHomework.set(it.id, it));
  }

  public async getCachedHomeworkList(organizationId?: string): Promise<OfflineCachedHomeworkItem[]> {
    await this.init();
    let list: OfflineCachedHomeworkItem[] = [];
    if (this.db) {
      list = await new Promise((resolve) => {
        const tx = this.db!.transaction(STORES.CACHED_HOMEWORK, 'readonly');
        const store = tx.objectStore(STORES.CACHED_HOMEWORK);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
    } else {
      list = Array.from(this.memoryStores.cachedHomework.values());
    }

    if (organizationId) {
      list = list.filter((i) => i.organizationId === organizationId);
    }
    return list;
  }

  // =========================================================================
  // SHARED DEVICE SECURITY & STORAGE DIAGNOSTICS
  // =========================================================================

  /**
   * Account Switch / Logout Sanitization
   * Purges offline drafts belonging to the previous user to prevent data leakage on shared devices.
   */
  public async clearUserOfflineDrafts(userId: string): Promise<{ clearedDrafts: number; clearedSubmissions: number }> {
    await this.init();
    const drafts = await this.getAllHomeworkDrafts(undefined, userId);
    const submissions = await this.getAllSubmissionDrafts(userId);

    for (const d of drafts) {
      await this.deleteHomeworkDraft(d.localDraftId);
    }
    for (const s of submissions) {
      await this.deleteSubmissionDraft(s.localDraftId);
    }

    return {
      clearedDrafts: drafts.length,
      clearedSubmissions: submissions.length,
    };
  }

  /**
   * Get Storage Diagnostics (Used by PWA and Sync Centers)
   */
  public async getStorageDiagnostics(organizationId?: string) {
    await this.init();
    const sessions = await this.getAllSessions(organizationId);
    const records = await this.getAllRecords(organizationId);
    const queue = await this.getQueueOperations(organizationId);
    const conflicts = await this.getAllConflicts(organizationId);
    const rosters = await this.getAllCachedRosters(organizationId);
    const drafts = await this.getAllHomeworkDrafts(organizationId);
    const submissions = await this.getAllSubmissionDrafts(undefined, organizationId);
    const reviews = await this.getAllHomeworkReviewDrafts(undefined, organizationId);
    const cachedHomework = await this.getCachedHomeworkList(organizationId);

    // Rough byte estimation
    const jsonString = JSON.stringify({
      sessions,
      records,
      queue,
      conflicts,
      rosters,
      drafts,
      submissions,
      reviews,
      cachedHomework,
    });
    const estimatedBytes = new Blob([jsonString]).size;

    return {
      totalSessions: sessions.length,
      totalRecords: records.length,
      pendingQueue: queue.length,
      activeConflicts: conflicts.filter((c) => !c.isResolved).length,
      cachedRosters: rosters.length,
      homeworkDrafts: drafts.length,
      homeworkSubmissions: submissions.length,
      homeworkReviews: reviews.length,
      cachedHomework: cachedHomework.length,
      estimatedBytes,
      isIndexedDBAvailable: this.isIndexedDBAvailable(),
    };
  }
}

export const offlineStorageEngine = OfflineStorageEngine.getInstance();

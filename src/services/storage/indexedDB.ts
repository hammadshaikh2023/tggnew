/**
 * The Great Garden School OS - IndexedDB Offline-First Persistence Layer
 * Provides robust offline storage for teachers and staff (Attendance, Timetable, Drafts)
 * with sync status, retry queue, and conflict detection.
 */

import { OfflineSyncQueueItem } from '../../types/attendance';

const DB_NAME = 'TGG_SchoolOS_OfflineDB';
const DB_VERSION = 1;

export interface OfflineAttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  date: string;
  status: string;
  remarks?: string;
  classSectionId: string;
  syncStatus: 'synced' | 'pending_sync' | 'conflict';
  updatedAt: string;
}

class OfflineStorageEngine {
  private db: IDBDatabase | null = null;
  private isSupported: boolean;

  constructor() {
    this.isSupported = typeof window !== 'undefined' && 'indexedDB' in window;
  }

  public async init(): Promise<boolean> {
    if (!this.isSupported) return false;

    return new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Store 1: Offline Attendance
        if (!db.objectStoreNames.contains('attendance')) {
          const store = db.createObjectStore('attendance', { keyPath: 'id' });
          store.createIndex('date', 'date', { unique: false });
          store.createIndex('syncStatus', 'syncStatus', { unique: false });
        }

        // Store 2: Sync Queue
        if (!db.objectStoreNames.contains('sync_queue')) {
          const queueStore = db.createObjectStore('sync_queue', { keyPath: 'id' });
          queueStore.createIndex('status', 'status', { unique: false });
          queueStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Store 3: Cached Academic Data (Timetable, Classes, Students)
        if (!db.objectStoreNames.contains('cached_reference_data')) {
          db.createObjectStore('cached_reference_data', { keyPath: 'key' });
        }
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve(true);
      };

      request.onerror = () => {
        console.warn('IndexedDB initialization failed, falling back to in-memory/localStorage');
        resolve(false);
      };
    });
  }

  public async queueSyncAction(item: Omit<OfflineSyncQueueItem, 'id' | 'timestamp' | 'retryCount' | 'status'>): Promise<string> {
    const id = `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullItem: OfflineSyncQueueItem = {
      ...item,
      id,
      timestamp: Date.now(),
      retryCount: 0,
      status: 'pending',
    };

    if (this.db) {
      try {
        const tx = this.db.transaction('sync_queue', 'readwrite');
        const store = tx.objectStore('sync_queue');
        store.put(fullItem);
      } catch (err) {
        console.error('Failed to write to IndexedDB queue', err);
      }
    }

    // Also trigger custom event for live UI listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tgg_offline_queue_updated', { detail: fullItem }));
    }

    return id;
  }

  public async getPendingQueueCount(): Promise<number> {
    if (!this.db) return 0;
    return new Promise((resolve) => {
      try {
        const tx = this.db!.transaction('sync_queue', 'readonly');
        const store = tx.objectStore('sync_queue');
        const countReq = store.count();
        countReq.onsuccess = () => resolve(countReq.result);
        countReq.onerror = () => resolve(0);
      } catch {
        resolve(0);
      }
    });
  }

  public async getAllQueueItems(): Promise<OfflineSyncQueueItem[]> {
    if (!this.db) return [];
    return new Promise((resolve) => {
      try {
        const tx = this.db!.transaction('sync_queue', 'readonly');
        const store = tx.objectStore('sync_queue');
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  public async clearQueueItem(id: string): Promise<void> {
    if (!this.db) return;
    try {
      const tx = this.db.transaction('sync_queue', 'readwrite');
      const store = tx.objectStore('sync_queue');
      store.delete(id);
    } catch (e) {
      console.error(e);
    }
  }
}

export const offlineStorage = new OfflineStorageEngine();

/**
 * The Great Garden School OS - Offline-First Attendance & Sync Engine Types (Phase 8D)
 * Enterprise PWA synchronization, IndexedDB schemas, conflict resolution,
 * idempotency models, and network state management.
 */

import { AttendanceStatus, AttendanceType } from './attendance';

export type NetworkConnectionState = 'online' | 'offline' | 'reconnecting' | 'unstable';

export type SyncOperationType =
  | 'CREATE_SESSION'
  | 'UPDATE_SESSION'
  | 'SAVE_RECORDS_BATCH'
  | 'UPDATE_RECORD'
  | 'SUBMIT_SESSION'
  | 'LOCK_SESSION'
  | 'HOMEWORK_CREATE'
  | 'HOMEWORK_UPDATE'
  | 'HOMEWORK_PUBLISH'
  | 'HOMEWORK_ARCHIVE'
  | 'HOMEWORK_DELETE'
  | 'HOMEWORK_SUBMISSION_CREATE'
  | 'HOMEWORK_SUBMISSION_UPDATE'
  | 'HOMEWORK_SUBMISSION_FINALIZE'
  | 'HOMEWORK_GRADE_SUBMIT'
  | 'HOMEWORK_RESUBMISSION_REQUEST';

export type SyncItemStatus = 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict' | 'rejected';

export type LocalAttendanceStatus = 'LOCAL_DRAFT' | 'LOCAL_SAVED' | 'PENDING_SYNC' | 'SYNCING' | 'SYNCED' | 'CONFLICT' | 'FAILED' | 'EXPIRED';

export type SyncConflictType =
  | 'SERVER_UPDATED'
  | 'RECORD_LOCKED'
  | 'PERMISSION_CHANGED'
  | 'ENROLLMENT_CHANGED'
  | 'DUPLICATE'
  | 'SESSION_CHANGED'
  | 'ACADEMIC_YEAR_CLOSED'
  | 'INVALID_RECORD'
  | 'UNKNOWN_CONFLICT';

export type ConflictResolutionAction =
  | 'USE_SERVER'
  | 'USE_LOCAL_OVERWRITE'
  | 'CREATE_CORRECTION_REQUEST'
  | 'DISCARD_LOCAL'
  | 'MANUAL_MERGE';

/**
 * Cached minimal student record for offline roster marking (Data-Minimization principle)
 * Sensitive medical, financial, and private guardian details are intentionally EXCLUDED.
 */
export interface CachedOfflineStudent {
  studentId: string;
  enrollmentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  avatarUrl?: string;
  gender?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  campusId: string;
  isActive: boolean;
}

/**
 * Cached Class Roster for Authorized Offline Attendance Taking
 */
export interface CachedClassRoster {
  key: string; // `${organizationId}_${campusId}_${academicYearId}_${classId}_${sectionId}`
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  rosterVersion: number;
  rosterHash: string;
  cachedAt: string; // ISO date string
  expiresAt: string; // ISO date string (e.g. 7 days)
  cachedByUserId: string;
  students: CachedOfflineStudent[];
  totalStudents: number;
}

/**
 * Offline Attendance Session stored in IndexedDB
 */
export interface OfflineAttendanceSession {
  localSessionId: string;
  serverSessionId?: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  termId?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  date: string; // YYYY-MM-DD
  attendanceType: AttendanceType;
  periodNumber?: number;
  subjectId?: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  halfDayCount: number;
  notMarkedCount: number;
  localStatus: LocalAttendanceStatus;
  syncStatus: SyncItemStatus;
  rosterVersion: number;
  markedById: string;
  markedByName: string;
  markedByRole: string;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt?: string;
  action: 'save_draft' | 'submit' | 'lock';
  lockReason?: string;
}

/**
 * Offline Attendance Record stored in IndexedDB
 */
export interface OfflineAttendanceRecord {
  localRecordId: string;
  serverRecordId?: string;
  localSessionId: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  enrollmentId: string;
  classId: string;
  sectionId: string;
  date: string;
  attendanceType: AttendanceType;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
  isConfidentialNote?: boolean;
  markedById: string;
  markedByName: string;
  localCreatedAt: string;
  localUpdatedAt: string;
  serverUpdatedAt?: string;
  serverVersion?: number;
  syncState: SyncItemStatus;
  idempotencyKey: string;
}

/**
 * Item in the persistent synchronization queue
 */
export interface SyncQueueOperation {
  operationId: string;
  entityType:
    | 'ATTENDANCE_SESSION'
    | 'ATTENDANCE_RECORD_BATCH'
    | 'ATTENDANCE_CORRECTION'
    | 'HOMEWORK_ASSIGNMENT'
    | 'HOMEWORK_SUBMISSION'
    | 'HOMEWORK_REVIEW';
  entityId: string;
  operationType: SyncOperationType;
  organizationId: string;
  campusId: string;
  userId: string;
  userRole: string;
  userName: string;
  createdAt: string;
  lastAttemptAt?: string;
  nextRetryAt?: string;
  retryCount: number;
  maxRetries: number;
  status: SyncItemStatus;
  isRetryable: boolean;
  idempotencyKey: string;
  payload: {
    session?: OfflineAttendanceSession;
    records?: OfflineAttendanceRecord[];
    action?: 'save_draft' | 'submit' | 'lock' | 'create_homework' | 'update_homework' | 'publish_homework' | 'submit_homework' | 'review_homework';
    homeworkDraft?: any;
    submissionDraft?: any;
    reviewDraft?: any;
  };
  lastError?: {
    code: string;
    message: string;
    timestamp: string;
    httpStatus?: number;
  };
}

/**
 * Synchronization Conflict Record
 */
export interface SyncConflictRecord {
  conflictId: string;
  operationId: string;
  localSessionId: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  date: string;
  attendanceType: AttendanceType;
  studentId?: string;
  studentName?: string;
  rollNumber?: string;
  conflictType: SyncConflictType;
  localValue: {
    status?: AttendanceStatus;
    sessionStatus?: string;
    notes?: string;
    markedAt: string;
    markedByName: string;
    rosterVersion?: number;
  };
  serverValue: {
    status?: AttendanceStatus;
    sessionStatus?: string;
    notes?: string;
    updatedAt: string;
    updatedByName: string;
    locked?: boolean;
    lockedReason?: string;
    currentEnrollmentSection?: string;
  };
  detectedAt: string;
  reason: string;
  isResolved: boolean;
  resolutionAction?: ConflictResolutionAction;
  resolvedAt?: string;
  resolvedById?: string;
  resolvedByName?: string;
  resolutionNotes?: string;
}

/**
 * Server Batch Synchronization Request Payload
 */
export interface ServerBatchSyncRequest {
  idempotencyKey: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  classId: string;
  sectionId: string;
  date: string;
  attendanceType: AttendanceType;
  action: 'save_draft' | 'submit' | 'lock';
  clientTimestamp: string;
  rosterVersion: number;
  markedById: string;
  markedByName: string;
  markedByRole: string;
  lockReason?: string;
  records: {
    localRecordId: string;
    studentId: string;
    enrollmentId: string;
    status: AttendanceStatus;
    checkInTime?: string;
    checkOutTime?: string;
    notes?: string;
    isConfidentialNote?: boolean;
    localUpdatedAt: string;
    serverVersion?: number;
  }[];
}

/**
 * Per-Record Synchronization Result from Server
 */
export interface ServerRecordSyncResult {
  localRecordId: string;
  serverRecordId: string;
  studentId: string;
  status: 'synced' | 'conflict' | 'rejected' | 'duplicate_replayed';
  message?: string;
  conflictDetails?: SyncConflictRecord;
}

/**
 * Overall Batch Synchronization Result from Server
 */
export interface ServerBatchSyncResponse {
  idempotencyKey: string;
  serverSessionId: string;
  status: 'full_success' | 'partial_success' | 'conflict' | 'rejected' | 'failed';
  totalSubmitted: number;
  syncedCount: number;
  conflictCount: number;
  rejectedCount: number;
  duplicateCount: number;
  serverTimestamp: string;
  recordResults: ServerRecordSyncResult[];
  conflicts: SyncConflictRecord[];
  sessionStatus: 'draft' | 'in_progress' | 'submitted' | 'locked';
  message: string;
}

/**
 * Offline Sync State & Metrics Summary
 */
export interface SyncStateMetrics {
  connectionState: NetworkConnectionState;
  isOnline: boolean;
  isSyncing: boolean;
  lastSuccessfulSyncAt: string | null;
  pendingCount: number;
  failedCount: number;
  conflictCount: number;
  cachedRosterCount: number;
  totalOfflineRecordsCount: number;
  unresolvedConflicts: SyncConflictRecord[];
  isBackgroundSyncSupported: boolean;
  isIndexedDBAvailable: boolean;
}

/**
 * Offline Audit Event
 */
export interface OfflineAuditEvent {
  id: string;
  organizationId: string;
  campusId: string;
  userId: string;
  userName: string;
  userRole: string;
  eventType:
    | 'OFFLINE_ATTENDANCE_SAVED'
    | 'OFFLINE_SYNC_STARTED'
    | 'OFFLINE_SYNC_COMPLETED'
    | 'OFFLINE_SYNC_FAILED'
    | 'ATTENDANCE_CONFLICT_DETECTED'
    | 'ATTENDANCE_CONFLICT_RESOLVED'
    | 'OFFLINE_RECORD_REJECTED'
    | 'OFFLINE_ROSTER_CACHED'
    | 'OFFLINE_CACHE_CLEARED'
    | 'LOGOUT_UNSYNCED_DATA_WARNING'
    | 'NETWORK_STATE_CHANGED';
  timestamp: string;
  isLocalEvent: boolean;
  details: Record<string, unknown>;
}

/**
 * Development Simulation Configuration
 */
export interface NetworkSimulationConfig {
  simulatedState: 'real' | 'force_offline' | 'force_online' | 'slow_network' | 'server_error';
  simulateSaveDrop: boolean;
  simulateSyncDrop: boolean;
  simulateServerError: boolean;
  simulateLockedSession: boolean;
  simulatePermissionRevoked: boolean;
  simulateStudentTransferred: boolean;
  simulateServerUpdateConflict: boolean;
  simulateDuplicateReplay: boolean;
  latencyMs: number;
}

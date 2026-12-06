/**
 * The Great Garden School OS - Offline Attendance Service (Phase 8D)
 * Provides local attendance recording, optimistic UI mutations, IndexedDB persistence,
 * and seamless background queue ingestion.
 */

import {
  OfflineAttendanceSession,
  OfflineAttendanceRecord,
  SyncQueueOperation,
  LocalAttendanceStatus,
} from '../../../types/attendanceOffline';
import { AttendanceStatus, AttendanceType } from '../../../types/attendance';
import { offlineStorageEngine } from './offlineStorageEngine';
import { offlineRosterCacheService } from './offlineRosterCacheService';
import { studentEnrollmentService } from '../../students/studentEnrollmentService';
import { academicYearService } from '../../academic/academicYearService';
import { authService } from '../../auth/authService';
import { networkStatusService } from './networkStatusService';

export interface SaveOfflineAttendancePayload {
  organizationId: string;
  campusId: string;
  academicYearId: string;
  classId: string;
  sectionId: string;
  date: string;
  attendanceType: AttendanceType;
  action: 'save_draft' | 'submit' | 'lock';
  records: {
    studentId: string;
    status: AttendanceStatus;
    checkInTime?: string;
    checkOutTime?: string;
    notes?: string;
    isConfidentialNote?: boolean;
  }[];
  lockReason?: string;
}

export class OfflineAttendanceService {
  private static instance: OfflineAttendanceService;

  private constructor() {}

  public static getInstance(): OfflineAttendanceService {
    if (!OfflineAttendanceService.instance) {
      OfflineAttendanceService.instance = new OfflineAttendanceService();
    }
    return OfflineAttendanceService.instance;
  }

  /**
   * Save attendance locally into IndexedDB and enqueue for sync.
   * Works fully offline without network availability.
   */
  public async saveAttendanceOffline(payload: SaveOfflineAttendancePayload): Promise<{
    session: OfflineAttendanceSession;
    records: OfflineAttendanceRecord[];
    operationId: string;
  }> {
    const session = authService.getSession();
    const nowIso = new Date().toISOString();

    // 1. Resolve Roster (from cached offline store or in-memory)
    let cachedRoster = await offlineRosterCacheService.getCachedRoster(
      payload.organizationId,
      payload.campusId,
      payload.academicYearId,
      payload.classId,
      payload.sectionId
    );

    // If not cached, try live roster service and auto-cache
    if (!cachedRoster) {
      const liveRoster = studentEnrollmentService.getSectionRosterSummary(
        payload.sectionId,
        payload.classId,
        payload.academicYearId
      );
      if (liveRoster) {
        cachedRoster = await offlineRosterCacheService.cacheRoster(
          payload.organizationId,
          payload.campusId,
          payload.academicYearId,
          payload.classId,
          payload.sectionId
        );
      }
    }

    if (!cachedRoster) {
      throw new Error('Class roster not found locally or in offline cache. Please connect to download roster.');
    }

    const ay = academicYearService.getAcademicYearById(payload.academicYearId);

    // 2. Generate local identifiers & Idempotency key
    const localSessionId = `local_sess_${payload.organizationId}_${payload.campusId}_${payload.classId}_${payload.sectionId}_${payload.date}_${payload.attendanceType}`;
    const idempotencyKey = `att_sync_${payload.organizationId}_${payload.campusId}_${payload.academicYearId}_${payload.classId}_${payload.sectionId}_${payload.date}_${payload.attendanceType}_${Date.now()}`;

    // 3. Calculate status counts
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let halfDayCount = 0;

    const processedRecords: OfflineAttendanceRecord[] = [];

    payload.records.forEach((recordItem) => {
      const student = cachedRoster!.students.find((s) => s.studentId === recordItem.studentId);
      if (!student) return;

      switch (recordItem.status) {
        case 'present':
          presentCount++;
          break;
        case 'absent':
          absentCount++;
          break;
        case 'late':
          lateCount++;
          break;
        case 'excused':
        case 'medical':
        case 'leave':
          excusedCount++;
          break;
        case 'half_day':
        case 'early_departure':
          halfDayCount++;
          break;
      }

      const localRecordId = `local_rec_${localSessionId}_${recordItem.studentId}`;
      const rec: OfflineAttendanceRecord = {
        localRecordId,
        localSessionId,
        organizationId: payload.organizationId,
        campusId: payload.campusId,
        academicYearId: payload.academicYearId,
        studentId: recordItem.studentId,
        studentName: student.studentName,
        admissionNumber: student.admissionNumber,
        rollNumber: student.rollNumber,
        enrollmentId: student.enrollmentId,
        classId: payload.classId,
        sectionId: payload.sectionId,
        date: payload.date,
        attendanceType: payload.attendanceType,
        status: recordItem.status,
        checkInTime: recordItem.checkInTime || (recordItem.status === 'present' ? '07:45' : recordItem.status === 'late' ? '08:20' : undefined),
        checkOutTime: recordItem.checkOutTime || (recordItem.status === 'present' || recordItem.status === 'late' ? '15:30' : undefined),
        notes: recordItem.notes?.trim(),
        isConfidentialNote: recordItem.isConfidentialNote,
        markedById: session?.userId || 'usr_teacher',
        markedByName: session?.fullName || 'Teacher',
        localCreatedAt: nowIso,
        localUpdatedAt: nowIso,
        syncState: 'pending',
        idempotencyKey,
      };

      processedRecords.push(rec);
    });

    const totalStudents = cachedRoster.totalStudents;
    const notMarkedCount = Math.max(0, totalStudents - (presentCount + absentCount + lateCount + excusedCount + halfDayCount));

    const localStatus: LocalAttendanceStatus =
      payload.action === 'save_draft' ? 'LOCAL_DRAFT' : 'LOCAL_SAVED';

    const offlineSession: OfflineAttendanceSession = {
      localSessionId,
      organizationId: payload.organizationId,
      campusId: payload.campusId,
      campusName: cachedRoster.campusName,
      academicYearId: payload.academicYearId,
      academicYearName: ay?.name || cachedRoster.academicYearName,
      classId: payload.classId,
      className: cachedRoster.className,
      sectionId: payload.sectionId,
      sectionName: cachedRoster.sectionName,
      date: payload.date,
      attendanceType: payload.attendanceType,
      totalStudents,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      halfDayCount,
      notMarkedCount,
      localStatus,
      syncStatus: 'pending',
      rosterVersion: cachedRoster.rosterVersion,
      markedById: session?.userId || 'usr_teacher',
      markedByName: session?.fullName || 'Teacher',
      markedByRole: session?.activeRole || 'teacher',
      createdAt: nowIso,
      updatedAt: nowIso,
      action: payload.action,
      lockReason: payload.lockReason,
    };

    // 4. Save to IndexedDB Stores
    await offlineStorageEngine.saveSession(offlineSession);
    await offlineStorageEngine.saveRecords(processedRecords);

    // 5. Enqueue Sync Operation
    const operationId = `op_sync_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const syncOp: SyncQueueOperation = {
      operationId,
      entityType: 'ATTENDANCE_SESSION',
      entityId: localSessionId,
      operationType: payload.action === 'lock' ? 'LOCK_SESSION' : payload.action === 'submit' ? 'SUBMIT_SESSION' : 'SAVE_RECORDS_BATCH',
      organizationId: payload.organizationId,
      campusId: payload.campusId,
      userId: session?.userId || 'usr_teacher',
      userRole: session?.activeRole || 'teacher',
      userName: session?.fullName || 'Teacher',
      createdAt: nowIso,
      retryCount: 0,
      maxRetries: 5,
      status: 'pending',
      isRetryable: true,
      idempotencyKey,
      payload: {
        session: offlineSession,
        records: processedRecords,
        action: payload.action,
      },
    };

    await offlineStorageEngine.enqueueOperation(syncOp);

    // 6. Log Offline Audit Event
    await offlineStorageEngine.logOfflineAudit({
      id: `aud_off_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: payload.organizationId,
      campusId: payload.campusId,
      userId: session?.userId || 'usr_teacher',
      userName: session?.fullName || 'Teacher',
      userRole: session?.activeRole || 'teacher',
      eventType: 'OFFLINE_ATTENDANCE_SAVED',
      timestamp: nowIso,
      isLocalEvent: true,
      details: {
        localSessionId,
        className: cachedRoster.className,
        sectionName: cachedRoster.sectionName,
        recordsCount: processedRecords.length,
        action: payload.action,
        idempotencyKey,
        isOnline: networkStatusService.isOnline(),
      },
    });

    // Notify live listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tgg_offline_attendance_saved', {
          detail: { session: offlineSession, recordsCount: processedRecords.length },
        })
      );
    }

    return {
      session: offlineSession,
      records: processedRecords,
      operationId,
    };
  }

  public async getLocalSession(
    organizationId: string,
    campusId: string,
    classId: string,
    sectionId: string,
    date: string,
    attendanceType: string
  ): Promise<OfflineAttendanceSession | null> {
    return offlineStorageEngine.findSession(organizationId, campusId, classId, sectionId, date, attendanceType);
  }

  public async getLocalRecordsForSession(localSessionId: string): Promise<OfflineAttendanceRecord[]> {
    return offlineStorageEngine.getRecordsBySession(localSessionId);
  }

  public async getAllLocalSessions(organizationId?: string): Promise<OfflineAttendanceSession[]> {
    return offlineStorageEngine.getAllSessions(organizationId);
  }
}

export const offlineAttendanceService = OfflineAttendanceService.getInstance();

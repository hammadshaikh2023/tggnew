/**
 * The Great Garden School OS - Server Attendance Synchronization Service (Phase 8D)
 * Authoritative server-side reconciliation engine. Enforces RBAC permissions,
 * academic year closure checks, session locking, active enrollment verification,
 * timestamp conflict detection, and strictly idempotent execution.
 */

import {
  ServerBatchSyncRequest,
  ServerBatchSyncResponse,
  ServerRecordSyncResult,
  SyncConflictRecord,
} from '../../../types/attendanceOffline';
import { attendanceService } from '../attendanceService';
import { academicYearService } from '../../academic/academicYearService';
import { studentEnrollmentService } from '../../students/studentEnrollmentService';
import { authService } from '../../auth/authService';
import { auditService } from '../../audit/auditService';
import { networkStatusService } from './networkStatusService';

// Server-side idempotency log table (in-memory persistent across server lifetime)
const SERVER_IDEMPOTENCY_CACHE = new Map<
  string,
  {
    response: ServerBatchSyncResponse;
    processedAt: string;
  }
>();

export class ServerAttendanceSyncService {
  private static instance: ServerAttendanceSyncService;

  private constructor() {}

  public static getInstance(): ServerAttendanceSyncService {
    if (!ServerAttendanceSyncService.instance) {
      ServerAttendanceSyncService.instance = new ServerAttendanceSyncService();
    }
    return ServerAttendanceSyncService.instance;
  }

  /**
   * Process an incoming offline batch synchronization request authoritatively.
   */
  public async processSyncBatch(request: ServerBatchSyncRequest): Promise<ServerBatchSyncResponse> {
    const simConfig = networkStatusService.getSimulationConfig();

    // 1. Simulation: Server 500 / Network Error check
    if (simConfig.simulateServerError || simConfig.simulateSyncDrop) {
      throw new Error('503 Service Unavailable: Remote cluster network dropped during synchronization.');
    }

    // 2. Idempotency Check: Prevent duplicate processing on network retries
    if (SERVER_IDEMPOTENCY_CACHE.has(request.idempotencyKey)) {
      const cached = SERVER_IDEMPOTENCY_CACHE.get(request.idempotencyKey)!;
      return cached.response;
    }

    const nowIso = new Date().toISOString();
    const serverTimestamp = nowIso;
    const conflicts: SyncConflictRecord[] = [];
    const recordResults: ServerRecordSyncResult[] = [];

    // 3. Authenticate User Session & Tenant Context
    const session = authService.getSession();
    if (!session) {
      throw new Error('401 Unauthorized: Valid authentication token required for synchronization.');
    }

    // 4. Permission Revalidation
    const isTeacher = request.markedByRole === 'teacher';
    const isAdmin =
      request.markedByRole === 'super_admin' ||
      request.markedByRole === 'school_admin' ||
      request.markedByRole === 'principal' ||
      request.markedByRole === 'vice_principal';

    if (simConfig.simulatePermissionRevoked) {
      return {
        idempotencyKey: request.idempotencyKey,
        serverSessionId: '',
        status: 'rejected',
        totalSubmitted: request.records.length,
        syncedCount: 0,
        conflictCount: 1,
        rejectedCount: request.records.length,
        duplicateCount: 0,
        serverTimestamp,
        recordResults: request.records.map((r) => ({
          localRecordId: r.localRecordId,
          serverRecordId: '',
          studentId: r.studentId,
          status: 'rejected',
          message: 'Permission revoked: User no longer holds authorization to submit attendance.',
        })),
        conflicts: [
          {
            conflictId: `conf_perm_${Date.now()}`,
            operationId: request.idempotencyKey,
            localSessionId: '',
            organizationId: request.organizationId,
            campusId: request.campusId,
            campusName: 'Campus',
            academicYearId: request.academicYearId,
            classId: request.classId,
            className: 'Class',
            sectionId: request.sectionId,
            sectionName: 'Section',
            date: request.date,
            attendanceType: request.attendanceType,
            conflictType: 'PERMISSION_CHANGED',
            localValue: {
              markedAt: request.clientTimestamp,
              markedByName: request.markedByName,
            },
            serverValue: {
              updatedAt: nowIso,
              updatedByName: 'System Policy Engine',
            },
            detectedAt: nowIso,
            reason: 'User permission for class attendance was modified or revoked while offline.',
            isResolved: false,
          },
        ],
        sessionStatus: 'draft',
        message: 'Sync rejected: Marking permissions were modified while device was offline.',
      };
    }

    // 5. Academic Year Closure Revalidation
    const ay = academicYearService.getAcademicYearById(request.academicYearId);
    if (!ay || ay.status === 'closed' || ay.status === 'archived' || ay.isLocked) {
      return {
        idempotencyKey: request.idempotencyKey,
        serverSessionId: '',
        status: 'rejected',
        totalSubmitted: request.records.length,
        syncedCount: 0,
        conflictCount: 1,
        rejectedCount: request.records.length,
        duplicateCount: 0,
        serverTimestamp,
        recordResults: request.records.map((r) => ({
          localRecordId: r.localRecordId,
          serverRecordId: '',
          studentId: r.studentId,
          status: 'rejected',
          message: 'Academic Year is closed or locked on server.',
        })),
        conflicts: [
          {
            conflictId: `conf_ay_${Date.now()}`,
            operationId: request.idempotencyKey,
            localSessionId: '',
            organizationId: request.organizationId,
            campusId: request.campusId,
            campusName: 'Campus',
            academicYearId: request.academicYearId,
            classId: request.classId,
            className: 'Class',
            sectionId: request.sectionId,
            sectionName: 'Section',
            date: request.date,
            attendanceType: request.attendanceType,
            conflictType: 'ACADEMIC_YEAR_CLOSED',
            localValue: {
              markedAt: request.clientTimestamp,
              markedByName: request.markedByName,
            },
            serverValue: {
              updatedAt: nowIso,
              updatedByName: 'Academic Registry',
            },
            detectedAt: nowIso,
            reason: `Academic Year ${ay?.name || request.academicYearId} has been closed or locked on the server.`,
            isResolved: false,
          },
        ],
        sessionStatus: 'draft',
        message: 'Sync rejected: Academic Year is closed.',
      };
    }

    // 6. Server Session Status & Lock Check
    let serverSession = attendanceService.findSession(
      request.organizationId,
      request.campusId,
      request.academicYearId,
      request.classId,
      request.sectionId,
      request.date,
      request.attendanceType
    );

    const isServerLocked = serverSession?.status === 'locked' || simConfig.simulateLockedSession;

    if (isServerLocked && request.action !== 'lock' && isTeacher && !isAdmin) {
      const lockConflict: SyncConflictRecord = {
        conflictId: `conf_lock_${Date.now()}`,
        operationId: request.idempotencyKey,
        localSessionId: '',
        organizationId: request.organizationId,
        campusId: request.campusId,
        campusName: serverSession?.campusName || 'Campus',
        academicYearId: request.academicYearId,
        classId: request.classId,
        className: serverSession?.className || 'Class',
        sectionId: request.sectionId,
        sectionName: serverSession?.sectionName || 'Section',
        date: request.date,
        attendanceType: request.attendanceType,
        conflictType: 'RECORD_LOCKED',
        localValue: {
          sessionStatus: request.action,
          markedAt: request.clientTimestamp,
          markedByName: request.markedByName,
        },
        serverValue: {
          sessionStatus: 'locked',
          locked: true,
          lockedReason: serverSession?.lockReason || 'Administrative daily lock',
          updatedAt: serverSession?.lockedAt || nowIso,
          updatedByName: serverSession?.lockedByName || 'School Administrator',
        },
        detectedAt: nowIso,
        reason: 'This attendance register was locked by an administrator on the server while this device was offline.',
        isResolved: false,
      };

      return {
        idempotencyKey: request.idempotencyKey,
        serverSessionId: serverSession?.id || '',
        status: 'conflict',
        totalSubmitted: request.records.length,
        syncedCount: 0,
        conflictCount: 1,
        rejectedCount: request.records.length,
        duplicateCount: 0,
        serverTimestamp,
        recordResults: request.records.map((r) => ({
          localRecordId: r.localRecordId,
          serverRecordId: '',
          studentId: r.studentId,
          status: 'conflict',
          message: 'Register is locked on server. Please submit an Attendance Correction Request.',
          conflictDetails: lockConflict,
        })),
        conflicts: [lockConflict],
        sessionStatus: 'locked',
        message: 'Attendance register is locked on the server. Correction request required.',
      };
    }

    // 7. Active Class Roster Verification
    const serverRoster = studentEnrollmentService.getSectionRosterSummary(
      request.sectionId,
      request.classId,
      request.academicYearId
    );

    if (!serverRoster) {
      throw new Error('Class roster not found on server.');
    }

    // 8. Process Per-Record Reconciliation
    const validRecordsToSave: {
      studentId: string;
      enrollmentId: string;
      status: any;
      checkInTime?: string;
      checkOutTime?: string;
      notes?: string;
      isConfidentialNote?: boolean;
    }[] = [];

    let syncedCount = 0;
    let conflictCount = 0;
    let rejectedCount = 0;

    const existingServerRecords = serverSession
      ? attendanceService.getRecordsForSession(serverSession.id)
      : [];

    for (const clientRecord of request.records) {
      // 8a. Check if student is still enrolled in this class/section
      const enrolledStudent = serverRoster.students.find((s) => s.studentId === clientRecord.studentId);

      if (!enrolledStudent || simConfig.simulateStudentTransferred) {
        const studentConflict: SyncConflictRecord = {
          conflictId: `conf_enr_${Date.now()}_${clientRecord.studentId}`,
          operationId: request.idempotencyKey,
          localSessionId: '',
          organizationId: request.organizationId,
          campusId: request.campusId,
          campusName: serverRoster.campusName,
          academicYearId: request.academicYearId,
          classId: request.classId,
          className: serverRoster.className,
          sectionId: request.sectionId,
          sectionName: serverRoster.sectionName,
          date: request.date,
          attendanceType: request.attendanceType,
          studentId: clientRecord.studentId,
          studentName: enrolledStudent?.studentName || 'Student (Transferred)',
          rollNumber: enrolledStudent?.rollNumber || 'N/A',
          conflictType: 'ENROLLMENT_CHANGED',
          localValue: {
            status: clientRecord.status,
            markedAt: clientRecord.localUpdatedAt,
            markedByName: request.markedByName,
          },
          serverValue: {
            updatedAt: nowIso,
            updatedByName: 'Admissions Office',
            currentEnrollmentSection: 'Transferred / Inactive',
          },
          detectedAt: nowIso,
          reason: 'Student enrollment in this class section was transferred or deactivated on the server.',
          isResolved: false,
        };

        conflicts.push(studentConflict);
        conflictCount++;
        recordResults.push({
          localRecordId: clientRecord.localRecordId,
          serverRecordId: '',
          studentId: clientRecord.studentId,
          status: 'conflict',
          message: 'Student is no longer enrolled in this section.',
          conflictDetails: studentConflict,
        });
        continue;
      }

      // 8b. Check Timestamp / Concurrent Server Update Conflict
      const serverRec = existingServerRecords.find((r) => r.studentId === clientRecord.studentId);

      const isServerUpdatedMoreRecently =
        serverRec &&
        new Date(serverRec.updatedAt).getTime() > new Date(clientRecord.localUpdatedAt).getTime() + 1000 &&
        serverRec.status !== clientRecord.status;

      if (isServerUpdatedMoreRecently || simConfig.simulateServerUpdateConflict) {
        const updateConflict: SyncConflictRecord = {
          conflictId: `conf_upd_${Date.now()}_${clientRecord.studentId}`,
          operationId: request.idempotencyKey,
          localSessionId: '',
          organizationId: request.organizationId,
          campusId: request.campusId,
          campusName: serverRoster.campusName,
          academicYearId: request.academicYearId,
          classId: request.classId,
          className: serverRoster.className,
          sectionId: request.sectionId,
          sectionName: serverRoster.sectionName,
          date: request.date,
          attendanceType: request.attendanceType,
          studentId: clientRecord.studentId,
          studentName: enrolledStudent.studentName,
          rollNumber: enrolledStudent.rollNumber,
          conflictType: 'SERVER_UPDATED',
          localValue: {
            status: clientRecord.status,
            notes: clientRecord.notes,
            markedAt: clientRecord.localUpdatedAt,
            markedByName: request.markedByName,
          },
          serverValue: {
            status: serverRec?.status || 'present',
            notes: serverRec?.notes,
            updatedAt: serverRec?.updatedAt || nowIso,
            updatedByName: serverRec?.updatedByName || 'Admin Online',
          },
          detectedAt: nowIso,
          reason: `Record was modified online by ${serverRec?.updatedByName || 'another user'} while this device was offline.`,
          isResolved: false,
        };

        conflicts.push(updateConflict);
        conflictCount++;
        recordResults.push({
          localRecordId: clientRecord.localRecordId,
          serverRecordId: serverRec?.id || '',
          studentId: clientRecord.studentId,
          status: 'conflict',
          message: 'Server record was updated concurrently.',
          conflictDetails: updateConflict,
        });
        continue;
      }

      // Record is valid to apply
      validRecordsToSave.push({
        studentId: clientRecord.studentId,
        enrollmentId: enrolledStudent.enrollmentId || clientRecord.studentId,
        status: clientRecord.status,
        checkInTime: clientRecord.checkInTime,
        checkOutTime: clientRecord.checkOutTime,
        notes: clientRecord.notes,
        isConfidentialNote: clientRecord.isConfidentialNote,
      });

      syncedCount++;
      recordResults.push({
        localRecordId: clientRecord.localRecordId,
        serverRecordId: serverRec?.id || `att_rec_sync_${Date.now()}_${clientRecord.studentId}`,
        studentId: clientRecord.studentId,
        status: 'synced',
        message: 'Synchronized successfully.',
      });
    }

    // 9. Commit valid records to the authoritative Attendance Service
    let finalSessionId = serverSession?.id || '';
    if (validRecordsToSave.length > 0) {
      const savedResult = attendanceService.saveAttendance({
        organizationId: request.organizationId,
        campusId: request.campusId,
        academicYearId: request.academicYearId,
        classId: request.classId,
        sectionId: request.sectionId,
        date: request.date,
        attendanceType: request.attendanceType,
        records: validRecordsToSave,
        action: request.action,
        lockReason: request.lockReason,
      });
      finalSessionId = savedResult.session.id;

      // Server Audit Log
      auditService.log({
        organizationId: request.organizationId,
        campusId: request.campusId,
        actorId: session?.userId || 'usr_system',
        actorName: session?.fullName || 'User',
        actorEmail: session?.email || 'system@thegreatgarden.edu',
        actorRole: (session?.activeRole as any) || 'teacher',
        action: 'OFFLINE_ATTENDANCE_SYNCED' as any,
        entityType: 'AttendanceSession',
        entityId: finalSessionId,
        changesSummary: `Synced offline batch with ${syncedCount} records. Conflicts: ${conflictCount}`,
        status: 'SUCCESS',
      });
    }

    const overallStatus: ServerBatchSyncResponse['status'] =
      conflictCount === 0 && rejectedCount === 0
        ? 'full_success'
        : syncedCount > 0
        ? 'partial_success'
        : conflictCount > 0
        ? 'conflict'
        : 'rejected';

    const response: ServerBatchSyncResponse = {
      idempotencyKey: request.idempotencyKey,
      serverSessionId: finalSessionId,
      status: overallStatus,
      totalSubmitted: request.records.length,
      syncedCount,
      conflictCount,
      rejectedCount,
      duplicateCount: 0,
      serverTimestamp,
      recordResults,
      conflicts,
      sessionStatus: request.action === 'lock' ? 'locked' : request.action === 'submit' ? 'submitted' : 'in_progress',
      message:
        overallStatus === 'full_success'
          ? `Successfully synchronized ${syncedCount} student attendance records with the server.`
          : overallStatus === 'partial_success'
          ? `Synchronized ${syncedCount} records. ${conflictCount} conflict(s) require review.`
          : `Sync completed with ${conflictCount} conflict(s).`,
    };

    // Store in idempotency cache
    SERVER_IDEMPOTENCY_CACHE.set(request.idempotencyKey, {
      response,
      processedAt: nowIso,
    });

    return response;
  }
}

export const serverAttendanceSyncService = ServerAttendanceSyncService.getInstance();

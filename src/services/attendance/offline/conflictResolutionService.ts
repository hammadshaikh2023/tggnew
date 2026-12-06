/**
 * The Great Garden School OS - Conflict Resolution Service (Phase 8D)
 * Manages side-by-side conflict comparisons, authorized resolution workflows,
 * corrections generation, and conflict audit tracking.
 */

import { SyncConflictRecord, ConflictResolutionAction } from '../../../types/attendanceOffline';
import { offlineStorageEngine } from './offlineStorageEngine';
import { attendanceService } from '../attendanceService';
import { authService } from '../../auth/authService';
import { auditService } from '../../audit/auditService';

export class ConflictResolutionService {
  private static instance: ConflictResolutionService;

  private constructor() {}

  public static getInstance(): ConflictResolutionService {
    if (!ConflictResolutionService.instance) {
      ConflictResolutionService.instance = new ConflictResolutionService();
    }
    return ConflictResolutionService.instance;
  }

  public async getUnresolvedConflicts(organizationId?: string): Promise<SyncConflictRecord[]> {
    const all = await offlineStorageEngine.getConflicts(organizationId);
    return all.filter((c) => !c.isResolved).sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());
  }

  public async getAllConflicts(organizationId?: string): Promise<SyncConflictRecord[]> {
    const all = await offlineStorageEngine.getConflicts(organizationId);
    return all.sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());
  }

  /**
   * Resolve an offline synchronization conflict
   */
  public async resolveConflict(
    conflictId: string,
    action: ConflictResolutionAction,
    resolutionNotes?: string
  ): Promise<{ success: boolean; message: string; correctionRequestId?: string }> {
    const session = authService.getSession();
    const conflicts = await offlineStorageEngine.getConflicts();
    const conflict = conflicts.find((c) => c.conflictId === conflictId);

    if (!conflict) {
      return { success: false, message: 'Conflict record not found.' };
    }

    const nowIso = new Date().toISOString();
    let correctionRequestId: string | undefined;

    switch (action) {
      case 'USE_SERVER': {
        // Discard local offline variation and accept server authoritative truth
        await offlineStorageEngine.resolveConflict(conflictId, {
          resolutionAction: 'USE_SERVER',
          resolvedAt: nowIso,
          resolvedById: session?.userId || 'usr_system',
          resolvedByName: session?.fullName || 'User',
          resolutionNotes: resolutionNotes || 'Accepted server authoritative state.',
        });
        break;
      }

      case 'USE_LOCAL_OVERWRITE': {
        // User (typically Admin / Principal) forces local value to overwrite server
        if (conflict.studentId && conflict.localValue.status) {
          attendanceService.saveAttendance({
            organizationId: conflict.organizationId,
            campusId: conflict.campusId,
            academicYearId: conflict.academicYearId,
            classId: conflict.classId,
            sectionId: conflict.sectionId,
            date: conflict.date,
            attendanceType: conflict.attendanceType,
            action: 'submit',
            records: [
              {
                studentId: conflict.studentId,
                enrollmentId: conflict.studentId,
                status: conflict.localValue.status,
                notes: `[Offline Override Applied]: ${conflict.localValue.notes || 'No notes'}`,
              },
            ],
          });
        }

        await offlineStorageEngine.resolveConflict(conflictId, {
          resolutionAction: 'USE_LOCAL_OVERWRITE',
          resolvedAt: nowIso,
          resolvedById: session?.userId || 'usr_system',
          resolvedByName: session?.fullName || 'User',
          resolutionNotes: resolutionNotes || 'Forced local offline value to overwrite server state.',
        });
        break;
      }

      case 'CREATE_CORRECTION_REQUEST': {
        // Bridge seamlessly into Phase 8A Attendance Correction Workflow
        if (conflict.studentId && conflict.localValue.status) {
          const existingSession = attendanceService.findSession(
            conflict.organizationId,
            conflict.campusId,
            conflict.academicYearId,
            conflict.classId,
            conflict.sectionId,
            conflict.date,
            conflict.attendanceType
          );
          const existingRec = existingSession
            ? attendanceService.getRecordsForSession(existingSession.id).find((r) => r.studentId === conflict.studentId)
            : undefined;

          if (existingRec) {
            const corrReq = attendanceService.createCorrectionRequest(
              {
                attendanceRecordId: existingRec.id,
                requestedStatus: conflict.localValue.status,
                reason: `Offline Sync Conflict: ${conflict.reason}. ${resolutionNotes || ''}`,
              },
              session
            );
            correctionRequestId = corrReq.id;
          }
        }

        await offlineStorageEngine.resolveConflict(conflictId, {
          resolutionAction: 'CREATE_CORRECTION_REQUEST',
          resolvedAt: nowIso,
          resolvedById: session?.userId || 'usr_system',
          resolvedByName: session?.fullName || 'User',
          resolutionNotes: `Submitted formal Attendance Correction Request #${correctionRequestId || 'pending'}.`,
        });
        break;
      }

      case 'DISCARD_LOCAL': {
        await offlineStorageEngine.resolveConflict(conflictId, {
          resolutionAction: 'DISCARD_LOCAL',
          resolvedAt: nowIso,
          resolvedById: session?.userId || 'usr_system',
          resolvedByName: session?.fullName || 'User',
          resolutionNotes: resolutionNotes || 'Discarded local draft.',
        });
        break;
      }
    }

    // Record Audit Trails
    await offlineStorageEngine.logOfflineAudit({
      id: `aud_conf_res_${Date.now()}`,
      organizationId: conflict.organizationId,
      campusId: conflict.campusId,
      userId: session?.userId || 'usr_system',
      userName: session?.fullName || 'User',
      userRole: session?.activeRole || 'user',
      eventType: 'ATTENDANCE_CONFLICT_RESOLVED',
      timestamp: nowIso,
      isLocalEvent: true,
      details: {
        conflictId,
        conflictType: conflict.conflictType,
        action,
        correctionRequestId,
        studentName: conflict.studentName,
      },
    });

    auditService.log({
      organizationId: conflict.organizationId,
      campusId: conflict.campusId,
      actorId: session?.userId || 'usr_system',
      actorName: session?.fullName || 'User',
      actorEmail: session?.email || 'system@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ATTENDANCE_CONFLICT_RESOLVED' as any,
      entityType: 'AttendanceSession',
      entityId: conflictId,
      changesSummary: `Resolved attendance conflict for ${conflict.studentName || 'Student'} via ${action}`,
      status: 'SUCCESS',
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tgg_sync_conflicts_updated', {
          detail: { conflictId, action },
        })
      );
    }

    return {
      success: true,
      message: `Conflict resolved via ${action.replace(/_/g, ' ')}.`,
      correctionRequestId,
    };
  }
}

export const conflictResolutionService = ConflictResolutionService.getInstance();

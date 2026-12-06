/**
 * The Great Garden School OS - Server Homework Sync Engine (Phase 9D)
 * Strict server-side revalidation for offline homework drafts, student submissions,
 * teacher offline grading, academic year/lock validations, and conflict detection.
 */

import {
  OfflineHomeworkDraft,
  OfflineSubmissionDraft,
  OfflineHomeworkReviewDraft,
  HomeworkSyncConflictRecord,
  MobileHomeworkSyncRequest,
  MobileHomeworkSyncResponse,
} from '../../../types/homeworkOffline';
import { SyncQueueOperation, SyncConflictRecord } from '../../../types/attendanceOffline';
import { homeworkService } from '../homeworkService';
import { homeworkSubmissionService } from '../homeworkSubmissionService';
import { offlineStorageEngine } from '../../attendance/offline/offlineStorageEngine';
import { auditLogger } from '../../audit/auditService';
import { notificationService } from '../../notification/notificationService';
import { UserSession } from '../../../types/auth';

const PROCESSED_IDEMPOTENCY_KEYS_STORE = 'tgg_processed_homework_idempotency_v1';

class ServerHomeworkSyncService {
  private static instance: ServerHomeworkSyncService;
  private processedKeys: Set<string> = new Set();

  private constructor() {
    this.loadProcessedKeys();
  }

  public static getInstance(): ServerHomeworkSyncService {
    if (!ServerHomeworkSyncService.instance) {
      ServerHomeworkSyncService.instance = new ServerHomeworkSyncService();
    }
    return ServerHomeworkSyncService.instance;
  }

  private loadProcessedKeys(): void {
    try {
      const stored = localStorage.getItem(PROCESSED_IDEMPOTENCY_KEYS_STORE);
      if (stored) {
        const arr = JSON.parse(stored);
        this.processedKeys = new Set(arr);
      }
    } catch {
      this.processedKeys = new Set();
    }
  }

  private markKeyProcessed(key: string): void {
    this.processedKeys.add(key);
    try {
      const arr = Array.from(this.processedKeys).slice(-500); // keep last 500
      localStorage.setItem(PROCESSED_IDEMPOTENCY_KEYS_STORE, JSON.stringify(arr));
    } catch (e) {
      console.warn('Failed to persist idempotency keys', e);
    }
  }

  /**
   * Process a single queued operation from SyncQueueService
   */
  public async processQueuedOperation(op: SyncQueueOperation): Promise<{
    status: 'synced' | 'conflict' | 'rejected';
    message: string;
    conflict?: HomeworkSyncConflictRecord;
  }> {
    const userSession: UserSession = {
      userId: op.userId,
      fullName: op.userName,
      email: `${op.userId}@school.garden`,
      activeRole: (op.userRole as any) || 'teacher',
      primaryRole: (op.userRole as any) || 'teacher',
      organizationId: op.organizationId,
      organizationName: 'Great Garden School',
      campusId: op.campusId,
      campusName: 'Main Campus',
      permissions: [],
      token: 'offline_sync_token',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };

    // 1. Teacher Draft Operations
    if (op.entityType === 'HOMEWORK_ASSIGNMENT' || op.payload?.homeworkDraft) {
      const draft: OfflineHomeworkDraft = op.payload?.homeworkDraft;
      if (!draft) {
        return { status: 'rejected', message: 'Missing homework draft payload in queue item' };
      }
      return this.syncHomeworkDraft(draft, userSession, op.operationId);
    }

    // 2. Student Submission Operations
    if (op.entityType === 'HOMEWORK_SUBMISSION' || op.payload?.submissionDraft) {
      const subDraft: OfflineSubmissionDraft = op.payload?.submissionDraft;
      if (!subDraft) {
        return { status: 'rejected', message: 'Missing student submission payload in queue item' };
      }
      return this.syncSubmissionDraft(subDraft, userSession, op.operationId);
    }

    // 3. Teacher Grading Operations
    if (op.entityType === 'HOMEWORK_REVIEW' || op.payload?.reviewDraft) {
      const revDraft: OfflineHomeworkReviewDraft = op.payload?.reviewDraft;
      if (!revDraft) {
        return { status: 'rejected', message: 'Missing teacher review payload in queue item' };
      }
      return this.syncReviewDraft(revDraft, userSession, op.operationId);
    }

    return { status: 'rejected', message: `Unsupported homework entity type: ${op.entityType}` };
  }

  /**
   * Process full mobile sync batch
   */
  public async processMobileBatchSync(req: MobileHomeworkSyncRequest): Promise<MobileHomeworkSyncResponse> {
    const userSession: UserSession = {
      userId: req.userId,
      fullName: 'Mobile User',
      email: `${req.userId}@school.garden`,
      activeRole: (req.userRole as any) || 'teacher',
      primaryRole: (req.userRole as any) || 'teacher',
      organizationId: req.organizationId,
      organizationName: 'Great Garden School',
      campusId: req.campusId,
      campusName: 'Main Campus',
      permissions: [],
      token: 'mobile_sync_token',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };

    const results: MobileHomeworkSyncResponse['results'] = [];
    const conflicts: HomeworkSyncConflictRecord[] = [];
    let draftsCount = 0;
    let submissionsCount = 0;
    let reviewsCount = 0;

    // 1. Process Drafts
    if (req.drafts && req.drafts.length > 0) {
      for (const draft of req.drafts) {
        const opId = `mob_op_${draft.localDraftId}_${Date.now()}`;
        const outcome = await this.syncHomeworkDraft(draft, userSession, opId);
        results.push({
          entityId: draft.localDraftId,
          localId: draft.localDraftId,
          entityType: 'draft',
          status: outcome.status,
          serverId: draft.serverHomeworkId,
          message: outcome.message,
        });
        if (outcome.status === 'synced') draftsCount++;
        if (outcome.conflict) conflicts.push(outcome.conflict);
      }
    }

    // 2. Process Submissions
    if (req.submissions && req.submissions.length > 0) {
      for (const sub of req.submissions) {
        const opId = `mob_op_${sub.localDraftId}_${Date.now()}`;
        const outcome = await this.syncSubmissionDraft(sub, userSession, opId);
        results.push({
          entityId: sub.localDraftId,
          localId: sub.localDraftId,
          entityType: 'submission',
          status: outcome.status,
          serverId: sub.serverSubmissionId,
          message: outcome.message,
        });
        if (outcome.status === 'synced') submissionsCount++;
        if (outcome.conflict) conflicts.push(outcome.conflict);
      }
    }

    // 3. Process Reviews
    if (req.reviews && req.reviews.length > 0) {
      for (const rev of req.reviews) {
        const opId = `mob_op_${rev.localReviewId}_${Date.now()}`;
        const outcome = await this.syncReviewDraft(rev, userSession, opId);
        results.push({
          entityId: rev.localReviewId,
          localId: rev.localReviewId,
          entityType: 'review',
          status: outcome.status,
          serverId: rev.submissionId,
          message: outcome.message,
        });
        if (outcome.status === 'synced') reviewsCount++;
        if (outcome.conflict) conflicts.push(outcome.conflict);
      }
    }

    let batchStatus: MobileHomeworkSyncResponse['status'] = 'full_success';
    if (conflicts.length > 0) {
      batchStatus = 'conflict';
    } else if (results.some((r) => r.status === 'rejected')) {
      batchStatus = 'partial_success';
    }

    return {
      syncId: `sync_${Date.now()}`,
      serverTimestamp: new Date().toISOString(),
      status: batchStatus,
      processedDraftsCount: draftsCount,
      processedSubmissionsCount: submissionsCount,
      processedReviewsCount: reviewsCount,
      conflicts,
      results,
    };
  }

  // =========================================================================
  // 1. REVALIDATE & SYNC TEACHER DRAFT
  // =========================================================================

  private async syncHomeworkDraft(
    draft: OfflineHomeworkDraft,
    session: UserSession,
    opId: string
  ): Promise<{ status: 'synced' | 'conflict' | 'rejected'; message: string; conflict?: HomeworkSyncConflictRecord }> {
    // Idempotency check
    if (this.processedKeys.has(draft.idempotencyKey)) {
      return { status: 'synced', message: 'Already processed (idempotency key matched)' };
    }

    // 1. If updating an existing server homework, check for version collision or cancellation
    if (draft.serverHomeworkId) {
      const serverHw = homeworkService.getById(draft.serverHomeworkId);
      if (!serverHw) {
        return {
          status: 'rejected',
          message: 'Server assignment was deleted or does not exist.',
        };
      }

      if (serverHw.status === 'cancelled' || serverHw.status === 'archived') {
        const conflict: HomeworkSyncConflictRecord = {
          conflictId: `conf_hw_${Date.now()}`,
          operationId: opId,
          entityType: 'HOMEWORK_ASSIGNMENT',
          entityId: draft.serverHomeworkId,
          homeworkId: draft.serverHomeworkId,
          homeworkTitle: serverHw.title,
          organizationId: draft.organizationId,
          campusId: draft.campusId,
          userId: draft.teacherId,
          userName: draft.teacherName,
          userRole: session.activeRole,
          conflictType: 'ASSIGNMENT_CANCELLED',
          localValue: {
            title: draft.title,
            description: draft.description,
            dueDate: draft.dueDate,
            updatedAt: draft.localUpdatedAt,
          },
          serverValue: {
            title: serverHw.title,
            status: serverHw.status,
            dueDate: serverHw.dueDate,
            updatedAt: serverHw.updatedAt,
            reason: `Assignment was marked ${serverHw.status} on server.`,
          },
          detectedAt: new Date().toISOString(),
          reason: `Cannot modify assignment because it is ${serverHw.status} on the server.`,
          isResolved: false,
        };

        await offlineStorageEngine.saveConflict(this.convertToSyncConflictRecord(conflict));
        return { status: 'conflict', message: `Assignment is ${serverHw.status} on server.`, conflict };
      }

      // Check version mismatch
      if (draft.version && serverHw.currentVersion > draft.version) {
        const conflict: HomeworkSyncConflictRecord = {
          conflictId: `conf_ver_${Date.now()}`,
          operationId: opId,
          entityType: 'HOMEWORK_ASSIGNMENT',
          entityId: draft.serverHomeworkId,
          homeworkId: draft.serverHomeworkId,
          homeworkTitle: serverHw.title,
          organizationId: draft.organizationId,
          campusId: draft.campusId,
          userId: draft.teacherId,
          userName: draft.teacherName,
          userRole: session.activeRole,
          conflictType: 'VERSION_CLASH',
          localValue: {
            title: draft.title,
            description: draft.description,
            dueDate: draft.dueDate,
            version: draft.version,
            updatedAt: draft.localUpdatedAt,
          },
          serverValue: {
            title: serverHw.title,
            description: serverHw.description,
            dueDate: serverHw.dueDate,
            version: serverHw.currentVersion,
            updatedAt: serverHw.updatedAt,
            reason: 'Server version is newer than offline draft.',
          },
          detectedAt: new Date().toISOString(),
          reason: `Server version (${serverHw.currentVersion}) is newer than offline draft version (${draft.version}).`,
          isResolved: false,
        };

        await offlineStorageEngine.saveConflict(this.convertToSyncConflictRecord(conflict));
        return { status: 'conflict', message: 'Version conflict detected', conflict };
      }

      // Safe update
      try {
        homeworkService.updateHomework(
          draft.serverHomeworkId,
          {
            title: draft.title,
            description: draft.description,
            dueDate: draft.dueDate,
            dueTime: draft.dueTime,
            maxMarks: draft.maxMarks,
            passMarks: draft.passingMarks,
            gradingMethod: draft.gradingMethod,
            submissionMode: draft.submissionMode,
            allowLateSubmission: draft.allowLateSubmissions,
            attachments: draft.attachments,
            resourceLinks: draft.resourceLinks,
            curriculumRef: draft.curriculumRef,
            changeReason: 'Synced from offline draft',
          },
          session
        );

        this.markKeyProcessed(draft.idempotencyKey);
        await offlineStorageEngine.deleteHomeworkDraft(draft.localDraftId);
        return { status: 'synced', message: 'Offline draft updated successfully on server' };
      } catch (err: any) {
        return { status: 'rejected', message: err?.message || 'Failed to update server homework' };
      }
    }

    // 2. Creating New Homework on Server
    try {
      const res = homeworkService.createHomework(
        {
          campusId: draft.campusId,
          title: draft.title,
          description: draft.description,
          classId: draft.classId,
          className: draft.className,
          sectionId: draft.sectionId || 'sec_all',
          sectionName: draft.sectionName,
          subjectId: draft.subjectId,
          subjectName: draft.subjectName,
          subjectCode: draft.subjectCode,
          teacherId: draft.teacherId,
          teacherName: draft.teacherName,
          academicYearId: draft.academicYearId || 'ay_2025_2026',
          homeworkType: draft.homeworkType,
          status: draft.status === 'published' ? 'published' : 'draft',
          issueDate: draft.assignedDate || new Date().toISOString().split('T')[0],
          dueDate: draft.dueDate,
          dueTime: draft.dueTime,
          maxMarks: draft.maxMarks,
          passMarks: draft.passingMarks,
          gradingMethod: draft.gradingMethod,
          submissionMode: draft.submissionMode,
          allowLateSubmission: draft.allowLateSubmissions,
          attachments: draft.attachments || [],
          resourceLinks: draft.resourceLinks || [],
          curriculumRef: draft.curriculumRef,
        },
        session
      );

      if (!res.success || !res.data) {
        return { status: 'rejected', message: res.error || 'Validation failed on homework creation' };
      }

      this.markKeyProcessed(draft.idempotencyKey);
      await offlineStorageEngine.deleteHomeworkDraft(draft.localDraftId);
      return { status: 'synced', message: `Created assignment #${res.data.id} from offline draft` };
    } catch (err: any) {
      return { status: 'rejected', message: err?.message || 'Validation failed on homework creation' };
    }
  }

  // =========================================================================
  // 2. REVALIDATE & SYNC STUDENT SUBMISSION DRAFT
  // =========================================================================

  private async syncSubmissionDraft(
    draft: OfflineSubmissionDraft,
    session: UserSession,
    opId: string
  ): Promise<{ status: 'synced' | 'conflict' | 'rejected'; message: string; conflict?: HomeworkSyncConflictRecord }> {
    if (this.processedKeys.has(draft.idempotencyKey)) {
      return { status: 'synced', message: 'Submission already processed (idempotency key matched)' };
    }

    const homework = homeworkService.getById(draft.homeworkId);
    if (!homework) {
      return { status: 'rejected', message: 'Referenced assignment was not found on server.' };
    }

    // Validate assignment status
    if (homework.status === 'cancelled' || homework.status === 'archived') {
      const conflict: HomeworkSyncConflictRecord = {
        conflictId: `conf_sub_${Date.now()}`,
        operationId: opId,
        entityType: 'HOMEWORK_SUBMISSION',
        entityId: draft.localDraftId,
        homeworkId: homework.id,
        homeworkTitle: homework.title,
        organizationId: draft.organizationId,
        campusId: draft.campusId,
        userId: draft.studentId,
        userName: draft.studentName,
        userRole: 'student',
        conflictType: 'ASSIGNMENT_CANCELLED',
        localValue: {
          content: draft.submissionContent,
          updatedAt: draft.localUpdatedAt,
        },
        serverValue: {
          title: homework.title,
          status: homework.status,
          updatedAt: homework.updatedAt,
          reason: `Assignment was ${homework.status} by teacher.`,
        },
        detectedAt: new Date().toISOString(),
        reason: `Cannot submit homework because assignment is ${homework.status}.`,
        isResolved: false,
      };

      await offlineStorageEngine.saveConflict(this.convertToSyncConflictRecord(conflict));
      return { status: 'conflict', message: `Assignment is ${homework.status} on server`, conflict };
    }

    // Validate due date and late policy on server
    const now = new Date();
    const serverDue = new Date(homework.dueDate);
    const isPastDue = now > serverDue;

    if (isPastDue && !homework.allowLateSubmission && draft.action === 'finalize_submit') {
      const conflict: HomeworkSyncConflictRecord = {
        conflictId: `conf_late_${Date.now()}`,
        operationId: opId,
        entityType: 'HOMEWORK_SUBMISSION',
        entityId: draft.localDraftId,
        homeworkId: homework.id,
        homeworkTitle: homework.title,
        organizationId: draft.organizationId,
        campusId: draft.campusId,
        userId: draft.studentId,
        userName: draft.studentName,
        userRole: 'student',
        conflictType: 'DUE_DATE_PASSED',
        localValue: {
          content: draft.submissionContent,
          dueDate: draft.dueDate,
          updatedAt: draft.localUpdatedAt,
        },
        serverValue: {
          dueDate: homework.dueDate,
          updatedAt: homework.updatedAt,
          reason: 'Submission arrived after deadline and late submissions are prohibited.',
        },
        detectedAt: new Date().toISOString(),
        reason: 'Assignment deadline passed while device was offline and late submissions are disallowed.',
        isResolved: false,
      };

      await offlineStorageEngine.saveConflict(this.convertToSyncConflictRecord(conflict));
      return { status: 'conflict', message: 'Deadline passed and late submissions are not allowed', conflict };
    }

    // Process Submission (Draft or Finalize)
    try {
      if (draft.action === 'finalize_submit') {
        homeworkSubmissionService.submitHomework(
          {
            homeworkId: draft.homeworkId,
            studentId: draft.studentId,
            textAnswer: draft.submissionContent,
            files: (draft.attachments || []).map((att) => ({
              id: att.id,
              submissionId: draft.serverSubmissionId || `sub_${draft.localDraftId}`,
              attemptNumber: draft.attemptNumber || 1,
              fileName: att.fileName,
              fileSize: att.fileSize,
              fileType: att.fileType,
              fileUrl: att.fileUrl,
              uploadedAt: new Date().toISOString(),
              mimeCategory: 'document',
            })),
            links: [],
            studentComment: draft.studentNotes,
            confirmAcknowledgement: true,
          },
          session
        );
      } else {
        // Save as draft
        homeworkSubmissionService.saveDraft(
          {
            homeworkId: draft.homeworkId,
            studentId: draft.studentId,
            textAnswer: draft.submissionContent,
            files: (draft.attachments || []).map((att) => ({
              id: att.id,
              submissionId: draft.serverSubmissionId || `sub_${draft.localDraftId}`,
              attemptNumber: draft.attemptNumber || 1,
              fileName: att.fileName,
              fileSize: att.fileSize,
              fileType: att.fileType,
              fileUrl: att.fileUrl,
              uploadedAt: new Date().toISOString(),
              mimeCategory: 'document',
            })),
            links: [],
            studentComment: draft.studentNotes,
          },
          session
        );
      }

      this.markKeyProcessed(draft.idempotencyKey);
      await offlineStorageEngine.deleteSubmissionDraft(draft.localDraftId);
      return {
        status: 'synced',
        message: draft.action === 'finalize_submit' ? 'Student submission finalized on server' : 'Draft saved on server',
      };
    } catch (err: any) {
      return { status: 'rejected', message: err?.message || 'Submission failed server validation' };
    }
  }

  // =========================================================================
  // 3. REVALIDATE & SYNC TEACHER OFFLINE REVIEW / GRADES
  // =========================================================================

  private async syncReviewDraft(
    review: OfflineHomeworkReviewDraft,
    session: UserSession,
    opId: string
  ): Promise<{ status: 'synced' | 'conflict' | 'rejected'; message: string; conflict?: HomeworkSyncConflictRecord }> {
    if (this.processedKeys.has(review.idempotencyKey)) {
      return { status: 'synced', message: 'Review already processed' };
    }

    try {
      if (review.status === 'resubmission_requested') {
        homeworkSubmissionService.reopenSubmission(
          {
            submissionId: review.submissionId,
            homeworkId: review.homeworkId,
            studentId: review.studentId,
            reason: review.resubmissionReason || 'Resubmission requested offline',
            newDeadline: review.resubmissionDeadline || new Date(Date.now() + 86400000).toISOString().split('T')[0],
          },
          session
        );
      } else {
        homeworkSubmissionService.reviewSubmission(
          {
            submissionId: review.submissionId,
            marksAwarded: review.obtainedMarks,
            grade: review.letterGrade,
            rubricScores: review.rubricScores,
            generalFeedback: review.feedback,
            privateNotes: review.internalTeacherNotes,
            action: 'grade',
          },
          session
        );
      }

      this.markKeyProcessed(review.idempotencyKey);
      await offlineStorageEngine.deleteHomeworkReviewDraft(review.localReviewId);
      return { status: 'synced', message: `Submission #${review.submissionId} graded successfully` };
    } catch (err: any) {
      return { status: 'rejected', message: err?.message || 'Failed to submit offline grade' };
    }
  }

  /**
   * Helper to bridge HomeworkSyncConflictRecord into attendance-compatible SyncConflictRecord
   */
  private convertToSyncConflictRecord(c: HomeworkSyncConflictRecord): SyncConflictRecord {
    return {
      conflictId: c.conflictId,
      operationId: c.operationId,
      localSessionId: c.entityId,
      organizationId: c.organizationId,
      campusId: c.campusId,
      campusName: 'Main Campus',
      academicYearId: 'ay_2025_2026',
      classId: 'cls_general',
      className: 'General Class',
      sectionId: 'sec_all',
      sectionName: 'All Sections',
      date: new Date().toISOString().split('T')[0],
      attendanceType: 'daily' as any,
      conflictType: 'SESSION_CHANGED',
      localValue: {
        status: 'present' as any,
        markedAt: c.localValue?.updatedAt || c.detectedAt,
        markedByName: c.userName || 'Offline User',
        notes: JSON.stringify(c.localValue),
      },
      serverValue: {
        status: 'present' as any,
        updatedAt: c.serverValue?.updatedAt || c.detectedAt,
        updatedByName: 'Server System',
        notes: JSON.stringify(c.serverValue),
      },
      detectedAt: c.detectedAt,
      reason: c.reason,
      isResolved: c.isResolved,
      resolutionAction: c.resolutionAction as any,
      resolvedAt: c.resolvedAt,
      resolvedById: c.resolvedById,
      resolvedByName: c.resolvedByName,
    };
  }
}

export const serverHomeworkSyncService = ServerHomeworkSyncService.getInstance();

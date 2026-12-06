/**
 * The Great Garden School OS - Homework Offline Client Service (Phase 9D)
 * Client orchestration for offline teacher drafts, student submission caching,
 * offline grading queueing, and network-aware auto-syncing.
 */

import {
  OfflineHomeworkDraft,
  OfflineSubmissionDraft,
  OfflineHomeworkReviewDraft,
  OfflineCachedHomeworkItem,
  HomeworkSyncConflictRecord,
  HomeworkStorageDiagnostics,
} from '../../../types/homeworkOffline';
import { SyncQueueOperation } from '../../../types/attendanceOffline';
import { offlineStorageEngine } from '../../attendance/offline/offlineStorageEngine';
import { syncQueueService } from '../../attendance/offline/syncQueueService';
import { networkStatusService } from '../../attendance/offline/networkStatusService';
import { homeworkService } from '../homeworkService';
import { homeworkSubmissionService } from '../homeworkSubmissionService';
import { UserSession } from '../../../types/auth';

const OFFLINE_HOMEWORK_EVENT = 'tgg_homework_offline_updated';

class HomeworkOfflineService {
  private static instance: HomeworkOfflineService;
  private listeners: Array<() => void> = [];

  private constructor() {
    this.setupNetworkAutoSync();
  }

  public static getInstance(): HomeworkOfflineService {
    if (!HomeworkOfflineService.instance) {
      HomeworkOfflineService.instance = new HomeworkOfflineService();
    }
    return HomeworkOfflineService.instance;
  }

  private setupNetworkAutoSync(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('online', () => {
      // Auto-trigger sync when back online
      setTimeout(() => {
        syncQueueService.triggerSync();
      }, 1500);
    });
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((cb) => cb());
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(OFFLINE_HOMEWORK_EVENT));
    }
  }

  // =========================================================================
  // 1. TEACHER DRAFTS
  // =========================================================================

  public async saveTeacherDraft(
    draftData: Omit<OfflineHomeworkDraft, 'localDraftId' | 'localCreatedAt' | 'localUpdatedAt' | 'syncStatus' | 'idempotencyKey' | 'version'>,
    existingDraftId?: string
  ): Promise<OfflineHomeworkDraft> {
    const now = new Date().toISOString();
    const draftId = existingDraftId || `hw_draft_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const idempotencyKey = `idemp_draft_${draftId}_${Date.now()}`;

    const draft: OfflineHomeworkDraft = {
      ...draftData,
      localDraftId: draftId,
      localCreatedAt: existingDraftId ? (await offlineStorageEngine.getHomeworkDraft(draftId))?.localCreatedAt || now : now,
      localUpdatedAt: now,
      syncStatus: 'local_draft',
      idempotencyKey,
      version: 1,
    };

    await offlineStorageEngine.saveHomeworkDraft(draft);
    this.notifyListeners();
    return draft;
  }

  public async queueTeacherDraftForPublish(draft: OfflineHomeworkDraft, session: UserSession): Promise<void> {
    draft.syncStatus = 'pending_sync';
    draft.status = 'published';
    await offlineStorageEngine.saveHomeworkDraft(draft);

    const queueOp: SyncQueueOperation = {
      operationId: `op_hw_${draft.localDraftId}_${Date.now()}`,
      entityType: 'HOMEWORK_ASSIGNMENT',
      entityId: draft.localDraftId,
      operationType: 'HOMEWORK_CREATE',
      organizationId: draft.organizationId,
      campusId: draft.campusId,
      userId: session.userId,
      userRole: session.activeRole,
      userName: session.fullName,
      createdAt: new Date().toISOString(),
      retryCount: 0,
      maxRetries: 4,
      status: 'pending',
      isRetryable: true,
      idempotencyKey: draft.idempotencyKey,
      payload: {
        action: 'publish_homework',
        homeworkDraft: draft,
      },
    };

    await syncQueueService.enqueueOperation(queueOp);
    this.notifyListeners();

    // If online, immediately trigger sync
    if (networkStatusService.isOnline()) {
      syncQueueService.triggerSync();
    }
  }

  public async getTeacherDrafts(organizationId?: string, teacherId?: string): Promise<OfflineHomeworkDraft[]> {
    return offlineStorageEngine.getAllHomeworkDrafts(organizationId, teacherId);
  }

  public async deleteTeacherDraft(localDraftId: string): Promise<void> {
    await offlineStorageEngine.deleteHomeworkDraft(localDraftId);
    this.notifyListeners();
  }

  // =========================================================================
  // 2. STUDENT OFFLINE SUBMISSIONS
  // =========================================================================

  public async saveStudentSubmissionDraft(
    data: Omit<OfflineSubmissionDraft, 'localDraftId' | 'localCreatedAt' | 'localUpdatedAt' | 'status' | 'idempotencyKey'>,
    existingDraftId?: string
  ): Promise<OfflineSubmissionDraft> {
    const now = new Date().toISOString();
    const draftId = existingDraftId || `sub_draft_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const idempotencyKey = `idemp_sub_${draftId}_${Date.now()}`;

    const draft: OfflineSubmissionDraft = {
      ...data,
      localDraftId: draftId,
      localCreatedAt: existingDraftId ? (await offlineStorageEngine.getSubmissionDraft(draftId))?.localCreatedAt || now : now,
      localUpdatedAt: now,
      status: 'local_draft',
      idempotencyKey,
    };

    await offlineStorageEngine.saveSubmissionDraft(draft);
    this.notifyListeners();
    return draft;
  }

  public async queueStudentSubmissionForSync(
    draft: OfflineSubmissionDraft,
    session: UserSession,
    action: 'save_draft' | 'finalize_submit' = 'finalize_submit'
  ): Promise<void> {
    draft.status = 'pending_sync';
    draft.action = action;
    draft.submittedAt = action === 'finalize_submit' ? new Date().toISOString() : undefined;
    await offlineStorageEngine.saveSubmissionDraft(draft);

    const queueOp: SyncQueueOperation = {
      operationId: `op_sub_${draft.localDraftId}_${Date.now()}`,
      entityType: 'HOMEWORK_SUBMISSION',
      entityId: draft.localDraftId,
      operationType: action === 'finalize_submit' ? 'HOMEWORK_SUBMISSION_FINALIZE' : 'HOMEWORK_SUBMISSION_CREATE',
      organizationId: draft.organizationId,
      campusId: draft.campusId,
      userId: session.userId,
      userRole: 'student',
      userName: session.fullName,
      createdAt: new Date().toISOString(),
      retryCount: 0,
      maxRetries: 4,
      status: 'pending',
      isRetryable: true,
      idempotencyKey: draft.idempotencyKey,
      payload: {
        action: 'submit_homework',
        submissionDraft: draft,
      },
    };

    await syncQueueService.enqueueOperation(queueOp);
    this.notifyListeners();

    // If online, immediately kick off sync
    if (networkStatusService.isOnline()) {
      syncQueueService.triggerSync();
    }
  }

  public async getStudentSubmissionDrafts(studentId?: string, organizationId?: string): Promise<OfflineSubmissionDraft[]> {
    return offlineStorageEngine.getAllSubmissionDrafts(studentId, organizationId);
  }

  public async deleteStudentSubmissionDraft(localDraftId: string): Promise<void> {
    await offlineStorageEngine.deleteSubmissionDraft(localDraftId);
    this.notifyListeners();
  }

  // =========================================================================
  // 3. TEACHER OFFLINE REVIEWS & GRADING
  // =========================================================================

  public async queueTeacherReview(
    reviewData: Omit<OfflineHomeworkReviewDraft, 'localReviewId' | 'localSavedAt' | 'syncStatus' | 'idempotencyKey'>,
    session: UserSession
  ): Promise<void> {
    const reviewId = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const idempotencyKey = `idemp_rev_${reviewId}_${Date.now()}`;

    const reviewDraft: OfflineHomeworkReviewDraft = {
      ...reviewData,
      localReviewId: reviewId,
      localSavedAt: new Date().toISOString(),
      syncStatus: 'pending_sync',
      idempotencyKey,
    };

    await offlineStorageEngine.saveHomeworkReviewDraft(reviewDraft);

    const queueOp: SyncQueueOperation = {
      operationId: `op_rev_${reviewId}_${Date.now()}`,
      entityType: 'HOMEWORK_REVIEW',
      entityId: reviewId,
      operationType: reviewDraft.status === 'resubmission_requested' ? 'HOMEWORK_RESUBMISSION_REQUEST' : 'HOMEWORK_GRADE_SUBMIT',
      organizationId: reviewDraft.organizationId,
      campusId: reviewDraft.campusId,
      userId: session.userId,
      userRole: session.activeRole,
      userName: session.fullName,
      createdAt: new Date().toISOString(),
      retryCount: 0,
      maxRetries: 4,
      status: 'pending',
      isRetryable: true,
      idempotencyKey,
      payload: {
        action: 'review_homework',
        reviewDraft,
      },
    };

    await syncQueueService.enqueueOperation(queueOp);
    this.notifyListeners();

    if (networkStatusService.isOnline()) {
      syncQueueService.triggerSync();
    }
  }

  // =========================================================================
  // 4. OFFLINE CACHE PRE-POPULATION (FOR OFFLINE STUDY)
  // =========================================================================

  public async cacheActiveHomeworkForOffline(organizationId: string, studentId?: string): Promise<number> {
    const serverHomework = homeworkService.getAll({ organizationId, status: 'published' });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

    const cachedItems: OfflineCachedHomeworkItem[] = serverHomework.map((hw) => {
      let subSummary = undefined;
      if (studentId) {
        const mySub = homeworkSubmissionService.getSubmissionForStudent(hw.id, studentId);
        if (mySub) {
          subSummary = {
            hasSubmitted: mySub.status !== 'draft',
            submissionStatus: mySub.status,
            obtainedMarks: mySub.finalMarks,
            letterGrade: mySub.finalGrade,
            feedback: mySub.latestReview?.feedback?.generalFeedback,
            submittedAt: mySub.submittedAt,
          };
        }
      }

      return {
        id: hw.id,
        organizationId: hw.organizationId,
        campusId: hw.campusId,
        academicYearId: hw.academicYearId,
        classId: hw.classId,
        className: hw.className,
        sectionId: hw.sectionId,
        sectionName: hw.sectionName,
        subjectId: hw.subjectId,
        subjectName: hw.subjectName,
        subjectCode: hw.subjectCode,
        teacherId: hw.teacherId,
        teacherName: hw.teacherName,
        title: hw.title,
        description: hw.description,
        homeworkType: hw.homeworkType,
        status: hw.status,
        assignedDate: hw.issueDate,
        dueDate: hw.dueDate,
        dueTime: hw.dueTime,
        maxMarks: hw.maxMarks,
        passingMarks: hw.passMarks,
        gradingMethod: hw.gradingMethod,
        submissionMode: hw.submissionMode,
        allowLateSubmissions: hw.allowLateSubmission,
        attachments: hw.attachments || [],
        resourceLinks: hw.resourceLinks || [],
        curriculumRef: hw.curriculumRef,
        studentSubmissionSummary: subSummary,
        cachedAt: new Date().toISOString(),
        expiresAt,
      };
    });

    await offlineStorageEngine.cacheHomeworkList(cachedItems);
    this.notifyListeners();
    return cachedItems.length;
  }

  public async getCachedHomework(organizationId?: string): Promise<OfflineCachedHomeworkItem[]> {
    return offlineStorageEngine.getCachedHomeworkList(organizationId);
  }

  // =========================================================================
  // 5. STORAGE & DIAGNOSTICS
  // =========================================================================

  public async getDiagnostics(organizationId?: string): Promise<HomeworkStorageDiagnostics> {
    const engineDiag = await offlineStorageEngine.getStorageDiagnostics(organizationId);
    return {
      totalDrafts: engineDiag.homeworkDrafts,
      totalSubmissions: engineDiag.homeworkSubmissions,
      totalReviews: engineDiag.homeworkReviews,
      totalCachedAssignments: engineDiag.cachedHomework,
      pendingSyncQueueCount: engineDiag.pendingQueue,
      activeConflictsCount: engineDiag.activeConflicts,
      estimatedStorageBytes: engineDiag.estimatedBytes,
      isOnline: networkStatusService.isOnline(),
      isIndexedDBReady: engineDiag.isIndexedDBAvailable,
      lastSyncTimestamp: new Date().toISOString(),
    };
  }
}

export const homeworkOfflineService = HomeworkOfflineService.getInstance();

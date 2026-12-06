/**
 * The Great Garden School OS - Homework Offline & Mobile PWA Types (Phase 9D)
 * Enterprise offline-first drafting, safe student submission queuing,
 * conflict schemas, idempotency controls, and mobile REST API contracts.
 */

import {
  HomeworkModel,
  HomeworkType,
  HomeworkStatus,
  HomeworkGradingMethod,
  HomeworkSubmissionMode,
  HomeworkAttachment,
  HomeworkResourceLink,
  HomeworkCurriculumRef,
} from './homework';
import {
  HomeworkSubmission,
  HomeworkSubmissionStatus,
  HomeworkRubricScore,
} from './homeworkSubmission';

export type OfflineHomeworkSyncStatus =
  | 'local_draft'
  | 'pending_sync'
  | 'syncing'
  | 'synced'
  | 'conflict'
  | 'failed'
  | 'rejected';

export type HomeworkConflictType =
  | 'VERSION_CLASH'
  | 'DUE_DATE_PASSED'
  | 'ALREADY_GRADED'
  | 'ASSIGNMENT_CANCELLED'
  | 'ASSIGNMENT_ARCHIVED'
  | 'MAX_ATTEMPTS_EXCEEDED'
  | 'ACADEMIC_YEAR_LOCKED'
  | 'PERMISSION_REVOKED'
  | 'ENROLLMENT_INACTIVE'
  | 'DUPLICATE_SUBMISSION';

export type HomeworkConflictResolutionAction =
  | 'USE_SERVER'
  | 'USE_LOCAL_OVERWRITE'
  | 'SAVE_AS_NEW_DRAFT'
  | 'FORCE_SUBMIT_LATE'
  | 'DISCARD_LOCAL';

/**
 * Teacher Offline Homework Draft Model
 */
export interface OfflineHomeworkDraft {
  localDraftId: string;
  serverHomeworkId?: string; // If editing an existing server homework
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  teacherId: string;
  teacherName: string;
  classId: string;
  className: string;
  sectionId?: string;
  sectionName?: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  title: string;
  description: string;
  homeworkType: HomeworkType;
  status: 'draft' | 'scheduled' | 'published';
  assignedDate: string;
  dueDate: string;
  dueTime?: string;
  maxMarks?: number;
  passingMarks?: number;
  gradingMethod: HomeworkGradingMethod;
  submissionMode: HomeworkSubmissionMode;
  allowLateSubmissions: boolean;
  latePenaltyPercentage?: number;
  maxAttempts: number;
  attachments: HomeworkAttachment[];
  resourceLinks: HomeworkResourceLink[];
  curriculumRef?: HomeworkCurriculumRef;
  targetStudentIds?: string[];
  localCreatedAt: string;
  localUpdatedAt: string;
  syncStatus: OfflineHomeworkSyncStatus;
  syncError?: string;
  idempotencyKey: string;
  version: number;
}

/**
 * Student Offline Submission Draft Model
 */
export interface OfflineSubmissionDraft {
  localDraftId: string;
  serverSubmissionId?: string; // If updating an existing draft or resubmitting
  homeworkId: string;
  homeworkTitle: string;
  subjectName: string;
  dueDate: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  organizationId: string;
  campusId: string;
  submissionMode: HomeworkSubmissionMode;
  submissionContent?: string;
  studentNotes?: string;
  attachments: {
    id: string;
    fileName: string;
    fileSize: number;
    fileType: string;
    fileUrl: string; // Blob URL or base64 local storage reference
    isOfflinePlaceholder?: boolean;
  }[];
  attemptNumber: number;
  status: OfflineHomeworkSyncStatus;
  action: 'save_draft' | 'finalize_submit';
  localCreatedAt: string;
  localUpdatedAt: string;
  submittedAt?: string;
  syncError?: string;
  idempotencyKey: string;
  serverVersion?: number;
}

/**
 * Teacher Offline Review / Grade Draft Model
 */
export interface OfflineHomeworkReviewDraft {
  localReviewId: string;
  submissionId: string;
  homeworkId: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  organizationId: string;
  campusId: string;
  obtainedMarks?: number;
  letterGrade?: string;
  rubricScores?: HomeworkRubricScore[];
  feedback?: string;
  internalTeacherNotes?: string;
  status: 'graded' | 'resubmission_requested' | 'rejected';
  resubmissionReason?: string;
  resubmissionDeadline?: string;
  localSavedAt: string;
  syncStatus: OfflineHomeworkSyncStatus;
  idempotencyKey: string;
}

/**
 * Cached Read-Only Homework Record for Offline App Browsing
 */
export interface OfflineCachedHomeworkItem {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  classId: string;
  className: string;
  sectionId?: string;
  sectionName?: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string;
  teacherName: string;
  title: string;
  description: string;
  homeworkType: HomeworkType;
  status: HomeworkStatus;
  assignedDate: string;
  dueDate: string;
  dueTime?: string;
  maxMarks?: number;
  passingMarks?: number;
  gradingMethod: HomeworkGradingMethod;
  submissionMode: HomeworkSubmissionMode;
  allowLateSubmissions: boolean;
  attachments: HomeworkAttachment[];
  resourceLinks: HomeworkResourceLink[];
  curriculumRef?: HomeworkCurriculumRef;
  // Student-specific cached state if cached in student context
  studentSubmissionSummary?: {
    hasSubmitted: boolean;
    submissionStatus: HomeworkSubmissionStatus;
    obtainedMarks?: number;
    letterGrade?: string;
    feedback?: string;
    submittedAt?: string;
  };
  cachedAt: string;
  expiresAt: string;
}

/**
 * Homework Synchronization Conflict Record
 */
export interface HomeworkSyncConflictRecord {
  conflictId: string;
  operationId: string;
  entityType: 'HOMEWORK_ASSIGNMENT' | 'HOMEWORK_SUBMISSION' | 'HOMEWORK_REVIEW';
  entityId: string;
  homeworkId: string;
  homeworkTitle: string;
  organizationId: string;
  campusId: string;
  userId: string;
  userName: string;
  userRole: string;
  conflictType: HomeworkConflictType;
  localValue: {
    title?: string;
    description?: string;
    dueDate?: string;
    status?: string;
    content?: string;
    marks?: number;
    feedback?: string;
    updatedAt: string;
    version?: number;
  };
  serverValue: {
    title?: string;
    description?: string;
    dueDate?: string;
    status?: string;
    content?: string;
    marks?: number;
    feedback?: string;
    updatedAt: string;
    version?: number;
    reason?: string;
  };
  detectedAt: string;
  reason: string;
  isResolved: boolean;
  resolutionAction?: HomeworkConflictResolutionAction;
  resolvedAt?: string;
  resolvedById?: string;
  resolvedByName?: string;
  resolutionNotes?: string;
}

/**
 * Mobile API Payload Standards
 */
export interface MobileApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    timestamp: string;
    eTag?: string;
    cached?: boolean;
  };
}

export interface MobileHomeworkSyncRequest {
  idempotencyKey: string;
  organizationId: string;
  campusId: string;
  userId: string;
  userRole: string;
  clientTimestamp: string;
  drafts: OfflineHomeworkDraft[];
  submissions: OfflineSubmissionDraft[];
  reviews: OfflineHomeworkReviewDraft[];
}

export interface MobileHomeworkSyncResponse {
  syncId: string;
  serverTimestamp: string;
  status: 'full_success' | 'partial_success' | 'conflict' | 'rejected';
  processedDraftsCount: number;
  processedSubmissionsCount: number;
  processedReviewsCount: number;
  conflicts: HomeworkSyncConflictRecord[];
  results: {
    entityId: string;
    localId: string;
    entityType: 'draft' | 'submission' | 'review';
    status: 'synced' | 'conflict' | 'rejected';
    serverId?: string;
    message?: string;
  }[];
}

export interface HomeworkStorageDiagnostics {
  totalDrafts: number;
  totalSubmissions: number;
  totalReviews: number;
  totalCachedAssignments: number;
  pendingSyncQueueCount: number;
  activeConflictsCount: number;
  estimatedStorageBytes: number;
  lastSyncTimestamp?: string;
  isOnline: boolean;
  isIndexedDBReady: boolean;
  deviceAccountOwnerId?: string;
}

/**
 * The Great Garden School OS - Homework & Assignments Engine Types
 * Multi-tenant, campus-isolated data structures with curriculum alignment,
 * versioning, scheduled publication, safe attachments, and RBAC scoping.
 */

export type HomeworkType =
  | 'homework'
  | 'assignment'
  | 'worksheet'
  | 'project'
  | 'reading'
  | 'practice'
  | 'revision'
  | 'classwork_followup'
  | 'lab_report'
  | 'essay'
  | 'case_study';

export type HomeworkPriority = 'normal' | 'important' | 'urgent';

export type HomeworkStatus =
  | 'draft'
  | 'scheduled'
  | 'published'
  | 'in_progress'
  | 'due_soon'
  | 'overdue'
  | 'completed'
  | 'archived'
  | 'cancelled';

export type HomeworkGradingMethod =
  | 'numeric_marks'
  | 'letter_grade'
  | 'pass_fail'
  | 'rubric'
  | 'ungraded';

export type GradingMethod = HomeworkGradingMethod;

export type HomeworkSubmissionMode =
  | 'online_file'
  | 'text_entry'
  | 'physical_notebook'
  | 'hybrid';

export type SubmissionMode = HomeworkSubmissionMode;

export interface HomeworkAttachment {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number; // in bytes
  fileUrl: string;
  uploadedAt: string;
  uploadedById: string;
  uploadedByName: string;
  mimeCategory?: 'pdf' | 'document' | 'spreadsheet' | 'presentation' | 'image' | 'archive' | 'text' | 'other';
}

export interface HomeworkResourceLink {
  id: string;
  title: string;
  url: string;
  description?: string;
  type: 'website' | 'video' | 'document' | 'reference' | 'interactive';
}

export interface HomeworkCurriculumRef {
  curriculumId?: string;
  curriculumTitle?: string;
  unitId?: string;
  unitTitle?: string;
  chapterId?: string;
  chapterTitle?: string;
  topicId?: string;
  topicTitle?: string;
  learningObjectiveIds?: string[];
  learningObjectiveCodes?: string[];
}

export interface HomeworkVersion {
  versionNumber: number;
  changedAt: string;
  changedById: string;
  changedByName: string;
  changedByRole: string;
  changeReason: string;
  changedFields: string[];
  previousDueDate?: string;
  newDueDate?: string;
  snapshotSummary?: string;
}

export interface HomeworkTargetStudent {
  studentId: string;
  admissionNumber: string;
  rollNumber?: string;
  studentName: string;
  avatarUrl?: string;
  gender?: string;
  status: 'active' | 'transferred' | 'withdrawn';
}

export interface HomeworkModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  termId?: string;
  termName?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string;
  teacherName: string;
  teacherEmail?: string;
  teacherAvatarUrl?: string;

  // Content
  title: string;
  description: string;
  instructions?: string;
  homeworkType: HomeworkType;
  priority: HomeworkPriority;
  curriculumRef?: HomeworkCurriculumRef;

  // Dates & Scheduling
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm (e.g. "23:59")
  timezone?: string;
  scheduledPublishAt?: string; // ISO datetime when status='scheduled'
  publishedAt?: string; // ISO datetime

  // Grading & Assessment Foundations
  gradingMethod: HomeworkGradingMethod;
  maxMarks?: number;
  passMarks?: number;
  submissionMode: HomeworkSubmissionMode;
  allowLateSubmission: boolean;
  lateSubmissionCutoff?: string;
  rubricId?: string;
  allowTextSubmission?: boolean;
  allowFileSubmission?: boolean;
  allowMultipleFiles?: boolean;
  allowLinkSubmission?: boolean;
  maxFiles?: number;
  maxFileSizeMb?: number;
  allowResubmission?: boolean;
  maxResubmissions?: number;
  latePenaltyPolicy?: 'none' | 'warning_only' | 'deduct_percentage' | 'manual_decision';
  latePenaltyPercentPerDay?: number;

  // Attachments & Links
  attachments: HomeworkAttachment[];
  resourceLinks: HomeworkResourceLink[];

  // Lifecycle & Status
  status: HomeworkStatus;
  currentVersion: number;
  versions: HomeworkVersion[];

  // Cancellation / Archival Metadata
  cancelledAt?: string;
  cancelledById?: string;
  cancelledByName?: string;
  cancellationReason?: string;
  archivedAt?: string;
  archivedById?: string;
  archiveReason?: string;

  // Target metrics
  totalTargetStudents: number;

  // Tracking
  createdBy: string;
  createdByName: string;
  updatedBy?: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateHomeworkPayload {
  organizationId?: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  classId: string;
  className?: string;
  sectionId: string;
  sectionName?: string;
  subjectId: string;
  subjectName?: string;
  subjectCode?: string;
  teacherId: string;
  teacherName?: string;
  teacherEmail?: string;
  teacherAvatarUrl?: string;
  title: string;
  description: string;
  instructions?: string;
  homeworkType?: HomeworkType;
  priority?: HomeworkPriority;
  curriculumRef?: HomeworkCurriculumRef;
  issueDate: string;
  dueDate: string;
  dueTime?: string;
  timezone?: string;
  gradingMethod?: HomeworkGradingMethod;
  maxMarks?: number;
  passMarks?: number;
  submissionMode?: HomeworkSubmissionMode;
  allowLateSubmission?: boolean;
  lateSubmissionCutoff?: string;
  attachments?: (HomeworkAttachment | Omit<HomeworkAttachment, 'id' | 'uploadedAt' | 'uploadedById' | 'uploadedByName'>)[];
  resourceLinks?: (HomeworkResourceLink | Omit<HomeworkResourceLink, 'id'>)[];
  status?: 'draft' | 'scheduled' | 'published';
  scheduledPublishAt?: string;
}

export interface UpdateHomeworkPayload {
  organizationId?: string;
  campusId?: string;
  campusName?: string;
  academicYearId?: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  subjectId?: string;
  subjectName?: string;
  subjectCode?: string;
  title?: string;
  description?: string;
  instructions?: string;
  homeworkType?: HomeworkType;
  priority?: HomeworkPriority;
  curriculumRef?: HomeworkCurriculumRef;
  dueDate?: string;
  dueTime?: string;
  timezone?: string;
  gradingMethod?: HomeworkGradingMethod;
  maxMarks?: number;
  passMarks?: number;
  submissionMode?: HomeworkSubmissionMode;
  allowLateSubmission?: boolean;
  lateSubmissionCutoff?: string;
  attachments?: HomeworkAttachment[];
  resourceLinks?: HomeworkResourceLink[];
  status?: HomeworkStatus;
  scheduledPublishAt?: string;
  changeReason?: string;
}

export interface ChangeDueDatePayload {
  homeworkId: string;
  newDueDate: string;
  newDueTime?: string;
  reason: string;
  notifyStudents?: boolean;
  notifyParents?: boolean;
}

export interface CancelHomeworkPayload {
  homeworkId: string;
  reason: string;
  notifyStudents?: boolean;
  notifyParents?: boolean;
}

export interface HomeworkFilterParams {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  termId?: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  teacherId?: string;
  status?: HomeworkStatus | 'all';
  priority?: HomeworkPriority | 'all';
  homeworkType?: HomeworkType | 'all';
  submissionMode?: HomeworkSubmissionMode | 'all';
  curriculumUnitId?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  search?: string;
  searchQuery?: string;
  page?: number;
  limit?: number;
  sortBy?: 'dueDate' | 'createdAt' | 'title' | 'status' | 'subjectName';
  sortDirection?: 'asc' | 'desc';
}

export interface HomeworkStatsMetrics {
  totalCount: number;
  publishedCount: number;
  scheduledCount: number;
  draftCount: number;
  archivedCount: number;
  cancelledCount: number;
  dueThisWeekCount: number;
  overdueCount: number;
  totalTargetStudents: number;
  subjectBreakdown: { subjectName: string; count: number; activeCount: number }[];
  classBreakdown: { className: string; count: number }[];
}

export type HomeworkStats = HomeworkStatsMetrics;

export interface HomeworkValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  holidayConflict?: {
    isConflict: boolean;
    holidayName?: string;
    holidayDate?: string;
  };
}

export * from './homeworkSubmission';


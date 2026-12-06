/**
 * The Great Garden School OS - Student Homework Submission, Review & Grading Types (Phase 9B)
 * Multi-tenant data structures supporting drafts, final submissions, multi-file uploads,
 * late submission policies, multiple attempts/resubmissions, rubric scoring, teacher feedback,
 * private notes, grade locks with audited corrections, and exemptions.
 */

import { HomeworkGradingMethod, HomeworkPriority, HomeworkType } from './homework';

export type HomeworkSubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'late'
  | 'under_review'
  | 'returned'
  | 'resubmission_requested'
  | 'graded'
  | 'completed'
  | 'rejected'
  | 'excused'
  | 'waived';

export type SubmissionLateStatus = 'on_time' | 'late' | 'very_late';

export type SubmissionFilterStatus = HomeworkSubmissionStatus | 'all' | 'pending' | 'missing' | 'awaiting_review';

export interface HomeworkSubmissionFile {
  id: string;
  submissionId: string;
  attemptNumber: number;
  fileName: string;
  fileType: string;
  fileSize: number; // bytes
  fileUrl: string;
  uploadedAt: string;
  mimeCategory: 'pdf' | 'document' | 'spreadsheet' | 'presentation' | 'image' | 'archive' | 'text' | 'other';
}

export interface HomeworkSubmissionLink {
  id: string;
  url: string;
  title?: string;
  description?: string;
}

export interface HomeworkSubmissionAttempt {
  id: string;
  submissionId: string;
  attemptNumber: number;
  submittedAt: string;
  status: HomeworkSubmissionStatus;
  lateStatus: SubmissionLateStatus;
  minutesLate?: number;
  textAnswer?: string;
  files: HomeworkSubmissionFile[];
  links: HomeworkSubmissionLink[];
  studentComment?: string;
}

export interface HomeworkRubricCriterionLevel {
  id: string;
  name: string; // e.g. "Excellent", "Proficient", "Developing", "Beginning"
  points: number; // e.g. 4, 3, 2, 1
  description?: string;
}

export interface HomeworkRubricCriterion {
  id: string;
  title: string; // e.g. "Scientific Accuracy & Calculations"
  description?: string;
  maxPoints: number;
  weight?: number;
  levels: HomeworkRubricCriterionLevel[];
}

export interface HomeworkRubric {
  id: string;
  organizationId: string;
  campusId?: string;
  title: string;
  description?: string;
  subjectId?: string;
  subjectName?: string;
  criteria: HomeworkRubricCriterion[];
  totalMaxPoints: number;
  createdAt: string;
  updatedAt: string;
}

export interface HomeworkRubricScore {
  criterionId: string;
  criterionTitle: string;
  selectedLevelId: string;
  selectedLevelName: string;
  pointsAwarded: number;
  maxPoints: number;
  comment?: string;
}

export interface HomeworkTeacherFeedback {
  generalFeedback?: string;
  strengths?: string;
  improvements?: string;
  nextSteps?: string;
  criterionRemarks?: Record<string, string>;
}

export interface HomeworkReview {
  id: string;
  submissionId: string;
  attemptNumber: number;
  reviewerId: string;
  reviewerName: string;
  reviewerRole: string;
  reviewedAt: string;
  marksAwarded?: number;
  maxMarks: number;
  percentage?: number;
  grade?: string;
  isPassed?: boolean;
  rubricSnapshot?: {
    rubricId: string;
    rubricTitle: string;
    scores: HomeworkRubricScore[];
    totalScore: number;
    maxScore: number;
  };
  feedback?: HomeworkTeacherFeedback;
  privateNotes?: string; // High-security internal faculty notes, stripped from student/parent views
  status: 'reviewed' | 'returned' | 'resubmission_requested' | 'graded';
  resubmissionDetails?: {
    reason: string;
    instructions: string;
    newDeadline?: string;
  };
}

export interface HomeworkGradeCorrection {
  id: string;
  oldMarks: number;
  newMarks: number;
  oldGrade?: string;
  newGrade?: string;
  reason: string;
  changedById: string;
  changedByName: string;
  timestamp: string;
}

export interface HomeworkExemption {
  id: string;
  studentId: string;
  homeworkId: string;
  type: 'excused' | 'waived';
  reason: string;
  grantedById: string;
  grantedByName: string;
  grantedAt: string;
}

export interface HomeworkSubmission {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  homeworkId: string;
  studentId: string;
  studentName: string;
  studentAdmissionNumber: string;
  studentRollNumber?: string;
  studentAvatarUrl?: string;
  classId: string;
  className?: string;
  sectionId: string;
  sectionName?: string;
  subjectId: string;
  subjectName?: string;
  subjectCode?: string;

  currentAttempt: number;
  status: HomeworkSubmissionStatus;
  lateStatus?: SubmissionLateStatus;
  submittedAt?: string;

  isDraft: boolean;
  draftContent?: {
    textAnswer?: string;
    files: HomeworkSubmissionFile[];
    links: HomeworkSubmissionLink[];
    studentComment?: string;
    lastSavedAt?: string;
  };

  attempts: HomeworkSubmissionAttempt[];
  latestReview?: HomeworkReview;
  reviewHistory: HomeworkReview[];

  finalMarks?: number;
  finalPercentage?: number;
  finalGrade?: string;
  gradedAt?: string;
  gradeCorrections: HomeworkGradeCorrection[];

  exemption?: HomeworkExemption;
  reopenedDetails?: {
    reopenedAt: string;
    reopenedById: string;
    reopenedByName: string;
    reason: string;
    newDeadline?: string;
  };

  referenceCode: string; // e.g. SUB-TGG-2026-0842-10A-01
  createdAt: string;
  updatedAt: string;
}

// Student Inbox View Item (Composite of Homework + Student's Submission)
export interface StudentHomeworkInboxItem {
  homeworkId: string;
  title: string;
  description: string;
  instructions?: string;
  homeworkType: HomeworkType;
  priority: HomeworkPriority;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string;
  teacherName: string;
  teacherAvatarUrl?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  issueDate: string;
  dueDate: string;
  dueTime?: string;
  gradingMethod: HomeworkGradingMethod;
  maxMarks?: number;
  passMarks?: number;
  allowLateSubmission: boolean;
  lateSubmissionCutoff?: string;
  attachmentsCount: number;
  resourceLinksCount: number;
  curriculumTopicTitle?: string;
  learningObjectives?: string[];

  // Student specific submission status
  submission?: HomeworkSubmission;
  derivedStatus:
    | 'new'
    | 'pending'
    | 'due_today'
    | 'due_soon'
    | 'overdue'
    | 'submitted'
    | 'graded'
    | 'returned'
    | 'resubmission_requested'
    | 'completed'
    | 'excused'
    | 'closed';
  isOverdue: boolean;
  isDueToday: boolean;
  isDueSoon: boolean;
  canSubmit: boolean;
  canResubmit: boolean;
  marksObtained?: number;
  grade?: string;
  hasFeedback: boolean;
}

// Class Submission Summary for Teachers
export interface ClassRosterSubmissionItem {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber?: string;
  avatarUrl?: string;
  submissionStatus: HomeworkSubmissionStatus | 'missing';
  submission?: HomeworkSubmission;
  submittedAt?: string;
  lateStatus?: SubmissionLateStatus;
  attemptNumber: number;
  marks?: number;
  maxMarks?: number;
  grade?: string;
  isReviewed: boolean;
}

export interface ClassSubmissionSummary {
  homeworkId: string;
  homeworkTitle: string;
  subjectName: string;
  className: string;
  sectionName: string;
  dueDate: string;
  dueTime?: string;
  maxMarks?: number;
  totalTargetStudents: number;
  totalSubmitted: number;
  totalGraded: number;
  totalAwaitingReview: number;
  totalMissing: number;
  totalLate: number;
  totalExcused: number;
  submissionRate: number; // percentage
  roster: ClassRosterSubmissionItem[];
}

export interface SaveDraftPayload {
  homeworkId: string;
  studentId: string;
  textAnswer?: string;
  files?: HomeworkSubmissionFile[];
  links?: HomeworkSubmissionLink[];
  studentComment?: string;
}

export interface SubmitHomeworkPayload {
  homeworkId: string;
  studentId: string;
  textAnswer?: string;
  files?: HomeworkSubmissionFile[];
  links?: HomeworkSubmissionLink[];
  studentComment?: string;
  confirmAcknowledgement?: boolean;
}

export interface ReviewSubmissionPayload {
  submissionId: string;
  marksAwarded?: number;
  grade?: string;
  rubricScores?: HomeworkRubricScore[];
  generalFeedback?: string;
  strengths?: string;
  improvements?: string;
  nextSteps?: string;
  privateNotes?: string;
  action: 'grade' | 'return' | 'request_resubmission';
  resubmissionReason?: string;
  resubmissionInstructions?: string;
  resubmissionNewDeadline?: string;
}

export interface CorrectGradePayload {
  submissionId: string;
  newMarks: number;
  newGrade?: string;
  reason: string;
}

export interface ReopenSubmissionPayload {
  submissionId?: string;
  homeworkId: string;
  studentId: string;
  newDeadline: string;
  reason: string;
}

export interface ExemptStudentPayload {
  homeworkId: string;
  studentId: string;
  type: 'excused' | 'waived';
  reason: string;
}

export interface SubmissionFilterParams {
  organizationId?: string;
  campusId?: string;
  homeworkId?: string;
  studentId?: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  status?: SubmissionFilterStatus;
  lateOnly?: boolean;
  gradedOnly?: boolean;
  ungradedOnly?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

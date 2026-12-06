/**
 * The Great Garden School OS - Phase 11C Types
 * Canonical Master Data Models for Marks Entry, Validation, Absenteeism,
 * Review & Approval Workflows, Locking, Corrections, Grade Calculations & Analytics.
 */

export type AttendanceEligibilityStatus = 'PRESENT' | 'ABSENT' | 'EXCUSED' | 'EXEMPT';

export type MarkLifecycleStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'RETURNED'
  | 'APPROVED'
  | 'LOCKED'
  | 'CORRECTED'
  | 'VOIDED';

export type MarksRoundingPolicy = 'NONE' | 'INTEGER' | 'ONE_DECIMAL' | 'TWO_DECIMALS';

export interface MarksValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface StudentComponentMark {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  assessmentId: string;
  assessmentName: string;
  examSessionId?: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  componentId?: string;
  componentName?: string;
  componentCode?: string;
  componentWeight?: number;
  studentId: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  enrollmentId?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  attendanceStatus: AttendanceEligibilityStatus;
  rawMarks?: number;
  baseMarks?: number;
  extraCredit?: number;
  maximumMarks: number;
  passingMarks: number;
  percentage?: number;
  gradeCode?: string;
  gradeName?: string;
  gradePoint?: number;
  isPassing?: boolean;
  weightContribution?: number;
  status: MarkLifecycleStatus;
  version: number;
  teacherRemarks?: string;
  reviewerRemarks?: string;
  submittedBy?: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  lockedBy?: string;
  lockedAt?: string;
  isLocked: boolean;
  correctionCount: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface StudentSubjectMark {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  assessmentId: string;
  assessmentName: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  totalRawMarks: number;
  totalMaximumMarks: number;
  totalPassingMarks: number;
  percentage: number;
  gradeCode: string;
  gradeName?: string;
  gradePoint: number;
  isPassing: boolean;
  attendanceStatus: AttendanceEligibilityStatus;
  status: MarkLifecycleStatus;
  componentMarks: StudentComponentMark[];
  updatedAt: string;
}

export interface MarksCorrectionRequest {
  id: string;
  markId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  assessmentId: string;
  assessmentName: string;
  subjectId: string;
  subjectName: string;
  componentId?: string;
  componentName?: string;
  currentValue?: number;
  requestedValue?: number;
  currentAttendanceStatus: AttendanceEligibilityStatus;
  requestedAttendanceStatus: AttendanceEligibilityStatus;
  reason: string;
  requestedBy: string;
  requestedByName: string;
  requestedByRole: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedByRole?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'APPLIED';
  appliedAt?: string;
}

export interface MarksRevision {
  id: string;
  markId: string;
  version: number;
  rawMarks?: number;
  attendanceStatus: AttendanceEligibilityStatus;
  percentage?: number;
  gradeCode?: string;
  status: MarkLifecycleStatus;
  changedBy: string;
  changedByName: string;
  changedByRole: string;
  changeType:
    | 'CREATE'
    | 'UPDATE'
    | 'DRAFT_SAVE'
    | 'SUBMIT'
    | 'APPROVE'
    | 'LOCK'
    | 'CORRECTION'
    | 'OVERRIDE'
    | 'RETURN'
    | 'VOID';
  reason?: string;
  timestamp: string;
}

export type MarksDataQualityIssueType =
  | 'MARK_ABOVE_MAXIMUM'
  | 'NEGATIVE_MARKS'
  | 'MISSING_MARK'
  | 'MARK_WITHOUT_ELIGIBLE_STUDENT'
  | 'MARK_FOR_CANCELLED_SESSION'
  | 'MARK_FOR_WRONG_SUBJECT'
  | 'MARK_FOR_WRONG_COMPONENT'
  | 'DUPLICATE_MARK'
  | 'GRADING_SCHEME_MISMATCH'
  | 'INVALID_GRADE_BAND'
  | 'LOCKED_MARK_MODIFIED_IMPROPERLY'
  | 'ORPHAN_MARK_RECORD';

export interface MarksDataQualityIssue {
  id: string;
  organizationId: string;
  campusId: string;
  assessmentId: string;
  assessmentName: string;
  subjectId?: string;
  subjectName?: string;
  componentId?: string;
  componentName?: string;
  studentId?: string;
  studentName?: string;
  markId?: string;
  issueType: MarksDataQualityIssueType;
  severity: 'ERROR' | 'WARNING';
  description: string;
  details?: Record<string, unknown>;
  isResolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  createdAt: string;
}

export interface MarksStatisticalAnomaly {
  markId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  rawMarks: number;
  percentage: number;
  classMean: number;
  standardDeviation: number;
  zScore: number;
  anomalyType: 'UNUSUALLY_HIGH' | 'UNUSUALLY_LOW' | 'STATISTICAL_OUTLIER';
  description: string;
}

export interface MarksSheetSummary {
  assessmentId: string;
  assessmentName: string;
  subjectId: string;
  subjectName: string;
  componentId?: string;
  componentName?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  totalEligible: number;
  enteredCount: number;
  missingCount: number;
  absentCount: number;
  excusedCount: number;
  exemptCount: number;
  draftCount: number;
  submittedCount: number;
  underReviewCount: number;
  approvedCount: number;
  lockedCount: number;
  completionPercentage: number;
  averageMarks: number;
  medianMarks: number;
  highestMarks: number;
  lowestMarks: number;
  passCount: number;
  failCount: number;
  passRate: number;
  overallStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'UNDER_REVIEW' | 'RETURNED' | 'APPROVED' | 'LOCKED';
}

export interface MissingMarkItem {
  id: string;
  assessmentId: string;
  assessmentName: string;
  subjectId: string;
  subjectName: string;
  componentId?: string;
  componentName?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  assignedTeacherId?: string;
  assignedTeacherName?: string;
  examSessionDate?: string;
  daysOverdue: number;
  status: 'PENDING_ENTRY' | 'ABSENT_UNCONFIRMED' | 'EXCUSED_UNCONFIRMED';
}

export interface BulkMarksRow {
  studentId: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  rawMarks?: number | string;
  attendanceStatus: AttendanceEligibilityStatus;
  teacherRemarks?: string;
  isValid?: boolean;
  errorMessage?: string;
}

export interface MarksFilterParams {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  assessmentId?: string;
  examSessionId?: string;
  subjectId?: string;
  componentId?: string;
  classId?: string;
  sectionId?: string;
  studentId?: string;
  status?: MarkLifecycleStatus | MarkLifecycleStatus[];
  attendanceStatus?: AttendanceEligibilityStatus;
  searchQuery?: string;
  isLocked?: boolean;
  isPassing?: boolean;
  hasCorrections?: boolean;
}

/**
 * The Great Garden School OS - Phase 11D
 * Canonical Master Data Models for Final Result Engine, Subject Aggregation,
 * Term & Annual Calculations, GPA/CGPA Foundations, Pass/Fail Consolidation,
 * Promotion Integration, Versioning, Report Cards, Transcripts & Publishing.
 */

import { AttendanceEligibilityStatus, MarkLifecycleStatus } from './marks';

export type ResultLifecycleStatus =
  | 'DRAFT'
  | 'CALCULATING'
  | 'INCOMPLETE'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'LOCKED'
  | 'PUBLISHED'
  | 'CORRECTED'
  | 'VOIDED'
  | 'ARCHIVED';

export type ResultPeriodType =
  | 'ASSESSMENT'
  | 'TERM'
  | 'SEMESTER'
  | 'QUARTER'
  | 'ANNUAL'
  | 'FINAL_GRADUATION';

export type PassFailStatus =
  | 'PASSED'
  | 'FAILED'
  | 'PROBATION'
  | 'CONDITIONAL_PASS'
  | 'INCOMPLETE'
  | 'WITHHELD'
  | 'EXEMPT';

export type SubjectPassStatus =
  | 'PASSED'
  | 'FAILED'
  | 'ABSENT'
  | 'EXEMPT'
  | 'INCOMPLETE';

export type PromotionEligibilityStatus =
  | 'ELIGIBLE'
  | 'REPEAT_RECOMMENDED'
  | 'REVIEW_REQUIRED'
  | 'PENDING';

export type GraduationEligibilityStatus =
  | 'ELIGIBLE'
  | 'REQUIREMENTS_UNSATISFIED'
  | 'REVIEW_REQUIRED'
  | 'PENDING';

export type ResultPresentationMode =
  | 'PERCENTAGE_ONLY'
  | 'GRADE_ONLY'
  | 'GPA_ONLY'
  | 'PERCENTAGE_AND_GRADE'
  | 'PERCENTAGE_AND_GPA'
  | 'ALL';

export interface AssessmentContribution {
  assessmentId: string;
  assessmentName: string;
  assessmentCode: string;
  weight: number; // e.g. 40 (meaning 40%)
  rawMarks: number;
  maximumMarks: number;
  percentage: number;
  weightedContribution: number; // e.g. (82 / 100) * 40 = 32.8
  gradeCode: string;
  gradePoint: number;
  attendanceStatus: AttendanceEligibilityStatus;
  status: MarkLifecycleStatus;
  markVersion: number;
}

export interface StudentSubjectResult {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  periodType: ResultPeriodType;
  periodId: string; // Term ID or Academic Year ID
  periodName: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  enrollmentId?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  subjectCategory?: string;
  credits: number;
  subjectWeight: number; // Relative weight in term/annual aggregation (e.g. 1, 2)
  totalRawMarks: number;
  totalMaximumMarks: number;
  percentage: number;
  weightedContribution: number;
  gradeCode: string;
  gradeName: string;
  gradePoint: number;
  isPassing: boolean;
  passStatus: SubjectPassStatus;
  assessmentBreakdown: AssessmentContribution[];
  teacherRemarks?: string;
  isProvisional?: boolean;
  status: ResultLifecycleStatus;
  version: number;
}

export type ResultAnomalyType =
  | 'MISSING_SUBJECT'
  | 'UNUSUAL_SCORE_DISTRIBUTION'
  | 'LARGE_CORRECTION_CHANGE'
  | 'UNEXPECTED_FAILING_PATTERN'
  | 'OUTLIER_SCORE'
  | 'INCOMPLETE_COMPONENTS'
  | 'ABSENTEE_WARNING';

export interface ResultAnomalyFlag {
  id: string;
  type: ResultAnomalyType;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  subjectId?: string;
  subjectName?: string;
  details?: Record<string, unknown>;
}

export interface ResultVersionSnapshot {
  version: number;
  calculatedAt: string;
  calculatedBy: string;
  overallPercentage: number;
  gpa: number;
  passFailStatus: PassFailStatus;
  changeReason?: string;
  gradingSchemeId?: string;
  gradingSchemeVersion?: number;
  weightConfigHash?: string;
  sourceMarkVersions?: Record<string, number>;
}

export interface StudentTermResult {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  academicYearName: string;
  periodType: ResultPeriodType;
  periodId: string; // term id or semester id
  periodName: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  admissionNumber: string;
  studentAvatarUrl?: string;
  enrollmentId?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;

  // Consolidated Subjects
  subjectResults: StudentSubjectResult[];

  // Aggregated Metrics
  totalCredits: number;
  earnedCredits: number;
  totalRawMarks: number;
  totalMaxMarks: number;
  overallPercentage: number;
  overallGradeCode: string;
  overallGradeName: string;
  gpa: number;
  gpaScale: number; // e.g. 4.0, 5.0, 10.0
  cgpa?: number; // Cumulative GPA across terms

  // Pass/Fail & Categorization
  passedSubjectsCount: number;
  failedSubjectsCount: number;
  absentSubjectsCount: number;
  exemptSubjectsCount: number;
  incompleteSubjectsCount: number;
  passFailStatus: PassFailStatus;

  // Phase 7E Promotion & Graduation Integrations
  promotionEligibility: PromotionEligibilityStatus;
  promotionRecommendation?: 'promote' | 'repeat' | 'review' | 'graduate' | 'hold';
  promotionNotes?: string;
  graduationEligibility?: GraduationEligibilityStatus;

  // Workflow Lifecycle
  status: ResultLifecycleStatus;
  isProvisional: boolean;
  recalculationRequired: boolean;
  recalculationReason?: string;
  anomalyFlags: ResultAnomalyFlag[];

  // Performance Context
  rankInClass?: number;
  rankInSection?: number;
  attendanceRate?: number; // e.g. 96.5%
  teacherRemarks?: string;
  principalRemarks?: string;
  conduct?: string;

  // Versioning & Traceability
  version: number;
  versionHistory: ResultVersionSnapshot[];
  gradingSchemeId: string;
  gradingSchemeName?: string;
  calculationPolicy: string;

  // Audit Timestamps
  calculatedAt: string;
  calculatedBy: string;
  approvedAt?: string;
  approvedBy?: string;
  lockedAt?: string;
  lockedBy?: string;
  publishedAt?: string;
  publishedBy?: string;
  withdrawnAt?: string;
  withdrawnBy?: string;
  withdrawnReason?: string;
}

export interface StudentAnnualResult extends StudentTermResult {
  includedTerms: {
    termId: string;
    termName: string;
    termWeight: number; // e.g. 50%
    termGpa: number;
    termPercentage: number;
  }[];
  finalPromotionDecision?: 'promote' | 'repeat' | 'review' | 'graduate';
}

export interface ResultReadinessCheck {
  isReady: boolean;
  academicYearConfigured: boolean;
  periodConfigured: boolean;
  assessmentsExist: boolean;
  assessmentsCount: number;
  allMarksApprovedOrLocked: boolean;
  approvedMarksCount: number;
  unapprovedMarksCount: number;
  missingMarksCount: number;
  gradingSchemeValid: boolean;
  weightsValid: boolean;
  blockingIssues: string[];
  warnings: string[];
}

export interface ResultPublishingPayload {
  scope: 'ENTIRE_CLASS' | 'SELECTED_STUDENTS' | 'SECTION' | 'CAMPUS';
  academicYearId: string;
  periodId: string;
  classId?: string;
  sectionId?: string;
  studentIds?: string[];
  campusId?: string;
  isScheduled: boolean;
  scheduledPublishAt?: string;
  timezone?: string;
  notifyStudents: boolean;
  notifyParents: boolean;
  notifyChannels: ('in_app' | 'email' | 'whatsapp')[];
}

export interface ReportCardSignatory {
  role: 'CLASS_TEACHER' | 'COORDINATOR' | 'PRINCIPAL' | 'EXAM_CONTROLLER';
  title: string;
  name: string;
  showSignatureLine: boolean;
}

export interface ReportCardTemplate {
  id: string;
  organizationId: string;
  campusId: string;
  name: string;
  code: string;
  version: number;
  status: 'draft' | 'published' | 'archived';
  headerTitle: string;
  subTitle: string;
  schoolLogoUrl?: string;
  themeColor: string;
  showAttendance: boolean;
  showGpa: boolean;
  showPercentage: boolean;
  showRank: boolean;
  showRemarks: boolean;
  showConduct: boolean;
  presentationMode: ResultPresentationMode;
  signatories: ReportCardSignatory[];
  footerNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportCardRecord {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  periodId: string;
  periodName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  className: string;
  sectionName: string;
  templateId: string;
  templateVersion: number;
  resultVersion: number;
  overallPercentage: number;
  overallGrade: string;
  gpa: number;
  passFailStatus: PassFailStatus;
  isPublished: boolean;
  generatedAt: string;
  generatedBy: string;
  publishedAt?: string;
  dataSnapshot: {
    result: StudentTermResult;
    template: ReportCardTemplate;
  };
}

export interface StudentTranscriptTermEntry {
  academicYearId: string;
  academicYearName: string;
  periodId: string;
  periodName: string;
  className: string;
  sectionName: string;
  termGpa: number;
  termPercentage: number;
  earnedCredits: number;
  totalCredits: number;
  passFailStatus: PassFailStatus;
  subjects: {
    subjectCode: string;
    subjectName: string;
    credits: number;
    percentage: number;
    gradeCode: string;
    gradePoint: number;
    isPassing: boolean;
  }[];
}

export interface StudentTranscript {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  dateOfBirth: string;
  enrollmentDate: string;
  currentClass: string;
  currentSection: string;
  termsHistory: StudentTranscriptTermEntry[];
  cumulativeGpa: number;
  cumulativeCredits: number;
  cumulativePercentage: number;
  academicStanding: 'HONORS' | 'GOOD_STANDING' | 'ACADEMIC_PROBATION' | 'GRADUATED';
  generatedAt: string;
  generatedBy: string;
  version: number;
  isOfficial: boolean;
}

export interface ResultAnalyticsSummary {
  periodId: string;
  periodName: string;
  className: string;
  totalStudents: number;
  resultsCalculated: number;
  resultsPublished: number;
  classAveragePercentage: number;
  classAverageGpa: number;
  passRatePercentage: number;
  failRatePercentage: number;
  highestPercentage: number;
  lowestPercentage: number;
  gradeDistribution: Record<string, number>;
  gpaDistribution: { range: string; count: number }[];
  subjectAverages: {
    subjectId: string;
    subjectName: string;
    averagePercentage: number;
    passRate: number;
    failCount: number;
  }[];
  atRiskStudentsCount: number;
  incompleteResultsCount: number;
}

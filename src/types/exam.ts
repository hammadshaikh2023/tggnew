/**
 * The Great Garden School OS - Phase 11A: Exam Types, Assessment Structure & Exam Setup Foundation
 * 
 * Canonical type definitions for:
 * - Configurable Exam Types
 * - Assessment / Exam Definitions (with multi-scope resolution)
 * - Assessment Components (Theory, Practical, Oral, Project, etc.)
 * - Subject Assessment Participation & Configuration
 * - Grading Schemes & Grade Bands (Letter, GPA, Percentage, Pass/Fail)
 * - Weighting Foundations
 * - Assessment Templates
 * - Readiness Checklist & Locking Engine
 */

export type ExamTypeCategory =
  | 'FORMATIVE'
  | 'SUMMATIVE'
  | 'INTERNAL'
  | 'EXTERNAL'
  | 'PRACTICAL'
  | 'ORAL'
  | 'PROJECT'
  | 'DIAGNOSTIC'
  | 'STANDARDIZED'
  | 'OTHER';

export type ExamCategory = ExamTypeCategory;

export type AssessmentNature =
  | 'EXAM'
  | 'TEST'
  | 'QUIZ'
  | 'ASSIGNMENT'
  | 'PROJECT'
  | 'PRACTICAL'
  | 'ORAL'
  | 'COURSEWORK'
  | 'OTHER';

export type ExamTypeStatus = 'active' | 'inactive' | 'archived';

export interface ExamType {
  id: string;
  organizationId: string;
  campusId: string; // 'all' or specific campus ID
  name: string; // e.g. "Mid-Term Examination", "Monthly Assessment"
  code: string; // unique per org/campus, e.g. "MIDTERM", "FINAL"
  description?: string;
  category: ExamTypeCategory;
  assessmentNature: AssessmentNature;
  defaultDuration: number; // in minutes (e.g. 90)
  defaultMaximumMarks: number; // e.g. 100
  defaultPassingMarks: number; // e.g. 40
  defaultGradingMethod: GradingMethodType;
  applicableAcademicLevels?: string[]; // Academic level IDs or codes
  applicableClasses?: string[]; // Class IDs
  status: ExamTypeStatus;
  displayOrder: number;
  isSystemDefined: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
}

// ==========================================
// GRADING SCHEMES & BANDS
// ==========================================

export type GradingMethodType =
  | 'MARKS_ONLY'
  | 'PERCENTAGE'
  | 'LETTER_GRADE'
  | 'GPA'
  | 'CGPA'
  | 'PASS_FAIL'
  | 'CUSTOM_BAND';

export type GradingMethod = GradingMethodType;

export interface GradeBand {
  id: string;
  gradeCode: string; // "A+", "A", "B+", "B", "C", "D", "F", "Pass", "Fail"
  gradeName: string; // "Outstanding", "Excellent", "Good", "Satisfactory", "Fail"
  minPercentage: number; // 0 to 100
  maxPercentage: number; // 0 to 100
  gradePoint: number; // e.g. 4.0, 3.7, 0.0
  isPassing: boolean;
  color?: string; // hex or tailwind token
  description?: string;
  displayOrder: number;
}

export interface GradingScheme {
  id: string;
  organizationId: string;
  campusId: string; // 'all' or specific campus ID
  academicYearId?: string;
  academicLevelId?: string;
  name: string; // e.g. "Cambridge Standard (A*-U)", "North American 4.0 GPA"
  code: string; // e.g. "CAMB_A_STAR", "GPA_4_0", "PERCENT_100"
  description?: string;
  method: GradingMethodType;
  maxGpa?: number; // e.g. 4.0, 5.0, 10.0
  isDefault: boolean;
  status: 'active' | 'inactive' | 'archived';
  bands: GradeBand[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
}

// ==========================================
// ASSESSMENT COMPONENTS
// ==========================================

export type AssessmentComponentType =
  | 'THEORY'
  | 'PRACTICAL'
  | 'ORAL'
  | 'PROJECT'
  | 'COURSEWORK'
  | 'WRITTEN'
  | 'MCQ'
  | 'OTHER';

export interface AssessmentComponent {
  id: string;
  assessmentId: string;
  subjectId?: string; // Optional: attached to subject, or null/undefined if global
  name: string; // e.g. "Written Paper", "Lab Practical", "Oral / Viva"
  code: string; // unique within subject/assessment, e.g. "TH", "PR"
  description?: string;
  componentType: AssessmentComponentType;
  maximumMarks: number; // > 0
  passingMarks: number; // >= 0, <= maximumMarks
  weight: number; // relative weight % or factor (e.g. 70 for 70%)
  duration: number; // minutes (>= 0)
  sequence: number;
  isRequired: boolean;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// SUBJECT PARTICIPATION & CONFIGURATION
// ==========================================

export type SubjectComponentMode = 'STANDALONE' | 'WITH_COMPONENTS';

export interface AssessmentSubjectTeacherRef {
  teacherId: string;
  teacherName: string;
  teacherCode?: string;
  sectionId?: string;
  sectionName?: string;
}

export interface AssessmentSubject {
  id: string;
  assessmentId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  departmentId?: string;
  departmentName?: string;
  maximumMarks: number; // > 0
  passingMarks: number; // >= 0, <= maximumMarks
  weight: number; // weight toward overall assessment
  gradingMethod: GradingMethodType;
  isCompulsory: boolean;
  isOptional: boolean;
  included: boolean;
  componentMode: SubjectComponentMode;
  components: AssessmentComponent[];
  teacherAssignments?: AssessmentSubjectTeacherRef[];
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type SubjectAssessmentConfig = AssessmentSubject;

// ==========================================
// ASSESSMENT / EXAM DEFINITION
// ==========================================

export type AssessmentScopeType =
  | 'ENTIRE_ACADEMIC_LEVEL'
  | 'ACADEMIC_LEVEL'
  | 'ENTIRE_CLASS'
  | 'SPECIFIC_SECTION'
  | 'SUBJECT_GROUP'
  | 'WHOLE_SCHOOL';

export type ResultCalculationMode =
  | 'WEIGHTED_COMPONENTS'
  | 'SIMPLE_SUM'
  | 'NORMALIZED_PERCENTAGE'
  | 'BEST_OF';

/**
 * Architectural Assessment Status Lifecycle:
 * Phase 11A implements DRAFT, CONFIGURING, READY, ARCHIVED, CANCELLED
 * Future phases 11B-D will activate SCHEDULED, OPEN, CLOSED, MARKS_ENTRY, UNDER_REVIEW, PUBLISHED
 */
export type AssessmentStatus =
  | 'DRAFT'
  | 'CONFIGURING'
  | 'READY'
  | 'SCHEDULED'
  | 'OPEN'
  | 'CLOSED'
  | 'MARKS_ENTRY'
  | 'UNDER_REVIEW'
  | 'PUBLISHED'
  | 'ARCHIVED'
  | 'CANCELLED';

export interface AssessmentModel {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  examTypeId: string;
  examTypeName?: string;
  examTypeCode?: string;
  name: string; // e.g. "Term 1 Mid-Term Examination — Grade 10"
  code: string; // unique per org/campus/academicYear, e.g. "AY26-T1-MID-G10"
  description?: string;
  instructions?: string;
  scopeType: AssessmentScopeType;
  academicLevelId?: string;
  academicLevelName?: string;
  classId?: string;
  className?: string;
  sectionIds?: string[];
  sectionNames?: string[];
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  gradingMethod: GradingMethodType;
  gradingSchemeId: string;
  gradingSchemeName?: string;
  resultCalculationMode: ResultCalculationMode;
  weight?: number; // Contribution to term/annual final result (e.g. 30%)
  status: AssessmentStatus;
  isLocked: boolean; // Locked when marked READY or ARCHIVED
  lockedAt?: string;
  lockedBy?: string;
  lockedByName?: string;
  unlockedAt?: string;
  unlockedBy?: string;
  unlockedByName?: string;
  unlockReason?: string;
  totalMaximumMarks: number; // Aggregate computed marks
  totalPassingMarks: number;
  subjectsCount: number;
  componentsCount: number;
  eligibleStudentsCount?: number;
  subjects: AssessmentSubject[];
  templateId?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
  updatedBy?: string;
  updatedByName?: string;
}

// ==========================================
// ASSESSMENT TEMPLATES
// ==========================================

export interface AssessmentTemplateComponentDef {
  name: string;
  code: string;
  componentType: AssessmentComponentType;
  maximumMarks: number;
  passingMarks: number;
  weight: number;
  duration: number;
  sequence: number;
  isRequired: boolean;
}

export interface AssessmentTemplate {
  id: string;
  organizationId: string;
  campusId: string; // 'all' or specific campus ID
  name: string; // e.g. "Standard Secondary Mid-Term Template"
  code: string; // e.g. "TPL_SEC_MIDTERM"
  description?: string;
  examTypeId: string;
  examTypeName?: string;
  gradingSchemeId?: string;
  gradingMethod: GradingMethodType;
  resultCalculationMode: ResultCalculationMode;
  defaultWeight?: number;
  defaultDuration: number;
  defaultMaximumMarks: number;
  defaultPassingMarks: number;
  defaultComponents: AssessmentTemplateComponentDef[];
  defaultSubjectSettings?: {
    compulsoryWeight: number;
    componentMode: SubjectComponentMode;
  };
  isSystem: boolean;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
}

// ==========================================
// READINESS ENGINE & VALIDATION
// ==========================================

export interface AssessmentReadinessItem {
  key: string;
  title: string;
  description: string;
  isComplete: boolean;
  severity: 'blocker' | 'warning';
  details?: string;
}

export interface ReadinessIssue {
  code: string;
  message: string;
  severity: 'blocker' | 'warning' | 'BLOCKER' | 'WARNING';
  category?: string;
}

export interface AssessmentReadinessReport {
  assessmentId?: string;
  isReady: boolean;
  score?: number;
  totalRequirements?: number;
  percentage?: number;
  checklist?: AssessmentReadinessItem[];
  warnings: ReadinessIssue[];
  blockers: ReadinessIssue[];
  summary?: {
    subjectsCount: number;
    componentsCount: number;
    totalMaxMarks: number;
    totalPassMarks: number;
  };
}

export type ReadinessCheckResult = AssessmentReadinessReport;

// ==========================================
// PAYLOADS FOR API & SERVICE ACTIONS
// ==========================================

export interface CreateExamTypePayload {
  campusId?: string;
  name: string;
  code: string;
  description?: string;
  category: ExamTypeCategory;
  assessmentNature: AssessmentNature;
  defaultDuration?: number;
  defaultMaximumMarks?: number;
  defaultPassingMarks?: number;
  defaultGradingMethod?: GradingMethodType;
  applicableAcademicLevels?: string[];
  applicableClasses?: string[];
  displayOrder?: number;
}

export interface UpdateExamTypePayload {
  name?: string;
  code?: string;
  description?: string;
  category?: ExamTypeCategory;
  assessmentNature?: AssessmentNature;
  defaultDuration?: number;
  defaultMaximumMarks?: number;
  defaultPassingMarks?: number;
  defaultGradingMethod?: GradingMethodType;
  applicableAcademicLevels?: string[];
  applicableClasses?: string[];
  displayOrder?: number;
  status?: ExamTypeStatus;
}

export interface CreateGradingSchemePayload {
  campusId?: string;
  academicYearId?: string;
  academicLevelId?: string;
  name: string;
  code: string;
  description?: string;
  method: GradingMethodType;
  maxGpa?: number;
  isDefault?: boolean;
  bands: Omit<GradeBand, 'id'>[];
}

export interface UpdateGradingSchemePayload {
  name?: string;
  code?: string;
  description?: string;
  method?: GradingMethodType;
  maxGpa?: number;
  isDefault?: boolean;
  status?: 'active' | 'inactive' | 'archived';
  bands?: Omit<GradeBand, 'id'>[];
}

export interface CreateAssessmentPayload {
  campusId: string;
  academicYearId: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  examTypeId: string;
  examTypeName?: string;
  name: string;
  code: string;
  description?: string;
  instructions?: string;
  scopeType: AssessmentScopeType;
  academicLevelId?: string;
  academicLevelName?: string;
  classId?: string;
  className?: string;
  sectionIds?: string[];
  sectionNames?: string[];
  startDate: string;
  endDate: string;
  gradingMethod: GradingMethodType;
  gradingSchemeId: string;
  gradingSchemeName?: string;
  resultCalculationMode?: ResultCalculationMode;
  weight?: number;
  templateId?: string;
  subjects?: Array<{
    subjectId: string;
    maximumMarks?: number;
    passingMarks?: number;
    weight?: number;
    gradingMethod?: GradingMethodType;
    isCompulsory?: boolean;
    isOptional?: boolean;
    included?: boolean;
    componentMode?: SubjectComponentMode;
    components?: Array<{
      name: string;
      code: string;
      componentType: AssessmentComponentType;
      maximumMarks: number;
      passingMarks: number;
      weight: number;
      duration: number;
      sequence: number;
      isRequired: boolean;
    }>;
  }>;
}

export interface UpdateAssessmentPayload {
  name?: string;
  code?: string;
  description?: string;
  instructions?: string;
  termId?: string;
  startDate?: string;
  endDate?: string;
  gradingMethod?: GradingMethodType;
  gradingSchemeId?: string;
  resultCalculationMode?: ResultCalculationMode;
  weight?: number;
  scopeType?: AssessmentScopeType;
  academicLevelId?: string;
  classId?: string;
  sectionIds?: string[];
  status?: AssessmentStatus;
  subjects?: Array<{
    id?: string;
    subjectId: string;
    maximumMarks: number;
    passingMarks: number;
    weight: number;
    gradingMethod: GradingMethodType;
    isCompulsory: boolean;
    isOptional: boolean;
    included: boolean;
    componentMode: SubjectComponentMode;
    components?: Array<{
      id?: string;
      name: string;
      code: string;
      componentType: AssessmentComponentType;
      maximumMarks: number;
      passingMarks: number;
      weight: number;
      duration: number;
      sequence: number;
      isRequired: boolean;
      status?: 'active' | 'inactive';
    }>;
  }>;
}

export interface DuplicateAssessmentPayload {
  sourceAssessmentId: string;
  newName: string;
  newCode: string;
  targetAcademicYearId?: string;
  targetTermId?: string;
  targetCampusId?: string;
  startDate?: string;
  endDate?: string;
}

export interface UnlockAssessmentPayload {
  assessmentId: string;
  reason: string;
}

export interface CreateAssessmentTemplatePayload {
  campusId?: string;
  name: string;
  code: string;
  description?: string;
  examTypeId: string;
  gradingSchemeId?: string;
  gradingMethod: GradingMethodType;
  resultCalculationMode?: ResultCalculationMode;
  defaultWeight?: number;
  defaultDuration?: number;
  defaultMaximumMarks?: number;
  defaultPassingMarks?: number;
  defaultComponents?: AssessmentTemplateComponentDef[];
  defaultSubjectSettings?: {
    compulsoryWeight: number;
    componentMode: SubjectComponentMode;
  };
}

export interface AssessmentFilterParams {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  termId?: string;
  examTypeId?: string;
  classId?: string;
  academicLevelId?: string;
  status?: AssessmentStatus | AssessmentStatus[];
  searchQuery?: string;
  isLocked?: boolean;
}

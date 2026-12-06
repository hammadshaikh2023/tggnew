/**
 * The Great Garden School OS - Phase 7E: Promotion, Repeat, Graduation,
 * Academic Year Closure, Academic Locking & Academic Settings Domain Models
 */

import { UserSession } from './auth';
import { EnrollmentStatus, EnrollmentType } from './enrollment';

// ==========================================
// PROMOTION RULES & POLICIES
// ==========================================

export type PromotionRuleStatus = 'draft' | 'active' | 'inactive' | 'archived';

export type PromotionRecommendationType =
  | 'promote'
  | 'repeat'
  | 'review'
  | 'graduate'
  | 'transfer'
  | 'hold';

export interface PromotionRule {
  id: string; // e.g. "prule_primary_std"
  organizationId: string;
  campusId?: string; // Optional campus override or 'all'
  name: string; // e.g. "Standard Elementary Promotion Policy"
  code: string; // e.g. "PR-ELEM-2026"
  description?: string;
  academicLevelId?: string; // e.g. "level_primary" or 'all'
  classIds?: string[]; // Specific class scope or empty for all in level
  priority: number; // 1 = highest priority
  minimumPercentage?: number; // e.g. 50
  minimumPassedSubjects?: number; // e.g. 5
  maximumFailedSubjects?: number; // e.g. 1
  minimumAttendancePercentage?: number; // e.g. 75
  manualApprovalRequired: boolean;
  automaticRecommendation: boolean;
  status: PromotionRuleStatus;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// PROMOTION CANDIDATES & DECISIONS
// ==========================================

export type PromotionCandidateReviewStatus =
  | 'pending_analysis'
  | 'awaiting_results'
  | 'awaiting_attendance'
  | 'rules_pending'
  | 'recommended'
  | 'overridden'
  | 'approved'
  | 'rejected'
  | 'executed';

export interface PromotionCandidate {
  id: string; // candidate id
  studentId: string;
  studentName: string;
  admissionNumber: string;
  studentAvatarUrl?: string;
  gender?: string;
  currentEnrollmentId: string;
  currentAcademicYearId: string;
  currentAcademicYearName: string;
  currentCampusId: string;
  currentCampusName: string;
  currentClassId: string;
  currentClassName: string;
  currentSectionId: string;
  currentSectionName: string;
  currentRollNumber: string;
  
  // Rule Evaluation Details
  appliedRuleId?: string;
  appliedRuleName?: string;
  academicEligibility: 'eligible' | 'ineligible' | 'awaiting_results_data' | 'manual_review';
  attendanceEligibility: 'eligible' | 'ineligible' | 'awaiting_attendance_data' | 'not_applicable';
  failedSubjectsCount?: number;
  overallPercentage?: number;
  attendanceRate?: number;
  disciplinaryHold?: boolean;

  // Recommendations & Actions
  systemRecommendation: PromotionRecommendationType;
  recommendationReason: string;
  finalDecision: PromotionRecommendationType;
  reviewStatus: PromotionCandidateReviewStatus;
  isOverridden: boolean;
  overrideReason?: string;
  overriddenByUserId?: string;
  overriddenByUserName?: string;
  overriddenAt?: string;

  // Target Placement Preview
  targetAcademicYearId: string;
  targetAcademicYearName: string;
  targetClassId: string;
  targetClassName: string;
  targetSectionId: string;
  targetSectionName: string;
  targetRollNumber?: string;
  rollNumberStrategy: RollNumberStrategy;
  
  // Flags & Errors
  hasCapacityError?: boolean;
  hasDuplicateError?: boolean;
  validationWarnings?: string[];
  validationErrors?: string[];
  notes?: string;
}

export type RollNumberStrategy =
  | 'keep_roll_number'
  | 'reset_roll_number'
  | 'auto_assign'
  | 'manual_assignment';

// ==========================================
// PROMOTION BATCH & HISTORY
// ==========================================

export type PromotionBatchStatus =
  | 'draft'
  | 'analyzing'
  | 'ready_for_review'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'rolled_back';

export interface PromotionBatch {
  id: string; // e.g. "pbatch_2026_g5_g6"
  organizationId: string;
  campusId: string;
  campusName: string;
  title: string;
  sourceAcademicYearId: string;
  sourceAcademicYearName: string;
  targetAcademicYearId: string;
  targetAcademicYearName: string;
  sourceClassId: string;
  sourceClassName: string;
  sourceSectionId?: string; // if single section or 'all'
  sourceSectionName?: string;
  targetClassId: string;
  targetClassName: string;
  targetSectionId?: string;
  targetSectionName?: string;
  
  totalCandidates: number;
  promotedCount: number;
  repeatCount: number;
  graduatedCount: number;
  reviewCount: number;
  overrideCount: number;
  status: PromotionBatchStatus;
  
  createdByUserId: string;
  createdByUserName: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  approvedAt?: string;
  executedByUserId?: string;
  executedByUserName?: string;
  executedAt?: string;
  createdAt: string;
  updatedAt: string;
  candidates: PromotionCandidate[];
}

export interface PromotionHistoryRecord {
  id: string; // e.g. "phist_2026_001"
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  
  batchId?: string;
  fromAcademicYearId: string;
  fromAcademicYearName: string;
  fromClassId: string;
  fromClassName: string;
  fromSectionId: string;
  fromSectionName: string;
  fromRollNumber: string;
  
  toAcademicYearId: string;
  toAcademicYearName: string;
  toClassId: string;
  toClassName: string;
  toSectionId: string;
  toSectionName: string;
  toRollNumber: string;
  
  decision: PromotionRecommendationType;
  originalRecommendation: PromotionRecommendationType;
  wasOverridden: boolean;
  overrideReason?: string;
  ruleNameApplied?: string;
  
  approvedByUserId?: string;
  approvedByUserName?: string;
  executedByUserId: string;
  executedByUserName: string;
  executedAt: string;
  sourceEnrollmentId: string;
  targetEnrollmentId: string;
  status: 'active' | 'archived';
  notes?: string;
}

// ==========================================
// STUDENT REPEAT / RETENTION
// ==========================================

export type RepeatReasonCategory =
  | 'Academic Performance'
  | 'Attendance'
  | 'School Policy'
  | 'Parent Request'
  | 'Special Circumstances'
  | 'Medical / Health'
  | 'Other'
  | 'academic_performance'
  | 'attendance'
  | 'medical_leave'
  | 'parent_request'
  | 'disciplinary'
  | 'other';

export interface RepeatStudentPayload {
  studentId: string;
  currentEnrollmentId: string;
  targetAcademicYearId: string;
  targetClassId: string;
  targetSectionId: string;
  rollNumberStrategy?: RollNumberStrategy;
  assignedRollNumber?: string;
  repeatReasonCategory: RepeatReasonCategory;
  detailedReason: string;
  parentConsentReceived: boolean;
  academicCommitteeApproved?: boolean;
  committeeApproved?: boolean;
  notes?: string;
}

// ==========================================
// GRADUATION FOUNDATION
// ==========================================

export type GraduationStatus =
  | 'eligible'
  | 'under_review'
  | 'approved'
  | 'graduated'
  | 'deferred'
  | 'cancelled';

export interface GraduationRecord {
  id: string; // "grad_2026_001"
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string;
  studentName: string;
  studentAvatarUrl?: string;
  admissionNumber: string;
  gender?: string;
  academicYearId: string;
  academicYearName: string;
  finalClassId: string;
  finalClassName: string;
  finalSectionId: string;
  finalSectionName: string;
  graduationDate: string; // YYYY-MM-DD
  status: GraduationStatus;
  certificateNumber?: string;
  certificateIssued: boolean;
  certificateEligibility: 'eligible' | 'pending_verification' | 'withheld';
  honorsAndAwards?: string[];
  finalGPA?: string;
  academicClearance: 'cleared' | 'pending_verification';
  attendanceClearance: 'cleared' | 'pending_verification';
  financeClearance: 'cleared' | 'pending_verification';
  disciplinaryClearance: 'cleared' | 'pending_verification';
  approvedByUserId?: string;
  approvedByUserName?: string;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// ACADEMIC YEAR CLOSURE & LOCKING
// ==========================================

export type AcademicYearClosureStatus =
  | 'active'
  | 'open'
  | 'closing_review'
  | 'ready_to_close'
  | 'closed'
  | 'archived';

export interface ClosureChecklistItem {
  id: string;
  category: 'students' | 'academic' | 'calendar' | 'system' | 'exams_results' | 'financial' | string;
  title: string;
  description: string;
  status: 'passed' | 'warning' | 'blocked' | 'pending_future_module' | 'future_phase' | 'failed';
  details?: string;
  warningMessage?: string;
  isBlocker?: boolean;
  moduleName?: string;
}

export interface AcademicYearClosureSummary {
  academicYearId: string;
  academicYearName: string;
  status: AcademicYearClosureStatus | string;
  isLocked?: boolean;
  checklist: ClosureChecklistItem[];
  canClose?: boolean;
  canBeClosed?: boolean;
  blockers?: string[];
  blockersCount?: number;
  warningsCount?: number;
  pendingFutureCount?: number;
  totalActiveStudents?: number;
  promotedStudentsCount?: number;
  unassignedNextYearCount?: number;
  graduatedCount?: number;
  pendingTransfersCount?: number;
  closedAt?: string;
  closedByUserName?: string;
}

export interface LockOverrideAuditRecord {
  id: string;
  academicYearId: string;
  academicYearName: string;
  organizationId: string;
  campusId?: string;
  authorizedByUserId: string;
  authorizedByUserName: string;
  authorizedByUserRole: string;
  reason: string;
  targetEntity: string; // e.g. 'enrollment', 'curriculum', 'grade_structure'
  targetEntityId?: string;
  actionsPerformed: string;
  timestamp: string;
}

// ==========================================
// ACADEMIC SETTINGS
// ==========================================

export interface InstitutionalAcademicSettings {
  organizationId: string;
  campusId?: string; // 'all' or campusId
  
  // General
  academicYearNamingFormat: 'YYYY_YYYY' | 'YYYY_YY' | 'CUSTOM';
  defaultAcademicYearId: string;
  defaultTermStructure: '2_terms' | '3_terms' | '4_quarters' | 'custom';
  
  // Enrollment Policies
  allowDuplicateEnrollments: boolean;
  enforceSectionCapacity: boolean;
  allowCapacityOverrideWithPermission: boolean;
  defaultRollNumberStrategy: RollNumberStrategy;
  rollNumberPrefixFormat: 'SECTION_CODE' | 'CLASS_SECTION' | 'NONE';

  // Promotion Engine Policies
  enablePromotionEngine: boolean;
  defaultPromotionRuleId: string;
  requireManualPromotionApproval: boolean;
  enableAutomaticRuleRecommendation: boolean;
  allowPrincipalOverride: boolean;
  preserveHistoricalEnrollments: boolean; // Always true

  // Repeat Policies
  allowStudentRepeat: boolean;
  requireParentRepeatConsent: boolean;
  defaultRepeatSectionPolicy: 'same_section' | 'new_section';

  // Graduation Policies
  graduationModuleEnabled: boolean;
  requireFullGraduationClearance: boolean;
  autoIssueGraduationCertificate: boolean;

  // Locking & Closure Policies
  autoLockOnClosure: boolean;
  requireReasonForLockOverride: boolean;
  allowTeacherEditsInClosedYear: boolean; // Always false
  
  updatedAt: string;
  updatedByUserName?: string;
}

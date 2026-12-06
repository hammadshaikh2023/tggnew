/**
 * The Great Garden School OS - Phase 15D Human Resources Intelligence Types
 * Encompasses Employee Documents, Verification, Expiry Engine, Qualifications,
 * Professional Certifications, Licenses, Compliance Checklist, Performance Cycles,
 * Goals, Competencies, Reviews, Development Plans, Training Records Foundation,
 * HR Analytics, Alerts, Reports, and Data Quality Engine.
 */

import { StaffCategory } from './employee';
import { RoleType } from './auth';

// ============================================================================
// 1. DOCUMENTS & VERIFICATION
// ============================================================================

export type DocumentCategory =
  | 'CONTRACT'
  | 'IDENTITY'
  | 'QUALIFICATION'
  | 'CERTIFICATION'
  | 'LICENSE'
  | 'TRAINING'
  | 'BACKGROUND_CHECK'
  | 'POLICY_ACKNOWLEDGEMENT'
  | 'RESIGNATION'
  | 'TERMINATION'
  | 'DISCIPLINARY'
  | 'OTHER';

export type DocumentVerificationStatus =
  | 'UPLOADED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'RESUBMISSION_REQUIRED';

export type DocumentVisibilityScope =
  | 'EMPLOYEE'
  | 'MANAGER'
  | 'HR_ONLY'
  | 'FINANCE';

export type DocumentRetentionCategory =
  | 'LEGAL_7_YEARS'
  | 'PERMANENT'
  | 'EMPLOYMENT_PLUS_5'
  | 'FINANCIAL_TAX'
  | 'STATUTORY';

export interface DocumentTypeConfig {
  id: string;
  code: string;
  name: string;
  category: DocumentCategory;
  description: string;
  isRequired: boolean;
  expirySupported: boolean;
  verificationRequired: boolean;
  defaultValidityMonths?: number;
  visibilityScope: DocumentVisibilityScope;
  allowedMimeTypes: string[];
  maxSizeBytes: number;
  retentionCategory: DocumentRetentionCategory;
  applicableStaffCategories?: StaffCategory[];
  applicableDepartmentIds?: string[];
}

export interface DocumentVersionRecord {
  version: number;
  fileReference: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
  verificationStatus: DocumentVerificationStatus;
  verifiedBy?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  verificationNote?: string;
  notes?: string;
  effectiveDate?: string;
  expiryDate?: string;
}

export interface HRDocument {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  documentTypeId: string;
  documentTypeCode: string;
  title: string;
  description?: string;
  fileReference: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  currentVersion: number;
  versions: DocumentVersionRecord[];
  issuedDate?: string;
  expiryDate?: string;
  verificationStatus: DocumentVerificationStatus;
  verifiedBy?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  verificationNote?: string;
  visibilityScope: DocumentVisibilityScope;
  uploadedBy: string;
  uploadedByName: string;
  createdAt: string;
  updatedAt: string;
  retentionCategory: DocumentRetentionCategory;
  retentionReviewDate?: string;
  archiveStatus: 'ACTIVE' | 'ARCHIVED';
}

export type ExpiryAlertLevel = 'INFO' | 'WARNING' | 'URGENT' | 'CRITICAL' | 'EXPIRED';

export interface DocumentExpiryItem {
  documentId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  staffCategory: StaffCategory;
  title: string;
  documentType: string;
  expiryDate: string;
  daysRemaining: number;
  alertLevel: ExpiryAlertLevel;
  responsibleHrUser?: string;
  employeeVisible: boolean;
}

// ============================================================================
// 2. QUALIFICATIONS, CERTIFICATIONS & LICENSES
// ============================================================================

export type QualificationLevel =
  | 'DOCTORATE'
  | 'POSTGRADUATE'
  | 'BACHELORS'
  | 'DIPLOMA'
  | 'ASSOCIATE'
  | 'VOCATIONAL'
  | 'SECONDARY'
  | 'OTHER';

export interface DetailedQualification {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  qualificationLevel: QualificationLevel;
  degreeTitle: string;
  fieldOfStudy: string;
  institution: string;
  issuingCountry: string;
  graduationYear: number;
  gradeOrGpa?: string;
  credentialNumber?: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  verifiedAt?: string;
  verifiedByName?: string;
  documentReferenceId?: string;
  createdAt: string;
}

export interface DetailedCertification {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  certificationName: string;
  issuingBody: string;
  credentialId?: string;
  issueDate: string;
  expiryDate?: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  renewalStatus: 'ACTIVE' | 'RENEWAL_DUE' | 'EXPIRED' | 'NOT_APPLICABLE';
  documentReferenceId?: string;
  createdAt: string;
}

export type LicenseCategory =
  | 'TEACHING_LICENSE'
  | 'DRIVER_COMMERCIAL'
  | 'DRIVER_REGULAR'
  | 'SAFETY_OFFICER'
  | 'NURSE_PRACTITIONER'
  | 'FOOD_HANDLING'
  | 'SECURITY_CLEARANCE'
  | 'OTHER';

export interface DetailedLicense {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  licenseCategory: LicenseCategory;
  licenseTitle: string;
  issuingAuthority: string;
  licenseNumber: string;
  issueDate: string;
  expiryDate: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED';
  documentReferenceId?: string;
  createdAt: string;
}

// ============================================================================
// 3. COMPLIANCE ENGINE & CHECKLIST
// ============================================================================

export type ComplianceItemCategory =
  | 'DOCUMENT'
  | 'QUALIFICATION'
  | 'CERTIFICATION'
  | 'LICENSE'
  | 'TRAINING'
  | 'POLICY';

export interface ComplianceRequirement {
  id: string;
  organizationId: string;
  campusId: string;
  code: string;
  title: string;
  category: ComplianceItemCategory;
  description: string;
  applicableStaffCategories: StaffCategory[];
  applicableDepartmentIds?: string[];
  isMandatory: boolean;
  validityMonths?: number;
  documentTypeId?: string;
  requiredTrainingCode?: string;
  createdAt: string;
}

export type ComplianceItemStatus =
  | 'COMPLETE'
  | 'INCOMPLETE'
  | 'EXPIRING'
  | 'EXPIRED'
  | 'REJECTED'
  | 'OVERRIDDEN'
  | 'NOT_APPLICABLE';

export interface ComplianceOverrideInfo {
  overriddenBy: string;
  overriddenByName: string;
  reason: string;
  evidenceRef?: string;
  overrideDate: string;
  validUntil: string;
}

export interface EmployeeComplianceItem {
  requirementId: string;
  requirementTitle: string;
  category: ComplianceItemCategory;
  isMandatory: boolean;
  status: ComplianceItemStatus;
  satisfiedByReferenceId?: string;
  satisfiedByTitle?: string;
  issueDate?: string;
  expiryDate?: string;
  daysRemaining?: number;
  verificationStatus?: string;
  overrideInfo?: ComplianceOverrideInfo;
}

export interface EmployeeComplianceProfile {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  staffCategory: StaffCategory;
  overallStatus: 'COMPLIANT' | 'NON_COMPLIANT' | 'ACTION_REQUIRED';
  items: EmployeeComplianceItem[];
  compliantCount: number;
  totalMandatory: number;
  expiringCount: number;
  expiredCount: number;
}

// ============================================================================
// 4. PERFORMANCE MANAGEMENT
// ============================================================================

export type PerformanceCycleStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'SELF_ASSESSMENT'
  | 'MANAGER_REVIEW'
  | 'CALIBRATION'
  | 'FINAL_REVIEW'
  | 'COMPLETED'
  | 'LOCKED';

export interface PerformanceCycle {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  reviewDeadline: string;
  status: PerformanceCycleStatus;
  eligibilityCriteria: {
    staffCategories?: StaffCategory[];
    departmentIds?: string[];
    minServiceDays?: number;
  };
  goalWeightagePercent: number; // e.g. 50
  competencyWeightagePercent: number; // e.g. 50
  weightGoalPercent?: number;
  weightCompetencyPercent?: number;
  academicYear?: string;
  isLocked: boolean;
  createdAt: string;
  createdBy: string;
}

export type GoalCategory =
  | 'ACADEMIC_EXCELLENCE'
  | 'INSTITUTIONAL_CONTRIBUTION'
  | 'PROFESSIONAL_DEVELOPMENT'
  | 'OPERATIONAL_EFFICIENCY'
  | 'STUDENT_WELLBEING'
  | 'LEADERSHIP';

export type GoalMeasurementType =
  | 'NUMERIC'
  | 'PERCENTAGE'
  | 'COMPLETION'
  | 'MILESTONE'
  | 'YES_NO'
  | 'QUALITATIVE';

export type GoalMetricType = GoalMeasurementType;

export type GoalStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'AT_RISK'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'CLOSED';

export interface EmployeeGoal {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  cycleId: string;
  title: string;
  description: string;
  category: GoalCategory;
  measurementType: GoalMeasurementType;
  metricType?: GoalMeasurementType;
  targetValue: string;
  currentValue: string;
  weight: number; // Percentage 0-100
  startDate: string;
  dueDate: string;
  status: GoalStatus;
  progressPercent: number; // 0 - 100
  evidenceReference?: string;
  employeeComments?: string;
  managerComments?: string;
  parentGoalId?: string; // Optional cascading parent
  selfRatingScore?: number; // 1 - 5
  managerRatingScore?: number; // 1 - 5
  createdAt: string;
  updatedAt: string;
}

export type CompetencyCategory =
  | 'TEACHING_PEDAGOGY'
  | 'LEADERSHIP'
  | 'COLLABORATION'
  | 'COMMUNICATION'
  | 'OPERATIONAL_RIGOR'
  | 'STUDENT_SAFEGUARDING'
  | 'TECHNICAL_EXPERTISE';

export interface ProficiencyLevel {
  level: number; // 1 to 5
  label: string; // e.g. Developing, Basic, Proficient, Advanced, Expert
  description: string;
}

export interface CompetencyDefinition {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  category: CompetencyCategory;
  description: string;
  applicableStaffCategories: StaffCategory[];
  proficiencyLevels: ProficiencyLevel[];
}

export type PerformanceCompetency = CompetencyDefinition;

export interface CompetencyAssessmentItem {
  competencyId: string;
  competencyName: string;
  category: CompetencyCategory;
  selfRating?: number; // 1 to 5
  selfComments?: string;
  managerRating?: number; // 1 to 5
  managerComments?: string;
  agreedRating?: number;
}

export type PerformanceReviewStatus =
  | 'PENDING_SELF_ASSESSMENT'
  | 'SELF_ASSESSMENT_SUBMITTED'
  | 'UNDER_MANAGER_REVIEW'
  | 'CALIBRATION'
  | 'FINAL_REVIEW'
  | 'PENDING_ACKNOWLEDGEMENT'
  | 'COMPLETED'
  | 'LOCKED';

export interface EmployeeAcknowledgement {
  acknowledgedAt: string;
  employeeComments?: string;
  confirmedReceipt: boolean;
}

export interface PerformanceReview {
  id: string;
  organizationId: string;
  campusId: string;
  cycleId: string;
  cycleName: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  staffCategory: StaffCategory;
  managerId: string;
  managerName: string;
  status: PerformanceReviewStatus;
  goals: EmployeeGoal[];
  competencies: CompetencyAssessmentItem[];
  goalScoreWeighted?: number; // Calculated deterministic score
  competencyScoreWeighted?: number; // Calculated deterministic score
  overallCalculatedScore?: number; // Deterministic combined score (out of 5.0)
  finalCalibratedScore?: number; // Explicit authorized calibration
  calibrationNotes?: string;
  managerStrengths?: string;
  managerDevelopmentNeeds?: string;
  managerOverallNotes?: string;
  employeeSelfNotes?: string;
  employeeAchievements?: string;
  employeeChallenges?: string;
  employeeDevelopmentGoals?: string;
  employeeAcknowledgement?: EmployeeAcknowledgement;
  submittedAt?: string;
  reviewedAt?: string;
  completedAt?: string;
  lockedAt?: string;
  isLocked: boolean;
}

// ============================================================================
// 5. DEVELOPMENT PLANS & TRAINING FOUNDATION
// ============================================================================

export type DevelopmentPlanStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'POSTPONED';

export interface EmployeeDevelopmentPlan {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  cycleId?: string;
  objective: string;
  competencyOrSkill: string;
  actionItem: string;
  trainingRecommendation?: string;
  targetCompletionDate: string;
  ownerId: string;
  ownerName: string;
  status: DevelopmentPlanStatus;
  notes?: string;
  createdAt: string;
  completedAt?: string;
}

export type DevelopmentPlan = EmployeeDevelopmentPlan;

export type TrainingRecordStatus =
  | 'PLANNED'
  | 'ENROLLED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export type TrainingCategory =
  | 'SAFEGUARDING'
  | 'PEDAGOGY'
  | 'HEALTH_SAFETY'
  | 'LEADERSHIP'
  | 'IT_SYSTEMS'
  | 'COMPLIANCE'
  | 'FIRST_AID'
  | 'OTHER';

export interface EmployeeTrainingRecord {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  trainingTitle: string;
  provider: string;
  category: TrainingCategory;
  courseCode?: string;
  startDate: string;
  completionDate?: string;
  durationHours: number;
  status: TrainingRecordStatus;
  certificateReference?: string;
  expiryDate?: string;
  relatedCompetencyId?: string;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedByName?: string;
  verifiedAt?: string;
}

// ============================================================================
// 6. HR ALERT CENTER
// ============================================================================

export type HRAlertCategory =
  | 'DOCUMENT'
  | 'COMPLIANCE'
  | 'PERFORMANCE'
  | 'TRAINING'
  | 'WORKFORCE'
  | 'PAYROLL';

export interface HRAlertItem {
  id: string;
  organizationId: string;
  campusId: string;
  category: HRAlertCategory;
  severity: ExpiryAlertLevel;
  title: string;
  description: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
  employeeId?: string;
  employeeCode?: string;
  employeeName?: string;
  departmentName?: string;
  actionRequired: string;
  dueDate?: string;
  isDismissed: boolean;
  createdAt: string;
}

// ============================================================================
// 7. HR ANALYTICS & WORKFORCE INTELLIGENCE
// ============================================================================

export interface HeadcountBreakdown {
  total: number;
  active: number;
  probation: number;
  onboarding: number;
  onLeave: number;
  noticePeriod: number;
  offboarding: number;
  byCampus: Record<string, number>;
  byDepartment: Record<string, number>;
  byStaffCategory: Record<string, number>;
  byEmploymentType: Record<string, number>;
}

export interface WorkforceMovementMetrics {
  newHiresCount: number;
  promotionsCount: number;
  transfersCount: number;
  resignationsCount: number;
  retirementsCount: number;
  contractExpirationsCount: number;
}

export interface TenureDistribution {
  lessThanOneYear: number;
  oneToThreeYears: number;
  threeToFiveYears: number;
  fiveToTenYears: number;
  tenYearsPlus: number;
}

export interface ComplianceMetrics {
  fullyCompliantCount: number;
  actionRequiredCount: number;
  nonCompliantCount: number;
  complianceRatePercent: number;
  expiringDocumentsCount: number;
  expiredDocumentsCount: number;
  unverifiedDocumentsCount: number;
  missingMandatoryItemsCount: number;
}

export interface PerformanceCycleMetrics {
  totalEligible: number;
  selfAssessmentComplete: number;
  managerReviewComplete: number;
  finalizedCount: number;
  acknowledgedCount: number;
  averageGoalScore: number;
  averageCompetencyScore: number;
  averageOverallScore: number;
  ratingDistribution: {
    level5: number;
    level4: number;
    level3: number;
    level2: number;
    level1: number;
  };
}

export interface HRManagementDashboardData {
  headcount: HeadcountBreakdown;
  movements: WorkforceMovementMetrics;
  tenure: TenureDistribution;
  compliance: ComplianceMetrics;
  performance: PerformanceCycleMetrics;
  recentAlerts: HRAlertItem[];
}

// ============================================================================
// 8. DATA QUALITY ISSUES
// ============================================================================

export interface HRDataQualityItem {
  id: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  category: 'DOCUMENT' | 'COMPLIANCE' | 'PERFORMANCE' | 'TRAINING' | 'EMPLOYEE';
  description: string;
  affectedEmployeeId?: string;
  affectedEmployeeName?: string;
  affectedEntityId?: string;
  suggestedRemediation: string;
  isResolved: boolean;
}

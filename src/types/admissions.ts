/**
 * The Great Garden School OS - Phase 16A Admissions Domain Types
 * Multi-tenant, campus-isolated, relational models for Admissions Foundation,
 * Applicant CRM, Application Lifecycle, and Upstream Intake Architecture.
 */

import { Gender, GuardianRelationship } from './student';
export type { Gender, GuardianRelationship };

export type AdmissionCycleStatus =
  | 'DRAFT'
  | 'CONFIGURED'
  | 'OPEN'
  | 'CLOSED'
  | 'ARCHIVED';

export type AdmissionOfferingStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'NEAR_CAPACITY'
  | 'FULL'
  | 'CLOSED'
  | 'ARCHIVED';

export type ProspectStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'INTERESTED'
  | 'APPLICATION_STARTED'
  | 'CONVERTED'
  | 'LOST'
  | 'CLOSED';

export type ApplicantLifecycleStatus =
  | 'DRAFT'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'INCOMPLETE'
  | 'WITHDRAWN'
  | 'ARCHIVED';

export type AdmissionApplicationStatus =
  | 'DRAFT'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_ADMIN_REVIEW'
  | 'EVALUATION_IN_PROGRESS'
  | 'READY_FOR_DECISION'
  | 'DECISION_PENDING'
  | 'OFFERED'
  | 'OFFER_ACCEPTED'
  | 'OFFER_DECLINED'
  | 'WAITLISTED'
  | 'REJECTED'
  | 'INCOMPLETE'
  | 'WITHDRAWN'
  | 'CANCELLED'
  | 'ENROLLED'
  | 'CLOSED';

export type ApplicationCompletenessStatus =
  | 'COMPLETE'
  | 'INCOMPLETE'
  | 'REVIEW_REQUIRED';

export type AdmissionSource =
  | 'WEBSITE'
  | 'WALK_IN'
  | 'PHONE'
  | 'EMAIL'
  | 'REFERRAL'
  | 'SOCIAL_MEDIA'
  | 'SCHOOL_EVENT'
  | 'EXISTING_FAMILY'
  | 'ADVERTISEMENT'
  | 'OTHER';

export type AdmissionPriorityCategory =
  | 'NORMAL'
  | 'SIBLING'
  | 'STAFF_CHILD'
  | 'TRANSFER'
  | 'SCHOLARSHIP'
  | 'LEGACY'
  | 'GENERAL'
  | 'ALUMNI_CHILD'
  | 'MERIT_SCHOLARSHIP';

export type AdmissionPriorityLevel = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type DuplicateMatchConfidence =
  | 'EXACT_MATCH'
  | 'LIKELY_MATCH'
  | 'POSSIBLE_MATCH'
  | 'NO_MATCH';

export type FormFieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'NUMBER'
  | 'DATE'
  | 'EMAIL'
  | 'PHONE'
  | 'SELECT'
  | 'MULTI_SELECT'
  | 'CHECKBOX'
  | 'RADIO'
  | 'ADDRESS'
  | 'FILE_REFERENCE';

export type AdmissionTaskStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type CommunicationChannel =
  | 'PHONE'
  | 'EMAIL'
  | 'SMS'
  | 'WHATSAPP_REFERENCE'
  | 'IN_PERSON'
  | 'PORTAL'
  | 'OTHER';

export type CommunicationDirection = 'INBOUND' | 'OUTBOUND';

export type NoteVisibilityScope =
  | 'STAFF_ONLY'
  | 'ADMISSION_COMMITTEE'
  | 'CONFIDENTIAL_ADMIN';

export type AdmissionDocumentType =
  | 'BIRTH_CERTIFICATE'
  | 'PREVIOUS_SCHOOL_RECORD'
  | 'IDENTITY_DOCUMENT'
  | 'IMMUNIZATION_RECORD'
  | 'PHOTOGRAPH'
  | 'RECOMMENDATION_LETTER'
  | 'TRANSFER_CERTIFICATE'
  | 'ADDRESS_PROOF'
  | 'OTHER';

export type DocumentVerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'EXEMPTED';

// ============================================================================
// ADMISSION CYCLE
// ============================================================================

export interface AdmissionCycle {
  id: string;
  organizationId: string;
  code: string; // e.g. "ADM-2027-28"
  name: string; // e.g. "Academic Year 2027-2028 Admissions"
  academicYearId: string;
  academicYearName: string;
  applicationOpenDate: string; // YYYY-MM-DD
  applicationCloseDate: string; // YYYY-MM-DD
  expectedDecisionDate?: string;
  enrollmentDeadline?: string;
  status: AdmissionCycleStatus;
  description?: string;
  campusScope: 'all' | 'specific';
  campusIds?: string[];
  campusNames?: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// ADMISSION OFFERING (Program / Grade Level intake per campus)
// ============================================================================

export interface AdmissionOffering {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  admissionCycleId: string;
  academicYearId: string;
  gradeLevelId: string; // Canonical GradeLevel reference
  gradeName: string;
  code: string; // e.g. "MAIN-ADM-G1-2027"
  displayName: string; // e.g. "Grade 1 - Main Campus (2027-28)"
  applicationCapacity: number; // e.g. 120
  applicationCount: number; // Count of submitted/active applications
  applicationStatus: AdmissionOfferingStatus;
  active: boolean;
  ageRequirementMinMonths?: number;
  ageRequirementMaxMonths?: number;
  applicationFeeAmount?: number;
  currency?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// PROSPECT (Early Lead / Inquiry)
// ============================================================================

export interface Prospect {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  admissionCycleId: string;
  childFirstName: string;
  childLastName: string;
  childDateOfBirth?: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  source: AdmissionSource;
  sourceDetails?: string;
  campusInterestId: string;
  gradeInterestId?: string;
  gradeInterestName?: string;
  inquiryDate: string; // YYYY-MM-DD
  notes?: string;
  status: ProspectStatus;
  assignedUserId?: string;
  assignedUserName?: string;
  convertedApplicantId?: string;
  convertedApplicationId?: string;
  convertedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// APPLICANT & GUARDIAN / HOUSEHOLD
// ============================================================================

export interface ApplicantGuardian {
  id: string;
  applicantId: string;
  householdId?: string;
  existingParentId?: string; // Reference to canonical ParentProfile if existing family
  fullName: string;
  relationship: GuardianRelationship;
  email: string;
  phone: string;
  alternatePhone?: string;
  occupation?: string;
  employer?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  isPrimary: boolean;
  isEmergencyContact: boolean;
  canAuthorizeAdmissions: boolean;
  authorizedForCommunication: boolean;
  portalAccessEmail?: string;
}

export interface Applicant {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  admissionCycleId: string;
  applicantNumber: string; // e.g. "TGG-ADM-2027-000001"
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  fullName: string;
  dateOfBirth: string; // YYYY-MM-DD
  gender: Gender;
  nationality?: string;
  previousSchool?: string;
  previousGrade?: string;
  academicHistorySummary?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  primaryGuardianId?: string;
  householdId?: string;
  profileImageReference?: string;
  status: ApplicantLifecycleStatus;
  priorityCategory: AdmissionPriorityCategory;
  guardians: ApplicantGuardian[];
  activeApplicationCount?: number;
  primaryGuardianName?: string;
  primaryGuardianPhone?: string;
  primaryGuardianEmail?: string;
  primaryGuardianRelationship?: string;
  religion?: string;
  photoUrl?: string;
  email?: string;
  previousAcademicPercentage?: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// ADMISSION APPLICATION
// ============================================================================

export interface DeadlineOverride {
  requestedBy: string;
  approvedBy: string;
  originalDeadline: string;
  newDeadline: string;
  reason: string;
  approvedAt: string;
}

export interface AdmissionApplication {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  admissionCycleId: string;
  admissionCycleName: string;
  admissionOfferingId: string;
  offeringDisplayName: string;
  gradeLevelId: string;
  gradeLevelName: string;
  applicantId: string;
  applicantNumber: string;
  applicantName: string;
  applicationNumber: string; // e.g. "TGG-APP-2027-000321"
  applicationDate: string; // YYYY-MM-DD
  submissionDate?: string; // ISO string when submitted
  status: AdmissionApplicationStatus;
  completenessStatus: ApplicationCompletenessStatus;
  completenessScore: number; // 0 - 100%
  source: AdmissionSource;
  campaignSource?: string;
  assignedAdmissionsOfficerId?: string;
  assignedAdmissionsOfficerName?: string;
  assignedAt?: string;
  priority: AdmissionPriorityLevel;
  priorityCategory: AdmissionPriorityCategory;
  formVersionId: string;
  answers: Record<string, any>;
  deadlineOverride?: DeadlineOverride;
  withdrawnReason?: string;
  withdrawnAt?: string;
  cancellationReason?: string;
  cancelledAt?: string;
  internalNotesCount?: number;
  tasksCount?: number;
  documentsCount?: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// APPLICATION FORMS & VERSIONING
// ============================================================================

export interface FormFieldValidation {
  min?: number;
  max?: number;
  pattern?: string;
  fileExtensions?: string[];
  maxFileSizeMb?: number;
}

export interface ApplicationFormField {
  id: string;
  sectionId: string;
  fieldCode: string;
  label: string;
  adminLabel?: string;
  type: FormFieldType;
  required: boolean;
  helpText?: string;
  placeholder?: string;
  options?: { label: string; value: string }[];
  validation?: FormFieldValidation;
  order: number;
  isVisible: boolean;
}

export interface ApplicationFormSection {
  id: string;
  title: string;
  description?: string;
  order: number;
  fields: ApplicationFormField[];
}

export interface ApplicationFormTemplate {
  id: string;
  organizationId: string;
  name: string;
  code: string; // e.g. "STD_FORM_PRIMARY"
  gradeLevelIds: string[]; // Can apply to multiple grades
  version: number; // 1, 2, 3...
  isActive: boolean;
  sections: ApplicationFormSection[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// COMPLETENESS CHECK RESULT
// ============================================================================

export interface CompletenessItemCheck {
  id: string;
  category: 'IDENTITY' | 'GUARDIAN' | 'ACADEMIC' | 'FORM_FIELDS' | 'DOCUMENTS' | 'DECLARATION';
  title: string;
  isSatisfied: boolean;
  isRequired: boolean;
  details?: string;
}

export interface CompletenessEvaluation {
  applicationId: string;
  status: ApplicationCompletenessStatus;
  score: number; // 0 - 100
  totalRequired: number;
  satisfiedRequired: number;
  items: CompletenessItemCheck[];
  evaluatedAt: string;
}

// ============================================================================
// DUPLICATE DETECTION
// ============================================================================

export interface DuplicateMatchDetail {
  matchedApplicantId: string;
  matchedApplicantNumber: string;
  matchedApplicantName: string;
  matchedDateOfBirth: string;
  matchedCampusName: string;
  matchedCycleName: string;
  guardianPhoneMatch?: string;
  guardianEmailMatch?: string;
  nameScore: number; // 0-100
  dobMatched: boolean;
  phoneMatched: boolean;
  emailMatched: boolean;
  confidence: DuplicateMatchConfidence;
  matchReasons: string[];
}

export interface DuplicateCheckResult {
  candidateApplicantId?: string;
  candidateName: string;
  confidence: DuplicateMatchConfidence;
  matches: DuplicateMatchDetail[];
  evaluatedAt: string;
}

export interface DuplicateResolution {
  id: string;
  organizationId: string;
  applicantId: string;
  action: 'CONFIRMED_SEPARATE_PERSON' | 'LINKED_EXISTING_APPLICANT' | 'CANCELLED';
  targetExistingApplicantId?: string;
  resolutionNotes: string;
  resolvedByUserId: string;
  resolvedByUserName: string;
  resolvedAt: string;
}

// ============================================================================
// ADMISSIONS TASKS
// ============================================================================

export interface AdmissionsTask {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  applicationId?: string;
  applicationNumber?: string;
  applicantId?: string;
  applicantName?: string;
  title: string;
  description?: string;
  dueDate: string; // YYYY-MM-DD
  assignedUserId: string;
  assignedUserName: string;
  status: AdmissionTaskStatus;
  priority: AdmissionPriorityLevel;
  completedAt?: string;
  completedByUserId?: string;
  completedByUserName?: string;
  createdAt: string;
}

// ============================================================================
// ADMISSIONS INTERNAL NOTES (Staff-Only)
// ============================================================================

export interface AdmissionsNote {
  id: string;
  organizationId: string;
  campusId: string;
  applicationId: string;
  applicantId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  noteText: string;
  visibilityScope: NoteVisibilityScope;
  category: 'GENERAL' | 'REVIEW' | 'VERIFICATION' | 'FOLLOWUP';
  createdAt: string;
}

// ============================================================================
// ADMISSIONS COMMUNICATION LOG
// ============================================================================

export interface AdmissionsCommunication {
  id: string;
  organizationId: string;
  campusId: string;
  applicationId?: string;
  applicationNumber?: string;
  prospectId?: string;
  applicantId?: string;
  applicantName?: string;
  channel: CommunicationChannel;
  direction: CommunicationDirection;
  subject: string;
  summary: string;
  staffUserId: string;
  staffUserName: string;
  followUpDate?: string;
  reference?: string;
  timestamp: string;
}

// ============================================================================
// ADMISSIONS DOCUMENTS
// ============================================================================

export interface AdmissionsDocument {
  id: string;
  organizationId: string;
  campusId: string;
  applicationId: string;
  applicantId: string;
  documentType: AdmissionDocumentType;
  documentName: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileStorageRef: string; // Internal safe secure storage identifier
  verificationStatus: DocumentVerificationStatus;
  verifiedByUserId?: string;
  verifiedByUserName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  isConfidential: boolean;
  uploadedAt: string;
  uploadedByUserId: string;
  uploadedByUserName: string;
}

// ============================================================================
// DATA QUALITY ENGINE
// ============================================================================

export type DataQualitySeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface AdmissionsDataQualityIssue {
  id: string;
  organizationId: string;
  campusId?: string;
  campusName?: string;
  code:
    | 'DUPLICATE_APPLICANT_NUMBER'
    | 'DUPLICATE_APPLICATION_NUMBER'
    | 'APPLICANT_WITHOUT_CYCLE'
    | 'APPLICATION_WITHOUT_OFFERING'
    | 'APPLICATION_WITHOUT_APPLICANT'
    | 'CLOSED_CYCLE_ACCEPTING_APPLICATION'
    | 'INCOMPLETE_REQUIRED_FORM'
    | 'DUPLICATE_ACTIVE_APPLICATION'
    | 'MISSING_PRIMARY_GUARDIAN'
    | 'INVALID_DATE_SEQUENCE'
    | 'ORPHANED_DOCUMENT_REFERENCE'
    | 'UNASSIGNED_HIGH_PRIORITY_APP'
    | 'OVERDUE_APPLICATION_TASK'
    | 'EXPIRED_OFFER_ACTIVE'
    | 'ASSESSMENT_ATTENDANCE_MISSING';
  severity: DataQualitySeverity;
  title: string;
  description: string;
  entityType: 'APPLICANT' | 'APPLICATION' | 'CYCLE' | 'OFFERING' | 'DOCUMENT' | 'TASK' | 'OFFER' | 'ASSESSMENT';
  entityId: string;
  entityIdentifier?: string;
  suggestedAction: string;
  detectedAt: string;
  resolved: boolean;
}

// ============================================================================
// ADMISSIONS SETTINGS
// ============================================================================

export interface AdmissionsSettings {
  organizationId: string;
  applicantNumberPrefix: string; // e.g. "TGG-ADM"
  applicantNumberDigits: number; // e.g. 6 -> 000001
  applicationNumberPrefix: string; // e.g. "TGG-APP"
  applicationNumberDigits: number; // e.g. 6 -> 000001
  allowSubmissionAfterDeadlineWithOverride: boolean;
  duplicateMatchNameThreshold: number; // e.g. 80%
  requireBirthCertificate: boolean;
  requirePreviousSchoolReport: boolean;
  requireImmunizationRecord: boolean;
  defaultPriorityCategory: AdmissionPriorityCategory;
  notifyOnSubmission: boolean;
  notificationEmailSender: string;
  configuredSources: AdmissionSource[];
  updatedAt: string;
  updatedBy: string;
}

// ============================================================================
// FILTER PARAMETERS
// ============================================================================

export interface ApplicantFilterParams {
  organizationId?: string;
  campusId?: string;
  admissionCycleId?: string;
  status?: ApplicantLifecycleStatus;
  priorityCategory?: AdmissionPriorityCategory;
  searchQuery?: string;
  page?: number;
  pageSize?: number;
}

export interface ApplicationFilterParams {
  organizationId?: string;
  campusId?: string;
  admissionCycleId?: string;
  admissionOfferingId?: string;
  gradeLevelId?: string;
  status?: AdmissionApplicationStatus;
  completenessStatus?: ApplicationCompletenessStatus;
  assignedOfficerId?: string;
  source?: AdmissionSource;
  priority?: AdmissionPriorityLevel;
  dateFrom?: string;
  dateTo?: string;
  searchQuery?: string;
  page?: number;
  pageSize?: number;
}

// ============================================================================
// PHASE 16B: EVALUATION PLANS & CRITERIA
// ============================================================================

export type AdmissionEvaluationPlanStatus =
  | 'DRAFT'
  | 'CONFIGURED'
  | 'ACTIVE'
  | 'CLOSED'
  | 'ARCHIVED';

export type EvaluationCriterionCategory =
  | 'ACADEMIC_READINESS'
  | 'LANGUAGE_ABILITY'
  | 'MATHEMATICS'
  | 'COMMUNICATION'
  | 'REASONING'
  | 'CLASSROOM_READINESS'
  | 'CREATIVITY'
  | 'INTERVIEW'
  | 'PRIOR_ACADEMIC_RECORD'
  | 'PHYSICAL_READINESS'
  | 'OTHER';

export type EvaluationMethod =
  | 'WRITTEN_TEST'
  | 'ORAL_TEST'
  | 'INTERVIEW'
  | 'RUBRIC'
  | 'DOCUMENT_REVIEW'
  | 'MANUAL_ASSESSMENT'
  | 'PORTFOLIO_REVIEW'
  | 'OTHER';

export interface RubricLevel {
  level: number;
  label: string; // e.g. "Beginning", "Developing", "Proficient", "Advanced"
  points: number;
  description: string;
}

export interface EvaluationCriterion {
  id: string;
  planId: string;
  code: string; // e.g. "MATH_REAS_01"
  name: string;
  description?: string;
  category: EvaluationCriterionCategory;
  weight: number; // percentage weight, e.g. 30 (for 30%)
  maxScore: number;
  minScore: number;
  passingScore?: number;
  required: boolean;
  evaluatorType: string; // e.g. "Academic Evaluator", "Admissions Panel"
  method: EvaluationMethod;
  rubricLevels?: RubricLevel[];
  order: number;
}

export interface DecisionReadinessRequirements {
  requireAssessmentComplete: boolean;
  requireInterviewComplete: boolean;
  requireMinimumScore: boolean;
  requireEligibilityPassed: boolean;
  requireDocumentsVerified: boolean;
}

export interface AdmissionEvaluationPlan {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  admissionCycleId: string;
  admissionCycleName?: string;
  admissionOfferingId: string;
  offeringDisplayName?: string;
  gradeLevelId?: string;
  gradeName?: string;
  name: string;
  description?: string;
  version: number;
  status: AdmissionEvaluationPlanStatus;
  applicableCategories?: AdmissionPriorityCategory[];
  totalPossibleScore: number;
  passingThreshold: number; // e.g. 60 (for 60%)
  criteria: EvaluationCriterion[];
  decisionReadinessRequirements: DecisionReadinessRequirements;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

// ============================================================================
// PHASE 16B: ELIGIBILITY RULES & ENGINE
// ============================================================================

export type AdmissionEligibilityRuleType =
  | 'APPLICATION_FIELDS'
  | 'DOCUMENTS'
  | 'AGE_WINDOW'
  | 'GRADE_LEVEL'
  | 'PREVIOUS_SCHOOL'
  | 'DECLARATIONS'
  | 'DEADLINE';

export interface AdmissionEligibilityRule {
  id: string;
  organizationId: string;
  campusId: string;
  cycleId?: string;
  offeringId?: string;
  code: string;
  name: string;
  description: string;
  ruleType: AdmissionEligibilityRuleType;
  isRequired: boolean;
  minAgeMonths?: number;
  maxAgeMonths?: number;
  cutoffDate?: string; // YYYY-MM-DD
  requiredDocumentTypes?: AdmissionDocumentType[];
  active: boolean;
}

export type ApplicantEligibilityStatus =
  | 'ELIGIBLE'
  | 'INELIGIBLE'
  | 'REVIEW_REQUIRED';

export interface EligibilityRuleResult {
  ruleId: string;
  ruleName: string;
  ruleType: AdmissionEligibilityRuleType;
  passed: boolean;
  message: string;
  isRequired: boolean;
}

export interface ApplicantEligibilityCheck {
  applicationId: string;
  applicantId: string;
  status: ApplicantEligibilityStatus;
  failedRules: string[];
  ruleResults: EligibilityRuleResult[];
  evaluatedAt: string;
  evaluatedBy?: string;
}

// ============================================================================
// PHASE 16B: ENTRANCE ASSESSMENTS & SESSIONS
// ============================================================================

export type AssessmentSessionStatus =
  | 'SCHEDULED'
  | 'READY'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type AssessmentAttendanceStatus =
  | 'EXPECTED'
  | 'PRESENT'
  | 'ABSENT'
  | 'EXCUSED'
  | 'CANCELLED';

export interface AdmissionAssessmentSession {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  cycleId: string;
  cycleName?: string;
  offeringId?: string;
  offeringName?: string;
  title: string;
  scheduledDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  locationRoom: string; // e.g. "Hall A - Exam Center"
  capacity: number;
  assignedCount: number;
  invigilatorUserId?: string;
  invigilatorUserName?: string;
  status: AssessmentSessionStatus;
  notes?: string;
  createdAt: string;
}

export type AdmissionAssessmentStatus =
  | 'SCHEDULED'
  | 'READY'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'VOIDED';

export interface AdmissionAssessment {
  id: string;
  organizationId: string;
  campusId: string;
  cycleId: string;
  offeringId: string;
  applicationId: string;
  applicantId: string;
  applicantName: string;
  evaluationPlanId: string;
  assessmentSessionId?: string;
  assessmentType: string; // e.g. "Academic Written Assessment"
  title: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  locationRoom: string;
  status: AdmissionAssessmentStatus;
  attendanceStatus: AssessmentAttendanceStatus;
  invigilatorUserId?: string;
  invigilatorUserName?: string;
  instructions?: string;
  totalMaxMarks: number;
  scoredMarks?: number;
  percentageScore?: number;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// PHASE 16B: QUESTION BANK & TESTS
// ============================================================================

export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE'
  | 'SHORT_TEXT'
  | 'NUMERIC'
  | 'RUBRIC'
  | 'MANUAL_SCORE';

export type QuestionStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface AdmissionQuestion {
  id: string;
  organizationId: string;
  subjectCategory: string; // e.g. "Mathematics", "English Comprehension"
  gradeLevelId: string;
  gradeLevelName: string;
  questionText: string;
  questionType: QuestionType;
  options?: { id: string; text: string }[];
  correctAnswerKey?: string; // Strictly confidential, not exposed to applicants
  maxMarks: number;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  status: QuestionStatus;
  version: number;
  createdAt: string;
}

export interface AdmissionAssessmentResult {
  id: string;
  organizationId: string;
  campusId: string;
  assessmentId: string;
  applicationId: string;
  applicantId: string;
  criterionId: string;
  questionId?: string;
  rawScore: number;
  maxScore: number;
  normalizedScore: number; // 0 - 100%
  evaluatorUserId: string;
  evaluatorUserName: string;
  comments?: string;
  evidenceUrl?: string;
  status: 'DRAFT' | 'SUBMITTED' | 'LOCKED' | 'REVISED';
  submittedAt?: string;
  isLocked: boolean;
}

// ============================================================================
// PHASE 16B: EVALUATOR ASSIGNMENT & CONFLICTS
// ============================================================================

export type EvaluatorRoleType =
  | 'EVALUATOR'
  | 'INTERVIEWER'
  | 'REVIEWER'
  | 'INVIGILATOR'
  | 'MODERATOR';

export interface EvaluatorConflictDeclaration {
  hasConflict: boolean;
  notes?: string;
  declaredAt: string;
}

export interface AdmissionEvaluatorAssignment {
  id: string;
  organizationId: string;
  campusId: string;
  applicationId: string;
  applicantName: string;
  evaluationPlanId: string;
  evaluatorUserId: string;
  evaluatorUserName: string;
  evaluatorEmail: string;
  role: EvaluatorRoleType;
  assignedAt: string;
  assignedBy: string;
  status: 'PENDING' | 'ACCEPTED' | 'RECUSED' | 'COMPLETED';
  conflictDeclaration?: EvaluatorConflictDeclaration;
  completedAt?: string;
}

// ============================================================================
// PHASE 16B: INTERVIEWS & PANELS
// ============================================================================

export type InterviewType = 'STUDENT' | 'PARENT' | 'JOINT_FAMILY';

export type InterviewStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'CANCELLED'
  | 'RESCHEDULED';

export type InterviewOutcome =
  | 'COMPLETED'
  | 'RESCHEDULE_REQUIRED'
  | 'NO_SHOW'
  | 'FURTHER_REVIEW'
  | 'RECOMMEND'
  | 'NOT_RECOMMEND';

export interface InterviewPanelMember {
  id: string;
  userId: string;
  userName: string;
  roleInPanel: string; // e.g. "Principal", "Academic Coordinator", "Counselor"
  status: 'ASSIGNED' | 'ATTENDED' | 'RECUSED' | 'ABSENT';
  individualScore?: number;
  individualComments?: string;
}

export interface InterviewStructuredNotes {
  strengths: string;
  concerns: string;
  observations: string;
  recommendation: string;
  confidentialComments?: string;
}

export interface AdmissionInterview {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  cycleId: string;
  offeringId: string;
  applicationId: string;
  applicantId: string;
  applicantName: string;
  interviewType: InterviewType;
  scheduledDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  roomLocation: string;
  status: InterviewStatus;
  outcome?: InterviewOutcome;
  panel: InterviewPanelMember[];
  structuredNotes?: InterviewStructuredNotes;
  overallScore?: number;
  maxScore?: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// PHASE 16B: EVALUATION SUMMARY, NORMALIZATION & DECISION READINESS
// ============================================================================

export type EvaluationCompletenessStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'COMPLETE'
  | 'REVIEW_REQUIRED';

export interface CriterionScoreDetail {
  criterionId: string;
  criterionName: string;
  category: EvaluationCriterionCategory;
  weight: number;
  rawScore: number;
  maxScore: number;
  normalizedScore: number; // percentage 0-100%
  weightedScore: number;
  passed: boolean;
  required: boolean;
  method: EvaluationMethod;
}

export interface ApplicationEvaluationSummary {
  applicationId: string;
  planId: string;
  planVersion: number;
  calculatedScore: number; // weighted score 0 - 100
  totalMaxScore: number;
  passingThreshold: number;
  isPassing: boolean;
  criteriaScores: CriterionScoreDetail[];
  completeness: EvaluationCompletenessStatus;
  calculatedAt: string;
}

export interface DecisionReadinessChecklistItem {
  code: string;
  label: string;
  satisfied: boolean;
  details?: string;
  isRequired: boolean;
}

export interface DecisionReadiness {
  applicationId: string;
  isReady: boolean;
  status: 'READY_FOR_DECISION' | 'NOT_READY';
  checklist: DecisionReadinessChecklistItem[];
  evaluatedAt: string;
}

// ============================================================================
// PHASE 16B: MODERATION & SCORE CORRECTION
// ============================================================================

export interface AdmissionEvaluationCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  applicationId: string;
  evaluationResultId: string;
  requestedByUserId: string;
  requestedByUserName: string;
  reason: string;
  originalScore: number;
  proposedScore: number;
  status: 'REQUESTED' | 'REVIEW' | 'APPROVED' | 'REJECTED';
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  reviewNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

// ============================================================================
// PHASE 16B: ADMISSION DECISIONS (Human-Authorized)
// ============================================================================

export type AdmissionDecisionType =
  | 'OFFER'
  | 'WAITLIST'
  | 'REJECT'
  | 'WITHDRAWN';

export interface AdmissionDecisionRecord {
  id: string;
  organizationId: string;
  campusId: string;
  cycleId: string;
  offeringId: string;
  applicationId: string;
  applicantId: string;
  applicantName: string;
  decision: AdmissionDecisionType;
  decisionDate: string;
  decisionMakerUserId: string;
  decisionMakerUserName: string;
  decisionMakerRole: string;
  reasonCategory: string;
  reasonDetails: string;
  evaluationScoreSnapshot: number;
  evaluationPlanVersion: number;
  hasManualOverride: boolean;
  overrideReason?: string;
  approvedAt: string;
  isLocked: boolean;
  createdAt: string;
}

// ============================================================================
// PHASE 16B: WAITLIST MANAGEMENT
// ============================================================================

export type WaitlistStatus =
  | 'ACTIVE'
  | 'ON_HOLD'
  | 'OFFERED'
  | 'REMOVED'
  | 'EXPIRED'
  | 'CONVERTED';

export interface WaitlistReorderLog {
  fromPosition: number;
  toPosition: number;
  changedBy: string;
  reason: string;
  timestamp: string;
}

export interface AdmissionWaitlistEntry {
  id: string;
  organizationId: string;
  campusId: string;
  cycleId: string;
  offeringId: string;
  offeringName?: string;
  applicationId: string;
  applicantId: string;
  applicantName: string;
  position: number;
  priorityCategory: AdmissionPriorityCategory;
  status: WaitlistStatus;
  createdDate: string;
  expiryDate?: string;
  notes?: string;
  reorderHistory?: WaitlistReorderLog[];
  createdBy: string;
}

// ============================================================================
// PHASE 16B: ADMISSION OFFERS & CONDITIONS
// ============================================================================

export type OfferStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'VIEWED'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'EXPIRED'
  | 'WITHDRAWN'
  | 'CANCELLED'
  | 'CONVERTED';

export interface OfferExtensionRecord {
  previousExpiry: string;
  newExpiry: string;
  extendedBy: string;
  reason: string;
  timestamp: string;
}

export interface AdmissionOffer {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  cycleId: string;
  offeringId: string;
  offeringName: string;
  applicationId: string;
  applicantId: string;
  applicantName: string;
  offerNumber: string; // e.g. "TGG-OFR-2027-000041"
  issueDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  status: OfferStatus;
  conditions: string[];
  offeredGrade: string;
  offeredCampus: string;
  responseDate?: string;
  respondedByUserId?: string;
  respondedByUserName?: string;
  respondedRelationship?: string;
  declineReason?: string;
  withdrawalReason?: string;
  extensionHistory?: OfferExtensionRecord[];
  issuedByUserId: string;
  issuedByUserName: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// PHASE 16C: ENROLLMENT CONVERSION, PLACEMENT & ADMISSION FINANCE INTEGRATION
// ============================================================================

export type EnrollmentConversionStatus =
  | 'NOT_STARTED'
  | 'ELIGIBILITY_CHECK'
  | 'DUPLICATE_REVIEW'
  | 'READY'
  | 'CONVERTING'
  | 'PARTIALLY_COMPLETED'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'CORRECTION_REQUIRED';

export type AdmissionConditionStatus =
  | 'PENDING'
  | 'SUBMITTED'
  | 'VERIFIED'
  | 'FAILED'
  | 'WAIVED';

export interface AdmissionConditionItem {
  id: string;
  offerId: string;
  applicationId: string;
  type:
    | 'REQUIRED_DOCUMENT'
    | 'ENROLLMENT_FORM'
    | 'FEE_DEPOSIT'
    | 'PREVIOUS_TRANSCRIPT'
    | 'MEDICAL_RECORD'
    | 'ADMINISTRATIVE';
  description: string;
  isRequired: boolean;
  status: AdmissionConditionStatus;
  completedAt?: string;
  verifiedByUserId?: string;
  verifiedByUserName?: string;
  evidenceRef?: string;
  waivedReason?: string;
  waivedByUserId?: string;
  waivedByUserName?: string;
  waivedAt?: string;
}

export type StudentMatchConfidence = 'NO_MATCH' | 'POSSIBLE_MATCH' | 'LIKELY_MATCH' | 'EXACT_MATCH';

export interface StudentMatchCandidate {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  dob: string;
  gender: string;
  currentGrade: string;
  campusName: string;
  matchedFields: string[];
  confidence: StudentMatchConfidence;
  score: number; // 0 - 100
  notes?: string;
}

export interface GuardianMatchCandidate {
  guardianId: string;
  fullName: string;
  relationship: string;
  email: string;
  phone: string;
  nationalId?: string;
  matchedFields: string[];
  existingChildCount: number;
  existingChildrenNames?: string[];
  confidence: StudentMatchConfidence;
  score: number; // 0 - 100
}

export type IdentityResolutionAction = 'CONFIRM_MATCH' | 'CONFIRM_NEW_STUDENT' | 'FLAG_FOR_REVIEW';
export type GuardianResolutionAction = 'MATCH_EXISTING' | 'CREATE_NEW' | 'FLAG_FOR_REVIEW';

export interface StudentIdentityResolutionResult {
  applicantId: string;
  applicationId: string;
  action: IdentityResolutionAction;
  matchedStudentId?: string;
  matchedStudentName?: string;
  matchedAdmissionNumber?: string;
  confidence: StudentMatchConfidence;
  resolutionNotes?: string;
  resolvedByUserId: string;
  resolvedByUserName: string;
  resolvedAt: string;
}

export interface GuardianIdentityResolutionResult {
  applicantId: string;
  guardianIndex: number;
  action: GuardianResolutionAction;
  matchedGuardianId?: string;
  matchedGuardianName?: string;
  confidence: StudentMatchConfidence;
  resolutionNotes?: string;
  resolvedByUserId: string;
  resolvedByUserName: string;
  resolvedAt: string;
}

export type AdmissionBillingEnforcement =
  | 'PAYMENT_REQUIRED'
  | 'PAYMENT_NOT_REQUIRED'
  | 'PAYMENT_THRESHOLD_REQUIRED'
  | 'AUTHORIZED_EXCEPTION';

export interface AdmissionFeeBillingPolicy {
  id: string;
  organizationId: string;
  campusId: string;
  feeType: 'APPLICATION_FEE' | 'REGISTRATION_FEE' | 'ADMISSION_FEE' | 'ENROLLMENT_DEPOSIT' | 'ONE_TIME_CHARGE';
  name: string;
  description: string;
  amountMinor: number;
  currency: string;
  dueDaysAfterOffer: number;
  enforcement: AdmissionBillingEnforcement;
  minimumPaymentPercentage?: number;
  isActive: boolean;
}

export interface EnrollmentEligibilityChecklistItem {
  code: string;
  label: string;
  satisfied: boolean;
  details: string;
  isRequired: boolean;
}

export interface EnrollmentEligibilityResult {
  applicationId: string;
  offerId: string;
  isEligible: boolean;
  status: 'READY' | 'NOT_READY';
  checklist: EnrollmentEligibilityChecklistItem[];
  blockingIssues: string[];
  evaluatedAt: string;
}

export interface EnrollmentOnboardingStep {
  id: string;
  code: string;
  title: string;
  description: string;
  category: 'IDENTITY' | 'DOCUMENTS' | 'ACADEMIC' | 'FINANCE' | 'ACCOUNTS' | 'SERVICES' | 'FINALIZATION';
  isCompleted: boolean;
  completedAt?: string;
  completedByUserId?: string;
  completedByUserName?: string;
  notes?: string;
  evidenceRef?: string;
  isRequired: boolean;
}

export interface EnrollmentOnboardingChecklist {
  id: string;
  conversionId: string;
  studentId: string;
  applicationId: string;
  steps: EnrollmentOnboardingStep[];
  overallStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  completedCount: number;
  totalCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdmissionEnrollmentConversion {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  applicationId: string;
  applicationNumber: string;
  applicantId: string;
  applicantNumber: string;
  applicantName: string;
  offerId: string;
  offerNumber: string;
  decisionId?: string;
  academicYearId: string;
  academicYearName: string;
  targetGradeId: string;
  targetGradeName: string;
  targetCampusId: string;
  targetCampusName: string;
  targetSectionId?: string;
  targetSectionName?: string;
  assignedRollNumber?: string;
  studentId?: string;
  studentAdmissionNumber?: string;
  isExistingStudent: boolean;
  primaryGuardianId?: string;
  primaryGuardianName?: string;
  linkedGuardianIds: string[];
  academicEnrollmentId?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  invoiceAmountMinor?: number;
  invoicePaidMinor?: number;
  invoiceCurrency?: string;
  billingStatus: 'NOT_APPLICABLE' | 'PENDING_INVOICE' | 'INVOICED' | 'PAID' | 'PARTIALLY_PAID' | 'WAIVED' | 'OVERDUE';
  conversionStatus: EnrollmentConversionStatus;
  initiatedByUserId: string;
  initiatedByUserName: string;
  initiatedAt: string;
  completedAt?: string;
  failureReason?: string;
  idempotencyKey: string;
  onboardingChecklistId?: string;
  correctionReference?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnrollmentCorrectionRecord {
  id: string;
  conversionId: string;
  studentId: string;
  applicationId: string;
  fieldChanged: 'GRADE' | 'CAMPUS' | 'SECTION' | 'ROLL_NUMBER' | 'GUARDIAN' | 'STUDENT_IDENTITY' | 'STATUS';
  previousValue: string;
  newValue: string;
  reason: string;
  requestedByUserId: string;
  requestedByUserName: string;
  authorizedByUserId: string;
  authorizedByUserName: string;
  timestamp: string;
}

export interface EnrollmentDashboardStats {
  acceptedOffersCount: number;
  readyForConversionCount: number;
  queueCount: number;
  blockedCount: number;
  enrolledCycleCount: number;
  pendingPlacementCount: number;
  pendingSectionCount: number;
  pendingGuardianActivationCount: number;
  pendingFinanceCount: number;
}

export * from './admissionsIntelligence';

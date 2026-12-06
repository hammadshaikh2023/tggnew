/**
 * The Great Garden School OS - Phase 17A Student Services Domain Types
 * Centralized student welfare, discipline, behavior, observations, restorative actions,
 * interventions, parent communications, and confidential safeguarding concern workflows.
 */

// ============================================================================
// CASE ENUMS & TYPES
// ============================================================================

export type StudentServiceCaseType =
  | 'DISCIPLINE'
  | 'BEHAVIOR'
  | 'WELFARE'
  | 'SAFEGUARDING'
  | 'ATTENDANCE_SUPPORT'
  | 'ACADEMIC_SUPPORT'
  | 'PEER_CONFLICT'
  | 'OTHER';

export type CaseSeverity = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type StudentServiceCaseStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'ASSESSMENT'
  | 'ACTION_PLAN'
  | 'MONITORING'
  | 'RESOLVED'
  | 'CLOSED'
  | 'ON_HOLD'
  | 'ESCALATED';

export type ConfidentialityLevel =
  | 'GENERAL_INTERNAL'
  | 'RESTRICTED'
  | 'CONFIDENTIAL'
  | 'HIGHLY_CONFIDENTIAL';

export type CaseReportingSource =
  | 'TEACHER'
  | 'COORDINATOR'
  | 'STUDENT_SERVICES'
  | 'LEADERSHIP'
  | 'PARENT'
  | 'SELF'
  | 'ATTENDANCE_OFFICER'
  | 'OTHER';

// ============================================================================
// STUDENT SERVICE CASE MODEL
// ============================================================================

export interface StudentServiceCase {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  academicYearId: string;
  academicYearName: string;
  gradeLevel: string;
  className: string;
  sectionName: string;
  caseNumber: string; // e.g. "TGG-CASE-2027-000001"
  caseType: StudentServiceCaseType;
  category: string; // e.g. "Classroom Disruption", "Peer Conflict", "Attendance Truancy", "Restorative Inquiry"
  severity: CaseSeverity;
  status: StudentServiceCaseStatus;
  openedAt: string; // ISO date
  dueDate?: string; // ISO date
  nextReviewDate?: string; // ISO date
  assignedUserId?: string;
  assignedUserName?: string;
  assignedRole?: string;
  assignedDepartment?: string;
  reportingSource: CaseReportingSource;
  reportingStaffName?: string;
  confidentialityLevel: ConfidentialityLevel;
  summary: string;
  resolutionType?: 'RESTORATIVE_COMPLETED' | 'ACTION_PLAN_FULFILLED' | 'MONITORING_CONCLUDED' | 'ESCALATED_HANDLED' | 'WITHDRAWN_RESOLVED' | 'OTHER';
  resolutionSummary?: string;
  closedAt?: string;
  closedByUserId?: string;
  closedByUserName?: string;
  reopeningEligibility: boolean;
  reopenedAt?: string;
  reopenedReason?: string;
  createdAt: string;
  updatedAt: string;
  createdByUserId: string;
  createdByUserName: string;
  updatedByUserId?: string;
  updatedByUserName?: string;
}

// ============================================================================
// DISCIPLINE INCIDENT MODEL
// ============================================================================

export type IncidentLocation =
  | 'CLASSROOM'
  | 'HALLWAY'
  | 'PLAYGROUND'
  | 'CAFETERIA'
  | 'TRANSPORT'
  | 'SCIENCE_LAB'
  | 'LIBRARY'
  | 'ONLINE_PORTAL'
  | 'OFF_CAMPUS_EVENT'
  | 'OTHER';

export type IncidentStatus =
  | 'RECORDED'
  | 'INVESTIGATING'
  | 'CONFIRMED'
  | 'RESOLVED'
  | 'DISMISSED';

export interface StudentDisciplineIncident {
  id: string;
  caseId: string;
  caseNumber?: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  incidentNumber: string; // e.g. "TGG-INC-2027-0001"
  incidentDate: string; // YYYY-MM-DD
  incidentTime: string; // HH:mm
  location: IncidentLocation;
  category: string; // e.g. "Disruption", "Verbal Conflict", "Technology Misuse", "Property Damage", "Attendance"
  description: string;
  observedByUserId: string;
  observedByUserName: string;
  reportedByUserId: string;
  reportedByUserName: string;
  witnesses: string[]; // Neutral reference (e.g. "2 classroom peers", "Hall monitor")
  severity: CaseSeverity;
  immediateActionTaken: string;
  evidenceReferences: string[];
  status: IncidentStatus;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// BEHAVIOR OBSERVATION MODEL
// ============================================================================

export type ObservationContext =
  | 'CLASSROOM_INSTRUCTION'
  | 'GROUP_COLLABORATION'
  | 'RECESS_FREE_TIME'
  | 'PASSING_TRANSITION'
  | 'EXAMINATION_ASSESSMENT'
  | 'CAFETERIA_LUNCH'
  | 'ASSEMBLY_EVENT'
  | 'OTHER';

export type ObservationTone = 'CONSTRUCTIVE' | 'POSITIVE_PROGRESS' | 'GROWTH_CONCERN' | 'DISENGAGEMENT';

export interface StudentBehaviorObservation {
  id: string;
  caseId?: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  observerUserId: string;
  observerUserName: string;
  observerRole: string;
  context: ObservationContext;
  observedBehavior: string; // Factual observable events only (no diagnostic speculation)
  tone: ObservationTone;
  recommendedFollowUp: string;
  createdAt: string;
}

// ============================================================================
// REFERRAL MODEL & WORKFLOW
// ============================================================================

export type ReferralUrgency = 'ROUTINE' | 'PRIORITY' | 'URGENT' | 'IMMEDIATE_SAFETY';

export type ReferralDestination =
  | 'STUDENT_SERVICES'
  | 'DISCIPLINE_COORDINATOR'
  | 'SAFEGUARDING_LEAD'
  | 'COUNSELOR'
  | 'ACADEMIC_SUPPORT'
  | 'ATTENDANCE_SUPPORT';

export type ReferralStatus =
  | 'SUBMITTED'
  | 'RECEIVED'
  | 'REVIEWING'
  | 'ACCEPTED'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'DECLINED';

export interface StudentServiceReferral {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  referralNumber: string; // e.g. "TGG-REF-2027-0001"
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  className: string;
  sectionName: string;
  referredByUserId: string;
  referredByUserName: string;
  referredByRole: string;
  destinationDepartment: ReferralDestination;
  reason: string;
  specificConcerns: string;
  urgency: ReferralUrgency;
  status: ReferralStatus;
  caseId?: string; // Linked case once accepted
  notes?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  declinedReason?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// DISCIPLINE ACTIONS & WARNINGS
// ============================================================================

export type DisciplineActionType =
  | 'VERBAL_WARNING'
  | 'WRITTEN_WARNING'
  | 'FINAL_WARNING'
  | 'PARENT_CONFERENCE'
  | 'RESTORATIVE_CONVERSATION'
  | 'BEHAVIOR_AGREEMENT'
  | 'SUPERVISED_REFLECTION'
  | 'LOSS_OF_PRIVILEGE'
  | 'DETENTION'
  | 'ACTION_PLAN'
  | 'FOLLOW_UP_REVIEW'
  | 'OTHER';

export type DisciplineActionStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'APPEALED';

export interface StudentDisciplineAction {
  id: string;
  caseId: string;
  caseNumber?: string;
  incidentId?: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  actionType: DisciplineActionType;
  warningLevel?: 'VERBAL' | 'WRITTEN' | 'FINAL' | 'NONE';
  issuedDate: string; // YYYY-MM-DD
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string; // YYYY-MM-DD
  issuedByUserId: string;
  issuedByUserName: string;
  issuedByRole: string;
  status: DisciplineActionStatus;
  reason: string;
  notes?: string;
  parentCommunicationRef?: string;
  parentAcknowledged: boolean;
  parentAcknowledgedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// RESTORATIVE ACTIONS
// ============================================================================

export type RestorativeType =
  | 'RESTORATIVE_MEETING'
  | 'MEDIATED_CONVERSATION'
  | 'APOLOGY_REPAIR'
  | 'COMMUNITY_SERVICE'
  | 'GUIDED_REFLECTION'
  | 'PEER_AGREEMENT';

export type RestorativeOutcome =
  | 'SCHEDULED'
  | 'SUCCESSFUL'
  | 'PARTIALLY_SUCCESSFUL'
  | 'FOLLOW_UP_REQUIRED'
  | 'UNRESOLVED'
  | 'RESCHEDULED';

export interface StudentRestorativeAction {
  id: string;
  caseId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  restorativeType: RestorativeType;
  participants: string[]; // e.g. ["Student", "Peer Mediator", "Homeroom Advisor"]
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:mm
  facilitatorUserId: string;
  facilitatorUserName: string;
  facilitatorRole: string;
  agreementSummary: string;
  reflectionNotes?: string;
  outcome: RestorativeOutcome;
  followUpDate?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// PARENT / GUARDIAN COMMUNICATIONS & ACKNOWLEDGEMENTS
// ============================================================================

export type StudentServiceCommChannel =
  | 'PHONE'
  | 'EMAIL'
  | 'PORTAL'
  | 'IN_PERSON'
  | 'LETTER_REFERENCE'
  | 'SMS';

export type StudentServiceCommType =
  | 'INCIDENT_NOTICE'
  | 'MEETING_REQUEST'
  | 'ACTION_NOTIFICATION'
  | 'PROGRESS_UPDATE'
  | 'FORMAL_WARNING_NOTICE'
  | 'CONFERENCE_SUMMARY'
  | 'SUPPORT_PLAN_UPDATE';

export type AcknowledgementStatus = 'NOT_REQUIRED' | 'PENDING' | 'ACKNOWLEDGED' | 'DECLINED' | 'EXPIRED';

export interface StudentServiceParentCommunication {
  id: string;
  caseId?: string;
  caseNumber?: string;
  studentId: string;
  studentName: string;
  admissionNumber?: string;
  guardianId?: string;
  guardianName: string;
  guardianRelationship: string;
  guardianPhone?: string;
  guardianEmail?: string;
  channel: StudentServiceCommChannel;
  communicationType: StudentServiceCommType;
  subject?: string;
  staffUserId?: string;
  staffUserName?: string;
  initiatedByUserId?: string;
  initiatedByUserName?: string;
  initiatedByUserRole?: string;
  timestamp: string; // ISO
  summary: string; // Factual summary suitable for parent viewing
  acknowledgementRequired?: boolean;
  requiresAcknowledgement?: boolean;
  acknowledgementStatus: AcknowledgementStatus;
  acknowledgedAt?: string;
  acknowledgementNotes?: string;
  parentFeedback?: string;
  followUpRequired?: boolean;
  followUpDate?: string;
  createdAt: string;
}

// ============================================================================
// STUDENT RESPONSE STATEMENT
// ============================================================================

export interface StudentResponseStatement {
  id: string;
  caseId: string;
  incidentId?: string;
  studentId: string;
  studentName: string;
  responseText: string;
  recordedDate: string; // YYYY-MM-DD
  submittedBy: 'STUDENT' | 'STAFF_SCRIBE';
  staffWitnessUserId?: string;
  staffWitnessUserName?: string;
  studentAcknowledged: boolean;
  createdAt: string;
}

// ============================================================================
// CASE INTERNAL NOTES (Staff-Only)
// ============================================================================

export interface StudentServiceCaseNote {
  id: string;
  caseId: string;
  authorUserId: string;
  authorUserName: string;
  authorRole: string;
  noteText: string;
  visibilityScope: 'CASE_TEAM_ONLY' | 'STUDENT_SERVICES' | 'LEADERSHIP' | 'SAFEGUARDING_LEAD_ONLY';
  createdAt: string;
}

// ============================================================================
// CASE DOCUMENTS
// ============================================================================

export type CaseDocumentType =
  | 'BEHAVIOR_AGREEMENT'
  | 'INCIDENT_EVIDENCE'
  | 'SIGNED_ACKNOWLEDGEMENT'
  | 'MEETING_MINUTES'
  | 'ADMINISTRATIVE_FORM'
  | 'SUPPORT_RECORD';

export interface StudentServiceCaseDocument {
  id: string;
  caseId: string;
  studentId: string;
  documentType: CaseDocumentType;
  title: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedByUserId: string;
  uploadedByUserName: string;
  confidentialityLevel: ConfidentialityLevel;
  uploadedAt: string;
}

// ============================================================================
// SAFEGUARDING CONCERN FOUNDATION
// ============================================================================

export type SafeguardingCategory =
  | 'WELFARE_WELLBEING'
  | 'HOME_ENVIRONMENT_CONCERN'
  | 'ATTENDANCE_VULNERABILITY'
  | 'SAFETY_HAZARD'
  | 'EMOTIONAL_DISTRESS_OBSERVED'
  | 'PEER_HARM_CONCERN'
  | 'OTHER';

export type SafeguardingStatus =
  | 'REPORTED'
  | 'ACKNOWLEDGED'
  | 'ASSESSMENT'
  | 'ACTION_REQUIRED'
  | 'MONITORING'
  | 'CLOSED';

export interface SafeguardingEscalationRecord {
  escalatedFromRole: string;
  escalatedToRole: string;
  escalatedAt: string;
  escalatedByUserId: string;
  escalatedByUserName: string;
  reason: string;
}

export interface SafeguardingConcern {
  id: string;
  caseId?: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  concernNumber: string; // e.g. "TGG-SAFE-2027-0001"
  reportedAt: string; // ISO
  reportedByUserId: string;
  reportedByUserName: string;
  reportedByRole: string;
  concernCategory: SafeguardingCategory;
  severity: CaseSeverity;
  immediateSafetyFlag: boolean;
  summary: string; // Strictly factual, no unverified diagnoses
  assignedSafeguardingLeadId?: string;
  assignedSafeguardingLeadName?: string;
  status: SafeguardingStatus;
  escalationHistory: SafeguardingEscalationRecord[];
  resolutionNotes?: string;
  closedAt?: string;
  closedByUserId?: string;
  closedByUserName?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// STUDENT SUPPORT PLAN (Educational Support)
// ============================================================================

export interface SupportPlanAction {
  id: string;
  description: string;
  responsibleStaffName: string;
  targetDate: string; // YYYY-MM-DD
  isCompleted: boolean;
  completedAt?: string;
  notes?: string;
}

export type SupportPlanStatus = 'PLANNED' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';

export interface StudentSupportPlan {
  id: string;
  caseId: string;
  caseNumber?: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  planNumber: string; // e.g. "TGG-SSP-2027-0001"
  title: string;
  objective: string; // Educational or behavioral engagement goal
  actions: SupportPlanAction[];
  responsibleStaffUserId: string;
  responsibleStaffUserName: string;
  startDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  reviewDate: string; // YYYY-MM-DD
  status: SupportPlanStatus;
  outcomeSummary?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// FOLLOW-UP TASKS
// ============================================================================

export interface StudentServiceFollowUp {
  id: string;
  caseId: string;
  studentId: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  assignedUserId: string;
  assignedUserName: string;
  taskType: 'PARENT_MEETING' | 'STUDENT_CHECK_IN' | 'BEHAVIOR_REVIEW' | 'SUPPORT_PLAN_REVIEW' | 'SAFEGUARDING_REVIEW' | 'DOCUMENTATION';
  isCompleted: boolean;
  completedAt?: string;
  notes?: string;
}

// ============================================================================
// OPERATIONAL ALERTS & ANOMALIES
// ============================================================================

export type StudentServiceAlertCategory =
  | 'CASE_SLA_OVERDUE'
  | 'HIGH_SEVERITY_PENDING'
  | 'IMMEDIATE_SAFETY'
  | 'UNRESOLVED_REFERRAL'
  | 'PARENT_ACK_PENDING'
  | 'SUPPORT_PLAN_REVIEW_DUE'
  | 'SAFEGUARDING_REVIEW_DUE';

export interface StudentServiceAlert {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  category: StudentServiceAlertCategory;
  severity: 'WARNING' | 'CRITICAL';
  title: string;
  description: string;
  entityType: 'StudentServiceCase' | 'SafeguardingConcern' | 'StudentServiceReferral' | 'StudentSupportPlan';
  entityId: string;
  entityReference: string;
  detectedAt: string;
  isResolved: boolean;
  resolvedAt?: string;
  resolvedByUserName?: string;
  suggestedAction: string;
}

// ============================================================================
// EXECUTIVE DASHBOARD KPIS & ANALYTICS
// ============================================================================

export interface StudentServicesKpis {
  totalActiveCases: number;
  openCases: number;
  underAssessmentCases: number;
  monitoringCases: number;
  resolvedCasesCount: number;
  criticalCasesCount: number;
  highSeverityCasesCount: number;
  disciplineIncidentsMonth: number;
  openReferralsCount: number;
  activeSupportPlansCount: number;
  pendingParentAcksCount: number;
  safeguardingConcernsCount: number; // Scoped by permissions
  immediateSafetyCount: number;
  overdueTasksCount: number;
  averageResolutionDays: number;
}

export interface StudentServiceCategoryBreakdown {
  category: string;
  caseCount: number;
  percentage: number;
}

export interface StudentServiceIncidentTrend {
  month: string; // e.g. "2026-09"
  monthLabel: string; // e.g. "Sep 2026"
  disciplineIncidents: number;
  observations: number;
  supportPlans: number;
}

// ============================================================================
// DATA QUALITY ISSUES
// ============================================================================

export interface StudentServiceDataQualityIssue {
  id: string;
  code:
    | 'CASE_WITHOUT_STUDENT'
    | 'ORPHANED_INCIDENT'
    | 'REFERRAL_WITHOUT_STUDENT'
    | 'SUPPORT_PLAN_WITHOUT_CASE'
    | 'SAFEGUARDING_UNASSIGNED'
    | 'CLOSED_CASE_OPEN_TASKS'
    | 'INVALID_DATE_SEQUENCE'
    | 'DUPLICATE_CASE_NUMBER';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  entityType: 'CASE' | 'INCIDENT' | 'REFERRAL' | 'SUPPORT_PLAN' | 'SAFEGUARDING';
  entityId: string;
  suggestedAction: string;
  detectedAt: string;
  resolved: boolean;
}

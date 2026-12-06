/**
 * The Great Garden School OS - School Health, Clinic & Medical Domain Models
 * Phase 17B: Student Health, Clinic Visits, Allergies, Medications, Immunizations,
 * Screenings, First-Aid, Health Action Plans, and Privacy Projections.
 */

import { BloodGroup } from './student';

export type HealthProfileStatus =
  | 'ACTIVE'
  | 'REQUIRES_REVIEW'
  | 'INCOMPLETE'
  | 'ARCHIVED';

export type AllergySeverity =
  | 'MILD'
  | 'MODERATE'
  | 'SEVERE'
  | 'CRITICAL_ALERT';

export type AllergyCategory =
  | 'FOOD'
  | 'MEDICATION'
  | 'ENVIRONMENTAL'
  | 'INSECT_STING'
  | 'LATEX'
  | 'OTHER';

export type ConditionCategory =
  | 'CHRONIC'
  | 'RESPIRATORY'
  | 'NEUROLOGICAL'
  | 'ENDOCRINE'
  | 'CARDIOVASCULAR'
  | 'GASTROINTESTINAL'
  | 'MUSCULOSKELETAL'
  | 'SENSORY'
  | 'OTHER';

export type ConditionStatus =
  | 'ACTIVE'
  | 'MONITORED'
  | 'RESOLVED'
  | 'INACTIVE';

export type MedicationRoute =
  | 'ORAL'
  | 'INHALATION'
  | 'TOPICAL'
  | 'INJECTION'
  | 'OPHTHALMIC'
  | 'NASAL'
  | 'OTHER';

export type MedicationAdminStatus =
  | 'SCHEDULED'
  | 'ADMINISTERED'
  | 'MISSED'
  | 'REFUSED'
  | 'HELD'
  | 'CANCELLED'
  | 'NOT_AVAILABLE';

export type ImmunizationStatus =
  | 'RECORDED'
  | 'PENDING'
  | 'DUE'
  | 'OVERDUE'
  | 'EXEMPT'
  | 'NOT_APPLICABLE'
  | 'UNKNOWN';

export type ScreeningType =
  | 'VISION'
  | 'HEARING'
  | 'GROWTH_HEIGHT_WEIGHT'
  | 'POSTURE_SCOLIOSIS'
  | 'DENTAL_ORAL'
  | 'GENERAL_PHYSICAL'
  | 'OTHER';

export type ClinicVisitStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'FOLLOW_UP_REQUIRED'
  | 'CANCELLED';

export type ClinicReturnStatus =
  | 'RETURNED_TO_CLASS'
  | 'LEFT_SCHOOL'
  | 'PARENT_COLLECTED'
  | 'REFERRED_FOR_FURTHER_REVIEW'
  | 'RESTING_IN_CLINIC'
  | 'EMERGENCY_DISPATCH';

export type FirstAidCategory =
  | 'MINOR_CUT_ABRASION'
  | 'BRUISE_CONTUSION'
  | 'FALL_SPRAIN'
  | 'NOSEBLEED'
  | 'SPORTS_INJURY'
  | 'PLAYGROUND_INCIDENT'
  | 'CLASSROOM_INCIDENT'
  | 'BURNS_SCALDS'
  | 'HEAD_BUMP'
  | 'TRANSPORT_INCIDENT'
  | 'OTHER';

export type HealthActionPlanStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'REVIEW_REQUIRED'
  | 'EXPIRED'
  | 'ARCHIVED';

export type HealthDocumentVerificationStatus =
  | 'UPLOADED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'RESUBMISSION_REQUIRED';

export type HealthDocumentCategory =
  | 'VACCINATION_RECORD'
  | 'PHYSICIAN_NOTE'
  | 'MEDICAL_AUTHORIZATION'
  | 'MEDICATION_AUTHORIZATION'
  | 'HEALTH_ACTION_PLAN'
  | 'SCREENING_DOCUMENT'
  | 'RETURN_TO_SCHOOL'
  | 'EMERGENCY_INSTRUCTIONS'
  | 'OTHER';

export type HealthAlertSeverity =
  | 'INFO'
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL';

export type HealthAlertType =
  | 'CRITICAL_ALLERGY'
  | 'MEDICATION_DUE'
  | 'MEDICATION_AUTH_EXPIRING'
  | 'ACTION_PLAN_REVIEW_DUE'
  | 'IMMUNIZATION_DUE'
  | 'DOCUMENT_EXPIRING'
  | 'FOLLOW_UP_OVERDUE'
  | 'PARENT_RESPONSE_PENDING'
  | 'UNVERIFIED_HEALTH_UPDATE';

export type HealthEmergencyPriority =
  | 'PRIMARY'
  | 'SECONDARY'
  | 'ALTERNATE';

/**
 * Emergency Contact Structure (reusing/aligning with canonical Guardian model)
 */
export interface HealthEmergencyContact {
  id: string;
  studentId: string;
  name: string;
  relationship: string;
  phone: string;
  alternatePhone?: string;
  authorizationLevel: 'FULL_MEDICAL_CONSENT' | 'CONTACT_ONLY' | 'PICKUP_AUTHORIZED';
  priority: HealthEmergencyPriority;
  isActive: boolean;
  guardianId?: string; // Links to canonical Guardian record if present
}

/**
 * Canonical Student Health Profile
 */
export interface StudentHealthProfile {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  admissionNumber: string;
  studentName: string;
  gradeLevel: string;
  classSection: string;
  bloodGroup: BloodGroup;
  heightCm?: number;
  weightKg?: number;
  emergencyMedicalNotes?: string;
  generalHealthNotes?: string;
  accessibilityNeedsSummary?: string;
  healthStatus: HealthProfileStatus;
  primaryPhysicianName?: string;
  primaryPhysicianPhone?: string;
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
  lastReviewedAt?: string;
  reviewedBy?: string;
  reviewedByRole?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Allergy Record
 */
export interface StudentAllergy {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  allergen: string;
  category: AllergyCategory;
  reactionSummary: string;
  severity: AllergySeverity;
  isConfirmed: boolean;
  onsetReferenceDate?: string;
  emergencyActionReference?: string;
  isActive: boolean;
  notes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  verifiedByRole?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Medical Condition Record
 */
export interface StudentMedicalCondition {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  conditionName: string;
  category: ConditionCategory;
  status: ConditionStatus;
  diagnosedOrReportedDate?: string;
  careInstructions: string;
  healthcareProviderName?: string;
  documentReferenceId?: string;
  isActive: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  verifiedByRole?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Medication Record & Authorization
 */
export interface StudentMedication {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  medicationName: string;
  purposeReference: string;
  dosage: string;
  frequency: string;
  route: MedicationRoute;
  startDate: string;
  endDate?: string;
  prescribingAuthorizingReference: string;
  storageInstructions: string; // e.g. "Refrigerate at 2-8°C, Clinic Lockbox #3"
  administrationPermitted: boolean;
  requiresNurseAdmin: boolean;
  isActive: boolean;
  documentReferenceId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Controlled Medication Administration Record
 */
export interface MedicationAdministrationLog {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  medicationId: string;
  medicationName: string;
  scheduledTime?: string;
  administeredAt: string;
  administeredByUserId: string;
  administeredByUserName: string;
  administeredByUserRole: string;
  amountRecorded: string;
  routeReference: MedicationRoute;
  status: MedicationAdminStatus;
  reasonOrContext: string;
  resultObservation?: string;
  notes?: string;
  createdAt: string;
}

/**
 * Immunization Record
 */
export interface StudentImmunization {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  vaccineName: string;
  doseNumber: number;
  administrationDate?: string;
  dueDate?: string;
  status: ImmunizationStatus;
  providerOrClinicReference?: string;
  batchNumber?: string;
  documentReferenceId?: string;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * School Health Screening Record
 */
export interface StudentHealthScreening {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  screeningType: ScreeningType;
  screeningDate: string;
  performedByUserId: string;
  performedByUserName: string;
  performedByUserRole: string;
  resultReference: string; // e.g., "Left: 20/20, Right: 20/25 (Pass)"
  observationsNotes: string;
  followUpRequired: boolean;
  followUpDate?: string;
  followUpInstructions?: string;
  documentReferenceId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Clinic Visit Record
 */
export interface SchoolClinicVisit {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classSection: string;
  visitNumber: string; // e.g. TGG-CLINIC-2027-000001
  visitDate: string; // YYYY-MM-DD
  arrivalTime: string; // HH:mm
  departureTime?: string; // HH:mm
  visitReason: string;
  symptomsReported: string;
  observedNotes: string;
  temperatureCelsius?: number;
  pulseBpm?: number;
  actionTaken: string;
  medicationAdministeredReferenceId?: string;
  firstAidProvided: boolean;
  firstAidDetails?: string;
  parentNotificationStatus: 'NOTIFIED_PHONE' | 'NOTIFIED_EMAIL' | 'PORTAL_ADVISED' | 'NOT_REQUIRED' | 'PENDING';
  parentNotificationNotes?: string;
  returnToClassStatus: ClinicReturnStatus;
  followUpRequired: boolean;
  followUpDate?: string;
  followUpNotes?: string;
  attendingStaffUserId: string;
  attendingStaffUserName: string;
  attendingStaffUserRole: string;
  status: ClinicVisitStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * First Aid Incident Record
 */
export interface SchoolFirstAidIncident {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  incidentDateTime: string; // ISO
  location: string; // e.g. "Main Sports Oval", "Junior Playground"
  category: FirstAidCategory;
  incidentDescription: string;
  visibleInjuryObservation: string;
  immediateActionTaken: string;
  staffPresentNames: string;
  escalationRequired: boolean;
  escalationDetails?: string;
  linkedClinicVisitId?: string;
  linkedTransportIncidentId?: string;
  parentNotified: boolean;
  parentNotificationTime?: string;
  followUpRequired: boolean;
  followUpDate?: string;
  recordedByUserId: string;
  recordedByUserName: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Return to School / Illness Clearance Record
 */
export interface ReturnToSchoolRecord {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  returnDate: string;
  absenceReasonSummary: string;
  submittedDocumentId?: string;
  documentTitle?: string;
  reviewStatus: 'PENDING_REVIEW' | 'VERIFIED_CLEARED' | 'CONDITIONAL_ACCOMMODATION' | 'FURTHER_DOCUMENTATION_REQUIRED';
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  reviewedAt?: string;
  accommodationsRequired?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Student Health Action Plan
 */
export interface StudentHealthActionPlan {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  planTitle: string; // e.g. "Anaphylaxis / Severe Peanut Allergy Response Protocol"
  conditionReference: string;
  triggers: string[];
  signsAndObservations: string[];
  authorizedResponseProtocol: string;
  responsibleStaffRoles: string[]; // e.g. ["Classroom Teacher", "School Nurse", "Duty Teacher"]
  emergencyEscalationInstructions: string;
  emergencyMedicationLocation?: string; // e.g. "Clinic Lockbox #1 & Student Schoolbag (authorized inhaler)"
  startDate: string;
  endDate: string;
  reviewDate: string;
  version: number;
  status: HealthActionPlanStatus;
  authorizingPhysicianReference?: string;
  documentReferenceId?: string;
  createdByUserId: string;
  createdByUserName: string;
  verifiedByUserId?: string;
  verifiedByUserName?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Health Document Reference (integrated with school document security)
 */
export interface StudentHealthDocument {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  title: string;
  category: HealthDocumentCategory;
  fileName: string;
  fileSize: number;
  mimeType: string;
  version: number;
  verificationStatus: HealthDocumentVerificationStatus;
  uploadedByUserId: string;
  uploadedByUserName: string;
  uploadedByUserRole: string;
  isParentSubmission: boolean;
  verificationNotes?: string;
  verifiedByUserId?: string;
  verifiedByUserName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  effectiveFrom?: string;
  effectiveUntil?: string;
  securityClassification: 'RESTRICTED' | 'CONFIDENTIAL' | 'HIGHLY_CONFIDENTIAL';
  createdAt: string;
  updatedAt: string;
}

/**
 * Health Alert
 */
export interface StudentHealthAlert {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classSection: string;
  alertType: HealthAlertType;
  severity: HealthAlertSeverity;
  title: string;
  description: string;
  actionRequired: string;
  isResolved: boolean;
  resolvedAt?: string;
  resolvedByUserId?: string;
  resolvedByUserName?: string;
  dueDate?: string;
  entityReferenceId?: string; // Links to medication, action plan, document, etc.
  createdAt: string;
}

/**
 * Health Historical Correction Request
 */
export interface HealthCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  recordType: 'CLINIC_VISIT' | 'MEDICATION_ADMIN' | 'IMMUNIZATION' | 'SCREENING' | 'PROFILE';
  recordId: string;
  studentId: string;
  studentName: string;
  requestedByUserId: string;
  requestedByUserName: string;
  correctionReason: string;
  previousValueSnapshot: Record<string, any>;
  proposedValueSnapshot: Record<string, any>;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
}

/**
 * Health Data Quality Issue Diagnostic
 */
export interface HealthDataQualityIssue {
  id: string;
  code: string;
  title: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  studentId: string;
  studentName: string;
  category: string;
  description: string;
  suggestedAction: string;
  detectedAt: string;
}

/**
 * Minimum Necessary Teacher Operational Health View
 * Strictly restricts projection to only what is required for immediate student safety.
 */
export interface TeacherStudentHealthSummary {
  studentId: string;
  studentName: string;
  hasCriticalAllergyAlert: boolean;
  criticalAllergyAlerts: {
    allergen: string;
    emergencyInstructionSnippet: string;
  }[];
  hasActiveHealthActionPlan: boolean;
  actionPlanEmergencyNotes?: string;
  emergencyProtocolSummary?: string;
}

/**
 * Parent Health Portal View Model
 * Exposes child health information with strict guardian-link enforcement.
 */
export interface ParentChildHealthView {
  profile: StudentHealthProfile;
  allergies: StudentAllergy[];
  medications: StudentMedication[];
  immunizations: StudentImmunization[];
  actionPlans: StudentHealthActionPlan[];
  emergencyContacts: HealthEmergencyContact[];
  documents: StudentHealthDocument[];
  recentVisitsCount: number;
}

/**
 * The Great Garden School OS - School Safety, Emergency Response & Business Continuity Types
 * Phase 19C: Incident Command, Emergency Plans, Drills, Evacuation, Assembly Points,
 * Accountability / Headcount, Reunification, Safety Inspections, Hazards,
 * Emergency Closures, Business Continuity, and Compliance Reporting.
 */

// ============================================================================
// 1. CAMPUS SAFETY STATUS & OPERATIONAL MODES
// ============================================================================

export type CampusSafetyStatus =
  | 'NORMAL'
  | 'PRE_ALERT'
  | 'INCIDENT_ACTIVE'
  | 'PARTIAL_CLOSURE'
  | 'FULL_CLOSURE'
  | 'RECOVERY';

export interface CampusSafetyState {
  organizationId: string;
  campusId: string;
  campusName: string;
  currentStatus: CampusSafetyStatus;
  activeIncidentId?: string;
  activeIncidentNumber?: string;
  incidentCommanderName?: string;
  lastUpdated: string;
  updatedBy: string;
  operationalNotes?: string;
}

// ============================================================================
// 2. EMERGENCY INCIDENT TYPES, SEVERITY & STATUS
// ============================================================================

export type EmergencyIncidentType =
  | 'FIRE'
  | 'MEDICAL_EMERGENCY'
  | 'EARTHQUAKE'
  | 'SEVERE_WEATHER'
  | 'UTILITY_FAILURE'
  | 'GAS_LEAK'
  | 'WATER_FAILURE'
  | 'POWER_FAILURE'
  | 'SECURITY_INCIDENT'
  | 'TRANSPORT_INCIDENT'
  | 'HAZARDOUS_MATERIAL'
  | 'STRUCTURAL_ISSUE'
  | 'MISSING_PERSON'
  | 'CAMPUS_EVACUATION'
  | 'OTHER';

export type IncidentSeverity = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export type IncidentStatus =
  | 'DRAFT'
  | 'REPORTED'
  | 'ASSESSING'
  | 'ACTIVE'
  | 'CONTAINED'
  | 'RECOVERY'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELLED';

// ============================================================================
// 3. INCIDENT COMMAND SYSTEM (ICS) ROLES
// ============================================================================

export type IncidentCommandRole =
  | 'INCIDENT_COMMANDER'
  | 'DEPUTY_COMMANDER'
  | 'SAFETY_OFFICER'
  | 'OPERATIONS_LEAD'
  | 'COMMUNICATIONS_LEAD'
  | 'STUDENT_ACCOUNTABILITY_LEAD'
  | 'FACILITIES_LEAD'
  | 'MEDICAL_LEAD'
  | 'TRANSPORT_LEAD'
  | 'REUNIFICATION_LEAD'
  | 'SCRIBE_RECORDER';

export interface IncidentCommandAssignment {
  role: IncidentCommandRole;
  employeeId: string;
  employeeName: string;
  title: string;
  phone: string;
  radioChannel?: string;
  assignedAt: string;
  isLead: boolean;
}

// ============================================================================
// 4. EMERGENCY INCIDENT MODEL
// ============================================================================

export interface IncidentTimelineEvent {
  id: string;
  incidentId: string;
  timestamp: string; // ISO
  actorName: string;
  actorRole: string;
  eventType:
    | 'REPORTED'
    | 'ASSESSMENT_STARTED'
    | 'PLAN_ACTIVATED'
    | 'COMMANDER_ASSIGNED'
    | 'TEAM_NOTIFIED'
    | 'EVACUATION_STARTED'
    | 'SHELTER_STARTED'
    | 'ACCOUNTABILITY_OPENED'
    | 'ACCOUNTABILITY_UPDATE'
    | 'COMMUNICATION_DISPATCHED'
    | 'FIRST_RESPONDERS_ARRIVED'
    | 'HAZARD_CONTAINED'
    | 'RECOVERY_INITIATED'
    | 'ALL_CLEAR_ISSUED'
    | 'CLOSURE_DECLARED'
    | 'INCIDENT_RESOLVED'
    | 'POST_INCIDENT_REVIEW'
    | 'INCIDENT_CLOSED';
  location?: string;
  notes: string;
  relatedEntity?: string;
}

export interface EmergencyIncident {
  id: string; // UUID
  incidentNumber: string; // TGG-EMR-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  incidentType: EmergencyIncidentType;
  title: string;
  description: string;
  location: string;

  reportedAt: string; // ISO
  reportedBy: string;
  reportedByRole: string;
  reporterPhone?: string;

  severity: IncidentSeverity;
  status: IncidentStatus;

  incidentCommander: {
    employeeId: string;
    name: string;
    phone: string;
    title: string;
  };
  commandAssignments: IncidentCommandAssignment[];

  activePlanId?: string;
  activePlanNumber?: string;
  activePlanTitle?: string;

  affectedZones: string[];
  assemblyPoints: string[];
  responseTeamIds: string[];

  communicationStatus: 'NONE' | 'DRAFTED' | 'BROADCAST_SENT' | 'ALL_CLEAR_SENT';
  emergencyBroadcastId?: string; // cross-ref to Phase 19A emergency alert

  startedAt?: string;
  containedAt?: string;
  resolvedAt?: string;
  closedAt?: string;

  allClearIssuedBy?: string;
  allClearIssuedAt?: string;
  allClearReason?: string;

  postIncidentReview?: {
    conductedAt: string;
    leadReviewer: string;
    summary: string;
    lessonsLearned: string[];
    recommendations: string[];
    correctiveActionIds: string[];
  };

  timeline: IncidentTimelineEvent[];

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. EMERGENCY PLANS & VERSIONED PROCEDURES
// ============================================================================

export type EmergencyPlanStatus =
  | 'DRAFT'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'ACTIVE'
  | 'SUPERSEDED'
  | 'ARCHIVED';

export interface EmergencyProcedureStep {
  order: number;
  instruction: string;
  responsibleRole: IncidentCommandRole | 'ALL_STAFF' | 'CLASS_TEACHER' | 'DUTY_GUARD';
  verificationMethod?: string;
  estimatedMinutes?: number;
}

export interface EmergencyPlan {
  id: string;
  planNumber: string; // TGG-PLAN-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  title: string;
  incidentType: EmergencyIncidentType;
  version: number;
  status: EmergencyPlanStatus;

  effectiveDate: string; // YYYY-MM-DD
  reviewDate: string; // YYYY-MM-DD

  ownerName: string;
  ownerTitle: string;
  approvedBy?: string;
  approvedAt?: string;

  procedures: EmergencyProcedureStep[];
  designatedRoles: { role: IncidentCommandRole; defaultTitle: string }[];
  assemblyPointIds: string[];
  communicationTemplates: {
    stage: 'INITIAL_ALERT' | 'EVACUATION_ORDER' | 'UPDATE' | 'ALL_CLEAR';
    channel: 'SMS' | 'EMAIL' | 'PORTAL' | 'ALL';
    templateText: string;
  }[];
  checklist: { id: string; task: string; required: boolean }[];

  changeSummary?: string;
  supersededPlanId?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. ASSEMBLY POINTS & EVACUATION ZONES
// ============================================================================

export type AssemblyPointStatus = 'AVAILABLE' | 'ACTIVE_ASSEMBLY' | 'AT_CAPACITY' | 'COMPROMISED';

export interface AssemblyPoint {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  code: string; // e.g. "ASP-A"
  name: string;
  location: string;
  capacity: number;
  accessible: boolean; // barrier-free / ADA compliant
  assignedDepartments: string[];
  assignedGrades: string[];
  status: AssemblyPointStatus;
  instructions: string;
  currentCount?: number;
}

export interface EvacuationZone {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  building: string;
  floor: string;
  zoneCode: string;
  name: string;
  primaryRoute: string;
  secondaryRoute: string;
  accessibleRoute: string;
  restrictedRoute?: string;
  designatedAssemblyPointId: string;
  designatedAssemblyPointName: string;
  isCleared?: boolean;
  clearedAt?: string;
  clearedBy?: string;
}

export type EvacuationType = 'FULL_CAMPUS' | 'ZONE_SPECIFIC' | 'SHELTER_IN_PLACE' | 'RESTRICTED_MOVEMENT';

export interface EvacuationOrder {
  id: string;
  orderNumber?: string;
  incidentId: string;
  incidentNumber: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  evacuationType: EvacuationType;
  affectedZones: string[];
  assemblyPointIds: string[];
  orderedBy: string;
  orderedAt: string;
  completedAt?: string;
  status: 'PLANNED' | 'ACTIVE' | 'PAUSED' | 'COMPLETE' | 'CANCELLED';
  notes?: string;
  specialInstructions?: string[];
  liftedAt?: string;
  liftedBy?: string;
}

// ============================================================================
// 7. ACCOUNTABILITY & HEADCOUNT
// ============================================================================

export interface ClassAccountabilityRoster {
  classId: string;
  className: string;
  gradeLevel: string;
  teacherId: string;
  teacherName: string;
  totalEnrolled: number;
  expectedToday: number;
  accountedCount: number;
  unaccountedCount: number;
  assemblyPointCode: string;
  status: 'ALL_ACCOUNTED' | 'HAS_MISSING' | 'PENDING_VERIFICATION';
  unaccountedStudents: {
    studentId: string;
    studentName: string;
    lastKnownLocation?: string;
    notes?: string;
  }[];
  verifiedAt?: string;
}

export interface VisitorAccountabilityRoster {
  checkInId: string;
  visitorId: string;
  visitorName: string;
  visitorType: string;
  organizationOrCompany?: string;
  badgeNumber?: string;
  entryGateName: string;
  status: 'ACCOUNTED' | 'UNACCOUNTED';
  verifiedAt?: string;
  lastKnownZone?: string;
}

export interface StaffAccountabilityRoster {
  department: string;
  leadName: string;
  totalExpected: number;
  accountedCount: number;
  unaccountedCount: number;
  status: 'ALL_ACCOUNTED' | 'HAS_MISSING' | 'PENDING';
  verifiedAt?: string;
}

export interface EmergencyAccountability {
  id: string;
  incidentId: string;
  incidentNumber: string;
  organizationId: string;
  campusId: string;
  timestamp: string;

  studentSummary: {
    totalExpected: number;
    accounted: number;
    unaccounted: number;
    injured: number;
    medicalTransferred: number;
  };
  staffSummary: {
    totalExpected: number;
    accounted: number;
    unaccounted: number;
  };
  visitorSummary: {
    totalOnCampus: number;
    accounted: number;
    unaccounted: number;
  };

  classRosters: ClassAccountabilityRoster[];
  visitorRosters: VisitorAccountabilityRoster[];
  staffRosters: StaffAccountabilityRoster[];
}

// ============================================================================
// 8. REUNIFICATION CASES & CENTERS
// ============================================================================

export type ReunificationStatus =
  | 'WAITING'
  | 'VERIFICATION'
  | 'READY'
  | 'RELEASED'
  | 'HOLD'
  | 'CANCELLED';

export interface ReunificationCenter {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  name: string; // e.g. "Main Sports Complex Reunification Site"
  location: string;
  capacity: number;
  checkInStation: string;
  verificationStation: string;
  releaseStation: string;
  medicalSupportAvailable: boolean;
  status: 'STANDBY' | 'ACTIVATED' | 'AT_CAPACITY' | 'DEACTIVATED';
}

export interface ReunificationCase {
  id: string;
  caseNumber: string; // TGG-REU-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  incidentId: string;
  incidentNumber: string;

  studentId: string;
  studentName: string;
  gradeClass: string;

  centerId: string;
  centerName: string;

  arrivingPersonName: string;
  arrivingPersonRelationship: string;
  arrivingPersonPhone: string;

  // Integration with Phase 19B Authorized Pickup Roster
  authorizedPickupPersonId?: string;
  idVerificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'FAILED_MISMATCH';
  verificationMethod: 'GOVERNMENT_ID' | 'PARENT_CONFIRMATION' | 'TRUSTED_ON_FILE';

  status: ReunificationStatus;
  releaseOfficerId?: string;
  releaseOfficerName?: string;
  releasedAt?: string;

  parentNotified: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 9. EMERGENCY CONTACTS DIRECTORY
// ============================================================================

export type EmergencyContactType =
  | 'FIRE'
  | 'AMBULANCE'
  | 'POLICE'
  | 'HOSPITAL'
  | 'UTILITY_POWER'
  | 'UTILITY_GAS'
  | 'UTILITY_WATER'
  | 'DISASTER_MANAGEMENT'
  | 'SECURITY'
  | 'HAZMAT'
  | 'OTHER';

export interface EmergencyContact {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  name: string;
  contactType: EmergencyContactType;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address?: string;
  serviceNotes?: string;
  lastVerifiedDate: string;
  isPriority: boolean;
}

// ============================================================================
// 10. SAFETY HAZARDS & INSPECTIONS
// ============================================================================

export type SafetyHazardCategory =
  | 'FIRE'
  | 'ELECTRICAL'
  | 'SLIP_TRIP'
  | 'STRUCTURAL'
  | 'CHEMICAL'
  | 'BIOLOGICAL'
  | 'EQUIPMENT'
  | 'WATER'
  | 'ACCESSIBILITY'
  | 'ENVIRONMENTAL'
  | 'SECURITY'
  | 'OTHER';

export type HazardStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'MITIGATION_IN_PROGRESS'
  | 'MITIGATED'
  | 'CLOSED'
  | 'REJECTED';

export interface SafetyHazard {
  id: string;
  hazardNumber: string; // TGG-HAZ-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  building: string;
  room?: string;
  category: SafetyHazardCategory;
  description: string;
  severity: IncidentSeverity;

  reportedDate: string;
  reportedBy: string;
  status: HazardStatus;

  correctiveAction?: string;
  targetResolutionDate: string;
  ownerName: string;
  resolutionNotes?: string;
  closedDate?: string;

  linkedInspectionId?: string;
  createdAt: string;
  updatedAt: string;
}

export type SafetyInspectionType =
  | 'FIRE_EQUIPMENT'
  | 'EMERGENCY_LIGHTING'
  | 'EVACUATION_ROUTES'
  | 'FIRST_AID_AED'
  | 'HAZMAT_LABS'
  | 'ELECTRICAL_PANELS'
  | 'STRUCTURAL_PERIMETER';

export type InspectionResult =
  | 'PASSED'
  | 'PASSED_WITH_DEFICIENCIES'
  | 'FAILED'
  | 'OVERDUE'
  | 'PENDING';

export interface SafetyInspection {
  id: string;
  inspectionNumber: string; // TGG-INS-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  inspectionType: SafetyInspectionType;
  scheduledDate: string;
  conductedDate?: string;
  inspectorName: string;
  inspectorRole: string;

  result: InspectionResult;
  findings: string;
  deficienciesCount: number;

  linkedAssetIds: string[]; // Links to SchoolAsset (Phase 18A)
  linkedWorkOrderId?: string; // Links to Maintenance Work Order (Phase 18C)

  nextInspectionDate: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 11. SAFETY DRILLS
// ============================================================================

export type SafetyDrillType =
  | 'FIRE'
  | 'EARTHQUAKE'
  | 'EVACUATION'
  | 'SHELTER'
  | 'EMERGENCY_COMMUNICATION'
  | 'REUNIFICATION'
  | 'OTHER';

export type DrillStatus =
  | 'PLANNED'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REVIEWED';

export interface DrillObservation {
  category:
    | 'ROUTE_CLEARANCE'
    | 'SIGNAGE'
    | 'COMMUNICATION'
    | 'ASSEMBLY_CONDUCT'
    | 'HEADCOUNT_SPEED'
    | 'EQUIPMENT'
    | 'PROCEDURE_COMPLIANCE';
  description: string;
  severity: 'INFO' | 'DEFICIENCY' | 'CRITICAL';
}

export interface SafetyDrill {
  id: string;
  drillNumber: string; // TGG-DRL-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  drillType: SafetyDrillType;
  planId: string;
  planVersion: number;
  planTitle: string;

  scheduledDate: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;

  targetEvacuationTimeSeconds?: number;
  actualEvacuationTimeSeconds?: number;

  participantsSummary: {
    studentsExpected: number;
    studentsParticipated: number;
    staffExpected: number;
    staffParticipated: number;
    visitorsPresent: number;
  };

  assemblyPointsUsed: string[];
  observers: string[];
  status: DrillStatus;

  observations: DrillObservation[];
  findingsSummary?: string;
  correctiveActionIds: string[];

  reviewedBy?: string;
  reviewedAt?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 12. CORRECTIVE ACTIONS
// ============================================================================

export type CorrectiveActionSource = 'INCIDENT' | 'DRILL' | 'INSPECTION' | 'HAZARD' | 'AUDIT';

export type CorrectiveActionStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'VERIFIED'
  | 'CLOSED';

export interface SafetyCorrectiveAction {
  id: string;
  actionNumber: string; // TGG-SCA-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  source: CorrectiveActionSource;
  sourceReferenceNumber: string;
  title: string;
  description: string;

  assignedTo: string;
  assignedRole: string;
  targetDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: CorrectiveActionStatus;

  maintenanceWorkOrderId?: string; // Phase 18C integration
  resolutionNotes?: string;
  completedAt?: string;
  verifiedBy?: string;
  verifiedAt?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 13. EMERGENCY CLOSURES
// ============================================================================

export type EmergencyClosureScope = 'FULL_CAMPUS' | 'SPECIFIC_BUILDINGS' | 'REMOTE_LEARNING_PIVOT';

export type EmergencyClosureStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'ACTIVE'
  | 'ENDED'
  | 'CANCELLED';

export interface EmergencyClosure {
  id: string;
  closureNumber: string; // TGG-CLS-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  reason: string;
  closureScope: EmergencyClosureScope;
  affectedBuildings?: string[];

  effectiveFrom: string; // ISO
  effectiveTo: string; // ISO

  authorizedBy: string;
  authorizedTitle: string;
  approvedAt: string;

  communicationId?: string; // Phase 19A announcement cross-ref
  academicCalendarImpacted: boolean;

  status: EmergencyClosureStatus;
  reopeningNotes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 14. BUSINESS CONTINUITY PLANS & RECOVERY TASKS
// ============================================================================

export type ContinuityCriticality = 'MISSION_CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface BusinessContinuityPlan {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;

  functionName: string;
  criticality: ContinuityCriticality;
  ownerEmployeeName: string;
  ownerDepartment: string;

  minimumServiceLevel: string;
  maxTolerableDowntimeHours: number;
  keyDependencies: string[];
  manualFallbackProcedure: string;
  recoveryPriorityOrder: number;
  recoveryContact: string;

  lastTestedDate?: string;
  status: 'ACTIVE' | 'UNDER_REVIEW';
  createdAt: string;
  updatedAt: string;
}

export interface ContinuityRecoveryTask {
  id: string;
  organizationId: string;
  campusId: string;
  functionName: string;
  taskTitle: string;
  assignedTo: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'VERIFIED';
  linkedWorkOrderId?: string;
  completedAt?: string;
  notes?: string;
}

// ============================================================================
// 15. RESPONSE TEAMS
// ============================================================================

export interface ResponseTeamMember {
  employeeId: string;
  name: string;
  title: string;
  phone: string;
  skills: string[];
  isLeader: boolean;
  isBackupLeader: boolean;
}

export interface EmergencyResponseTeam {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  name: string; // e.g. "Primary Incident Response Team"
  teamType:
    | 'INCIDENT_COMMAND'
    | 'FIRE_RESPONSE'
    | 'FIRST_AID_MEDICAL'
    | 'FACILITIES_UTILITY'
    | 'STUDENT_ACCOUNTABILITY'
    | 'REUNIFICATION'
    | 'TRANSPORT_LOGISTICS';
  leaderName: string;
  backupLeaderName: string;
  members: ResponseTeamMember[];
  status: 'ACTIVE' | 'STANDBY' | 'DEPLOYED';
  radioChannel?: string;
  meetingLocation: string;
}

// ============================================================================
// 16. DATA QUALITY & SETTINGS
// ============================================================================

export interface SafetyDataQualityIssue {
  id: string;
  issueType:
    | 'INCIDENT_WITHOUT_COMMANDER'
    | 'ACTIVE_INCIDENT_WITHOUT_PLAN'
    | 'EVACUATION_WITHOUT_ASSEMBLY_POINT'
    | 'EXPIRED_EMERGENCY_PLAN_ACTIVE'
    | 'OVERDUE_SAFETY_INSPECTION'
    | 'OVERDUE_CORRECTIVE_ACTION'
    | 'UNACCOUNTED_HEADCOUNT_DISCREPANCY'
    | 'HAZARD_WITHOUT_OWNER'
    | 'CLOSURE_WITHOUT_AUTHORIZATION';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  entityType: 'INCIDENT' | 'PLAN' | 'EVACUATION' | 'INSPECTION' | 'HAZARD' | 'ACTION';
  entityId: string;
  entityNumber?: string;
  suggestedAction: string;
  detectedAt: string;
  isResolved: boolean;
}

export interface SafetySettings {
  organizationId: string;
  requireCommanderConfirmationForBroadcast: boolean;
  requireDoubleConfirmationForAllClear: boolean;
  autoExpireDrillsDays: number;
  inspectionDueWarningDays: number;
  correctiveActionOverdueDays: number;
  retentionYearsIncidentRecords: number;
  retentionYearsDrillRecords: number;
  defaultTargetEvacuationMinutes: number;
  drillFrequencyDays?: number;
  automatedHeadcountThresholdMinutes?: number;
  lockDownAutoNotifyGates?: boolean;
  updatedAt: string;
  updatedBy: string;
}

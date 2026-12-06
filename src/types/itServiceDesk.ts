/**
 * The Great Garden School OS - IT Service Desk & Digital Operations
 * Phase 19D: IT Helpdesk, Support Tickets, Service Requests, Incidents,
 * Outages, Problem Management, Change Control, Software Licenses,
 * Knowledge Base, SLA Engine, Support Contracts & Service Status.
 */

// ============================================================================
// 1. TICKET TYPES, STATUS, PRIORITY, IMPACT & URGENCY
// ============================================================================

export type ITTicketType =
  | 'INCIDENT'
  | 'SERVICE_REQUEST'
  | 'ACCESS_REQUEST_REFERENCE'
  | 'HARDWARE_SUPPORT'
  | 'SOFTWARE_SUPPORT'
  | 'NETWORK_SUPPORT'
  | 'ACCOUNT_SUPPORT'
  | 'CLASSROOM_TECHNOLOGY'
  | 'PRINTER_SUPPORT'
  | 'AUDIO_VISUAL'
  | 'OTHER';

export type ITTicketStatus =
  | 'NEW'
  | 'TRIAGED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'PENDING_USER'
  | 'PENDING_VENDOR'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELLED'
  | 'REOPENED';

export type ITTicketPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' | 'CRITICAL';

export type ITTicketImpact =
  | 'INDIVIDUAL'
  | 'CLASSROOM'
  | 'DEPARTMENT'
  | 'CAMPUS'
  | 'MULTI_CAMPUS'
  | 'SCHOOL_WIDE';

export type ITTicketUrgency = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';

// ============================================================================
// 2. SLA POLICIES & STATUS
// ============================================================================

export type SLAStatus = 'ON_TRACK' | 'DUE_SOON' | 'OVERDUE' | 'MET' | 'BREACHED' | 'PAUSED';

export interface SLAPauseRecord {
  pausedAt: string; // ISO
  pauseReason: string;
  resumedAt?: string; // ISO
  resumeReason?: string;
}

export interface SLAPolicy {
  id: string;
  name: string;
  priority: ITTicketPriority;
  targetResponseHours: number;
  targetResolutionHours: number;
  businessHoursOnly: boolean;
  appliesToTypes: ITTicketType[];
}

// ============================================================================
// 3. WORK LOGS & TICKET NOTES
// ============================================================================

export interface TicketWorkLog {
  id: string;
  timestamp: string; // ISO
  technicianId: string;
  technicianName: string;
  activity: string;
  durationMinutes: number;
  notes: string;
  partsOrReference?: string;
  attachments?: string[];
}

export interface TicketNote {
  id: string;
  timestamp: string; // ISO
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  isInternal: boolean; // TRUE = internal technician note; FALSE = requester-visible
  attachments?: string[];
}

// ============================================================================
// 4. CANONICAL IT TICKET
// ============================================================================

export interface ITTicket {
  id: string;
  ticketNumber: string; // TGG-IT-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  studentId?: string; // cross-ref when applicable

  department: string;
  type: ITTicketType;
  category: string;
  subcategory: string;
  title: string;
  description: string;

  priority: ITTicketPriority;
  impact: ITTicketImpact;
  urgency: ITTicketUrgency;
  service: string;

  assetId?: string; // Phase 18A SchoolAsset linkage
  assetTag?: string;
  assetName?: string;
  location: string;
  attachments?: string[];

  status: ITTicketStatus;
  assignedTeam?: string;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  assignedVendorName?: string;

  slaPolicyId?: string;
  slaStatus: SLAStatus;
  responseDueAt?: string; // ISO
  respondedAt?: string; // ISO
  resolutionDueAt?: string; // ISO
  resolvedAt?: string; // ISO
  closedAt?: string; // ISO

  pauseHistory?: SLAPauseRecord[];
  notes: TicketNote[];
  workLogs: TicketWorkLog[];

  // Cross-system Integration references
  maintenanceWorkOrderId?: string; // Phase 18C Maintenance linkage
  procurementRequisitionId?: string; // Phase 18B Procurement linkage
  inventoryItemId?: string; // Phase 18A Inventory linkage
  relatedIncidentId?: string; // Linked IT Incident
  relatedProblemId?: string; // Linked IT Problem
  relatedChangeId?: string; // Linked IT Change

  resolutionSummary?: string;
  resolutionCode?: 'SOLVED_PERMANENTLY' | 'WORKAROUND_APPLIED' | 'HARDWARE_REPLACED' | 'SOFTWARE_UPDATED' | 'USER_TRAINING' | 'VENDOR_RESOLVED' | 'DUPLICATE' | 'CANNOT_REPRODUCE';
  rootCauseReference?: string;
  knowledgeArticleId?: string;

  reopenedCount?: number;
  previousResolutionSummary?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. IT SERVICE CATALOG & SERVICE REQUESTS
// ============================================================================

export type ITServiceCategory =
  | 'HARDWARE'
  | 'SOFTWARE'
  | 'NETWORK'
  | 'CLASSROOM_TECH'
  | 'ACCESS_ACCOUNTS'
  | 'PRINTING'
  | 'AUDIO_VISUAL'
  | 'TRAINING_CONSULTATION';

export interface ITServiceCatalogItem {
  id: string;
  serviceCode: string; // e.g. "SRV-LAPTOP"
  title: string;
  description: string;
  category: ITServiceCategory;
  ownerTeam: string;
  campusAvailability: string[]; // ["*"] or campus IDs
  approvalRequired: boolean;
  defaultSlaHours: number;
  requiredFields: Array<{
    name: string;
    label: string;
    type: 'text' | 'number' | 'select' | 'date';
    required: boolean;
    options?: string[];
  }>;
  supportedAudience: Array<'ALL' | 'TEACHERS' | 'STAFF' | 'STUDENTS' | 'PARENTS'>;
  status: 'ACTIVE' | 'DEPRECATED' | 'SEASONAL';
  iconName: string;
}

export type ITServiceRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'REVIEW'
  | 'APPROVED'
  | 'FULFILMENT'
  | 'COMPLETED'
  | 'CLOSED'
  | 'REJECTED'
  | 'CANCELLED';

export interface ITServiceRequest {
  id: string;
  requestNumber: string; // TGG-ISR-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  catalogItemId: string;
  serviceTitle: string;
  category: ITServiceCategory;

  requesterId: string;
  requesterName: string;
  requesterRole: string;
  department: string;

  status: ITServiceRequestStatus;
  urgency: ITTicketUrgency;
  customFieldValues: Record<string, string | number>;
  businessJustification: string;

  approverId?: string;
  approverName?: string;
  approvedAt?: string;
  rejectionReason?: string;

  assignedTeam: string;
  assignedTechnicianName?: string;
  linkedTicketId?: string;
  procurementRequisitionId?: string; // When new purchasing is needed
  schoolAssetId?: string; // Newly allocated asset

  targetCompletionDate?: string;
  completedAt?: string;
  notes?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. IT INCIDENTS & MAJOR INCIDENT MANAGEMENT
// ============================================================================

export type ITIncidentStatus =
  | 'REPORTED'
  | 'ASSESSING'
  | 'ACTIVE'
  | 'MITIGATING'
  | 'MONITORING'
  | 'RESOLVED'
  | 'CLOSED';

export interface IncidentTimelineEvent {
  id: string;
  timestamp: string; // ISO
  authorName: string;
  description: string;
  actionTaken?: string;
  statusChange?: ITIncidentStatus;
}

export interface ITMajorIncidentDetails {
  isMajorIncident: boolean;
  incidentCommander: string;
  technicalLead: string;
  communicationsLead: string;
  conferenceBridgeOrRoom?: string;
  impactedUserCountEstimated: number;
  postIncidentReviewSummary?: string;
  lessonsLearned?: string[];
}

export interface ITIncident {
  id: string;
  incidentNumber: string; // TGG-INC-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  title: string;
  description: string;
  affectedService: string;
  status: ITIncidentStatus;
  severity: 'SEV_1' | 'SEV_2' | 'SEV_3' | 'SEV_4';
  impact: ITTicketImpact;

  location?: string;
  assetId?: string;
  networkSegment?: string;
  vendorName?: string;

  reportedBy: string;
  reportedAt: string;
  resolvedAt?: string;
  closedAt?: string;

  majorIncidentDetails?: ITMajorIncidentDetails;
  timeline: IncidentTimelineEvent[];

  linkedTicketIds: string[];
  maintenanceWorkOrderId?: string;
  communicationNoticeId?: string; // Phase 19A emergency or operational broadcast
  safetyIncidentReferenceId?: string; // Phase 19C safety cross-ref if emergency

  resolutionNotes?: string;
  workaroundApplied?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. IT OUTAGES & PLANNED MAINTENANCE WINDOWS
// ============================================================================

export type ITOutageStatus = 'PLANNED' | 'ACTIVE' | 'MONITORING' | 'RESOLVED' | 'CANCELLED';

export interface ITOutage {
  id: string;
  outageNumber: string; // TGG-OUT-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  service: string;
  affectedZones: string[];
  status: ITOutageStatus;
  causeCategory: 'NETWORK_FIBER' | 'HARDWARE_FAILURE' | 'SOFTWARE_CRASH' | 'POWER_UPS' | 'ISP_CARRIER' | 'CYBER_SECURITY' | 'SCHEDULED_MAINTENANCE' | 'HUMAN_ERROR';

  startTime: string; // ISO
  estimatedRestoration: string; // ISO
  actualRestoration?: string; // ISO

  publicSummary: string;
  technicalDetails?: string;

  incidentReferenceId?: string;
  communicationReferenceId?: string;
  changeReferenceId?: string;

  isPlannedMaintenance: boolean;
  maintenanceOwner?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 8. PROBLEM MANAGEMENT & INCIDENT LINKING
// ============================================================================

export type ITProblemStatus =
  | 'OPEN'
  | 'INVESTIGATING'
  | 'KNOWN_ERROR'
  | 'FIX_PLANNED'
  | 'RESOLVED'
  | 'CLOSED';

export interface ITProblem {
  id: string;
  problemNumber: string; // TGG-PBL-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  title: string;
  symptoms: string;
  affectedService: string;
  ownerName: string;
  status: ITProblemStatus;

  relatedIncidentIds: string[];
  relatedTicketIds: string[];

  knownCause?: string;
  workaround?: string;
  rootCause?: string;
  correctiveAction?: string;
  linkedChangeId?: string;

  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 9. CHANGE MANAGEMENT & ROLLBACK
// ============================================================================

export type ITChangeStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'REVIEW'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'IMPLEMENTING'
  | 'VALIDATING'
  | 'COMPLETED'
  | 'FAILED'
  | 'ROLLED_BACK'
  | 'CANCELLED';

export type ITChangeRisk = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ITChangeApproval {
  role: 'TECHNICAL_REVIEWER' | 'BUSINESS_OWNER' | 'CHANGE_MANAGER';
  approverName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedAt?: string;
  comments?: string;
}

export interface ITChangeRequest {
  id: string;
  changeNumber: string; // TGG-CHG-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  title: string;
  description: string;
  reasonForChange: string;
  affectedServices: string[];
  risk: ITChangeRisk;
  status: ITChangeStatus;

  requesterName: string;
  implementationLead: string;
  plannedStartTime: string; // ISO
  plannedEndTime: string; // ISO
  actualStartTime?: string;
  actualEndTime?: string;

  implementationSteps: string[];
  validationChecklist: string[];

  // Rollback specification
  rollbackPlan: string;
  rollbackOwner: string;
  rollbackConditions: string;

  approvals: ITChangeApproval[];
  linkedProblemId?: string;
  outageRequired: boolean;
  linkedOutageId?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 10. SOFTWARE PRODUCTS & LICENSES
// ============================================================================

export type SoftwareLicenseModel =
  | 'PER_DEVICE'
  | 'PER_USER'
  | 'SUBSCRIPTION'
  | 'SITE_LICENSE'
  | 'CONCURRENT'
  | 'ACADEMIC'
  | 'OTHER';

export interface SoftwareProduct {
  id: string;
  name: string;
  publisher: string;
  category: 'PRODUCTIVITY' | 'SECURITY' | 'CREATIVE' | 'STEM_LEARNING' | 'ADMINISTRATION' | 'OPERATING_SYSTEM';
  licenseModel: SoftwareLicenseModel;
  version: string;
  vendorName: string;
  status: 'ACTIVE' | 'EVALUATION' | 'PHASE_OUT' | 'UNAPPROVED';
  notes?: string;
}

export interface SoftwareLicenseAssignment {
  id: string;
  assignedType: 'EMPLOYEE' | 'TEACHER' | 'STUDENT' | 'ASSET' | 'DEPARTMENT';
  assignedEntityId: string;
  assignedEntityName: string;
  assignedDate: string;
  releasedDate?: string;
  status: 'ACTIVE' | 'RELEASED';
}

export interface SoftwareLicense {
  id: string;
  licenseNumber: string; // TGG-LIC-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  softwareProductId: string;
  softwareProductName: string;
  publisher: string;
  vendorName: string;

  purchaseReference?: string;
  procurementReference?: string; // Phase 18B PO reference

  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  renewalDate?: string;

  quantityPurchased: number;
  quantityAssigned: number;
  quantityAvailable: number;

  assignments: SoftwareLicenseAssignment[];
  costReference?: string;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'CANCELLED';

  createdAt: string;
  updatedAt: string;
}

export interface SoftwareRequest {
  id: string;
  requestNumber: string;
  requesterName: string;
  requesterRole: string;
  softwareName: string;
  version?: string;
  businessJustification: string;
  academicPurpose: string;
  estimatedUsers: number;
  status: 'REQUESTED' | 'REVIEW' | 'SECURITY_REVIEW' | 'APPROVED' | 'PROCUREMENT' | 'DEPLOYMENT' | 'COMPLETED' | 'REJECTED';
  securityReviewApproved: boolean;
  assignedReviewer?: string;
  createdAt: string;
}

// ============================================================================
// 11. IT KNOWLEDGE BASE
// ============================================================================

export type ITKnowledgeArticleStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';

export type ITKnowledgeAudience = 'ALL' | 'STAFF' | 'TEACHERS' | 'STUDENTS' | 'IT_ONLY';

export interface ITKnowledgeArticle {
  id: string;
  articleNumber: string; // e.g. "KB-1001"
  title: string;
  category: 'WIFI_NETWORK' | 'PRINTING' | 'PROJECTORS_AV' | 'SOFTWARE_APPS' | 'PORTAL_ACCESS' | 'HARDWARE' | 'SECURITY_TIPS';
  content: string;
  steps: string[];
  audience: ITKnowledgeAudience;
  authorName: string;
  reviewerName?: string;
  version: number;
  status: ITKnowledgeArticleStatus;
  viewCount: number;
  helpfulVotes: number;
  lastReviewedDate: string;
  attachments?: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 12. SERVICE STATUS BOARD
// ============================================================================

export type ITServiceSystemStatus = 'OPERATIONAL' | 'DEGRADED' | 'PARTIAL_OUTAGE' | 'OUTAGE' | 'MAINTENANCE';

export interface ITServiceStatus {
  id: string;
  serviceKey:
    | 'internet'
    | 'wifi'
    | 'student_portal'
    | 'teacher_portal'
    | 'parent_portal'
    | 'email'
    | 'learning_platform'
    | 'attendance_system'
    | 'finance_system'
    | 'library_system'
    | 'transport_system'
    | 'communication_system';
  serviceName: string;
  category: 'CORE_NETWORK' | 'COMMUNICATION' | 'ACADEMIC_PORTALS' | 'CAMPUS_OPERATIONS';
  status: ITServiceSystemStatus;
  lastUpdated: string;
  estimatedRestoration?: string;
  activeIncidentNumber?: string;
  message: string;
}

// ============================================================================
// 13. IT SUPPORT CONTRACTS & VENDORS
// ============================================================================

export type ITSupportContractStatus = 'DRAFT' | 'ACTIVE' | 'EXPIRING' | 'EXPIRED' | 'CANCELLED';

export interface ITSupportContract {
  id: string;
  contractNumber: string; // e.g. "TGG-CNT-2026-0001"
  organizationId: string;
  campusId: string;
  vendorName: string;
  serviceCategory: string; // e.g. "Managed Fiber Internet", "Printer Fleet AMC"
  startDate: string;
  endDate: string;
  slaCommitment: string; // e.g. "99.9% Uptime, 2-Hour Response"
  supportHours: string; // e.g. "24/7/365" or "Mon-Fri 08:00 - 18:00"
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  renewalNoticeDays: number;
  status: ITSupportContractStatus;
}

// ============================================================================
// 14. TECHNICIAN TEAMS & SETTINGS
// ============================================================================

export interface ITTechnician {
  id: string;
  employeeId: string;
  fullName: string;
  role: string;
  email: string;
  phone: string;
  teamId: string;
  teamName: string;
  skills: string[];
  activeTicketsCount: number;
  isAvailable: boolean;
}

export interface ITTechnicianTeam {
  id: string;
  name: string; // e.g. "Help Desk", "Network & Systems", "Classroom AV"
  leadEmployeeName: string;
  memberCount: number;
  primaryResponsibilities: string[];
}

export interface ITServiceDeskSettings {
  organizationId: string;
  defaultSlaPolicyId: string;
  autoTriageEnabled: boolean;
  allowRequesterReopen: boolean;
  reopenWindowDays: number;
  retentionTicketRecordsYears: number;
  retentionIncidentRecordsYears: number;
  retentionOutageRecordsYears: number;
  retentionChangeRecordsYears: number;
  licenseExpiryNoticeDays: number[];
  requireRollbackPlanForChanges: boolean;
  allowParentTicketCreation: boolean;
  updatedAt: string;
  updatedBy: string;
}

// ============================================================================
// 15. DATA QUALITY & REPORTS
// ============================================================================

export interface ITDataQualityIssue {
  id: string;
  issueType:
    | 'TICKET_WITHOUT_ORG'
    | 'TICKET_WITHOUT_CAMPUS'
    | 'TICKET_WITHOUT_REQUESTER'
    | 'UNASSIGNED_OVERDUE_TICKET'
    | 'CLOSED_TICKET_WITHOUT_RESOLUTION'
    | 'DUPLICATE_ACTIVE_INCIDENT'
    | 'OUTAGE_WITHOUT_SERVICE'
    | 'LICENSE_QUANTITY_INCONSISTENCY'
    | 'EXPIRED_LICENSE_ACTIVE'
    | 'CHANGE_WITHOUT_ROLLBACK_PLAN'
    | 'INVALID_SLA_CONFIG'
    | 'ORPHANED_ASSET_REFERENCE';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  entityType: 'TICKET' | 'INCIDENT' | 'OUTAGE' | 'CHANGE' | 'LICENSE';
  entityId: string;
  entityNumber?: string;
  suggestedAction: string;
  detectedAt: string;
  isResolved: boolean;
}

export interface ITReportMetadata {
  id: string;
  code: string;
  title: string;
  category: 'TICKETS' | 'INCIDENTS_OUTAGES' | 'SLA' | 'PROBLEMS_CHANGES' | 'LICENSES_ASSETS' | 'OPERATIONS';
  description: string;
}

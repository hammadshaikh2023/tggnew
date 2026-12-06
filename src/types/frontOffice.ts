/**
 * The Great Garden School OS - Front Office & Visitor Management Types
 * Phase 19B: Institutional front office, reception operations, appointments,
 * visitor passes, check-in/out, badges, student pickups, early release,
 * gate entry logs, deliveries, and data quality.
 */

import { RoleType } from './auth';

// ============================================================================
// 1. VISITOR TYPES & PROFILES
// ============================================================================

export type VisitorType =
  | 'PARENT_GUARDIAN'
  | 'VENDOR'
  | 'CONTRACTOR'
  | 'SUPPLIER'
  | 'OFFICIAL_GUEST'
  | 'PROSPECTIVE_PARENT'
  | 'ALUMNI'
  | 'SERVICE_PROVIDER'
  | 'DELIVERY'
  | 'OTHER';

export type IdVerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'EXEMPT';

export interface VisitorProfile {
  id: string; // Internal UUID
  visitorNumber: string; // TGG-VST-YYYY-NNNNNN
  organizationId: string;
  visitorType: VisitorType;
  fullName: string;
  organizationOrCompany?: string;
  designation?: string;
  phone: string;
  email?: string;
  identificationRef?: string; // e.g. "ID-Ending-4921"
  idVerificationStatus: IdVerificationStatus;
  photoUrl?: string;
  notes?: string;
  status: 'ACTIVE' | 'FLAGGED' | 'INACTIVE';

  // Canonical Identity Linking (Zero Duplication)
  parentProfileId?: string;
  guardianId?: string;
  employeeId?: string;
  studentId?: string;
  vendorId?: string;

  totalVisitsCount: number;
  lastVisitDate?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 2. VISITOR APPOINTMENTS
// ============================================================================

export type AppointmentStatus =
  | 'DRAFT'
  | 'REQUESTED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'
  | 'EXPIRED';

export type AppointmentApprovalRequirement = 'NONE' | 'HOST_APPROVAL' | 'ADMIN_APPROVAL';

export interface VisitorAppointment {
  id: string;
  appointmentNumber: string; // TGG-VAP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  // Visitor
  visitorId: string;
  visitorNumber: string;
  visitorName: string;
  visitorType: VisitorType;
  visitorPhone: string;
  visitorEmail?: string;
  visitorOrganization?: string;

  // Host Employee
  hostEmployeeId: string;
  hostEmployeeName: string;
  hostDepartment: string;
  hostEmail?: string;

  // Optional Context Linking
  studentContextId?: string;
  studentContextName?: string;
  vendorId?: string;
  workOrderId?: string;

  // Location & Schedule
  building?: string;
  room?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  purpose: string;
  notes?: string;
  expectedAttendeesCount: number;

  // Security & Approval
  approvalRequirement: AppointmentApprovalRequirement;
  status: AppointmentStatus;
  approvedBy?: string;
  approvedAt?: string;
  cancellationReason?: string;

  // Secure Pre-registration QR Token (opaque hash)
  qrToken?: string;
  qrTokenExpiresAt?: string;

  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 3. VISITOR CHECK-IN & ON-CAMPUS PRESENCE
// ============================================================================

export type CheckInStatus = 'CHECKED_IN' | 'ON_CAMPUS' | 'CHECKED_OUT' | 'CANCELLED';

export interface VisitorCheckIn {
  id: string;
  checkInNumber: string; // TGG-VIN-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  visitorId: string;
  visitorNumber: string;
  visitorName: string;
  visitorType: VisitorType;
  organizationOrCompany?: string;

  appointmentId?: string;
  appointmentNumber?: string;

  entryGateId: string;
  entryGateName: string;
  checkInTime: string; // ISO timestamp
  checkOutTime?: string; // ISO timestamp
  durationMinutes?: number;

  frontDeskOfficerId: string;
  frontDeskOfficerName: string;
  idVerificationState: IdVerificationStatus;

  badgeNumber?: string;
  badgeId?: string;

  purpose: string;
  vehiclePlate?: string;
  vehicleModel?: string;

  escortRequired: boolean;
  escortEmployeeId?: string;
  escortEmployeeName?: string;

  allowedZones: string[];
  notes?: string;
  status: CheckInStatus;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 4. VISITOR BADGES
// ============================================================================

export type BadgeStatus = 'ISSUED' | 'ACTIVE' | 'EXPIRED' | 'RETURNED' | 'REVOKED' | 'LOST';
export type BadgeType = 'STANDARD' | 'CONTRACTOR' | 'OFFICIAL_GUEST' | 'PARENT';

export interface VisitorBadge {
  id: string;
  badgeNumber: string; // e.g. "BDG-0142"
  organizationId: string;
  campusId: string;
  campusName: string;

  visitorId: string;
  visitorName: string;
  visitorType: VisitorType;
  organizationOrCompany?: string;
  badgeType: BadgeType;

  hostName: string;
  purpose: string;
  allowedZones: string[];
  escortRequired: boolean;

  qrToken: string; // Opaque token: TGG-VPASS:<hash>
  issueTime: string;
  expiryTime: string;
  returnTime?: string;
  status: BadgeStatus;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. STUDENT PICKUP & EARLY RELEASE
// ============================================================================

export type PickupAuthorizationStatus = 'PENDING' | 'APPROVED' | 'ACTIVE' | 'EXPIRED' | 'REVOKED';

export interface StudentPickupAuthorization {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  gradeClass: string;

  authorizedPersonName: string;
  relationship: string;
  phone: string;
  email?: string;
  guardianId?: string; // Canonical Guardian reference if exists

  idVerificationRequirement: 'GOVERNMENT_ID' | 'PARENT_CONFIRMATION' | 'TRUSTED_ON_FILE';
  effectiveDate: string;
  expiryDate?: string;
  pickupTimeWindow?: string;
  notes?: string;
  status: PickupAuthorizationStatus;
  createdAt: string;
  updatedAt: string;
}

export type ReleaseRequestStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'READY_FOR_PICKUP'
  | 'RELEASED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED';

export type EarlyReleaseReasonCategory =
  | 'MEDICAL'
  | 'FAMILY_EMERGENCY'
  | 'OFFICIAL_APPOINTMENT'
  | 'AUTHORIZED_ACTIVITY'
  | 'TRANSPORT_CHANGE'
  | 'OTHER';

export interface StudentReleaseRequest {
  id: string;
  releaseNumber: string; // TGG-REL-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  studentId: string;
  studentName: string;
  gradeClass: string;

  requestingGuardianId: string;
  requestingGuardianName: string;

  pickupPersonName: string;
  pickupPersonRelationship: string;
  pickupPersonPhone: string;
  pickupPersonIdVerified: boolean;

  requestedTime: string; // ISO date-time
  reasonCategory: EarlyReleaseReasonCategory;
  reasonDetails?: string; // Sensitive detail restricted to authorized staff

  approvedBy?: string;
  approvedAt?: string;

  releaseOfficerId?: string;
  releaseOfficerName?: string;
  releaseTime?: string; // When student physically departs gate
  gateId?: string;
  gateName?: string;

  status: ReleaseRequestStatus;
  qrToken?: string; // Opaque short-lived QR token
  qrTokenExpiresAt?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. GATES & OPERATIONAL ENTRY/EXIT LOGS
// ============================================================================

export type GateType = 'MAIN' | 'STUDENT' | 'STAFF' | 'SERVICE' | 'DELIVERY' | 'EMERGENCY';
export type GateOperationalStatus = 'OPEN' | 'RESTRICTED' | 'CLOSED';

export interface CampusGate {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  name: string;
  gateType: GateType;
  location: string;
  operationalHours: string;
  status: GateOperationalStatus;
  assignedOfficerName?: string;
}

export type GateDirection = 'ENTRY' | 'EXIT';

export interface GateEntryLog {
  id: string;
  organizationId: string;
  campusId: string;
  timestamp: string; // ISO timestamp
  gateId: string;
  gateName: string;
  officerId: string;
  officerName: string;

  entityType: 'VISITOR' | 'STUDENT_RELEASE' | 'STAFF' | 'VENDOR' | 'DELIVERY' | 'OFFICIAL_GUEST';
  entityId: string;
  entityName: string;
  direction: GateDirection;
  referenceNumber: string; // checkInNumber, releaseNumber, or badgeNumber
  vehiclePlate?: string;
  notes?: string;
}

// ============================================================================
// 7. DELIVERIES RECEPTION LOG
// ============================================================================

export type DeliveryStatus = 'ARRIVED' | 'INSPECTION' | 'ACCEPTED' | 'REJECTED' | 'DEPARTED';

export interface DeliveryVisit {
  id: string;
  deliveryNumber: string; // TGG-DEL-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;

  supplierOrVendor: string;
  courierCompany?: string;
  trackingNumber?: string;
  poReferenceNumber?: string; // Cross-ref to Procurement Phase 18B
  goodsCategory: string;
  receivingBay: string;

  arrivalTime: string;
  exitTime?: string;

  receiverEmployeeId: string;
  receiverEmployeeName: string;
  packageCount: number;
  notes?: string;
  status: DeliveryStatus;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 8. FRONT OFFICE TASKS
// ============================================================================

export type ReceptionTaskCategory =
  | 'VISITOR_EXPECTED'
  | 'CALL_HOST'
  | 'BADGE_ISSUE'
  | 'STUDENT_RELEASE_VERIFICATION'
  | 'DOCUMENT_COLLECTION'
  | 'APPOINTMENT_FOLLOWUP'
  | 'VISITOR_CHECKOUT_REMINDER';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface ReceptionTask {
  id: string;
  taskNumber: string; // TGG-TSK-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  title: string;
  description: string;
  category: ReceptionTaskCategory;
  priority: TaskPriority;

  assignedToUserId?: string;
  assignedToUserName?: string;
  dueDate: string; // ISO date or date-time

  status: TaskStatus;
  completedAt?: string;
  completedBy?: string;
  relatedEntityRef?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 9. ACCESS ZONES & SETTINGS
// ============================================================================

export interface AccessZone {
  id: string;
  organizationId: string;
  campusId: string;
  code: string;
  name: string;
  description: string;
  securityLevel: 'PUBLIC' | 'ESCORT_REQUIRED' | 'STAFF_ONLY' | 'RESTRICTED';
  isControlled: boolean;
}

export interface FrontOfficeSettings {
  organizationId: string;
  defaultBadgeExpiryHours: number;
  requireIdVerificationForContractors: boolean;
  requireHostApprovalForOfficialGuests: boolean;
  allowParentSelfPreRegistration: boolean;
  earlyReleaseCutoffTime: string; // e.g. "14:30"
  enableAutomaticHostNotifications: boolean;
  enableAutomaticParentReleaseSms: boolean;
  allowedPurposeCategories: string[];
  maxDailyVisitorsPerHost: number;
  qrTokenValidityMinutes: number;
  updatedAt: string;
  updatedBy: string;
}

// ============================================================================
// 10. FRONT OFFICE DATA QUALITY
// ============================================================================

export interface FrontOfficeDataQualityIssue {
  id: string;
  issueType:
    | 'ORPHAN_CHECKIN'
    | 'DUPLICATE_ACTIVE_CHECKIN'
    | 'BADGE_ACTIVE_AFTER_CHECKOUT'
    | 'EXPIRED_QR_TOKEN_ACTIVE'
    | 'MISSING_AUTHORIZATION'
    | 'CHECKOUT_WITHOUT_CHECKIN'
    | 'EXPIRED_PICKUP_AUTHORIZATION_ACTIVE'
    | 'GATE_LOG_WITHOUT_OFFICER';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  entityType: 'VISITOR' | 'APPOINTMENT' | 'CHECK_IN' | 'BADGE' | 'RELEASE' | 'GATE_LOG';
  entityId: string;
  entityNumber?: string;
  suggestedAction: string;
  detectedAt: string;
  isResolved: boolean;
}

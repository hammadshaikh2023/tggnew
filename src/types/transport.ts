/**
 * The Great Garden School OS - Phase 13A Complete Transport Foundation Types
 * Multi-tenant, campus-isolated domain models for:
 * Routes, Stops, Vehicles, Drivers, Attendants, Assignments, Schedules,
 * Inspections, Documents, Conflicts, Readiness, and Transport Settings.
 */

export type RouteDirection = 'PICKUP' | 'DROPOFF' | 'ROUND_TRIP';

export type RouteStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'CLOSED' | 'ARCHIVED';

export type StopStatus = 'ACTIVE' | 'SUSPENDED' | 'CLOSED' | 'ARCHIVED';

export type VehicleOperationalStatus =
  | 'AVAILABLE'
  | 'ASSIGNED'
  | 'IN_SERVICE'
  | 'UNDER_MAINTENANCE'
  | 'UNDER_INSPECTION'
  | 'OUT_OF_SERVICE'
  | 'RETIRED'
  | 'ARCHIVED';

export type DriverStatus =
  | 'ACTIVE'
  | 'ON_LEAVE'
  | 'SUSPENDED'
  | 'UNAVAILABLE'
  | 'INACTIVE'
  | 'ARCHIVED';

export type DriverEligibilityStatus = 'ELIGIBLE' | 'NOT_ELIGIBLE' | 'PROVISIONAL';

export type AttendantStatus =
  | 'ACTIVE'
  | 'ON_LEAVE'
  | 'UNAVAILABLE'
  | 'INACTIVE'
  | 'ARCHIVED';

export type OperatingDay =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type VehicleDocumentType =
  | 'registration'
  | 'insurance'
  | 'inspection'
  | 'fitness_certificate'
  | 'permit'
  | 'tax_token'
  | 'other';

export type DriverDocumentType =
  | 'driving_license'
  | 'identity_verification'
  | 'medical_fitness'
  | 'background_check'
  | 'training_certificate'
  | 'drug_test'
  | 'other';

export type InspectionResult = 'PASS' | 'PASS_WITH_NOTES' | 'FAIL' | 'REQUIRES_REVIEW';

export type AccessibilityFeature =
  | 'wheelchair_lift'
  | 'special_seating'
  | 'child_safety_harness'
  | 'first_aid_kit'
  | 'fire_extinguisher'
  | 'seat_belts'
  | 'emergency_exit_door'
  | 'emergency_exit_buzzer'
  | 'cctv_surveillance';

export type DriverLicenseCategory =
  | 'heavy_transport'
  | 'commercial_passenger'
  | 'light_vehicle'
  | 'bus_endorsement';

export type TransportConflictType =
  | 'VEHICLE_CONFLICT'
  | 'DRIVER_CONFLICT'
  | 'ATTENDANT_CONFLICT'
  | 'DOCUMENT_EXPIRY'
  | 'INSPECTION_ISSUE'
  | 'ROUTE_CONFLICT'
  | 'CALENDAR_CONFLICT'
  | 'ELIGIBILITY_CONFLICT'
  | 'STUDENT_DUPLICATE_ASSIGNMENT'
  | 'CAPACITY_EXCEEDED'
  | 'CAMPUS_MISMATCH'
  | 'ENROLLMENT_INVALID'
  | 'EFFECTIVE_DATE_CONFLICT'
  | 'VEHICLE_CAPACITY_CONFLICT'
  | 'RUN_UNAVAILABLE'
  | 'STOP_INACTIVE'
  | 'ROUTE_INACTIVE'
  | 'DRIVER_ASSIGNMENT_CONFLICT';

export type ConflictSeverity = 'ERROR' | 'WARNING' | 'INFO';

/**
 * Transport Settings per Organization / Campus
 */
export interface TransportSettings {
  id: string;
  organizationId: string;
  campusId: string;
  operatingDays: OperatingDay[];
  defaultPickupBufferMinutes: number;
  defaultDropoffBufferMinutes: number;
  maxVehicleAgeYears: number;
  mandatoryInspectionFrequencyDays: number;
  documentExpiryWarningThresholdDays: number[]; // e.g. [60, 30, 7]
  routeCodePrefix: string;
  stopCodePrefix: string;
  vehicleFleetPrefix: string;
  driverCodePrefix: string;
  requireAttendantOnBoard: boolean;
  requireAttendantForPrimaryStudents: boolean;
  studentCapacitySafetyThresholdPercent: number; // e.g. 90%
  driverRestIntervalMinutes: number;
  emergencyContacts: { role: string; name: string; phone: string; email?: string }[];
  allowOverlappingVehicleAssignments: boolean;
  allowOverlappingDriverAssignments: boolean;
  updatedAt: string;
  updatedBy: string;
}

/**
 * Transport Stop
 */
export interface TransportStop {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  stopCode: string;
  name: string;
  address: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
  pickupEnabled: boolean;
  dropoffEnabled: boolean;
  status: StopStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Stop sequence inside a specific route
 */
export interface RouteStopSequence {
  stopId: string;
  stopCode: string;
  stopName: string;
  address: string;
  sequenceOrder: number;
  estimatedMinutesFromStart: number;
  morningPickupTime?: string;
  afternoonDropoffTime?: string;
  pickupEnabled: boolean;
  dropoffEnabled: boolean;
  notes?: string;
  latitude?: number;
  longitude?: number;
}

/**
 * Route Versioning History
 */
export interface RouteVersion {
  version: number;
  effectiveFrom: string;
  effectiveUntil?: string;
  changedBy: string;
  changedByName: string;
  changeSummary: string;
  stops: RouteStopSequence[];
  direction: RouteDirection;
  operatingDays: OperatingDay[];
  defaultVehicleId?: string;
  defaultDriverId?: string;
  defaultAttendantId?: string;
  createdAt: string;
}

/**
 * Canonical Transport Route
 */
export interface TransportRoute {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId?: string;
  routeCode: string;
  routeName: string;
  description?: string;
  direction: RouteDirection;
  status: RouteStatus;
  operatingDays: OperatingDay[];
  currentVersion: number;
  versions: RouteVersion[];
  stops: RouteStopSequence[];
  defaultVehicleId?: string;
  defaultDriverId?: string;
  defaultAttendantId?: string;
  notes?: string;
  effectiveFrom: string;
  effectiveUntil?: string;
  suspensionReason?: string;
  closureReason?: string;
  createdBy: string;
  createdByName: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Configurable Vehicle Types
 */
export interface VehicleType {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  description: string;
  defaultPhysicalCapacity: number;
  defaultOperationalCapacity: number;
  safetyNotes?: string;
  status: 'ACTIVE' | 'INACTIVE';
}

/**
 * Vehicle Document Record
 */
export interface VehicleDocument {
  id: string;
  vehicleId: string;
  documentType: VehicleDocumentType;
  documentNumber: string;
  issuingAuthority?: string;
  issueDate: string;
  expiryDate: string;
  fileName: string;
  fileSize: number;
  fileReference?: string;
  status: 'valid' | 'expiring_soon' | 'expired' | 'under_review';
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
  notes?: string;
}

/**
 * Vehicle Inspection Record
 */
export interface VehicleInspection {
  id: string;
  vehicleId: string;
  inspectionDate: string;
  inspectorName: string;
  inspectorOrganization?: string;
  inspectionType:
    | 'routine_quarterly'
    | 'annual_fitness'
    | 'pre_trip_audit'
    | 'post_repair'
    | 'surprise_check';
  result: InspectionResult;
  checklist: {
    item: string;
    category: string;
    passed: boolean;
    remarks?: string;
  }[];
  odometerKm?: number;
  notes?: string;
  nextDueDate: string;
  attachments?: { name: string; url: string }[];
  status: 'completed' | 'scheduled' | 'cancelled';
  conductedBy: string;
  createdAt: string;
}

/**
 * Canonical Transport Vehicle
 */
export interface TransportVehicle {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  vehicleTypeId: string;
  vehicleTypeName: string;
  fleetNumber: string;
  registrationNumber: string;
  make: string;
  model: string;
  year: number;
  color: string;
  seatingCapacity: number;
  standingCapacity: number;
  operationalCapacity: number;
  totalCapacity?: number;
  accessibilityFeatures: (
    | 'wheelchair_lift'
    | 'special_seating'
    | 'child_safety_harness'
    | 'first_aid_kit'
    | 'fire_extinguisher'
    | 'seat_belts'
    | 'emergency_exit_door'
  )[];
  acAvailable: boolean;
  gpsDeviceInstalled: boolean;
  speedGovernorInstalled: boolean;
  status: VehicleOperationalStatus;
  ownershipType: 'school_owned' | 'contracted' | 'leased';
  operatorCompanyName?: string;
  insuranceExpiryDate: string;
  registrationExpiryDate: string;
  lastInspectionDate?: string;
  nextInspectionDueDate: string;
  currentAssignedRouteId?: string;
  notes?: string;
  documents: VehicleDocument[];
  inspections: VehicleInspection[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Driver Document Record
 */
export interface DriverDocument {
  id: string;
  driverId: string;
  documentType: DriverDocumentType;
  documentNumber: string;
  issuingAuthority?: string;
  issueDate: string;
  expiryDate: string;
  fileName: string;
  fileSize: number;
  fileReference?: string;
  status: 'valid' | 'expiring_soon' | 'expired' | 'under_review';
  verifiedBy?: string;
  verifiedAt?: string;
  uploadedAt: string;
}

/**
 * Driver Profile (reusing StaffProfile identity)
 */
export interface TransportDriverProfile {
  id: string;
  staffId: string;
  employeeCode: string;
  fullName: string;
  avatarUrl?: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  driverCode: string;
  licenseNumberMasked: string; // Masked for privacy
  licenseNumberEncrypted?: string;
  licenseCategory:
    | 'heavy_transport'
    | 'commercial_passenger'
    | 'light_vehicle'
    | 'bus_endorsement';
  licenseIssueDate: string;
  licenseExpiryDate: string;
  yearsExperience: number;
  phone: string;
  emergencyContact: {
    name: string;
    relation: string;
    phone: string;
  };
  status: DriverStatus;
  eligibilityStatus: DriverEligibilityStatus;
  eligibilityChecklist: {
    licenseValid: boolean;
    medicalFitnessValid: boolean;
    backgroundCheckCleared: boolean;
    defensiveDrivingCertified: boolean;
    schoolAuthorizationApproved: boolean;
  };
  currentAssignedRouteId?: string;
  notes?: string;
  documents: DriverDocument[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Transport Attendant / Helper Profile (reusing StaffProfile identity)
 */
export interface TransportAttendantProfile {
  id: string;
  staffId: string;
  employeeCode: string;
  fullName: string;
  avatarUrl?: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  attendantCode: string;
  phone: string;
  firstAidCertified: boolean;
  childSafetyTrained: boolean;
  status: AttendantStatus;
  currentAssignedRouteId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Time-bounded Driver / Vehicle / Attendant Assignment
 */
export interface TransportAssignment {
  id: string;
  organizationId: string;
  campusId: string;
  routeId: string;
  routeCode: string;
  vehicleId: string;
  fleetNumber: string;
  driverId: string;
  driverName: string;
  attendantId?: string;
  attendantName?: string;
  effectiveFrom: string;
  effectiveUntil?: string;
  status: 'active' | 'scheduled' | 'superseded' | 'cancelled';
  assignedBy: string;
  assignedByName: string;
  assignedAt: string;
}

/**
 * Planned Operational Route Schedule
 */
export interface TransportRouteSchedule {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId?: string;
  routeId: string;
  routeCode: string;
  scheduleName: string;
  runType:
    | 'morning_pickup'
    | 'afternoon_dropoff'
    | 'midday_kindergarten'
    | 'extracurricular_late'
    | 'special_event';
  direction: RouteDirection;
  operatingDays: OperatingDay[];
  departureTime: string;
  estimatedArrivalTime: string;
  estimatedDurationMinutes: number;
  vehicleId: string;
  fleetNumber: string;
  driverId: string;
  driverName: string;
  attendantId?: string;
  attendantName?: string;
  effectiveFrom: string;
  effectiveUntil?: string;
  status: 'draft' | 'published' | 'suspended' | 'archived';
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Route Readiness Evaluation Result
 */
export interface RouteReadiness {
  routeId: string;
  isReady: boolean;
  checklist: {
    hasStops: boolean;
    stopsCount: number;
    hasOperatingDays: boolean;
    hasAssignedVehicle: boolean;
    vehicleStatusValid: boolean;
    vehicleDocumentsValid: boolean;
    hasAssignedDriver: boolean;
    driverStatusValid: boolean;
    driverEligible: boolean;
    driverLicenseValid: boolean;
    attendantAssignedIfRequired: boolean;
    noBlockingConflicts: boolean;
  };
  blockingIssues: string[];
  warnings: string[];
}

/**
 * Conflict Center Record
 */
export interface TransportConflict {
  id: string;
  organizationId: string;
  campusId: string;
  type: TransportConflictType;
  severity: ConflictSeverity;
  title: string;
  description: string;
  entityType: 'route' | 'vehicle' | 'driver' | 'attendant' | 'schedule' | 'stop';
  entityId: string;
  entityName: string;
  relatedEntityId?: string;
  relatedEntityName?: string;
  suggestedResolution: string;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNotes?: string;
  createdAt: string;
}

/**
 * Dashboard Executive Metrics
 */
export interface TransportDashboardMetrics {
  totalRoutes: number;
  activeRoutes: number;
  totalStops: number;
  totalVehicles: number;
  activeVehicles: number;
  availableVehicles: number;
  vehiclesUnderInspection: number;
  vehiclesUnderMaintenance: number;
  totalDrivers: number;
  activeDrivers: number;
  availableDrivers: number;
  ineligibleDrivers: number;
  totalAttendants: number;
  activeAttendants: number;
  schedulingConflictsCount: number;
  expiringVehicleDocumentsCount: number;
  expiringDriverDocumentsCount: number;
  routesAwaitingActivationCount: number;
  totalOperationalCapacity: number;
  // Phase 13B Student Metrics
  totalTransportStudents: number;
  activeAllocations: number;
  pendingRequests: number;
  studentsWithoutStop: number;
  studentsWithoutRoute: number;
  capacityWarningsCount: number;
  overallocatedRoutesCount: number;
  upcomingChangesCount: number;
  withdrawnStudentsCount: number;
}

// ==========================================
// PHASE 13B: STUDENT TRANSPORT ALLOCATION MODELS
// ==========================================

export type TransportPlanType =
  | 'FULL_ROUND_TRIP'
  | 'PICKUP_ONLY'
  | 'DROPOFF_ONLY'
  | 'CUSTOM';

export type StudentTransportPlanStatus =
  | 'REQUESTED'
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'TEMPORARY'
  | 'WITHDRAWAL_REQUESTED'
  | 'WITHDRAWN'
  | 'EXPIRED'
  | 'ARCHIVED';

/**
 * Historical snapshot of a Student Transport Plan Version
 */
export interface StudentTransportPlanVersion {
  version: number;
  effectiveFrom: string;
  effectiveUntil?: string;
  transportType: TransportPlanType;
  pickupRouteId?: string;
  pickupRouteCode?: string;
  pickupStopId?: string;
  pickupStopCode?: string;
  pickupScheduleId?: string;
  dropoffRouteId?: string;
  dropoffRouteCode?: string;
  dropoffStopId?: string;
  dropoffStopCode?: string;
  dropoffScheduleId?: string;
  changeReason: string;
  changedBy: string;
  changedByName: string;
  createdAt: string;
}

/**
 * Temporary or Emergency One-Day Operational Override
 */
export interface StudentTransportOperationalOverride {
  id: string;
  organizationId: string;
  campusId: string;
  planId: string;
  studentId: string;
  studentName: string;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveUntil: string; // YYYY-MM-DD
  temporaryPickupRouteId?: string;
  temporaryPickupRouteCode?: string;
  temporaryPickupStopId?: string;
  temporaryPickupStopName?: string;
  temporaryPickupTime?: string;
  temporaryDropoffRouteId?: string;
  temporaryDropoffRouteCode?: string;
  temporaryDropoffStopId?: string;
  temporaryDropoffStopName?: string;
  temporaryDropoffTime?: string;
  temporaryVehicleId?: string;
  temporaryVehicleFleetNumber?: string;
  guardianContactNumber?: string;
  notes?: string;
  reason: string;
  authorizedBy: string;
  authorizedByName: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  createdAt: string;
}

/**
 * Canonical Student Transport Plan
 */
export interface StudentTransportPlan {
  id: string; // e.g. "stp_plan_001"
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string;
  studentName: string;
  studentAdmissionNumber: string;
  studentRollNumber?: string;
  classId?: string;
  className?: string;
  classSectionId?: string;
  classSectionName?: string;
  enrollmentId: string;
  academicYearId: string;
  academicYearName?: string;
  transportType: TransportPlanType;
  status: StudentTransportPlanStatus;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveUntil?: string; // YYYY-MM-DD

  // Pickup configuration
  pickupRouteId?: string;
  pickupRouteCode?: string;
  pickupRouteName?: string;
  pickupRouteVersion?: number;
  pickupStopId?: string;
  pickupStopCode?: string;
  pickupStopName?: string;
  pickupScheduleId?: string;
  pickupScheduleName?: string;
  pickupTime?: string;
  pickupVehicleId?: string;
  pickupVehicleFleetNumber?: string;

  // Dropoff configuration
  dropoffRouteId?: string;
  dropoffRouteCode?: string;
  dropoffRouteName?: string;
  dropoffRouteVersion?: number;
  dropoffStopId?: string;
  dropoffStopCode?: string;
  dropoffStopName?: string;
  dropoffScheduleId?: string;
  dropoffScheduleName?: string;
  dropoffTime?: string;
  dropoffVehicleId?: string;
  dropoffVehicleFleetNumber?: string;

  // Resolved Operational Assets for display
  operatingDays?: OperatingDay[];
  currentVersion: number;
  versions: StudentTransportPlanVersion[];

  // Temporary exception / override if currently active
  temporaryOverride?: StudentTransportOperationalOverride;

  // Administrative / lifecycle
  notes?: string;
  reassignmentRequired?: boolean;
  reassignmentReason?: string;
  withdrawalReason?: string;
  withdrawnAt?: string;
  withdrawnBy?: string;
  suspensionReason?: string;

  createdBy: string;
  createdByName: string;
  updatedBy: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Parent Transport Request (Initial Enrollment Request)
 */
export interface StudentTransportRequest {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  studentAdmissionNumber: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  parentEmail?: string;
  academicYearId: string;
  transportType: TransportPlanType;
  requestedPickupRouteId?: string;
  requestedPickupStopId?: string;
  requestedDropoffRouteId?: string;
  requestedDropoffStopId?: string;
  requestedEffectiveDate: string;
  notes?: string;
  status: 'REQUESTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'CHANGES_REQUESTED' | 'CANCELLED';
  rejectionReason?: string;
  reviewNotes?: string;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  createdPlanId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Student Transport Change Request (Route/Stop/Type/Withdrawal changes)
 */
export interface StudentTransportChangeRequest {
  id: string;
  organizationId: string;
  campusId: string;
  planId: string;
  studentId: string;
  studentName: string;
  requestedBy: 'parent' | 'staff' | 'student';
  requesterId: string;
  requesterName: string;
  changeType:
    | 'CHANGE_PICKUP_STOP'
    | 'CHANGE_DROPOFF_STOP'
    | 'CHANGE_ROUTE'
    | 'CHANGE_TRANSPORT_TYPE'
    | 'CHANGE_EFFECTIVE_DATE'
    | 'REQUEST_WITHDRAWAL'
    | 'TEMPORARY_CHANGE';
  proposedChanges: {
    transportType?: TransportPlanType;
    pickupRouteId?: string;
    pickupStopId?: string;
    dropoffRouteId?: string;
    dropoffStopId?: string;
    effectiveFrom?: string;
    effectiveUntil?: string;
    reason: string;
  };
  status: 'REQUESTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'APPLIED' | 'CANCELLED';
  reviewNotes?: string;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Capacity Evaluation Details for a Specific Run/Vehicle
 */
export interface TransportCapacityEvaluation {
  routeId: string;
  routeCode: string;
  routeName: string;
  scheduleId?: string;
  scheduleName?: string;
  direction: RouteDirection;
  vehicleId: string;
  fleetNumber: string;
  physicalCapacity: number;
  operationalCapacity: number;
  currentAssigned: number;
  availableSeats: number;
  utilizationPercent: number;
  status: 'AVAILABLE' | 'NEAR_CAPACITY' | 'CAPACITY_EXCEEDED';
  projectedAssigned?: number;
  projectedAvailable?: number;
  canAccommodate: boolean;
}

/**
 * Bulk Student Allocation Payload & Result
 */
export interface BulkAllocationPayload {
  organizationId: string;
  campusId: string;
  classId?: string;
  sectionId?: string;
  academicYearId: string;
  studentIds: string[];
  transportType: TransportPlanType;
  pickupRouteId?: string;
  pickupStopId?: string;
  pickupScheduleId?: string;
  dropoffRouteId?: string;
  dropoffStopId?: string;
  dropoffScheduleId?: string;
  effectiveFrom: string;
  idempotencyKey?: string;
  notes?: string;
}

export interface BulkAllocationStudentValidation {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  valid: boolean;
  reasons: string[];
  existingPlanId?: string;
}

export interface BulkAllocationPreview {
  totalSelected: number;
  validCount: number;
  invalidCount: number;
  operationalCapacity: number;
  currentAssigned: number;
  availableSeats: number;
  projectedAssigned: number;
  projectedAvailable: number;
  capacityExceeded: boolean;
  validations: BulkAllocationStudentValidation[];
}

export interface BulkAllocationResult {
  successCount: number;
  failedCount: number;
  createdPlanIds: string[];
  skippedStudentIds: string[];
  errors: string[];
}

/**
 * Stop Recommendation with distance approximation
 */
export interface StudentStopRecommendation {
  stop: TransportStop;
  approximateDistanceKm?: number;
  approximateDistanceMiles?: number;
  walkingMinutesEstimate?: number;
  isNearest: boolean;
}

/**
 * Roster & Utilization Views
 */
export interface StudentTransportRosterItem {
  planId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  className: string;
  sectionName: string;
  pickupStopName: string;
  pickupTime?: string;
  dropoffStopName: string;
  dropoffTime?: string;
  transportType: TransportPlanType;
  status: StudentTransportPlanStatus;
  effectiveFrom: string;
  primaryGuardianName?: string;
  primaryGuardianPhone?: string;
}

export interface StopRosterItem {
  stopId: string;
  stopCode: string;
  stopName: string;
  address: string;
  pickupCount: number;
  dropoffCount: number;
  totalUniqueStudents: number;
  students: {
    studentId: string;
    studentName: string;
    admissionNumber: string;
    className: string;
    routeCode: string;
    isPickup: boolean;
    isDropoff: boolean;
  }[];
}

export interface RunUtilizationItem {
  scheduleId: string;
  scheduleName: string;
  routeCode: string;
  routeName: string;
  runType: string;
  direction: RouteDirection;
  fleetNumber: string;
  driverName: string;
  operationalCapacity: number;
  assignedCount: number;
  utilizationPercent: number;
  status: 'AVAILABLE' | 'NEAR_CAPACITY' | 'CAPACITY_EXCEEDED';
}

export interface ClassTransportSummaryItem {
  classId: string;
  className: string;
  totalStudents: number;
  transportEnrolledCount: number;
  roundTripCount: number;
  pickupOnlyCount: number;
  dropoffOnlyCount: number;
  unassignedCount: number;
  utilizationRatePercent: number;
}

export interface UnassignedStudentItem {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  sectionName: string;
  campusName: string;
  unassignedReason:
    | 'NO_PLAN'
    | 'PENDING_REQUEST'
    | 'WITHDRAWN'
    | 'EXPIRED'
    | 'CAPACITY_UNAVAILABLE'
    | 'CAMPUS_TRANSFER_PENDING';
  hasPendingRequest: boolean;
  pendingRequestId?: string;
}

// ============================================================
// PHASE 13C: TRIP OPERATIONS, BOARDING, LIVE STATUS & GPS
// ============================================================

export type TransportTripStatus =
  | 'SCHEDULED'
  | 'READY'
  | 'DRIVER_ASSIGNED'
  | 'VEHICLE_ASSIGNED'
  | 'BOARDING'
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'DELAYED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'ABORTED'
  | 'REQUIRES_REVIEW';

export type TripDirection = 'PICKUP' | 'DROPOFF' | 'ROUND_TRIP';

export type BoardingStatus =
  | 'EXPECTED'
  | 'BOARDED'
  | 'NO_SHOW'
  | 'MISSED'
  | 'EXCUSED'
  | 'NOT_EXPECTED'
  | 'UNKNOWN';

export type TransportBoardingStatus = BoardingStatus;

export type DropoffStatus =
  | 'NOT_DROPPED'
  | 'DROPPED_OFF'
  | 'ALTERNATE_AUTHORIZED'
  | 'ABSENT'
  | 'UNKNOWN';

export type TransportDropoffStatus = DropoffStatus;

export type BoardingEventType =
  | 'BOARDING'
  | 'NO_SHOW'
  | 'MISSED_PICKUP'
  | 'LATE_BOARDING'
  | 'CORRECTION';

export type DropoffEventType =
  | 'DROPOFF'
  | 'ALTERNATE_PICKUP'
  | 'NOT_DROPPED'
  | 'CORRECTION';

export type StopEventType =
  | 'ARRIVAL'
  | 'DEPARTURE'
  | 'SKIPPED'
  | 'DELAYED';

export type EventSource =
  | 'DRIVER'
  | 'ATTENDANT'
  | 'ADMIN'
  | 'MOBILE'
  | 'AUTO_DETECTED';

/**
 * Canonical Daily Trip Instance (Phase 13C)
 */
export interface TransportTrip {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  routeId: string;
  routeCode: string;
  routeName: string;
  routeScheduleId: string;
  routeScheduleName: string;
  date: string; // YYYY-MM-DD
  direction: TripDirection;
  plannedDeparture: string; // HH:mm
  plannedArrival: string; // HH:mm
  actualDeparture?: string;
  actualArrival?: string;

  // Vehicle (Normal or Approved Substitute)
  vehicleId: string;
  vehicleFleetNumber: string;
  vehicleRegistrationNumber: string;
  isVehicleSubstituted?: boolean;
  originalVehicleId?: string;
  vehicleSubstitutionReason?: string;

  // Driver (Normal or Approved Substitute)
  driverId: string;
  driverName: string;
  driverPhone?: string;
  isDriverSubstituted?: boolean;
  originalDriverId?: string;
  driverSubstitutionReason?: string;

  // Attendant (Normal or Approved Substitute)
  attendantId?: string;
  attendantName?: string;
  attendantPhone?: string;
  isAttendantSubstituted?: boolean;
  originalAttendantId?: string;
  attendantSubstitutionReason?: string;

  // Status Lifecycle
  status: TransportTripStatus;
  pauseReason?: string;
  delayMinutes?: number;
  delayReason?: string;
  cancellationReason?: string;
  abortReason?: string;
  reviewNotes?: string;

  // Real-time Counts
  totalStudents: number;
  boardedCount: number;
  noShowCount: number;
  droppedOffCount: number;

  // Stops Progress
  currentStopId?: string;
  currentStopName?: string;
  currentStopIndex: number;
  nextStopId?: string;
  nextStopName?: string;
  completedStopsCount: number;
  totalStopsCount: number;
  progressPercent: number;

  // Emergency & Safety Controls
  emergencyStatus: 'NORMAL' | 'EMERGENCY_ACTIVE' | 'RESOLVED';
  emergencyDetails?: {
    triggeredAt: string;
    triggeredBy: string;
    triggeredByName: string;
    reason: string;
    location?: { lat: number; lng: number };
    resolvedAt?: string;
    resolvedBy?: string;
    resolutionNotes?: string;
  };

  // Operational Start Checklist & Odometer
  odometerStart?: number;
  odometerEnd?: number;
  checklistCompleted?: boolean;
  checklistNotes?: string;

  // Live Tracking Snapshot
  lastLocationUpdate?: string;
  isGpsStale?: boolean;
  speedKmH?: number;
  currentLatitude?: number;
  currentLongitude?: number;
  lastKnownGps?: {
    latitude: number;
    longitude: number;
    speedKph?: number;
    timestamp: string;
    heading?: number;
  };

  // Operational Convenience Properties
  assignedVehicleId?: string;
  assignedVehicleRegistration?: string;
  studentRoster?: TransportTripStudent[];
  stopProgression?: {
    stopId: string;
    stopName: string;
    stopCode: string;
    sequenceOrder: number;
    scheduledArrivalTime?: string;
    actualArrivalTime?: string;
    actualDepartureTime?: string;
    status: 'PENDING' | 'ARRIVED' | 'DEPARTED' | 'SKIPPED';
    latitude?: number;
    longitude?: number;
  }[];

  version: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Historical Trip Roster Snapshot for a Student
 */
export interface TransportTripStudent {
  id: string;
  tripId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber?: string;
  className: string;
  sectionName: string;
  planId: string;
  pickupStopId: string;
  pickupStopName: string;
  pickupStopTime?: string;
  dropoffStopId: string;
  dropoffStopName: string;
  dropoffStopTime?: string;
  boardingStatus: BoardingStatus;
  dropoffStatus: DropoffStatus;
  isSchoolAbsent: boolean; // Operational flag from school attendance
  boardingTime?: string;
  dropoffTime?: string;
  boardingMethod?: 'MANUAL' | 'BULK' | 'CORRECTION';
  alternatePickupPerson?: {
    name: string;
    relationship: string;
    phone: string;
    authorizedBy: string;
    verificationNotes?: string;
  };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Boarding Attendance Event
 */
export interface TransportBoardingEvent {
  id: string;
  tripId: string;
  studentId: string;
  studentName: string;
  stopId: string;
  stopName: string;
  eventType: BoardingEventType;
  status: BoardingStatus;
  timestamp: string;
  markedBy: string;
  markedByName: string;
  source: EventSource;
  method: 'MANUAL' | 'BULK' | 'CORRECTION';
  originalEventId?: string;
  reason?: string;
  notes?: string;
}

/**
 * Drop-off Attendance Event
 */
export interface TransportDropoffEvent {
  id: string;
  tripId: string;
  studentId: string;
  studentName: string;
  stopId: string;
  stopName: string;
  eventType: DropoffEventType;
  status: DropoffStatus;
  timestamp: string;
  markedBy: string;
  markedByName: string;
  source: EventSource;
  alternatePickupDetails?: {
    name: string;
    relationship: string;
    phone: string;
    notes?: string;
  };
  originalEventId?: string;
  reason?: string;
  notes?: string;
}

/**
 * Stop Arrival/Departure Event
 */
export interface TransportStopEvent {
  id: string;
  tripId: string;
  stopId: string;
  stopCode: string;
  stopName: string;
  sequenceOrder: number;
  eventType: StopEventType;
  scheduledTime?: string;
  actualTimestamp: string;
  latitude?: number;
  longitude?: number;
  source: 'DRIVER' | 'ATTENDANT' | 'GPS_GEOFENCE' | 'ADMIN';
  notes?: string;
}

/**
 * GPS / Location Event
 */
export interface TransportLocationEvent {
  id: string;
  tripId: string;
  provider: 'DEVELOPMENT_SIMULATOR' | 'GENERIC_HTTP' | 'GPS_DEVICE' | 'MOBILE_DEVICE';
  providerEventId: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  speedKmH?: number;
  headingDegrees?: number;
  accuracyMeters?: number;
  altitudeMeters?: number;
  source: 'SIMULATOR' | 'DEVICE' | 'MOBILE_APP' | 'HTTP_INGEST';
  isSimulated: boolean; // Explicit indicator: DEVELOPMENT / SIMULATED
  isStale?: boolean;
  status: 'VALID' | 'OUT_OF_BOUNDS' | 'REJECTED';
}

/**
 * Real-time ETA Snapshot
 */
export interface TransportEtaSnapshot {
  tripId: string;
  currentStopId?: string;
  nextStopId?: string;
  nextStopName?: string;
  estimatedArrivalAtNextStop: string;
  estimatedArrivalAtTerminus?: string;
  estimatedMinutesRemaining?: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'UNAVAILABLE';
  calculatedAt: string;
  lastGpsTimestamp?: string;
  isStale: boolean;
}

/**
 * Trip Operational Exception / Incident
 */
export interface TransportTripException {
  id: string;
  tripId: string;
  organizationId: string;
  campusId: string;
  routeCode: string;
  routeName: string;
  vehicleFleetNumber: string;
  type:
    | 'VEHICLE_BREAKDOWN'
    | 'DRIVER_UNAVAILABLE'
    | 'ATTENDANT_UNAVAILABLE'
    | 'ROUTE_BLOCKED'
    | 'GPS_UNAVAILABLE'
    | 'STUDENT_NO_SHOW'
    | 'STUDENT_NOT_DROPPED'
    | 'DELAY'
    | 'SAFETY_CONCERN'
    | 'EMERGENCY'
    | 'OTHER';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'CLOSED';
  description: string;
  reportedBy: string;
  reportedByName: string;
  reportedAt: string;
  resolvedBy?: string;
  resolvedByName?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  location?: { lat: number; lng: number };
}

export type TransportTripExceptionType = TransportTripException['type'];
export type TransportExceptionSeverity = TransportTripException['severity'];

/**
 * Abstract GPS Provider Adapter
 */
export interface IGpsProviderAdapter {
  type: 'DEVELOPMENT_SIMULATOR' | 'GENERIC_HTTP' | 'GPS_DEVICE' | 'MOBILE_DEVICE';
  name: string;
  startTracking(tripId: string, options?: any): Promise<boolean>;
  stopTracking(tripId: string): Promise<boolean>;
  getCurrentLocation(tripId: string): TransportLocationEvent | null;
  processLocationUpdate(event: TransportLocationEvent): boolean;
  validateProviderEvent(event: any): boolean;
}

/**
 * Operational Checklist for Trip Start
 */
export interface TripStartChecklist {
  vehicleReady: boolean;
  driverReady: boolean;
  attendantReady: boolean;
  emergencyEquipmentChecked: boolean;
  rosterLoaded: boolean;
  notes?: string;
}

/**
 * Offline Safe Sync Event Queue Item
 */
export interface OfflineTransportEvent {
  id: string;
  tripId: string;
  eventType: 'BOARDING' | 'DROPOFF' | 'STOP_EVENT' | 'STATUS_CHANGE';
  payload: any;
  timestamp: string;
  status: 'PENDING' | 'SYNCED' | 'CONFLICT' | 'FAILED';
  retryCount: number;
}

// Phase 13D Complete Models Re-export
export * from './transportPhase13D';


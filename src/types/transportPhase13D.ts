/**
 * The Great Garden School OS - Phase 13D
 * Transport Fees, Fleet Maintenance, Safety, Contractor Costs & Advanced Transport Analytics Types
 */

import { BillingFrequency, ProRataPolicy, InvoiceStatus } from './finance';
import { TransportPlanType } from './transport';

// ----------------------------------------------------
// 1. TRANSPORT FEES & POLICIES
// ----------------------------------------------------

export interface TransportFeePolicy {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  name: string; // e.g. "Zone A Monthly Round-Trip Commute"
  code: string; // e.g. "TFP-ZONA-RT-M"
  description?: string;
  feeTypeId: string; // References FeeType (e.g., 'ft_transport_monthly')
  feeTypeName: string;
  transportPlanType: 'ROUND_TRIP' | 'PICKUP_ONLY' | 'DROPOFF_ONLY' | 'ALL';
  routeId?: string; // Optional: If route-specific, only applies to that route; else campus default
  routeName?: string;
  billingFrequency: BillingFrequency;
  baseAmountMinor: number;
  currency: string;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveUntil?: string; // YYYY-MM-DD
  isMandatory: boolean; // Always false for optional transport
  prorationPolicy: ProRataPolicy; // 'calendar_day' | 'working_day' | 'no_proration' | 'fixed_50_percent'
  discountEligible: boolean; // Eligible for scholarships / sibling concessions
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  version: number;
  createdAt: string;
  updatedAt: string;
  createdById: string;
  createdByName: string;
}

export interface StudentTransportFeeSummary {
  studentId: string;
  studentName: string;
  planId: string;
  planStatus: string;
  policyId: string;
  policyName: string;
  routeId: string;
  routeName: string;
  transportPlanType: TransportPlanType;
  billingFrequency: BillingFrequency;
  baseAmountMinor: number;
  discountDeductionMinor: number;
  waiverMinor: number;
  netPlannedAmountMinor: number;
  currency: string;
  effectiveFrom: string;
  effectiveUntil?: string;
  latestInvoiceId?: string;
  latestInvoiceNumber?: string;
  latestInvoiceStatus?: InvoiceStatus;
  isBilledInCurrentPeriod: boolean;
}

export interface TransportBillingRunLinePreview {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  routeId: string;
  routeName: string;
  transportType: TransportPlanType;
  planId: string;
  policyId: string;
  feeTypeId: string;
  feeTypeName: string;
  grossAmountMinor: number;
  discountMinor: number;
  netAmountMinor: number;
  currency: string;
  effectiveProratedDays?: number;
  notes?: string;
}

// ----------------------------------------------------
// 2. FLEET MAINTENANCE & DOWNTIME
// ----------------------------------------------------

export type MaintenanceType =
  | 'ROUTINE_SERVICE'
  | 'OIL_CHANGE'
  | 'BRAKE_SERVICE'
  | 'TYRE_REPLACEMENT'
  | 'AC_SERVICE'
  | 'ELECTRICAL_REPAIR'
  | 'ENGINE_REPAIR'
  | 'BODY_REPAIR'
  | 'SAFETY_INSPECTION'
  | 'BATTERY_REPLACEMENT'
  | 'OTHER';

export type MaintenanceStatus =
  | 'PLANNED'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DEFERRED';

export interface MaintenancePartItem {
  id: string;
  partName: string;
  partNumber?: string;
  quantity: number;
  unitCostMinor: number;
  totalCostMinor: number;
}

export interface VehicleMaintenanceRecord {
  id: string;
  organizationId: string;
  campusId: string;
  vehicleId: string;
  vehicleRegistration: string;
  fleetNumber: string;
  maintenanceType: MaintenanceType;
  scheduleId?: string;
  date: string; // YYYY-MM-DD
  description: string;
  vendorId?: string;
  vendorName?: string;
  technicianName?: string;
  odometerKm?: number;
  parts: MaintenancePartItem[];
  partsCostMinor: number;
  laborCostMinor: number;
  otherCostMinor: number;
  totalCostMinor: number; // parts + labor + other
  currency: string;
  downtimeHours: number;
  downtimeStartDate?: string;
  downtimeEndDate?: string;
  status: MaintenanceStatus;
  attachments?: { name: string; url: string }[];
  notes?: string;
  invoiceReference?: string;
  linkedIncidentId?: string; // Links to Phase 13C Trip Exception / incident
  approvalStatus?: 'NOT_REQUIRED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  approvedAt?: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: {
    timestamp: string;
    fromStatus?: MaintenanceStatus;
    toStatus: MaintenanceStatus;
    actor: string;
    notes?: string;
  }[];
}

export interface VehicleMaintenanceSchedule {
  id: string;
  organizationId: string;
  campusId: string;
  vehicleId: string;
  vehicleRegistration: string;
  fleetNumber: string;
  title: string;
  maintenanceType: MaintenanceType;
  intervalType: 'DATE_INTERVAL' | 'MILEAGE_INTERVAL' | 'INSPECTION_INTERVAL';
  intervalDays?: number;
  intervalKm?: number;
  lastServiceDate?: string;
  lastServiceKm?: number;
  nextDueDate: string; // YYYY-MM-DD
  nextDueKm?: number;
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  notes?: string;
  createdAt: string;
}

export interface MaintenanceVendor {
  id: string;
  organizationId: string;
  campusId: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  specialization: string[];
  status: 'ACTIVE' | 'INACTIVE';
  notes?: string;
  createdAt: string;
}

// ----------------------------------------------------
// 3. VEHICLE SAFETY, DAILY PRE-TRIP CHECKS & SAFETY HOLDS
// ----------------------------------------------------

export interface VehicleSafetyCheckItem {
  id: string;
  category: 'BRAKES' | 'TYRES' | 'LIGHTS' | 'STEERING' | 'DOORS' | 'SAFETY_EQUIPMENT' | 'BODY' | 'ENGINE';
  name: string;
  isMandatory: boolean;
  passed: boolean;
  remarks?: string;
}

export interface VehicleDailyPreTripCheck {
  id: string;
  organizationId: string;
  campusId: string;
  vehicleId: string;
  vehicleRegistration: string;
  fleetNumber: string;
  driverId: string;
  driverName: string;
  tripId?: string;
  checkDate: string; // YYYY-MM-DD
  odometerKm?: number;
  items: VehicleSafetyCheckItem[];
  overallStatus: 'READY' | 'ISSUE_FOUND' | 'BLOCKED';
  notes?: string;
  conductedAt: string;
}

export interface VehicleSafetyIssue {
  id: string;
  organizationId: string;
  campusId: string;
  vehicleId: string;
  vehicleRegistration: string;
  fleetNumber: string;
  tripId?: string;
  category: 'BRAKES' | 'TYRES' | 'LIGHTS' | 'STEERING' | 'DOORS' | 'SAFETY_EQUIPMENT' | 'ENGINE' | 'BODY' | 'OTHER';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  photoOrDocument?: string;
  reportedBy: string;
  reportedByName: string;
  reportedAt: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  linkedMaintenanceRecordId?: string;
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedByName?: string;
  resolvedAt?: string;
}

export interface VehicleSafetyHold {
  id: string;
  organizationId: string;
  campusId: string;
  vehicleId: string;
  vehicleRegistration: string;
  fleetNumber: string;
  reason: string;
  heldBy: string;
  heldByName: string;
  heldAt: string;
  status: 'ACTIVE' | 'RELEASED';
  releasedBy?: string;
  releasedByName?: string;
  releasedAt?: string;
  releaseReason?: string;
  inspectionReferenceId?: string;
}

export interface DriverTrainingRecord {
  id: string;
  organizationId: string;
  campusId: string;
  driverId: string;
  driverName: string;
  trainingType:
    | 'DEFENSIVE_DRIVING'
    | 'FIRST_AID'
    | 'EMERGENCY_PROCEDURES'
    | 'SCHOOL_TRANSPORT_ORIENTATION'
    | 'CHILD_SAFEGUARDING'
    | 'PASSENGER_ASSISTANCE'
    | 'OTHER';
  title: string;
  institutionOrProvider: string;
  completionDate: string; // YYYY-MM-DD
  expiryDate?: string; // YYYY-MM-DD
  certificateNumber?: string;
  certificateUrl?: string;
  status: 'VALID' | 'EXPIRING_SOON' | 'EXPIRED';
  notes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
}

// ----------------------------------------------------
// 4. VEHICLE CONTRACTS & OPERATIONAL COSTS
// ----------------------------------------------------

export interface VehicleContract {
  id: string;
  organizationId: string;
  campusId: string;
  contractorName: string;
  contactPerson: string;
  phone: string;
  email: string;
  vehicleId: string;
  vehicleRegistration: string;
  fleetNumber: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  rateType: 'MONTHLY' | 'PER_TRIP' | 'PER_KM' | 'CUSTOM';
  rateAmountMinor: number;
  currency: string;
  serviceScope: string;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'TERMINATED';
  documents: {
    id: string;
    name: string;
    type: string;
    url?: string;
    uploadedAt: string;
  }[];
  notes?: string;
  createdAt: string;
}

export interface TransportOperationalCost {
  id: string;
  organizationId: string;
  campusId: string;
  category:
    | 'MAINTENANCE'
    | 'CONTRACTOR'
    | 'INSURANCE'
    | 'REGISTRATION'
    | 'PERMIT'
    | 'FUEL_ALLOWANCE'
    | 'TOLL_PARKING'
    | 'OTHER';
  vehicleId?: string;
  vehicleRegistration?: string;
  routeId?: string;
  routeCode?: string;
  date: string; // YYYY-MM-DD
  amountMinor: number;
  currency: string;
  description: string;
  vendorOrPayee?: string;
  invoiceRef?: string;
  receiptRef?: string;
  approvedBy?: string;
  createdAt: string;
}

// ----------------------------------------------------
// 5. DATA QUALITY AUDIT & CONFLICTS
// ----------------------------------------------------

export interface TransportDataQualityIssue {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  category:
    | 'FEE_PLAN'
    | 'BILLING'
    | 'MAINTENANCE'
    | 'SAFETY'
    | 'COMPLIANCE'
    | 'CONTRACT'
    | 'COST';
  title: string;
  description: string;
  entityType:
    | 'STUDENT_PLAN'
    | 'INVOICE'
    | 'VEHICLE'
    | 'DRIVER'
    | 'MAINTENANCE_RECORD'
    | 'CONTRACT'
    | 'COST';
  entityId: string;
  entityIdentifier: string;
  suggestedAction: string;
  detectedAt: string;
}

// ----------------------------------------------------
// 6. ROUTE & FLEET COST ANALYTICS
// ----------------------------------------------------

export interface RouteCostAnalytics {
  routeId: string;
  routeCode: string;
  routeName: string;
  campusId: string;
  activeStudents: number;
  completedTripsCount: number;
  maintenanceCostMinor: number;
  contractorCostMinor: number;
  otherOperationalCostMinor: number;
  totalOperationalCostMinor: number;
  feeRevenueBilledMinor: number;
  feeRevenueCollectedMinor: number;
  feeOutstandingMinor: number;
  operationalCostPerStudentMinor: number;
  costPerTripMinor: number;
  currency: string;
}

export interface FleetUtilizationItem {
  vehicleId: string;
  fleetNumber: string;
  registrationNumber: string;
  ownershipType: 'school_owned' | 'contracted' | 'leased';
  status: string;
  isSafetyHeld: boolean;
  totalTripsRun: number;
  estimatedOperatingHours: number;
  totalMaintenanceCostMinor: number;
  lastServiceDate?: string;
  replacementReviewSuggested: boolean;
  replacementReviewReasons: string[];
}

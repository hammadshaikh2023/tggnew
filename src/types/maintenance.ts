/**
 * The Great Garden School OS - Facilities Maintenance, Preventive Maintenance & Work Orders Architecture
 * Phase 18C: Production-grade multi-tenant facilities operations, corrective & preventive maintenance,
 * work order engine, inspections, checklists, technicians/teams, service contracts, spare parts consumption,
 * downtime, SLA tracking, operational cost references, data quality, and reports.
 */

import { RoleType } from './auth';

// ============================================================================
// 1. PRIORITIES, STATUSES & ENUMS
// ============================================================================

export type MaintenancePriority =
  | 'LOW'       // Minor cosmetic or non-blocking maintenance
  | 'NORMAL'    // Routine scheduled repair or maintenance
  | 'HIGH'      // Material operational disruption
  | 'URGENT'    // Major operational disruption
  | 'CRITICAL';  // Immediate safety or facility hazard

export type MaintenanceRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ASSIGNED'
  | 'CONVERTED_TO_WORK_ORDER'
  | 'CLOSED'
  | 'CANCELLED';

export type WorkOrderStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'VERIFIED'
  | 'CLOSED'
  | 'CANCELLED'
  | 'REOPENED';

export type WorkOrderSourceType =
  | 'MAINTENANCE_REQUEST'
  | 'PREVENTIVE_SCHEDULE'
  | 'INSPECTION_DEFICIENCY'
  | 'DIRECT_OPERATIONAL';

export type PreventiveScheduleStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'PAUSED'
  | 'EXPIRED'
  | 'COMPLETED'
  | 'CANCELLED';

export type PreventiveFrequencyType =
  | 'DAILY'
  | 'WEEKLY'
  | 'BIWEEKLY'
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'SEMI_ANNUAL'
  | 'ANNUAL'
  | 'USAGE_HOURS'
  | 'CYCLE_COUNT'
  | 'CUSTOM_DAYS';

export type InspectionType =
  | 'PRE_MAINTENANCE'
  | 'POST_MAINTENANCE'
  | 'ROUTINE_SAFETY'
  | 'FIRE_LIFE_SAFETY'
  | 'HANDOVER'
  | 'AUDIT_COMPLIANCE';

export type InspectionStatus =
  | 'DRAFT'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'CLOSED';

export type ChecklistResponseType =
  | 'PASS_FAIL'
  | 'VALUE'
  | 'TEXT'
  | 'PHOTO_REQUIRED'
  | 'METER_READING';

export type ChecklistItemResult =
  | 'PASS'
  | 'FAIL'
  | 'NOT_APPLICABLE';

export type ServiceContractStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'EXPIRING'
  | 'EXPIRED'
  | 'CANCELLED';

export type SlaStatus =
  | 'ON_TRACK'
  | 'DUE_SOON'
  | 'OVERDUE'
  | 'PAUSED'
  | 'MET'
  | 'BREACHED';

// ============================================================================
// 2. MAINTENANCE CATEGORIES & MASTER DATA
// ============================================================================

export interface MaintenanceCategory {
  id: string;
  organizationId: string;
  name: string; // e.g. "HVAC", "Electrical", "Plumbing", "Fire Safety"
  code: string; // e.g. "HVAC", "ELEC", "PLMB", "FIRE"
  description: string;
  defaultPriority: MaintenancePriority;
  defaultSlaHours: number; // e.g. 24
  defaultSkillRequirement?: string;
  requiresSafetyBriefing: boolean;
  active: boolean;
}

export interface MaintenanceTeam {
  id: string;
  organizationId: string;
  campusId?: string; // Optional campus affinity
  campusName?: string;
  name: string; // e.g. "General Facilities", "HVAC Specialists", "Electrical Crew"
  categoryIds: string[];
  supervisorEmployeeId: string;
  supervisorName: string;
  memberEmployeeIds: string[];
  memberNames: string[];
  skills: string[];
  currentWorkloadCount: number;
  active: boolean;
  notes?: string;
}

// ============================================================================
// 3. MAINTENANCE REQUEST MODEL
// ============================================================================

export interface MaintenanceRequest {
  id: string;
  requestNumber: string; // Format: TGG-MR-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  buildingId?: string;
  buildingName?: string;
  roomId?: string;
  roomName?: string;
  locationDetails: string;
  
  requestedByEmployeeId: string;
  requestedByEmployeeName: string;
  requestedByEmail?: string;
  reportedAt: string; // ISO datetime
  
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subCategory?: string;
  priority: MaintenancePriority;
  
  // Optional asset link
  affectedAssetId?: string;
  affectedAssetNumber?: string;
  affectedAssetName?: string;
  
  // Impact Assessment
  availabilityImpact: 'NONE' | 'LOW' | 'ROOM_OFFLINE' | 'BUILDING_OFFLINE' | 'CAMPUS_OFFLINE';
  safetyImpact: 'NONE' | 'MINOR_HAZARD' | 'MAJOR_SAFETY_RISK' | 'CRITICAL_EVACUATION_RISK';
  preferredServiceWindow?: string; // e.g. "After 3 PM", "Weekend only"
  
  attachments?: {
    id: string;
    fileName: string;
    fileUrl: string;
    uploadedAt: string;
  }[];
  
  // Triage & Workflow
  status: MaintenanceRequestStatus;
  triageNotes?: string;
  triagedByEmployeeId?: string;
  triagedByName?: string;
  triagedAt?: string;
  rejectionReason?: string;
  
  // Assignment & Work Order Link
  assignedTeamId?: string;
  assignedTeamName?: string;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  convertedWorkOrderId?: string;
  convertedWorkOrderNumber?: string;
  convertedAt?: string;
  
  // Closure
  closedAt?: string;
  closedBy?: string;
  closureReason?: string;
  
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 4. WORK ORDER & SPARE PARTS MODELS
// ============================================================================

export interface WorkOrderPartRequirement {
  id: string;
  inventoryItemId: string;
  itemCode: string;
  itemName: string;
  unitOfMeasure: string;
  quantityRequired: number;
  quantityReserved: number;
  quantityIssued: number;
  quantityConsumed: number;
  quantityReturned: number;
  unitCostReference: number; // Minor currency units (cents)
  totalCostReference: number;
  status: 'RESERVED' | 'PARTIALLY_ISSUED' | 'FULLY_ISSUED' | 'CONSUMED' | 'RETURNED' | 'SHORTAGE';
  issueMovementId?: string;
  returnMovementId?: string;
}

export interface WorkOrderLaborLog {
  id: string;
  technicianEmployeeId: string;
  technicianName: string;
  loggedAt: string;
  activityDescription: string;
  durationMinutes: number;
  hourlyRateReference?: number;
  laborCostReference?: number;
  isInternalStaff: boolean;
  notes?: string;
}

export interface MaintenanceWorkOrder {
  id: string;
  workOrderNumber: string; // Format: TGG-WO-YYYY-NNNNNN
  sourceType: WorkOrderSourceType;
  sourceReferenceId?: string; // MaintenanceRequest ID or PM Schedule Occurrence ID
  sourceReferenceNumber?: string;
  
  organizationId: string;
  campusId: string;
  campusName: string;
  buildingId?: string;
  buildingName?: string;
  roomId?: string;
  roomName?: string;
  locationDetails: string;
  
  assetId?: string;
  assetNumber?: string;
  assetName?: string;
  assetClass?: string;
  
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  priority: MaintenancePriority;
  status: WorkOrderStatus;
  
  // Timing & SLA
  requestedDate: string;
  scheduledDate?: string;
  dueDate: string;
  slaTargetHours: number;
  slaStatus: SlaStatus;
  slaBreachDate?: string;
  
  // Assignment
  assignedTeamId?: string;
  assignedTeamName?: string;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  secondaryAssigneeIds?: string[];
  reviewerEmployeeId?: string;
  supervisorEmployeeId?: string;
  
  // External Vendor & Service Contract
  vendorId?: string;
  vendorName?: string;
  vendorContactPhone?: string;
  serviceContractId?: string;
  serviceContractNumber?: string;
  warrantyActive: boolean;
  warrantyWarningNotes?: string;
  
  // Operations & Safety
  safetyInstructions?: string;
  requiredTools?: string[];
  internalNotes?: string;
  requesterVisibleNotes?: string;
  materialShortageFlag: boolean;
  
  // Checklists & Inspections
  checklistId?: string;
  checklistName?: string;
  checklistCompleted: boolean;
  inspectionId?: string;
  inspectionPassed?: boolean;
  
  // Parts & Materials
  requiredParts: WorkOrderPartRequirement[];
  
  // Labor Logs
  laborLogs: WorkOrderLaborLog[];
  estimatedLaborHours: number;
  actualDurationMinutes: number;
  
  // Downtime Tracking
  downtimeStart?: string;
  downtimeEnd?: string;
  downtimeMinutes: number;
  serviceImpactNotes?: string;
  
  // Operational Cost References (NO accounting journals)
  costReferences: {
    estimatedLaborCost: number;
    estimatedPartsCost: number;
    estimatedVendorCost: number;
    estimatedTotal: number;
    actualLaborCost: number;
    actualPartsCost: number;
    actualVendorCost: number;
    actualTotal: number;
    currency: string;
    variance: number;
    vendorInvoiceReference?: string;
    financeTransactionReference?: string;
  };
  
  // Completion & Verification
  completionSummary?: string;
  rootFactualCause?: string;
  resolutionNotes?: string;
  attachments?: {
    id: string;
    title: string;
    fileUrl: string;
    uploadedAt: string;
  }[];
  completionEvidenceUrl?: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  verificationNotes?: string;
  verifiedByEmployeeId?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  
  // Workflow Timestamps & Actors
  createdBy: string;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
  assignedAt?: string;
  startedAt?: string;
  completedAt?: string;
  closedAt?: string;
  reopenedAt?: string;
  reopenReason?: string;
  updatedAt: string;
}

// ============================================================================
// 5. PREVENTIVE MAINTENANCE SCHEDULES & OCCURRENCES
// ============================================================================

export interface PreventiveScheduleOccurrence {
  id: string;
  scheduleId: string;
  scheduleNumber: string;
  occurrenceDeterministicKey: string; // e.g. "TGG-PM-2026-000001_2026-11-15"
  dueDate: string;
  leadTimeDays: number;
  generatedWorkOrderId?: string;
  generatedWorkOrderNumber?: string;
  status: 'SCHEDULED' | 'GENERATED' | 'COMPLETED' | 'MISSED' | 'CANCELLED';
  completedDate?: string;
  notes?: string;
}

export interface PreventiveMaintenanceSchedule {
  id: string;
  scheduleNumber: string; // Format: TGG-PM-YYYY-NNNNNN
  name: string;
  description: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  
  targetType: 'SPECIFIC_ASSET' | 'ASSET_CLASS' | 'FACILITY_BUILDING' | 'FACILITY_ROOM' | 'EQUIPMENT_GROUP';
  targetAssetId?: string;
  targetAssetName?: string;
  targetAssetNumber?: string;
  targetAssetClassId?: string;
  targetAssetClassName?: string;
  facilityBuildingId?: string;
  facilityBuildingName?: string;
  facilityRoomId?: string;
  facilityRoomName?: string;
  
  frequencyType: PreventiveFrequencyType;
  intervalValue: number; // e.g. 3 (months) or 500 (hours)
  intervalUnit: string; // "MONTHS", "DAYS", "HOURS", "CYCLES"
  
  // Calendar scheduling
  nextDueDate: string; // YYYY-MM-DD
  lastCompletedDate?: string;
  leadTimeDays: number; // Days before due date to generate WO
  
  // Usage scheduling
  usageThreshold?: number;
  currentUsageMetric?: number;
  lastServiceUsageMetric?: number;
  usageUnit?: string; // "operating_hours", "cycles"
  
  priority: MaintenancePriority;
  estimatedDurationMinutes: number;
  assignedTeamId?: string;
  assignedTeamName?: string;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  preferredVendorId?: string;
  preferredVendorName?: string;
  
  checklistId?: string;
  checklistName?: string;
  instructions?: string;
  safetyInstructions?: string;
  
  // Occurrence history tracking
  occurrences: PreventiveScheduleOccurrence[];
  
  status: PreventiveScheduleStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

// ============================================================================
// 6. MAINTENANCE CHECKLISTS & INSPECTIONS
// ============================================================================

export interface ChecklistItemDefinition {
  id: string;
  label: string;
  instruction: string;
  responseType: ChecklistResponseType;
  required: boolean;
  acceptableValues?: string[]; // e.g. ["PASS", "FAIL"] or acceptable range
  expectedUnit?: string; // e.g. "PSI", "V", "deg C"
}

export interface ChecklistSectionDefinition {
  id: string;
  title: string;
  description?: string;
  items: ChecklistItemDefinition[];
}

export interface MaintenanceChecklist {
  id: string;
  organizationId: string;
  name: string; // e.g. "Monthly HVAC Rooftop Unit Checklist"
  category: string;
  description: string;
  sections: ChecklistSectionDefinition[];
  active: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface InspectionItemResponse {
  itemId: string;
  label: string;
  responseType: ChecklistResponseType;
  result: ChecklistItemResult;
  numericValue?: number;
  textValue?: string;
  photoUrl?: string;
  comments?: string;
  isDeficiency: boolean;
}

export interface MaintenanceInspection {
  id: string;
  inspectionNumber: string; // Format: TGG-INSP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  
  inspectionType: InspectionType;
  workOrderId?: string;
  workOrderNumber?: string;
  
  assetId?: string;
  assetNumber?: string;
  assetName?: string;
  locationDetails: string;
  buildingName?: string;
  roomName?: string;
  
  inspectorEmployeeId: string;
  inspectorName: string;
  inspectionDate: string; // YYYY-MM-DD
  
  checklistId: string;
  checklistName: string;
  responses: InspectionItemResponse[];
  
  overallStatus: 'PASS' | 'PASS_WITH_REMARKS' | 'FAIL';
  summaryObservations: string;
  deficienciesCount: number;
  
  followUpWorkOrderRequired: boolean;
  followUpWorkOrderId?: string;
  followUpWorkOrderNumber?: string;
  
  status: InspectionStatus;
  reviewedByEmployeeId?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  
  attachments?: {
    id: string;
    title: string;
    fileUrl: string;
  }[];
  
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. SERVICE CONTRACTS & SERVICE VISITS
// ============================================================================

export interface MaintenanceServiceContract {
  id: string;
  contractNumber: string; // Format: TGG-SC-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  vendorId: string;
  vendorName: string;
  title: string;
  scopeOfWork: string;
  category: string;
  
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  coverageDescription: string;
  serviceFrequency: string; // e.g. "Quarterly", "Bimonthly"
  includedVisitsCount: number;
  completedVisitsCount: number;
  
  contractValueReference?: number; // Minor units
  currency?: string;
  renewalReminderDays: number;
  renewalNoticeSent: boolean;
  
  documentReferences?: {
    id: string;
    title: string;
    fileUrl: string;
  }[];
  
  status: ServiceContractStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceVisit {
  id: string;
  visitNumber: string; // Format: TGG-SV-YYYY-NNNNNN
  contractId: string;
  contractNumber: string;
  vendorId: string;
  vendorName: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  
  scheduledDate: string;
  actualDate?: string;
  vendorTechnicianName?: string;
  vendorTechnicianPhone?: string;
  
  scopeSummary: string;
  findings?: string;
  actionsTaken?: string;
  partsReplacedNotes?: string;
  
  linkedWorkOrderId?: string;
  linkedWorkOrderNumber?: string;
  
  clientConfirmedByName?: string;
  clientConfirmedAt?: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  
  attachments?: {
    id: string;
    title: string;
    fileUrl: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 8. DOWNTIME, SLA & ALERT CENTER
// ============================================================================

export interface DowntimeEvent {
  id: string;
  workOrderId: string;
  workOrderNumber: string;
  assetId?: string;
  assetNumber?: string;
  assetName?: string;
  buildingName?: string;
  roomName?: string;
  downtimeStart: string;
  downtimeEnd?: string;
  durationMinutes: number;
  serviceImpact: string;
  category: string;
}

export type MaintenanceAlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface MaintenanceAlert {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  alertType:
    | 'REQUEST_AWAITING_TRIAGE'
    | 'URGENT_REQUEST'
    | 'CRITICAL_SAFETY_ISSUE'
    | 'WORK_ORDER_OVERDUE'
    | 'SLA_APPROACHING'
    | 'SLA_BREACHED'
    | 'PM_DUE'
    | 'PM_OVERDUE'
    | 'INSPECTION_FAILED'
    | 'ASSET_OUT_OF_SERVICE'
    | 'WARRANTY_EXPIRING'
    | 'CONTRACT_EXPIRING'
    | 'MATERIAL_SHORTAGE'
    | 'VENDOR_VISIT_DUE'
    | 'WORK_ORDER_AWAITING_VERIFICATION';
  severity: MaintenanceAlertSeverity;
  title: string;
  message: string;
  entityType: 'REQUEST' | 'WORK_ORDER' | 'PM_SCHEDULE' | 'INSPECTION' | 'CONTRACT' | 'ASSET' | 'PART';
  entityId: string;
  entityNumber: string;
  isResolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  actionHref?: string;
  createdAt: string;
}

// ============================================================================
// 9. DATA QUALITY & RECTIFICATION
// ============================================================================

export interface MaintenanceDataQualityIssue {
  id: string;
  ruleCode:
    | 'ORPHANED_ASSET_REFERENCE'
    | 'INVALID_LOCATION_REFERENCE'
    | 'MISSING_CAMPUS_ID'
    | 'DUPLICATE_PM_OCCURRENCE'
    | 'DUPLICATE_WORK_ORDER'
    | 'INVALID_STATUS_TRANSITION'
    | 'CLOSED_WO_WITHOUT_SUMMARY'
    | 'PARTS_CONSUMED_WITHOUT_ISSUE'
    | 'EXPIRED_CONTRACT_ACTIVE'
    | 'MISSING_INSPECTION_CLOSURE'
    | 'INVALID_TECHNICIAN_REFERENCE';
  severity: 'WARNING' | 'CRITICAL';
  description: string;
  entityType: string;
  entityId: string;
  entityNumber: string;
  suggestedAction: string;
  rectified: boolean;
  detectedAt: string;
}

// ============================================================================
// 10. MAINTENANCE SETTINGS
// ============================================================================

export interface MaintenanceSettings {
  organizationId: string;
  categories: MaintenanceCategory[];
  defaultSlaHoursByPriority: Record<MaintenancePriority, number>;
  preventiveLeadTimeDaysDefault: number;
  autoReserveInventoryOnApproval: boolean;
  requireInspectionForCriticalRepairs: boolean;
  requireSupervisorVerificationToClose: boolean;
  allowRequesterReopenWithinDays: number;
  warrantyWarningWindowDays: number;
  contractExpiryNoticeDays: number;
  notifyOnSlaBreach: boolean;
  notifyOnCriticalHazard: boolean;
  notifyOnMaterialShortage: boolean;
}

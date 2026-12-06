/**
 * The Great Garden School OS - School Operations, Assets & Inventory Architecture
 * Phase 18A: Production-grade multi-tenant asset registry, equipment tracking,
 * inventory stock-balance ledger, movements, stocktakes, verification, warranties,
 * alerts, data quality, and operational reporting.
 */

import { RoleType } from './auth';

// ============================================================================
// 1. ASSET CLASSIFICATION & CONDITIONS
// ============================================================================

export type AssetCondition =
  | 'NEW'
  | 'GOOD'
  | 'FAIR'
  | 'DAMAGED'
  | 'CRITICAL'
  | 'UNUSABLE';

export type AssetLifecycleStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'ASSIGNED'
  | 'IN_STORAGE'
  | 'IN_REPAIR'
  | 'LOST'
  | 'DAMAGED'
  | 'RETIRED'
  | 'DISPOSED'
  | 'PENDING_VERIFICATION'
  | 'TRANSFER_PENDING';

export type WarrantyStatus =
  | 'ACTIVE'
  | 'EXPIRING'
  | 'EXPIRED'
  | 'NOT_APPLICABLE';

export type DisposalStatus =
  | 'PROPOSED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'DISPOSED'
  | 'REJECTED';

export interface AssetCategory {
  id: string;
  organizationId: string;
  code: string; // e.g. "IT", "FURN", "LAB", "AV", "SPORTS"
  name: string; // "IT Equipment", "Furniture", "Laboratory"
  description: string;
  iconName?: string;
  active: boolean;
  classesCount?: number;
  totalAssetsCount?: number;
}

export interface AssetClass {
  id: string;
  organizationId: string;
  categoryId: string;
  categoryName: string;
  code: string; // "LAPTOP", "PROJECTOR", "DESK"
  name: string;
  description: string;
  serialRequired: boolean;
  warrantySupported: boolean;
  assignmentAllowed: boolean;
  barcodeRequired: boolean;
  checkFrequencyMonths: number;
  expectedUsefulLifeYears?: number;
  active: boolean;
}

// ============================================================================
// 2. CANONICAL SCHOOL ASSET MODEL
// ============================================================================

export interface SchoolAsset {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  assetNumber: string; // e.g. "TGG-AST-2026-000101" (unique, concurrency-safe)
  assetTag: string; // e.g. "AST-000101" (physical tag)
  barcodeOpaqueToken: string; // Opaque scanned payload "AST:opaque-uuid"
  categoryId: string;
  categoryName: string;
  assetClassId: string;
  assetClassName: string;
  name: string;
  description?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string; // Enforced unique if required by class
  
  // Finance reference foundation (NO PO/vendor management in 18A)
  acquisitionReference?: string;
  acquisitionDate: string; // YYYY-MM-DD
  purchaseValueReference?: number; // Restricted to authorized roles
  currency?: string;

  // Warranty
  warrantyStartDate?: string;
  warrantyEndDate?: string;
  warrantyProviderReference?: string;
  warrantyStatus: WarrantyStatus;

  // Current State
  currentCondition: AssetCondition;
  lifecycleStatus: AssetLifecycleStatus;

  // Spatial & Organizational Placement
  locationId: string;
  locationName: string; // e.g. "Science Wing - Lab 2 - Cabinet A"
  buildingName?: string;
  roomNumber?: string;
  departmentId: string;
  departmentName: string;

  // Custodian & Assignment (Canonical Employee or Student)
  custodianType?: 'EMPLOYEE' | 'STUDENT' | 'DEPARTMENT';
  custodianEmployeeId?: string;
  custodianEmployeeName?: string;
  assignedStudentId?: string;
  assignedStudentName?: string;
  assignedAt?: string;
  expectedReturnDate?: string;

  // Custom attributes (schema-safe key-value)
  customAttributes?: Record<string, string | number | boolean>;

  // Verification & Stocktake snapshots
  lastVerifiedDate?: string;
  lastVerifiedBy?: string;
  verificationStatus?: 'VERIFIED' | 'PENDING' | 'DISCREPANCY';

  // Notes & Documents
  notes?: string;
  documentReferences?: { id: string; title: string; docType: string; url?: string }[];
  photoUrl?: string;

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

// ============================================================================
// 3. ASSET ASSIGNMENTS & TRANSFERS
// ============================================================================

export interface AssetAssignment {
  id: string;
  organizationId: string;
  campusId: string;
  assetId: string;
  assetNumber: string;
  assetName: string;
  assigneeType: 'EMPLOYEE' | 'STUDENT' | 'DEPARTMENT';
  employeeId?: string;
  employeeName?: string;
  employeeCode?: string;
  studentId?: string;
  studentName?: string;
  studentRoll?: string;
  departmentId?: string;
  departmentName?: string;
  assignedDate: string;
  expectedReturnDate?: string;
  returnedDate?: string;
  conditionAtAssignment: AssetCondition;
  conditionAtReturn?: AssetCondition;
  assignedByUserId: string;
  assignedByUserName: string;
  returnedToUserId?: string;
  returnedToUserName?: string;
  missingAccessories?: string;
  status: 'ACTIVE' | 'RETURNED' | 'OVERDUE';
  notes?: string;
  createdAt: string;
}

export type AssetTransferStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'IN_TRANSIT'
  | 'RECEIVED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export interface AssetTransfer {
  id: string;
  organizationId: string;
  assetId: string;
  assetNumber: string;
  assetName: string;
  fromCampusId: string;
  fromCampusName: string;
  toCampusId: string;
  toCampusName: string;
  fromLocationId: string;
  fromLocationName: string;
  toLocationId: string;
  toLocationName: string;
  fromDepartmentId: string;
  fromDepartmentName: string;
  toDepartmentId: string;
  toDepartmentName: string;
  transferReason: string;
  status: AssetTransferStatus;
  requestedByUserId: string;
  requestedByUserName: string;
  requestedAt: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  approvedAt?: string;
  receivedByUserId?: string;
  receivedByUserName?: string;
  receivedAt?: string;
  rejectionReason?: string;
  notes?: string;
}

export interface AssetLocationHistory {
  id: string;
  organizationId: string;
  assetId: string;
  assetNumber: string;
  previousLocationId: string;
  previousLocationName: string;
  newLocationId: string;
  newLocationName: string;
  movedByUserId: string;
  movedByUserName: string;
  effectiveDate: string;
  reason: string;
  timestamp: string;
}

// ============================================================================
// 4. ASSET VERIFICATION & STOCKTAKE
// ============================================================================

export type VerificationResult =
  | 'VERIFIED'
  | 'MISMATCH'
  | 'MISSING'
  | 'UNEXPECTED'
  | 'WRONG_LOCATION'
  | 'WRONG_CUSTODIAN'
  | 'CONDITION_MISMATCH';

export interface AssetVerificationRecord {
  id: string;
  organizationId: string;
  campusId: string;
  assetId: string;
  assetNumber: string;
  assetName: string;
  expectedLocationId: string;
  actualLocationId: string;
  expectedCustodian?: string;
  actualCustodian?: string;
  expectedCondition: AssetCondition;
  observedCondition: AssetCondition;
  serialNumberVerified: boolean;
  result: VerificationResult;
  verifiedByUserId: string;
  verifiedByUserName: string;
  verifiedAt: string;
  notes?: string;
}

export type StocktakeSessionStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'COUNTING'
  | 'REVIEW'
  | 'RECONCILIATION'
  | 'FINALIZED'
  | 'CANCELLED';

export interface AssetStocktakeSession {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  sessionCode: string; // e.g. "AST-ST-2026-Q3"
  title: string;
  targetLocationId?: string;
  targetLocationName?: string;
  targetDepartmentId?: string;
  targetDepartmentName?: string;
  targetCategoryId?: string;
  assignedCounters: { userId: string; userName: string; role: string }[];
  status: StocktakeSessionStatus;
  expectedAssetsCount: number;
  verifiedAssetsCount: number;
  missingAssetsCount: number;
  discrepanciesCount: number;
  startedAt: string;
  finalizedAt?: string;
  finalizedByUserId?: string;
  finalizedByUserName?: string;
  notes?: string;
}

export interface AssetStocktakeDiscrepancy {
  id: string;
  sessionId: string;
  assetId: string;
  assetNumber: string;
  assetName: string;
  discrepancyType:
    | 'MISSING'
    | 'UNEXPECTED'
    | 'WRONG_LOCATION'
    | 'WRONG_CUSTODIAN'
    | 'CONDITION_MISMATCH'
    | 'DUPLICATE_TAG';
  expectedData: Record<string, any>;
  observedData: Record<string, any>;
  reconciliationAction?:
    | 'CONFIRM_FOUND'
    | 'RELABEL'
    | 'RELOCATE'
    | 'REASSIGN'
    | 'UPDATE_CONDITION'
    | 'MARK_MISSING'
    | 'INVESTIGATE';
  resolved: boolean;
  resolvedAt?: string;
  resolvedByUserId?: string;
  resolvedNotes?: string;
}

// ============================================================================
// 5. INVENTORY DOMAIN (STOCK BALANCES, LOCATIONS, MOVEMENTS)
// ============================================================================

export type InventoryUnitOfMeasure =
  | 'EACH'
  | 'BOX'
  | 'PACK'
  | 'KG'
  | 'LITER'
  | 'METER'
  | 'ROLL'
  | 'REAM'
  | 'OTHER';

export type StockStatus =
  | 'NORMAL'
  | 'LOW'
  | 'CRITICAL'
  | 'OUT_OF_STOCK';

export interface InventoryCategory {
  id: string;
  organizationId: string;
  code: string; // e.g. "STATIONERY", "LAB_SUPPLIES", "CLEANING", "CABLES"
  name: string;
  description: string;
  active: boolean;
}

export interface InventoryLocation {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  buildingName: string;
  roomName: string;
  binOrShelf: string; // "Aisle 3 - Shelf B"
  code: string; // "LOC-MAIN-WH1"
  responsibleDepartmentId?: string;
  responsibleDepartmentName?: string;
  active: boolean;
}

export interface InventoryItem {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  itemCode: string; // e.g. "TGG-INV-00101" (unique, concurrency-safe)
  sku: string; // "SKU-PAP-A4"
  barcodeOpaqueToken: string;
  itemName: string;
  description?: string;
  categoryId: string;
  categoryName: string;
  unitOfMeasure: InventoryUnitOfMeasure;
  reorderLevel: number; // e.g. 50
  minimumStock: number; // e.g. 20
  maximumStock: number; // e.g. 500
  currentAvailableStock: number; // Reconstructed from movement ledger
  stockStatus: StockStatus;
  allowNegativeStock: boolean; // Institutional configuration default false
  unitCostReference?: number;
  currency?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InventoryMovementType =
  | 'RECEIPT'
  | 'ISSUE'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'ADJUSTMENT_IN'
  | 'ADJUSTMENT_OUT'
  | 'RETURN'
  | 'DAMAGE'
  | 'LOSS'
  | 'COUNT_CORRECTION';

export interface InventoryMovement {
  id: string;
  organizationId: string;
  campusId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  movementType: InventoryMovementType;
  quantity: number; // Positive magnitude
  balanceAfter: number;
  unitOfMeasure: InventoryUnitOfMeasure;
  sourceLocationId?: string;
  sourceLocationName?: string;
  destinationLocationId?: string;
  destinationLocationName?: string;
  recipientDepartmentId?: string;
  recipientDepartmentName?: string;
  recipientEmployeeId?: string;
  recipientEmployeeName?: string;
  reason: string;
  referenceDocNumber?: string;
  actorUserId: string;
  actorUserName: string;
  timestamp: string;
  notes?: string;
}

export interface InventoryStocktakeSession {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  sessionCode: string; // e.g. "INV-ST-2026-Q3"
  title: string;
  locationId: string;
  locationName: string;
  targetCategoryId?: string;
  targetCategoryName?: string;
  assignedCounters: { userId: string; userName: string }[];
  isBlindCount: boolean;
  status: StocktakeSessionStatus;
  itemsExpectedCount: number;
  itemsCountedCount: number;
  totalVarianceQuantity: number;
  startedAt: string;
  finalizedAt?: string;
  finalizedByUserId?: string;
  finalizedByUserName?: string;
  notes?: string;
}

export interface InventoryStocktakeItemCount {
  id: string;
  sessionId: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  unitOfMeasure: InventoryUnitOfMeasure;
  expectedQuantity: number;
  countedQuantity: number;
  variance: number; // counted - expected
  varianceCategory: 'NONE' | 'SHORT' | 'OVER' | 'DAMAGED';
  reconciliationStatus: 'PENDING' | 'ACCEPTED' | 'RECOUNT_REQUESTED' | 'ADJUSTED';
  reconciliationMovementId?: string;
  countedByUserId: string;
  countedByUserName: string;
  countedAt: string;
  notes?: string;
}

// ============================================================================
// 6. OPERATIONS ALERTS & DATA QUALITY
// ============================================================================

export type OperationsAlertCategory =
  | 'STOCK'
  | 'ASSET'
  | 'TRANSFER'
  | 'VERIFICATION'
  | 'WARRANTY'
  | 'STOCKTAKE'
  | 'DATA_QUALITY';

export type OperationsAlertSeverity =
  | 'INFO'
  | 'WARNING'
  | 'CRITICAL';

export type OperationsAlertStatus =
  | 'OPEN'
  | 'ACKNOWLEDGED'
  | 'ASSIGNED'
  | 'RESOLVED';

export interface OperationsAlert {
  id: string;
  organizationId: string;
  campusId: string;
  category: OperationsAlertCategory;
  severity: OperationsAlertSeverity;
  title: string;
  message: string;
  referenceId?: string; // assetId or itemId
  referenceType?: 'ASSET' | 'INVENTORY_ITEM' | 'TRANSFER' | 'STOCKTAKE';
  status: OperationsAlertStatus;
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedByUserId?: string;
  resolvedAt?: string;
  resolvedByUserId?: string;
  resolutionNotes?: string;
}

export interface OperationsDataQualityIssue {
  id: string;
  domain: 'ASSET' | 'INVENTORY';
  issueType:
    | 'DUPLICATE_NUMBER'
    | 'DUPLICATE_TAG'
    | 'DUPLICATE_SERIAL'
    | 'MISSING_CAMPUS'
    | 'MISSING_CATEGORY'
    | 'INVALID_LOCATION'
    | 'INVALID_CUSTODIAN'
    | 'NEGATIVE_STOCK'
    | 'MISSING_UNIT'
    | 'ORPHAN_MOVEMENT'
    | 'EXPIRED_WARRANTY_ACTIVE'
    | 'UNRESOLVED_VARIANCE';
  severity: 'WARNING' | 'ERROR';
  recordId: string;
  recordIdentifier: string;
  description: string;
  suggestedAction: string;
  detectedAt: string;
  status: 'OPEN' | 'RESOLVED' | 'SUPPRESSED';
}

// ============================================================================
// 7. CORRECTION WORKFLOWS & SETTINGS
// ============================================================================

export type CorrectionRequestStatus =
  | 'REQUESTED'
  | 'REVIEW'
  | 'APPROVED'
  | 'CORRECTED'
  | 'REJECTED';

export interface AssetInventoryCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  entityType: 'ASSET' | 'INVENTORY_ITEM' | 'STOCK_BALANCE';
  entityId: string;
  entityIdentifier: string;
  correctionField: string;
  originalValue: any;
  requestedValue: any;
  reason: string;
  justificationNotes?: string;
  status: CorrectionRequestStatus;
  requestedByUserId: string;
  requestedByUserName: string;
  requestedAt: string;
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  reviewedAt?: string;
  reviewRemarks?: string;
}

export interface SchoolOperationsSettings {
  assetNumberPrefix: string; // e.g. "TGG-AST"
  assetTagPrefix: string; // e.g. "AST"
  inventoryCodePrefix: string; // e.g. "TGG-INV"
  defaultWarrantyAlertDays: number; // e.g. 30
  defaultVerificationFrequencyMonths: number; // e.g. 6
  allowNegativeStockGlobal: boolean; // default false
  requireTransferApproval: boolean; // default true
  requireAdjustmentApproval: boolean; // default true
  autoTriggerLowStockAlerts: boolean; // default true
  strictSerialEnforcement: boolean; // default true
}

// ============================================================================
// 8. DASHBOARD & REPORTING PROJECTIONS
// ============================================================================

export interface SchoolOperationsKPIs {
  totalAssetsCount: number;
  activeAssetsCount: number;
  assignedAssetsCount: number;
  inStorageAssetsCount: number;
  inRepairAssetsCount: number;
  missingAssetsCount: number;
  damagedAssetsCount: number;
  expiringWarrantiesCount: number;
  totalInventoryItemsCount: number;
  lowStockItemsCount: number;
  criticalStockItemsCount: number;
  outOfStockItemsCount: number;
  openStocktakesCount: number;
  unresolvedDiscrepanciesCount: number;
  openAlertsCount: number;
  dataQualityIssuesCount: number;
}

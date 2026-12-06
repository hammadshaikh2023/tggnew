/**
 * The Great Garden School OS - Fixed Asset Accounting & General Ledger Integration
 * Phase 18D: Production-grade multi-tenant fixed asset accounting, capitalization,
 * straight-line & declining-balance depreciation engine, books, journals, disposals,
 * impairments, reclassifications, CIP projects, reconciliation, and reports.
 */

import { RoleType } from './auth';

// ============================================================================
// 1. STATUS ENUMS & TYPES
// ============================================================================

export type FixedAssetAccountingStatus =
  | 'UNCLASSIFIED'
  | 'PENDING_CAPITALIZATION'
  | 'CAPITALIZED'
  | 'IN_SERVICE'
  | 'FULLY_DEPRECIATED'
  | 'IMPAIRED'
  | 'HELD_FOR_DISPOSAL'
  | 'DISPOSED'
  | 'WRITTEN_OFF';

export type CapitalizationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'CAPITALIZED'
  | 'REJECTED'
  | 'CANCELLED';

export type DepreciationMethod =
  | 'STRAIGHT_LINE'
  | 'DECLINING_BALANCE'
  | 'UNITS_OF_PRODUCTION';

export type DepreciationFrequency =
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'ANNUAL';

export type DepreciationConvention =
  | 'FULL_MONTH'
  | 'MID_MONTH'
  | 'NEXT_MONTH'
  | 'ACTUAL_DAYS';

export type DepreciationRunStatus =
  | 'DRAFT'
  | 'CALCULATING'
  | 'REVIEW'
  | 'APPROVED'
  | 'POSTED'
  | 'REVERSED'
  | 'CANCELLED';

export type DisposalType =
  | 'SALE'
  | 'SCRAP'
  | 'DONATION'
  | 'TRADE_IN'
  | 'WRITE_OFF'
  | 'OTHER';

export type DisposalStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'READY'
  | 'DISPOSED'
  | 'CANCELLED';

export type ImpairmentStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'REVIEWED'
  | 'APPROVED'
  | 'POSTED'
  | 'REVERSED';

export type CIPProjectStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'ON_HOLD'
  | 'READY_FOR_CAPITALIZATION'
  | 'CAPITALIZED'
  | 'CLOSED'
  | 'CANCELLED';

export type AssetJournalSourceType =
  | 'CAPITALIZATION'
  | 'DEPRECIATION'
  | 'DEPRECIATION_REVERSAL'
  | 'IMPAIRMENT'
  | 'IMPAIRMENT_REVERSAL'
  | 'RECLASSIFICATION'
  | 'DISPOSAL'
  | 'WRITE_OFF'
  | 'CIP_TRANSFER';

export type AssetJournalStatus =
  | 'DRAFT'
  | 'VALIDATED'
  | 'APPROVED'
  | 'POSTED'
  | 'REVERSED'
  | 'VOIDED';

// ============================================================================
// 2. FIXED ASSET ACCOUNTING PROFILE
// ============================================================================

export interface CapitalizedCostComponent {
  id: string;
  name: string; // e.g. "Invoice Purchase Price", "Freight & Delivery", "Specialized Rigging & Installation"
  amountMinor: number; // minor currency units (cents)
  sourceType: 'PURCHASE_ORDER' | 'GOODS_RECEIPT' | 'SUPPLIER_INVOICE' | 'DIRECT_INVOICE' | 'INTERNAL_WORK';
  sourceReference: string; // Document number
  isCapitalized: boolean; // true = capitalized into base, false = expensed
  date: string; // YYYY-MM-DD
}

export interface FixedAssetAccountingProfile {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  
  // Link to Phase 18A canonical SchoolAsset source of truth
  assetId: string;
  assetNumber: string; // e.g. "TGG-AST-2026-000101"
  assetName: string;
  assetTag: string;
  
  assetClassId: string;
  assetClassName: string;
  
  // Parent-child component assets
  isComponent: boolean;
  parentAssetId?: string;
  parentAssetNumber?: string;
  componentIds?: string[];
  
  accountingStatus: FixedAssetAccountingStatus;
  capitalizationStatus: CapitalizationStatus;
  
  acquisitionDate: string; // YYYY-MM-DD
  inServiceDate: string; // YYYY-MM-DD
  capitalizationDate?: string; // YYYY-MM-DD
  
  // Minor currency units (e.g. cents)
  originalCostMinor: number;
  capitalizedAdditionalCostMinor: number;
  totalCapitalizedCostMinor: number;
  residualValueMinor: number;
  
  usefulLifeMonths: number;
  remainingLifeMonths: number;
  
  depreciationMethod: DepreciationMethod;
  depreciationFrequency: DepreciationFrequency;
  depreciationConvention: DepreciationConvention;
  
  // Financial balances (in minor units)
  accumulatedDepreciationMinor: number;
  currentBookValueMinor: number;
  impairmentAmountMinor: number;
  netBookValueMinor: number; // totalCapitalizedCost - accumulatedDepreciation - impairment
  
  currency: string;
  depreciationBookId: string;
  depreciationBookName: string;
  
  // GL Account Mappings
  assetAccountId: string; // e.g. "1510 - IT Equipment Capital"
  accumulatedDepreciationAccountId: string; // e.g. "1519 - Accum Depr IT Equipment"
  depreciationExpenseAccountId: string; // e.g. "6510 - Depreciation Expense IT"
  gainLossAccountId: string; // e.g. "8100 - Gain/Loss on Asset Disposal"
  
  // Accounting Dimensions
  costCenterId?: string;
  costCenterName?: string;
  fundId?: string;
  fundName?: string;
  departmentId?: string;
  departmentName?: string;
  projectId?: string;
  projectName?: string;
  
  costComponents: CapitalizedCostComponent[];
  
  sourceType: 'PROCUREMENT_PO' | 'GOODS_RECEIPT' | 'CIP_PROJECT' | 'DIRECT_CAPITALIZATION' | 'DONATION';
  sourceReference: string;
  
  capitalizationRecordId?: string;
  capitalizationRecordNumber?: string;
  lastDepreciationRunId?: string;
  lastDepreciationDate?: string;
  
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 3. CAPITALIZATION RECORD
// ============================================================================

export interface AssetCapitalizationRecord {
  id: string;
  recordNumber: string; // TGG-CAP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  
  assetId: string;
  assetNumber: string;
  assetName: string;
  
  assetClassId: string;
  assetClassName: string;
  
  sourceType: 'PROCUREMENT_PO' | 'GOODS_RECEIPT' | 'CIP_PROJECT' | 'DIRECT_ACQUISITION';
  sourceReference: string;
  vendorId?: string;
  vendorName?: string;
  
  acquisitionCostMinor: number;
  additionalCapitalizedCostMinor: number;
  totalCapitalizedAmountMinor: number;
  residualValueMinor: number;
  
  proposedInServiceDate: string;
  usefulLifeMonths: number;
  depreciationMethod: DepreciationMethod;
  depreciationBookId: string;
  
  costComponents: CapitalizedCostComponent[];
  
  // Account mappings
  assetAccountId: string;
  clearingAccountId: string; // AP Clearing / WIP Clearing
  
  status: CapitalizationStatus;
  
  submittedBy: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  reviewNotes?: string;
  
  journalEntryId?: string;
  journalEntryNumber?: string;
  
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 4. DEPRECIATION BOOKS & SCHEDULES
// ============================================================================

export interface DepreciationBook {
  id: string;
  organizationId: string;
  code: string; // e.g. "STATUTORY", "MANAGEMENT", "TAX"
  name: string;
  description: string;
  currency: string;
  fiscalCalendarName: string;
  defaultMethod: DepreciationMethod;
  defaultFrequency: DepreciationFrequency;
  defaultConvention: DepreciationConvention;
  isPrimary: boolean;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
}

export interface AssetDepreciationScheduleEntry {
  id: string;
  accountingProfileId: string;
  assetId: string;
  assetNumber: string;
  assetName: string;
  depreciationBookId: string;
  
  periodKey: string; // e.g. "2026-09"
  periodName: string; // e.g. "September 2026"
  fiscalYear: number;
  
  openingNBVMinor: number;
  depreciationAmountMinor: number;
  accumulatedDepreciationMinor: number;
  closingNBVMinor: number;
  
  depreciationRunId?: string;
  depreciationRunNumber?: string;
  journalEntryId?: string;
  journalEntryNumber?: string;
  
  status: 'SCHEDULED' | 'CALCULATED' | 'POSTED' | 'REVERSED';
  postedAt?: string;
}

export interface DepreciationRun {
  id: string;
  runNumber: string; // TGG-DEP-YYYY-NNNNNN
  organizationId: string;
  campusId?: string; // Optional campus filter or "all"
  campusName?: string;
  
  depreciationBookId: string;
  depreciationBookName: string;
  
  periodKey: string; // "2026-09"
  periodName: string;
  fiscalYear: number;
  calculationDate: string;
  
  status: DepreciationRunStatus;
  
  totalAssetsProcessed: number;
  totalDepreciationMinor: number;
  currency: string;
  
  entries: AssetDepreciationScheduleEntry[];
  exceptionsCount: number;
  exceptionsLog?: string[];
  
  journalEntryId?: string;
  journalEntryNumber?: string;
  
  preparedBy: string;
  preparedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  postedBy?: string;
  postedAt?: string;
  reversedBy?: string;
  reversedAt?: string;
  reversalReason?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface DepreciationReversal {
  id: string;
  reversalNumber: string;
  depreciationRunId: string;
  depreciationRunNumber: string;
  reason: string;
  reversalJournalId: string;
  reversalJournalNumber: string;
  authorizedBy: string;
  reversedAt: string;
}

// ============================================================================
// 5. ASSET TRANSFERS & RECLASSIFICATIONS
// ============================================================================

export interface AssetReclassification {
  id: string;
  reclassificationNumber: string; // TGG-REC-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  
  assetId: string;
  assetNumber: string;
  assetName: string;
  
  previousAssetClassId: string;
  previousAssetClassName: string;
  newAssetClassId: string;
  newAssetClassName: string;
  
  previousAssetAccountId: string;
  newAssetAccountId: string;
  
  previousCostCenterId?: string;
  newCostCenterId?: string;
  
  effectiveDate: string;
  reason: string;
  
  carryingValueMinor: number;
  accumulatedDepreciationMinor: number;
  
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'POSTED' | 'CANCELLED';
  
  journalEntryId?: string;
  journalEntryNumber?: string;
  
  submittedBy: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. CAPITAL WORK IN PROGRESS (CIP)
// ============================================================================

export interface CIPCostItem {
  id: string;
  description: string;
  amountMinor: number;
  date: string;
  sourceType: 'INVOICE' | 'PO' | 'PAYROLL' | 'INTERNAL_WORK';
  sourceReference: string;
  vendorName?: string;
  isEligibleForCapitalization: boolean;
}

export interface CapitalWorkInProgressProject {
  id: string;
  projectNumber: string; // TGG-CIP-YYYY-NNNNNN
  name: string;
  description: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  
  targetAssetClassId: string;
  targetAssetClassName: string;
  
  startDate: string;
  expectedCompletionDate: string;
  actualCompletionDate?: string;
  
  approvedBudgetMinor: number;
  accumulatedCostsMinor: number;
  currency: string;
  
  costItems: CIPCostItem[];
  
  status: CIPProjectStatus;
  
  capitalizedAssetId?: string;
  capitalizedAssetNumber?: string;
  capitalizationRecordId?: string;
  capitalizationRecordNumber?: string;
  
  projectManager: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. ASSET DISPOSALS & WRITE-OFFS
// ============================================================================

export interface AssetDisposal {
  id: string;
  disposalNumber: string; // TGG-DSP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  
  assetId: string;
  assetNumber: string;
  assetName: string;
  
  disposalType: DisposalType;
  disposalDate: string;
  reason: string;
  authorizedBy: string;
  
  // Financial computations (in minor currency units)
  originalCapitalizedCostMinor: number;
  accumulatedDepreciationMinor: number;
  impairmentToDateMinor: number;
  netBookValueMinor: number; // Cost - AccDepr - Impairment
  
  grossProceedsMinor: number;
  sellingOrRemovalCostsMinor: number;
  netProceedsMinor: number; // Proceeds - SellingCosts
  
  gainLossAmountMinor: number; // NetProceeds - NetBookValue (> 0 Gain, < 0 Loss)
  isGain: boolean;
  
  buyerOrRecipientName?: string;
  settlementReference?: string;
  
  status: DisposalStatus;
  
  approvalNotes?: string;
  approvedAt?: string;
  
  journalEntryId?: string;
  journalEntryNumber?: string;
  
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 8. ASSET IMPAIRMENT
// ============================================================================

export interface AssetImpairmentReview {
  id: string;
  reviewNumber: string; // TGG-IMP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  
  assetId: string;
  assetNumber: string;
  assetName: string;
  
  reviewDate: string;
  reason: string; // e.g. "Severe water damage from roof leak", "Technological obsolescence"
  
  carryingAmountMinor: number; // NBV before impairment
  recoverableAmountMinor: number; // Fair value less disposal cost
  impairmentLossMinor: number; // CarryingAmount - RecoverableAmount
  
  status: ImpairmentStatus;
  
  reviewerEmployeeId: string;
  reviewerName: string;
  approvedBy?: string;
  approvedAt?: string;
  
  journalEntryId?: string;
  journalEntryNumber?: string;
  
  supportingDocumentUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 9. GENERAL LEDGER INTEGRATION & BALANCED JOURNALS
// ============================================================================

export interface AssetJournalLine {
  id: string;
  accountId: string; // Chart of Accounts code
  accountName: string;
  debitMinor: number;
  creditMinor: number;
  costCenterId?: string;
  departmentId?: string;
  fundId?: string;
  projectId?: string;
  assetId?: string;
  assetNumber?: string;
  description: string;
}

export interface AssetJournalEntry {
  id: string;
  journalNumber: string; // TGG-JRN-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  
  fiscalPeriodKey: string; // e.g. "2026-09"
  journalDate: string; // YYYY-MM-DD
  
  sourceType: AssetJournalSourceType;
  sourceEntityId: string;
  sourceEntityNumber: string;
  
  description: string;
  currency: string;
  
  lines: AssetJournalLine[];
  totalDebitMinor: number;
  totalCreditMinor: number;
  isBalanced: boolean;
  
  status: AssetJournalStatus;
  
  createdByName: string;
  createdAt: string;
  approvedByName?: string;
  approvedAt?: string;
  postedByName?: string;
  postedAt?: string;
  reversalJournalId?: string;
  reversalReason?: string;
}

// ============================================================================
// 10. FIXED ASSET RECONCILIATION & DATA QUALITY
// ============================================================================

export type ReconciliationExceptionSeverity = 'WARNING' | 'CRITICAL';

export interface ReconciliationException {
  id: string;
  exceptionType:
    | 'OPERATIONAL_ASSET_MISSING_ACCOUNTING'
    | 'ACCOUNTING_MISSING_OPERATIONAL_ASSET'
    | 'UNPOSTED_CAPITALIZATION'
    | 'UNPOSTED_DEPRECIATION'
    | 'UNBALANCED_JOURNAL'
    | 'CLOSED_PERIOD_EXCEPTION'
    | 'COST_MISMATCH'
    | 'CAMPUS_MISMATCH'
    | 'DISPOSAL_MISMATCH'
    | 'DUPLICATE_PERIOD_DEPRECIATION'
    | 'MISSING_ACCOUNT_MAPPING'
    | 'NEGATIVE_BOOK_VALUE';
  severity: ReconciliationExceptionSeverity;
  title: string;
  description: string;
  entityType: 'ASSET' | 'PROFILE' | 'JOURNAL' | 'DEPRECIATION' | 'DISPOSAL';
  entityId: string;
  entityNumber: string;
  suggestedAction: string;
  status: 'OPEN' | 'RESOLVED' | 'IGNORED';
  detectedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

// ============================================================================
// 11. PERIOD-END CHECKLIST
// ============================================================================

export interface PeriodEndChecklistItem {
  stepNumber: number;
  title: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FLAGGED';
  completedAt?: string;
  completedByName?: string;
  notes?: string;
}

// ============================================================================
// 12. CONFIGURATION POLICIES & CAPITAL ASSET CLASSES
// ============================================================================

export interface CapitalAssetClassConfig {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string;
  defaultUsefulLifeMonths: number;
  defaultDepreciationMethod: DepreciationMethod;
  defaultResidualValuePercent: number;
  capitalizationThresholdMinor: number; // e.g. $1,000 = 100000
  assetAccountId: string;
  accumulatedDepreciationAccountId: string;
  depreciationExpenseAccountId: string;
  gainLossAccountId: string;
  active: boolean;
}

export interface FixedAssetPolicyConfig {
  organizationId: string;
  minimumCapitalizationThresholdMinor: number; // $1,000.00
  defaultDepreciationMethod: DepreciationMethod;
  defaultDepreciationFrequency: DepreciationFrequency;
  defaultDepreciationConvention: DepreciationConvention;
  allowProspectiveUsefulLifeAdjustment: boolean;
  requireSupervisorApprovalForCapitalization: boolean;
  requireDualApprovalForDisposal: boolean;
  lockDepreciationToOpenFiscalPeriods: boolean;
  currency: string;
}

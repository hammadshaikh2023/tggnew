/**
 * The Great Garden School OS - Library Inventory Audit, Stocktake, Analytics & Intelligence Types (Phase 14D)
 * Enterprise-grade data contracts for physical stocktaking, discrepancies, recounts, adjustments,
 * executive analytics, collection health, alert center, and reporting intelligence.
 */

import { CopyCondition, CopyStatus, AcquisitionSource, MemberType } from './library';
import { RoleType } from './auth';

export type LibraryInventoryAuditStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'COUNTING'
  | 'REVIEW'
  | 'RECONCILIATION'
  | 'FINALIZED'
  | 'CANCELLED';

export type LibraryInventoryAuditScopeType =
  | 'ENTIRE_BRANCH'
  | 'SECTION'
  | 'RACK'
  | 'SHELF'
  | 'CATEGORY'
  | 'COLLECTION'
  | 'SELECTED_COPIES';

export type AuditScopeType = LibraryInventoryAuditScopeType;

export interface LibraryInventoryAuditScope {
  scopeType: LibraryInventoryAuditScopeType;
  section?: string;
  rack?: string;
  shelf?: string;
  categoryId?: string;
  categoryName?: string;
  collectionId?: string;
  collectionName?: string;
  selectedCopyIds?: string[];
  description?: string;
}

export type SnapshotVerificationStatus =
  | 'NOT_VERIFIED'
  | 'VERIFIED'
  | 'MISSING'
  | 'WRONG_LOCATION'
  | 'WRONG_BRANCH'
  | 'CONDITION_MISMATCH';

export interface LibraryInventorySnapshotItem {
  id: string;
  auditId: string;
  copyId: string;
  bookId: string;
  bookTitle: string;
  primaryAuthorName: string;
  accessionNumber: string;
  barcode: string;
  branchId: string;
  branchName: string;
  locationId?: string;
  locationCode?: string;
  locationSummary?: string;
  expectedCondition: CopyCondition;
  expectedStatus: CopyStatus;
  verificationStatus: SnapshotVerificationStatus;
  observedCondition?: CopyCondition;
  actualLocationSummary?: string;
  verifiedAt?: string;
  verifiedById?: string;
  verifiedByName?: string;
  notes?: string;
}

export type StocktakeVerificationMethod =
  | 'BARCODE_SCAN'
  | 'MANUAL_ENTRY'
  | 'LOCATION_CHECK';

export interface LibraryInventoryVerification {
  id: string;
  auditId: string;
  copyId: string;
  accessionNumber: string;
  barcode: string;
  bookTitle: string;
  method: StocktakeVerificationMethod;
  actualBranchId: string;
  actualBranchName: string;
  actualLocationCode?: string;
  actualLocationSummary?: string;
  observedCondition: CopyCondition;
  verifiedById: string;
  verifiedByName: string;
  verifiedAt: string;
  notes?: string;
  isDuplicateScan?: boolean;
  isUnexpected?: boolean;
}

export type LibraryInventoryDiscrepancyType =
  | 'MISSING_COPY'
  | 'UNEXPECTED_COPY'
  | 'WRONG_LOCATION'
  | 'WRONG_BRANCH'
  | 'CONDITION_MISMATCH'
  | 'DUPLICATE_RECORD'
  | 'BARCODE_MISMATCH'
  | 'ACCESSION_MISMATCH'
  | 'OTHER';

export type LibraryInventoryDiscrepancyStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'CONFIRMED'
  | 'RESOLVED'
  | 'WAIVED'
  | 'CLOSED';

export interface LibraryInventoryRecount {
  id: string;
  discrepancyId: string;
  auditId: string;
  attemptNumber: number;
  requestedById: string;
  requestedByName: string;
  requestedAt: string;
  assignedAuditorId?: string;
  assignedAuditorName?: string;
  completedById?: string;
  completedByName?: string;
  completedAt?: string;
  result: 'PENDING' | 'CONFIRMED_DISCREPANCY' | 'FOUND_AND_VERIFIED' | 'FALSE_ALARM';
  notes: string;
}

export type DiscrepancyResolutionAction =
  | 'RECOUNT'
  | 'UPDATE_LOCATION'
  | 'INITIATE_TRANSFER'
  | 'MARK_MISSING'
  | 'MARK_LOST'
  | 'UPDATE_CONDITION'
  | 'CORRECT_BARCODE'
  | 'CORRECT_CATALOG'
  | 'WAIVE_WITH_REASON';

export interface LibraryInventoryDiscrepancy {
  id: string;
  auditId: string;
  auditNumber: string;
  copyId?: string;
  bookId?: string;
  bookTitle?: string;
  accessionNumber?: string;
  barcode?: string;
  type: LibraryInventoryDiscrepancyType;
  status: LibraryInventoryDiscrepancyStatus;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  expectedValue: string;
  observedValue: string;
  recountRequested: boolean;
  recountCount: number;
  recounts?: LibraryInventoryRecount[];
  resolutionAction?: DiscrepancyResolutionAction;
  resolutionNotes?: string;
  resolvedById?: string;
  resolvedByName?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryInventoryAdjustment {
  id: string;
  auditId: string;
  discrepancyId: string;
  copyId: string;
  accessionNumber: string;
  actionType:
    | 'STATUS_CHANGE'
    | 'LOCATION_UPDATE'
    | 'BRANCH_TRANSFER'
    | 'CONDITION_UPDATE'
    | 'BARCODE_CORRECTION'
    | 'WAIVE';
  previousState: Record<string, any>;
  newState: Record<string, any>;
  authorizedById: string;
  authorizedByName: string;
  authorizedAt: string;
  reason: string;
}

export interface LibraryInventoryAudit {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  branchId: string;
  branchName: string;
  auditNumber: string; // e.g. AUD-2026-0001
  name: string;
  startDate: string;
  endDate?: string;
  scope: LibraryInventoryAuditScope;
  status: LibraryInventoryAuditStatus;
  freezeActive: boolean;
  freezeNotes?: string;
  expectedTotalCopies: number;
  verifiedCopiesCount: number;
  missingCopiesCount: number;
  unexpectedCopiesCount: number;
  wrongLocationCount: number;
  wrongBranchCount: number;
  conditionMismatchCount: number;
  discrepancyCount: number;
  resolvedDiscrepancyCount: number;
  inventoryAccuracyRate: number; // e.g. 98.5 (%)
  createdById: string;
  createdByName: string;
  finalizedById?: string;
  finalizedByName?: string;
  finalizedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// ALERTS & OPERATIONAL INTELLIGENCE
// ==========================================

export type LibraryAlertType =
  | 'INVENTORY_DISCREPANCY'
  | 'OVERDUE_SPIKE'
  | 'FINE_ANOMALY'
  | 'LICENSE_EXPIRY'
  | 'DIGITAL_RESOURCE_FAILURE'
  | 'MEMBERSHIP_EXPIRY'
  | 'LARGE_RESERVATION_QUEUE'
  | 'HIGH_LOST_COUNT'
  | 'MAINTENANCE_BACKLOG';

export interface LibraryAlert {
  id: string;
  organizationId: string;
  campusId: string;
  branchId?: string;
  branchName?: string;
  type: LibraryAlertType;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  description?: string;
  message: string;
  metricValue?: number | string;
  thresholdValue?: number | string;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'NEW' | 'DISMISSED';
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolvedByName?: string;
  resolutionNotes?: string;
  actionUrl?: string;
}

export type LibraryOperationalAlert = LibraryAlert;

export interface LibraryAlertThresholdConfig {
  overdueCountThreshold: number; // e.g. 5
  overdueLoansCountTrigger?: number;
  reservationQueueThreshold: number; // e.g. 3
  reservationQueueBottleneckCount?: number;
  licenseExpiryDaysThreshold: number; // e.g. 30
  digitalLicenseExpiryDaysNotice?: number;
  inventoryAccuracyMinPercent: number; // e.g. 95%
  inventoryAccuracyMinimumPercent?: number;
  lostCopiesMaxThreshold: number; // e.g. 5
  damagedCopiesMaxThreshold: number; // e.g. 5
  damagedCopiesMaintenanceLimit?: number;
  unreturnedClearanceHoldCount: number; // e.g. 1
}

export type LibraryAlertThresholds = LibraryAlertThresholdConfig;

// ==========================================
// SCHEDULED REPORTS & EXPORTS
// ==========================================

export type ReportType =
  | 'ACCESSION_REGISTER'
  | 'MISSING_LOST_BOOKS'
  | 'DAMAGED_MAINTENANCE'
  | 'CIRCULATION_MASTER_JOURNAL'
  | 'FINE_RECOVERY_LEDGER'
  | 'DIGITAL_ENGAGEMENT'
  | 'EXECUTIVE_STOCKTAKE_CERTIFICATE';

export interface LibraryReportDefinition {
  id: ReportType | string;
  name?: string;
  title: string;
  category: string;
  scope?: string;
  description: string;
  supportsBranchFilter?: boolean;
  supportsDateRange?: boolean;
  formats?: Array<'PDF' | 'CSV' | 'TSV'>;
  allowedFormats?: ('CSV' | 'EXCEL' | 'PDF')[];
  defaultBranchFilter?: boolean;
}

export type LibraryReportFrequency =
  | 'DAILY'
  | 'WEEKLY'
  | 'MONTHLY'
  | 'TERMLY'
  | 'ACADEMIC_YEAR';

export interface LibraryScheduledReport {
  id: string;
  title: string;
  reportType: string;
  frequency: LibraryReportFrequency;
  branchId?: string;
  branchName?: string;
  recipients: { role: RoleType; name: string; email: string }[];
  lastRunAt?: string;
  nextRunAt: string;
  format: 'PDF' | 'CSV' | 'EXCEL';
  status: 'ACTIVE' | 'PAUSED';
  createdById: string;
  createdByName: string;
  createdAt: string;
}

// ==========================================
// EXECUTIVE DASHBOARD & ANALYTICS INTERFACES
// ==========================================

export interface LibraryExecutiveMetrics {
  totalCollectionSize: number;
  physicalCopiesCount: number;
  digitalResourcesCount: number;
  availableCopyRate: number; // %
  loanUtilizationRate: number; // %
  overdueRate: number; // %
  lossRate: number; // %
  damageRate: number; // %
  reservationFulfillmentRate: number; // %
  averageReservationWaitDays: number;
  latestInventoryAccuracy: number; // %
  activePatronsCount: number;
  activePatronEngagementRate: number; // %
  totalDigitalViews: number;
  activeLicensesCount: number;
  licenseUtilizationRate: number; // %
  unsettledFinesMinor: number;
}

export interface AcquisitionAnalyticsSummary {
  totalAcquisitionsCount: number;
  totalCopiesAcquired: number;
  totalTitlesAcquired: number;
  totalAcquisitionSpendMinor: number;
  averageCostPerCopyMinor: number;
  averageCostPerTitleMinor: number;
  operationalCostPerLoanMinor: number;
  bySource: {
    source: AcquisitionSource;
    count: number;
    copiesCount: number;
    spendMinor: number;
  }[];
  byCategory: {
    categoryName: string;
    copiesCount: number;
    spendMinor: number;
  }[];
  byBranch: {
    branchName: string;
    copiesCount: number;
    spendMinor: number;
  }[];
  monthlyTrend: {
    monthLabel: string;
    copiesCount: number;
    spendMinor: number;
  }[];
}

export interface CollectionGrowthAnalytics {
  startingCollectionCopies: number;
  newCopiesAdded: number;
  copiesWithdrawn: number;
  currentCollectionCopies: number;
  netGrowthRatePercent: number;
  compositionByCategory: {
    name: string;
    titlesCount: number;
    copiesCount: number;
    percentOfTotal: number;
  }[];
  compositionBySubject: {
    subject: string;
    copiesCount: number;
  }[];
  compositionByLanguage: {
    language: string;
    copiesCount: number;
  }[];
  compositionByGrade: {
    gradeLevel: string;
    copiesCount: number;
  }[];
  compositionByFormat: {
    format: string;
    count: number;
  }[];
  topPublishers: {
    publisherName: string;
    titlesCount: number;
    copiesCount: number;
  }[];
  topAuthors: {
    authorName: string;
    titlesCount: number;
    copiesCount: number;
  }[];
}

export interface AdvancedCirculationAnalytics {
  totalCirculationEvents: number;
  totalLoansAllTime: number;
  activeLoansCount: number;
  returnedLoansCount: number;
  renewedLoansCount: number;
  overdueLoansCount: number;
  lostLoansCount: number;
  damagedLoansCount: number;
  averageLoanDurationDays: number;
  returnPunctualityRatePercent: number;
  mostBorrowedTitles: {
    bookId: string;
    title: string;
    author: string;
    borrowCount: number;
    activeLoans: number;
  }[];
  mostReservedTitles: {
    bookId: string;
    title: string;
    author: string;
    reservationCount: number;
    currentlyWaiting: number;
  }[];
  frequentlyRenewedTitles: {
    title: string;
    renewalCount: number;
  }[];
  zeroCirculationTitlesCount: number;
  underutilizedTitles: {
    bookId: string;
    title: string;
    acquisitionDate: string;
    copiesCount: number;
  }[];
}

export interface MemberEngagementAnalytics {
  totalRegisteredMembers: number;
  activeMembersCount: number;
  membersWithActiveLoans: number;
  membersWithReservations: number;
  membersWithFines: number;
  membersSuspendedCount: number;
  byMemberType: {
    type: MemberType;
    total: number;
    active: number;
    borrowers: number;
  }[];
}

export interface BranchOperationalAnalytics {
  branchId: string;
  branchName: string;
  code: string;
  totalTitles: number;
  totalCopies: number;
  availableCopies: number;
  activeLoans: number;
  overdueLoans: number;
  reservationsWaiting: number;
  unsettledFinesMinor: number;
  latestInventoryAccuracy: number;
}

export interface ShelfUtilizationAnalytics {
  locationId: string;
  code: string;
  branchName: string;
  section: string;
  rack: string;
  shelf: string;
  capacity: number;
  copiesCount: number;
  utilizationPercent: number;
  status: 'OPTIMAL' | 'NEAR_CAPACITY' | 'OVER_CAPACITY' | 'UNDER_UTILIZED';
}

export interface CollectionHealthMetrics {
  catalogCompletenessPercent: number;
  barcodeCoveragePercent: number;
  locationIntegrityPercent: number;
  conditionIntegrityPercent: number;
  duplicateCandidateTitlesCount: number;
  uncataloguedCopiesCount: number;
  lostCopiesRatioPercent: number;
  damagedCopiesRatioPercent: number;
  overallHealthScore: number; // 0 - 100
  issuesBySeverity: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

export interface CatalogMergeCandidate {
  id: string;
  primaryBookId: string;
  primaryBookTitle: string;
  primaryAuthor: string;
  primaryIsbn: string;
  duplicateBookId: string;
  duplicateBookTitle: string;
  duplicateAuthor: string;
  duplicateIsbn: string;
  matchReason: 'IDENTICAL_ISBN' | 'FUZZY_TITLE_AND_AUTHOR' | 'MANUAL_FLAG';
  status: 'PENDING_REVIEW' | 'MERGED' | 'DISMISSED';
}

export interface OfflineStocktakeQueueItem {
  id: string;
  auditId: string;
  barcodeOrAccession: string;
  observedCondition: CopyCondition;
  verifiedAt: string;
  deviceId: string;
  actorId: string;
  actorName: string;
  status: 'QUEUED' | 'SYNCED' | 'FAILED';
  errorReason?: string;
}

/**
 * The Great Garden School OS - Phase 22A
 * Unified Executive Command Center, Cross-Module Analytics & Institutional Reporting Types
 * Multi-tenant, campus-isolated enterprise definitions.
 */

import { RoleType } from './auth';

export const DEFAULT_ORG_ID = 'org_the_great_garden';
export const DEFAULT_CAMPUS_ID = 'campus_tgg_main';

// ============================================================================
// 1. DATA FRESHNESS & CACHE MODEL
// ============================================================================

export type DataFreshnessStatus =
  | 'REAL_TIME'
  | 'RECENT'
  | 'SCHEDULED'
  | 'STALE'
  | 'UNAVAILABLE';

export interface FreshnessMetadata {
  status: DataFreshnessStatus;
  lastRefreshedAt: string;
  sourceModule: string;
  sourceStatus: 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE';
  cacheHit?: boolean;
}

// ============================================================================
// 2. EXECUTIVE FILTERS
// ============================================================================

export interface ExecutiveDashboardFilters {
  organizationId: string;
  campusId?: string; // 'all' or specific campus ID
  academicYearId?: string;
  termId?: string;
  dateRangePreset?: 'today' | 'this_week' | 'this_month' | 'term_to_date' | 'academic_year' | 'custom';
  startDate?: string;
  endDate?: string;
  gradeLevel?: string;
  classSectionId?: string;
  departmentId?: string;
  currency?: string; // Grouping currency (USD, PKR, etc.)
  status?: string;
}

// ============================================================================
// 3. EXECUTIVE KPI DEFINITIONS
// ============================================================================

export interface ExecutiveKPI {
  id: string;
  title: string;
  category:
    | 'POPULATION'
    | 'ACADEMICS'
    | 'ADMISSIONS'
    | 'FINANCE'
    | 'WORKFORCE'
    | 'OPERATIONS'
    | 'SAFETY'
    | 'IT'
    | 'CANTEEN_STORE'
    | 'COMMUNICATION';
  value: number | string;
  formattedValue: string;
  unit?: string;
  currency?: string;
  sourceService: string;
  calculationMethod: string;
  applicableWindow: string;
  scope: string;
  lastUpdatedAt: string;
  requiredPermission: {
    module: string;
    action: string;
  };
  freshness: FreshnessMetadata;
  drillDownRoute?: string;
  trend?: {
    currentPeriodValue: number;
    previousPeriodValue: number;
    absoluteDifference: number;
    percentageDifference: number | null;
    isPositiveTrend: boolean;
    comparisonAvailable: boolean;
  };
}

// ============================================================================
// 4. EXECUTIVE ALERT MODEL
// ============================================================================

export type ExecutiveAlertSeverity = 'INFO' | 'WARNING' | 'URGENT' | 'CRITICAL';

export interface ExecutiveAlert {
  alertId: string;
  organizationId: string;
  campusId?: string;
  sourceModule:
    | 'admissions'
    | 'attendance'
    | 'finance'
    | 'procurement'
    | 'inventory'
    | 'maintenance'
    | 'transport'
    | 'library'
    | 'hr'
    | 'canteen'
    | 'school_store'
    | 'safety'
    | 'front_office'
    | 'it'
    | 'communication'
    | 'lms';
  sourceEntity: string;
  sourceEntityId: string;
  category: string;
  severity: ExecutiveAlertSeverity;
  title: string;
  summary: string;
  detectedAt: string;
  lastUpdatedAt: string;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED_AT_SOURCE';
  sourceLink: string;
  requiredPermission: {
    module: string;
    action: string;
  };
  recommendedAuthorizedAction?: string;
  // Acknowledgement tracking (separate from source incident resolution)
  acknowledgedAt?: string;
  acknowledgedByUserId?: string;
  acknowledgedByName?: string;
  acknowledgementNotes?: string;
}

// ============================================================================
// 5. DOMAIN SUMMARY PROJECTIONS
// ============================================================================

export interface AcademicAnalyticsSummary {
  totalEnrolledStudents: number;
  studentsByGrade: Record<string, number>;
  activeFacultyCount: number;
  overallAttendanceRate: number; // percentage
  publishedAssessmentsCount: number;
  pendingMarksApprovalCount: number;
  publishedLmsCoursesCount: number;
  publishedLmsLessonsCount: number;
  completedLearningActivitiesCount: number;
  formativeEvidenceCount: number;
  pendingOutcomeModerationReviews: number;
  freshness: FreshnessMetadata;
}

export interface AdmissionsAnalyticsSummary {
  inquiriesCount: number;
  applicationsCount: number;
  evaluationsInProgress: number;
  pendingInterviews: number;
  offersIssued: number;
  acceptedOffers: number;
  conversionRatePercentage: number;
  incompleteApplications: number;
  campusCapacityUtilizationPercentage: number;
  freshness: FreshnessMetadata;
}

export interface FinanceAnalyticsSummary {
  isRestricted: boolean;
  currencySummaries: Array<{
    currency: string;
    invoicedMinor: number;
    invoicedFormatted: string;
    collectedMinor: number;
    collectedFormatted: string;
    outstandingMinor: number;
    outstandingFormatted: string;
    overdueMinor: number;
    overdueFormatted: string;
    receiptsCount: number;
    refundsCount: number;
    reconciliationExceptionsCount: number;
  }>;
  pendingFinancialApprovalsCount: number;
  procurementCommitmentMinor: number;
  procurementCommitmentFormatted: string;
  fixedAssetsNetBookValueMinor: number;
  fixedAssetsNetBookValueFormatted: string;
  canteenSalesRevenueMinor: number;
  canteenSalesRevenueFormatted: string;
  storeSalesRevenueMinor: number;
  storeSalesRevenueFormatted: string;
  freshness: FreshnessMetadata;
}

export interface WorkforceAnalyticsSummary {
  isRestricted: boolean;
  totalActiveHeadcount: number;
  teachingFacultyCount: number;
  nonTeachingStaffCount: number;
  workforceAttendanceRate: number;
  pendingLeaveRequestsCount: number;
  pendingDocumentVerificationsCount: number;
  payrollStatus: 'DRAFT' | 'CALCULATED' | 'APPROVED' | 'DISBURSED' | 'LOCKED';
  freshness: FreshnessMetadata;
}

export interface OperationsAnalyticsSummary {
  openMaintenanceRequestsCount: number;
  openWorkOrdersCount: number;
  criticalSlaBreachedWorkOrdersCount: number;
  assetsUnderMaintenanceCount: number;
  overdueInspectionsCount: number;
  lowStockInventoryItemsCount: number;
  pendingProcurementRequisitionsCount: number;
  overduePurchaseOrdersCount: number;
  canteenOrdersBacklogCount: number;
  canteenFoodSafetyViolationsCount: number;
  storeFulfillmentBacklogCount: number;
  storeShortagesCount: number;
  storeReturnExchangePendingCount: number;
  transportActiveTripsCount: number;
  visitorsOnCampusTodayCount: number;
  pendingStudentGateReleasesCount: number;
  freshness: FreshnessMetadata;
}

export interface SafetyAndITAnalyticsSummary {
  campusSafetyStatus: string;
  activeEmergencyIncidentsCount: number;
  openSafetyCorrectiveActionsCount: number;
  upcomingDrillsCount: number;
  overdueSafetyInspectionsCount: number;
  activeItIncidentsCount: number;
  criticalItIncidentsCount: number;
  activeOutagesCount: number;
  slaBreachedTicketsCount: number;
  pendingChangeRequestsCount: number;
  freshness: FreshnessMetadata;
}

export interface InstitutionalDataQualitySummary {
  totalIssuesCount: number;
  issuesBySeverity: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  issuesByDomain: {
    STUDENTS: number;
    ACADEMICS: number;
    FINANCE: number;
    HR: number;
    INVENTORY_PROCUREMENT: number;
    STORE: number;
    CANTEEN: number;
    SAFETY_IT: number;
  };
  sampleIssues: Array<{
    id: string;
    domain: string;
    rule: string;
    entityId: string;
    description: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    remediationAction: string;
    sourceLink: string;
  }>;
  freshness: FreshnessMetadata;
}

// ============================================================================
// 6. DASHBOARD PREFERENCES & CONFIGURATION
// ============================================================================

export interface ExecutiveDashboardConfig {
  userId: string;
  organizationId: string;
  defaultCampusId: string;
  preferredSections: string[];
  visibleKpiIds: string[];
  alertSeverityFilter: ExecutiveAlertSeverity[];
  refreshIntervalSeconds: number; // 0 for manual only
  updatedAt: string;
}

// ============================================================================
// 7. CROSS-MODULE REPORTS
// ============================================================================

export interface CrossModuleReportDefinition {
  id: string;
  reportNumber: number;
  title: string;
  category: 'Strategic' | 'Operational' | 'Compliance' | 'Fiscal & Asset' | 'Safety & Facilities';
  description: string;
  requiredModule: string;
  requiredAction: string;
}

export interface CrossModuleReportResult {
  reportId: string;
  title: string;
  generatedAt: string;
  organizationId: string;
  campusId?: string;
  totalRecords: number;
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, any>>;
  csvContent: string;
}

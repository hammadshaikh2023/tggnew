/**
 * The Great Garden School OS - Phase 15C Payroll Types
 * Production-grade Payroll Engine: Salary structures, components, proration,
 * attendance & leave integration, overtime, arrears, loans, payslips, and finance handoff.
 */

import { StaffCategory } from './employee';
import { PaymentMethodType } from './finance';
import { RoleType } from './auth';

export type PayFrequency =
  | 'MONTHLY'
  | 'SEMI_MONTHLY'
  | 'WEEKLY'
  | 'BI_WEEKLY'
  | 'DAILY'
  | 'HOURLY';

export type SalaryBasis = 'HOURLY' | 'DAILY' | 'MONTHLY' | 'ANNUAL';

export type SalaryComponentCategory =
  | 'EARNING'
  | 'DEDUCTION'
  | 'EMPLOYER_CONTRIBUTION'
  | 'MEMO_ONLY';

export type SalaryCalculationType =
  | 'FIXED'
  | 'PERCENT_OF_BASIC'
  | 'PERCENT_OF_GROSS'
  | 'PERCENT_OF_COMPONENT'
  | 'PER_DAY'
  | 'PER_HOUR'
  | 'PER_MINUTE'
  | 'UNIT_AMOUNT'
  | 'FORMULA_REFERENCE';

export type ProrationRule = 'CALENDAR_DAYS' | 'WORKING_DAYS' | 'SCHEDULED_DAYS' | 'NONE';

export type RoundingRule = 'ROUND_NEAREST' | 'ROUND_UP' | 'ROUND_DOWN' | 'NO_ROUNDING';

export type PayrollEligibilityStatus = 'ELIGIBLE' | 'EXEMPT' | 'SUSPENDED' | 'PENDING_ONBOARDING';

export type PayrollProfileStatus = 'ACTIVE' | 'ON_HOLD' | 'INACTIVE';

export type SalaryChangeStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'EFFECTIVE'
  | 'CANCELLED';

export type PayrollPeriodStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'PROCESSING'
  | 'CALCULATED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'LOCKED'
  | 'PAID'
  | 'CLOSED'
  | 'CANCELLED';

export type PayrollRunStatus =
  | 'DRAFT'
  | 'PROCESSING'
  | 'CALCULATED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'LOCKED'
  | 'FAILED';

export type PaymentBatchStatus =
  | 'PREPARED'
  | 'SUBMITTED'
  | 'PROCESSING'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'FAILED'
  | 'RECONCILIATION_REQUIRED';

export type LoanAdvanceStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED';

export type CorrectionRequestStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ADJUSTMENT_CREATED';

export type ExceptionSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ExceptionStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'WAIVED';

/**
 * Configurable Salary Component Definition
 */
export interface SalaryComponent {
  id: string;
  organizationId: string;
  campusId?: string;
  code: string; // e.g. "BASIC", "HRA", "TRANS", "OVERTIME", "UNPAID_LEAVE"
  name: string;
  category: SalaryComponentCategory;
  calculationType: SalaryCalculationType;
  defaultAmountMinor: number;
  percentage?: number;
  formulaReference?: string;
  targetComponentCode?: string; // For PERCENT_OF_COMPONENT
  isTaxable: boolean;
  isPensionable: boolean;
  includeInOvertimeCalculation: boolean;
  prorationRule: ProrationRule;
  roundingRule: RoundingRule;
  capMinor?: number;
  minMinor?: number;
  maxMinor?: number;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string; // YYYY-MM-DD
  displayOrder: number;
  isActive: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Component configuration inside a Salary Structure
 */
export interface SalaryStructureComponentConfig {
  componentId: string;
  componentCode: string;
  componentName: string;
  category: SalaryComponentCategory;
  calculationType: SalaryCalculationType;
  amountMinor: number;
  percentage?: number;
  displayOrder: number;
  isMandatory: boolean;
  targetComponentCode?: string;
}

/**
 * Reusable Salary Structure
 */
export interface SalaryStructure {
  id: string;
  organizationId: string;
  campusId?: string;
  code: string; // e.g. "STRUCT-FACULTY-SR", "STRUCT-ADMIN-STD"
  name: string;
  description?: string;
  payrollGroupId?: string;
  currency: string;
  components: SalaryStructureComponentConfig[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Employee Payroll Profile (links Employee to Salary Structure & Payment configuration)
 */
export interface EmployeePayrollProfile {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  payrollGroupId: string;
  payrollGroupName: string;
  salaryStructureId: string;
  salaryStructureName: string;
  paymentFrequency: PayFrequency;
  paymentMethod: PaymentMethodType;
  bankDetailsMasked?: {
    bankName: string;
    accountTitle: string;
    accountNumberMasked: string; // e.g. "•••• •••• 4892"
    routingOrIbanMasked?: string;
  };
  currency: string;
  salaryBasis: SalaryBasis;
  baseSalaryMinor: number; // Base salary in minor units (e.g. 15000000 PKR for 150,000)
  hourlyRateMinor?: number;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string;
  payrollEligibility: PayrollEligibilityStatus;
  taxProfileId?: string;
  taxProfileName?: string;
  payrollStatus: PayrollProfileStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Effective-Dated Salary Change Record & Workflow
 */
export interface SalaryChangeRecord {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string;
  previousBaseSalaryMinor: number;
  newBaseSalaryMinor: number;
  previousSalaryStructureId?: string;
  newSalaryStructureId: string;
  reason: string;
  status: SalaryChangeStatus;
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  auditReference?: string;
  createdAt: string;
}

/**
 * Configurable Payroll Group (Organization-scoped)
 */
export interface PayrollGroup {
  id: string;
  organizationId: string;
  campusId?: string;
  code: string; // e.g. "GRP-FACULTY-MTH", "GRP-STAFF-MTH"
  name: string;
  frequency: PayFrequency;
  cutoffDay: number; // e.g. 25th of month
  payDay: number; // e.g. 30th / 1st of month
  defaultSalaryBasis: SalaryBasis;
  currency: string;
  description?: string;
  applicableCategories: StaffCategory[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payroll Period / Calendar
 */
export interface PayrollPeriod {
  id: string;
  organizationId: string;
  campusId?: string;
  periodCode: string; // e.g. "PR-2026-M09", "PR-2026-M10"
  payrollGroupId: string;
  payrollGroupName: string;
  frequency: PayFrequency;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  cutoffDate: string; // YYYY-MM-DD
  payDate: string; // YYYY-MM-DD
  calendarDays: number;
  workingDays: number;
  currency?: string;
  status: PayrollPeriodStatus;
  approvedBy?: string;
  approvedAt?: string;
  lockedBy?: string;
  lockedAt?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Line item in a payroll calculation snapshot
 */
export interface PayrollLineItem {
  id: string;
  componentId?: string;
  code: string; // e.g. "BASIC", "HRA", "OVERTIME", "UNPAID_LEAVE"
  name: string;
  category: SalaryComponentCategory;
  calculationType: SalaryCalculationType;
  rateOrPercent?: number;
  units?: number; // e.g. hours or days
  amountMinor: number; // Integer minor units
  sourceReference?: string; // Links to attendance/leave/loan/bonus ID
  notes?: string;
}

/**
 * Immutable Employee Payroll Calculation Snapshot
 */
export interface EmployeePayrollSnapshot {
  id: string;
  payrollRunId: string;
  payrollPeriodId: string;
  periodCode: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  designationName: string;
  staffCategory: StaffCategory;
  isTeachingFaculty: boolean;
  currency: string;
  salaryBasis: SalaryBasis;
  baseSalaryMinor: number;
  prorationFactor: number; // 0.0 to 1.0
  prorationReason?: string;
  effectiveWorkingDays: number;
  totalWorkingDaysInPeriod: number;

  // Granular line items
  earnings: PayrollLineItem[];
  deductions: PayrollLineItem[];
  employerContributions: PayrollLineItem[];

  // Attendance & operations input capture
  attendanceInputs: {
    scheduledDays: number;
    workedDays: number;
    workedMinutes: number;
    lateMinutes: number;
    earlyDepartureMinutes: number;
    overtimeMinutes: number;
    unpaidLeaveDays: number;
    unexcusedAbsenceDays: number;
  };

  // Aggregated totals in minor units
  grossPayMinor: number;
  totalDeductionsMinor: number;
  netPayMinor: number;
  totalEmployerContributionsMinor: number;
  totalEmployerCostMinor: number;

  // Status & exceptions
  hasExceptions: boolean;
  exceptions: string[];
  payslipGenerated: boolean;
  payslipId?: string;
  calculatedAt: string;
}

/**
 * Payroll Run Execution Record (Supports multiple versions v1, v2)
 */
export interface PayrollRun {
  id: string;
  organizationId: string;
  campusId: string;
  payrollPeriodId: string;
  periodCode: string;
  payrollGroupId: string;
  payrollGroupName: string;
  version: number; // e.g. 1, 2, 3
  status: PayrollRunStatus;
  currency: string;
  totalEligibleEmployees: number;
  processedCount: number;
  exceptionCount: number;

  // Macro Totals (Integer minor units)
  totalGrossPayMinor: number;
  totalEmployeeDeductionsMinor: number;
  totalNetPayMinor: number;
  totalEmployerContributionsMinor: number;
  totalEmployerCostMinor: number;
  totalOvertimePayMinor: number;
  totalUnpaidLeaveDeductionsMinor: number;
  totalBonusesMinor: number;
  totalArrearsMinor: number;

  changeReason?: string;
  previousVersionId?: string;
  differenceSummary?: string;
  runBy: string;
  runAt: string;
  approvedBy?: string;
  approvedAt?: string;
  lockedBy?: string;
  lockedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Payroll Exception for Audit & Review
 */
export interface PayrollException {
  id: string;
  payrollRunId: string;
  payrollPeriodId: string;
  periodCode: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  severity: ExceptionSeverity;
  code: string; // e.g. "ERR_NO_SALARY_STRUCT", "WARN_NEGATIVE_NET", "WARN_HIGH_OVERTIME"
  title: string;
  description: string;
  status: ExceptionStatus;
  resolutionAction?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

/**
 * One-time or Recurring Bonus Record
 */
export interface PayrollBonus {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  bonusType:
    | 'PERFORMANCE'
    | 'ATTENDANCE'
    | 'FESTIVAL'
    | 'TEACHING_EXCELLENCE'
    | 'SIGNING'
    | 'SPECIAL';
  name: string;
  amountMinor: number;
  currency: string;
  effectivePeriodCode: string; // e.g. "PR-2026-M09"
  reason: string;
  isRecurring: boolean;
  isTaxable: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PROCESSED' | 'CANCELLED';
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
}

/**
 * Salary Arrears Record (Backdated adjustments)
 */
export interface PayrollArrear {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  sourcePeriodCode: string; // The past period where salary was owed
  targetPeriodCode: string; // The period where arrear is paid
  amountMinor: number;
  currency: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'CANCELLED';
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
}

/**
 * Employee Loan & Salary Advance Recovery Record
 */
export interface EmployeeLoanAdvance {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  type: 'SALARY_ADVANCE' | 'EMPLOYEE_LOAN' | 'EMERGENCY_ASSISTANCE';
  principalAmountMinor: number;
  monthlyInstallmentMinor: number;
  recoveredAmountMinor: number;
  outstandingBalanceMinor: number;
  currency: string;
  startPeriodCode: string;
  endPeriodCode: string;
  deductionPriority: number; // lower number = higher priority
  status: LoanAdvanceStatus;
  purpose: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Configurable Recurring Deduction (e.g. Welfare fund, Insurance)
 */
export interface RecurringDeduction {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  code: string;
  name: string;
  amountMinor: number;
  currency: string;
  startPeriodCode: string;
  endPeriodCode?: string;
  deductionPriority: number;
  isActive: boolean;
  reason: string;
  createdAt: string;
}

/**
 * Data-Driven Tax Profile Configuration
 */
export interface PayrollTaxProfile {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  jurisdiction: string; // e.g. "FEDERAL_TAX_2026", "UAE_EXEMPT", "REGIONAL_STATUTORY"
  brackets: {
    lowerMinor: number;
    upperMinor: number;
    ratePercent: number;
    fixedBaseMinor: number;
  }[];
  standardExemptionMinor: number;
  effectiveFrom: string;
  isActive: boolean;
  notes?: string;
}

/**
 * Institutional Generated Payslip Entity
 */
export interface Payslip {
  id: string;
  payslipNumber: string; // e.g. "PS-2026-09-0012"
  payrollRunId: string;
  payrollPeriodId: string;
  periodCode: string;
  payDate: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  designationName: string;
  staffCategory: StaffCategory;
  joiningDate: string;
  paymentMethod: PaymentMethodType;
  bankDetailsMasked?: string;
  currency: string;

  // Breakdown line items
  earnings: PayrollLineItem[];
  deductions: PayrollLineItem[];
  employerContributions: PayrollLineItem[];

  // Attendance summary
  attendanceSummary: {
    scheduledDays: number;
    workedDays: number;
    workedHours: number;
    overtimeHours: number;
    unpaidLeaveDays: number;
    lateMinutes: number;
  };

  // Totals in minor units
  grossPayMinor: number;
  totalDeductionsMinor: number;
  netPayMinor: number;
  netPayInWords: string;
  employerTotalCostMinor: number;

  status: 'GENERATED' | 'PUBLISHED' | 'ACCESSED' | 'PAID';
  publishedAt?: string;
  accessedAt?: string;
  createdAt: string;
}

/**
 * Payment Batch Preparation (Handoff to Finance)
 */
export interface PayrollPaymentBatch {
  id: string;
  batchNumber: string; // e.g. "PB-2026-M09-01"
  organizationId: string;
  campusId: string;
  payrollPeriodId: string;
  periodCode: string;
  currency: string;
  totalEmployees: number;
  totalAmountMinor: number;
  status: PaymentBatchStatus;
  entries: PayrollPaymentBatchEntry[];
  financeReferenceId?: string; // Reference to Finance journal/payment record
  financeJournalReference?: string;
  bankExportFileGenerated: boolean;
  createdById: string;
  createdByName: string;
  createdAt: string;
  processedAt?: string;
}

export interface PayrollPaymentBatchEntry {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  netAmountMinor: number;
  currency: string;
  paymentMethod: PaymentMethodType;
  destinationDetailsMasked: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  transactionReference?: string;
  failureReason?: string;
}

/**
 * Controlled Post-Lock Payroll Correction Request
 */
export interface PayrollCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  targetPeriodCode: string;
  correctionType:
    | 'ADDITIONAL_EARNING'
    | 'DEDUCTION_REVERSAL'
    | 'OVERPAYMENT_RECOVERY'
    | 'UNDERPAYMENT_ARREAR'
    | 'TAX_ADJUSTMENT';
  amountMinor: number;
  currency: string;
  reason: string;
  status: CorrectionRequestStatus;
  appliedInPeriodCode?: string;
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
}

/**
 * Accounting Integration Handoff References for Finance Journal
 */
export interface PayrollAccountingHandoff {
  id: string;
  payrollRunId: string;
  periodCode: string;
  organizationId: string;
  campusId: string;
  entries: {
    accountCode: string;
    accountName: string;
    type: 'EXPENSE' | 'LIABILITY';
    debitMinor: number;
    creditMinor: number;
    description: string;
  }[];
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  isBalanced: boolean;
  financeHandoffStatus: 'PREPARED' | 'COMMITTED_TO_FINANCE' | 'RECONCILED';
  committedAt?: string;
  createdAt: string;
}

/**
 * Descriptive Analytics / Metrics summary
 */
export interface PayrollAnalyticsSummary {
  periodCode: string;
  totalEmployees: number;
  grossPayrollMinor: number;
  netPayrollMinor: number;
  deductionsMinor: number;
  employerCostMinor: number;
  overtimeCostMinor: number;
  unpaidLeaveDeductionsMinor: number;
  bonusesMinor: number;
  arrearsMinor: number;
  averageGrossMinor: number;
  averageNetMinor: number;
  departmentDistribution: {
    departmentName: string;
    employeeCount: number;
    totalGrossMinor: number;
    percentageOfTotal: number;
  }[];
  costTrend: {
    periodCode: string;
    grossMinor: number;
    netMinor: number;
    employerCostMinor: number;
  }[];
  monthOverMonthVariance: {
    grossChangeMinor: number;
    grossChangePercent: number;
    netChangeMinor: number;
    netChangePercent: number;
    headcountChange: number;
  };
}

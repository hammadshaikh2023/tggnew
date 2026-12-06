/**
 * The Great Garden School OS - HR Analytics & Workforce Intelligence Service
 * Aggregates headcount, tenure, movement, compliance, performance, alerts,
 * 20 standard management reports, and data quality defect audits.
 */

import {
  HeadcountBreakdown,
  WorkforceMovementMetrics,
  TenureDistribution,
  ComplianceMetrics,
  PerformanceCycleMetrics,
  HRManagementDashboardData,
  HRAlertItem,
  HRDataQualityItem,
} from '../../types/hrIntelligence';
import { UserSession } from '../../types/auth';
import { employeeService } from './employeeService';
import { hrDocumentService } from './hrDocumentService';
import { hrPerformanceService } from './hrPerformanceService';
import { hrComplianceService } from './hrComplianceService';
import { SEED_HR_ALERTS } from '../../db/hrIntelligenceSeeds';

const STORAGE_KEYS = {
  ALERTS: 'tgg_hr_alerts_v1',
};

export interface ReportDefinition {
  id: string;
  code: string;
  name: string;
  category: 'WORKFORCE' | 'DOCUMENTS' | 'COMPLIANCE' | 'PERFORMANCE' | 'DEVELOPMENT' | 'OPERATIONS' | 'AUDIT';
  description: string;
  columns: { key: string; label: string }[];
}

export const HR_STANDARD_REPORTS: ReportDefinition[] = [
  {
    id: 'rep_01',
    code: 'HR_REPORT_HEADCOUNT_MASTER',
    name: 'Master Workforce Register & Headcount Analysis',
    category: 'WORKFORCE',
    description: 'Complete employee census with designation, department, campus, employment type, and active status.',
    columns: [
      { key: 'employeeCode', label: 'Employee Code' },
      { key: 'fullName', label: 'Employee Name' },
      { key: 'departmentName', label: 'Department' },
      { key: 'designationTitle', label: 'Designation' },
      { key: 'staffCategory', label: 'Staff Category' },
      { key: 'employmentType', label: 'Employment Type' },
      { key: 'joiningDate', label: 'Joining Date' },
      { key: 'status', label: 'Lifecycle Status' },
    ],
  },
  {
    id: 'rep_02',
    code: 'HR_REPORT_EMPLOYEE_DIRECTORY',
    name: 'Institutional Staff Directory & Emergency Contacts',
    category: 'WORKFORCE',
    description: 'Campus directory with corporate email, work phone, department location, and emergency point of contact.',
    columns: [
      { key: 'employeeCode', label: 'Code' },
      { key: 'fullName', label: 'Full Name' },
      { key: 'departmentName', label: 'Department' },
      { key: 'workEmail', label: 'Institutional Email' },
      { key: 'workPhone', label: 'Work Extension / Phone' },
      { key: 'emergencyContact', label: 'Emergency Contact' },
    ],
  },
  {
    id: 'rep_03',
    code: 'HR_REPORT_DOCUMENT_EXPIRY',
    name: 'Document Expiration & Renewal Schedule',
    category: 'DOCUMENTS',
    description: 'Critical schedule of contracts, passports, teaching credentials, and visas expiring within 90 days.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'departmentName', label: 'Department' },
      { key: 'documentType', label: 'Document Type' },
      { key: 'title', label: 'Document Title' },
      { key: 'expiryDate', label: 'Expiry Date' },
      { key: 'daysRemaining', label: 'Days Remaining' },
      { key: 'alertLevel', label: 'Alert Severity' },
    ],
  },
  {
    id: 'rep_04',
    code: 'HR_REPORT_DOCUMENT_VERIFICATION',
    name: 'Document Verification Audit & Pending Queue',
    category: 'DOCUMENTS',
    description: 'Audit log of documents pending review, verified credentials, and rejected submissions with reasons.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'title', label: 'Title' },
      { key: 'documentType', label: 'Type' },
      { key: 'version', label: 'Current Version' },
      { key: 'status', label: 'Verification Status' },
      { key: 'verifiedBy', label: 'Verified By' },
      { key: 'verifiedAt', label: 'Verification Date' },
    ],
  },
  {
    id: 'rep_05',
    code: 'HR_REPORT_QUALIFICATIONS_REGISTER',
    name: 'Academic Credentials, Degrees & Qualifications Register',
    category: 'DOCUMENTS',
    description: 'Accredited university degrees, doctoral credentials, and academic field of study across faculty.',
    columns: [
      { key: 'employeeName', label: 'Faculty / Staff' },
      { key: 'qualificationLevel', label: 'Level' },
      { key: 'degreeTitle', label: 'Degree Title' },
      { key: 'fieldOfStudy', label: 'Field of Study' },
      { key: 'institution', label: 'Institution' },
      { key: 'graduationYear', label: 'Graduation Year' },
      { key: 'verificationStatus', label: 'Verified' },
    ],
  },
  {
    id: 'rep_06',
    code: 'HR_REPORT_LICENSES_CERTIFICATIONS',
    name: 'Professional Certifications & State Licenses Registry',
    category: 'DOCUMENTS',
    description: 'Active professional teaching licenses, driver commercial endorsements, medical nursing credentials.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'licenseTitle', label: 'License / Certification' },
      { key: 'issuingAuthority', label: 'Issuing Authority' },
      { key: 'licenseNumber', label: 'Credential Number' },
      { key: 'expiryDate', label: 'Expiry Date' },
      { key: 'status', label: 'License Status' },
    ],
  },
  {
    id: 'rep_07',
    code: 'HR_REPORT_COMPLIANCE_STATUS',
    name: 'Regulatory Staff Compliance Matrix & Health Status',
    category: 'COMPLIANCE',
    description: 'Institutional compliance audit per employee showing compliant, expiring, or missing mandatory items.',
    columns: [
      { key: 'employeeCode', label: 'Code' },
      { key: 'employeeName', label: 'Employee Name' },
      { key: 'departmentName', label: 'Department' },
      { key: 'staffCategory', label: 'Category' },
      { key: 'overallStatus', label: 'Compliance Health' },
      { key: 'compliantItems', label: 'Compliant Items' },
      { key: 'totalMandatory', label: 'Mandatory Items' },
      { key: 'defects', label: 'Action Required' },
    ],
  },
  {
    id: 'rep_08',
    code: 'HR_REPORT_SAFEGUARDING_AUDIT',
    name: 'Mandatory Child Safeguarding & Duty-of-Care Audit',
    category: 'COMPLIANCE',
    description: 'Safeguarding credential status across all staff with direct student interaction.',
    columns: [
      { key: 'employeeName', label: 'Staff Member' },
      { key: 'departmentName', label: 'Department' },
      { key: 'staffCategory', label: 'Staff Category' },
      { key: 'safeguardingStatus', label: 'Safeguarding Credential' },
      { key: 'completionDate', label: 'Completion Date' },
      { key: 'expiryDate', label: 'Recertification Due' },
    ],
  },
  {
    id: 'rep_09',
    code: 'HR_REPORT_PERFORMANCE_SUMMARY',
    name: 'Annual Appraisal Completion & Rating Distribution',
    category: 'PERFORMANCE',
    description: 'Cycle review status, self-assessment completion, manager reviews, and deterministic score distribution.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'cycleName', label: 'Performance Cycle' },
      { key: 'managerName', label: 'Evaluating Manager' },
      { key: 'status', label: 'Appraisal Stage' },
      { key: 'goalScore', label: 'Goal Score' },
      { key: 'competencyScore', label: 'Competency Score' },
      { key: 'overallScore', label: 'Final Score' },
      { key: 'isAcknowledged', label: 'Staff Acknowledged' },
    ],
  },
  {
    id: 'rep_10',
    code: 'HR_REPORT_GOAL_PROGRESS',
    name: 'Institutional Strategic Goals & Progress Milestone Report',
    category: 'PERFORMANCE',
    description: 'Faculty and leadership operational and pedagogical goals with weight and progress percentages.',
    columns: [
      { key: 'employeeName', label: 'Goal Owner' },
      { key: 'title', label: 'Goal Title' },
      { key: 'category', label: 'Goal Category' },
      { key: 'weight', label: 'Weight (%)' },
      { key: 'targetValue', label: 'Target Metric' },
      { key: 'currentValue', label: 'Current Progress' },
      { key: 'progressPercent', label: 'Progress (%)' },
      { key: 'status', label: 'Status' },
    ],
  },
  {
    id: 'rep_11',
    code: 'HR_REPORT_DEVELOPMENT_PLANS',
    name: 'Staff Professional Development & Growth Plans Register',
    category: 'DEVELOPMENT',
    description: 'Individual growth plans, competencies targeted, recommended courses, and target completion dates.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'objective', label: 'Growth Objective' },
      { key: 'competencyOrSkill', label: 'Competency Focus' },
      { key: 'actionItem', label: 'Action Item' },
      { key: 'targetDate', label: 'Target Completion' },
      { key: 'status', label: 'Plan Status' },
    ],
  },
  {
    id: 'rep_12',
    code: 'HR_REPORT_TRAINING_HOURS',
    name: 'Professional Development & In-Service Training Hours Register',
    category: 'DEVELOPMENT',
    description: 'Verified professional development hours accrued per department and employee.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'trainingTitle', label: 'Course / Training' },
      { key: 'provider', label: 'Provider' },
      { key: 'category', label: 'Category' },
      { key: 'durationHours', label: 'Accrued Hours' },
      { key: 'status', label: 'Status' },
      { key: 'isVerified', label: 'HR Verified' },
    ],
  },
  {
    id: 'rep_13',
    code: 'HR_REPORT_NEW_HIRES_ONBOARDING',
    name: 'New Hires & Probationary Onboarding Tracker',
    category: 'WORKFORCE',
    description: 'Staff joining within the last 12 months, probation progress, and onboarding checklist completion.',
    columns: [
      { key: 'employeeCode', label: 'Code' },
      { key: 'fullName', label: 'Full Name' },
      { key: 'departmentName', label: 'Department' },
      { key: 'joiningDate', label: 'Hire Date' },
      { key: 'probationEnd', label: 'Probation End Date' },
      { key: 'onboardingCompleted', label: 'Checklist Completed' },
      { key: 'status', label: 'Status' },
    ],
  },
  {
    id: 'rep_14',
    code: 'HR_REPORT_SEPARATIONS_ATTRITION',
    name: 'Employee Separations, Resignations & Turnover Analysis',
    category: 'WORKFORCE',
    description: 'Historical workforce attrition, resignation notices, retirements, and offboarding clearances.',
    columns: [
      { key: 'employeeCode', label: 'Code' },
      { key: 'fullName', label: 'Employee' },
      { key: 'departmentName', label: 'Department' },
      { key: 'separationType', label: 'Separation Reason' },
      { key: 'noticeDate', label: 'Notice Date' },
      { key: 'lastWorkingDay', label: 'Last Working Day' },
      { key: 'clearanceStatus', label: 'Offboarding Status' },
    ],
  },
  {
    id: 'rep_15',
    code: 'HR_REPORT_TENURE_SENIORITY',
    name: 'Workforce Seniority & Long-Service Recognition Register',
    category: 'WORKFORCE',
    description: 'Employee tenure rankings, years of institutional service, and upcoming long-service milestones.',
    columns: [
      { key: 'employeeCode', label: 'Code' },
      { key: 'fullName', label: 'Employee Name' },
      { key: 'departmentName', label: 'Department' },
      { key: 'joiningDate', label: 'Joining Date' },
      { key: 'yearsOfService', label: 'Years of Service' },
      { key: 'milestoneDue', label: 'Next Recognition Milestone' },
    ],
  },
  {
    id: 'rep_16',
    code: 'HR_REPORT_DEPARTMENTAL_HEADCOUNT',
    name: 'Departmental Staffing Capacity & Teacher-to-Staff Ratio',
    category: 'OPERATIONS',
    description: 'Departmental full-time equivalency (FTE), headcount capacity, and structural staff composition.',
    columns: [
      { key: 'departmentName', label: 'Department Name' },
      { key: 'headOfDepartment', label: 'Head of Department' },
      { key: 'teachingFaculty', label: 'Teaching Faculty' },
      { key: 'supportStaff', label: 'Support & Admin Staff' },
      { key: 'totalStaff', label: 'Total Headcount' },
    ],
  },
  {
    id: 'rep_17',
    code: 'HR_REPORT_CONTRACT_STATUS',
    name: 'Employment Contract Renewal & Expiry Forecast',
    category: 'OPERATIONS',
    description: 'Forward-looking forecast of fixed-term appointment contracts due for renewal or extension.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'departmentName', label: 'Department' },
      { key: 'contractType', label: 'Contract Type' },
      { key: 'startDate', label: 'Start Date' },
      { key: 'endDate', label: 'Expiration Date' },
      { key: 'renewalStatus', label: 'Action Required' },
    ],
  },
  {
    id: 'rep_18',
    code: 'HR_REPORT_ATTENDANCE_LEAVE_SUMMARY',
    name: 'Workforce Attendance Rate & Leave Balance Overview',
    category: 'OPERATIONS',
    description: 'Cross-module summary of institutional staff presence rates, annual leave utilization, and sick leaves.',
    columns: [
      { key: 'employeeName', label: 'Employee' },
      { key: 'departmentName', label: 'Department' },
      { key: 'attendanceRate', label: 'Attendance Rate (%)' },
      { key: 'annualLeaveTaken', label: 'Annual Leave Taken' },
      { key: 'sickLeaveTaken', label: 'Sick Leave Taken' },
      { key: 'leaveBalance', label: 'Balance Remaining' },
    ],
  },
  {
    id: 'rep_19',
    code: 'HR_REPORT_COMPENSATION_OVERVIEW',
    name: 'Departmental Base Compensation & Cost Center Overview',
    category: 'OPERATIONS',
    description: 'High-level aggregated salary band and pay frequency distribution (authorized HR view).',
    columns: [
      { key: 'departmentName', label: 'Department / Cost Center' },
      { key: 'employeeCount', label: 'Headcount' },
      { key: 'primaryCurrency', label: 'Currency' },
      { key: 'averageBand', label: 'Salary Band Profile' },
      { key: 'payFrequency', label: 'Pay Cycle' },
    ],
  },
  {
    id: 'rep_20',
    code: 'HR_REPORT_DATA_QUALITY_AUDIT',
    name: 'HR Information System Data Quality & Anomaly Audit',
    category: 'AUDIT',
    description: 'Defect audit scanning for missing credentials, incomplete profiles, unverified attachments, and broken links.',
    columns: [
      { key: 'severity', label: 'Severity' },
      { key: 'category', label: 'Category' },
      { key: 'affectedEmployee', label: 'Affected Employee' },
      { key: 'description', label: 'Discrepancy Description' },
      { key: 'remediation', label: 'Suggested Remediation' },
      { key: 'status', label: 'Status' },
    ],
  },
];

class HrAnalyticsService {
  private alerts: HRAlertItem[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const a = localStorage.getItem(STORAGE_KEYS.ALERTS);
      this.alerts = a ? JSON.parse(a) : [...SEED_HR_ALERTS];
    } catch (e) {
      console.error('[HrAnalyticsService] Error loading alerts:', e);
      this.alerts = [...SEED_HR_ALERTS];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(this.alerts));
      this.notifyListeners();
    } catch (e) {
      console.error('[HrAnalyticsService] Error saving alerts:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('[HrAnalyticsService] Listener error:', err);
      }
    });
  }

  // ==========================================================================
  // HEADCOUNT & WORKFORCE METRICS
  // ==========================================================================

  public getHeadcountBreakdown(campusId?: string): HeadcountBreakdown {
    const employees = employeeService.getAllEmployees().filter((e) => !campusId || e.campusId === campusId);

    const breakdown: HeadcountBreakdown = {
      total: employees.length,
      active: 0,
      probation: 0,
      onboarding: 0,
      onLeave: 0,
      noticePeriod: 0,
      offboarding: 0,
      byCampus: {},
      byDepartment: {},
      byStaffCategory: {},
      byEmploymentType: {},
    };

    employees.forEach((emp) => {
      const status = emp.status || emp.employmentStatus;
      if (status === 'ACTIVE') breakdown.active++;
      else if (status === 'PROBATION') breakdown.probation++;
      else if (status === 'ONBOARDING') breakdown.onboarding++;
      else if (status === 'ON_LEAVE') breakdown.onLeave++;
      else if (status === 'NOTICE_PERIOD') breakdown.noticePeriod++;
      else if (status === 'OFFBOARDING') breakdown.offboarding++;

      // Campus
      breakdown.byCampus[emp.campusName || emp.campusId] = (breakdown.byCampus[emp.campusName || emp.campusId] || 0) + 1;

      // Department
      breakdown.byDepartment[emp.departmentName || 'Other'] = (breakdown.byDepartment[emp.departmentName || 'Other'] || 0) + 1;

      // Staff Category
      breakdown.byStaffCategory[emp.staffCategory] = (breakdown.byStaffCategory[emp.staffCategory] || 0) + 1;

      // Employment Type
      breakdown.byEmploymentType[emp.employmentType] = (breakdown.byEmploymentType[emp.employmentType] || 0) + 1;
    });

    return breakdown;
  }

  public getWorkforceMovementMetrics(dateFrom?: string, dateTo?: string, campusId?: string): WorkforceMovementMetrics {
    const employees = employeeService.getAllEmployees().filter((e) => !campusId || e.campusId === campusId);
    let newHires = 0;
    let promotions = 0;
    let transfers = 0;
    let resignations = 0;
    let retirements = 0;
    let contractExp = 0;

    const fromTime = dateFrom ? new Date(dateFrom).getTime() : 0;
    const toTime = dateTo ? new Date(dateTo).getTime() : Date.now();

    employees.forEach((emp) => {
      const joinTime = new Date(emp.joiningDate).getTime();
      if (joinTime >= fromTime && joinTime <= toTime) {
        newHires++;
      }

      emp.lifecycleHistory?.forEach((event) => {
        const evTime = new Date(event.effectiveDate).getTime();
        if (evTime >= fromTime && evTime <= toTime) {
          const evType = event.eventType as string;
          if (evType === 'PROMOTION' || evType === 'PROMOTED') promotions++;
          if (evType === 'TRANSFER' || evType === 'TRANSFERRED' || evType === 'DEPARTMENT_TRANSFERRED') transfers++;
          if (evType === 'RESIGNATION' || evType === 'RESIGNED') resignations++;
          if (evType === 'RETIREMENT' || evType === 'RETIRED') retirements++;
        }
      });
    });

    return {
      newHiresCount: newHires,
      promotionsCount: promotions,
      transfersCount: transfers,
      resignationsCount: resignations,
      retirementsCount: retirements,
      contractExpirationsCount: contractExp,
    };
  }

  public getTenureDistribution(campusId?: string): TenureDistribution {
    const employees = employeeService.getAllEmployees().filter((e) => !campusId || e.campusId === campusId);
    const now = new Date().getTime();

    const dist: TenureDistribution = {
      lessThanOneYear: 0,
      oneToThreeYears: 0,
      threeToFiveYears: 0,
      fiveToTenYears: 0,
      tenYearsPlus: 0,
    };

    employees.forEach((emp) => {
      const join = new Date(emp.joiningDate).getTime();
      const years = (now - join) / (1000 * 60 * 60 * 24 * 365.25);

      if (years < 1) dist.lessThanOneYear++;
      else if (years < 3) dist.oneToThreeYears++;
      else if (years < 5) dist.threeToFiveYears++;
      else if (years < 10) dist.fiveToTenYears++;
      else dist.tenYearsPlus++;
    });

    return dist;
  }

  public getComplianceMetrics(campusId?: string): ComplianceMetrics {
    const profiles = hrComplianceService.evaluateAllCompliance({ campusId });
    const total = profiles.length;

    let fullyCompliant = 0;
    let actionRequired = 0;
    let nonCompliant = 0;
    let expiringDocs = 0;
    let expiredDocs = 0;
    let missingMandatory = 0;

    profiles.forEach((p) => {
      if (p.overallStatus === 'COMPLIANT') fullyCompliant++;
      else if (p.overallStatus === 'ACTION_REQUIRED') actionRequired++;
      else nonCompliant++;

      expiringDocs += p.expiringCount;
      expiredDocs += p.expiredCount;
      p.items.forEach((item) => {
        if (item.isMandatory && item.status === 'INCOMPLETE') {
          missingMandatory++;
        }
      });
    });

    const unverifiedDocs = hrDocumentService
      .getDocuments({ campusId, status: 'UNDER_REVIEW' })
      .length;

    const rate = total > 0 ? Math.round((fullyCompliant / total) * 100) : 100;

    return {
      fullyCompliantCount: fullyCompliant,
      actionRequiredCount: actionRequired,
      nonCompliantCount: nonCompliant,
      complianceRatePercent: rate,
      expiringDocumentsCount: expiringDocs,
      expiredDocumentsCount: expiredDocs,
      unverifiedDocumentsCount: unverifiedDocs,
      missingMandatoryItemsCount: missingMandatory,
    };
  }

  public getPerformanceMetrics(cycleId?: string, campusId?: string): PerformanceCycleMetrics {
    const reviews = hrPerformanceService.getReviews({ cycleId, campusId });
    const totalEligible = reviews.length;

    let selfAssessmentComplete = 0;
    let managerReviewComplete = 0;
    let finalizedCount = 0;
    let acknowledgedCount = 0;

    let goalSum = 0;
    let goalCount = 0;
    let compSum = 0;
    let compCount = 0;
    let overallSum = 0;
    let overallCount = 0;

    const ratingDistribution = {
      level5: 0,
      level4: 0,
      level3: 0,
      level2: 0,
      level1: 0,
    };

    reviews.forEach((r) => {
      if (r.status !== 'PENDING_SELF_ASSESSMENT') selfAssessmentComplete++;
      if (
        r.status === 'UNDER_MANAGER_REVIEW' ||
        r.status === 'PENDING_ACKNOWLEDGEMENT' ||
        r.status === 'COMPLETED' ||
        r.status === 'LOCKED'
      ) {
        managerReviewComplete++;
      }
      if (r.status === 'COMPLETED' || r.status === 'LOCKED') {
        finalizedCount++;
      }
      if (r.employeeAcknowledgement?.confirmedReceipt) {
        acknowledgedCount++;
      }

      if (r.goalScoreWeighted !== undefined) {
        goalSum += r.goalScoreWeighted;
        goalCount++;
      }
      if (r.competencyScoreWeighted !== undefined) {
        compSum += r.competencyScoreWeighted;
        compCount++;
      }
      const score = r.finalCalibratedScore || r.overallCalculatedScore;
      if (score !== undefined) {
        overallSum += score;
        overallCount++;

        if (score >= 4.5) ratingDistribution.level5++;
        else if (score >= 3.5) ratingDistribution.level4++;
        else if (score >= 2.5) ratingDistribution.level3++;
        else if (score >= 1.5) ratingDistribution.level2++;
        else ratingDistribution.level1++;
      }
    });

    return {
      totalEligible,
      selfAssessmentComplete,
      managerReviewComplete,
      finalizedCount,
      acknowledgedCount,
      averageGoalScore: goalCount > 0 ? Number((goalSum / goalCount).toFixed(2)) : 0,
      averageCompetencyScore: compCount > 0 ? Number((compSum / compCount).toFixed(2)) : 0,
      averageOverallScore: overallCount > 0 ? Number((overallSum / overallCount).toFixed(2)) : 0,
      ratingDistribution,
    };
  }

  public getDashboardSummary(campusId?: string): HRManagementDashboardData {
    return {
      headcount: this.getHeadcountBreakdown(campusId),
      movements: this.getWorkforceMovementMetrics(undefined, undefined, campusId),
      tenure: this.getTenureDistribution(campusId),
      compliance: this.getComplianceMetrics(campusId),
      performance: this.getPerformanceMetrics(undefined, campusId),
      recentAlerts: this.getAlerts({ campusId, includeDismissed: false }).slice(0, 5),
    };
  }

  // ==========================================================================
  // HR ALERT CENTER
  // ==========================================================================

  public getAlerts(params?: {
    campusId?: string;
    category?: string;
    includeDismissed?: boolean;
  }): HRAlertItem[] {
    let result = [...this.alerts];
    if (params?.campusId) {
      result = result.filter((a) => a.campusId === params.campusId);
    }
    if (params?.category && params.category !== 'ALL') {
      result = result.filter((a) => a.category === params.category);
    }
    if (!params?.includeDismissed) {
      result = result.filter((a) => !a.isDismissed);
    }
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public dismissAlert(alertId: string): void {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (alert) {
      alert.isDismissed = true;
      this.saveState();
    }
  }

  // ==========================================================================
  // 20 STANDARD MANAGEMENT REPORTS
  // ==========================================================================

  public runReport(
    reportId: string,
    filters?: { campusId?: string; departmentId?: string; dateFrom?: string; dateTo?: string }
  ): { columns: { key: string; label: string }[]; rows: Record<string, any>[] } {
    const reportDef = HR_STANDARD_REPORTS.find((r) => r.id === reportId || r.code === reportId);
    if (!reportDef) throw new Error(`Report definition ${reportId} not found.`);

    let employees = employeeService.getAllEmployees();
    if (filters?.campusId) {
      employees = employees.filter((e) => e.campusId === filters.campusId);
    }
    if (filters?.departmentId) {
      employees = employees.filter((e) => e.departmentId === filters.departmentId);
    }

    const rows: Record<string, any>[] = [];

    switch (reportDef.code) {
      case 'HR_REPORT_HEADCOUNT_MASTER':
        employees.forEach((emp) => {
          rows.push({
            employeeCode: emp.employeeCode,
            fullName: emp.fullName,
            departmentName: emp.departmentName,
            designationTitle: emp.designationName || emp.designationTitle,
            staffCategory: emp.staffCategory,
            employmentType: emp.employmentType,
            joiningDate: emp.joiningDate,
            status: emp.status || emp.employmentStatus,
          });
        });
        break;

      case 'HR_REPORT_EMPLOYEE_DIRECTORY':
        employees.forEach((emp) => {
          rows.push({
            employeeCode: emp.employeeCode,
            fullName: emp.fullName,
            departmentName: emp.departmentName,
            workEmail: emp.workEmail,
            workPhone: emp.workPhone || emp.personalPhone || 'N/A',
            emergencyContact: emp.emergencyContacts?.[0]
              ? `${emp.emergencyContacts[0].name} (${emp.emergencyContacts[0].phone})`
              : 'On file with HR',
          });
        });
        break;

      case 'HR_REPORT_DOCUMENT_EXPIRY':
        const expiring = hrDocumentService.getExpiringDocuments(90, filters?.campusId);
        expiring.forEach((exp) => {
          rows.push({
            employeeName: `${exp.employeeName} (${exp.employeeCode})`,
            departmentName: exp.departmentName,
            documentType: exp.documentType,
            title: exp.title,
            expiryDate: exp.expiryDate,
            daysRemaining: `${exp.daysRemaining} days`,
            alertLevel: exp.alertLevel,
          });
        });
        break;

      case 'HR_REPORT_DOCUMENT_VERIFICATION':
        const docs = hrDocumentService.getDocuments({ campusId: filters?.campusId });
        docs.forEach((doc) => {
          rows.push({
            employeeName: `${doc.employeeName} (${doc.employeeCode})`,
            title: doc.title,
            documentType: doc.documentTypeCode,
            version: `v${doc.currentVersion}`,
            status: doc.verificationStatus,
            verifiedBy: doc.verifiedByName || 'Pending Assignment',
            verifiedAt: doc.verifiedAt ? new Date(doc.verifiedAt).toLocaleDateString() : 'Pending',
          });
        });
        break;

      case 'HR_REPORT_QUALIFICATIONS_REGISTER':
        const quals = hrDocumentService.getQualifications();
        quals.forEach((q) => {
          const emp = employeeService.getEmployeeById(q.employeeId);
          if (!filters?.campusId || emp?.campusId === filters.campusId) {
            rows.push({
              employeeName: emp ? `${emp.fullName} (${emp.employeeCode})` : q.employeeId,
              qualificationLevel: q.qualificationLevel,
              degreeTitle: q.degreeTitle,
              fieldOfStudy: q.fieldOfStudy,
              institution: q.institution,
              graduationYear: q.graduationYear,
              verificationStatus: q.verificationStatus,
            });
          }
        });
        break;

      case 'HR_REPORT_LICENSES_CERTIFICATIONS':
        const licenses = hrDocumentService.getLicenses();
        licenses.forEach((lic) => {
          const emp = employeeService.getEmployeeById(lic.employeeId);
          if (!filters?.campusId || emp?.campusId === filters.campusId) {
            rows.push({
              employeeName: emp ? `${emp.fullName} (${emp.employeeCode})` : lic.employeeId,
              licenseTitle: lic.licenseTitle,
              issuingAuthority: lic.issuingAuthority,
              licenseNumber: lic.licenseNumber,
              expiryDate: lic.expiryDate,
              status: lic.status,
            });
          }
        });
        break;

      case 'HR_REPORT_COMPLIANCE_STATUS':
        const profiles = hrComplianceService.evaluateAllCompliance(filters);
        profiles.forEach((p) => {
          rows.push({
            employeeCode: p.employeeCode,
            employeeName: p.employeeName,
            departmentName: p.departmentName,
            staffCategory: p.staffCategory,
            overallStatus: p.overallStatus,
            compliantItems: `${p.compliantCount} of ${p.items.length}`,
            totalMandatory: p.totalMandatory,
            defects: p.expiredCount > 0 ? `${p.expiredCount} Expired` : p.expiringCount > 0 ? `${p.expiringCount} Expiring` : 'None',
          });
        });
        break;

      case 'HR_REPORT_SAFEGUARDING_AUDIT':
        employees.forEach((emp) => {
          const trainings = hrPerformanceService.getTrainingRecords(emp.id);
          const safeTrn = trainings.find((t) => t.category === 'SAFEGUARDING' && t.status === 'COMPLETED');
          rows.push({
            employeeName: `${emp.fullName} (${emp.employeeCode})`,
            departmentName: emp.departmentName,
            staffCategory: emp.staffCategory,
            safeguardingStatus: safeTrn ? 'CURRENT_COMPLIANT' : 'PENDING_TRAINING',
            completionDate: safeTrn?.completionDate || 'N/A',
            expiryDate: safeTrn?.expiryDate || 'Immediate Enrollment Required',
          });
        });
        break;

      case 'HR_REPORT_PERFORMANCE_SUMMARY':
        const reviews = hrPerformanceService.getReviews({ campusId: filters?.campusId });
        reviews.forEach((r) => {
          rows.push({
            employeeName: `${r.employeeName} (${r.employeeCode})`,
            cycleName: r.cycleName,
            managerName: r.managerName,
            status: r.status,
            goalScore: r.goalScoreWeighted !== undefined ? `${r.goalScoreWeighted} / 5.0` : 'Pending',
            competencyScore: r.competencyScoreWeighted !== undefined ? `${r.competencyScoreWeighted} / 5.0` : 'Pending',
            overallScore: r.finalCalibratedScore !== undefined ? `${r.finalCalibratedScore} / 5.0` : 'In Progress',
            isAcknowledged: r.employeeAcknowledgement?.confirmedReceipt ? 'Yes' : 'No',
          });
        });
        break;

      case 'HR_REPORT_GOAL_PROGRESS':
        const goals = hrPerformanceService.getGoals();
        goals.forEach((g) => {
          const emp = employeeService.getEmployeeById(g.employeeId);
          if (!filters?.campusId || emp?.campusId === filters.campusId) {
            rows.push({
              employeeName: emp ? `${emp.fullName} (${emp.employeeCode})` : g.employeeId,
              title: g.title,
              category: g.category,
              weight: `${g.weight}%`,
              targetValue: g.targetValue,
              currentValue: g.currentValue,
              progressPercent: `${g.progressPercent}%`,
              status: g.status,
            });
          }
        });
        break;

      case 'HR_REPORT_DATA_QUALITY_AUDIT':
        const defects = this.runDataQualityAudit(filters?.campusId);
        defects.forEach((d) => {
          rows.push({
            severity: d.severity,
            category: d.category,
            affectedEmployee: d.affectedEmployeeName || 'System',
            description: d.description,
            remediation: d.suggestedRemediation,
            status: d.isResolved ? 'Resolved' : 'Active Defect',
          });
        });
        break;

      default:
        // Default rows from employees
        employees.forEach((emp) => {
          rows.push({
            employeeCode: emp.employeeCode,
            fullName: emp.fullName,
            departmentName: emp.departmentName,
            designationTitle: emp.designationName || emp.designationTitle,
            staffCategory: emp.staffCategory,
            employmentType: emp.employmentType,
            joiningDate: emp.joiningDate,
            status: emp.status || emp.employmentStatus,
          });
        });
        break;
    }

    return { columns: reportDef.columns, rows };
  }

  public exportReportToCsv(
    reportId: string,
    filters?: { campusId?: string; departmentId?: string; dateFrom?: string; dateTo?: string }
  ): string {
    const { columns, rows } = this.runReport(reportId, filters);
    const header = columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');
    const body = rows
      .map((row) =>
        columns
          .map((c) => {
            const val = row[c.key] !== undefined && row[c.key] !== null ? String(row[c.key]) : '';
            return `"${val.replace(/"/g, '""')}"`;
          })
          .join(',')
      )
      .join('\n');

    return `${header}\n${body}`;
  }

  // ==========================================================================
  // HR DATA QUALITY ENGINE
  // ==========================================================================

  public runDataQualityAudit(campusId?: string): HRDataQualityItem[] {
    const employees = employeeService.getAllEmployees().filter((e) => !campusId || e.campusId === campusId);
    const defects: HRDataQualityItem[] = [];

    // 1. Missing Identity & Contract check for active staff
    employees.forEach((emp) => {
      if ((emp.status || emp.employmentStatus) === 'ACTIVE') {
        const docs = hrDocumentService.getDocuments({ employeeId: emp.id });
        const hasContract = docs.some((d) => d.documentTypeCode === 'EMPLOYMENT_CONTRACT');
        if (!hasContract) {
          defects.push({
            id: `dq_no_contract_${emp.id}`,
            severity: 'HIGH',
            category: 'DOCUMENT',
            affectedEmployeeId: emp.id,
            affectedEmployeeName: emp.fullName,
            description: `Active employee has no signed Employment Contract document archived on file.`,
            suggestedRemediation: `Upload executed appointment letter in Documents tab.`,
            isResolved: false,
          });
        }

        const hasId = docs.some((d) => d.documentTypeCode === 'IDENTITY_DOCUMENT');
        if (!hasId) {
          defects.push({
            id: `dq_no_id_${emp.id}`,
            severity: 'MEDIUM',
            category: 'DOCUMENT',
            affectedEmployeeId: emp.id,
            affectedEmployeeName: emp.fullName,
            description: `Active employee has no verified National Identity / Passport document on record.`,
            suggestedRemediation: `Request government ID scan during employee verification.`,
            isResolved: false,
          });
        }
      }
    });

    // 2. Unverified Documents Check
    const unverifiedDocs = hrDocumentService.getDocuments({ campusId, status: 'UNDER_REVIEW' });
    unverifiedDocs.forEach((doc) => {
      defects.push({
        id: `dq_unverified_${doc.id}`,
        severity: 'MEDIUM',
        category: 'DOCUMENT',
        affectedEmployeeId: doc.employeeId,
        affectedEmployeeName: doc.employeeName,
        affectedEntityId: doc.id,
        description: `Document [${doc.title}] is currently in 'UNDER_REVIEW' status awaiting verification.`,
        suggestedRemediation: `Open document verification drawer and approve or request resubmission.`,
        isResolved: false,
      });
    });

    // 3. Expired Active Documents Check
    const expiredDocs = hrDocumentService.getExpiringDocuments(0, campusId).filter((d) => d.alertLevel === 'EXPIRED');
    expiredDocs.forEach((exp) => {
      defects.push({
        id: `dq_expired_${exp.documentId}`,
        severity: 'CRITICAL',
        category: 'DOCUMENT',
        affectedEmployeeId: exp.employeeId,
        affectedEmployeeName: exp.employeeName,
        affectedEntityId: exp.documentId,
        description: `Document [${exp.title}] expired on ${exp.expiryDate} (${Math.abs(exp.daysRemaining)} days overdue).`,
        suggestedRemediation: `Upload renewed credential v${2} or record extension certificate.`,
        isResolved: false,
      });
    });

    // 4. Goal Weights Check for Open Cycles
    const openCycles = hrPerformanceService.getCycles(campusId).filter((c) => c.status === 'OPEN');
    openCycles.forEach((cycle) => {
      const cycleReviews = hrPerformanceService.getReviews({ cycleId: cycle.id });
      cycleReviews.forEach((rev) => {
        const totalWeight = rev.goals.reduce((sum, g) => sum + g.weight, 0);
        if (rev.goals.length > 0 && totalWeight !== 100) {
          defects.push({
            id: `dq_weights_${rev.id}`,
            severity: 'HIGH',
            category: 'PERFORMANCE',
            affectedEmployeeId: rev.employeeId,
            affectedEmployeeName: rev.employeeName,
            affectedEntityId: rev.id,
            description: `Goal weights sum to ${totalWeight}% instead of required 100% in ${cycle.name}.`,
            suggestedRemediation: `Rebalance goal percentage distribution so total equals exactly 100%.`,
            isResolved: false,
          });
        }
      });
    });

    return defects;
  }
}

export const hrAnalyticsService = new HrAnalyticsService();

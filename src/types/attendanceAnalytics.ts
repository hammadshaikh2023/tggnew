/**
 * The Great Garden School OS - Attendance Analytics, Reporting, Risk Intelligence & Alerts Types (Phase 8C)
 * Multi-tenant, campus-isolated, multi-dimensional attendance intelligence engine.
 */

import { AttendanceStatus, AttendanceType, AttendanceSessionStatus } from './attendance';

export type AttendanceRiskLevel = 'exemplary' | 'good' | 'watch' | 'at_risk' | 'critical';
export type AttendanceTrendDirection = 'improving' | 'stable' | 'declining';
export type AttendanceTimeframe = 'daily' | 'weekly' | 'monthly' | 'term' | 'academic_year';
export type ReportCategory = 'student' | 'class' | 'campus' | 'teacher' | 'management';
export type AlertSeverity = 'info' | 'warning' | 'high' | 'critical';
export type AlertRecipientRole = 'parent' | 'teacher' | 'admin' | 'principal' | 'counselor';
export type AlertDeliveryChannel = 'in_app' | 'push' | 'email' | 'sms' | 'whatsapp';
export type AlertDeliveryStatus = 'queued' | 'sent' | 'delivered' | 'failed' | 'suppressed';

/**
 * Multi-Dimensional Filter for Analytics & Reporting
 */
export interface AttendanceAnalyticsFilter {
  organizationId?: string;
  campusId?: string; // 'all' or specific campusId
  academicYearId?: string;
  termId?: string;
  classId?: string;
  sectionId?: string;
  departmentId?: string;
  studentId?: string;
  teacherId?: string;
  dateRange?: {
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
  };
  timeframe?: AttendanceTimeframe;
  status?: AttendanceStatus | 'all';
  riskLevel?: AttendanceRiskLevel | 'all';
  searchQuery?: string;
}

/**
 * Executive Summary KPIs
 */
export interface AttendanceExecutiveKPIs {
  date: string;
  dateRangeLabel: string;
  // Student KPIs
  student: {
    totalEnrolled: number;
    overallPercentage: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    excusedCount: number;
    halfDayCount: number;
    notMarkedCount: number;
    totalSessions: number;
    completedSessions: number;
    pendingSessions: number;
    sessionCompletionRate: number;
    atRiskStudentsCount: number;
    criticalStudentsCount: number;
    chronicAbsenteeCount: number;
  };
  // Teacher / Faculty KPIs
  teacher: {
    totalActiveTeachers: number;
    overallPercentage: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    onLeaveCount: number;
    excusedCount: number;
    notMarkedCount: number;
    coverageAlertsCount: number;
  };
}

/**
 * Trend Data Point for Charts
 */
export interface AttendanceTrendDataPoint {
  periodKey: string; // e.g. "2026-08-01", "Week 32", "August 2026", "Term 1"
  label: string;
  date: string;
  studentAttendanceRate: number;
  teacherAttendanceRate: number;
  studentPresent: number;
  studentAbsent: number;
  studentLate: number;
  studentExcused: number;
  studentTotal: number;
  teacherPresent: number;
  teacherAbsent: number;
  teacherLate: number;
  teacherOnLeave: number;
  teacherTotal: number;
}

/**
 * Class-level Comparative Analytics
 */
export interface ClassAttendanceComparisonItem {
  classId: string;
  className: string;
  sectionId?: string;
  sectionName?: string;
  campusId: string;
  campusName: string;
  gradeLevel: number;
  totalStudents: number;
  attendancePercentage: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  trend: AttendanceTrendDirection;
  trendDelta: number; // e.g. +1.4%
  rank: number;
  riskCount: number;
}

/**
 * Campus-level Comparative Analytics
 */
export interface CampusAttendanceComparisonItem {
  campusId: string;
  campusName: string;
  totalStudents: number;
  totalTeachers: number;
  studentAttendancePercentage: number;
  teacherAttendancePercentage: number;
  studentAbsences: number;
  studentLates: number;
  teacherAbsences: number;
  teacherLeaves: number;
  sessionsCompletionRate: number;
  atRiskStudentsCount: number;
}

/**
 * Period-over-Period Benchmark
 */
export interface PeriodComparisonSummary {
  currentPeriodLabel: string;
  previousPeriodLabel: string;
  currentRate: number;
  previousRate: number;
  deltaPercentage: number;
  trend: AttendanceTrendDirection;
  presentDelta: number;
  absentDelta: number;
  lateDelta: number;
  message: string;
}

/**
 * Student Attendance Risk Profile
 */
export interface StudentRiskProfile {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  avatarUrl?: string;
  campusId: string;
  campusName: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  totalInstructionalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  attendancePercentage: number;
  riskLevel: AttendanceRiskLevel;
  riskTrend: AttendanceTrendDirection;
  consecutiveAbsences: number;
  unexcusedAbsences: number;
  isChronicAbsentee: boolean;
  chronicAbsenceReason?: string;
  lastAbsenceDate?: string;
  recentAbsenceDates: string[];
  flags: string[];
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
}

/**
 * Configurable Risk & Absenteeism Threshold Rules
 */
export interface AttendanceRiskRuleSettings {
  id: string;
  organizationId: string;
  campusId?: string;
  exemplaryThreshold: number; // e.g. 95%
  goodThreshold: number; // e.g. 90%
  watchThreshold: number; // e.g. 80%
  atRiskThreshold: number; // e.g. 75%
  chronicAbsenteeRateThreshold: number; // e.g. 80% (absence > 20% or attendance < 80%)
  chronicConsecutiveAbsenceThreshold: number; // e.g. 5 consecutive days
  consecutiveAbsenceAlertThresholds: number[]; // [2, 3, 5]
  countExcusedInRiskCalculation: boolean;
  lateToAbsenceWeightRatio: number; // e.g. 3 lates = 1 absence equivalence
  updatedAt: string;
  updatedBy: string;
}

/**
 * Configurable Attendance Alert Rule
 */
export interface AttendanceAlertRule {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  description: string;
  ruleType:
    | 'student_absent_today'
    | 'student_late_today'
    | 'consecutive_absence'
    | 'low_attendance_threshold'
    | 'attendance_drop_weekly'
    | 'class_attendance_low'
    | 'teacher_absence'
    | 'teacher_lateness'
    | 'chronic_absenteeism'
    | 'missing_attendance_session';
  thresholdValue: number; // e.g. 3 for consecutive, 75 for %, 60 for minutes
  scope: 'all' | 'campus' | 'class' | 'department';
  scopeId?: string;
  enabled: boolean;
  severity: AlertSeverity;
  channels: AlertDeliveryChannel[];
  cooldownHours: number; // e.g. 24 hours between duplicate alerts
  recipientRoles: AlertRecipientRole[];
  customMessageTemplate?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Dispatched Attendance Alert Log Record
 */
export interface AttendanceAlertLogItem {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  ruleId: string;
  ruleName: string;
  ruleType: string;
  subjectType: 'student' | 'teacher' | 'class' | 'session';
  subjectId: string;
  subjectName: string;
  recipientId: string;
  recipientName: string;
  recipientRole: AlertRecipientRole;
  severity: AlertSeverity;
  title: string;
  message: string;
  channels: AlertDeliveryChannel[];
  status: AlertDeliveryStatus;
  suppressedReason?: string;
  deduplicationKey: string;
  actionUrl?: string;
  createdAt: string;
  deliveredAt?: string;
  readAt?: string;
}

/**
 * Attendance Data Quality & Integrity Report
 */
export interface AttendanceDataQualityReport {
  date: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  totalExpectedSessions: number;
  completedSessions: number;
  missingSessions: number;
  partialSessions: number;
  lateSubmissions: number;
  completionRatePercentage: number;
  issuesCount: number;
  issues: AttendanceDataQualityIssue[];
}

export interface AttendanceDataQualityIssue {
  id: string;
  issueType:
    | 'unmarked_class'
    | 'partially_marked'
    | 'duplicate_attendance'
    | 'holiday_conflict'
    | 'inactive_student'
    | 'inactive_teacher'
    | 'suspicious_corrections'
    | 'outside_academic_year';
  severity: 'info' | 'warning' | 'critical';
  campusId: string;
  campusName: string;
  date: string;
  entityDescription: string;
  details: string;
  suggestedAction: string;
  detectedAt: string;
}

/**
 * Report Builder & Saved Reports
 */
export type ReportTemplateType =
  | 'student_daily'
  | 'student_weekly'
  | 'student_monthly'
  | 'student_term'
  | 'student_academic_year'
  | 'student_detail'
  | 'student_low_attendance'
  | 'student_chronic'
  | 'student_consecutive'
  | 'class_summary'
  | 'section_summary'
  | 'class_comparison'
  | 'campus_comparison'
  | 'teacher_daily'
  | 'teacher_monthly'
  | 'teacher_leave_summary'
  | 'department_attendance'
  | 'principal_summary'
  | 'correction_audit';

export interface SavedReportItem {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  description: string;
  category: ReportCategory;
  templateType: ReportTemplateType;
  filters: AttendanceAnalyticsFilter;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  isSystemDefault?: boolean;
}

export interface GeneratedReportData {
  meta: {
    reportTitle: string;
    category: ReportCategory;
    templateType: ReportTemplateType;
    generatedAt: string;
    generatedByName: string;
    organizationName: string;
    campusName: string;
    academicYearName: string;
    termName?: string;
    dateRangeLabel: string;
    totalRecords: number;
    summaryStats: {
      averageAttendanceRate: number;
      totalPresent: number;
      totalAbsent: number;
      totalLate: number;
      totalExcused: number;
      flaggedCount?: number;
    };
  };
  columns: {
    key: string;
    label: string;
    type: 'text' | 'number' | 'percentage' | 'badge' | 'date' | 'avatar';
    align?: 'left' | 'center' | 'right';
  }[];
  rows: Record<string, any>[];
}

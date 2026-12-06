/**
 * The Great Garden School OS - Phase 15B Workforce Operations Types
 * Unified attendance, leaves, schedules, shifts, timesheets, and coverage across all employees.
 */

import { StaffCategory, EmployeeLifecycleStatus } from './employee';
import { RoleType } from './auth';

export type EmployeeAttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'LATE'
  | 'HALF_DAY'
  | 'ON_LEAVE'
  | 'HOLIDAY'
  | 'WEEKEND'
  | 'OFF'
  | 'EXCUSED'
  | 'REMOTE'
  | 'WORK_FROM_HOME'
  | 'FIELD_WORK'
  | 'MISSING'
  | 'PENDING_CORRECTION';

export type AttendanceSource =
  | 'MANUAL'
  | 'ADMIN_ENTRY'
  | 'EMPLOYEE_SELF_SERVICE'
  | 'IMPORT'
  | 'DEVICE'
  | 'BIOMETRIC_INTEGRATION_READY'
  | 'MOBILE'
  | 'OFFLINE_SYNC';

export type CorrectionRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

export type WorkforceLeaveStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

export type TimesheetStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'RETURNED'
  | 'APPROVED'
  | 'REJECTED'
  | 'LOCKED';

/**
 * Authoritative Canonical Employee Attendance Record
 */
export interface EmployeeAttendance {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  staffCategory: StaffCategory;
  isTeachingFaculty: boolean;
  teacherId?: string; // Links to Teacher domain when applicable
  attendanceDate: string; // YYYY-MM-DD
  scheduledShiftId?: string;
  scheduledShiftName?: string;
  expectedStartTime?: string; // HH:mm
  expectedEndTime?: string; // HH:mm
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  attendanceStatus: EmployeeAttendanceStatus;
  lateMinutes: number;
  earlyDepartureMinutes: number;
  workedMinutes: number;
  overtimeMinutes: number;
  source: AttendanceSource;
  notes?: string;
  correctionStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  correctedBy?: string;
  syncId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Work Shift Configuration
 */
export interface WorkShift {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  startTime: string; // HH:mm, e.g. "08:00"
  endTime: string; // HH:mm, e.g. "16:00" or for overnight "06:00"
  isOvernight: boolean;
  breakDurationMinutes: number;
  gracePeriodMinutes: number;
  expectedDailyMinutes: number;
  minimumFullDayMinutes: number;
  halfDayThresholdMinutes: number;
  overtimeEligible: boolean;
  applicableCategories: StaffCategory[];
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

/**
 * Work Schedule Assignment with Effective Dating
 */
export interface WorkSchedule {
  id: string;
  organizationId: string;
  campusId: string;
  name: string;
  shiftId: string;
  shiftName: string;
  workingDays: number[]; // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string; // YYYY-MM-DD
  scope: 'ORGANIZATION' | 'CAMPUS' | 'DEPARTMENT' | 'EMPLOYEE';
  departmentId?: string;
  departmentName?: string;
  employeeId?: string;
  employeeName?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

/**
 * Configurable Workforce Leave Type
 */
export interface WorkforceLeaveType {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  description: string;
  isPaid: boolean;
  requiresApproval: boolean;
  requiresAttachment: boolean;
  minimumNoticeDays: number;
  maxConsecutiveDays: number;
  annualAllocation: number;
  carryForwardAllowed: boolean;
  carryForwardLimit: number;
  negativeBalanceAllowed: boolean;
  allowHalfDay: boolean;
  allowHourly: boolean;
  applicableCategories: StaffCategory[];
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

/**
 * Leave Policy with Effective Dating
 */
export interface WorkforceLeavePolicy {
  id: string;
  organizationId: string;
  leaveTypeId: string;
  leaveTypeName: string;
  name: string;
  effectiveFrom: string;
  effectiveTo?: string;
  annualAllocation: number;
  accrualFrequency: 'ANNUAL' | 'MONTHLY' | 'QUARTERLY';
  carryForwardMax: number;
  probationRestricted: boolean;
  applicableEmploymentTypes: string[];
  applicableCampuses: string[];
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

/**
 * Ledger-based Employee Leave Balance
 */
export interface WorkforceLeaveBalance {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  leavePeriodYear: string; // e.g. "2026-2027"
  leaveTypeId: string;
  leaveTypeName: string;
  leaveTypeCode: string;
  opening: number;
  accrued: number;
  used: number;
  pending: number;
  adjusted: number;
  remaining: number;
  lastAdjustedAt?: string;
  lastAdjustedBy?: string;
  lastAdjustmentReason?: string;
}

/**
 * Leave Balance Adjustment Audit Log Item
 */
export interface WorkforceLeaveAdjustment {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeName: string;
  leaveTypeId: string;
  leaveTypeName: string;
  leavePeriodYear: string;
  oldRemaining: number;
  adjustmentAmount: number;
  newRemaining: number;
  reason: string;
  actorId: string;
  actorName: string;
  timestamp: string;
}

/**
 * Employee Leave Application
 */
export interface WorkforceLeaveRequest {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  designationName: string;
  isTeachingFaculty: boolean;
  teacherId?: string;
  leaveTypeId: string;
  leaveTypeName: string;
  leaveTypeCode: string;
  isPaid: boolean;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  halfDayOption: 'none' | 'first_half' | 'second_half';
  totalDays: number;
  workingDaysCount: number;
  reason: string;
  attachmentName?: string;
  attachmentUrl?: string;
  emergencyContact?: { name: string; phone: string; relation: string };
  status: WorkforceLeaveStatus;
  appliedAt: string;
  reviewedById?: string;
  reviewedByName?: string;
  reviewedByRole?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  substituteAlertCreated?: boolean;
  substituteAlertId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Controlled Attendance Correction Request
 */
export interface AttendanceCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  attendanceRecordId: string;
  attendanceDate: string;
  currentStatus: EmployeeAttendanceStatus;
  currentCheckIn?: string;
  currentCheckOut?: string;
  requestedStatus: EmployeeAttendanceStatus;
  requestedCheckIn?: string;
  requestedCheckOut?: string;
  reason: string;
  requestedById: string;
  requestedByName: string;
  requestedAt: string;
  status: CorrectionRequestStatus;
  reviewedById?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  appliedAt?: string;
}

/**
 * Employee Timesheet Log
 */
export interface TimesheetEntry {
  id: string;
  organizationId: string;
  campusId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  date: string; // YYYY-MM-DD
  projectOrCategory: string; // e.g. "Curriculum Development", "Transport Dispatch"
  taskActivity: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  notes?: string;
  approvalStatus: TimesheetStatus;
  submittedAt?: string;
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Attendance & Leave Reconciliation Exception
 */
export interface AttendanceReconciliationItem {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  date: string;
  issueType:
    | 'LEAVE_WITH_CHECKIN'
    | 'UNEXCUSED_ABSENCE'
    | 'MISSING_CHECKOUT'
    | 'HOLIDAY_ATTENDANCE'
    | 'OVERTIME_EXCESS'
    | 'SHORT_HOURS';
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  proposedResolution: string;
  isResolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
}

/**
 * Daily Staffing Coverage Matrix
 */
export interface WorkforceCoverageSummary {
  date: string;
  totalEmployees: number;
  presentCount: number;
  absentCount: number;
  onLeaveCount: number;
  coveragePercentage: number;
  teachingCoverage: {
    totalTeachers: number;
    available: number;
    onLeave: number;
    requiringSubstitutes: number;
    coveredSubstitutes: number;
  };
  departmentGaps: {
    departmentId: string;
    departmentName: string;
    total: number;
    available: number;
    onLeave: number;
    absent: number;
    criticalShortage: boolean;
  }[];
}

/**
 * Workforce Analytics & KPI Summary
 */
export interface WorkforceAnalyticsSummary {
  dateRange: { start: string; end: string };
  attendanceRate: number;
  absenceRate: number;
  latenessRate: number;
  leaveUtilizationRate: number;
  totalOvertimeMinutes: number;
  totalWorkedMinutes: number;
  pendingApprovalsCount: number;
  departmentAttendance: {
    departmentName: string;
    rate: number;
    present: number;
    total: number;
  }[];
  statusCounts: Record<EmployeeAttendanceStatus, number>;
}

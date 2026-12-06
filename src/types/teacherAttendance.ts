/**
 * The Great Garden School OS - Teacher Attendance & Leave Management Types (Phase 8B)
 * Multi-tenant, campus-isolated, employment-aware domain models.
 */

import { AttendanceSourceType, AttendanceSessionStatus, CorrectionRequestStatus } from './attendance';

export type TeacherAttendanceStatus =
  | 'present'
  | 'absent'
  | 'late'
  | 'half_day'
  | 'excused'
  | 'on_leave'
  | 'holiday'
  | 'off_day';

/**
 * Teacher Attendance Session (daily campus/department attendance cohort)
 */
export interface TeacherAttendanceSession {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  date: string; // YYYY-MM-DD
  departmentId?: string;
  departmentName?: string;
  status: AttendanceSessionStatus;
  totalTeachers: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  excusedCount: number;
  notMarkedCount: number;
  markedById: string;
  markedByName: string;
  markedByRole: string;
  submittedAt?: string;
  submittedById?: string;
  submittedByName?: string;
  lockedAt?: string;
  lockedById?: string;
  lockedByName?: string;
  lockReason?: string;
  unlockedAt?: string;
  unlockedById?: string;
  unlockedByName?: string;
  unlockReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Individual Teacher Attendance Record
 */
export interface TeacherAttendanceRecordItem {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  sessionId?: string;
  teacherId: string;
  teacherName: string;
  employeeId: string;
  teacherAvatarUrl?: string;
  departmentId: string;
  departmentName: string;
  designationId: string;
  designationName: string;
  employmentStatus: string;
  joiningDate: string;
  contractEndDate?: string;
  date: string; // YYYY-MM-DD
  status: TeacherAttendanceStatus;
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  workingHours?: number;
  notes?: string;
  isConfidentialNote?: boolean;
  sourceType: AttendanceSourceType;
  markedById: string;
  markedByName: string;
  markedAt: string;
  updatedById?: string;
  updatedByName?: string;
  updatedAt?: string;
  correctionId?: string;
}

/**
 * Teacher Attendance Correction Request Workflow
 */
export interface TeacherAttendanceCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  attendanceRecordId: string;
  sessionId?: string;
  teacherId: string;
  teacherName: string;
  employeeId: string;
  departmentName: string;
  date: string;
  currentStatus: TeacherAttendanceStatus;
  requestedStatus: TeacherAttendanceStatus;
  reason: string;
  requestedById: string;
  requestedByName: string;
  requestedByRole: string;
  requestedAt: string;
  status: CorrectionRequestStatus;
  reviewedById?: string;
  reviewedByName?: string;
  reviewedByRole?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  appliedAt?: string;
  appliedById?: string;
  appliedByName?: string;
}

/**
 * Filter Parameters for Teacher Attendance
 */
export interface TeacherAttendanceFilterParams {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  departmentId?: string;
  designationId?: string;
  teacherId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  status?: TeacherAttendanceStatus | 'all';
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedTeacherAttendanceResult {
  records: TeacherAttendanceRecordItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Individual Teacher Attendance Summary
 */
export interface TeacherAttendanceSummary {
  teacherId: string;
  teacherName: string;
  employeeId: string;
  departmentName: string;
  designationName: string;
  academicYearId: string;
  academicYearName: string;
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  halfDays: number;
  onLeaveDays: number;
  excusedDays: number;
  attendancePercentage: number;
  standing: 'exemplary' | 'good' | 'warning' | 'critical';
  consecutiveAbsences: number;
  monthWiseSummary: {
    month: string;
    monthName: string;
    workingDays: number;
    present: number;
    absent: number;
    late: number;
    halfDay: number;
    onLeave: number;
    excused: number;
    percentage: number;
  }[];
}

/**
 * Daily Dashboard KPI Summary for Teacher Attendance
 */
export interface TeacherAttendanceDashboardSummary {
  date: string;
  totalActiveTeachers: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  excusedCount: number;
  notMarkedCount: number;
  attendancePercentage: number;
  pendingCorrectionsCount: number;
  pendingLeaveRequestsCount: number;
  activeCoverageAlertsCount: number;
  departmentBreakdown: {
    departmentId: string;
    departmentName: string;
    totalTeachers: number;
    presentCount: number;
    absentCount: number;
    onLeaveCount: number;
    coveragePercentage: number;
  }[];
}

/**
 * Save / Submit Teacher Attendance Payload
 */
export interface SaveTeacherAttendancePayload {
  organizationId: string;
  campusId: string;
  academicYearId: string;
  date: string;
  departmentId?: string;
  action: 'save_draft' | 'submit' | 'lock';
  records: {
    teacherId: string;
    status: TeacherAttendanceStatus;
    notes?: string;
    checkInTime?: string;
    checkOutTime?: string;
    isConfidentialNote?: boolean;
  }[];
  lockReason?: string;
}

// =========================================================================
// LEAVE MANAGEMENT TYPES
// =========================================================================

export type LeaveRequestStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled'
  | 'Withdrawn'
  | 'Completed';

/**
 * Configurable Leave Type
 */
export interface TeacherLeaveTypeItem {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  description: string;
  isPaid: boolean;
  requiresApproval: boolean;
  requiresDocument: boolean;
  maxConsecutiveDays: number;
  annualAllocation: number;
  carryForwardAllowed: boolean;
  carryForwardLimit: number;
  negativeBalanceAllowed: boolean;
  reservePendingBalance: boolean;
  status: 'Active' | 'Inactive';
  createdAt: string;
  updatedAt: string;
}

/**
 * Teacher Leave Balance record
 */
export interface TeacherLeaveBalanceItem {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  employeeId: string;
  departmentName: string;
  academicYearId: string;
  leaveTypeId: string;
  leaveTypeName: string;
  leaveTypeCode: string;
  allocated: number;
  carriedForward: number;
  adjusted: number;
  used: number;
  pending: number;
  remaining: number;
  lastAdjustedAt?: string;
  lastAdjustedBy?: string;
  lastAdjustmentReason?: string;
}

/**
 * Leave Balance Adjustment Audit Item
 */
export interface LeaveBalanceAdjustment {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  leaveTypeId: string;
  leaveTypeName: string;
  academicYearId: string;
  oldBalance: number;
  newBalance: number;
  adjustmentAmount: number;
  reason: string;
  changedById: string;
  changedByName: string;
  changedByRole: string;
  timestamp: string;
}

/**
 * Teacher Leave Request Application
 */
export interface TeacherLeaveRequestItem {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  teacherId: string;
  teacherName: string;
  employeeId: string;
  departmentId: string;
  departmentName: string;
  designationName: string;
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
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: number;
  status: LeaveRequestStatus;
  appliedAt: string;
  approvalHierarchy: {
    step: number;
    roleRequired: string;
    approverId?: string;
    approverName?: string;
    action?: 'approved' | 'rejected' | 'pending';
    actionAt?: string;
    notes?: string;
  }[];
  reviewedById?: string;
  reviewedByName?: string;
  reviewedByRole?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  coverageAlertCreated?: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Substitute Coverage Alert generated when approved leave impacts scheduled classes
 */
export interface SubstituteCoverageAlert {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  leaveRequestId: string;
  teacherId: string;
  teacherName: string;
  departmentId: string;
  departmentName: string;
  date: string;
  dayOfWeek: string;
  impactedClasses: {
    timetablePeriodId: string;
    periodNumber: number;
    periodName: string;
    startTime: string;
    endTime: string;
    classSectionId: string;
    classSectionName: string;
    gradeLevel: string;
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    roomNumber: string;
    assignedSubstituteTeacherId?: string;
    assignedSubstituteTeacherName?: string;
    status: 'Coverage Required' | 'Assigned' | 'Self-Study' | 'Cancelled';
  }[];
  totalImpactedPeriods: number;
  status: 'Unassigned' | 'Partially Covered' | 'Fully Covered' | 'Resolved';
  createdAt: string;
  notes?: string;
}

/**
 * Department Staffing Coverage Summary
 */
export interface DepartmentCoverageSummary {
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  campusId: string;
  totalTeachers: number;
  activeTeachers: number;
  teachersOnLeave: number;
  availableTeachers: number;
  coveragePercentage: number;
  criticalCoverageAlert: boolean;
}

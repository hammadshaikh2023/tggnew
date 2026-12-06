/**
 * The Great Garden School OS - Complete Student Attendance Engine Types (Phase 8A)
 * Multi-tenant, campus-isolated, session-aware attendance architecture.
 */

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'late'
  | 'excused'
  | 'half_day'
  | 'medical'
  | 'leave'
  | 'holiday'
  | 'early_departure'
  | 'unknown';

export type AttendanceType =
  | 'daily'
  | 'period'
  | 'subject'
  | 'exam'
  | 'activity'
  | 'transport';

export type AttendanceSessionStatus =
  | 'draft'
  | 'open'
  | 'in_progress'
  | 'submitted'
  | 'locked'
  | 'cancelled';

export type AttendanceSourceType =
  | 'manual'
  | 'biometric'
  | 'qr'
  | 'rfid'
  | 'face'
  | 'turnstile'
  | 'import'
  | 'api'
  | 'mobile_checkin';

export type CorrectionRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'applied';

/**
 * Attendance Session: represents a single marking event for a class/section on a given date.
 */
export interface AttendanceSession {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  termId?: string;
  termName?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  date: string; // YYYY-MM-DD
  attendanceType: AttendanceType;
  periodNumber?: number;
  periodName?: string;
  subjectId?: string;
  subjectName?: string;
  status: AttendanceSessionStatus;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  halfDayCount: number;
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
 * Individual Student Attendance Record
 */
export interface StudentAttendanceRecord {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  attendanceSessionId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  studentAvatarUrl?: string;
  enrollmentId: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  date: string; // YYYY-MM-DD
  attendanceType: AttendanceType;
  status: AttendanceStatus;
  checkInTime?: string; // HH:mm
  checkOutTime?: string; // HH:mm
  notes?: string;
  remarks?: string;
  isConfidentialNote?: boolean;
  sourceType: AttendanceSourceType;
  markedById: string;
  markedByName: string;
  markedAt: string;
  updatedById?: string;
  updatedByName?: string;
  updatedAt?: string;
  correctionId?: string;
  // Offline sync metadata (extension point)
  isOfflineCreated?: boolean;
  syncStatus?: 'synced' | 'pending' | 'conflict';
  syncTimestamp?: string;
}

/**
 * Attendance Correction Request Workflow
 */
export interface AttendanceCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  attendanceRecordId: string;
  attendanceSessionId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  className: string;
  sectionName: string;
  date: string;
  currentStatus: AttendanceStatus;
  requestedStatus: AttendanceStatus;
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
 * Attendance Settings & Rules (Tenant & Campus Overridable)
 */
export interface AttendanceSettings {
  id: string;
  organizationId: string;
  campusId?: string; // Optional: empty = organization-wide default
  defaultAttendanceType: AttendanceType;
  schoolWorkingDays: number[]; // [1, 2, 3, 4, 5] (1 = Monday, 7 = Sunday)
  weekendPolicy: 'saturday_sunday' | 'sunday_only' | 'friday_saturday' | 'none';
  lateThresholdTime: string; // e.g. "08:15"
  halfDayThresholdTime?: string; // e.g. "11:30"
  excusedStatusBehavior: 'counts_as_present' | 'excluded_from_denominator' | 'marked_as_absence';
  whetherLateCountsAsPresent: boolean;
  latePenaltyWeight: number; // 1 = full present, 0.5 = half day, 0 = absent
  whetherExcusedCountsInDenominator: boolean;
  correctionApprovalRequired: boolean;
  autoLockAfterHours: number; // 0 = no auto-lock, e.g. 24 = locks after 24h
  allowTeachersToEditLocked: boolean; // default false
  allowPastDateMarkingDays: number; // e.g. 7 days back
  allowFutureDateMarking: boolean; // default false
  parentVisibility: boolean;
  studentVisibility: boolean;
  showConfidentialNotesToParent: boolean; // default false
  sendNotificationOnAbsence: boolean;
  sendNotificationOnLate: boolean;
  minimumAttendanceThresholdPercentage: number; // e.g. 75
  updatedAt: string;
  updatedBy: string;
}

/**
 * Filter Parameters for Attendance Records
 */
export interface AttendanceFilterParams {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  termId?: string;
  classId?: string;
  sectionId?: string;
  studentId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  status?: AttendanceStatus | 'all';
  attendanceType?: AttendanceType;
  markedById?: string;
  sourceType?: AttendanceSourceType;
  search?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Paginated Attendance Records Result
 */
export interface PaginatedAttendanceResult {
  records: StudentAttendanceRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Attendance Summary for Student
 */
export interface StudentAttendanceSummary {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  className: string;
  sectionName: string;
  academicYearId: string;
  academicYearName: string;
  totalInstructionalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  halfDays: number;
  attendancePercentage: number;
  statusStanding: 'exemplary' | 'good' | 'warning' | 'critical';
  consecutiveAbsences: number;
  monthWiseSummary: {
    month: string; // "2026-08"
    monthName: string; // "August 2026"
    workingDays: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    percentage: number;
  }[];
}

/**
 * Attendance Summary for a Class / Section
 */
export interface ClassAttendanceSummary {
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  date: string;
  totalEnrolled: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  notMarkedCount: number;
  attendancePercentage: number;
  sessionStatus?: AttendanceSessionStatus;
  sessionId?: string;
  markedByName?: string;
  submittedAt?: string;
}

/**
 * Daily Campus Attendance Dashboard KPI Summary
 */
export interface DailyAttendanceDashboardSummary {
  date: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  notMarkedCount: number;
  attendancePercentage: number;
  totalClasses: number;
  classesCompleted: number;
  classesPending: number;
  classSummaries: ClassAttendanceSummary[];
  recentCorrections: AttendanceCorrectionRequest[];
}

/**
 * Payload to Mark / Update Attendance for a Class/Section
 */
export interface SaveAttendancePayload {
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  classId: string;
  sectionId: string;
  date: string;
  attendanceType: AttendanceType;
  periodNumber?: number;
  periodName?: string;
  subjectId?: string;
  action: 'save_draft' | 'submit' | 'lock';
  records: {
    studentId: string;
    enrollmentId: string;
    status: AttendanceStatus;
    notes?: string;
    checkInTime?: string;
    checkOutTime?: string;
    isConfidentialNote?: boolean;
  }[];
  lockReason?: string;
}

/**
 * Payload to Request Attendance Correction
 */
export interface CreateCorrectionRequestPayload {
  attendanceRecordId: string;
  requestedStatus: AttendanceStatus;
  reason: string;
}

/**
 * Payload for Administrative Lock Override
 */
export interface AttendanceLockOverridePayload {
  sessionId: string;
  reason: string;
}

/**
 * Offline Sync Queue Item
 */
export interface OfflineSyncQueueItem {
  id: string;
  entityType: 'attendance' | 'exam_marks_draft' | 'homework_draft' | 'counseling_note';
  payload: Record<string, unknown>;
  action: 'create' | 'update' | 'delete';
  timestamp: number;
  retryCount: number;
  status: 'pending' | 'syncing' | 'failed' | 'conflict';
  lastError?: string;
}

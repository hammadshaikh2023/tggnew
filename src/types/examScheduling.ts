/**
 * The Great Garden School OS - Phase 11B Types
 * Comprehensive Exam Scheduling, Room Allocations, Invigilator Assignments,
 * Seating Plans, Conflict Detection, Versioning & Operational Changes.
 */

export type ExamSessionStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'ARCHIVED';

export type ExamSessionType = 'written' | 'practical' | 'oral' | 'online' | 'project';

export interface ExamSession {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId: string;
  assessmentId: string;
  assessmentName: string;
  assessmentCode: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  componentId?: string;
  componentName?: string;
  componentCode?: string;
  classIds: string[];
  classNames: string[];
  sectionIds: string[];
  sectionNames: string[];
  sessionDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  originalDurationMinutes?: number;
  durationOverrideReason?: string;
  durationOverrideAuthorizedBy?: string;
  sessionType: ExamSessionType;
  status: ExamSessionStatus;
  version: number;
  isPublished: boolean;
  publishedAt?: string;
  publishedBy?: string;
  totalEligibleStudents: number;
  allocatedStudentsCount: number;
  roomAllocationsCount: number;
  invigilatorsCount: number;
  seatingGenerated: boolean;
  specialInstructions?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface CreateExamSessionPayload {
  organizationId?: string;
  campusId?: string;
  academicYearId: string;
  termId: string;
  assessmentId: string;
  assessmentName?: string;
  assessmentCode?: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  componentId?: string;
  componentName?: string;
  componentCode?: string;
  classIds: string[];
  classNames?: string[];
  sectionIds: string[];
  sectionNames?: string[];
  sessionDate: string;
  startTime: string;
  endTime?: string;
  durationMinutes: number;
  originalDurationMinutes?: number;
  durationOverrideReason?: string;
  durationOverrideAuthorizedBy?: string;
  sessionType?: ExamSessionType;
  specialInstructions?: string;
}

export interface UpdateExamSessionPayload extends Partial<CreateExamSessionPayload> {
  status?: ExamSessionStatus;
  isPublished?: boolean;
}

export interface DurationOverridePayload {
  sessionId: string;
  newDurationMinutes: number;
  reason: string;
  authorizedBy: string;
}

export interface ExamRoomAllocation {
  id: string;
  sessionId: string;
  roomId: string;
  roomName: string;
  roomNumber: string;
  buildingName: string;
  floor: string | number;
  roomType: string;
  capacity: number;
  studentIds: string[];
  allocatedCount: number;
  sectionIds: string[];
  status: 'allocated' | 'seating_generated' | 'ready';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AllocateRoomPayload {
  sessionId: string;
  roomId: string;
  sectionIds?: string[];
  studentIds?: string[];
  notes?: string;
}

export type InvigilatorRole =
  | 'PRIMARY_INVIGILATOR'
  | 'ASSISTANT_INVIGILATOR'
  | 'EXAM_OFFICER'
  | 'HALL_SUPERVISOR';

export interface ExamInvigilatorAssignment {
  id: string;
  sessionId: string;
  sessionTitle: string;
  roomAllocationId?: string;
  roomId?: string;
  roomName?: string;
  teacherId: string;
  teacherName: string;
  teacherEmail?: string;
  teacherEmployeeId?: string;
  role: InvigilatorRole;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: 'assigned' | 'confirmed' | 'replaced' | 'relieved';
  assignedBy: string;
  assignedAt: string;
  notes?: string;
}

export interface AssignInvigilatorPayload {
  sessionId: string;
  roomAllocationId?: string;
  roomId?: string;
  teacherId: string;
  role: InvigilatorRole;
  notes?: string;
}

export interface TeacherInvigilatorWorkload {
  teacherId: string;
  teacherName: string;
  teacherCode: string;
  assignedSessionsCount: number;
  totalHours: number;
  datesAssigned: string[];
  isOnLeaveOnAssignedDates: boolean;
  hasOverlaps: boolean;
}

export type SeatingPolicy =
  | 'sequential'
  | 'alternating_sections'
  | 'mixed_sections'
  | 'alphabetical'
  | 'roll_number'
  | 'randomized';

export type SeatNumberingFormat = 'row_col' | 'sequential' | 'custom_prefix';

export interface ExamSeat {
  id: string;
  seatingPlanId: string;
  sessionId: string;
  roomId: string;
  seatNumber: string;
  row: number;
  col: number;
  studentId?: string;
  studentName?: string;
  admissionNumber?: string;
  rollNumber?: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  isBlocked: boolean;
  isSpecialAccommodation?: boolean;
  notes?: string;
}

export interface ExamSeatingPlan {
  id: string;
  sessionId: string;
  roomId: string;
  roomName: string;
  rows: number;
  columns: number;
  totalSeats: number;
  aisleColumns: number[];
  blockedSeats: string[]; // e.g. ["R1C3", "R2C4"]
  teacherDeskPosition: 'front_center' | 'front_left' | 'front_right';
  policy: SeatingPolicy;
  numberingFormat: SeatNumberingFormat;
  seats: ExamSeat[];
  seatedStudentsCount: number;
  emptySeatsCount: number;
  version: number;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateSeatingPlanPayload {
  sessionId: string;
  roomId: string;
  rows?: number;
  columns?: number;
  aisleColumns?: number[];
  blockedSeats?: string[];
  policy?: SeatingPolicy;
  numberingFormat?: SeatNumberingFormat;
  teacherDeskPosition?: 'front_center' | 'front_left' | 'front_right';
}

export interface SeatSwapPayload {
  seatingPlanId: string;
  seatIdA: string;
  seatIdB: string;
  reason?: string;
}

export type ExamChangeType =
  | 'ROOM_CHANGE'
  | 'TIME_CHANGE'
  | 'INVIGILATOR_CHANGE'
  | 'RESCHEDULE'
  | 'CANCELLATION';

export interface ExamOperationalChange {
  id: string;
  sessionId: string;
  sessionTitle: string;
  assessmentId: string;
  assessmentName: string;
  changeType: ExamChangeType;
  title: string;
  reason: string;
  previousValue: string;
  newValue: string;
  effectiveDate: string;
  requestedBy: string;
  requestedByName: string;
  requestedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PUBLISHED';
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  impact: {
    studentsCount: number;
    teachersCount: number;
    roomsCount: number;
    sectionsCount: number;
  };
  notificationsSent: boolean;
  notificationsSentAt?: string;
}

export interface CreateOperationalChangePayload {
  sessionId: string;
  changeType: ExamChangeType;
  title: string;
  reason: string;
  previousValue: string;
  newValue: string;
  effectiveDate: string;
  autoApprove?: boolean;
}

export type ExamConflictType =
  | 'STUDENT_OVERLAP'
  | 'STUDENT_EXCESSIVE_DAILY'
  | 'STUDENT_MIN_BREAK'
  | 'ROOM_OVERLAP'
  | 'CAPACITY_EXCEEDED'
  | 'INVIGILATOR_OVERLAP'
  | 'INVIGILATOR_LEAVE'
  | 'INVIGILATOR_MAX_HOURS'
  | 'INVIGILATOR_WORKLOAD'
  | 'HOLIDAY_CONFLICT'
  | 'UNSEATED_STUDENT'
  | 'UNASSIGNED_ROOM'
  | 'NO_PRIMARY_INVIGILATOR';

export interface ExamConflict {
  id: string;
  type: ExamConflictType;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  sessionId: string;
  sessionTitle: string;
  relatedSessionId?: string;
  relatedSessionTitle?: string;
  relatedEntityId?: string;
  relatedEntityName?: string;
  date: string;
  isWaived: boolean;
  waivedBy?: string;
  waiveReason?: string;
  waivedAt?: string;
  canAutoFix: boolean;
  createdAt: string;
}

export interface WaiveConflictPayload {
  conflictId: string;
  reason: string;
}

export interface ExamScheduleVersion {
  id: string;
  versionNumber: number;
  assessmentId: string;
  assessmentName: string;
  changeSummary: string;
  sessionsSnapshot: ExamSession[];
  roomsSnapshot: ExamRoomAllocation[];
  invigilatorsSnapshot: ExamInvigilatorAssignment[];
  seatingSnapshot: ExamSeatingPlan[];
  isPublished: boolean;
  publishedAt?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface VersionDiff {
  sessionsAdded: ExamSession[];
  sessionsRemoved: ExamSession[];
  sessionsMoved: { session: ExamSession; oldDate: string; newDate: string }[];
  roomsChanged: { sessionTitle: string; oldRoom: string; newRoom: string }[];
  invigilatorsChanged: { sessionTitle: string; oldInvigilator: string; newInvigilator: string }[];
}

export interface ExamSchedulingSettings {
  organizationId: string;
  campusId?: string;
  minBreakBetweenExamsMinutes: number;
  maxExamsPerStudentPerDay: number;
  maxInvigilatorSessionsPerDay: number;
  maxInvigilatorHoursPerDay: number;
  defaultSeatingPolicy: SeatingPolicy;
  defaultNumberingFormat: SeatNumberingFormat;
  preventSchedulingOnHolidays: boolean;
  preventInvigilationOnLeave: boolean;
  requirePrimaryInvigilator: boolean;
  allowDurationOverrideWithReason: boolean;
  autoNotifyOnOperationalChange: boolean;
  updatedAt?: string;
}

export interface ExamReadinessResult {
  isReady: boolean;
  overallScore: number;
  totalChecks: number;
  passedChecks: number;
  blockingErrors: string[];
  warnings: string[];
  details: {
    allSubjectsScheduled: boolean;
    allRoomsAllocated: boolean;
    allInvigilatorsAssigned: boolean;
    seatingGenerated: boolean;
    zeroCriticalConflicts: boolean;
    studentEligibilityConfirmed: boolean;
  };
}

export interface StudentExamTimetableItem {
  sessionId: string;
  assessmentId: string;
  assessmentName: string;
  subjectName: string;
  subjectCode: string;
  componentName?: string;
  componentCode?: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  roomName: string;
  roomNumber: string;
  buildingName: string;
  floor: string | number;
  seatNumber?: string;
  status: ExamSessionStatus;
  specialInstructions?: string;
}

export interface TeacherExamDutyItem {
  id: string;
  sessionId: string;
  assessmentName: string;
  subjectName: string;
  componentName?: string;
  role: InvigilatorRole;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  roomName: string;
  roomNumber: string;
  buildingName: string;
  floor: string | number;
  totalStudents: number;
  coInvigilators: string[];
  status: 'assigned' | 'confirmed' | 'replaced' | 'relieved';
  instructions?: string;
}

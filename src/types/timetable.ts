/**
 * The Great Garden School OS - Timetable Foundation Types (Phase 10A)
 * Covers Timetable Structure, Working Days, Periods, Bell Schedule, Breaks,
 * Rooms, Buildings, Floors, Timetable Settings, Scheduling Rules, Versions, and Conflicts.
 */

import { Weekday } from './academic';
export type { Weekday };

export type DayOfWeek = Weekday;

export type TimetableStatus = 'draft' | 'under_review' | 'published' | 'active' | 'archived';

export type PeriodType =
  | 'teaching'
  | 'break'
  | 'assembly'
  | 'activity'
  | 'study_hall'
  | 'free'
  | 'exam'
  | 'homeroom'
  | 'prep'
  | 'other';

export type RoomType =
  | 'classroom'
  | 'laboratory'
  | 'computer_lab'
  | 'library'
  | 'auditorium'
  | 'sports_hall'
  | 'art_studio'
  | 'music_room'
  | 'meeting_room'
  | 'seminar_room'
  | 'staff_room'
  | 'cafeteria'
  | 'other';

export type RoomStatus =
  | 'available'
  | 'occupied'
  | 'reserved'
  | 'under_maintenance'
  | 'maintenance'
  | 'inactive'
  | 'archived';

export type RuleSeverity = 'error' | 'warning' | 'info' | 'disabled';

export type SchedulingMode = 'standard' | 'flexible' | 'block' | 'rotating' | 'modular';

export type WorkingDayStatus = 'working' | 'off' | 'half_day' | 'custom';

export type TimetableConflictType =
  | 'TEACHER_DOUBLE_BOOKING'
  | 'SECTION_DOUBLE_BOOKING'
  | 'ROOM_DOUBLE_BOOKING'
  | 'ROOM_CAPACITY_EXCEEDED'
  | 'TEACHER_OUTSIDE_WORKING_HOURS'
  | 'NON_WORKING_DAY_SCHEDULED'
  | 'INACTIVE_PERIOD_USED'
  | 'INACTIVE_TEACHER_USED'
  | 'INACTIVE_ROOM_USED'
  | 'MAX_CONSECUTIVE_PERIODS'
  | 'SUBJECT_ROOM_TYPE_MISMATCH'
  | 'ACADEMIC_SCOPE_CONFLICT'
  | 'PERIOD_OVERLAP_CONFLICT'
  | 'CAMPUS_MISMATCH'
  | 'TEACHER_MAX_DAILY_EXCEEDED'
  | 'BREAK_PERIOD_SCHEDULED'
  | 'TEACHER_AVAILABILITY_CLASH';

export type TimetableConflictStatus = 'detected' | 'resolved' | 'waived' | 'ignored_waived';

/**
 * Working Day Configuration
 */
export interface TimetableWorkingDay {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  dayOfWeek: Weekday;
  dayName: string; // e.g. "Monday"
  enabled: boolean;
  startTime: string; // HH:mm e.g. "08:00"
  endTime: string; // HH:mm e.g. "15:00"
  status: 'working' | 'off' | 'half_day' | 'custom';
  expectedPeriodsCount?: number;
  notes?: string;
  isCalendarOverride?: boolean;
  calendarOverrideReason?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Period Definition
 */
export interface TimetablePeriod {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  templateId?: string;
  name: string; // e.g. "Period 1"
  shortName: string; // e.g. "P1"
  code: string; // e.g. "MAIN-P1" (unique per scope)
  sequence: number; // 1, 2, 3...
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number; // calculated from start/end
  type: PeriodType;
  status: 'active' | 'inactive' | 'archived';
  daysOfWeek: Weekday[]; // days this period applies to (defaults to all working days)
  color?: string;
  description?: string;
  allowOverlap?: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Break Period Definition
 */
export interface TimetableBreak {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  templateId?: string;
  name: string; // e.g. "Morning Snack Break", "Lunch Break"
  shortName?: string;
  code: string; // e.g. "BRK-LUNCH"
  sequence: number;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  applicableDays: Weekday[];
  status: 'active' | 'inactive' | 'archived';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Room Feature tag
 */
export type RoomFeatureKey =
  | 'projector'
  | 'smart_board'
  | 'computers'
  | 'laboratory_equipment'
  | 'accessibility'
  | 'air_conditioning'
  | 'audio_system'
  | 'wifi'
  | 'natural_light'
  | 'video_conference'
  | 'fume_hood'
  | 'safety_shower'
  | 'piano'
  | 'stage_lighting';

export type RoomFeature = RoomFeatureKey;

export interface BellScheduleItem {
  id: string;
  name: string;
  shortName: string;
  code: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  itemType: 'period' | 'break';
  periodType?: PeriodType;
  sequence: number;
  color?: string;
  notes?: string;
  status?: string;
  applicableDays?: Weekday[];
}

export interface TimetableReadinessCheckItem {
  id?: string;
  key?: string;
  label: string;
  isMet?: boolean;
  passed?: boolean;
  score?: number;
  maxScore?: number;
  details: string;
  tabKey?: string;
}

export interface TimetableReadinessScore {
  overallScore: number; // 0 to 100
  isReadyForGeneration?: boolean;
  isReadyForAssignments?: boolean;
  workingDaysConfigured?: boolean;
  periodsConfigured?: boolean;
  breaksConfigured?: boolean;
  roomsConfigured?: boolean;
  rulesConfigured?: boolean;
  zeroBlockingErrors?: boolean;
  unresolvedErrorsCount?: number;
  checklist: TimetableReadinessCheckItem[];
}

export interface TimetableMetrics {
  totalWorkingDays: number;
  totalPeriods: number;
  teachingPeriods?: number;
  totalBreaks: number;
  totalRooms: number;
  availableRooms: number;
  totalCapacity?: number;
  totalSeatingCapacity?: number;
  totalTemplates?: number;
  activeVersionsCount?: number;
  blockingErrorsCount: number;
  warningConflictsCount?: number;
  warningsCount?: number;
  unresolvedConflictsCount: number;
  totalTeachingMinutesPerDay?: number;
  totalWeeklyScheduleSlots?: number;
  specializedLabsCount?: number;
  activeVersionName?: string;
}

export interface RoomFeatureDefinition {
  key: RoomFeatureKey | string;
  label: string;
  icon?: string;
  category: 'av' | 'tech' | 'comfort' | 'science' | 'specialized';
}

/**
 * Building Structure
 */
export interface BuildingModel {
  id: string;
  organizationId: string;
  campusId: string;
  name: string; // e.g. "Science & Innovation Wing"
  code: string; // e.g. "SCI-WING"
  floorsCount: number;
  totalRooms: number;
  description?: string;
  status: 'active' | 'inactive';
}

/**
 * Floor Structure
 */
export interface FloorModel {
  id: string;
  organizationId: string;
  campusId: string;
  buildingId: string;
  buildingName: string;
  floorNumber: number; // e.g. 0 for Ground, 1 for 1st Floor
  name: string; // e.g. "Ground Floor", "2nd Floor"
  code: string; // e.g. "GF", "F2"
}

/**
 * Room Model
 */
export interface RoomModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  name: string; // e.g. "Physics Laboratory 1"
  roomNumber: string; // e.g. "LAB-B204"
  code: string; // e.g. "MAIN-B204" (unique per campus)
  building?: string;
  buildingId?: string;
  floor?: string;
  floorNumber?: number;
  capacity: number;
  roomType: RoomType;
  features: string[]; // e.g. ['projector', 'smart_board', 'laboratory_equipment']
  status: RoomStatus;
  description?: string;
  wingOrBlock?: string;
  notes?: string;
  isSharedSpace?: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Schedule Template (e.g. Standard, Half Day, Friday, Exam)
 */
export interface TimetableTemplate {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  name: string; // e.g. "Standard School Day", "Friday Early Dismissal", "Half Day Exam"
  code: string; // e.g. "TMPL-STANDARD"
  templateType: 'regular' | 'half_day' | 'friday' | 'exam' | 'special_event' | 'custom';
  description?: string;
  defaultStartTime: string;
  defaultEndTime: string;
  isDefault: boolean;
  periodsCount: number;
  breaksCount: number;
  status: 'active' | 'inactive' | 'archived';
  periodIds: string[];
  breakIds: string[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Timetable Settings
 */
export interface TimetableSettingsModel {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  defaultWorkingDays: Weekday[];
  defaultSchoolStartTime: string; // "08:00"
  defaultSchoolEndTime: string; // "15:00"
  defaultPeriodDurationMinutes: number; // 40
  minimumPeriodDurationMinutes: number; // 20
  maximumPeriodDurationMinutes: number; // 90
  schedulingMode: SchedulingMode;
  isRoomUsageRequired: boolean;
  enableTeacherConflictChecking: boolean;
  enableSectionConflictChecking: boolean;
  enableRoomConflictChecking: boolean;
  enableCapacityChecking: boolean;
  allowOverlappingPeriods: boolean;
  allowCrossCampusTeachers: boolean;
  maxConsecutiveTeachingPeriods: number; // e.g. 3
  maxDailyTeachingPeriodsPerTeacher: number; // e.g. 6
  bellChimeEnabled: boolean;
  updatedAt: string;
  updatedBy: string;
}

/**
 * Scheduling Rule Definition
 */
export interface TimetableRuleModel {
  id: string;
  organizationId: string;
  campusId: string;
  code: TimetableConflictType | string;
  name: string; // e.g. "Prevent Teacher Double Booking"
  description: string;
  category: 'teacher' | 'section' | 'room' | 'time' | 'academic' | 'capacity';
  severity: RuleSeverity;
  isActive?: boolean;
  isSystemRule: boolean;
  parameters?: Record<string, any>;
  customMessage?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Timetable Version Model
 */
export interface TimetableVersionModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  academicTerm?: string;
  templateId?: string;
  versionNumber: number; // 1, 2, 3...
  name: string; // e.g. "2026-2027 Master Schedule V1"
  code: string; // e.g. "TT-2026-V1"
  effectiveFrom: string; // YYYY-MM-DD
  effectiveUntil: string; // YYYY-MM-DD
  effectiveTo?: string; // Alias
  status: TimetableStatus;
  isLocked?: boolean;
  description?: string;
  changeLog?: string;
  publishedAt?: string;
  publishedById?: string;
  publishedByName?: string;
  reviewedById?: string;
  reviewedByName?: string;
  totalPeriodsConfigured: number;
  totalRoomsAvailable: number;
  workingDaysCount: number;
  conflictCount: number;
  hasBlockingErrors: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Timetable Conflict Record
 */
export interface TimetableConflictRecord {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  termId?: string;
  versionId?: string;
  conflictType: TimetableConflictType;
  severity: 'error' | 'warning' | 'info';
  entityType: 'room' | 'period' | 'teacher' | 'section' | 'timetable_slot' | 'rule' | 'scope';
  entityId: string;
  entityName: string;
  message: string;
  details?: string;
  context?: {
    dayOfWeek?: Weekday;
    periodId?: string;
    periodName?: string;
    periodTime?: string;
    roomId?: string;
    roomName?: string;
    roomCapacity?: number;
    teacherId?: string;
    teacherName?: string;
    classId?: string;
    className?: string;
    sectionId?: string;
    sectionName?: string;
    sectionEnrolled?: number;
    subjectId?: string;
    subjectName?: string;
    requiredRoomType?: RoomType;
    actualRoomType?: RoomType;
  };
  status: TimetableConflictStatus;
  detectedAt: string;
  resolvedAt?: string;
  resolvedById?: string;
  resolvedByName?: string;
  resolutionNotes?: string;
  waiverReason?: string;
  waivedById?: string;
  waivedByName?: string;
  waivedAt?: string;
}

/**
 * Teacher Constraint Model (Foundation)
 */
export interface TeacherTimetableConstraint {
  id: string;
  teacherId: string;
  teacherName: string;
  organizationId: string;
  campusId: string;
  availableDays: Weekday[];
  unavailablePeriodSequences: number[];
  maxDailyPeriods: number;
  maxConsecutivePeriods: number;
  preferredRoomIds?: string[];
  preferredSubjects?: string[];
  crossCampusAllowed: boolean;
  notes?: string;
}

/**
 * Subject Room Type Requirement Mapping (Foundation)
 */
export interface SubjectRoomRequirement {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  organizationId: string;
  requiredRoomType: RoomType;
  preferredFeatures?: string[];
  isLabMandatory: boolean;
}

/**
 * Payloads for mutations
 */
export interface CreatePeriodPayload {
  campusId: string;
  academicYearId: string;
  termId?: string;
  templateId?: string;
  name: string;
  shortName: string;
  code: string;
  sequence: number;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  type: PeriodType;
  daysOfWeek?: Weekday[];
  color?: string;
  description?: string;
  allowOverlap?: boolean;
}

export interface UpdatePeriodPayload {
  name?: string;
  shortName?: string;
  code?: string;
  sequence?: number;
  startTime?: string;
  endTime?: string;
  type?: PeriodType;
  daysOfWeek?: Weekday[];
  color?: string;
  description?: string;
  allowOverlap?: boolean;
  status?: 'active' | 'inactive' | 'archived';
}

export interface CreateBreakPayload {
  campusId: string;
  academicYearId: string;
  termId?: string;
  templateId?: string;
  name: string;
  shortName?: string;
  code: string;
  sequence: number;
  startTime: string;
  endTime: string;
  applicableDays?: Weekday[];
  notes?: string;
}

export interface UpdateBreakPayload {
  name?: string;
  shortName?: string;
  code?: string;
  sequence?: number;
  startTime?: string;
  endTime?: string;
  applicableDays?: Weekday[];
  notes?: string;
  status?: 'active' | 'inactive' | 'archived';
}

export interface CreateRoomPayload {
  campusId: string;
  name: string;
  roomNumber: string;
  code: string;
  building?: string;
  buildingId?: string;
  floor?: string;
  floorNumber?: number;
  capacity: number;
  roomType: RoomType;
  features?: string[];
  description?: string;
  wingOrBlock?: string;
  notes?: string;
  isSharedSpace?: boolean;
}

export interface UpdateRoomPayload {
  name?: string;
  roomNumber?: string;
  code?: string;
  building?: string;
  buildingId?: string;
  floor?: string;
  floorNumber?: number;
  capacity?: number;
  roomType?: RoomType;
  features?: string[];
  description?: string;
  wingOrBlock?: string;
  notes?: string;
  isSharedSpace?: boolean;
  status?: RoomStatus;
}

export interface UpdateWorkingDayPayload {
  enabled?: boolean;
  startTime?: string;
  endTime?: string;
  status?: 'working' | 'off' | 'half_day' | 'custom';
  notes?: string;
}

export interface UpdateTimetableSettingsPayload {
  defaultWorkingDays?: Weekday[];
  defaultSchoolStartTime?: string;
  defaultSchoolEndTime?: string;
  defaultPeriodDurationMinutes?: number;
  minimumPeriodDurationMinutes?: number;
  maximumPeriodDurationMinutes?: number;
  schedulingMode?: SchedulingMode;
  isRoomUsageRequired?: boolean;
  enableTeacherConflictChecking?: boolean;
  enableSectionConflictChecking?: boolean;
  enableRoomConflictChecking?: boolean;
  enableCapacityChecking?: boolean;
  allowOverlappingPeriods?: boolean;
  allowCrossCampusTeachers?: boolean;
  maxConsecutiveTeachingPeriods?: number;
  maxDailyTeachingPeriodsPerTeacher?: number;
  bellChimeEnabled?: boolean;
}

export interface CreateTimetableTemplatePayload {
  campusId: string;
  academicYearId: string;
  name: string;
  code: string;
  templateType: TimetableTemplate['templateType'];
  description?: string;
  defaultStartTime: string;
  defaultEndTime: string;
  isDefault?: boolean;
  periodIds: string[];
  breakIds: string[];
}

export interface CreateTimetableVersionPayload {
  campusId: string;
  academicYearId: string;
  termId?: string;
  templateId?: string;
  name: string;
  code: string;
  effectiveFrom: string;
  effectiveUntil: string;
  description?: string;
}

export interface TimetableSummaryDashboard {
  academicYear: { id: string; name: string; code: string; isCurrent: boolean };
  term?: { id: string; name: string; code: string };
  campus: { id: string; name: string; code: string };
  workingDaysCount: number;
  totalWorkingDaysList: TimetableWorkingDay[];
  periodsCount: number;
  teachingPeriodsCount: number;
  breaksCount: number;
  totalRoomsCount: number;
  availableRoomsCount: number;
  rulesConfiguredCount: number;
  activeRulesCount: number;
  activeVersion?: TimetableVersionModel;
  totalConflicts: {
    total: number;
    errors: number;
    warnings: number;
    resolved: number;
    waived: number;
  };
  configurationReadiness: {
    isWorkingDaysConfigured: boolean;
    isPeriodsConfigured: boolean;
    isBreaksConfigured: boolean;
    isRoomsConfigured: boolean;
    isRulesConfigured: boolean;
    readinessScore: number; // 0 to 100
  };
}

// ============================================================
// PHASE 10B: CLASS & SECTION TIMETABLE BUILDER TYPES
// ============================================================

/**
 * Timetable Slot Model
 * Core teaching slot mapping Day + Period + Class + Section + Subject + Teacher + Room
 */
export interface TimetableSlotModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  timetableVersionId: string;
  timetableVersionName?: string;
  dayOfWeek: Weekday;
  periodId: string;
  periodName?: string;
  periodCode?: string;
  periodSequence?: number;
  periodOrder?: number;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  classId: string;
  className: string;
  classCode?: string;
  sectionId: string;
  sectionName: string;
  sectionCode?: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  departmentId?: string;
  departmentName?: string;
  teacherId: string;
  teacherName: string;
  teacherCode?: string;
  teacherEmail?: string;
  teacherAvatarUrl?: string;
  roomId: string;
  roomName: string;
  roomNumber: string;
  buildingName?: string;
  floorName?: string;
  roomType?: RoomType;
  roomCapacity?: number;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveUntil: string; // YYYY-MM-DD
  status: 'draft' | 'active' | 'archived';
  notes?: string;
  color?: string;
  subjectColor?: string;
  isLabSession?: boolean;
  isElective?: boolean;
  isCoTeaching?: boolean;
  consecutiveIndex?: number; // 1 = first period of double block, 2 = second period
  enrolledStudentsCount?: number;
  hasConflict?: boolean;
  conflictSummary?: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export type TimetableSlot = TimetableSlotModel;

/**
 * Subject Coverage Analysis (Required Weekly Periods vs Scheduled)
 */
export type SubjectCoverageStatus =
  | 'complete'
  | 'under_scheduled'
  | 'over_scheduled'
  | 'not_scheduled';

export interface SubjectCoverageItem {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  subjectColor?: string;
  departmentName?: string;
  isRequired?: boolean;
  weeklyPeriodsRequired: number;
  weeklyPeriodsScheduled: number;
  difference?: number;
  variance?: number;
  status: SubjectCoverageStatus;
  assignedTeacherId?: string;
  assignedTeacherName?: string;
  isLabRequired?: boolean;
}

/**
 * Section Timetable Completeness Summary
 */
export interface SectionTimetableCompleteness {
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  totalRequiredPeriods?: number;
  totalWeeklyPeriodsRequired: number;
  totalScheduledPeriods?: number;
  totalWeeklyPeriodsScheduled?: number;
  freePeriodsCount?: number;
  missingPeriodsCount?: number;
  isComplete?: boolean;
  isFullyScheduled?: boolean;
  completionPercentage?: number;
  coverageStatus?: 'complete' | 'under_scheduled' | 'over_scheduled';
  coverageItems?: SubjectCoverageItem[];
  subjectCoverage?: SubjectCoverageItem[];
}

/**
 * Teacher Workload Analysis in Timetable Context
 */
export interface TeacherTimetableWorkload {
  teacherId: string;
  teacherName: string;
  teacherCode: string;
  weeklyPeriodsAssigned: number;
  maxWeeklyPeriodsLimit: number;
  dailyDistribution: Record<Weekday, number>;
  assignedSections: { sectionId: string; sectionName: string; className: string; subjectName: string; periods: number }[];
  status: 'normal' | 'near_limit' | 'exceeded';
  excessPeriods: number;
  consecutiveViolationsCount: number;
}

/**
 * Facility Room Usage Summary
 */
export interface RoomTimetableUsage {
  roomId: string;
  roomName: string;
  roomNumber: string;
  building?: string;
  floor?: string;
  roomType: RoomType;
  capacity: number;
  weeklyPeriodsBooked: number;
  totalWeeklyBookedPeriods?: number;
  totalAvailablePeriods: number;
  utilizationPercentage: number;
  hasClash?: boolean;
  conflictCount?: number;
}

/**
 * Timetable Validation Report
 */
export interface TimetableValidationReport {
  versionId?: string;
  scannedAt: string;
  totalSlotsScanned: number;
  totalErrors: number;
  totalWarnings: number;
  totalInfo: number;
  canPublish: boolean;
  errors: TimetableConflictRecord[];
  warnings: TimetableConflictRecord[];
  info: TimetableConflictRecord[];
}

/**
 * Version Diff Item
 */
export interface TimetableSlotDiffItem {
  slotId: string;
  dayOfWeek: Weekday;
  periodName: string;
  className: string;
  sectionName: string;
  subjectName: string;
  type: 'added' | 'removed' | 'modified';
  changeDescription: string;
  fieldChanges?: {
    field: string;
    oldValue: string;
    newValue: string;
  }[];
}

export interface TimetableVersionDiff {
  baseVersionId: string;
  baseVersionName: string;
  targetVersionId: string;
  targetVersionName: string;
  totalChanges: number;
  addedCount: number;
  removedCount: number;
  modifiedCount: number;
  addedSlots?: TimetableSlotModel[];
  removedSlots?: TimetableSlotModel[];
  modifiedSlots?: { previous: TimetableSlotModel; updated: TimetableSlotModel; diff: string[] }[];
  diffItems: TimetableSlotDiffItem[];
}

/**
 * Payloads for Timetable Slot Operations
 */
export interface CreateTimetableSlotPayload {
  organizationId?: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  timetableVersionId: string;
  dayOfWeek: Weekday;
  periodId: string;
  periodName?: string;
  periodOrder?: number;
  periodSequence?: number;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  classId: string;
  className?: string;
  classCode?: string;
  sectionId: string;
  sectionName?: string;
  sectionCode?: string;
  subjectId: string;
  subjectName?: string;
  subjectCode?: string;
  teacherId: string;
  teacherName?: string;
  teacherEmail?: string;
  teacherAvatarUrl?: string;
  roomId: string;
  roomName?: string;
  roomNumber?: string;
  effectiveFrom?: string;
  effectiveUntil?: string;
  notes?: string;
  status?: 'draft' | 'active';
  color?: string;
  subjectColor?: string;
  isLabSession?: boolean;
  isElective?: boolean;
  isCoTeaching?: boolean;
  enrolledStudentsCount?: number;
}

export interface UpdateTimetableSlotPayload {
  dayOfWeek?: Weekday;
  periodId?: string;
  periodName?: string;
  periodOrder?: number;
  periodSequence?: number;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  subjectId?: string;
  subjectName?: string;
  subjectCode?: string;
  teacherId?: string;
  teacherName?: string;
  teacherEmail?: string;
  teacherAvatarUrl?: string;
  roomId?: string;
  roomName?: string;
  roomNumber?: string;
  notes?: string;
  status?: 'draft' | 'active' | 'archived';
  effectiveFrom?: string;
  effectiveUntil?: string;
  color?: string;
  subjectColor?: string;
  isLabSession?: boolean;
  isElective?: boolean;
  isCoTeaching?: boolean;
  hasConflict?: boolean;
  conflictSummary?: string;
}

export interface MoveTimetableSlotPayload {
  slotId: string;
  targetDayOfWeek: Weekday;
  targetPeriodId: string;
  targetRoomId?: string;
  overrideWarnings?: boolean;
}

export interface DuplicateTimetableSlotPayload {
  slotId?: string;
  sourceSlotId?: string;
  targetDayOfWeek: Weekday;
  targetPeriodId: string;
  targetRoomId?: string;
}

export interface CopyDayTimetablePayload {
  organizationId?: string;
  campusId: string;
  academicYearId?: string;
  timetableVersionId: string;
  classId: string;
  sectionId: string;
  sourceDay: Weekday;
  targetDay: Weekday;
  overwrite?: boolean;
  overwriteExisting?: boolean;
}

export interface CopySectionTimetablePayload {
  organizationId?: string;
  campusId: string;
  academicYearId?: string;
  timetableVersionId: string;
  classId: string;
  sourceSectionId: string;
  targetSectionId: string;
  overwrite?: boolean;
  overwriteExisting?: boolean;
}

export interface BulkScheduleSlotPayload {
  organizationId?: string;
  campusId: string;
  academicYearId: string;
  termId?: string;
  timetableVersionId: string;
  classId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  roomId: string;
  isLabSession?: boolean;
  isElective?: boolean;
  slotTargets: {
    dayOfWeek: Weekday;
    periodId: string;
  }[];
  effectiveFrom?: string;
  effectiveUntil?: string;
  notes?: string;
}

export interface PublishTimetableVersionPayload {
  versionId: string;
  changeLog?: string;
  effectiveFrom?: string;
  effectiveUntil?: string;
}

export interface RollbackTimetableVersionPayload {
  targetVersionId: string;
  reason: string;
}

// =========================================================================
// PHASE 10C: TEACHER TIMETABLE, AVAILABILITY, WORKLOAD & SCHEDULING
// =========================================================================

export type TeacherAvailabilityPreference =
  | 'available'
  | 'unavailable'
  | 'preferred'
  | 'discouraged';

export interface TeacherAvailabilitySlot {
  dayOfWeek: Weekday;
  periodId: string;
  periodName?: string;
  periodSequence?: number;
  preference: TeacherAvailabilityPreference;
  reason?: string;
}

export interface TeacherAvailabilityProfile {
  id: string;
  teacherId: string;
  teacherName: string;
  teacherCode?: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  workingDays: Weekday[];
  isPartTime?: boolean;
  slots: TeacherAvailabilitySlot[];
  maxWeeklyPeriods: number; // default 24
  maxDailyPeriods: number; // default 5 or 6
  maxConsecutivePeriods: number; // default 3
  minFreePeriodsPerWeek: number; // default 5
  effectiveFrom?: string;
  effectiveUntil?: string;
  notes?: string;
  updatedAt: string;
}

export type TeacherAvailabilityReasonType =
  | 'admin_duty'
  | 'hod_responsibility'
  | 'part_time_contract'
  | 'research_prep'
  | 'medical_personal'
  | 'other';

export interface TeacherAvailabilityRequest {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  teacherId: string;
  teacherName: string;
  teacherCode?: string;
  departmentName?: string;
  dayOfWeek: Weekday;
  periodId: string;
  periodName?: string;
  requestedPreference: TeacherAvailabilityPreference;
  reasonType: TeacherAvailabilityReasonType;
  reasonDetails: string;
  effectiveFrom?: string;
  effectiveUntil?: string;
  isRecurring: boolean;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  reviewedById?: string;
  reviewedByName?: string;
  reviewNotes?: string;
}

export type TeacherScheduleChangeType =
  | 'created'
  | 'moved'
  | 'reassigned'
  | 'swapped'
  | 'room_changed'
  | 'cancelled';

export interface TeacherScheduleChangeRecord {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  timetableVersionId: string;
  slotId: string;
  teacherId: string;
  teacherName: string;
  changeType: TeacherScheduleChangeType;
  previousState: {
    dayOfWeek?: Weekday;
    periodId?: string;
    periodName?: string;
    roomId?: string;
    roomName?: string;
    teacherId?: string;
    teacherName?: string;
  };
  newState: {
    dayOfWeek?: Weekday;
    periodId?: string;
    periodName?: string;
    roomId?: string;
    roomName?: string;
    teacherId?: string;
    teacherName?: string;
  };
  className: string;
  sectionName: string;
  subjectName: string;
  reason?: string;
  changedById: string;
  changedByName: string;
  timestamp: string;
  isReadByTeacher?: boolean;
}

export interface TeacherConsecutiveViolation {
  dayOfWeek: Weekday;
  periodNames: string[];
  periodCount: number;
  maxAllowed: number;
}

export interface TeacherWorkloadAnalysis {
  teacherId: string;
  teacherName: string;
  teacherCode?: string;
  departmentId?: string;
  departmentName?: string;
  avatarUrl?: string;
  weeklyPeriodsAssigned: number;
  maxWeeklyLimit: number;
  utilizationPercentage: number;
  status: 'under_allocated' | 'optimal' | 'near_capacity' | 'exceeded';
  dailyLoads: Record<Weekday, number>;
  maxDailyLoad: number;
  maxDailyLimit: number;
  consecutiveViolations: TeacherConsecutiveViolation[];
  freePeriodsCount: number;
  minFreePeriodsRequired: number;
  dailyFreePeriods: Record<Weekday, number>;
  assignedClasses: Array<{
    classId: string;
    sectionId: string;
    className: string;
    sectionName: string;
    subjectName: string;
    subjectCode?: string;
    periodsCount: number;
  }>;
}

export interface TeacherWorkloadMetricSummary {
  totalTeachers: number;
  totalWeeklyTeachingPeriods: number;
  averagePeriodsPerTeacher: number;
  optimalWorkloadCount: number;
  nearCapacityCount: number;
  exceededWorkloadCount: number;
  underAllocatedCount: number;
  consecutiveViolationsTotal: number;
  departmentSummaries: Array<{
    departmentId: string;
    departmentName: string;
    teacherCount: number;
    totalPeriodsAssigned: number;
    averagePeriods: number;
    highestLoadTeacher: string;
    highestLoadPeriods: number;
  }>;
}

export type TeacherConflictType =
  | 'double_booking'
  | 'availability_clash'
  | 'approved_leave'
  | 'inactive_teacher'
  | 'campus_clash'
  | 'consecutive_exceeded'
  | 'max_daily_exceeded'
  | 'max_weekly_exceeded';

export interface TeacherConflictItem {
  id: string;
  type: TeacherConflictType;
  severity: 'error' | 'warning';
  teacherId: string;
  teacherName: string;
  teacherCode?: string;
  slotId?: string;
  dayOfWeek: Weekday;
  periodId?: string;
  periodName?: string;
  message: string;
  details: string;
  suggestedAction?: string;
  isWaived?: boolean;
  waiverReason?: string;
  detectedAt: string;
}

export interface SubstituteCoverageRecord {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  date: string;
  dayOfWeek: Weekday;
  periodId: string;
  periodName: string;
  startTime: string;
  endTime: string;
  slotId: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  subjectId: string;
  subjectName: string;
  roomId: string;
  roomName: string;
  absentTeacherId: string;
  absentTeacherName: string;
  leaveRequestId?: string;
  leaveTypeName?: string;
  assignedSubstituteTeacherId?: string;
  assignedSubstituteTeacherName?: string;
  status: 'coverage_required' | 'assigned' | 'covered' | 'cancelled';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherDayPeriodItem {
  periodId: string;
  periodName: string;
  periodSequence: number;
  startTime: string;
  endTime: string;
  slot?: TimetableSlotModel;
  isFreePeriod: boolean;
  isBreak: boolean;
  breakName?: string;
  preference?: TeacherAvailabilityPreference;
  availabilityReason?: string;
  isCurrent?: boolean;
  isPast?: boolean;
  isUpcoming?: boolean;
}

export interface ReassignSlotTeacherPayload {
  slotId: string;
  newTeacherId: string;
  reason?: string;
}

export interface SwapTeacherSlotsPayload {
  slotAId: string;
  slotBId: string;
  reason?: string;
}

// ==========================================
// PHASE 10D: OPERATIONAL OVERRIDES & STUDENT/PARENT TIMETABLE
// ==========================================

export type TimetableOperationalChangeType =
  | 'cancelled'
  | 'room_changed'
  | 'teacher_changed'
  | 'substitute_assigned'
  | 'period_changed'
  | 'special_schedule'
  | 'other';

export type TimetableOperationalChangeStatus = 'active' | 'revoked' | 'completed';

export interface TimetableOperationalOverride {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  date: string; // YYYY-MM-DD
  dayOfWeek: Weekday;
  slotId?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  periodId: string;
  periodName: string;
  startTime?: string;
  endTime?: string;
  changeType: TimetableOperationalChangeType;
  
  // Original slot info
  originalSubjectId?: string;
  originalSubjectName?: string;
  originalTeacherId?: string;
  originalTeacherName?: string;
  originalRoomId?: string;
  originalRoomName?: string;
  
  // Replacement info
  replacementSubjectId?: string;
  replacementSubjectName?: string;
  replacementTeacherId?: string;
  replacementTeacherName?: string;
  replacementRoomId?: string;
  replacementRoomName?: string;
  replacementStartTime?: string;
  replacementEndTime?: string;

  substituteCoverageRecordId?: string;
  reason: string;
  isPublicToStudentsParents: boolean;
  publicNote?: string;
  status: TimetableOperationalChangeStatus;
  notifyStakeholders?: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOperationalOverridePayload {
  organizationId: string;
  campusId: string;
  academicYearId: string;
  date: string;
  slotId?: string;
  classId: string;
  sectionId: string;
  periodId: string;
  changeType: TimetableOperationalChangeType;
  replacementTeacherId?: string;
  replacementRoomId?: string;
  replacementStartTime?: string;
  replacementEndTime?: string;
  reason: string;
  publicNote?: string;
  notifyStakeholders?: boolean;
}

export interface UpdateOperationalOverridePayload {
  changeType?: TimetableOperationalChangeType;
  replacementTeacherId?: string;
  replacementRoomId?: string;
  replacementStartTime?: string;
  replacementEndTime?: string;
  reason?: string;
  publicNote?: string;
  status?: TimetableOperationalChangeStatus;
}

export interface OperationalChangeFilterParams {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  classId?: string;
  sectionId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  changeType?: TimetableOperationalChangeType;
  status?: TimetableOperationalChangeStatus;
  searchTerm?: string;
}

export interface ResolvedStudentPeriod {
  periodId: string;
  periodNumber: number;
  periodName: string;
  startTime: string;
  endTime: string;
  isBreak: boolean;
  breakName?: string;
  isCurrent?: boolean;
  isPast?: boolean;
  isUpcoming?: boolean;
  
  // Slot details
  slotId?: string;
  subjectId?: string;
  subjectName?: string;
  subjectCode?: string;
  teacherId?: string;
  teacherName?: string;
  teacherAvatarUrl?: string;
  roomId?: string;
  roomName?: string;
  buildingName?: string;
  floorName?: string;
  
  // Operational state for the given date
  operationalStatus: 'normal' | 'cancelled' | 'room_changed' | 'substitute' | 'teacher_changed' | 'time_shifted' | 'special';
  operationalNote?: string;
  isSubstitute: boolean;
  substituteTeacherName?: string;
  originalTeacherName?: string;
  originalRoomName?: string;
  
  overrideId?: string;
}

export interface ResolvedStudentDaySchedule {
  date: string; // YYYY-MM-DD
  dayOfWeek: Weekday;
  dayName: string; // e.g. "Monday"
  isSchoolDay: boolean;
  isHoliday: boolean;
  holidayName?: string;
  holidayDescription?: string;
  calendarEventName?: string;
  timetableVersionId?: string;
  timetableVersionName?: string;
  periods: ResolvedStudentPeriod[];
  totalTeachingPeriods: number;
  totalBreaks: number;
  hasOverrides: boolean;
  activeOverridesCount: number;
}

export interface StudentTimetableWeeklyView {
  studentId: string;
  studentName: string;
  gradeLevel: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  academicYearId: string;
  academicYearName: string;
  campusId: string;
  campusName: string;
  weekStartDate: string;
  weekEndDate: string;
  days: ResolvedStudentDaySchedule[];
  totalWeeklyPeriods: number;
}


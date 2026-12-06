/**
 * The Great Garden School OS - Academic Models
 */

export interface GradeLevel {
  id: string;
  organizationId: string;
  campusId: string;
  name: string; // e.g. "Grade 10", "Kindergarten"
  code: string; // "G10", "KG"
  levelOrder: number;
  classesCount: number;
  studentsCount: number;
}

export interface ClassSection {
  id: string;
  organizationId: string;
  campusId: string;
  gradeId: string;
  gradeName: string;
  name: string; // "Section A"
  fullCode: string; // "10-A"
  classTeacherId: string;
  classTeacherName: string;
  roomNumber: string;
  capacity: number;
  enrolledCount: number;
  academicYearId: string;
}

export interface Subject {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string; // "Advanced Mathematics"
  code: string; // "MATH-101"
  category: 'Core' | 'Elective' | 'Language' | 'Science' | 'Arts' | 'Physical';
  credits: number;
  passPercentage: number;
  isLabRequired: boolean;
}

export interface StudentProfile {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  admissionNumber: string; // "TGG-2026-0842"
  rollNumber: string; // "10A-14"
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string;
  gender: 'Male' | 'Female' | 'Other';
  dateOfBirth: string;
  bloodGroup: string;
  joiningDate: string;
  currentGradeId: string;
  currentGradeName: string;
  currentSectionId: string;
  currentSectionName: string;
  status: 'active' | 'graduated' | 'suspended' | 'transferred' | 'withdrawn';
  parentDetails: {
    primaryGuardianName: string;
    relationship: string;
    email: string;
    phone: string;
    secondaryPhone?: string;
    occupation?: string;
    address: string;
  };
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  medicalNotes?: string[];
  allergies?: string[];
  transportEnrolled: boolean;
  busRouteId?: string;
  hostelResident: boolean;
  hostelRoomId?: string;
  avatarUrl?: string;
}

export interface StaffProfile {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  employeeCode: string; // "EMP-2024-019"
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  department: string;
  designation: string;
  joiningDate: string;
  qualification: string;
  status: 'active' | 'on_leave' | 'resigned' | 'terminated';
  assignedClasses?: string[];
  assignedSubjects?: string[];
  avatarUrl?: string;
}

// ==========================================
// PHASE 7A: ACADEMIC YEAR, TERMS & CALENDAR
// ==========================================

export type AcademicYearStatus = 'draft' | 'scheduled' | 'active' | 'closed' | 'archived' | 'upcoming';
export type AcademicPeriodType = 'term' | 'semester' | 'quarter' | 'custom';
export type TermStatus = 'draft' | 'scheduled' | 'active' | 'closed' | 'archived';

export type CalendarEventType =
  | 'school_day'
  | 'holiday'
  | 'public_holiday'
  | 'half_day'
  | 'campus_closure'
  | 'exam'
  | 'parent_meeting'
  | 'teacher_training'
  | 'staff_meeting'
  | 'sports_day'
  | 'school_event'
  | 'admission_day'
  | 'result_day'
  | 'orientation'
  | 'custom';

export type CalendarVisibility =
  | 'entire_school'
  | 'campus'
  | 'teachers'
  | 'students'
  | 'parents'
  | 'staff_only';

export type CalendarPriority = 'low' | 'normal' | 'high' | 'urgent';

export type HolidayType =
  | 'public_holiday'
  | 'religious_holiday'
  | 'school_holiday'
  | 'school_declared'
  | 'religious'
  | 'term_break'
  | 'seasonal_break'
  | 'national'
  | 'emergency_closure';

export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/**
 * Academic Year Core Model
 */
export interface AcademicYearModel {
  id: string;
  organizationId: string;
  name: string; // e.g. "2026–2027"
  code: string; // e.g. "2026-27"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  description?: string;
  campusScope: 'all' | 'specific';
  campusIds?: string[];
  campusNames?: string[];
  status: AcademicYearStatus;
  isCurrent?: boolean;
  termsCount?: number;
  eventsCount?: number;
  isLocked?: boolean;
  terms?: AcademicTermModel[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Academic Term / Period / Semester Model
 */
export interface AcademicTermModel {
  id: string;
  organizationId: string;
  academicYearId: string;
  academicYearName?: string;
  name: string; // e.g. "Term 1 (Autumn)"
  code: string; // e.g. "T1-2026"
  type: AcademicPeriodType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  sequence: number; // 1, 2, 3...
  status: TermStatus;
  description?: string;
  isCurrent?: boolean;
  examinationPeriod?: {
    startDate: string;
    endDate: string;
    name?: string;
  };
  eventsCount?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Academic Calendar Event Model
 */
export interface AcademicCalendarEvent {
  id: string;
  organizationId: string;
  academicYearId: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  campusScope: 'all' | 'specific';
  campusId?: string; // 'all' or specific campusId
  campusName?: string;
  title: string;
  description?: string;
  eventType: CalendarEventType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  allDay: boolean;
  visibility: CalendarVisibility;
  priority: CalendarPriority;
  location?: string;
  color?: string;
  isRecurring?: boolean;
  recurrence?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
    interval?: number;
    endDate?: string;
    daysOfWeek?: number[]; // 0=Sun, 1=Mon, etc.
  };
  targetClassIds?: string[];
  targetSectionIds?: string[];
  attachments?: {
    id: string;
    name: string;
    url: string;
    size: number;
    type?: string;
  }[];
  status: 'active' | 'cancelled' | 'archived';
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Holiday Entity Model
 */
export interface HolidayModel {
  id: string;
  organizationId: string;
  academicYearId: string;
  campusScope: 'all' | 'specific';
  campusId?: string;
  campusName?: string;
  name: string;
  type: HolidayType;
  startDate: string;
  endDate: string;
  description?: string;
  affectsStaff: boolean;
  affectsStudents: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Calendar Working Days & Operational Settings
 */
export interface AcademicCalendarSettings {
  id: string;
  organizationId: string;
  campusId?: string;
  workingDays: Weekday[];
  weekendDays: Weekday[];
  defaultSchoolStartTime: string; // e.g. "08:00"
  defaultSchoolEndTime: string; // e.g. "15:30"
  halfDayDefaultEndTime: string; // e.g. "12:30"
  allowOverlappingTerms: boolean;
  autoLockClosedAcademicYears: boolean;
  holidayConflictWarning: boolean;
  campusClosureWarning: boolean;
  updatedAt: string;
  updatedBy: string;
}

/**
 * Calendar Conflict Detection Report
 */
export interface CalendarConflictWarning {
  type: 'closure_overlap' | 'holiday_overlap' | 'term_mismatch' | 'outside_academic_year' | 'schedule_collision';
  severity: 'warning' | 'critical' | 'info';
  message: string;
  conflictingItemName?: string;
  conflictingItemDate?: string;
}

/**
 * Payloads for mutations
 */
export interface CreateAcademicYearPayload {
  name: string;
  code: string;
  startDate: string;
  endDate: string;
  description?: string;
  campusScope: 'all' | 'specific';
  campusIds?: string[];
}

export interface UpdateAcademicYearPayload {
  name?: string;
  code?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  campusScope?: 'all' | 'specific';
  campusIds?: string[];
  status?: AcademicYearStatus;
}

export interface CreateTermPayload {
  academicYearId: string;
  name: string;
  code: string;
  type: AcademicPeriodType;
  startDate: string;
  endDate: string;
  sequence: number;
  description?: string;
  examinationPeriod?: {
    startDate: string;
    endDate: string;
    name?: string;
  };
}

export interface UpdateTermPayload {
  name?: string;
  code?: string;
  type?: AcademicPeriodType;
  startDate?: string;
  endDate?: string;
  sequence?: number;
  status?: TermStatus;
  description?: string;
  examinationPeriod?: {
    startDate: string;
    endDate: string;
    name?: string;
  };
}

export interface CreateCalendarEventPayload {
  academicYearId: string;
  termId?: string;
  campusScope: 'all' | 'specific';
  campusId?: string;
  title: string;
  description?: string;
  eventType: CalendarEventType;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  allDay: boolean;
  visibility: CalendarVisibility;
  priority: CalendarPriority;
  location?: string;
  color?: string;
  isRecurring?: boolean;
  recurrence?: AcademicCalendarEvent['recurrence'];
}

export interface CreateHolidayPayload {
  academicYearId: string;
  campusScope: 'all' | 'specific';
  campusId?: string;
  name: string;
  type: HolidayType;
  startDate: string;
  endDate: string;
  description?: string;
  affectsStaff?: boolean;
  affectsStudents?: boolean;
}

// ============================================================
// PHASE 7B: ACADEMIC LEVELS, CLASSES, SECTIONS & SUBJECTS
// ============================================================

export type AcademicLevelStatus = 'active' | 'inactive' | 'archived';
export type ClassStatus = 'active' | 'inactive' | 'archived';
export type SectionStatus = 'active' | 'inactive' | 'archived';
export type SubjectStatus = 'active' | 'inactive' | 'archived';
export type GradingMethod = 'percentage' | 'gpa' | 'letter_grade' | 'pass_fail';

export type SubjectType =
  | 'Core'
  | 'Elective'
  | 'Optional'
  | 'Language'
  | 'Practical'
  | 'Lab'
  | 'Activity'
  | 'Sports'
  | 'Religious Studies'
  | 'Computer'
  | 'Other'
  | string;

/**
 * Academic Level Model (e.g. Early Years, Primary, Middle, Secondary, Higher Secondary)
 */
export interface AcademicLevelModel {
  id: string;
  organizationId: string;
  campusScope: 'all' | 'specific';
  campusId?: string;
  campusName?: string;
  name: string; // e.g. "Early Years", "Primary School", "Secondary"
  code: string; // e.g. "EY", "PRI", "MID", "SEC", "HSEC"
  description?: string;
  sequence: number; // 1, 2, 3...
  status: AcademicLevelStatus;
  classesCount?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Class Model (e.g. Pre-Nursery, Nursery, KG, Grade 1, Grade 2 ... Grade 12)
 */
export interface ClassModel {
  id: string;
  organizationId: string;
  campusScope: 'all' | 'specific';
  campusId?: string;
  campusName?: string;
  academicLevelId: string;
  academicLevelName?: string;
  name: string; // e.g. "Grade 10", "Kindergarten"
  shortName: string; // e.g. "Gr 10", "KG"
  code: string; // e.g. "G10", "KG" (unique per org/scope)
  sequence: number; // 1, 2, 3... (for sequential sorting)
  description?: string;
  status: ClassStatus;
  sectionsCount?: number;
  studentsCount?: number;
  subjectsCount?: number;
  capacity?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Section Model (Contextual per Academic Year + Campus + Class)
 */
export interface SectionModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  classId: string;
  className: string;
  classCode?: string;
  academicLevelId?: string;
  academicLevelName?: string;
  name: string; // e.g. "Section A", "Honors & STEM"
  code: string; // e.g. "A", "10-A"
  fullCode: string; // e.g. "10-A"
  roomNumber?: string;
  roomName?: string;
  building?: string;
  floor?: string;
  capacity: number; // default 35
  enrolledCount: number;
  studentCount?: number;
  primaryClassTeacherId?: string;
  primaryClassTeacherName?: string;
  assistantClassTeacherId?: string;
  assistantClassTeacherName?: string;
  status: SectionStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Subject Model (Independent Subject Master Catalog)
 */
export interface SubjectModel {
  id: string;
  organizationId: string;
  departmentId?: string;
  departmentName?: string;
  name: string; // "Advanced Mathematics", "English Literature"
  shortName: string; // "Adv Math", "Eng Lit"
  code: string; // "MATH-101", "ENG-201" (unique per org)
  subjectType: SubjectType;
  description?: string;
  status: SubjectStatus;
  gradingMethod: GradingMethod;
  defaultMaxMarks: number; // e.g. 100
  defaultPassMarks: number; // e.g. 40
  defaultWeeklyPeriods: number; // e.g. 4
  defaultCreditWeight: number; // e.g. 3.0
  isLabRequired: boolean;
  configuredClassesCount?: number;
  assignedTeachersCount?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Class-Subject Relational Configuration Model
 * Contextual mapping between Academic Year, Campus, Class, and Subject
 */
export interface ClassSubjectConfigModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  departmentId?: string;
  departmentName?: string;
  isRequired: boolean; // true = Core/Required, false = Elective/Optional
  weeklyPeriods: number;
  maxMarks: number;
  passMarks: number;
  gradingMethod: GradingMethod;
  creditWeight: number;
  status: 'active' | 'inactive';
  syllabusStatus?: 'draft' | 'in_review' | 'approved';
  assignedTeacherIds?: string[];
  assignedTeacherNames?: string[];
  createdAt: string;
  updatedAt: string;
}

/**
 * Payloads for Phase 7B
 */
export interface CreateAcademicLevelPayload {
  name: string;
  code: string;
  description?: string;
  sequence?: number;
  campusScope?: 'all' | 'specific';
  campusId?: string;
}

export interface UpdateAcademicLevelPayload {
  name?: string;
  code?: string;
  description?: string;
  sequence?: number;
  status?: AcademicLevelStatus;
  campusScope?: 'all' | 'specific';
  campusId?: string;
}

export interface CreateClassPayload {
  academicLevelId: string;
  name: string;
  shortName?: string;
  code: string;
  sequence?: number;
  description?: string;
  campusScope?: 'all' | 'specific';
  campusId?: string;
}

export interface UpdateClassPayload {
  academicLevelId?: string;
  name?: string;
  shortName?: string;
  code?: string;
  sequence?: number;
  description?: string;
  status?: ClassStatus;
  campusScope?: 'all' | 'specific';
  campusId?: string;
}

export interface CreateSectionPayload {
  campusId: string;
  academicYearId: string;
  classId: string;
  name: string;
  code: string;
  roomNumber?: string;
  roomName?: string;
  building?: string;
  floor?: string;
  capacity?: number;
  primaryClassTeacherId?: string;
  assistantClassTeacherId?: string;
}

export interface UpdateSectionPayload {
  name?: string;
  code?: string;
  roomNumber?: string;
  roomName?: string;
  building?: string;
  floor?: string;
  capacity?: number;
  primaryClassTeacherId?: string;
  assistantClassTeacherId?: string;
  status?: SectionStatus;
}

export interface CreateSubjectPayload {
  name: string;
  shortName?: string;
  code: string;
  departmentId?: string;
  subjectType?: SubjectType;
  description?: string;
  gradingMethod?: GradingMethod;
  defaultMaxMarks?: number;
  defaultPassMarks?: number;
  defaultWeeklyPeriods?: number;
  defaultCreditWeight?: number;
  isLabRequired?: boolean;
}

export interface UpdateSubjectPayload {
  name?: string;
  shortName?: string;
  code?: string;
  departmentId?: string;
  subjectType?: SubjectType;
  description?: string;
  gradingMethod?: GradingMethod;
  defaultMaxMarks?: number;
  defaultPassMarks?: number;
  defaultWeeklyPeriods?: number;
  defaultCreditWeight?: number;
  isLabRequired?: boolean;
  status?: SubjectStatus;
}

export interface CreateClassSubjectConfigPayload {
  campusId: string;
  academicYearId: string;
  classId: string;
  subjectId: string;
  isRequired?: boolean;
  weeklyPeriods?: number;
  maxMarks?: number;
  passMarks?: number;
  gradingMethod?: GradingMethod;
  creditWeight?: number;
}

export interface UpdateClassSubjectConfigPayload {
  isRequired?: boolean;
  weeklyPeriods?: number;
  maxMarks?: number;
  passMarks?: number;
  gradingMethod?: GradingMethod;
  creditWeight?: number;
  status?: 'active' | 'inactive';
  syllabusStatus?: 'draft' | 'in_review' | 'approved';
}

// ==========================================
// PHASE 7C: TEACHER ASSIGNMENTS & WORKLOAD
// ==========================================

export type TeacherAcademicAssignmentType =
  | 'subject_teacher'
  | 'class_teacher'
  | 'assistant_class_teacher'
  | 'substitute_teacher'
  | 'coordinator';

export type TeacherAcademicAssignmentStatus =
  | 'active'
  | 'ended'
  | 'transferred'
  | 'archived';

export interface TeacherAcademicAssignmentModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  termId?: string;
  termName?: string;
  classId: string;
  className: string;
  classCode?: string;
  sectionId: string;
  sectionName: string;
  sectionCode?: string;
  subjectId?: string; // Optional for pure class teacher / assistant
  subjectName?: string;
  subjectCode?: string;
  teacherId: string;
  teacherName: string;
  teacherCode?: string;
  teacherEmail?: string;
  teacherAvatarUrl?: string;
  assignmentType: TeacherAcademicAssignmentType;
  startDate: string;
  endDate?: string;
  status: TeacherAcademicAssignmentStatus;
  weeklyPeriods?: number;
  notes?: string;
  changeReason?: string;
  previousAssignmentId?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type ConflictSeverity = 'error' | 'warning' | 'info';

export type AssignmentConflictType =
  | 'duplicate_teacher_assignment'
  | 'multiple_primary_class_teachers'
  | 'inactive_teacher'
  | 'closed_academic_year'
  | 'cross_campus_mismatch'
  | 'subject_not_configured'
  | 'workload_overload';

export interface AssignmentConflict {
  id: string;
  severity: ConflictSeverity;
  type: AssignmentConflictType;
  message: string;
  details?: string;
  teacherId?: string;
  teacherName?: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  subjectId?: string;
  subjectName?: string;
  blocking: boolean;
}

export interface TeacherWorkloadSummary {
  teacherId: string;
  teacherName: string;
  teacherCode: string;
  email: string;
  departmentId?: string;
  departmentName?: string;
  campusId: string;
  campusName: string;
  avatarUrl?: string;
  assignedClasses: { classId: string; className: string }[];
  assignedSections: { sectionId: string; sectionName: string; className: string }[];
  assignedSubjects: { subjectId: string; subjectName: string; subjectCode: string }[];
  totalWeeklyPeriods: number;
  classTeacherSections: { sectionId: string; sectionName: string; className: string; role: 'Primary' | 'Assistant' }[];
  substituteCount: number;
  totalAssignmentsCount: number;
  status: string;
}

export interface ClassCoverageItem {
  configId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  departmentName?: string;
  isRequired: boolean;
  weeklyPeriods: number;
  maxMarks: number;
  passMarks: number;
  creditWeight: number;
  gradingMethod: GradingMethod;
  assignmentId?: string;
  teacherId?: string;
  teacherName?: string;
  teacherCode?: string;
  teacherStatus?: string;
  assignmentStatus?: TeacherAcademicAssignmentStatus;
  isAssigned: boolean;
  hasConflict: boolean;
  conflictReason?: string;
}

export interface SubjectCoverageSummary {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  departmentName?: string;
  totalClassesCount: number;
  totalSectionsCount: number;
  assignedSectionsCount: number;
  unassignedSectionsCount: number;
  assignedTeachers: { teacherId: string; teacherName: string; sectionCount: number }[];
}

export interface CreateTeacherAcademicAssignmentPayload {
  campusId: string;
  academicYearId: string;
  termId?: string;
  classId: string;
  sectionId: string;
  subjectId?: string;
  teacherId: string;
  assignmentType: TeacherAcademicAssignmentType;
  startDate?: string;
  endDate?: string;
  weeklyPeriods?: number;
  notes?: string;
}

export interface ChangeTeacherAssignmentPayload {
  newTeacherId: string;
  effectiveDate: string;
  reason: string;
  notes?: string;
}

// ==========================================
// PHASE 7C: CURRICULUM MANAGEMENT
// ==========================================

export type CurriculumStatus = 'draft' | 'published' | 'archived';
export type TeachingProgressStatus = 'planned' | 'in_progress' | 'completed' | 'reviewed';
export type BloomTaxonomyLevel = 'Remember' | 'Understand' | 'Apply' | 'Analyze' | 'Evaluate' | 'Create';

export interface LearningObjectiveModel {
  id: string;
  topicId: string;
  code: string; // e.g. "LO-MATH-7.1.1"
  description: string;
  bloomLevel: BloomTaxonomyLevel;
  sequence: number;
  status: 'active' | 'archived';
}

export interface CurriculumTopicModel {
  id: string;
  chapterId: string;
  title: string;
  sequence: number;
  description?: string;
  keywords: string[];
  estimatedTeachingHours: number;
  progressStatus?: TeachingProgressStatus;
  learningObjectives: LearningObjectiveModel[];
  status: 'active' | 'archived';
}

export interface CurriculumChapterModel {
  id: string;
  unitId: string;
  title: string;
  sequence: number;
  description?: string;
  estimatedTeachingHours: number;
  topics: CurriculumTopicModel[];
  status: 'active' | 'archived';
}

export interface CurriculumUnitModel {
  id: string;
  curriculumId: string;
  title: string;
  code: string;
  sequence: number;
  description?: string;
  estimatedTeachingHours: number;
  chapters: CurriculumChapterModel[];
  status: 'active' | 'archived';
}

export interface CurriculumModel {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  academicYearId: string;
  academicYearName?: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  departmentId?: string;
  departmentName?: string;
  version: number;
  versionLabel: string;
  title: string;
  description?: string;
  status: CurriculumStatus;
  publishedAt?: string;
  publishedById?: string;
  publishedByName?: string;
  totalUnitsCount: number;
  totalChaptersCount: number;
  totalTopicsCount: number;
  totalObjectivesCount: number;
  estimatedTotalHours: number;
  units: CurriculumUnitModel[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCurriculumPayload {
  campusId: string;
  academicYearId: string;
  classId: string;
  subjectId: string;
  title: string;
  description?: string;
  units?: CreateCurriculumUnitPayload[];
}

export interface CreateCurriculumUnitPayload {
  title: string;
  code: string;
  sequence?: number;
  description?: string;
  estimatedTeachingHours?: number;
  chapters?: CreateCurriculumChapterPayload[];
}

export interface CreateCurriculumChapterPayload {
  title: string;
  sequence?: number;
  description?: string;
  estimatedTeachingHours?: number;
  topics?: CreateCurriculumTopicPayload[];
}

export interface CreateCurriculumTopicPayload {
  title: string;
  sequence?: number;
  description?: string;
  keywords?: string[];
  estimatedTeachingHours?: number;
  learningObjectives?: CreateLearningObjectivePayload[];
}

export interface CreateLearningObjectivePayload {
  code: string;
  description: string;
  bloomLevel?: BloomTaxonomyLevel;
  sequence?: number;
}

// ==========================================
// PHASE 7D: ENROLLMENT & ROSTER TYPES
// ==========================================
export * from './enrollment';

// ==========================================
// PHASE 7E: PROMOTION, GRADUATION & SETTINGS
// ==========================================
export * from './promotion';


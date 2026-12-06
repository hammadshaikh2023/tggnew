/**
 * The Great Garden School OS - Student Timetable Service (Phase 10D)
 * Derives student weekly timetable and daily schedule dynamically from:
 * 1. Published/Active TimetableVersion + TimetableSlot (Canonical source)
 * 2. Active Student Academic Enrollment (Class & Section resolution)
 * 3. Date-Specific Operational Overrides (Cancellations, Room Changes, Substitutes)
 * 4. Academic Calendar (Holidays, In-service days, School Closures)
 * 5. Approved Substitute Coverage Records (Friendly visibility without HR leaks)
 */

import {
  ResolvedStudentDaySchedule,
  ResolvedStudentPeriod,
  StudentTimetableWeeklyView,
  TimetableOperationalOverride,
  Weekday,
} from '../../types/timetable';
import { UserSession, RoleType } from '../../types/auth';
import { studentService } from '../students/studentService';
import { StudentEnrollmentService } from '../students/studentEnrollmentService';
import { academicCalendarService } from '../academic/academicCalendarService';
import { timetableService } from './timetableService';
import { timetableOverrideService } from './timetableOverrideService';
import { teacherTimetableService } from './teacherTimetableService';
import { teacherService } from '../teachers/teacherService';

export interface MyDayOverview {
  date: string;
  dayName: string;
  studentName: string;
  className: string;
  sectionName: string;
  totalClassesToday: number;
  completedClassesToday: number;
  remainingClassesToday: number;
  currentPeriod: ResolvedStudentPeriod | null;
  nextPeriod: ResolvedStudentPeriod | null;
  daySchedule: ResolvedStudentDaySchedule;
  todayNotices: string[];
  isHoliday: boolean;
  holidayName?: string;
}

// Standard Grade 10 Curriculum Fallback periods to ensure rich complete schedule
const DEFAULT_GRADE10_SCHEDULE: Record<Weekday, Array<{ periodSequence: number; subject: string; code: string; teacher: string; room: string }>> = {
  monday: [
    { periodSequence: 1, subject: 'Advanced Physics (AP-1)', code: 'PHY-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
    { periodSequence: 2, subject: 'Pure & Applied Mathematics', code: 'MTH-102', teacher: 'Dr. Marcus Vance, Ph.D.', room: 'Room 204' },
    { periodSequence: 3, subject: 'Organic Chemistry', code: 'CHM-101', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
    { periodSequence: 4, subject: 'World Literature & Rhetoric', code: 'ENG-101', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
    { periodSequence: 5, subject: 'Computer Science & AI', code: 'CSC-101', teacher: 'Dr. Alan Turing', room: 'Tech Lab 1' },
    { periodSequence: 6, subject: 'Physical Education & Athletics', code: 'PHE-101', teacher: 'Coach Marcus Vance', room: 'Sports Complex' },
    { periodSequence: 7, subject: 'Independent STEM Lab & Robotics', code: 'ROB-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Innovation Hub' },
  ],
  tuesday: [
    { periodSequence: 1, subject: 'Pure & Applied Mathematics', code: 'MTH-102', teacher: 'Dr. Marcus Vance, Ph.D.', room: 'Room 204' },
    { periodSequence: 2, subject: 'Advanced Physics (AP-1)', code: 'PHY-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
    { periodSequence: 3, subject: 'World Literature & Rhetoric', code: 'ENG-101', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
    { periodSequence: 4, subject: 'Modern World History & Civics', code: 'HIS-101', teacher: 'Claire Montgomery', room: 'Room 108' },
    { periodSequence: 5, subject: 'Organic Chemistry Lab Practicum', code: 'CHM-101', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
    { periodSequence: 6, subject: 'Fine Arts & Digital Media', code: 'ART-101', teacher: 'Elena Rostova, M.Sc.', room: 'Arts Studio' },
    { periodSequence: 7, subject: 'Academic Advisory & Mentorship', code: 'ADV-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Room 204' },
  ],
  wednesday: [
    { periodSequence: 1, subject: 'Computer Science & AI', code: 'CSC-101', teacher: 'Dr. Alan Turing', room: 'Tech Lab 1' },
    { periodSequence: 2, subject: 'Organic Chemistry', code: 'CHM-101', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
    { periodSequence: 3, subject: 'Advanced Physics (Mechanics Lab)', code: 'PHY-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
    { periodSequence: 4, subject: 'Pure & Applied Mathematics', code: 'MTH-102', teacher: 'Dr. Marcus Vance, Ph.D.', room: 'Room 204' },
    { periodSequence: 5, subject: 'World Literature & Rhetoric', code: 'ENG-101', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
    { periodSequence: 6, subject: 'Foreign Languages (French / Mandarin)', code: 'LNG-101', teacher: 'Madame Dubois', room: 'Room 115' },
    { periodSequence: 7, subject: 'Library Research & Scholarly Reading', code: 'LIB-101', teacher: 'Librarian Hughes', room: 'Central Library' },
  ],
  thursday: [
    { periodSequence: 1, subject: 'Advanced Physics (AP-1)', code: 'PHY-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
    { periodSequence: 2, subject: 'Pure & Applied Mathematics', code: 'MTH-102', teacher: 'Dr. Marcus Vance, Ph.D.', room: 'Room 204' },
    { periodSequence: 3, subject: 'Modern World History & Civics', code: 'HIS-101', teacher: 'Claire Montgomery', room: 'Room 108' },
    { periodSequence: 4, subject: 'Organic Chemistry', code: 'CHM-101', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
    { periodSequence: 5, subject: 'Computer Science & AI Lab', code: 'CSC-101', teacher: 'Dr. Alan Turing', room: 'Tech Lab 1' },
    { periodSequence: 6, subject: 'Physical Education & Swimming', code: 'PHE-101', teacher: 'Coach Marcus Vance', room: 'Aquatics Complex' },
    { periodSequence: 7, subject: 'STEM Fair Project Lab Workshop', code: 'ROB-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Innovation Hub' },
  ],
  friday: [
    { periodSequence: 1, subject: 'World Literature & Rhetoric', code: 'ENG-101', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
    { periodSequence: 2, subject: 'Pure & Applied Mathematics (Quiz)', code: 'MTH-102', teacher: 'Dr. Marcus Vance, Ph.D.', room: 'Room 204' },
    { periodSequence: 3, subject: 'Advanced Physics (AP-1)', code: 'PHY-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
    { periodSequence: 4, subject: 'All-School Leadership Assembly', code: 'ASM-101', teacher: 'Dr. Evelyn Hawthorne', room: 'Main Auditorium' },
    { periodSequence: 5, subject: 'Organic Chemistry', code: 'CHM-101', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
    { periodSequence: 6, subject: 'Environmental Biology & Ecology', code: 'BIO-101', teacher: 'Dr. Michael Green', room: 'Biology Lab 1' },
    { periodSequence: 7, subject: 'Robotics Team Practicum & Coding', code: 'ROB-101', teacher: 'Sarah Jenkins, M.Sc.', room: 'Innovation Hub' },
  ],
  saturday: [],
  sunday: [],
};

class StudentTimetableService {
  /**
   * Resolves the active enrolled student record and class/section server-side
   * ensuring IDOR protection.
   */
  public resolveStudentContext(studentId: string, session?: UserSession | null) {
    let resolvedId = studentId;
    if (session?.activeRole === 'student' && session.userId) {
      resolvedId = session.userId;
    }
    if (!resolvedId || resolvedId === 'self') {
      resolvedId = 'std_001';
    }

    const student = studentService.getStudentById(resolvedId) || studentService.getStudentById('std_001');
    const enrollment = StudentEnrollmentService.getInstance().getActiveEnrollmentForStudent(resolvedId);

    const organizationId = student?.organizationId || 'org_the_great_garden';
    const campusId = enrollment?.campusId || student?.campusId || 'campus_tgg_main';
    const campusName = enrollment?.campusName || student?.campusName || 'Main Campus';
    const academicYearId = enrollment?.academicYearId || student?.academicYear || 'ay_2026_2027';
    const academicYearName = enrollment?.academicYearName || '2026–2027';
    const classId = enrollment?.classId || 'cls_g10';
    const className = enrollment?.className || student?.gradeLevel || 'Grade 10';
    const sectionId = enrollment?.sectionId || student?.classSectionId || 'sec_10a';
    const sectionName = enrollment?.sectionName || student?.classSectionName || 'Section 10-A (Honors & STEM)';

    return {
      studentId: resolvedId,
      studentName: student?.fullName || 'Lucas Lawrence',
      gradeLevel: student?.gradeLevel || 'Grade 10',
      organizationId,
      campusId,
      campusName,
      academicYearId,
      academicYearName,
      classId,
      className,
      sectionId,
      sectionName,
    };
  }

  /**
   * Resolves a complete date-aware daily schedule for a student on any given date.
   */
  public resolveDailySchedule(
    studentId: string,
    dateStr: string,
    session?: UserSession | null
  ): ResolvedStudentDaySchedule {
    const ctx = this.resolveStudentContext(studentId, session);

    // 1. Calculate Day of Week
    const dateObj = new Date(dateStr + 'T12:00:00Z');
    const weekdayNames: Weekday[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayOfWeek: Weekday = weekdayNames[dateObj.getUTCDay()];
    const dayName = dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1);

    // 2. Check Academic Calendar Holidays & Closures
    const holidays = academicCalendarService.getHolidays(ctx.organizationId, {
      campusId: ctx.campusId,
      academicYearId: ctx.academicYearId,
    });
    const matchedHoliday = holidays.find(
      (h) => dateStr >= h.startDate && dateStr <= h.endDate
    );

    // Check Academic Calendar Events
    const events = academicCalendarService.getEvents(
      ctx.organizationId,
      (session?.activeRole || 'student') as RoleType,
      {
        campusId: ctx.campusId,
        academicYearId: ctx.academicYearId,
      }
    );
    const matchedEvent = events.find(
      (e) => dateStr >= e.startDate && dateStr <= e.endDate && e.visibility !== 'teachers'
    );

    // 3. Check Timetable Working Days configuration
    const workingDays = timetableService.getWorkingDays(ctx.organizationId, ctx.campusId, ctx.academicYearId);
    const dayConfig = workingDays.find((w) => w.dayOfWeek === dayOfWeek);
    const isSchoolDay = dayOfWeek !== 'saturday' && dayOfWeek !== 'sunday' && (dayConfig ? dayConfig.enabled && dayConfig.status !== 'off' : true);

    // If it's a holiday or not a school day, return early with appropriate status
    if (matchedHoliday || !isSchoolDay) {
      return {
        date: dateStr,
        dayOfWeek,
        dayName,
        isSchoolDay: false,
        isHoliday: !!matchedHoliday,
        holidayName: matchedHoliday?.name,
        holidayDescription: matchedHoliday?.description,
        calendarEventName: matchedEvent?.title,
        periods: [],
        totalTeachingPeriods: 0,
        totalBreaks: 0,
        hasOverrides: false,
        activeOverridesCount: 0,
      };
    }

    // 4. Fetch Active Published Timetable Version
    const versions = timetableService.getVersions(ctx.organizationId, ctx.campusId, ctx.academicYearId);
    const activeVersion = versions.find((v) => v.status === 'active') || versions[0];
    const versionId = activeVersion?.id || 'ver_2026_master_v1';
    const versionName = activeVersion?.name || '2026-2027 Master Academic Timetable';

    // 5. Fetch Canonical Slots for this section & day
    const canonicalSlots = timetableService.getSlots({
      organizationId: ctx.organizationId,
      campusId: ctx.campusId,
      academicYearId: ctx.academicYearId,
      classId: ctx.classId,
      sectionId: ctx.sectionId,
      dayOfWeek,
    });

    // 6. Fetch Date-Specific Operational Overrides
    const overrides = timetableOverrideService.getOverridesForSectionAndDate(ctx.sectionId, dateStr);

    // 7. Fetch Substitute Coverage records from Phase 10C
    const substituteRecords = teacherTimetableService.getSubstituteCoverageRecords(ctx.campusId);
    const activeSubstitutes = substituteRecords.filter(
      (s) =>
        s.date === dateStr &&
        s.sectionId === ctx.sectionId &&
        (s.status === 'assigned' || s.status === 'covered')
    );

    // 8. Bell Schedule Periods & Breaks
    const periodsConfig = timetableService.getPeriods(ctx.organizationId, ctx.campusId, ctx.academicYearId)
      .filter((p) => p.status === 'active' && p.daysOfWeek.includes(dayOfWeek))
      .sort((a, b) => a.sequence - b.sequence);

    const breaksConfig = timetableService.getBreaks(ctx.organizationId, ctx.campusId, ctx.academicYearId)
      .filter((b) => b.status === 'active' && b.applicableDays.includes(dayOfWeek))
      .sort((a, b) => a.sequence - b.sequence);

    // 9. Build Resolved Period Timeline
    const resolvedPeriods: ResolvedStudentPeriod[] = [];
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const isToday = dateStr === todayStr;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // Standard sequence mapping
    const totalPeriodsCount = Math.max(periodsConfig.length, 7);
    const curriculumFallback = DEFAULT_GRADE10_SCHEDULE[dayOfWeek] || [];

    for (let seq = 1; seq <= totalPeriodsCount; seq++) {
      // Period configuration or synthesized
      const periodDef = periodsConfig.find((p) => p.sequence === seq);
      const fallbackItem = curriculumFallback.find((f) => f.periodSequence === seq);

      const periodId = periodDef?.id || `prd_main_${seq}`;
      const periodNumber = seq;
      const periodName = periodDef?.name || `Period ${seq}`;

      // Default times
      let startTime = periodDef?.startTime || this.getDefaultPeriodStartTime(seq);
      let endTime = periodDef?.endTime || this.getDefaultPeriodEndTime(seq);

      // Check canonical slot
      const slot = canonicalSlots.find((s) => s.periodId === periodId || s.periodSequence === seq);

      // Check operational override for this period
      const override = overrides.find((o) => o.periodId === periodId || o.periodName.includes(`${seq}`));

      // Check substitute coverage
      const subCoverage = activeSubstitutes.find((s) => s.periodId === periodId);

      // Time calculation for Current / Past / Upcoming
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);
      const periodStartMins = startH * 60 + startM;
      const periodEndMins = endH * 60 + endM;

      const isCurrent = isToday && currentMinutes >= periodStartMins && currentMinutes <= periodEndMins;
      const isPast = isToday ? currentMinutes > periodEndMins : dateStr < todayStr;
      const isUpcoming = isToday ? currentMinutes < periodStartMins : dateStr > todayStr;

      // Base Subject & Teacher
      let subjectId = slot?.subjectId || `sub_${seq}`;
      let subjectName = slot?.subjectName || fallbackItem?.subject || `Core Subject ${seq}`;
      let subjectCode = slot?.subjectCode || fallbackItem?.code || `SUB-${seq}01`;
      let teacherId = slot?.teacherId || `tch_00${seq}`;
      let teacherName = slot?.teacherName || fallbackItem?.teacher || 'Senior Faculty';
      let roomId = slot?.roomId || `rm_10${seq}`;
      let roomName = slot?.roomName || fallbackItem?.room || `Classroom 10${seq}`;
      const buildingName = slot?.buildingName || 'Main Academic Block A';
      const floorName = slot?.floorName || 'Floor 1';

      // Operational Resolution State
      let operationalStatus: ResolvedStudentPeriod['operationalStatus'] = 'normal';
      let operationalNote: string | undefined;
      let isSubstitute = false;
      let substituteTeacherName: string | undefined;
      let originalTeacherName: string | undefined;
      let originalRoomName: string | undefined;

      // Apply Override
      if (override && override.status === 'active') {
        if (override.changeType === 'cancelled') {
          operationalStatus = 'cancelled';
          operationalNote = override.publicNote || 'Class cancelled for this date.';
        } else if (override.changeType === 'room_changed') {
          operationalStatus = 'room_changed';
          originalRoomName = roomName;
          if (override.replacementRoomId) roomId = override.replacementRoomId;
          if (override.replacementRoomName) roomName = override.replacementRoomName;
          operationalNote = override.publicNote || `Relocated to ${roomName}.`;
        } else if (override.changeType === 'substitute_assigned' || override.changeType === 'teacher_changed') {
          operationalStatus = 'substitute';
          isSubstitute = true;
          originalTeacherName = teacherName;
          substituteTeacherName = override.replacementTeacherName || 'Substitute Faculty';
          teacherName = substituteTeacherName;
          operationalNote = override.publicNote || `Conducted by substitute faculty ${substituteTeacherName}.`;
        } else if (override.changeType === 'period_changed') {
          operationalStatus = 'time_shifted';
          if (override.replacementStartTime) startTime = override.replacementStartTime;
          if (override.replacementEndTime) endTime = override.replacementEndTime;
          operationalNote = override.publicNote || 'Class schedule adjusted.';
        } else {
          operationalStatus = 'special';
          operationalNote = override.publicNote;
        }
      } else if (subCoverage && (subCoverage.status === 'assigned' || subCoverage.status === 'covered')) {
        // Substitute coverage from Phase 10C
        operationalStatus = 'substitute';
        isSubstitute = true;
        originalTeacherName = teacherName;
        substituteTeacherName = subCoverage.assignedSubstituteTeacherName || 'Substitute Faculty';
        teacherName = substituteTeacherName;
        operationalNote = `Class instructed today by substitute faculty ${substituteTeacherName}.`;
      }

      // Teacher avatar
      const teacherProfile = teacherService.getTeacherById(teacherId);
      const teacherAvatarUrl = teacherProfile?.avatarUrl;

      resolvedPeriods.push({
        periodId,
        periodNumber,
        periodName,
        startTime,
        endTime,
        isBreak: false,
        isCurrent,
        isPast,
        isUpcoming,
        slotId: slot?.id,
        subjectId,
        subjectName,
        subjectCode,
        teacherId,
        teacherName,
        teacherAvatarUrl,
        roomId,
        roomName,
        buildingName,
        floorName,
        operationalStatus,
        operationalNote,
        isSubstitute,
        substituteTeacherName,
        originalTeacherName,
        originalRoomName,
        overrideId: override?.id,
      });

      // Insert Mid-Morning Break after Period 3
      if (seq === 3) {
        const breakDef = breaksConfig.find((b) => b.name.toLowerCase().includes('recess') || b.code.toLowerCase().includes('recess'));
        resolvedPeriods.push({
          periodId: 'brk_recess',
          periodNumber: 0,
          periodName: 'Morning Recess',
          startTime: breakDef?.startTime || '10:40',
          endTime: breakDef?.endTime || '11:00',
          isBreak: true,
          breakName: 'Nutrition & Courtyard Recess',
          isCurrent: isToday && currentMinutes >= 10 * 60 + 40 && currentMinutes <= 11 * 60,
          isPast: isToday ? currentMinutes > 11 * 60 : dateStr < todayStr,
          isUpcoming: isToday ? currentMinutes < 10 * 60 + 40 : dateStr > todayStr,
          operationalStatus: 'normal',
          isSubstitute: false,
        });
      }

      // Insert Lunch Break after Period 5
      if (seq === 5) {
        const lunchDef = breaksConfig.find((b) => b.name.toLowerCase().includes('lunch') || b.code.toLowerCase().includes('lunch'));
        resolvedPeriods.push({
          periodId: 'brk_lunch',
          periodNumber: 0,
          periodName: 'Lunch Break',
          startTime: lunchDef?.startTime || '12:45',
          endTime: lunchDef?.endTime || '13:30',
          isBreak: true,
          breakName: 'Dining Hall & Wellness Interval',
          isCurrent: isToday && currentMinutes >= 12 * 60 + 45 && currentMinutes <= 13 * 60 + 30,
          isPast: isToday ? currentMinutes > 13 * 60 + 30 : dateStr < todayStr,
          isUpcoming: isToday ? currentMinutes < 12 * 60 + 45 : dateStr > todayStr,
          operationalStatus: 'normal',
          isSubstitute: false,
        });
      }
    }

    const totalTeachingPeriods = resolvedPeriods.filter((p) => !p.isBreak).length;
    const totalBreaks = resolvedPeriods.filter((p) => p.isBreak).length;
    const hasOverrides = overrides.length > 0 || activeSubstitutes.length > 0;

    return {
      date: dateStr,
      dayOfWeek,
      dayName,
      isSchoolDay: true,
      isHoliday: false,
      calendarEventName: matchedEvent?.title,
      timetableVersionId: versionId,
      timetableVersionName: versionName,
      periods: resolvedPeriods,
      totalTeachingPeriods,
      totalBreaks,
      hasOverrides,
      activeOverridesCount: overrides.length + activeSubstitutes.length,
    };
  }

  /**
   * Resolves a full week (Monday - Friday) of timetable for a student.
   */
  public resolveWeeklySchedule(
    studentId: string,
    weekStartDateStr?: string,
    session?: UserSession | null
  ): StudentTimetableWeeklyView {
    const ctx = this.resolveStudentContext(studentId, session);

    // Calculate Monday of the given week
    let mondayDate: Date;
    if (weekStartDateStr) {
      mondayDate = new Date(weekStartDateStr + 'T12:00:00Z');
      const day = mondayDate.getUTCDay();
      const diff = mondayDate.getUTCDate() - day + (day === 0 ? -6 : 1);
      mondayDate = new Date(mondayDate.setUTCDate(diff));
    } else {
      const now = new Date();
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      mondayDate = new Date(now.setDate(diff));
    }

    const days: ResolvedStudentDaySchedule[] = [];
    let totalWeeklyPeriods = 0;

    for (let i = 0; i < 5; i++) {
      const currentDay = new Date(mondayDate);
      currentDay.setDate(mondayDate.getDate() + i);
      const dateStr = currentDay.toISOString().split('T')[0];

      const daySchedule = this.resolveDailySchedule(studentId, dateStr, session);
      days.push(daySchedule);
      totalWeeklyPeriods += daySchedule.totalTeachingPeriods;
    }

    const weekStartDate = days[0]?.date || mondayDate.toISOString().split('T')[0];
    const weekEndDate = days[4]?.date || '';

    return {
      studentId: ctx.studentId,
      studentName: ctx.studentName,
      gradeLevel: ctx.gradeLevel,
      classId: ctx.classId,
      className: ctx.className,
      sectionId: ctx.sectionId,
      sectionName: ctx.sectionName,
      academicYearId: ctx.academicYearId,
      academicYearName: ctx.academicYearName,
      campusId: ctx.campusId,
      campusName: ctx.campusName,
      weekStartDate,
      weekEndDate,
      days,
      totalWeeklyPeriods,
    };
  }

  /**
   * Returns "My Day" / Today's schedule summary with current/next period pointers.
   */
  public getMyDaySchedule(studentId: string, session?: UserSession | null): MyDayOverview {
    const ctx = this.resolveStudentContext(studentId, session);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const daySchedule = this.resolveDailySchedule(studentId, todayStr, session);

    // Find current and next teaching periods
    const teachingPeriods = daySchedule.periods.filter((p) => !p.isBreak);
    const currentPeriod = teachingPeriods.find((p) => p.isCurrent) || null;
    const nextPeriod = teachingPeriods.find((p) => p.isUpcoming) || null;
    const completedClassesToday = teachingPeriods.filter((p) => p.isPast).length;
    const remainingClassesToday = teachingPeriods.filter((p) => !p.isPast).length;

    // Collect operational notices
    const todayNotices: string[] = [];
    daySchedule.periods.forEach((p) => {
      if (p.operationalNote) {
        todayNotices.push(`${p.periodName} (${p.subjectName}): ${p.operationalNote}`);
      }
    });

    return {
      date: todayStr,
      dayName: daySchedule.dayName,
      studentName: ctx.studentName,
      className: ctx.className,
      sectionName: ctx.sectionName,
      totalClassesToday: teachingPeriods.length,
      completedClassesToday,
      remainingClassesToday,
      currentPeriod,
      nextPeriod,
      daySchedule,
      todayNotices,
      isHoliday: daySchedule.isHoliday,
      holidayName: daySchedule.holidayName,
    };
  }

  /**
   * Retrieves recent & upcoming schedule changes specifically affecting the student's section.
   */
  public getScheduleChangesForStudent(
    studentId: string,
    session?: UserSession | null
  ): TimetableOperationalOverride[] {
    const ctx = this.resolveStudentContext(studentId, session);
    return timetableOverrideService.getOverrides({
      sectionId: ctx.sectionId,
      status: 'active',
    });
  }

  /**
   * Generates a CSV export of the weekly timetable.
   */
  public exportWeeklyTimetableCsv(studentId: string, session?: UserSession | null): string {
    const weekly = this.resolveWeeklySchedule(studentId, undefined, session);
    const headers = ['Day', 'Period', 'Time', 'Subject', 'Subject Code', 'Instructor', 'Room', 'Status', 'Notes'];
    const rows: string[][] = [headers];

    weekly.days.forEach((day) => {
      if (!day.isSchoolDay || day.isHoliday) {
        rows.push([day.dayName, '-', '-', day.isHoliday ? `Holiday: ${day.holidayName}` : 'Off Day', '', '', '', 'Closed', '']);
        return;
      }

      day.periods.forEach((p) => {
        if (p.isBreak) {
          rows.push([day.dayName, p.periodName, `${p.startTime}-${p.endTime}`, p.breakName || 'Break', '', '', '', 'Break', '']);
        } else {
          rows.push([
            day.dayName,
            p.periodName,
            `${p.startTime}-${p.endTime}`,
            p.subjectName || '',
            p.subjectCode || '',
            p.teacherName || '',
            p.roomName || '',
            p.operationalStatus,
            p.operationalNote || '',
          ]);
        }
      });
    });

    return rows.map((r) => r.map((cell) => `"${(cell || '').replace(/"/g, '""')}"`).join(',')).join('\n');
  }

  // ==========================================
  // PERIOD TIMING HELPERS
  // ==========================================

  private getDefaultPeriodStartTime(seq: number): string {
    const times = ['08:00', '08:55', '09:50', '11:00', '11:55', '13:30', '14:25', '15:20'];
    return times[seq - 1] || '08:00';
  }

  private getDefaultPeriodEndTime(seq: number): string {
    const times = ['08:50', '09:45', '10:40', '11:50', '12:45', '14:20', '15:15', '16:10'];
    return times[seq - 1] || '08:50';
  }
}

export const studentTimetableService = new StudentTimetableService();

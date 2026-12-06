/**
 * The Great Garden School OS - Teacher Timetable & Scheduling Service (Phase 10C)
 * Single source of truth derived from TimetableSlotModel + Teacher Academic Assignments.
 * Provides Teacher Timetable Views, Teacher Availability Management, Workload Engine,
 * Multi-vector Conflict Detection, Replacement & Swap Operations, Schedule Change Audits,
 * and Substitute Coverage foundation.
 */

import {
  TimetableSlotModel,
  TimetablePeriod,
  TimetableWorkingDay,
  Weekday,
  TeacherAvailabilityPreference,
  TeacherAvailabilitySlot,
  TeacherAvailabilityProfile,
  TeacherAvailabilityRequest,
  TeacherScheduleChangeRecord,
  TeacherScheduleChangeType,
  TeacherWorkloadAnalysis,
  TeacherWorkloadMetricSummary,
  TeacherConsecutiveViolation,
  TeacherConflictItem,
  TeacherConflictType,
  SubstituteCoverageRecord,
  TeacherDayPeriodItem,
  ReassignSlotTeacherPayload,
  SwapTeacherSlotsPayload,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { timetableService } from './timetableService';
import { teacherService } from '../teachers/teacherService';
import { TeacherLeaveService } from '../teachers/teacherLeaveService';
import { notificationService } from '../notification/notificationService';
import { auditService } from '../audit/auditService';
import {
  SEED_TEACHER_AVAILABILITY_PROFILES,
  SEED_TEACHER_AVAILABILITY_REQUESTS,
  SEED_TEACHER_SCHEDULE_CHANGES,
} from '../../db/teacherAvailabilitySeeds';

const STORAGE_KEYS = {
  PROFILES: 'tgg_teacher_availability_profiles_v1',
  REQUESTS: 'tgg_teacher_availability_requests_v1',
  CHANGES: 'tgg_teacher_schedule_changes_v1',
  COVERAGE: 'tgg_teacher_substitute_coverage_v1',
};

export class TeacherTimetableService {
  private static instance: TeacherTimetableService;
  private profiles: TeacherAvailabilityProfile[] = [];
  private requests: TeacherAvailabilityRequest[] = [];
  private changes: TeacherScheduleChangeRecord[] = [];
  private coverageRecords: SubstituteCoverageRecord[] = [];
  private listeners: Array<() => void> = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): TeacherTimetableService {
    if (!TeacherTimetableService.instance) {
      TeacherTimetableService.instance = new TeacherTimetableService();
    }
    return TeacherTimetableService.instance;
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.profiles = [...SEED_TEACHER_AVAILABILITY_PROFILES];
      this.requests = [...SEED_TEACHER_AVAILABILITY_REQUESTS];
      this.changes = [...SEED_TEACHER_SCHEDULE_CHANGES];
      this.coverageRecords = [];
      return;
    }
    try {
      const storedProfiles = localStorage.getItem(STORAGE_KEYS.PROFILES);
      this.profiles = storedProfiles
        ? JSON.parse(storedProfiles)
        : [...SEED_TEACHER_AVAILABILITY_PROFILES];

      const storedRequests = localStorage.getItem(STORAGE_KEYS.REQUESTS);
      this.requests = storedRequests
        ? JSON.parse(storedRequests)
        : [...SEED_TEACHER_AVAILABILITY_REQUESTS];

      const storedChanges = localStorage.getItem(STORAGE_KEYS.CHANGES);
      this.changes = storedChanges
        ? JSON.parse(storedChanges)
        : [...SEED_TEACHER_SCHEDULE_CHANGES];

      const storedCoverage = localStorage.getItem(STORAGE_KEYS.COVERAGE);
      this.coverageRecords = storedCoverage ? JSON.parse(storedCoverage) : [];
    } catch (e) {
      console.warn('Failed to load teacher timetable storage, using defaults:', e);
      this.profiles = [...SEED_TEACHER_AVAILABILITY_PROFILES];
      this.requests = [...SEED_TEACHER_AVAILABILITY_REQUESTS];
      this.changes = [...SEED_TEACHER_SCHEDULE_CHANGES];
      this.coverageRecords = [];
    }
  }

  private saveToStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.notifyListeners();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(this.profiles));
      localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(this.requests));
      localStorage.setItem(STORAGE_KEYS.CHANGES, JSON.stringify(this.changes));
      localStorage.setItem(STORAGE_KEYS.COVERAGE, JSON.stringify(this.coverageRecords));
    } catch (e) {
      console.warn('Failed to persist teacher timetable data:', e);
    }
    this.notifyListeners();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l());
  }

  // =========================================================================
  // 1. TEACHER TIMETABLE QUERY & DERIVATION (Single Source of Truth)
  // =========================================================================

  /**
   * Get all active slots scheduled for a specific teacher.
   * Directly derived from canonical TimetableSlotModel in timetableService.
   */
  public getTeacherSlots(
    teacherId: string,
    params?: {
      campusId?: string;
      academicYearId?: string;
      timetableVersionId?: string;
      dayOfWeek?: Weekday;
    }
  ): TimetableSlotModel[] {
    const orgId = 'org_the_great_garden';
    const allSlots = timetableService.getSlots({
      organizationId: orgId,
      campusId: params?.campusId,
      academicYearId: params?.academicYearId,
      timetableVersionId: params?.timetableVersionId,
      teacherId,
      dayOfWeek: params?.dayOfWeek,
    });

    return allSlots;
  }

  /**
   * Constructs the full weekly teaching matrix for a teacher,
   * combining active teaching periods, assigned slots, free prep intervals, and availability preferences.
   */
  public getTeacherScheduleMatrix(
    teacherId: string,
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027',
    versionId?: string
  ): {
    workingDays: TimetableWorkingDay[];
    periods: TimetablePeriod[];
    matrix: Record<Weekday, TeacherDayPeriodItem[]>;
    totalAssignedPeriods: number;
    totalFreePeriods: number;
  } {
    const orgId = 'org_the_great_garden';
    const workingDays = timetableService.getWorkingDays(orgId, campusId, academicYearId);
    const activeWorkingDays = workingDays.filter((w) => w.enabled && w.status === 'working');
    const periods = timetableService
      .getPeriods(orgId, campusId, academicYearId)
      .sort((a, b) => a.sequence - b.sequence);

    // Active slots for this teacher
    const teacherSlots = this.getTeacherSlots(teacherId, {
      campusId,
      academicYearId,
      timetableVersionId: versionId,
    });

    // Teacher Availability profile
    const profile = this.getProfileByTeacherId(teacherId, campusId, academicYearId);

    const matrix: Partial<Record<Weekday, TeacherDayPeriodItem[]>> = {};
    let totalAssigned = 0;
    let totalFree = 0;

    const weekdays: Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

    weekdays.forEach((day) => {
      const isDayActive = activeWorkingDays.some(
        (w) => w.dayOfWeek.toLowerCase() === day.toLowerCase()
      );
      if (!isDayActive) {
        matrix[day] = [];
        return;
      }

      const dayItems: TeacherDayPeriodItem[] = [];

      periods.forEach((period) => {
        const isBreak = period.type === 'break' || period.type === 'assembly';
        const matchingSlot = teacherSlots.find(
          (s) =>
            s.dayOfWeek.toLowerCase() === day.toLowerCase() &&
            (s.periodId === period.id || s.periodOrder === period.sequence)
        );

        // Find availability preference
        const slotPref = profile.slots.find(
          (sp) =>
            sp.dayOfWeek.toLowerCase() === day.toLowerCase() &&
            (sp.periodId === period.id || sp.periodSequence === period.sequence)
        );

        const isFree = !isBreak && !matchingSlot;

        if (matchingSlot) totalAssigned++;
        if (isFree) totalFree++;

        dayItems.push({
          periodId: period.id,
          periodName: period.name,
          periodSequence: period.sequence,
          startTime: period.startTime,
          endTime: period.endTime,
          slot: matchingSlot,
          isFreePeriod: isFree,
          isBreak,
          breakName: isBreak ? period.name : undefined,
          preference: slotPref?.preference || 'available',
          availabilityReason: slotPref?.reason,
        });
      });

      matrix[day] = dayItems;
    });

    return {
      workingDays: activeWorkingDays,
      periods,
      matrix: matrix as Record<Weekday, TeacherDayPeriodItem[]>,
      totalAssignedPeriods: totalAssigned,
      totalFreePeriods: totalFree,
    };
  }

  /**
   * Calculates today's schedule ("My Day") for the teacher,
   * identifying currently running periods, upcoming lectures, and break intervals.
   */
  public getTeacherTodaySchedule(
    teacherId: string,
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027',
    overrideDay?: Weekday
  ): {
    todayDayOfWeek: Weekday;
    periods: TeacherDayPeriodItem[];
    currentPeriod?: TeacherDayPeriodItem;
    nextUpcomingPeriod?: TeacherDayPeriodItem;
    totalTodayTeachingPeriods: number;
    totalTodayFreePeriods: number;
    completedPeriodsCount: number;
    currentTimeStr: string;
  } {
    const daysMap: Weekday[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const now = new Date();
    const currentDayIndex = now.getDay();
    const resolvedDay: Weekday = overrideDay || daysMap[currentDayIndex] || 'monday';

    // Current time in HH:mm
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${hours}:${minutes}`;

    const { matrix } = this.getTeacherScheduleMatrix(teacherId, campusId, academicYearId);
    const dayPeriods = matrix[resolvedDay] || [];

    let currentPeriod: TeacherDayPeriodItem | undefined;
    let nextUpcomingPeriod: TeacherDayPeriodItem | undefined;
    let completedCount = 0;
    let totalTeaching = 0;
    let totalFree = 0;

    dayPeriods.forEach((p) => {
      if (p.slot) totalTeaching++;
      if (p.isFreePeriod) totalFree++;

      const isCurrent = currentTimeStr >= p.startTime && currentTimeStr <= p.endTime;
      const isPast = currentTimeStr > p.endTime;
      const isUpcoming = currentTimeStr < p.startTime;

      p.isCurrent = isCurrent;
      p.isPast = isPast;
      p.isUpcoming = isUpcoming;

      if (isPast) completedCount++;
      if (isCurrent) currentPeriod = p;
      if (isUpcoming && !nextUpcomingPeriod && (p.slot || p.isBreak)) {
        nextUpcomingPeriod = p;
      }
    });

    return {
      todayDayOfWeek: resolvedDay,
      periods: dayPeriods,
      currentPeriod,
      nextUpcomingPeriod,
      totalTodayTeachingPeriods: totalTeaching,
      totalTodayFreePeriods: totalFree,
      completedPeriodsCount: completedCount,
      currentTimeStr,
    };
  }

  // =========================================================================
  // 2. TEACHER AVAILABILITY PROFILES & RESTRICTIONS
  // =========================================================================

  public getProfiles(campusId?: string): TeacherAvailabilityProfile[] {
    let list = [...this.profiles];
    if (campusId && campusId !== 'all') {
      list = list.filter((p) => p.campusId === campusId);
    }
    return list;
  }

  public getProfileByTeacherId(
    teacherId: string,
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027'
  ): TeacherAvailabilityProfile {
    let profile = this.profiles.find((p) => p.teacherId === teacherId);
    if (!profile) {
      const teacher = teacherService.getTeacherById(teacherId);
      profile = {
        id: `tprof_${teacherId}`,
        teacherId,
        teacherName: teacher?.fullName || 'Teacher',
        teacherCode: teacher?.employeeId,
        organizationId: 'org_the_great_garden',
        campusId,
        academicYearId,
        workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        isPartTime: false,
        slots: [],
        maxWeeklyPeriods: 24,
        maxDailyPeriods: 5,
        maxConsecutivePeriods: 3,
        minFreePeriodsPerWeek: 5,
        updatedAt: new Date().toISOString(),
      };
      this.profiles.push(profile);
      this.saveToStorage();
    }
    return profile;
  }

  public saveProfile(
    profile: TeacherAvailabilityProfile,
    session: UserSession
  ): TeacherAvailabilityProfile {
    const index = this.profiles.findIndex((p) => p.id === profile.id || p.teacherId === profile.teacherId);
    profile.updatedAt = new Date().toISOString();

    if (index >= 0) {
      this.profiles[index] = profile;
    } else {
      this.profiles.push(profile);
    }

    this.saveToStorage();

    auditService.log({
      organizationId: profile.organizationId,
      campusId: profile.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'TEACHER_AVAILABILITY_CONFIGURED' as any,
      entityType: 'Timetable',
      entityId: profile.id,
      entityName: profile.teacherName,
      changesSummary: `Updated availability constraints for ${profile.teacherName} (Max: ${profile.maxWeeklyPeriods} periods/wk, ${profile.slots.length} period rules).`,
      status: 'SUCCESS',
    });

    return profile;
  }

  public setSlotAvailability(
    teacherId: string,
    slotData: {
      dayOfWeek: Weekday;
      periodId: string;
      periodName?: string;
      preference: TeacherAvailabilityPreference;
      reason?: string;
    },
    session: UserSession
  ): TeacherAvailabilityProfile {
    const profile = this.getProfileByTeacherId(teacherId);
    const existingSlotIndex = profile.slots.findIndex(
      (s) =>
        s.dayOfWeek.toLowerCase() === slotData.dayOfWeek.toLowerCase() &&
        s.periodId === slotData.periodId
    );

    if (slotData.preference === 'available' && !slotData.reason) {
      // Remove slot restriction if set back to normal available
      if (existingSlotIndex >= 0) {
        profile.slots.splice(existingSlotIndex, 1);
      }
    } else {
      const newSlot: TeacherAvailabilitySlot = {
        dayOfWeek: slotData.dayOfWeek,
        periodId: slotData.periodId,
        periodName: slotData.periodName,
        preference: slotData.preference,
        reason: slotData.reason,
      };

      if (existingSlotIndex >= 0) {
        profile.slots[existingSlotIndex] = newSlot;
      } else {
        profile.slots.push(newSlot);
      }
    }

    return this.saveProfile(profile, session);
  }

  // =========================================================================
  // 3. TEACHER AVAILABILITY REQUEST WORKFLOW
  // =========================================================================

  public getRequests(filters?: {
    teacherId?: string;
    campusId?: string;
    status?: string;
  }): TeacherAvailabilityRequest[] {
    let list = [...this.requests];
    if (filters?.teacherId) {
      list = list.filter((r) => r.teacherId === filters.teacherId);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((r) => r.campusId === filters.campusId);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter((r) => r.status === filters.status);
    }
    return list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  public submitAvailabilityRequest(
    payload: {
      teacherId: string;
      dayOfWeek: Weekday;
      periodId: string;
      periodName?: string;
      requestedPreference: TeacherAvailabilityPreference;
      reasonType: any;
      reasonDetails: string;
      effectiveFrom?: string;
      effectiveUntil?: string;
      isRecurring?: boolean;
    },
    session: UserSession
  ): TeacherAvailabilityRequest {
    const teacher = teacherService.getTeacherById(payload.teacherId);
    const periods = timetableService.getPeriods('org_the_great_garden', teacher?.campusId || 'campus_tgg_main');
    const period = periods.find((p) => p.id === payload.periodId);

    const newRequest: TeacherAvailabilityRequest = {
      id: `treq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: teacher?.organizationId || 'org_the_great_garden',
      campusId: teacher?.campusId || 'campus_tgg_main',
      academicYearId: 'ay_2026_2027',
      teacherId: payload.teacherId,
      teacherName: teacher?.fullName || session.fullName,
      teacherCode: teacher?.employeeId,
      departmentName: teacher?.departmentName,
      dayOfWeek: payload.dayOfWeek,
      periodId: payload.periodId,
      periodName: payload.periodName || period?.name || 'Period',
      requestedPreference: payload.requestedPreference,
      reasonType: payload.reasonType,
      reasonDetails: payload.reasonDetails,
      effectiveFrom: payload.effectiveFrom || '2026-09-01',
      effectiveUntil: payload.effectiveUntil || '2027-06-30',
      isRecurring: payload.isRecurring ?? true,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
    };

    this.requests.unshift(newRequest);
    this.saveToStorage();

    auditService.log({
      organizationId: newRequest.organizationId,
      campusId: newRequest.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'TEACHER_AVAILABILITY_REQUEST_SUBMITTED' as any,
      entityType: 'Timetable',
      entityId: newRequest.id,
      entityName: `${newRequest.teacherName} - ${newRequest.dayOfWeek} ${newRequest.periodName}`,
      changesSummary: `Submitted availability request: ${newRequest.requestedPreference.toUpperCase()} on ${newRequest.dayOfWeek} ${newRequest.periodName}. Reason: ${newRequest.reasonDetails}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: 'New Teacher Availability Request',
      message: `${newRequest.teacherName} has requested ${newRequest.requestedPreference} for ${newRequest.dayOfWeek} ${newRequest.periodName}.`,
      priority: 'normal',
      category: 'academic',
      campusId: newRequest.campusId,
    });

    return newRequest;
  }

  public reviewAvailabilityRequest(
    requestId: string,
    decision: 'approved' | 'rejected',
    reviewNotes: string,
    session: UserSession
  ): TeacherAvailabilityRequest {
    const req = this.requests.find((r) => r.id === requestId);
    if (!req) throw new Error('Availability request not found.');

    req.status = decision;
    req.reviewedAt = new Date().toISOString();
    req.reviewedById = session.userId;
    req.reviewedByName = session.fullName;
    req.reviewNotes = reviewNotes;

    if (decision === 'approved') {
      // Apply the preference directly to the teacher's profile!
      this.setSlotAvailability(
        req.teacherId,
        {
          dayOfWeek: req.dayOfWeek,
          periodId: req.periodId,
          periodName: req.periodName,
          preference: req.requestedPreference,
          reason: req.reasonDetails,
        },
        session
      );
    }

    this.saveToStorage();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: decision === 'approved' ? ('TEACHER_AVAILABILITY_APPROVED' as any) : ('TEACHER_AVAILABILITY_REJECTED' as any),
      entityType: 'Timetable',
      entityId: req.id,
      entityName: `${req.teacherName} - ${req.dayOfWeek} ${req.periodName}`,
      changesSummary: `${decision.toUpperCase()} availability request #${req.id} for ${req.teacherName}. Notes: ${reviewNotes}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Availability Request ${decision === 'approved' ? 'Approved' : 'Declined'}`,
      message: `Your request for ${req.dayOfWeek} ${req.periodName} (${req.requestedPreference}) was ${decision} by ${session.fullName}. Notes: ${reviewNotes || 'None'}.`,
      priority: 'high',
      category: 'academic',
      campusId: req.campusId,
      recipientId: req.teacherId,
    });

    return req;
  }

  // =========================================================================
  // 4. TEACHER WORKLOAD ANALYSIS & LIMITS
  // =========================================================================

  public getTeacherWorkload(
    teacherId: string,
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027',
    versionId?: string
  ): TeacherWorkloadAnalysis {
    const teacher = teacherService.getTeacherById(teacherId);
    const profile = this.getProfileByTeacherId(teacherId, campusId, academicYearId);
    const teacherSlots = this.getTeacherSlots(teacherId, {
      campusId,
      academicYearId,
      timetableVersionId: versionId,
    });

    const weekdays: Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
    const dailyLoads: Record<Weekday, number> = {
      monday: 0,
      tuesday: 0,
      wednesday: 0,
      thursday: 0,
      friday: 0,
      saturday: 0,
      sunday: 0,
    };
    const dailyFree: Record<Weekday, number> = {
      monday: 0,
      tuesday: 0,
      wednesday: 0,
      thursday: 0,
      friday: 0,
      saturday: 0,
      sunday: 0,
    };

    const periods = timetableService
      .getPeriods('org_the_great_garden', campusId, academicYearId)
      .filter((p) => p.type === 'teaching')
      .sort((a, b) => a.sequence - b.sequence);

    const consecutiveViolations: TeacherConsecutiveViolation[] = [];
    const maxConsecutive = profile.maxConsecutivePeriods || 3;

    weekdays.forEach((day) => {
      const daySlots = teacherSlots
        .filter((s) => s.dayOfWeek.toLowerCase() === day.toLowerCase())
        .sort((a, b) => (a.periodOrder || 0) - (b.periodOrder || 0));

      dailyLoads[day] = daySlots.length;
      dailyFree[day] = Math.max(0, periods.length - daySlots.length);

      // Check consecutive teaching periods
      let consecutiveStreak: TimetableSlotModel[] = [];
      let previousPeriodSeq = -999;

      periods.forEach((prd) => {
        const slotAtPeriod = daySlots.find((s) => s.periodId === prd.id || s.periodOrder === prd.sequence);
        if (slotAtPeriod) {
          if (consecutiveStreak.length === 0 || prd.sequence === previousPeriodSeq + 1) {
            consecutiveStreak.push(slotAtPeriod);
          } else {
            if (consecutiveStreak.length > maxConsecutive) {
              consecutiveViolations.push({
                dayOfWeek: day,
                periodNames: consecutiveStreak.map((c) => c.periodName || `P${c.periodOrder}`),
                periodCount: consecutiveStreak.length,
                maxAllowed: maxConsecutive,
              });
            }
            consecutiveStreak = [slotAtPeriod];
          }
          previousPeriodSeq = prd.sequence;
        } else {
          if (consecutiveStreak.length > maxConsecutive) {
            consecutiveViolations.push({
              dayOfWeek: day,
              periodNames: consecutiveStreak.map((c) => c.periodName || `P${c.periodOrder}`),
              periodCount: consecutiveStreak.length,
              maxAllowed: maxConsecutive,
            });
          }
          consecutiveStreak = [];
        }
      });

      if (consecutiveStreak.length > maxConsecutive) {
        consecutiveViolations.push({
          dayOfWeek: day,
          periodNames: consecutiveStreak.map((c) => c.periodName || `P${c.periodOrder}`),
          periodCount: consecutiveStreak.length,
          maxAllowed: maxConsecutive,
        });
      }
    });

    const totalAssigned = teacherSlots.length;
    const maxWeekly = profile.maxWeeklyPeriods || 24;
    const maxDaily = profile.maxDailyPeriods || 5;
    const utilization = Math.round((totalAssigned / maxWeekly) * 100);

    const highestDailyLoad = Math.max(...Object.values(dailyLoads));
    const totalFreePeriods = Object.values(dailyFree).reduce((sum, n) => sum + n, 0);

    let status: 'under_allocated' | 'optimal' | 'near_capacity' | 'exceeded' = 'optimal';
    if (totalAssigned > maxWeekly || highestDailyLoad > maxDaily || consecutiveViolations.length > 0) {
      status = 'exceeded';
    } else if (totalAssigned >= maxWeekly - 2) {
      status = 'near_capacity';
    } else if (totalAssigned < Math.round(maxWeekly * 0.55)) {
      status = 'under_allocated';
    }

    // Assigned Classes breakdown
    const classMap = new Map<string, { classId: string; sectionId: string; className: string; sectionName: string; subjectName: string; periodsCount: number }>();
    teacherSlots.forEach((s) => {
      const key = `${s.sectionId}_${s.subjectId}`;
      const existing = classMap.get(key);
      if (existing) {
        existing.periodsCount += 1;
      } else {
        classMap.set(key, {
          classId: s.classId,
          sectionId: s.sectionId,
          className: s.className,
          sectionName: s.sectionName,
          subjectName: s.subjectName,
          periodsCount: 1,
        });
      }
    });

    return {
      teacherId,
      teacherName: teacher?.fullName || profile.teacherName,
      teacherCode: teacher?.employeeId || profile.teacherCode,
      departmentId: teacher?.departmentId,
      departmentName: teacher?.departmentName,
      avatarUrl: teacher?.avatarUrl,
      weeklyPeriodsAssigned: totalAssigned,
      maxWeeklyLimit: maxWeekly,
      utilizationPercentage: utilization,
      status,
      dailyLoads,
      maxDailyLoad: highestDailyLoad,
      maxDailyLimit: maxDaily,
      consecutiveViolations,
      freePeriodsCount: totalFreePeriods,
      minFreePeriodsRequired: profile.minFreePeriodsPerWeek || 5,
      dailyFreePeriods: dailyFree,
      assignedClasses: Array.from(classMap.values()),
    };
  }

  public getAllTeachersWorkload(
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027',
    versionId?: string
  ): TeacherWorkloadAnalysis[] {
    const teachersRes = teacherService.getTeachers({ campusId: campusId || 'all', page: 1, pageSize: 200 });
    return teachersRes.teachers.map((t) =>
      this.getTeacherWorkload(t.id, campusId, academicYearId, versionId)
    );
  }

  public getWorkloadSummary(
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027',
    versionId?: string
  ): TeacherWorkloadMetricSummary {
    const workloads = this.getAllTeachersWorkload(campusId, academicYearId, versionId);
    const totalTeachers = workloads.length;
    const totalPeriods = workloads.reduce((sum, w) => sum + w.weeklyPeriodsAssigned, 0);
    const avgPeriods = totalTeachers > 0 ? Math.round((totalPeriods / totalTeachers) * 10) / 10 : 0;

    const optimalCount = workloads.filter((w) => w.status === 'optimal').length;
    const nearLimitCount = workloads.filter((w) => w.status === 'near_capacity').length;
    const exceededCount = workloads.filter((w) => w.status === 'exceeded').length;
    const underAllocatedCount = workloads.filter((w) => w.status === 'under_allocated').length;
    const totalConsecutive = workloads.reduce((sum, w) => sum + w.consecutiveViolations.length, 0);

    // Department breakdown
    const deptMap = new Map<string, { departmentId: string; departmentName: string; teachers: TeacherWorkloadAnalysis[] }>();
    workloads.forEach((w) => {
      const deptId = w.departmentId || 'dept_general';
      const deptName = w.departmentName || 'General Academic';
      const existing = deptMap.get(deptId);
      if (existing) {
        existing.teachers.push(w);
      } else {
        deptMap.set(deptId, { departmentId: deptId, departmentName: deptName, teachers: [w] });
      }
    });

    const departmentSummaries = Array.from(deptMap.values()).map((d) => {
      const deptTotal = d.teachers.reduce((s, t) => s + t.weeklyPeriodsAssigned, 0);
      const deptAvg = d.teachers.length > 0 ? Math.round((deptTotal / d.teachers.length) * 10) / 10 : 0;
      const sortedByLoad = [...d.teachers].sort((a, b) => b.weeklyPeriodsAssigned - a.weeklyPeriodsAssigned);
      return {
        departmentId: d.departmentId,
        departmentName: d.departmentName,
        teacherCount: d.teachers.length,
        totalPeriodsAssigned: deptTotal,
        averagePeriods: deptAvg,
        highestLoadTeacher: sortedByLoad[0]?.teacherName || 'None',
        highestLoadPeriods: sortedByLoad[0]?.weeklyPeriodsAssigned || 0,
      };
    });

    return {
      totalTeachers,
      totalWeeklyTeachingPeriods: totalPeriods,
      averagePeriodsPerTeacher: avgPeriods,
      optimalWorkloadCount: optimalCount,
      nearCapacityCount: nearLimitCount,
      exceededWorkloadCount: exceededCount,
      underAllocatedCount,
      consecutiveViolationsTotal: totalConsecutive,
      departmentSummaries,
    };
  }

  // =========================================================================
  // 5. COMPREHENSIVE TEACHER CONFLICT DETECTION ENGINE
  // =========================================================================

  public detectTeacherConflicts(params?: {
    teacherId?: string;
    campusId?: string;
    academicYearId?: string;
    versionId?: string;
  }): TeacherConflictItem[] {
    const campusId = params?.campusId || 'campus_tgg_main';
    const ayId = params?.academicYearId || 'ay_2026_2027';
    const conflicts: TeacherConflictItem[] = [];

    const teachers = params?.teacherId
      ? [teacherService.getTeacherById(params.teacherId)].filter(Boolean)
      : teacherService.getTeachers({ campusId, page: 1, pageSize: 200 }).teachers;

    const leaveService = TeacherLeaveService.getInstance();
    const approvedLeaves = leaveService.getRequests({ campusId, status: 'Approved' });

    teachers.forEach((teacher) => {
      if (!teacher) return;
      const profile = this.getProfileByTeacherId(teacher.id, campusId, ayId);
      const slots = this.getTeacherSlots(teacher.id, {
        campusId,
        academicYearId: ayId,
        timetableVersionId: params?.versionId,
      });

      // 1. INACTIVE OR ON-LEAVE EMPLOYMENT STATUS
      if (teacher.employmentStatus !== 'Active') {
        if (slots.length > 0) {
          conflicts.push({
            id: `cnf_tch_inact_${teacher.id}`,
            type: 'inactive_teacher',
            severity: 'error',
            teacherId: teacher.id,
            teacherName: teacher.fullName,
            teacherCode: teacher.employeeId,
            dayOfWeek: 'monday',
            message: `Scheduled faculty has employment status "${teacher.employmentStatus}".`,
            details: `${teacher.fullName} is currently ${teacher.employmentStatus} but has ${slots.length} instructional periods scheduled in active timetable.`,
            suggestedAction: 'Reassign all slots to an active qualified faculty member.',
            detectedAt: new Date().toISOString(),
          });
        }
      }

      // 2. DOUBLE BOOKING CLASH
      const slotMap = new Map<string, TimetableSlotModel[]>();
      slots.forEach((s) => {
        const key = `${s.dayOfWeek.toLowerCase()}_${s.periodId}`;
        const existing = slotMap.get(key) || [];
        existing.push(s);
        slotMap.set(key, existing);
      });

      slotMap.forEach((matchedSlots, key) => {
        if (matchedSlots.length > 1) {
          const first = matchedSlots[0];
          const others = matchedSlots.slice(1);
          conflicts.push({
            id: `cnf_dbl_${teacher.id}_${key}`,
            type: 'double_booking',
            severity: 'error',
            teacherId: teacher.id,
            teacherName: teacher.fullName,
            teacherCode: teacher.employeeId,
            slotId: first.id,
            dayOfWeek: first.dayOfWeek,
            periodId: first.periodId,
            periodName: first.periodName,
            message: `Double Booking: Simultaneous classes scheduled on ${first.dayOfWeek} ${first.periodName}.`,
            details: `${teacher.fullName} is simultaneously booked for ${first.className} ${first.sectionName} and ${others.map((o) => `${o.className} ${o.sectionName}`).join(', ')}.`,
            suggestedAction: 'Move one of the conflicting slots to an alternate period or swap teachers.',
            detectedAt: new Date().toISOString(),
          });
        }
      });

      // 3. AVAILABILITY PREFERENCE CLASHES & PART-TIME RESTRICTIONS
      slots.forEach((slot) => {
        // Check non-working day for part-time teachers
        if (
          profile.workingDays &&
          !profile.workingDays.some((d) => d.toLowerCase() === slot.dayOfWeek.toLowerCase())
        ) {
          conflicts.push({
            id: `cnf_nwd_${slot.id}`,
            type: 'availability_clash',
            severity: 'error',
            teacherId: teacher.id,
            teacherName: teacher.fullName,
            teacherCode: teacher.employeeId,
            slotId: slot.id,
            dayOfWeek: slot.dayOfWeek,
            periodId: slot.periodId,
            periodName: slot.periodName,
            message: `Scheduled on Non-Working Day (${slot.dayOfWeek.toUpperCase()}).`,
            details: `${teacher.fullName} has a part-time contract active only on ${profile.workingDays.join(', ')}. Instruction cannot be scheduled on non-working days.`,
            suggestedAction: 'Relocate this slot to one of the teacher’s contracted working days.',
            detectedAt: new Date().toISOString(),
          });
        }

        // Check unavailable slot restrictions
        const slotPref = profile.slots.find(
          (sp) =>
            sp.dayOfWeek.toLowerCase() === slot.dayOfWeek.toLowerCase() &&
            sp.periodId === slot.periodId &&
            sp.preference === 'unavailable'
        );

        if (slotPref) {
          conflicts.push({
            id: `cnf_unavail_${slot.id}`,
            type: 'availability_clash',
            severity: 'error',
            teacherId: teacher.id,
            teacherName: teacher.fullName,
            teacherCode: teacher.employeeId,
            slotId: slot.id,
            dayOfWeek: slot.dayOfWeek,
            periodId: slot.periodId,
            periodName: slot.periodName,
            message: `Scheduled during Unavailable Period (${slot.periodName}).`,
            details: `${teacher.fullName} is marked UNAVAILABLE on ${slot.dayOfWeek} ${slot.periodName}. Reason: ${slotPref.reason || 'Restricted by institutional profile'}.`,
            suggestedAction: 'Move slot to an open, available period for this teacher.',
            detectedAt: new Date().toISOString(),
          });
        }
      });

      // 4. APPROVED LEAVE OVERLAPS (Phase 8B Integration)
      const teacherLeaves = approvedLeaves.filter((l) => l.teacherId === teacher.id);
      if (teacherLeaves.length > 0) {
        teacherLeaves.forEach((leave) => {
          conflicts.push({
            id: `cnf_leave_${teacher.id}_${leave.id}`,
            type: 'approved_leave',
            severity: 'warning',
            teacherId: teacher.id,
            teacherName: teacher.fullName,
            teacherCode: teacher.employeeId,
            dayOfWeek: 'monday',
            message: `Approved Leave Active: ${leave.leaveTypeName} (${leave.startDate} to ${leave.endDate}).`,
            details: `${teacher.fullName} has ${slots.length} recurring weekly slots during scheduled absence. Substitute coverage is required.`,
            suggestedAction: 'Generate substitute coverage allocations in the Coverage module.',
            detectedAt: new Date().toISOString(),
          });
        });
      }

      // 5. CONSECUTIVE PERIODS & MAX WORKLOAD VIOLATIONS
      const workload = this.getTeacherWorkload(teacher.id, campusId, ayId, params?.versionId);
      if (workload.weeklyPeriodsAssigned > workload.maxWeeklyLimit) {
        conflicts.push({
          id: `cnf_max_wk_${teacher.id}`,
          type: 'max_weekly_exceeded',
          severity: 'warning',
          teacherId: teacher.id,
          teacherName: teacher.fullName,
          teacherCode: teacher.employeeId,
          dayOfWeek: 'monday',
          message: `Weekly teaching capacity exceeded (${workload.weeklyPeriodsAssigned} / ${workload.maxWeeklyLimit} periods).`,
          details: `${teacher.fullName} has been assigned ${workload.weeklyPeriodsAssigned - workload.maxWeeklyLimit} periods over standard faculty cap.`,
          suggestedAction: 'Reassign excess periods to under-allocated faculty in the department.',
          detectedAt: new Date().toISOString(),
        });
      }

      workload.consecutiveViolations.forEach((violation, i) => {
        conflicts.push({
          id: `cnf_cons_${teacher.id}_${violation.dayOfWeek}_${i}`,
          type: 'consecutive_exceeded',
          severity: 'warning',
          teacherId: teacher.id,
          teacherName: teacher.fullName,
          teacherCode: teacher.employeeId,
          dayOfWeek: violation.dayOfWeek,
          message: `${violation.periodCount} consecutive teaching periods on ${violation.dayOfWeek} without intermission break.`,
          details: `Policy limit is ${violation.maxAllowed} consecutive periods. Scheduled: ${violation.periodNames.join(', ')}.`,
          suggestedAction: 'Insert a free period or reorder periods to provide an instructional rest interval.',
          detectedAt: new Date().toISOString(),
        });
      });
    });

    return conflicts;
  }

  // =========================================================================
  // 6. TEACHER REPLACEMENT & SLOT SWAP ENGINE
  // =========================================================================

  /**
   * Find candidate teachers qualified to take over a slot,
   * checking that they are free at that period and their availability preference.
   */
  public getEligibleReplacementTeachers(
    slotId: string
  ): Array<{
    teacher: any;
    isFree: boolean;
    currentLoad: number;
    maxLimit: number;
    availabilityPreference: TeacherAvailabilityPreference;
    conflictWarning?: string;
  }> {
    const slot = timetableService.getSlotById(slotId);
    if (!slot) return [];

    const allTeachersRes = teacherService.getTeachers({
      campusId: slot.campusId || 'all',
      page: 1,
      pageSize: 200,
    });
    const currentTeachers = allTeachersRes.teachers.filter(
      (t) => t.id !== slot.teacherId && t.employmentStatus === 'Active'
    );

    return currentTeachers.map((tch) => {
      // Check if candidate has another slot at the same day & period
      const otherSlots = this.getTeacherSlots(tch.id, {
        campusId: slot.campusId,
        academicYearId: slot.academicYearId,
        dayOfWeek: slot.dayOfWeek,
      });

      const clash = otherSlots.find((s) => s.periodId === slot.periodId && s.id !== slotId);
      const isFree = !clash;

      const profile = this.getProfileByTeacherId(tch.id, slot.campusId, slot.academicYearId);
      const slotPref = profile.slots.find(
        (sp) => sp.dayOfWeek.toLowerCase() === slot.dayOfWeek.toLowerCase() && sp.periodId === slot.periodId
      );

      const workload = this.getTeacherWorkload(tch.id, slot.campusId, slot.academicYearId);

      let conflictWarning: string | undefined;
      if (!isFree) {
        conflictWarning = `Already teaching ${clash?.className} ${clash?.sectionName}`;
      } else if (slotPref?.preference === 'unavailable') {
        conflictWarning = `Marked unavailable: ${slotPref.reason || 'Restricted'}`;
      } else if (workload.weeklyPeriodsAssigned >= workload.maxWeeklyLimit) {
        conflictWarning = `At maximum weekly capacity (${workload.weeklyPeriodsAssigned}/${workload.maxWeeklyLimit})`;
      }

      return {
        teacher: tch,
        isFree,
        currentLoad: workload.weeklyPeriodsAssigned,
        maxLimit: workload.maxWeeklyLimit,
        availabilityPreference: slotPref?.preference || 'available',
        conflictWarning,
      };
    });
  }

  /**
   * Reassign a timetable slot to a new teacher.
   * Modifies canonical TimetableSlotModel in timetableService, logs change, and notifies both teachers.
   */
  public reassignSlotTeacher(
    payload: ReassignSlotTeacherPayload,
    session: UserSession
  ): TimetableSlotModel {
    const slot = timetableService.getSlotById(payload.slotId);
    if (!slot) throw new Error('Timetable slot not found.');

    const newTeacher = teacherService.getTeacherById(payload.newTeacherId);
    if (!newTeacher) throw new Error('Target faculty member not found.');

    const previousTeacherId = slot.teacherId;
    const previousTeacherName = slot.teacherName;

    // Update canonical slot via timetableService
    const updated = timetableService.updateSlot(
      slot.id,
      {
        teacherId: newTeacher.id,
        teacherName: newTeacher.fullName,
        teacherEmail: newTeacher.workEmail || newTeacher.email,
        teacherAvatarUrl: newTeacher.avatarUrl,
        notes: payload.reason ? `${slot.notes || ''} [Reassigned: ${payload.reason}]` : slot.notes,
      },
      session
    );

    // Record audit change
    const changeRecord: TeacherScheduleChangeRecord = {
      id: `schg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: slot.organizationId,
      campusId: slot.campusId,
      academicYearId: slot.academicYearId,
      timetableVersionId: slot.timetableVersionId,
      slotId: slot.id,
      teacherId: newTeacher.id,
      teacherName: newTeacher.fullName,
      changeType: 'reassigned',
      previousState: {
        dayOfWeek: slot.dayOfWeek,
        periodId: slot.periodId,
        periodName: slot.periodName,
        roomId: slot.roomId,
        roomName: slot.roomName,
        teacherId: previousTeacherId,
        teacherName: previousTeacherName,
      },
      newState: {
        dayOfWeek: slot.dayOfWeek,
        periodId: slot.periodId,
        periodName: slot.periodName,
        roomId: slot.roomId,
        roomName: slot.roomName,
        teacherId: newTeacher.id,
        teacherName: newTeacher.fullName,
      },
      className: slot.className,
      sectionName: slot.sectionName,
      subjectName: slot.subjectName,
      reason: payload.reason || 'Administrative faculty reallocation',
      changedById: session.userId,
      changedByName: session.fullName,
      timestamp: new Date().toISOString(),
      isReadByTeacher: false,
    };

    this.changes.unshift(changeRecord);
    this.saveToStorage();

    // Send notifications to both previous and new teachers
    notificationService.send({
      title: 'Timetable Slot Reassigned to You',
      message: `You have been assigned to teach ${slot.subjectName} for ${slot.className} ${slot.sectionName} on ${slot.dayOfWeek} ${slot.periodName} in ${slot.roomName}.`,
      priority: 'high',
      category: 'academic',
      campusId: slot.campusId,
      recipientId: newTeacher.id,
    });

    if (previousTeacherId) {
      notificationService.send({
        title: 'Timetable Schedule Update',
        message: `Your class for ${slot.subjectName} (${slot.className} ${slot.sectionName}, ${slot.dayOfWeek} ${slot.periodName}) has been reassigned to ${newTeacher.fullName}. Reason: ${payload.reason || 'Administrative reallocation'}.`,
        priority: 'normal',
        category: 'academic',
        campusId: slot.campusId,
        recipientId: previousTeacherId,
      });
    }

    return updated.slot;
  }

  /**
   * Swap two timetable slots between teachers or periods.
   */
  public swapTeacherSlots(
    payload: SwapTeacherSlotsPayload,
    session: UserSession
  ): { slotA: TimetableSlotModel; slotB: TimetableSlotModel } {
    const slotA = timetableService.getSlotById(payload.slotAId);
    const slotB = timetableService.getSlotById(payload.slotBId);
    if (!slotA || !slotB) throw new Error('One or both timetable slots not found.');

    const tempTeacherId = slotA.teacherId;
    const tempTeacherName = slotA.teacherName;
    const tempTeacherEmail = slotA.teacherEmail;
    const tempTeacherAvatar = slotA.teacherAvatarUrl;

    // Update slot A with slot B's teacher
    const updatedA = timetableService.updateSlot(
      slotA.id,
      {
        teacherId: slotB.teacherId,
        teacherName: slotB.teacherName,
        teacherEmail: slotB.teacherEmail,
        teacherAvatarUrl: slotB.teacherAvatarUrl,
      },
      session
    );

    // Update slot B with slot A's teacher
    const updatedB = timetableService.updateSlot(
      slotB.id,
      {
        teacherId: tempTeacherId,
        teacherName: tempTeacherName,
        teacherEmail: tempTeacherEmail,
        teacherAvatarUrl: tempTeacherAvatar,
      },
      session
    );

    // Record audit change
    const changeA: TeacherScheduleChangeRecord = {
      id: `schg_${Date.now()}_swapA`,
      organizationId: slotA.organizationId,
      campusId: slotA.campusId,
      academicYearId: slotA.academicYearId,
      timetableVersionId: slotA.timetableVersionId,
      slotId: slotA.id,
      teacherId: slotB.teacherId,
      teacherName: slotB.teacherName,
      changeType: 'swapped',
      previousState: {
        teacherId: tempTeacherId,
        teacherName: tempTeacherName,
      },
      newState: {
        teacherId: slotB.teacherId,
        teacherName: slotB.teacherName,
      },
      className: slotA.className,
      sectionName: slotA.sectionName,
      subjectName: slotA.subjectName,
      reason: payload.reason || `Swapped with ${slotB.teacherName}`,
      changedById: session.userId,
      changedByName: session.fullName,
      timestamp: new Date().toISOString(),
      isReadByTeacher: false,
    };

    this.changes.unshift(changeA);
    this.saveToStorage();

    return { slotA: updatedA.slot, slotB: updatedB.slot };
  }

  // =========================================================================
  // 7. TEACHER SCHEDULE CHANGES & NOTIFICATIONS
  // =========================================================================

  public getScheduleChanges(filters?: {
    teacherId?: string;
    campusId?: string;
  }): TeacherScheduleChangeRecord[] {
    let list = [...this.changes];
    if (filters?.teacherId) {
      list = list.filter((c) => c.teacherId === filters.teacherId);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((c) => c.campusId === filters.campusId);
    }
    return list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  public markChangesAsRead(teacherId: string): void {
    let modified = false;
    this.changes.forEach((c) => {
      if (c.teacherId === teacherId && !c.isReadByTeacher) {
        c.isReadByTeacher = true;
        modified = true;
      }
    });
    if (modified) {
      this.saveToStorage();
    }
  }

  // =========================================================================
  // 8. SUBSTITUTE COVERAGE FOUNDATION (Phase 8B & Timetable Integration)
  // =========================================================================

  /**
   * Generates or retrieves substitute coverage requirements derived from approved leaves.
   */
  public getSubstituteCoverageRecords(
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027'
  ): SubstituteCoverageRecord[] {
    const leaveService = TeacherLeaveService.getInstance();
    const approvedLeaves = leaveService.getRequests({ campusId, status: 'Approved' });

    // For every approved leave, check what timetable slots the teacher is scheduled for
    const dayMap: Record<number, Weekday> = {
      0: 'sunday',
      1: 'monday',
      2: 'tuesday',
      3: 'wednesday',
      4: 'thursday',
      5: 'friday',
      6: 'saturday',
    };

    approvedLeaves.forEach((leave) => {
      const teacherSlots = this.getTeacherSlots(leave.teacherId, { campusId, academicYearId });

      // Scan dates in leave range
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const curr = new Date(start);

      while (curr <= end) {
        const dow = curr.getDay();
        const dayName = dayMap[dow];

        if (dayName && dayName !== 'saturday' && dayName !== 'sunday') {
          const dateStr = curr.toISOString().split('T')[0];
          const matchingSlots = teacherSlots.filter((s) => s.dayOfWeek.toLowerCase() === dayName.toLowerCase());

          matchingSlots.forEach((slot) => {
            const recordId = `cov_${leave.id}_${dateStr}_${slot.periodId}`;
            const existing = this.coverageRecords.find((c) => c.id === recordId);

            if (!existing) {
              const newCov: SubstituteCoverageRecord = {
                id: recordId,
                organizationId: slot.organizationId,
                campusId: slot.campusId,
                academicYearId: slot.academicYearId,
                date: dateStr,
                dayOfWeek: dayName,
                periodId: slot.periodId,
                periodName: slot.periodName || 'Period',
                startTime: slot.startTime,
                endTime: slot.endTime,
                slotId: slot.id,
                classId: slot.classId,
                className: slot.className,
                sectionId: slot.sectionId,
                sectionName: slot.sectionName,
                subjectId: slot.subjectId,
                subjectName: slot.subjectName,
                roomId: slot.roomId,
                roomName: slot.roomName,
                absentTeacherId: leave.teacherId,
                absentTeacherName: leave.teacherName,
                leaveRequestId: leave.id,
                leaveTypeName: leave.leaveTypeName,
                status: 'coverage_required',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };
              this.coverageRecords.push(newCov);
            }
          });
        }
        curr.setDate(curr.getDate() + 1);
      }
    });

    this.saveToStorage();

    return this.coverageRecords
      .filter((c) => c.campusId === campusId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  public assignSubstituteCoverage(
    coverageRecordId: string,
    substituteTeacherId: string,
    notes: string,
    session: UserSession
  ): SubstituteCoverageRecord {
    const record = this.coverageRecords.find((c) => c.id === coverageRecordId);
    if (!record) throw new Error('Substitute coverage record not found.');

    const subTeacher = teacherService.getTeacherById(substituteTeacherId);
    if (!subTeacher) throw new Error('Substitute faculty not found.');

    record.assignedSubstituteTeacherId = subTeacher.id;
    record.assignedSubstituteTeacherName = subTeacher.fullName;
    record.status = 'assigned';
    record.notes = notes;
    record.updatedAt = new Date().toISOString();

    this.saveToStorage();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'SUBSTITUTE_TEACHER_ASSIGNED' as any,
      entityType: 'Timetable',
      entityId: record.id,
      entityName: `${record.className} ${record.sectionName} - ${record.subjectName}`,
      changesSummary: `Assigned substitute ${subTeacher.fullName} to cover for ${record.absentTeacherName} on ${record.date} ${record.periodName}. Notes: ${notes}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: 'Substitute Teaching Assignment',
      message: `You have been assigned to cover ${record.className} ${record.sectionName} (${record.subjectName}) for ${record.absentTeacherName} on ${record.date} (${record.periodName}, ${record.startTime}-${record.endTime}) in ${record.roomName}.`,
      priority: 'high',
      category: 'academic',
      campusId: record.campusId,
      recipientId: subTeacher.id,
    });

    return record;
  }
}

export const teacherTimetableService = TeacherTimetableService.getInstance();

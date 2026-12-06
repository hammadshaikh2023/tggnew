/**
 * The Great Garden School OS - Phase 15B Work Schedule & Shift Service
 * Multi-tenant, campus-isolated shift management and schedule resolution engine.
 * Supports standard, split, and overnight shifts with grace periods and overtime tracking.
 */

import { WorkShift, WorkSchedule } from '../../types/workforceOperations';
import { StaffCategory } from '../../types/employee';
import { SEED_WORK_SHIFTS, SEED_WORK_SCHEDULES } from '../../db/workforceSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEYS = {
  SHIFTS: 'tgg_work_shifts_v1',
  SCHEDULES: 'tgg_work_schedules_v1',
};

class WorkScheduleService {
  private shifts: WorkShift[] = [];
  private schedules: WorkSchedule[] = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const storedShifts = localStorage.getItem(STORAGE_KEYS.SHIFTS);
      this.shifts = storedShifts ? JSON.parse(storedShifts) : [...SEED_WORK_SHIFTS];

      const storedSchedules = localStorage.getItem(STORAGE_KEYS.SCHEDULES);
      this.schedules = storedSchedules ? JSON.parse(storedSchedules) : [...SEED_WORK_SCHEDULES];
    } catch {
      this.shifts = [...SEED_WORK_SHIFTS];
      this.schedules = [...SEED_WORK_SCHEDULES];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SHIFTS, JSON.stringify(this.shifts));
      localStorage.setItem(STORAGE_KEYS.SCHEDULES, JSON.stringify(this.schedules));
    } catch (err) {
      console.error('Failed to save workforce shifts and schedules:', err);
    }
  }

  // =========================================================================
  // SHIFT MANAGEMENT
  // =========================================================================

  public getShifts(organizationId = 'org_the_great_garden'): WorkShift[] {
    return this.shifts.filter((s) => s.organizationId === organizationId);
  }

  public getShiftById(shiftId: string): WorkShift | undefined {
    return this.shifts.find((s) => s.id === shiftId);
  }

  public createShift(
    payload: Omit<WorkShift, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): WorkShift {
    const newShift: WorkShift = {
      ...payload,
      id: `shift_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.shifts.push(newShift);
    this.saveState();

    auditService.log({
      organizationId: newShift.organizationId,
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SHIFT_CREATED' as any,
      entityType: 'WorkShift',
      entityId: newShift.id,
      entityName: newShift.name,
      changesSummary: `Created work shift "${newShift.name}" (${newShift.startTime} - ${newShift.endTime})`,
      status: 'SUCCESS',
    });

    return newShift;
  }

  public updateShift(
    shiftId: string,
    updates: Partial<WorkShift>,
    session?: UserSession | null
  ): WorkShift {
    const index = this.shifts.findIndex((s) => s.id === shiftId);
    if (index === -1) {
      throw new Error(`Shift ${shiftId} not found`);
    }

    const updated: WorkShift = {
      ...this.shifts[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.shifts[index] = updated;
    this.saveState();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SHIFT_UPDATED' as any,
      entityType: 'WorkShift',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated work shift "${updated.name}"`,
      status: 'SUCCESS',
    });

    return updated;
  }

  // =========================================================================
  // SCHEDULE MANAGEMENT & RESOLUTION
  // =========================================================================

  public getSchedules(organizationId = 'org_the_great_garden', campusId?: string): WorkSchedule[] {
    return this.schedules.filter(
      (s) => s.organizationId === organizationId && (!campusId || s.campusId === campusId)
    );
  }

  public createSchedule(
    payload: Omit<WorkSchedule, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): WorkSchedule {
    const newSchedule: WorkSchedule = {
      ...payload,
      id: `sched_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.schedules.push(newSchedule);
    this.saveState();

    auditService.log({
      organizationId: newSchedule.organizationId,
      campusId: newSchedule.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SCHEDULE_CREATED' as any,
      entityType: 'WorkSchedule',
      entityId: newSchedule.id,
      entityName: newSchedule.name,
      changesSummary: `Assigned work schedule "${newSchedule.name}" (Scope: ${newSchedule.scope})`,
      status: 'SUCCESS',
    });

    return newSchedule;
  }

  /**
   * Resolves the authoritative work schedule and shift for an employee on a given date.
   * Priority hierarchy:
   * 1. Individual Employee Schedule
   * 2. Department Schedule
   * 3. Campus Schedule
   * 4. Organization Default Schedule
   */
  public resolveEmployeeShift(
    employeeId: string,
    departmentId: string,
    campusId: string,
    dateString: string, // YYYY-MM-DD
    staffCategory?: StaffCategory
  ): { schedule: WorkSchedule; shift: WorkShift } {
    const targetDate = new Date(dateString);
    const dayOfWeek = targetDate.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat

    const isEffective = (sched: WorkSchedule): boolean => {
      if (sched.status !== 'ACTIVE') return false;
      if (sched.effectiveFrom && sched.effectiveFrom > dateString) return false;
      if (sched.effectiveTo && sched.effectiveTo < dateString) return false;
      return true;
    };

    // 1. Employee specific
    const empSched = this.schedules.find(
      (s) => s.scope === 'EMPLOYEE' && s.employeeId === employeeId && isEffective(s)
    );
    if (empSched) {
      const shift = this.getShiftById(empSched.shiftId) || this.shifts[0];
      return { schedule: empSched, shift };
    }

    // 2. Department specific
    const deptSched = this.schedules.find(
      (s) => s.scope === 'DEPARTMENT' && s.departmentId === departmentId && isEffective(s)
    );
    if (deptSched) {
      const shift = this.getShiftById(deptSched.shiftId) || this.shifts[0];
      return { schedule: deptSched, shift };
    }

    // 3. Campus specific
    const campusSched = this.schedules.find(
      (s) => s.scope === 'CAMPUS' && s.campusId === campusId && isEffective(s)
    );
    if (campusSched) {
      const shift = this.getShiftById(campusSched.shiftId) || this.shifts[0];
      return { schedule: campusSched, shift };
    }

    // 4. Category-based fallback
    if (staffCategory === 'TEACHING' || staffCategory === 'ACADEMIC_LEADERSHIP') {
      const academicShift = this.shifts.find((s) => s.code === 'SHIFT-TCH-01') || this.shifts[0];
      const defaultAcademicSched: WorkSchedule = {
        id: 'sched_default_faculty',
        organizationId: 'org_the_great_garden',
        campusId,
        name: 'Default Faculty Schedule',
        shiftId: academicShift.id,
        shiftName: academicShift.name,
        workingDays: [1, 2, 3, 4, 5],
        effectiveFrom: '2026-08-01',
        scope: 'ORGANIZATION',
        status: 'ACTIVE',
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-01T00:00:00.000Z',
      };
      return { schedule: defaultAcademicSched, shift: academicShift };
    }

    // 5. Organization default
    const orgSched = this.schedules.find(
      (s) => s.scope === 'ORGANIZATION' && isEffective(s)
    ) || this.schedules[0];

    const fallbackShift = this.getShiftById(orgSched?.shiftId) || this.shifts[0];
    return { schedule: orgSched || this.schedules[0], shift: fallbackShift };
  }

  // =========================================================================
  // DETERMINISTIC ATTENDANCE CALCULATIONS
  // =========================================================================

  private timeToMinutes(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return (hours || 0) * 60 + (minutes || 0);
  }

  /**
   * Deterministically calculates late minutes, early departure minutes,
   * net worked minutes, and overtime minutes for a given shift and recorded times.
   */
  public calculateShiftMetrics(
    shift: WorkShift,
    checkInTime?: string,
    checkOutTime?: string
  ): {
    lateMinutes: number;
    earlyDepartureMinutes: number;
    workedMinutes: number;
    overtimeMinutes: number;
  } {
    if (!checkInTime) {
      return { lateMinutes: 0, earlyDepartureMinutes: 0, workedMinutes: 0, overtimeMinutes: 0 };
    }

    const shiftStart = this.timeToMinutes(shift.startTime);
    const shiftEnd = this.timeToMinutes(shift.endTime);
    const checkIn = this.timeToMinutes(checkInTime);

    // 1. Late arrival calculation (with grace period)
    let lateMinutes = 0;
    if (checkIn > shiftStart) {
      const diff = checkIn - shiftStart;
      if (diff > shift.gracePeriodMinutes) {
        // Exceeded grace period: counts entire lateness from scheduled start
        lateMinutes = diff;
      }
    }

    // 2. Checkout & Worked minutes calculation
    let earlyDepartureMinutes = 0;
    let workedMinutes = 0;
    let overtimeMinutes = 0;

    if (checkOutTime) {
      let checkOut = this.timeToMinutes(checkOutTime);

      // Handle overnight shift check-out crossing midnight
      if (shift.isOvernight && checkOut < checkIn) {
        checkOut += 24 * 60;
      }

      const effectiveShiftEnd = shift.isOvernight && shiftEnd < shiftStart ? shiftEnd + 24 * 60 : shiftEnd;

      // Early departure check
      if (checkOut < effectiveShiftEnd) {
        earlyDepartureMinutes = effectiveShiftEnd - checkOut;
      }

      // Net raw minutes between check-in and check-out
      let rawWorked = checkOut - checkIn;
      if (rawWorked < 0) rawWorked = 0;

      // Deduct break duration if employee worked more than 4 hours (240 mins)
      if (rawWorked > 240 && shift.breakDurationMinutes > 0) {
        workedMinutes = Math.max(0, rawWorked - shift.breakDurationMinutes);
      } else {
        workedMinutes = rawWorked;
      }

      // Overtime calculation
      if (shift.overtimeEligible && workedMinutes > shift.expectedDailyMinutes) {
        overtimeMinutes = workedMinutes - shift.expectedDailyMinutes;
      }
    }

    return {
      lateMinutes,
      earlyDepartureMinutes,
      workedMinutes,
      overtimeMinutes,
    };
  }

  public calculateAttendanceMetrics(
    shift: WorkShift,
    checkInTime?: string,
    checkOutTime?: string
  ): {
    lateMinutes: number;
    earlyDepartureMinutes: number;
    workedMinutes: number;
    overtimeMinutes: number;
  } {
    return this.calculateShiftMetrics(shift, checkInTime, checkOutTime);
  }
}

export const workScheduleService = new WorkScheduleService();

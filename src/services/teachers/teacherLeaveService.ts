/**
 * The Great Garden School OS - Teacher Leave Management Engine (Phase 8B)
 * Multi-tier approval workflows, configurable leave quotas, conflict detection,
 * automatic working days calculation, transactional balance updates, and substitute coverage triggers.
 */

import {
  TeacherLeaveTypeItem,
  TeacherLeaveBalanceItem,
  TeacherLeaveRequestItem,
  LeaveBalanceAdjustment,
  SubstituteCoverageAlert,
  DepartmentCoverageSummary,
  LeaveRequestStatus,
} from '../../types/teacherAttendance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { teacherService } from './teacherService';
import { academicCalendarService } from '../academic/academicCalendarService';
import { attendanceSettingsService } from '../attendance/attendanceSettingsService';
import {
  SEED_TEACHER_LEAVE_TYPES,
  SEED_TEACHER_LEAVE_BALANCES,
  SEED_TEACHER_LEAVE_REQUESTS,
  SEED_SUBSTITUTE_COVERAGE_ALERTS,
} from '../../db/teacherAttendanceSeeds';

const STORAGE_KEYS = {
  LEAVE_TYPES: 'tgg_teacher_leave_types_v1',
  LEAVE_BALANCES: 'tgg_teacher_leave_balances_v1',
  LEAVE_REQUESTS: 'tgg_teacher_leave_requests_v1',
  SUBSTITUTE_ALERTS: 'tgg_teacher_substitute_alerts_v1',
  ADJUSTMENTS: 'tgg_teacher_balance_adjustments_v1',
};

export class TeacherLeaveService {
  private static instance: TeacherLeaveService;
  private leaveTypes: TeacherLeaveTypeItem[] = [];
  private balances: TeacherLeaveBalanceItem[] = [];
  private requests: TeacherLeaveRequestItem[] = [];
  private substituteAlerts: SubstituteCoverageAlert[] = [];
  private adjustments: LeaveBalanceAdjustment[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): TeacherLeaveService {
    if (!TeacherLeaveService.instance) {
      TeacherLeaveService.instance = new TeacherLeaveService();
    }
    return TeacherLeaveService.instance;
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.leaveTypes = [...SEED_TEACHER_LEAVE_TYPES];
      this.balances = [...SEED_TEACHER_LEAVE_BALANCES];
      this.requests = [...SEED_TEACHER_LEAVE_REQUESTS];
      this.substituteAlerts = [...SEED_SUBSTITUTE_COVERAGE_ALERTS];
      this.adjustments = [];
      return;
    }
    try {
      const storedTypes = localStorage.getItem(STORAGE_KEYS.LEAVE_TYPES);
      this.leaveTypes = storedTypes ? JSON.parse(storedTypes) : [...SEED_TEACHER_LEAVE_TYPES];

      const storedBalances = localStorage.getItem(STORAGE_KEYS.LEAVE_BALANCES);
      this.balances = storedBalances ? JSON.parse(storedBalances) : [...SEED_TEACHER_LEAVE_BALANCES];

      const storedRequests = localStorage.getItem(STORAGE_KEYS.LEAVE_REQUESTS);
      this.requests = storedRequests ? JSON.parse(storedRequests) : [...SEED_TEACHER_LEAVE_REQUESTS];

      const storedAlerts = localStorage.getItem(STORAGE_KEYS.SUBSTITUTE_ALERTS);
      this.substituteAlerts = storedAlerts ? JSON.parse(storedAlerts) : [...SEED_SUBSTITUTE_COVERAGE_ALERTS];

      const storedAdj = localStorage.getItem(STORAGE_KEYS.ADJUSTMENTS);
      this.adjustments = storedAdj ? JSON.parse(storedAdj) : [];
    } catch {
      this.leaveTypes = [...SEED_TEACHER_LEAVE_TYPES];
      this.balances = [...SEED_TEACHER_LEAVE_BALANCES];
      this.requests = [...SEED_TEACHER_LEAVE_REQUESTS];
      this.substituteAlerts = [...SEED_SUBSTITUTE_COVERAGE_ALERTS];
      this.adjustments = [];
    }
  }

  private saveToStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.notify();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.LEAVE_TYPES, JSON.stringify(this.leaveTypes));
      localStorage.setItem(STORAGE_KEYS.LEAVE_BALANCES, JSON.stringify(this.balances));
      localStorage.setItem(STORAGE_KEYS.LEAVE_REQUESTS, JSON.stringify(this.requests));
      localStorage.setItem(STORAGE_KEYS.SUBSTITUTE_ALERTS, JSON.stringify(this.substituteAlerts));
      localStorage.setItem(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(this.adjustments));
    } catch (err) {
      console.warn('Failed to persist teacher leave data:', err);
    }
    this.notify();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  // =========================================================================
  // LEAVE TYPES CONFIGURATION
  // =========================================================================

  public getLeaveTypes(): TeacherLeaveTypeItem[] {
    return this.leaveTypes;
  }

  public createLeaveType(
    payload: Omit<TeacherLeaveTypeItem, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): TeacherLeaveTypeItem {
    const newType: TeacherLeaveTypeItem = {
      ...payload,
      id: `lt_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.leaveTypes.push(newType);
    this.saveToStorage();

    auditService.log({
      organizationId: newType.organizationId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'LEAVE_TYPE_CREATED' as any,
      entityType: 'TeacherLeaveType',
      entityId: newType.id,
      entityName: newType.name,
      changesSummary: `Created leave policy '${newType.name}' (${newType.annualAllocation} days/yr, Paid: ${newType.isPaid}).`,
      status: 'SUCCESS',
    });

    return newType;
  }

  public updateLeaveType(
    id: string,
    payload: Partial<TeacherLeaveTypeItem>,
    session: UserSession | null
  ): TeacherLeaveTypeItem {
    const index = this.leaveTypes.findIndex((l) => l.id === id);
    if (index === -1) throw new Error('Leave type not found.');

    const updated: TeacherLeaveTypeItem = {
      ...this.leaveTypes[index],
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    this.leaveTypes[index] = updated;
    this.saveToStorage();

    auditService.log({
      organizationId: updated.organizationId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'LEAVE_TYPE_EDITED' as any,
      entityType: 'TeacherLeaveType',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated leave policy details for '${updated.name}'.`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public archiveLeaveType(id: string, session: UserSession | null): void {
    const item = this.leaveTypes.find((l) => l.id === id);
    if (!item) return;

    item.status = 'Inactive';
    item.updatedAt = new Date().toISOString();
    this.saveToStorage();

    auditService.log({
      organizationId: item.organizationId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'LEAVE_TYPE_ARCHIVED' as any,
      entityType: 'TeacherLeaveType',
      entityId: item.id,
      entityName: item.name,
      changesSummary: `Archived leave policy '${item.name}'.`,
      status: 'SUCCESS',
    });
  }

  // =========================================================================
  // LEAVE BALANCES
  // =========================================================================

  public getTeacherBalances(
    teacherId: string,
    academicYearId: string = 'ay_2026_2027'
  ): TeacherLeaveBalanceItem[] {
    const teacher = teacherService.getTeacherById(teacherId);
    if (!teacher) return [];

    return this.leaveTypes
      .filter((lt) => lt.status === 'Active')
      .map((lt) => {
        let record = this.balances.find(
          (b) => b.teacherId === teacherId && b.leaveTypeId === lt.id && b.academicYearId === academicYearId
        );

        if (!record) {
          // Initialize balance
          record = {
            id: `bal_${teacherId}_${lt.code.toLowerCase()}`,
            organizationId: teacher.organizationId,
            campusId: teacher.campusId,
            teacherId: teacher.id,
            teacherName: teacher.fullName,
            employeeId: teacher.employeeId,
            departmentName: teacher.departmentName,
            academicYearId,
            leaveTypeId: lt.id,
            leaveTypeName: lt.name,
            leaveTypeCode: lt.code,
            allocated: lt.annualAllocation,
            carriedForward: 0,
            adjusted: 0,
            used: 0,
            pending: 0,
            remaining: lt.annualAllocation,
          };
          this.balances.push(record);
          this.saveToStorage();
        }

        // Dynamically compute used & pending from requests
        const teacherApproved = this.requests
          .filter((r) => r.teacherId === teacherId && r.leaveTypeId === lt.id && r.status === 'Approved')
          .reduce((sum, r) => sum + r.totalDays, 0);

        const teacherPending = this.requests
          .filter(
            (r) =>
              r.teacherId === teacherId &&
              r.leaveTypeId === lt.id &&
              ['Submitted', 'Under Review'].includes(r.status)
          )
          .reduce((sum, r) => sum + r.totalDays, 0);

        const totalAvailable = (record.allocated || lt.annualAllocation) + (record.carriedForward || 0) + (record.adjusted || 0);
        const reserveDeduction = lt.reservePendingBalance ? teacherPending : 0;
        const remaining = Math.max(0, totalAvailable - teacherApproved - reserveDeduction);

        return {
          ...record,
          used: teacherApproved,
          pending: teacherPending,
          remaining,
        };
      });
  }

  public getBalancesForTeacher(
    teacherId: string,
    academicYearId: string = 'ay_2026_2027',
    session?: UserSession | null
  ): TeacherLeaveBalanceItem[] {
    return this.getTeacherBalances(teacherId, academicYearId);
  }

  public getAllBalances(
    campusId: string = 'campus_tgg_main',
    academicYearId: string = 'ay_2026_2027',
    departmentId?: string
  ): TeacherLeaveBalanceItem[] {
    const teachers = teacherService.getTeachers({ page: 1, pageSize: 200 }).teachers;
    const filteredTeachers = teachers.filter((t) => {
      if (campusId && campusId !== 'all' && t.campusId !== campusId) return false;
      if (departmentId && departmentId !== 'all' && t.departmentId !== departmentId) return false;
      return t.employmentStatus !== 'Inactive';
    });

    const result: TeacherLeaveBalanceItem[] = [];
    filteredTeachers.forEach((t) => {
      const bList = this.getTeacherBalances(t.id, academicYearId);
      result.push(...bList);
    });

    return result;
  }

  public adjustBalance(
    payload: {
      teacherId: string;
      leaveTypeId: string;
      academicYearId: string;
      newAllocated: number;
      newCarriedForward: number;
      adjustmentAmount: number;
      reason: string;
    },
    session: UserSession | null
  ): TeacherLeaveBalanceItem {
    const teacher = teacherService.getTeacherById(payload.teacherId);
    if (!teacher) throw new Error('Teacher not found.');

    const lt = this.leaveTypes.find((l) => l.id === payload.leaveTypeId);
    if (!lt) throw new Error('Leave type not found.');

    let record = this.balances.find(
      (b) =>
        b.teacherId === payload.teacherId &&
        b.leaveTypeId === payload.leaveTypeId &&
        b.academicYearId === payload.academicYearId
    );

    const oldBalance = record ? record.remaining : lt.annualAllocation;

    if (!record) {
      record = {
        id: `bal_${teacher.id}_${lt.code.toLowerCase()}`,
        organizationId: teacher.organizationId,
        campusId: teacher.campusId,
        teacherId: teacher.id,
        teacherName: teacher.fullName,
        employeeId: teacher.employeeId,
        departmentName: teacher.departmentName,
        academicYearId: payload.academicYearId,
        leaveTypeId: lt.id,
        leaveTypeName: lt.name,
        leaveTypeCode: lt.code,
        allocated: payload.newAllocated,
        carriedForward: payload.newCarriedForward,
        adjusted: payload.adjustmentAmount,
        used: 0,
        pending: 0,
        remaining: payload.newAllocated + payload.newCarriedForward + payload.adjustmentAmount,
        lastAdjustedAt: new Date().toISOString(),
        lastAdjustedBy: session?.fullName || 'School Administrator',
        lastAdjustmentReason: payload.reason,
      };
      this.balances.push(record);
    } else {
      record.allocated = payload.newAllocated;
      record.carriedForward = payload.newCarriedForward;
      record.adjusted = payload.adjustmentAmount;
      record.remaining =
        payload.newAllocated + payload.newCarriedForward + payload.adjustmentAmount - record.used - record.pending;
      record.lastAdjustedAt = new Date().toISOString();
      record.lastAdjustedBy = session?.fullName || 'School Administrator';
      record.lastAdjustmentReason = payload.reason;
    }

    const adjustmentRecord: LeaveBalanceAdjustment = {
      id: `adj_${Date.now()}`,
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      leaveTypeId: lt.id,
      leaveTypeName: lt.name,
      academicYearId: payload.academicYearId,
      oldBalance,
      newBalance: record.remaining,
      adjustmentAmount: payload.adjustmentAmount,
      reason: payload.reason,
      changedById: session?.userId || 'usr_admin_01',
      changedByName: session?.fullName || 'School Administrator',
      changedByRole: session?.activeRole || 'school_admin',
      timestamp: new Date().toISOString(),
    };

    this.adjustments.unshift(adjustmentRecord);
    this.saveToStorage();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'LEAVE_BALANCE_ADJUSTED' as any,
      entityType: 'TeacherLeaveBalance',
      entityId: record.id,
      entityName: `${teacher.fullName} - ${lt.name}`,
      changesSummary: `Adjusted leave balance from ${oldBalance} to ${record.remaining} days. Reason: ${payload.reason}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Leave Balance Adjusted: ${lt.name}`,
      message: `Your ${lt.name} balance was adjusted by Administration to ${record.remaining} days (${payload.reason}).`,
      priority: 'normal',
      category: 'attendance',
      campusId: teacher.campusId,
      recipientId: teacher.id,
    });

    return record;
  }

  // =========================================================================
  // WORKING DAYS & CONFLICT CALCULATIONS
  // =========================================================================

  public calculateLeaveWorkingDays(
    startDate: string,
    endDate: string,
    halfDayOption: 'none' | 'first_half' | 'second_half' = 'none',
    campusId: string = 'campus_tgg_main'
  ): { totalCalendarDays: number; workingDays: number; holidayDays: number; weekendDays: number } {
    if (halfDayOption !== 'none' && startDate === endDate) {
      return { totalCalendarDays: 1, workingDays: 0.5, holidayDays: 0, weekendDays: 0 };
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    let workingDays = 0;
    let weekendDays = 0;
    let holidayDays = 0;
    let totalCalendarDays = 0;

    const curr = new Date(start);
    while (curr <= end) {
      totalCalendarDays++;
      const dateStr = curr.toISOString().split('T')[0];
      const dow = curr.getDay(); // 0 = Sun, 6 = Sat

      if (dow === 0 || dow === 6) {
        weekendDays++;
      } else {
        // Check academic holidays
        const holidays = academicCalendarService.getHolidays('org_the_great_garden');
        const isHol = holidays.some((h) => {
          const s = new Date(h.startDate).getTime();
          const e = new Date(h.endDate).getTime();
          const t = new Date(dateStr).getTime();
          return t >= s && t <= e;
        });

        if (isHol) {
          holidayDays++;
        } else {
          workingDays++;
        }
      }
      curr.setDate(curr.getDate() + 1);
    }

    if (halfDayOption !== 'none') {
      workingDays = Math.max(0.5, workingDays - 0.5);
    }

    return { totalCalendarDays, workingDays, holidayDays, weekendDays };
  }

  public checkLeaveConflicts(
    teacherId: string,
    startDate: string,
    endDate: string,
    leaveTypeId: string,
    halfDayOption: 'none' | 'first_half' | 'second_half' = 'none',
    excludeRequestId?: string
  ): { hasConflict: boolean; warnings: string[]; errors: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    const teacher = teacherService.getTeacherById(teacherId);
    if (!teacher) {
      errors.push('Faculty member record not found.');
      return { hasConflict: true, warnings, errors };
    }

    const lt = this.leaveTypes.find((l) => l.id === leaveTypeId);
    if (!lt) {
      errors.push('Leave type configuration not found.');
      return { hasConflict: true, warnings, errors };
    }

    const { workingDays } = this.calculateLeaveWorkingDays(startDate, endDate, halfDayOption, teacher.campusId);

    if (workingDays <= 0) {
      warnings.push('Selected leave date range contains 0 scheduled instructional working days (all weekends or institutional holidays).');
    }

    // Overlap check
    const overlaps = this.requests.filter(
      (r) =>
        r.teacherId === teacherId &&
        r.id !== excludeRequestId &&
        ['Draft', 'Submitted', 'Under Review', 'Approved'].includes(r.status) &&
        r.startDate <= endDate &&
        r.endDate >= startDate
    );

    if (overlaps.length > 0) {
      errors.push(`Date conflict: An existing leave request (${overlaps[0].leaveTypeName}, ${overlaps[0].startDate} to ${overlaps[0].endDate}) overlaps with the requested range.`);
    }

    // Max consecutive days check
    if (lt.maxConsecutiveDays && workingDays > lt.maxConsecutiveDays) {
      warnings.push(`Notice: This application exceeds standard maximum consecutive limit (${lt.maxConsecutiveDays} days for ${lt.name}). Special administrative board review required.`);
    }

    // Balances check
    const balances = this.getTeacherBalances(teacherId);
    const bal = balances.find((b) => b.leaveTypeId === leaveTypeId);
    if (bal && bal.remaining < workingDays && !lt.negativeBalanceAllowed) {
      errors.push(`Insufficient balance: You have ${bal.remaining} days remaining for ${lt.name}, but requested ${workingDays} days.`);
    }

    // Department concurrent absence warning
    const otherDeptRequests = this.requests.filter(
      (r) =>
        r.departmentId === teacher.departmentId &&
        r.teacherId !== teacherId &&
        ['Approved', 'Submitted'].includes(r.status) &&
        r.startDate <= endDate &&
        r.endDate >= startDate
    );

    if (otherDeptRequests.length >= 2) {
      warnings.push(`Staffing Alert: ${otherDeptRequests.length} other faculty members in ${teacher.departmentName} have scheduled absences during this interval. Coverage may be constrained.`);
    }

    return {
      hasConflict: errors.length > 0,
      warnings,
      errors,
    };
  }

  // =========================================================================
  // LEAVE REQUESTS SUBMISSION & REVIEW
  // =========================================================================

  public getRequests(
    filters?: {
      campusId?: string;
      departmentId?: string;
      teacherId?: string;
      status?: string;
      leaveTypeId?: string;
    },
    session?: UserSession | null
  ): TeacherLeaveRequestItem[] {
    let list = [...this.requests];

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((r) => r.campusId === filters.campusId);
    }
    if (filters?.departmentId && filters.departmentId !== 'all') {
      list = list.filter((r) => r.departmentId === filters.departmentId);
    }
    if (filters?.teacherId) {
      list = list.filter((r) => r.teacherId === filters.teacherId);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter((r) => r.status === filters.status);
    }
    if (filters?.leaveTypeId && filters.leaveTypeId !== 'all') {
      list = list.filter((r) => r.leaveTypeId === filters.leaveTypeId);
    }

    return list.sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }

  public submitLeaveRequest(
    payload: {
      teacherId: string;
      leaveTypeId: string;
      startDate: string;
      endDate: string;
      halfDayOption?: 'none' | 'first_half' | 'second_half';
      reason: string;
      emergencyContact?: { name: string; phone: string; relation: string };
      attachmentName?: string;
      attachmentUrl?: string;
    },
    session: UserSession | null
  ): TeacherLeaveRequestItem {
    const teacher = teacherService.getTeacherById(payload.teacherId);
    if (!teacher) throw new Error('Faculty member not found.');

    const lt = this.leaveTypes.find((l) => l.id === payload.leaveTypeId);
    if (!lt) throw new Error('Leave type not found.');

    const halfDayOption = payload.halfDayOption || 'none';
    const conflictCheck = this.checkLeaveConflicts(
      payload.teacherId,
      payload.startDate,
      payload.endDate,
      payload.leaveTypeId,
      halfDayOption
    );

    if (conflictCheck.hasConflict) {
      throw new Error(conflictCheck.errors.join(' '));
    }

    const { workingDays, totalCalendarDays } = this.calculateLeaveWorkingDays(
      payload.startDate,
      payload.endDate,
      halfDayOption,
      teacher.campusId
    );

    const newRequest: TeacherLeaveRequestItem = {
      id: `lvr_${Date.now()}`,
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      academicYearId: 'ay_2026_2027',
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      employeeId: teacher.employeeId,
      departmentId: teacher.departmentId,
      departmentName: teacher.departmentName,
      designationName: teacher.designationName,
      leaveTypeId: lt.id,
      leaveTypeName: lt.name,
      leaveTypeCode: lt.code,
      isPaid: lt.isPaid,
      startDate: payload.startDate,
      endDate: payload.endDate,
      halfDayOption,
      totalDays: workingDays,
      workingDaysCount: workingDays,
      reason: payload.reason,
      emergencyContact: payload.emergencyContact,
      attachmentName: payload.attachmentName,
      attachmentUrl: payload.attachmentUrl,
      status: lt.requiresApproval ? 'Submitted' : 'Approved',
      appliedAt: new Date().toISOString(),
      approvalHierarchy: [
        {
          step: 1,
          roleRequired: 'school_admin',
          action: lt.requiresApproval ? 'pending' : 'approved',
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.requests.unshift(newRequest);
    this.saveToStorage();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || teacher.id,
      actorName: session?.fullName || teacher.fullName,
      actorEmail: session?.email || teacher.email,
      actorRole: session?.activeRole || 'teacher',
      action: 'LEAVE_REQUEST_SUBMITTED' as any,
      entityType: 'TeacherLeaveRequest',
      entityId: newRequest.id,
      entityName: `${newRequest.leaveTypeName} (${newRequest.totalDays} days)`,
      changesSummary: `Submitted ${newRequest.totalDays}-day ${newRequest.leaveTypeName} application for ${teacher.fullName}. Reason: ${payload.reason}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Faculty Leave Application: ${teacher.fullName}`,
      message: `${teacher.fullName} submitted a ${newRequest.totalDays}-day ${newRequest.leaveTypeName} request (${payload.startDate} to ${payload.endDate}).`,
      priority: 'high',
      category: 'attendance',
      campusId: teacher.campusId,
    });

    return newRequest;
  }

  public cancelLeaveRequest(requestId: string, session: UserSession | null): TeacherLeaveRequestItem {
    const index = this.requests.findIndex((r) => r.id === requestId);
    if (index === -1) throw new Error('Leave request not found.');

    const req = this.requests[index];

    // Security: only applicant or admin can cancel
    if (session && session.activeRole === 'teacher' && session.userId !== req.teacherId) {
      throw new Error('Unauthorized: You can only cancel your own leave requests.');
    }

    req.status = 'Cancelled';
    req.updatedAt = new Date().toISOString();
    this.saveToStorage();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || req.teacherId,
      actorName: session?.fullName || req.teacherName,
      actorEmail: session?.email || 'user@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'LEAVE_REQUEST_CANCELLED' as any,
      entityType: 'TeacherLeaveRequest',
      entityId: req.id,
      entityName: `${req.leaveTypeName} (${req.teacherName})`,
      changesSummary: `Cancelled leave application #${req.id}.`,
      status: 'SUCCESS',
    });

    return req;
  }

  public reviewLeaveRequest(
    requestId: string,
    action: 'approve' | 'reject',
    reviewNotes: string,
    session: UserSession | null
  ): TeacherLeaveRequestItem {
    const index = this.requests.findIndex((r) => r.id === requestId);
    if (index === -1) throw new Error('Leave request not found.');

    const req = this.requests[index];

    // Idempotency check
    if (['Approved', 'Rejected', 'Cancelled'].includes(req.status)) {
      throw new Error(`Cannot review request: Application is already marked as ${req.status}.`);
    }

    // Rule: Teacher cannot approve own leave
    if (session && session.userId === req.teacherId && session.activeRole === 'teacher') {
      throw new Error('Unauthorized: Faculty members cannot authorize their own leave requests.');
    }

    req.reviewedById = session?.userId || 'usr_admin_01';
    req.reviewedByName = session?.fullName || 'School Administrator';
    req.reviewedByRole = session?.activeRole || 'school_admin';
    req.reviewedAt = new Date().toISOString();
    req.reviewNotes = reviewNotes;
    req.status = action === 'approve' ? 'Approved' : 'Rejected';
    req.updatedAt = new Date().toISOString();

    if (action === 'approve') {
      // Trigger Substitute Coverage Alert if teacher has classes
      const timetable = teacherService.getTeacherTimetable(req.teacherId);
      if (timetable.length > 0) {
        const newAlert: SubstituteCoverageAlert = {
          id: `sub_cov_${Date.now()}`,
          organizationId: req.organizationId,
          campusId: req.campusId,
          academicYearId: req.academicYearId,
          leaveRequestId: req.id,
          teacherId: req.teacherId,
          teacherName: req.teacherName,
          departmentId: req.departmentId,
          departmentName: req.departmentName,
          date: req.startDate,
          dayOfWeek: new Date(req.startDate).toLocaleDateString('en-US', { weekday: 'long' }),
          impactedClasses: timetable.map((t) => ({
            timetablePeriodId: t.id,
            periodNumber: t.periodNumber,
            periodName: t.periodName,
            startTime: t.startTime,
            endTime: t.endTime,
            classSectionId: t.classSectionId,
            classSectionName: t.classSectionName,
            gradeLevel: 'Grade 10',
            subjectId: t.subjectId,
            subjectName: t.subjectName,
            subjectCode: 'CLS-101',
            roomNumber: t.roomNumber,
            status: 'Coverage Required',
          })),
          totalImpactedPeriods: timetable.length,
          status: 'Unassigned',
          createdAt: new Date().toISOString(),
          notes: `Substitute coverage automatically triggered for approved ${req.leaveTypeName} (${req.startDate} to ${req.endDate}).`,
        };
        this.substituteAlerts.unshift(newAlert);
        req.coverageAlertCreated = true;
      }
    }

    this.saveToStorage();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: (action === 'approve' ? 'LEAVE_REQUEST_APPROVED' : 'LEAVE_REQUEST_REJECTED') as any,
      entityType: 'TeacherLeaveRequest',
      entityId: req.id,
      entityName: `${req.leaveTypeName} - ${req.teacherName}`,
      changesSummary: `${action.toUpperCase()} leave request #${req.id} for ${req.teacherName} (${req.totalDays} days). Notes: ${reviewNotes}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Leave Application ${action === 'approve' ? 'Approved' : 'Rejected'}`,
      message: `Your ${req.leaveTypeName} application (${req.startDate} to ${req.endDate}) was ${action}d by ${session?.fullName || 'Administration'}. Notes: ${reviewNotes || 'None'}.`,
      priority: 'high',
      category: 'attendance',
      campusId: req.campusId,
      recipientId: req.teacherId,
    });

    return req;
  }

  // =========================================================================
  // DEPARTMENT STAFFING COVERAGE
  // =========================================================================

  public getDepartmentCoverage(
    campusId: string = 'campus_tgg_main',
    date: string = new Date().toISOString().split('T')[0],
    session?: UserSession | null
  ): DepartmentCoverageSummary[] {
    const departments = teacherService.getDepartments();
    const teachers = teacherService.getTeachers({ page: 1, pageSize: 200 }, session).teachers;

    return departments.map((d) => {
      const deptTeachers = teachers.filter(
        (t) => t.departmentId === d.id && (campusId === 'all' || t.campusId === campusId) && t.employmentStatus !== 'Inactive'
      );

      const onLeaveCount = this.requests.filter(
        (r) =>
          r.departmentId === d.id &&
          r.status === 'Approved' &&
          r.startDate <= date &&
          r.endDate >= date
      ).length;

      const total = deptTeachers.length;
      const available = Math.max(0, total - onLeaveCount);
      const coveragePercentage = total > 0 ? Math.round((available / total) * 100) : 100;

      return {
        departmentId: d.id,
        departmentName: d.name,
        departmentCode: d.code,
        campusId,
        totalTeachers: total,
        activeTeachers: total,
        teachersOnLeave: onLeaveCount,
        availableTeachers: available,
        coveragePercentage,
        criticalCoverageAlert: coveragePercentage < 70,
      };
    });
  }

  // =========================================================================
  // SUBSTITUTE COVERAGE ALERTS
  // =========================================================================

  public getSubstituteAlerts(
    campusId?: string,
    status?: string,
    session?: UserSession | null
  ): SubstituteCoverageAlert[] {
    let list = [...this.substituteAlerts];
    if (campusId && campusId !== 'all') {
      list = list.filter((a) => a.campusId === campusId);
    }
    if (status && status !== 'all') {
      list = list.filter((a) => a.status === status);
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public addSubstituteAlert(alert: SubstituteCoverageAlert): void {
    this.substituteAlerts.unshift(alert);
    this.saveToStorage();
  }

  public assignSubstitute(
    alertId: string,
    timetablePeriodId: string,
    substituteTeacherId: string,
    substituteTeacherName: string,
    session: UserSession | null
  ): SubstituteCoverageAlert {
    const alertIndex = this.substituteAlerts.findIndex((a) => a.id === alertId);
    if (alertIndex === -1) throw new Error('Substitute alert not found.');

    const alert = this.substituteAlerts[alertIndex];
    const impactedClass = alert.impactedClasses.find((c) => c.timetablePeriodId === timetablePeriodId);
    if (!impactedClass) throw new Error('Impacted class period not found in alert.');

    impactedClass.assignedSubstituteTeacherId = substituteTeacherId;
    impactedClass.assignedSubstituteTeacherName = substituteTeacherName;
    impactedClass.status = 'Assigned';

    const allAssigned = alert.impactedClasses.every((c) => c.status === 'Assigned');
    alert.status = allAssigned ? 'Fully Covered' : 'Partially Covered';

    this.saveToStorage();

    auditService.log({
      organizationId: alert.organizationId,
      campusId: alert.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SUBSTITUTE_COVERAGE_ALERT_CREATED' as any,
      entityType: 'SubstituteCoverageAlert',
      entityId: alert.id,
      entityName: `Substitute for ${alert.teacherName}`,
      changesSummary: `Assigned ${substituteTeacherName} as substitute for ${impactedClass.classSectionName} (${impactedClass.subjectName}) Period ${impactedClass.periodNumber}.`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Substitute Assignment: ${impactedClass.classSectionName}`,
      message: `You have been allocated as substitute instructor for ${impactedClass.classSectionName} (${impactedClass.subjectName}) on ${alert.date}.`,
      priority: 'high',
      category: 'academic',
      campusId: alert.campusId,
      recipientId: substituteTeacherId,
    });

    return alert;
  }

  // =========================================================================
  // EXPORTS
  // =========================================================================

  public exportLeaveRequestsToCsv(filters?: any): string {
    const list = this.getRequests(filters);
    const headers = [
      'Request ID',
      'Employee ID',
      'Teacher Name',
      'Department',
      'Leave Type',
      'Paid Status',
      'Start Date',
      'End Date',
      'Days',
      'Status',
      'Reason',
      'Reviewed By',
    ];

    const rows = list.map((r) => [
      `"${r.id}"`,
      `"${r.employeeId}"`,
      `"${r.teacherName}"`,
      `"${r.departmentName}"`,
      `"${r.leaveTypeName}"`,
      `"${r.isPaid ? 'PAID' : 'UNPAID'}"`,
      `"${r.startDate}"`,
      `"${r.endDate}"`,
      `"${r.totalDays}"`,
      `"${r.status}"`,
      `"${r.reason.replace(/"/g, '""')}"`,
      `"${r.reviewedByName || ''}"`,
    ]);

    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }

  public exportBalancesToCsv(campusId: string = 'campus_tgg_main'): string {
    const list = this.getAllBalances(campusId);
    const headers = [
      'Employee ID',
      'Teacher Name',
      'Department',
      'Leave Type',
      'Allocated',
      'Carried Forward',
      'Adjusted',
      'Used',
      'Pending',
      'Remaining',
    ];

    const rows = list.map((b) => [
      `"${b.employeeId}"`,
      `"${b.teacherName}"`,
      `"${b.departmentName}"`,
      `"${b.leaveTypeName}"`,
      `"${b.allocated}"`,
      `"${b.carriedForward}"`,
      `"${b.adjusted}"`,
      `"${b.used}"`,
      `"${b.pending}"`,
      `"${b.remaining}"`,
    ]);

    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }
}

export const teacherLeaveService = TeacherLeaveService.getInstance();

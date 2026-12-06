/**
 * The Great Garden School OS - Phase 15B Workforce Leave Service
 * Authoritative, multi-tenant leave management engine for all workforce categories.
 * Features ledger-based balances, multi-tier policies, conflict detection,
 * approval workflows, and automated substitute coverage triggers for instructional faculty.
 */

import {
  WorkforceLeaveType,
  WorkforceLeavePolicy,
  WorkforceLeaveBalance,
  WorkforceLeaveAdjustment,
  WorkforceLeaveRequest,
  WorkforceLeaveStatus,
} from '../../types/workforceOperations';
import {
  SEED_WORKFORCE_LEAVE_TYPES,
  SEED_WORKFORCE_LEAVE_POLICIES,
  SEED_WORKFORCE_LEAVE_BALANCES,
  SEED_WORKFORCE_LEAVE_REQUESTS,
} from '../../db/workforceSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { academicCalendarService } from '../academic/academicCalendarService';
import { teacherAttendanceService } from '../teachers/teacherAttendanceService';
import { teacherLeaveService } from '../teachers/teacherLeaveService';
import { TeacherTimetableService } from '../timetable/teacherTimetableService';
import { SubstituteCoverageAlert } from '../../types/teacherAttendance';

const STORAGE_KEYS = {
  LEAVE_TYPES: 'tgg_workforce_leave_types_v1',
  LEAVE_POLICIES: 'tgg_workforce_leave_policies_v1',
  LEAVE_BALANCES: 'tgg_workforce_leave_balances_v1',
  LEAVE_REQUESTS: 'tgg_workforce_leave_requests_v1',
  ADJUSTMENTS: 'tgg_workforce_leave_adjustments_v1',
};

class WorkforceLeaveService {
  private leaveTypes: WorkforceLeaveType[] = [];
  private leavePolicies: WorkforceLeavePolicy[] = [];
  private balances: WorkforceLeaveBalance[] = [];
  private requests: WorkforceLeaveRequest[] = [];
  private adjustments: WorkforceLeaveAdjustment[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  private loadState(): void {
    if (typeof localStorage === 'undefined') {
      this.leaveTypes = [...SEED_WORKFORCE_LEAVE_TYPES];
      this.leavePolicies = [...SEED_WORKFORCE_LEAVE_POLICIES];
      this.balances = [...SEED_WORKFORCE_LEAVE_BALANCES];
      this.requests = [...SEED_WORKFORCE_LEAVE_REQUESTS];
      this.adjustments = [];
      return;
    }
    try {
      const storedTypes = localStorage.getItem(STORAGE_KEYS.LEAVE_TYPES);
      this.leaveTypes = storedTypes ? JSON.parse(storedTypes) : [...SEED_WORKFORCE_LEAVE_TYPES];

      const storedPolicies = localStorage.getItem(STORAGE_KEYS.LEAVE_POLICIES);
      this.leavePolicies = storedPolicies
        ? JSON.parse(storedPolicies)
        : [...SEED_WORKFORCE_LEAVE_POLICIES];

      const storedBalances = localStorage.getItem(STORAGE_KEYS.LEAVE_BALANCES);
      this.balances = storedBalances
        ? JSON.parse(storedBalances)
        : [...SEED_WORKFORCE_LEAVE_BALANCES];

      const storedRequests = localStorage.getItem(STORAGE_KEYS.LEAVE_REQUESTS);
      this.requests = storedRequests
        ? JSON.parse(storedRequests)
        : [...SEED_WORKFORCE_LEAVE_REQUESTS];

      const storedAdj = localStorage.getItem(STORAGE_KEYS.ADJUSTMENTS);
      this.adjustments = storedAdj ? JSON.parse(storedAdj) : [];
    } catch {
      this.leaveTypes = [...SEED_WORKFORCE_LEAVE_TYPES];
      this.leavePolicies = [...SEED_WORKFORCE_LEAVE_POLICIES];
      this.balances = [...SEED_WORKFORCE_LEAVE_BALANCES];
      this.requests = [...SEED_WORKFORCE_LEAVE_REQUESTS];
      this.adjustments = [];
    }
  }

  private saveState(): void {
    if (typeof localStorage === 'undefined') {
      this.notify();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.LEAVE_TYPES, JSON.stringify(this.leaveTypes));
      localStorage.setItem(STORAGE_KEYS.LEAVE_POLICIES, JSON.stringify(this.leavePolicies));
      localStorage.setItem(STORAGE_KEYS.LEAVE_BALANCES, JSON.stringify(this.balances));
      localStorage.setItem(STORAGE_KEYS.LEAVE_REQUESTS, JSON.stringify(this.requests));
      localStorage.setItem(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(this.adjustments));
      this.notify();
    } catch (err) {
      console.error('Failed to save workforce leave state:', err);
    }
  }

  // =========================================================================
  // LEAVE TYPES & POLICIES
  // =========================================================================

  public getLeaveTypes(organizationId = 'org_the_great_garden'): WorkforceLeaveType[] {
    return this.leaveTypes.filter((t) => t.organizationId === organizationId);
  }

  public getLeaveTypeById(id: string): WorkforceLeaveType | undefined {
    return this.leaveTypes.find((t) => t.id === id);
  }

  public getLeavePolicies(organizationId = 'org_the_great_garden'): WorkforceLeavePolicy[] {
    return this.leavePolicies.filter((p) => p.organizationId === organizationId);
  }

  // =========================================================================
  // LEAVE BALANCES (LEDGER MODEL)
  // =========================================================================

  public getBalances(organizationId = 'org_the_great_garden', campusId?: string): WorkforceLeaveBalance[] {
    return this.balances.filter(
      (b) => b.organizationId === organizationId && (!campusId || b.campusId === campusId)
    );
  }

  public getBalancesForEmployee(
    employeeId: string,
    leavePeriodYear = '2026-2027'
  ): WorkforceLeaveBalance[] {
    return this.balances.filter(
      (b) => b.employeeId === employeeId && b.leavePeriodYear === leavePeriodYear
    );
  }

  public getOrCreateBalance(
    employeeId: string,
    employeeCode: string,
    employeeName: string,
    departmentName: string,
    leaveTypeId: string,
    campusId = 'campus_tgg_main',
    organizationId = 'org_the_great_garden',
    leavePeriodYear = '2026-2027'
  ): WorkforceLeaveBalance {
    let bal = this.balances.find(
      (b) =>
        b.employeeId === employeeId &&
        b.leaveTypeId === leaveTypeId &&
        b.leavePeriodYear === leavePeriodYear
    );

    if (!bal) {
      const leaveType = this.getLeaveTypeById(leaveTypeId);
      const alloc = leaveType?.annualAllocation || 0;
      bal = {
        id: `bal_${employeeId}_${leaveTypeId}_${Date.now()}`,
        organizationId,
        campusId,
        employeeId,
        employeeCode,
        employeeName,
        departmentName,
        leavePeriodYear,
        leaveTypeId,
        leaveTypeName: leaveType?.name || 'Leave',
        leaveTypeCode: leaveType?.code || 'LEAVE',
        opening: alloc,
        accrued: 0,
        used: 0,
        pending: 0,
        adjusted: 0,
        remaining: alloc,
      };
      this.balances.push(bal);
      this.saveState();
    }

    return bal;
  }

  public adjustBalance(
    balanceId: string,
    adjustmentAmount: number,
    reason: string,
    session?: UserSession | null
  ): WorkforceLeaveBalance {
    const index = this.balances.findIndex((b) => b.id === balanceId);
    if (index === -1) {
      throw new Error(`Leave balance record ${balanceId} not found`);
    }

    const current = this.balances[index];
    const oldRemaining = current.remaining;
    const newRemaining = current.remaining + adjustmentAmount;

    current.adjusted += adjustmentAmount;
    current.remaining = newRemaining;
    current.lastAdjustedAt = new Date().toISOString();
    current.lastAdjustedBy = session?.fullName || 'HR Administrator';
    current.lastAdjustmentReason = reason;

    // Log adjustment audit entry
    const adjRecord: WorkforceLeaveAdjustment = {
      id: `adj_${Date.now()}`,
      organizationId: current.organizationId,
      campusId: current.campusId,
      employeeId: current.employeeId,
      employeeName: current.employeeName,
      leaveTypeId: current.leaveTypeId,
      leaveTypeName: current.leaveTypeName,
      leavePeriodYear: current.leavePeriodYear,
      oldRemaining,
      adjustmentAmount,
      newRemaining,
      reason,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'HR Administrator',
      timestamp: new Date().toISOString(),
    };
    this.adjustments.unshift(adjRecord);

    this.saveState();

    auditService.log({
      organizationId: current.organizationId,
      campusId: current.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'LEAVE_BALANCE_ADJUSTED' as any,
      entityType: 'WorkforceLeaveBalance',
      entityId: current.id,
      entityName: `${current.employeeName} - ${current.leaveTypeName}`,
      changesSummary: `Adjusted balance for ${current.employeeName}: ${adjustmentAmount >= 0 ? '+' : ''}${adjustmentAmount} days (${reason}). New remaining: ${newRemaining}`,
      status: 'SUCCESS',
    });

    return current;
  }

  // =========================================================================
  // LEAVE APPLICATION WORKFLOW
  // =========================================================================

  public getRequests(filters?: {
    organizationId?: string;
    campusId?: string;
    employeeId?: string;
    departmentId?: string;
    status?: WorkforceLeaveStatus | 'ALL';
  }): WorkforceLeaveRequest[] {
    let result = [...this.requests];

    if (filters?.organizationId) {
      result = result.filter((r) => r.organizationId === filters.organizationId);
    }
    if (filters?.campusId) {
      result = result.filter((r) => r.campusId === filters.campusId);
    }
    if (filters?.employeeId) {
      result = result.filter((r) => r.employeeId === filters.employeeId);
    }
    if (filters?.departmentId) {
      result = result.filter((r) => r.departmentId === filters.departmentId);
    }
    if (filters?.status && filters.status !== 'ALL') {
      result = result.filter((r) => r.status === filters.status);
    }

    return result.sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
  }

  public getRequestById(id: string): WorkforceLeaveRequest | undefined {
    return this.requests.find((r) => r.id === id);
  }

  /**
   * Calculates actual working days between startDate and endDate,
   * excluding weekends (Sat/Sun) and school calendar holidays.
   */
  public calculateWorkingDays(
    startDateStr: string,
    endDateStr: string,
    halfDayOption: 'none' | 'first_half' | 'second_half' = 'none',
    organizationId = 'org_the_great_garden',
    campusId = 'campus_tgg_main'
  ): { totalDays: number; workingDaysCount: number } {
    if (halfDayOption !== 'none') {
      return { totalDays: 0.5, workingDaysCount: 0.5 };
    }

    const start = new Date(`${startDateStr}T00:00:00.000Z`);
    const end = new Date(`${endDateStr}T00:00:00.000Z`);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return { totalDays: 0, workingDaysCount: 0 };
    }

    // Get holidays from academic calendar
    const holidays = academicCalendarService.getHolidays(organizationId, { campusId });
    const holidayDates = new Set(holidays.map((h) => h.startDate));

    let totalCalendarDays = 0;
    let workingDays = 0;
    const cur = new Date(start);

    while (cur <= end) {
      totalCalendarDays++;
      const dayOfWeek = cur.getUTCDay(); // 0=Sun, 6=Sat
      const dateStr = cur.toISOString().split('T')[0];

      if (dayOfWeek !== 0 && dayOfWeek !== 6 && !holidayDates.has(dateStr)) {
        workingDays++;
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }

    return { totalDays: totalCalendarDays, workingDaysCount: workingDays };
  }

  /**
   * Conflict Detection Engine
   */
  public checkConflicts(
    employeeId: string,
    departmentId: string,
    startDate: string,
    endDate: string,
    excludeRequestId?: string
  ): {
    hasOverlappingLeave: boolean;
    departmentConcurrencyWarning: boolean;
    concurrencyCount: number;
  } {
    // 1. Check if employee already has an active or submitted leave request overlapping these dates
    const existing = this.requests.filter(
      (r) =>
        r.employeeId === employeeId &&
        r.id !== excludeRequestId &&
        ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(r.status) &&
        r.startDate <= endDate &&
        r.endDate >= startDate
    );
    const hasOverlappingLeave = existing.length > 0;

    // 2. Check department staffing concurrency (e.g. how many colleagues in the same dept are already on leave)
    const deptColleaguesOnLeave = this.requests.filter(
      (r) =>
        r.departmentId === departmentId &&
        r.employeeId !== employeeId &&
        r.id !== excludeRequestId &&
        ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(r.status) &&
        r.startDate <= endDate &&
        r.endDate >= startDate
    );

    return {
      hasOverlappingLeave,
      departmentConcurrencyWarning: deptColleaguesOnLeave.length >= 2,
      concurrencyCount: deptColleaguesOnLeave.length,
    };
  }

  public applyLeave(
    payload: {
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
      startDate: string;
      endDate: string;
      halfDayOption?: 'none' | 'first_half' | 'second_half';
      reason: string;
      attachmentName?: string;
      attachmentUrl?: string;
      emergencyContact?: { name: string; phone: string; relation: string };
    },
    session?: UserSession | null
  ): WorkforceLeaveRequest {
    const leaveType = this.getLeaveTypeById(payload.leaveTypeId);
    if (!leaveType) {
      throw new Error(`Leave type ${payload.leaveTypeId} not found`);
    }

    if (payload.endDate < payload.startDate) {
      throw new Error('End date cannot be prior to start date');
    }

    const { totalDays, workingDaysCount } = this.calculateWorkingDays(
      payload.startDate,
      payload.endDate,
      payload.halfDayOption || 'none',
      payload.organizationId,
      payload.campusId
    );

    // Conflict check
    const conflicts = this.checkConflicts(
      payload.employeeId,
      payload.departmentId,
      payload.startDate,
      payload.endDate
    );
    if (conflicts.hasOverlappingLeave) {
      throw new Error('Employee already has an active or pending leave request for the requested dates');
    }

    // Balance check
    const balance = this.getOrCreateBalance(
      payload.employeeId,
      payload.employeeCode,
      payload.employeeName,
      payload.departmentName,
      payload.leaveTypeId,
      payload.campusId,
      payload.organizationId
    );

    if (!leaveType.negativeBalanceAllowed && balance.remaining < totalDays) {
      throw new Error(
        `Insufficient leave balance. Remaining: ${balance.remaining} days, Requested: ${totalDays} days`
      );
    }

    const newRequest: WorkforceLeaveRequest = {
      id: `lvr_${Date.now()}`,
      organizationId: payload.organizationId,
      campusId: payload.campusId,
      employeeId: payload.employeeId,
      employeeCode: payload.employeeCode,
      employeeName: payload.employeeName,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      designationName: payload.designationName,
      isTeachingFaculty: payload.isTeachingFaculty,
      teacherId: payload.teacherId,
      leaveTypeId: leaveType.id,
      leaveTypeName: leaveType.name,
      leaveTypeCode: leaveType.code,
      isPaid: leaveType.isPaid,
      startDate: payload.startDate,
      endDate: payload.endDate,
      halfDayOption: payload.halfDayOption || 'none',
      totalDays,
      workingDaysCount,
      reason: payload.reason,
      attachmentName: payload.attachmentName,
      attachmentUrl: payload.attachmentUrl,
      emergencyContact: payload.emergencyContact,
      status: 'SUBMITTED',
      appliedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Increase pending in balance ledger
    balance.pending += totalDays;

    this.requests.unshift(newRequest);
    this.saveState();

    auditService.log({
      organizationId: newRequest.organizationId,
      campusId: newRequest.campusId,
      actorId: session?.userId || newRequest.employeeId,
      actorName: session?.fullName || newRequest.employeeName,
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'LEAVE_APPLICATION_SUBMITTED' as any,
      entityType: 'WorkforceLeaveRequest',
      entityId: newRequest.id,
      entityName: `${newRequest.employeeName} - ${newRequest.leaveTypeName}`,
      changesSummary: `Submitted leave application for ${newRequest.employeeName} (${newRequest.totalDays} days from ${newRequest.startDate} to ${newRequest.endDate})`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: 'New Leave Application Received',
      message: `${newRequest.employeeName} (${newRequest.departmentName}) submitted a ${newRequest.leaveTypeName} request for ${newRequest.startDate} to ${newRequest.endDate}.`,
      priority: 'normal',
      category: 'attendance',
      campusId: newRequest.campusId,
      recipientId: 'hr_manager',
    });

    return newRequest;
  }

  public reviewLeave(
    requestId: string,
    action: 'approve' | 'reject',
    reviewNotes: string,
    session?: UserSession | null
  ): WorkforceLeaveRequest {
    const req = this.requests.find((r) => r.id === requestId);
    if (!req) {
      throw new Error(`Leave request ${requestId} not found`);
    }

    const previousStatus = req.status;
    req.status = action === 'approve' ? 'APPROVED' : 'REJECTED';
    req.reviewedById = session?.userId || 'usr_admin_01';
    req.reviewedByName = session?.fullName || 'School Administrator';
    req.reviewedByRole = session?.activeRole || 'school_admin';
    req.reviewedAt = new Date().toISOString();
    req.reviewNotes = reviewNotes;
    req.updatedAt = new Date().toISOString();

    // Adjust balance ledger
    const balance = this.getOrCreateBalance(
      req.employeeId,
      req.employeeCode,
      req.employeeName,
      req.departmentName,
      req.leaveTypeId,
      req.campusId,
      req.organizationId
    );

    if (previousStatus === 'SUBMITTED' || previousStatus === 'UNDER_REVIEW') {
      balance.pending = Math.max(0, balance.pending - req.totalDays);
    }

    if (action === 'approve') {
      balance.used += req.totalDays;
      balance.remaining = Math.max(0, balance.remaining - req.totalDays);

      // =====================================================================
      // AUTOMATED SUBSTITUTE COVERAGE ALERT FOR TEACHING FACULTY
      // =====================================================================
      if (req.isTeachingFaculty && req.teacherId) {
        try {
          const timetableService = TeacherTimetableService.getInstance();
          const startDateUtc = new Date(`${req.startDate}T00:00:00.000Z`);
          const weekdayLabel = startDateUtc.toLocaleDateString('en-US', {
            weekday: 'long',
            timeZone: 'UTC',
          });
          const dayName = weekdayLabel.toLowerCase() as any;
          const slots = timetableService.getTeacherSlots(req.teacherId, {
            campusId: req.campusId,
            dayOfWeek: dayName,
          });
          if (slots && slots.length > 0) {
            const subAlert: SubstituteCoverageAlert = {
              id: `sub_cov_${Date.now()}`,
              organizationId: req.organizationId,
              campusId: req.campusId,
              academicYearId: 'ay_2026_2027',
              leaveRequestId: req.id,
              teacherId: req.teacherId,
              teacherName: req.employeeName,
              departmentId: req.departmentId,
              departmentName: req.departmentName,
              date: req.startDate,
              dayOfWeek: weekdayLabel,
              impactedClasses: slots.map((t) => ({
                timetablePeriodId: t.id,
                periodNumber: t.periodOrder || t.periodSequence || 1,
                periodName: t.periodName || `Period ${t.periodOrder || 1}`,
                startTime: t.startTime || '08:30',
                endTime: t.endTime || '09:15',
                classSectionId: t.sectionId,
                classSectionName: t.sectionName,
                gradeLevel: 'Senior School',
                subjectId: t.subjectId,
                subjectName: t.subjectName,
                subjectCode: t.subjectCode || 'TGG-SUB',
                roomNumber: t.roomNumber || 'Room 101',
                status: 'Coverage Required',
              })),
              totalImpactedPeriods: slots.length,
              status: 'Unassigned',
              createdAt: new Date().toISOString(),
              notes: `Automated substitute coverage triggered for approved ${req.leaveTypeName} (${req.startDate} to ${req.endDate}).`,
            };

            teacherLeaveService.addSubstituteAlert(subAlert);
            req.substituteAlertCreated = true;
            req.substituteAlertId = subAlert.id;
          }
        } catch (subErr) {
          console.warn('Could not auto-generate substitute alert:', subErr);
        }
      }
    }

    this.saveState();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: (action === 'approve' ? 'LEAVE_REQUEST_APPROVED' : 'LEAVE_REQUEST_REJECTED') as any,
      entityType: 'WorkforceLeaveRequest',
      entityId: req.id,
      entityName: `${req.employeeName} - ${req.leaveTypeName}`,
      changesSummary: `${action.toUpperCase()} leave request for ${req.employeeName} (${req.totalDays} days). Notes: ${reviewNotes}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Leave Application ${action === 'approve' ? 'Approved' : 'Rejected'}`,
      message: `Your ${req.leaveTypeName} application (${req.startDate} to ${req.endDate}) was ${action}d. Review notes: ${reviewNotes || 'None'}.`,
      priority: 'high',
      category: 'attendance',
      campusId: req.campusId,
      recipientId: req.employeeId,
    });

    return req;
  }
}

export const workforceLeaveService = new WorkforceLeaveService();

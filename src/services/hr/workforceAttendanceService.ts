/**
 * The Great Garden School OS - Phase 15B Authoritative Workforce Attendance Service
 * Multi-tenant, campus-isolated enterprise attendance engine for all workforce categories.
 * 
 * Features:
 * 1. Canonical EmployeeAttendance model unifying all staff & faculty.
 * 2. Deterministic shift-based lateness, early departures, worked hours, and overtime calculations.
 * 3. School calendar & holiday awareness (integrates with academicCalendarService).
 * 4. Self-service and administrative check-in / check-out with client sync IDs.
 * 5. Teacher Attendance Compatibility Layer (bidirectionally harmonized with teacherAttendanceService).
 * 6. Controlled Attendance Corrections workflow.
 * 7. Attendance + Leave Reconciliation Engine (detects absences, check-in on leave, missing checkouts).
 */

import {
  EmployeeAttendance,
  EmployeeAttendanceStatus,
  AttendanceSource,
  AttendanceCorrectionRequest,
  AttendanceReconciliationItem,
  WorkforceCoverageSummary,
  WorkforceAnalyticsSummary,
} from '../../types/workforceOperations';
import { Employee, StaffCategory } from '../../types/employee';
import { employeeService } from './employeeService';
import { workScheduleService } from './workScheduleService';
import { workforceLeaveService } from './workforceLeaveService';
import { academicCalendarService } from '../academic/academicCalendarService';
import { teacherAttendanceService } from '../teachers/teacherAttendanceService';
import { teacherService } from '../teachers/teacherService';
import { TeacherAttendanceStatus } from '../../types/teacherAttendance';
import { SEED_WORKFORCE_ATTENDANCE, SEED_ATTENDANCE_CORRECTIONS, SEED_RECONCILIATION_ITEMS } from '../../db/workforceSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';

const STORAGE_KEYS = {
  ATTENDANCE: 'tgg_workforce_attendance_v1',
  CORRECTIONS: 'tgg_attendance_corrections_v1',
  RECONCILIATIONS: 'tgg_attendance_reconciliations_v1',
};

class WorkforceAttendanceService {
  private records: EmployeeAttendance[] = [];
  private corrections: AttendanceCorrectionRequest[] = [];
  private reconciliations: AttendanceReconciliationItem[] = [];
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
    try {
      const storedRecords = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
      this.records = storedRecords ? JSON.parse(storedRecords) : [...SEED_WORKFORCE_ATTENDANCE];

      const storedCorrections = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      this.corrections = storedCorrections ? JSON.parse(storedCorrections) : [...SEED_ATTENDANCE_CORRECTIONS];

      const storedRecon = localStorage.getItem(STORAGE_KEYS.RECONCILIATIONS);
      this.reconciliations = storedRecon ? JSON.parse(storedRecon) : [...SEED_RECONCILIATION_ITEMS];
    } catch {
      this.records = [...SEED_WORKFORCE_ATTENDANCE];
      this.corrections = [...SEED_ATTENDANCE_CORRECTIONS];
      this.reconciliations = [...SEED_RECONCILIATION_ITEMS];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(this.records));
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(this.corrections));
      localStorage.setItem(STORAGE_KEYS.RECONCILIATIONS, JSON.stringify(this.reconciliations));
      this.notify();
    } catch (err) {
      console.error('Failed to save workforce attendance state:', err);
    }
  }

  // =========================================================================
  // QUERY & REGISTER ACCESS
  // =========================================================================

  public getRecords(filters?: {
    organizationId?: string;
    campusId?: string;
    employeeId?: string;
    departmentId?: string;
    staffCategory?: StaffCategory | 'ALL';
    status?: EmployeeAttendanceStatus | 'ALL';
    date?: string;
    startDate?: string;
    endDate?: string;
  }): EmployeeAttendance[] {
    let result = [...this.records];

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
    if (filters?.staffCategory && filters.staffCategory !== 'ALL') {
      result = result.filter((r) => r.staffCategory === filters.staffCategory);
    }
    if (filters?.status && filters.status !== 'ALL') {
      result = result.filter((r) => r.attendanceStatus === filters.status);
    }
    if (filters?.date) {
      result = result.filter((r) => r.attendanceDate === filters.date);
    }
    if (filters?.startDate) {
      result = result.filter((r) => r.attendanceDate >= filters.startDate!);
    }
    if (filters?.endDate) {
      result = result.filter((r) => r.attendanceDate <= filters.endDate!);
    }

    return result.sort((a, b) => {
      const dateCmp = b.attendanceDate.localeCompare(a.attendanceDate);
      if (dateCmp !== 0) return dateCmp;
      return a.employeeName.localeCompare(b.employeeName);
    });
  }

  public getRecordById(id: string): EmployeeAttendance | undefined {
    return this.records.find((r) => r.id === id);
  }

  public getRecordForEmployeeOnDate(employeeId: string, date: string): EmployeeAttendance | undefined {
    return this.records.find((r) => r.employeeId === employeeId && r.attendanceDate === date);
  }

  public getRecord(employeeId: string, date: string): EmployeeAttendance | undefined {
    return this.getRecordForEmployeeOnDate(employeeId, date);
  }

  // =========================================================================
  // MARK / CHECK-IN / CHECK-OUT ENGINE
  // =========================================================================

  /**
   * Records or updates a canonical employee attendance record with deterministic calculations.
   */
  public markAttendance(
    payload: {
      organizationId: string;
      campusId: string;
      employeeId: string;
      date: string; // YYYY-MM-DD
      status: EmployeeAttendanceStatus;
      checkInTime?: string; // HH:mm
      checkOutTime?: string; // HH:mm
      source: AttendanceSource;
      notes?: string;
      syncId?: string;
    },
    session?: UserSession | null
  ): EmployeeAttendance {
    const emp = employeeService.getEmployeeById(payload.employeeId);
    if (!emp) {
      throw new Error(`Employee ${payload.employeeId} not found in authoritative HR directory`);
    }

    // Resolve shift & schedule
    const { shift, schedule } = workScheduleService.resolveEmployeeShift(
      emp.id,
      emp.departmentId,
      emp.campusId,
      payload.date,
      emp.staffCategory
    );

    // Calculate deterministic shift metrics
    const metrics = workScheduleService.calculateShiftMetrics(
      shift,
      payload.checkInTime,
      payload.checkOutTime
    );

    // Auto-calculate status if not explicitly overridden by admin
    let finalStatus = payload.status;
    if (payload.checkInTime && payload.status === 'PRESENT' && metrics.lateMinutes > 0) {
      finalStatus = 'LATE';
    }

    const existingIndex = this.records.findIndex(
      (r) => r.employeeId === payload.employeeId && r.attendanceDate === payload.date
    );

    let record: EmployeeAttendance;
    const now = new Date().toISOString();

    if (existingIndex >= 0) {
      record = {
        ...this.records[existingIndex],
        scheduledShiftId: shift.id,
        scheduledShiftName: shift.name,
        expectedStartTime: shift.startTime,
        expectedEndTime: shift.endTime,
        checkInTime: payload.checkInTime !== undefined ? payload.checkInTime : this.records[existingIndex].checkInTime,
        checkOutTime: payload.checkOutTime !== undefined ? payload.checkOutTime : this.records[existingIndex].checkOutTime,
        attendanceStatus: finalStatus,
        lateMinutes: metrics.lateMinutes,
        earlyDepartureMinutes: metrics.earlyDepartureMinutes,
        workedMinutes: metrics.workedMinutes,
        overtimeMinutes: metrics.overtimeMinutes,
        source: payload.source,
        notes: payload.notes !== undefined ? payload.notes : this.records[existingIndex].notes,
        syncId: payload.syncId,
        updatedAt: now,
      };
      this.records[existingIndex] = record;
    } else {
      record = {
        id: `att_${payload.date.replace(/-/g, '')}_${emp.id}`,
        organizationId: payload.organizationId,
        campusId: payload.campusId,
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        employeeName: emp.fullName,
        departmentId: emp.departmentId,
        departmentName: emp.departmentName,
        staffCategory: emp.staffCategory,
        isTeachingFaculty: emp.isTeachingFaculty,
        teacherId: emp.teacherId,
        attendanceDate: payload.date,
        scheduledShiftId: shift.id,
        scheduledShiftName: shift.name,
        expectedStartTime: shift.startTime,
        expectedEndTime: shift.endTime,
        checkInTime: payload.checkInTime,
        checkOutTime: payload.checkOutTime,
        attendanceStatus: finalStatus,
        lateMinutes: metrics.lateMinutes,
        earlyDepartureMinutes: metrics.earlyDepartureMinutes,
        workedMinutes: metrics.workedMinutes,
        overtimeMinutes: metrics.overtimeMinutes,
        source: payload.source,
        notes: payload.notes,
        syncId: payload.syncId,
        createdAt: now,
        updatedAt: now,
      };
      this.records.unshift(record);
    }

    // =========================================================================
    // SYNCHRONIZATION WITH TEACHER ATTENDANCE (COMPATIBILITY LAYER)
    // =========================================================================
    if (emp.isTeachingFaculty && emp.teacherId) {
      this.syncToTeacherAttendance(emp, payload.date, record);
    }

    this.saveState();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || record.employeeId,
      actorName: session?.fullName || record.employeeName,
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'ATTENDANCE_RECORDED' as any,
      entityType: 'EmployeeAttendance',
      entityId: record.id,
      entityName: `${record.employeeName} (${record.attendanceDate})`,
      changesSummary: `Recorded attendance for ${record.employeeName}: ${record.attendanceStatus} (In: ${record.checkInTime || 'N/A'}, Out: ${record.checkOutTime || 'N/A'})`,
      status: 'SUCCESS',
    });

    return record;
  }

  /**
   * Teacher Attendance Compatibility Adapter:
   * Keeps teacherAttendanceService in exact lockstep whenever canonical HR marks a teacher.
   */
  private syncToTeacherAttendance(
    employee: Employee,
    date: string,
    attendance: EmployeeAttendance
  ): void {
    try {
      const statusMap: Record<EmployeeAttendanceStatus, TeacherAttendanceStatus> = {
        PRESENT: 'present',
        ABSENT: 'absent',
        LATE: 'late',
        HALF_DAY: 'half_day',
        ON_LEAVE: 'on_leave',
        HOLIDAY: 'holiday',
        WEEKEND: 'off_day',
        OFF: 'off_day',
        EXCUSED: 'excused',
        REMOTE: 'present',
        WORK_FROM_HOME: 'present',
        FIELD_WORK: 'present',
        MISSING: 'absent',
        PENDING_CORRECTION: 'late',
      };

      const teacherStatus = statusMap[attendance.attendanceStatus] || 'present';
      teacherAttendanceService.syncFromWorkforceRecord({
        teacherId: employee.teacherId!,
        campusId: employee.campusId,
        organizationId: employee.organizationId,
        date,
        status: teacherStatus,
        checkInTime: attendance.checkInTime,
        checkOutTime: attendance.checkOutTime,
        notes: attendance.notes,
      });
    } catch (err) {
      console.warn('Teacher attendance synchronization notice:', err);
    }
  }

  /**
   * Synchronizes from Teacher Attendance into canonical Workforce Attendance.
   * Invoked if academic roll call or teacher attendance register records an entry.
   */
  public syncFromTeacherAttendanceRecord(
    teacherId: string,
    date: string,
    status: TeacherAttendanceStatus,
    checkInTime?: string,
    checkOutTime?: string,
    notes?: string
  ): void {
    const employee = employeeService.getAllEmployees().find((e) => e.teacherId === teacherId);
    if (!employee) return;

    const reverseMap: Record<TeacherAttendanceStatus, EmployeeAttendanceStatus> = {
      present: 'PRESENT',
      absent: 'ABSENT',
      late: 'LATE',
      half_day: 'HALF_DAY',
      on_leave: 'ON_LEAVE',
      excused: 'EXCUSED',
      holiday: 'HOLIDAY',
      off_day: 'OFF',
    };

    const canonicalStatus = reverseMap[status] || 'PRESENT';

    // Mark or update in canonical workforce attendance without re-triggering teacher sync
    const { shift } = workScheduleService.resolveEmployeeShift(
      employee.id,
      employee.departmentId,
      employee.campusId,
      date,
      employee.staffCategory
    );

    const metrics = workScheduleService.calculateShiftMetrics(shift, checkInTime, checkOutTime);
    const existingIndex = this.records.findIndex(
      (r) => r.employeeId === employee.id && r.attendanceDate === date
    );

    const now = new Date().toISOString();
    if (existingIndex >= 0) {
      this.records[existingIndex] = {
        ...this.records[existingIndex],
        attendanceStatus: canonicalStatus,
        checkInTime: checkInTime || this.records[existingIndex].checkInTime,
        checkOutTime: checkOutTime || this.records[existingIndex].checkOutTime,
        lateMinutes: metrics.lateMinutes,
        earlyDepartureMinutes: metrics.earlyDepartureMinutes,
        workedMinutes: metrics.workedMinutes,
        overtimeMinutes: metrics.overtimeMinutes,
        notes: notes || this.records[existingIndex].notes,
        updatedAt: now,
      };
    } else {
      this.records.unshift({
        id: `att_${date.replace(/-/g, '')}_${employee.id}`,
        organizationId: employee.organizationId,
        campusId: employee.campusId,
        employeeId: employee.id,
        employeeCode: employee.employeeCode,
        employeeName: employee.fullName,
        departmentId: employee.departmentId,
        departmentName: employee.departmentName,
        staffCategory: employee.staffCategory,
        isTeachingFaculty: true,
        teacherId: employee.teacherId,
        attendanceDate: date,
        scheduledShiftId: shift.id,
        scheduledShiftName: shift.name,
        expectedStartTime: shift.startTime,
        expectedEndTime: shift.endTime,
        checkInTime,
        checkOutTime,
        attendanceStatus: canonicalStatus,
        lateMinutes: metrics.lateMinutes,
        earlyDepartureMinutes: metrics.earlyDepartureMinutes,
        workedMinutes: metrics.workedMinutes,
        overtimeMinutes: metrics.overtimeMinutes,
        source: 'ADMIN_ENTRY',
        notes,
        createdAt: now,
        updatedAt: now,
      });
    }

    this.saveState();
  }

  /**
   * Self-Service Check-In / Check-Out for current employee
   */
  public selfServiceCheckIn(
    employeeId: string,
    clientTime?: string,
    notes?: string
  ): EmployeeAttendance {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = clientTime || new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    const emp = employeeService.getEmployeeById(employeeId);
    if (!emp) throw new Error(`Employee ${employeeId} not found`);

    const existing = this.getRecordForEmployeeOnDate(employeeId, today);
    if (existing && existing.checkInTime) {
      throw new Error(`Already checked in today at ${existing.checkInTime}`);
    }

    return this.markAttendance({
      organizationId: emp.organizationId,
      campusId: emp.campusId,
      employeeId: emp.id,
      date: today,
      status: 'PRESENT',
      checkInTime: nowTime,
      source: 'EMPLOYEE_SELF_SERVICE',
      notes: notes || 'Self-service mobile/kiosk check-in',
    });
  }

  public selfServiceCheckOut(
    employeeId: string,
    clientTime?: string,
    notes?: string
  ): EmployeeAttendance {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = clientTime || new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    const emp = employeeService.getEmployeeById(employeeId);
    if (!emp) throw new Error(`Employee ${employeeId} not found`);

    const existing = this.getRecordForEmployeeOnDate(employeeId, today);
    if (!existing) {
      throw new Error('Cannot check out without a valid check-in today');
    }
    if (existing.checkOutTime) {
      throw new Error(`Already checked out today at ${existing.checkOutTime}`);
    }

    return this.markAttendance({
      organizationId: emp.organizationId,
      campusId: emp.campusId,
      employeeId: emp.id,
      date: today,
      status: existing.attendanceStatus,
      checkInTime: existing.checkInTime,
      checkOutTime: nowTime,
      source: 'EMPLOYEE_SELF_SERVICE',
      notes: notes ? `${existing.notes || ''} | ${notes}` : existing.notes,
    });
  }

  // =========================================================================
  // CONTROLLED ATTENDANCE CORRECTIONS WORKFLOW
  // =========================================================================

  public getCorrections(filters?: {
    organizationId?: string;
    campusId?: string;
    employeeId?: string;
    status?: string;
  }): AttendanceCorrectionRequest[] {
    let result = [...this.corrections];
    if (filters?.organizationId) {
      result = result.filter((c) => c.organizationId === filters.organizationId);
    }
    if (filters?.campusId) {
      result = result.filter((c) => c.campusId === filters.campusId);
    }
    if (filters?.employeeId) {
      result = result.filter((c) => c.employeeId === filters.employeeId);
    }
    if (filters?.status && filters.status !== 'ALL') {
      result = result.filter((c) => c.status === filters.status);
    }
    return result.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
  }

  public getCorrectionRequests(filters?: {
    organizationId?: string;
    campusId?: string;
    employeeId?: string;
    status?: string;
  }): AttendanceCorrectionRequest[] {
    return this.getCorrections(filters);
  }

  public submitCorrectionRequest(
    payload: {
      attendanceRecordId: string;
      requestedStatus: EmployeeAttendanceStatus;
      requestedCheckIn?: string;
      requestedCheckOut?: string;
      reason: string;
    },
    session?: UserSession | null
  ): AttendanceCorrectionRequest {
    const record = this.getRecordById(payload.attendanceRecordId);
    if (!record) throw new Error('Attendance record not found');

    const newCorrection: AttendanceCorrectionRequest = {
      id: `corr_${Date.now()}`,
      organizationId: record.organizationId,
      campusId: record.campusId,
      employeeId: record.employeeId,
      employeeCode: record.employeeCode,
      employeeName: record.employeeName,
      departmentName: record.departmentName,
      attendanceRecordId: record.id,
      attendanceDate: record.attendanceDate,
      currentStatus: record.attendanceStatus,
      currentCheckIn: record.checkInTime,
      currentCheckOut: record.checkOutTime,
      requestedStatus: payload.requestedStatus,
      requestedCheckIn: payload.requestedCheckIn,
      requestedCheckOut: payload.requestedCheckOut,
      reason: payload.reason,
      requestedById: session?.userId || record.employeeId,
      requestedByName: session?.fullName || record.employeeName,
      requestedAt: new Date().toISOString(),
      status: 'UNDER_REVIEW',
    };

    record.correctionStatus = 'PENDING';
    this.corrections.unshift(newCorrection);
    this.saveState();

    auditService.log({
      organizationId: newCorrection.organizationId,
      campusId: newCorrection.campusId,
      actorId: newCorrection.requestedById,
      actorName: newCorrection.requestedByName,
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'CORRECTION_REQUESTED' as any,
      entityType: 'AttendanceCorrectionRequest',
      entityId: newCorrection.id,
      entityName: `${newCorrection.employeeName} (${newCorrection.attendanceDate})`,
      changesSummary: `Correction request submitted for ${newCorrection.employeeName}: ${newCorrection.currentStatus} -> ${newCorrection.requestedStatus}. Reason: ${payload.reason}`,
      status: 'SUCCESS',
    });

    return newCorrection;
  }

  public reviewCorrectionRequest(
    correctionId: string,
    action: 'approve' | 'reject',
    reviewNotes: string,
    session?: UserSession | null
  ): AttendanceCorrectionRequest {
    const corr = this.corrections.find((c) => c.id === correctionId);
    if (!corr) throw new Error('Correction request not found');

    corr.status = action === 'approve' ? 'APPROVED' : 'REJECTED';
    corr.reviewedById = session?.userId || 'usr_admin_01';
    corr.reviewedByName = session?.fullName || 'School Administrator';
    corr.reviewedAt = new Date().toISOString();
    corr.reviewNotes = reviewNotes;

    const record = this.getRecordById(corr.attendanceRecordId);
    if (record) {
      record.correctionStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';
      if (action === 'approve') {
        record.attendanceStatus = corr.requestedStatus;
        if (corr.requestedCheckIn) record.checkInTime = corr.requestedCheckIn;
        if (corr.requestedCheckOut) record.checkOutTime = corr.requestedCheckOut;
        record.correctedBy = session?.fullName || 'School Administrator';
        corr.appliedAt = new Date().toISOString();

        // Re-evaluate metrics
        const emp = employeeService.getEmployeeById(record.employeeId);
        if (emp) {
          const { shift } = workScheduleService.resolveEmployeeShift(
            emp.id,
            emp.departmentId,
            emp.campusId,
            record.attendanceDate,
            emp.staffCategory
          );
          const metrics = workScheduleService.calculateShiftMetrics(
            shift,
            record.checkInTime,
            record.checkOutTime
          );
          record.lateMinutes = metrics.lateMinutes;
          record.earlyDepartureMinutes = metrics.earlyDepartureMinutes;
          record.workedMinutes = metrics.workedMinutes;
          record.overtimeMinutes = metrics.overtimeMinutes;

          if (emp.isTeachingFaculty && emp.teacherId) {
            this.syncToTeacherAttendance(emp, record.attendanceDate, record);
          }
        }
      }
    }

    this.saveState();

    auditService.log({
      organizationId: corr.organizationId,
      campusId: corr.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: (action === 'approve' ? 'CORRECTION_APPROVED' : 'CORRECTION_REJECTED') as any,
      entityType: 'AttendanceCorrectionRequest',
      entityId: corr.id,
      entityName: `${corr.employeeName} (${corr.attendanceDate})`,
      changesSummary: `${action.toUpperCase()} correction request for ${corr.employeeName}. Notes: ${reviewNotes}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Attendance Correction ${action === 'approve' ? 'Approved' : 'Rejected'}`,
      message: `Your correction request for ${corr.attendanceDate} was ${action}d. Review notes: ${reviewNotes || 'None'}.`,
      priority: 'normal',
      category: 'attendance',
      campusId: corr.campusId,
      recipientId: corr.employeeId,
    });

    return corr;
  }

  // =========================================================================
  // ATTENDANCE & LEAVE RECONCILIATION ENGINE
  // =========================================================================

  public getReconciliationItems(resolved = false): AttendanceReconciliationItem[] {
    return this.reconciliations.filter((r) => r.isResolved === resolved);
  }

  public resolveReconciliationItem(
    id: string,
    notes: string,
    session?: UserSession | null
  ): AttendanceReconciliationItem {
    const item = this.reconciliations.find((r) => r.id === id);
    if (!item) throw new Error('Reconciliation item not found');

    item.isResolved = true;
    item.resolvedAt = new Date().toISOString();
    item.resolvedBy = session?.fullName || 'HR Administrator';
    item.proposedResolution = notes;

    this.saveState();
    return item;
  }

  /**
   * Scans employees against attendance records, work schedules, holidays, and approved leaves.
   * Identifies unexcused absences, leave with checkin, and missing checkout exceptions.
   */
  public runReconciliationAudit(
    date: string,
    campusId = 'campus_tgg_main',
    organizationId = 'org_the_great_garden'
  ): AttendanceReconciliationItem[] {
    const allEmployees = employeeService.getAllEmployees().filter(
      (e) => e.campusId === campusId && e.employmentStatus === 'ACTIVE'
    );
    const dayRecords = this.getRecords({ date, campusId, organizationId });
    const approvedLeaves = workforceLeaveService.getRequests({
      campusId,
      organizationId,
      status: 'APPROVED',
    }).filter((l) => l.startDate <= date && l.endDate >= date);

    const holidays = academicCalendarService.getHolidays(organizationId, { campusId });
    const isHoliday = holidays.some((h) => h.startDate <= date && h.endDate >= date);

    const newExceptions: AttendanceReconciliationItem[] = [];

    for (const emp of allEmployees) {
      const rec = dayRecords.find((r) => r.employeeId === emp.id);
      const leave = approvedLeaves.find((l) => l.employeeId === emp.id);

      // 1. Conflict: Checked in despite approved full-day leave
      if (rec && rec.checkInTime && leave && leave.halfDayOption === 'none') {
        const existing = this.reconciliations.find(
          (x) => x.employeeId === emp.id && x.date === date && x.issueType === 'LEAVE_WITH_CHECKIN'
        );
        if (!existing) {
          const item: AttendanceReconciliationItem = {
            id: `recon_chk_${Date.now()}_${emp.id}`,
            employeeId: emp.id,
            employeeCode: emp.employeeCode,
            employeeName: emp.fullName,
            departmentName: emp.departmentName,
            date,
            issueType: 'LEAVE_WITH_CHECKIN',
            severity: 'HIGH',
            description: `Employee checked in at ${rec.checkInTime} despite active approved ${leave.leaveTypeName}.`,
            proposedResolution: 'Verify if employee worked on scheduled leave day or cancel leave voucher.',
            isResolved: false,
          };
          newExceptions.push(item);
          this.reconciliations.unshift(item);
        }
      }

      // 2. Unexcused absence on working day: No attendance record & no leave
      if (!isHoliday && !rec && !leave) {
        const existing = this.reconciliations.find(
          (x) => x.employeeId === emp.id && x.date === date && x.issueType === 'UNEXCUSED_ABSENCE'
        );
        if (!existing) {
          const item: AttendanceReconciliationItem = {
            id: `recon_abs_${Date.now()}_${emp.id}`,
            employeeId: emp.id,
            employeeCode: emp.employeeCode,
            employeeName: emp.fullName,
            departmentName: emp.departmentName,
            date,
            issueType: 'UNEXCUSED_ABSENCE',
            severity: 'MEDIUM',
            description: 'Regular working day with zero check-in and no approved leave voucher on file.',
            proposedResolution: 'Contact employee / supervisor for retroactive regularisation or mark unexcused.',
            isResolved: false,
          };
          newExceptions.push(item);
          this.reconciliations.unshift(item);
        }
      }

      // 3. Missing checkout: Checkin recorded, but checkout missing
      if (rec && rec.checkInTime && !rec.checkOutTime) {
        const existing = this.reconciliations.find(
          (x) => x.employeeId === emp.id && x.date === date && x.issueType === 'MISSING_CHECKOUT'
        );
        if (!existing) {
          const item: AttendanceReconciliationItem = {
            id: `recon_out_${Date.now()}_${emp.id}`,
            employeeId: emp.id,
            employeeCode: emp.employeeCode,
            employeeName: emp.fullName,
            departmentName: emp.departmentName,
            date,
            issueType: 'MISSING_CHECKOUT',
            severity: 'LOW',
            description: `Check-in recorded at ${rec.checkInTime}, but checkout timestamp is missing.`,
            proposedResolution: 'Request employee checkout attestation or supervisor departure confirmation.',
            isResolved: false,
          };
          newExceptions.push(item);
          this.reconciliations.unshift(item);
        }
      }
    }

    if (newExceptions.length > 0) {
      this.saveState();
    }

    return this.reconciliations.filter((r) => r.date === date);
  }

  // =========================================================================
  // COVERAGE & WORKFORCE ANALYTICS
  // =========================================================================

  public getStaffingCoverageSummary(
    date: string,
    campusId = 'campus_tgg_main',
    organizationId = 'org_the_great_garden'
  ): WorkforceCoverageSummary {
    const allEmployees = employeeService.getAllEmployees().filter(
      (e) => e.campusId === campusId && e.employmentStatus === 'ACTIVE'
    );
    const dayRecords = this.getRecords({ date, campusId, organizationId });
    const depts = employeeService.getDepartments();

    let presentCount = 0;
    let absentCount = 0;
    let onLeaveCount = 0;

    for (const r of dayRecords) {
      if (['PRESENT', 'LATE', 'HALF_DAY', 'REMOTE', 'WORK_FROM_HOME', 'FIELD_WORK'].includes(r.attendanceStatus)) {
        presentCount++;
      } else if (r.attendanceStatus === 'ON_LEAVE') {
        onLeaveCount++;
      } else if (r.attendanceStatus === 'ABSENT' || r.attendanceStatus === 'MISSING') {
        absentCount++;
      }
    }

    const totalEmployees = allEmployees.length || 1;
    const coveragePercentage = Math.round((presentCount / totalEmployees) * 100);

    // Teaching faculty coverage
    const teachers = allEmployees.filter((e) => e.isTeachingFaculty);
    const teachersOnLeave = dayRecords.filter((r) => r.isTeachingFaculty && r.attendanceStatus === 'ON_LEAVE').length;
    const teachersAvailable = teachers.length - teachersOnLeave;

    // Department breakdown
    const departmentGaps = depts.map((d) => {
      const deptEmps = allEmployees.filter((e) => e.departmentId === d.id);
      const deptRecords = dayRecords.filter((r) => r.departmentId === d.id);
      const deptAvailable = deptRecords.filter((r) =>
        ['PRESENT', 'LATE', 'HALF_DAY', 'REMOTE', 'FIELD_WORK'].includes(r.attendanceStatus)
      ).length;
      const deptOnLeave = deptRecords.filter((r) => r.attendanceStatus === 'ON_LEAVE').length;
      const deptAbsent = deptEmps.length - deptAvailable - deptOnLeave;

      const shortage = deptEmps.length > 0 && deptAvailable / deptEmps.length < 0.6; // less than 60% staffing

      return {
        departmentId: d.id,
        departmentName: d.name,
        total: deptEmps.length,
        available: deptAvailable,
        onLeave: deptOnLeave,
        absent: Math.max(0, deptAbsent),
        criticalShortage: shortage,
      };
    });

    return {
      date,
      totalEmployees,
      presentCount,
      absentCount,
      onLeaveCount,
      coveragePercentage,
      teachingCoverage: {
        totalTeachers: teachers.length,
        available: teachersAvailable,
        onLeave: teachersOnLeave,
        requiringSubstitutes: teachersOnLeave,
        coveredSubstitutes: Math.max(0, teachersOnLeave - 1),
      },
      departmentGaps,
    };
  }

  public getWorkforceAnalytics(
    startDate: string,
    endDate: string,
    campusId = 'campus_tgg_main',
    organizationId = 'org_the_great_garden'
  ): WorkforceAnalyticsSummary {
    const records = this.getRecords({ startDate, endDate, campusId, organizationId });
    const allEmployees = employeeService.getAllEmployees().filter((e) => e.campusId === campusId);

    const statusCounts: Record<EmployeeAttendanceStatus, number> = {
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      HALF_DAY: 0,
      ON_LEAVE: 0,
      HOLIDAY: 0,
      WEEKEND: 0,
      OFF: 0,
      EXCUSED: 0,
      REMOTE: 0,
      WORK_FROM_HOME: 0,
      FIELD_WORK: 0,
      MISSING: 0,
      PENDING_CORRECTION: 0,
    };

    let totalWorkedMinutes = 0;
    let totalOvertimeMinutes = 0;

    for (const r of records) {
      if (statusCounts[r.attendanceStatus] !== undefined) {
        statusCounts[r.attendanceStatus]++;
      }
      totalWorkedMinutes += r.workedMinutes || 0;
      totalOvertimeMinutes += r.overtimeMinutes || 0;
    }

    const totalRecords = records.length || 1;
    const presentCount =
      statusCounts.PRESENT +
      statusCounts.LATE +
      statusCounts.HALF_DAY +
      statusCounts.REMOTE +
      statusCounts.FIELD_WORK;

    const attendanceRate = Math.round((presentCount / totalRecords) * 100);
    const absenceRate = Math.round((statusCounts.ABSENT / totalRecords) * 100);
    const latenessRate = Math.round((statusCounts.LATE / totalRecords) * 100);
    const leaveUtilizationRate = Math.round((statusCounts.ON_LEAVE / totalRecords) * 100);

    const pendingApprovalsCount =
      workforceLeaveService.getRequests({ status: 'SUBMITTED' }).length +
      this.getCorrections({ status: 'UNDER_REVIEW' }).length;

    // Department grouping
    const depts = employeeService.getDepartments();
    const departmentAttendance = depts.map((d) => {
      const dRecords = records.filter((r) => r.departmentId === d.id);
      const dPresent = dRecords.filter((r) =>
        ['PRESENT', 'LATE', 'HALF_DAY', 'REMOTE', 'FIELD_WORK'].includes(r.attendanceStatus)
      ).length;
      const rate = dRecords.length > 0 ? Math.round((dPresent / dRecords.length) * 100) : 100;
      return {
        departmentName: d.name,
        rate,
        present: dPresent,
        total: dRecords.length,
      };
    });

    return {
      dateRange: { start: startDate, end: endDate },
      attendanceRate,
      absenceRate,
      latenessRate,
      leaveUtilizationRate,
      totalOvertimeMinutes,
      totalWorkedMinutes,
      pendingApprovalsCount,
      departmentAttendance,
      statusCounts,
    };
  }
}

export const workforceAttendanceService = new WorkforceAttendanceService();

// Register bidirectional compatibility hook with TeacherAttendanceService
teacherAttendanceService.registerWorkforceSyncCallback(
  (teacherId, date, status, checkInTime, checkOutTime, notes) => {
    workforceAttendanceService.syncFromTeacherAttendanceRecord(
      teacherId,
      date,
      status,
      checkInTime,
      checkOutTime,
      notes
    );
  }
);

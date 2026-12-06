/**
 * The Great Garden School OS - Phase 15B Timesheet Management Service
 * Structured project and activity logging for non-teaching and specialized faculty duties.
 * Features chronological validation, task interval auditing, multi-tier approvals,
 * and reconciliation against attendance worked hours.
 */

import { TimesheetEntry, TimesheetStatus } from '../../types/workforceOperations';
import { SEED_TIMESHEETS } from '../../db/workforceSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { workforceAttendanceService } from './workforceAttendanceService';

const STORAGE_KEY = 'tgg_timesheets_v1';

class TimesheetService {
  private entries: TimesheetEntry[] = [];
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
      const stored = localStorage.getItem(STORAGE_KEY);
      this.entries = stored ? JSON.parse(stored) : [...SEED_TIMESHEETS];
    } catch {
      this.entries = [...SEED_TIMESHEETS];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries));
      this.notify();
    } catch (err) {
      console.error('Failed to save timesheet entries:', err);
    }
  }

  public getEntries(filters?: {
    organizationId?: string;
    campusId?: string;
    employeeId?: string;
    date?: string;
    approvalStatus?: TimesheetStatus | 'ALL';
  }): TimesheetEntry[] {
    let result = [...this.entries];

    if (filters?.organizationId) {
      result = result.filter((e) => e.organizationId === filters.organizationId);
    }
    if (filters?.campusId) {
      result = result.filter((e) => e.campusId === filters.campusId);
    }
    if (filters?.employeeId) {
      result = result.filter((e) => e.employeeId === filters.employeeId);
    }
    if (filters?.date) {
      result = result.filter((e) => e.date === filters.date);
    }
    if (filters?.approvalStatus && filters.approvalStatus !== 'ALL') {
      result = result.filter((e) => e.approvalStatus === filters.approvalStatus);
    }

    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  private parseTimeToMinutes(timeStr: string): number {
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  public createEntry(
    payload: {
      organizationId: string;
      campusId: string;
      employeeId: string;
      employeeCode: string;
      employeeName: string;
      departmentName: string;
      date: string;
      projectOrCategory: string;
      taskActivity: string;
      startTime: string;
      endTime: string;
      notes?: string;
      submitImmediately?: boolean;
    },
    session?: UserSession | null
  ): TimesheetEntry {
    const startM = this.parseTimeToMinutes(payload.startTime);
    const endM = this.parseTimeToMinutes(payload.endTime);

    if (endM <= startM) {
      throw new Error('Timesheet end time must be chronologically after start time');
    }

    const durationMinutes = endM - startM;

    // Check overlapping intervals for same employee on same date
    const dayEntries = this.entries.filter(
      (e) => e.employeeId === payload.employeeId && e.date === payload.date
    );
    for (const item of dayEntries) {
      const itemStart = this.parseTimeToMinutes(item.startTime);
      const itemEnd = this.parseTimeToMinutes(item.endTime);
      if (Math.max(startM, itemStart) < Math.min(endM, itemEnd)) {
        throw new Error(
          `Overlapping timesheet entry exists on ${payload.date} (${item.startTime} - ${item.endTime}: ${item.taskActivity})`
        );
      }
    }

    const newEntry: TimesheetEntry = {
      id: `ts_${Date.now()}`,
      organizationId: payload.organizationId,
      campusId: payload.campusId,
      employeeId: payload.employeeId,
      employeeCode: payload.employeeCode,
      employeeName: payload.employeeName,
      departmentName: payload.departmentName,
      date: payload.date,
      projectOrCategory: payload.projectOrCategory,
      taskActivity: payload.taskActivity,
      startTime: payload.startTime,
      endTime: payload.endTime,
      durationMinutes,
      notes: payload.notes,
      approvalStatus: payload.submitImmediately ? 'SUBMITTED' : 'DRAFT',
      submittedAt: payload.submitImmediately ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.entries.unshift(newEntry);
    this.saveState();

    auditService.log({
      organizationId: newEntry.organizationId,
      campusId: newEntry.campusId,
      actorId: session?.userId || newEntry.employeeId,
      actorName: session?.fullName || newEntry.employeeName,
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'TIMESHEET_LOGGED' as any,
      entityType: 'TimesheetEntry',
      entityId: newEntry.id,
      entityName: `${newEntry.employeeName} - ${newEntry.projectOrCategory}`,
      changesSummary: `Logged timesheet for ${newEntry.employeeName}: ${newEntry.durationMinutes} mins on "${newEntry.taskActivity}" (${newEntry.approvalStatus})`,
      status: 'SUCCESS',
    });

    return newEntry;
  }

  public submitEntry(id: string, session?: UserSession | null): TimesheetEntry {
    const entry = this.entries.find((e) => e.id === id);
    if (!entry) throw new Error('Timesheet entry not found');

    entry.approvalStatus = 'SUBMITTED';
    entry.submittedAt = new Date().toISOString();
    entry.updatedAt = new Date().toISOString();

    this.saveState();
    return entry;
  }

  public reviewEntry(
    id: string,
    action: 'approve' | 'reject' | 'return',
    notes: string,
    session?: UserSession | null
  ): TimesheetEntry {
    const entry = this.entries.find((e) => e.id === id);
    if (!entry) throw new Error('Timesheet entry not found');

    if (action === 'approve') {
      entry.approvalStatus = 'APPROVED';
      entry.approvedById = session?.userId || 'usr_admin_01';
      entry.approvedByName = session?.fullName || 'Department Supervisor';
      entry.approvedAt = new Date().toISOString();
    } else if (action === 'reject') {
      entry.approvalStatus = 'REJECTED';
      entry.rejectionReason = notes;
    } else {
      entry.approvalStatus = 'RETURNED';
      entry.rejectionReason = notes;
    }

    entry.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      organizationId: entry.organizationId,
      campusId: entry.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Supervisor',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: (action === 'approve' ? 'TIMESHEET_APPROVED' : 'TIMESHEET_REJECTED') as any,
      entityType: 'TimesheetEntry',
      entityId: entry.id,
      entityName: `${entry.employeeName} - ${entry.taskActivity}`,
      changesSummary: `${action.toUpperCase()} timesheet for ${entry.employeeName}. Notes: ${notes}`,
      status: 'SUCCESS',
    });

    return entry;
  }

  /**
   * Reconciles employee's logged timesheet minutes with their recorded attendance worked minutes.
   */
  public reconcileWithAttendance(
    employeeId: string,
    date: string
  ): {
    timesheetMinutes: number;
    attendanceWorkedMinutes: number;
    discrepancyMinutes: number;
    isAligned: boolean;
  } {
    const dayEntries = this.entries.filter(
      (e) => e.employeeId === employeeId && e.date === date && e.approvalStatus !== 'REJECTED'
    );
    const timesheetMinutes = dayEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

    const attRecord = workforceAttendanceService.getRecordForEmployeeOnDate(employeeId, date);
    const attendanceWorkedMinutes = attRecord?.workedMinutes || 0;

    const discrepancyMinutes = Math.abs(timesheetMinutes - attendanceWorkedMinutes);
    // Aligned if discrepancy is within 30 minutes
    const isAligned = discrepancyMinutes <= 30;

    return {
      timesheetMinutes,
      attendanceWorkedMinutes,
      discrepancyMinutes,
      isAligned,
    };
  }
}

export const timesheetService = new TimesheetService();

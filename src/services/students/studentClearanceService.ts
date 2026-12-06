/**
 * The Great Garden School OS - Multi-Department Exit Clearance Matrix (Phase 17C)
 * Multi-tenant, campus-isolated service coordinating formal student departure across:
 * 1. Finance (Tuition balance, fee arrears, caution money deposit refunds)
 * 2. Transport (Bus pass surrender, route seat de-allocation)
 * 3. Library (Active loans, overdue books, outstanding fines)
 * 4. Academic (Lab equipment, textbooks, continuous assessment finalization)
 * 5. Administration (Exit documents, student folder archiving, TC verification)
 */

import {
  ExitClearanceRecord,
  ClearanceDepartment,
  ClearanceStatus,
} from '../../types/studentOfficialRecords';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from './studentService';
import { InvoiceService } from '../finance/invoiceService';
import { studentTransportService } from '../transport/studentTransportService';
import { SEED_EXIT_CLEARANCES } from '../../db/officialRecordsSeeds';

const STORAGE_KEY = 'tgg_student_exit_clearances_v1';

export class StudentClearanceService {
  private static instance: StudentClearanceService;
  private clearances: ExitClearanceRecord[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadState();
  }

  public static getInstance(): StudentClearanceService {
    if (!StudentClearanceService.instance) {
      StudentClearanceService.instance = new StudentClearanceService();
    }
    return StudentClearanceService.instance;
  }

  private loadState(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem(STORAGE_KEY);
        this.clearances = stored ? JSON.parse(stored) : [...SEED_EXIT_CLEARANCES];
      } else {
        this.clearances = [...SEED_EXIT_CLEARANCES];
      }
    } catch (e) {
      console.warn('Error reading from localStorage in StudentClearanceService:', e);
      this.clearances = [...SEED_EXIT_CLEARANCES];
    }
  }

  private persist(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.clearances));
      }
    } catch (e) {
      console.warn('Error persisting in StudentClearanceService:', e);
    }
    this.notify();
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

  // ====================================================================
  // Queries
  // ====================================================================

  public getClearances(
    filters?: {
      studentId?: string;
      campusId?: string;
      status?: 'pending' | 'in_progress' | 'cleared' | 'blocked' | 'all';
      requestType?: 'transfer' | 'withdrawal' | 'graduation' | 'all';
    },
    session?: UserSession | null
  ): ExitClearanceRecord[] {
    let list = [...this.clearances];

    if (filters?.studentId) {
      list = list.filter((c) => c.studentId === filters.studentId);
    }

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((c) => c.campusId === filters.campusId || !c.campusId);
    }

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((c) => c.overallStatus === filters.status);
    }

    if (filters?.requestType && filters.requestType !== 'all') {
      list = list.filter((c) => c.requestType === filters.requestType);
    }

    return list;
  }

  public getClearanceById(id: string): ExitClearanceRecord | undefined {
    return this.clearances.find((c) => c.id === id);
  }

  public getClearanceByStudentId(studentId: string): ExitClearanceRecord | undefined {
    return this.clearances.find((c) => c.studentId === studentId);
  }

  // ====================================================================
  // Initiate Multi-Department Clearance
  // ====================================================================

  public initiateClearance(
    payload: {
      studentId: string;
      requestType: 'transfer' | 'withdrawal' | 'graduation';
      requestId: string;
      remarks?: string;
    },
    session?: UserSession | null
  ): ExitClearanceRecord {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) throw new Error(`Student ${payload.studentId} not found.`);

    // Check if an existing open clearance already exists
    const existing = this.clearances.find(
      (c) => c.studentId === student.id && (c.overallStatus === 'pending' || c.overallStatus === 'in_progress')
    );
    if (existing) {
      return existing;
    }

    // Automated preliminary checks
    let financeStatus: ClearanceStatus = 'pending';
    const financePendingItems: string[] = [];
    try {
      const invoices = InvoiceService.getInstance().getInvoices({ studentId: student.id });
      const outstanding = invoices.filter((inv) => inv.remainingBalanceMinor > 0);
      if (outstanding.length > 0) {
        financeStatus = 'blocked';
        financePendingItems.push(
          `Arrears in ${outstanding.length} invoice(s): Totaling $${(
            outstanding.reduce((sum, i) => sum + i.remainingBalanceMinor, 0) / 100
          ).toFixed(2)}`
        );
      } else {
        financeStatus = 'cleared';
      }
    } catch {
      financeStatus = 'pending';
    }

    let transportStatus: ClearanceStatus = 'pending';
    const transportPendingItems: string[] = [];
    try {
      const plan = studentTransportService.getPlanByStudentId(student.id);
      if (plan && plan.status === 'ACTIVE') {
        transportStatus = 'pending';
        transportPendingItems.push(`Active seat on Route ${plan.pickupRouteName || plan.pickupRouteCode || 'Assigned'} requires surrender`);
      } else {
        transportStatus = 'cleared';
      }
    } catch {
      transportStatus = student.transport?.enrolled ? 'pending' : 'cleared';
      if (student.transport?.enrolled) {
        transportPendingItems.push('Assigned bus pass must be returned');
      }
    }

    const clearanceId = `clr_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
    const record: ExitClearanceRecord = {
      id: clearanceId,
      organizationId: student.organizationId,
      campusId: student.campusId,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      requestType: payload.requestType,
      requestId: payload.requestId,
      overallStatus: 'in_progress',
      departments: {
        finance: {
          department: 'finance',
          status: financeStatus,
          itemsPending: financePendingItems.length > 0 ? financePendingItems : undefined,
          remarks: financeStatus === 'cleared' ? 'Auto-verified: $0 outstanding balance' : undefined,
          checkedAt: new Date().toISOString(),
          checkedByName: 'Automated Finance Pre-Check',
        },
        transport: {
          department: 'transport',
          status: transportStatus,
          itemsPending: transportPendingItems.length > 0 ? transportPendingItems : undefined,
          remarks: transportStatus === 'cleared' ? 'Auto-verified: No active transport pass' : undefined,
          checkedAt: new Date().toISOString(),
          checkedByName: 'Automated Transport Pre-Check',
        },
        library: {
          department: 'library',
          status: 'pending',
          itemsPending: ['Library return verification pending'],
          checkedByName: 'Library Clearance Queue',
        },
        academic: {
          department: 'academic',
          status: 'pending',
          itemsPending: ['Department Head textbooks & continuous assessment sign-off'],
          checkedByName: 'Academic Affairs Queue',
        },
        administration: {
          department: 'administration',
          status: 'pending',
          itemsPending: ['Student permanent file review & exit certificate preparation'],
          checkedByName: 'Registrar Office Queue',
        },
      },
      remarks: payload.remarks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.clearances.unshift(record);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'CLEARANCE_INITIATED',
      entityType: 'ExitClearance',
      entityId: record.id,
      entityName: student.fullName,
      changesSummary: `Initiated 5-department departure clearance for ${student.fullName} (${payload.requestType})`,
      status: 'SUCCESS',
    });

    this.persist();
    return record;
  }

  // ====================================================================
  // Department Sign-Off & Waiver
  // ====================================================================

  public updateDepartmentClearance(
    clearanceId: string,
    department: ClearanceDepartment,
    status: ClearanceStatus,
    payload: {
      remarks?: string;
      waiverReason?: string;
      itemsPending?: string[];
    },
    session?: UserSession | null
  ): ExitClearanceRecord {
    const record = this.clearances.find((c) => c.id === clearanceId);
    if (!record) throw new Error(`Clearance record ${clearanceId} not found.`);

    record.departments[department] = {
      department,
      status,
      checkedAt: new Date().toISOString(),
      checkedByUserId: session?.userId || 'usr_officer',
      checkedByName: session?.fullName || `${department.toUpperCase()} Clearance Officer`,
      remarks: payload.remarks,
      waiverReason: payload.waiverReason,
      itemsPending: status === 'cleared' || status === 'waived' ? [] : payload.itemsPending,
    };

    // Re-evaluate overall status
    const depts = Object.values(record.departments);
    const hasBlocked = depts.some((d) => d.status === 'blocked');
    const allDone = depts.every((d) => d.status === 'cleared' || d.status === 'waived');

    if (hasBlocked) {
      record.overallStatus = 'blocked';
    } else if (allDone) {
      record.overallStatus = 'cleared';
      record.finalClearedAt = new Date().toISOString();
      record.finalClearedByUserId = session?.userId || 'usr_admin';
      record.finalClearedByName = session?.fullName || 'School Registrar';
    } else {
      record.overallStatus = 'in_progress';
    }

    record.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || 'usr_officer',
      actorName: session?.fullName || 'Clearance Officer',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'CLEARANCE_UPDATED',
      entityType: 'ExitClearance',
      entityId: record.id,
      entityName: record.studentName,
      changesSummary: `Updated ${department.toUpperCase()} clearance to ${status} for ${record.studentName}.${payload.waiverReason ? ` Waiver reason: ${payload.waiverReason}` : ''}`,
      status: status === 'blocked' ? 'WARNING' : 'SUCCESS',
    });

    this.persist();
    return record;
  }
}

export const studentClearanceService = StudentClearanceService.getInstance();

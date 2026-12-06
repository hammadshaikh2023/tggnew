/**
 * The Great Garden School OS - Student Safeguarding Service
 * Highly confidential safeguarding concern foundation with immediate safety flags,
 * authorized lead assignment, and multi-tier escalation tracking.
 */

import {
  SafeguardingConcern,
  SafeguardingStatus,
  CaseSeverity,
} from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_SAFEGUARDING_CONCERNS } from './studentServicesSeedData';

const SAFEGUARDING_STORAGE_KEY = 'tgg_safeguarding_concerns_v1';

export class StudentSafeguardingService {
  private static instance: StudentSafeguardingService;
  private concerns: SafeguardingConcern[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentSafeguardingService {
    if (!StudentSafeguardingService.instance) {
      StudentSafeguardingService.instance = new StudentSafeguardingService();
    }
    return StudentSafeguardingService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(SAFEGUARDING_STORAGE_KEY);
      this.concerns = stored ? JSON.parse(stored) : [...SEED_SAFEGUARDING_CONCERNS];
    } catch {
      this.concerns = [...SEED_SAFEGUARDING_CONCERNS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(SAFEGUARDING_STORAGE_KEY, JSON.stringify(this.concerns));
    } catch (err) {
      console.warn('Failed to persist safeguarding concerns:', err);
    }
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public generateConcernNumber(year = new Date().getFullYear()): string {
    const prefix = `TGG-SAFE-${year}-`;
    const yearConcerns = this.concerns.filter((c) => c.concernNumber.startsWith(prefix));
    let maxSeq = 12;
    yearConcerns.forEach((c) => {
      const seq = parseInt(c.concernNumber.replace(prefix, ''), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    });
    return `${prefix}${(maxSeq + 1).toString().padStart(4, '0')}`;
  }

  /**
   * Evaluates if a given user session has authorization to access safeguarding records.
   * By default: super_admin, school_admin, principal, vice_principal, counselor, or designated safeguarding lead.
   */
  public hasSafeguardingAccess(session: UserSession | null): boolean {
    if (!session) return false;
    const role = session.activeRole;
    return ['super_admin', 'school_admin', 'principal', 'vice_principal', 'counselor', 'discipline_coordinator'].includes(role);
  }

  public getConcerns(
    session: UserSession | null,
    filter?: {
      organizationId?: string;
      campusId?: string;
      status?: SafeguardingStatus;
      severity?: CaseSeverity;
      immediateSafetyOnly?: boolean;
    }
  ): SafeguardingConcern[] {
    if (!this.hasSafeguardingAccess(session)) {
      return []; // Strict confidentiality boundary
    }

    let result = [...this.concerns];

    // Enforce tenant boundary: super_admin can see all, otherwise strictly lock to session's organization
    const orgId = session?.activeRole === 'super_admin' ? filter?.organizationId : session?.organizationId;
    if (orgId) {
      result = result.filter((c) => c.organizationId === orgId);
    }

    // Enforce campus boundary: single-campus roles restricted to their campus
    const effectiveCampus = session?.activeRole === 'super_admin' || ['school_admin', 'director'].includes(session?.activeRole || '')
      ? filter?.campusId
      : session?.campusId;

    if (effectiveCampus && effectiveCampus !== 'all') {
      result = result.filter((c) => c.campusId === effectiveCampus);
    }
    if (filter?.status) {
      result = result.filter((c) => c.status === filter.status);
    }
    if (filter?.severity) {
      result = result.filter((c) => c.severity === filter.severity);
    }
    if (filter?.immediateSafetyOnly) {
      result = result.filter((c) => c.immediateSafetyFlag);
    }

    return result.sort((a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime());
  }

  public getConcernById(id: string, session: UserSession | null): SafeguardingConcern | undefined {
    if (!this.hasSafeguardingAccess(session)) {
      return undefined;
    }
    const concern = this.concerns.find((c) => c.id === id);
    if (!concern) return undefined;

    // Enforce multi-tenant isolation
    if (session && session.activeRole !== 'super_admin') {
      if (concern.organizationId !== session.organizationId) {
        return undefined; // Block cross-tenant access to confidential safeguarding records
      }
      if (session.campusId && concern.campusId !== session.campusId && !['school_admin', 'director'].includes(session.activeRole)) {
        return undefined; // Block cross-campus access
      }
    }
    return concern;
  }

  public reportConcern(
    payload: Omit<SafeguardingConcern, 'id' | 'concernNumber' | 'escalationHistory' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): SafeguardingConcern {
    const concernNumber = this.generateConcernNumber();
    const now = new Date().toISOString();

    const targetOrgId = (session && session.activeRole !== 'super_admin')
      ? session.organizationId
      : (payload.organizationId || session?.organizationId || 'org_the_great_garden');

    const targetCampusId = (session && session.activeRole !== 'super_admin' && session.campusId)
      ? session.campusId
      : (payload.campusId || session?.campusId || 'campus_tgg_main');

    const concern: SafeguardingConcern = {
      ...payload,
      organizationId: targetOrgId,
      campusId: targetCampusId,
      reportedByUserId: session?.userId || payload.reportedByUserId || 'usr_reporter',
      reportedByUserName: session?.fullName || payload.reportedByUserName || 'Staff Member',
      id: `safe_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      concernNumber,
      escalationHistory: (payload as any).escalationHistory || [],
      createdAt: now,
      updatedAt: now,
    };

    this.concerns.unshift(concern);
    this.persist();

    auditService.log({
      organizationId: concern.organizationId,
      campusId: concern.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: concern.id,
      entityName: `${concern.concernNumber} (${concern.studentName})`,
      changesSummary: `Reported confidential safeguarding concern #${concern.concernNumber} (ImmediateSafety: ${concern.immediateSafetyFlag})`,
      status: 'SUCCESS',
    });

    return concern;
  }

  public escalateConcern(
    concernId: string,
    targetRole: string,
    reason: string,
    session: UserSession | null
  ): SafeguardingConcern {
    if (!this.hasSafeguardingAccess(session)) {
      throw new Error('Unauthorized to escalate safeguarding concern.');
    }

    const concern = this.concerns.find((c) => c.id === concernId);
    if (!concern) throw new Error('Safeguarding concern not found.');

    const now = new Date().toISOString();
    concern.status = 'ACTION_REQUIRED';
    concern.updatedAt = now;

    concern.escalationHistory.unshift({
      escalatedFromRole: session?.activeRole || 'staff',
      escalatedToRole: targetRole,
      escalatedAt: now,
      escalatedByUserId: session?.userId || 'usr_staff',
      escalatedByUserName: session?.fullName || 'Authorized Staff',
      reason,
    });

    this.persist();

    auditService.log({
      organizationId: concern.organizationId,
      campusId: concern.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Authorized Staff',
      actorRole: session?.activeRole || 'principal',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: concern.id,
      entityName: concern.concernNumber,
      changesSummary: `Escalated safeguarding concern #${concern.concernNumber} to ${targetRole}. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return concern;
  }

  public closeConcern(
    concernId: string,
    resolutionNotes: string,
    session: UserSession | null
  ): SafeguardingConcern {
    if (!this.hasSafeguardingAccess(session)) {
      throw new Error('Unauthorized to close safeguarding concern.');
    }

    const concern = this.concerns.find((c) => c.id === concernId);
    if (!concern) throw new Error('Safeguarding concern not found.');

    const now = new Date().toISOString();
    concern.status = 'CLOSED';
    concern.closedAt = now;
    concern.closedByUserId = session?.userId;
    concern.closedByUserName = session?.fullName;
    concern.resolutionNotes = resolutionNotes;
    concern.updatedAt = now;

    this.persist();

    auditService.log({
      organizationId: concern.organizationId,
      campusId: concern.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Authorized Staff',
      actorRole: session?.activeRole || 'principal',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: concern.id,
      entityName: concern.concernNumber,
      changesSummary: `Closed safeguarding concern #${concern.concernNumber} with resolution notes.`,
      status: 'SUCCESS',
    });

    return concern;
  }
}

export const studentSafeguardingService = StudentSafeguardingService.getInstance();

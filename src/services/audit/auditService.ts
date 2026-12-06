/**
 * The Great Garden School OS - Immutable Audit Log Service
 */

import { AuditActionType, AuditFilterParams, AuditLogEntry, AuditEntityType } from '../../types/audit';
import { RoleType, UserSession } from '../../types/auth';
import { SEED_AUDIT_LOGS } from '../../db/seeds';
import { sanitizeLogPayload } from '../../utils/privacyAndSecurityUtil';

class AuditLogger {
  private logs: AuditLogEntry[] = [...SEED_AUDIT_LOGS];
  private listeners: Array<() => void> = [];

  public log(
    entryOrSession:
      | {
          organizationId?: string;
          campusId?: string;
          actorId: string;
          actorName: string;
          actorEmail?: string;
          actorRole: RoleType;
          action: AuditActionType;
          entityType: AuditLogEntry['entityType'];
          entityId: string;
          entityName?: string;
          previousState?: any;
          newState?: any;
          changesSummary?: string;
          details?: any;
          metadata?: any;
          status?: 'SUCCESS' | 'FAILURE' | 'WARNING';
        }
      | UserSession,
    action?: AuditActionType,
    entityType?: any,
    entityId?: string,
    entityName?: string,
    newState?: any,
    previousState?: any,
    changesSummary?: string
  ): AuditLogEntry {
    let entry: Partial<AuditLogEntry> = {};

    if ('userId' in entryOrSession) {
      const session = entryOrSession as UserSession;
      entry = {
        organizationId: session.organizationId,
        campusId: session.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: action as AuditActionType,
        entityType: entityType as AuditLogEntry['entityType'],
        entityId: entityId || 'unknown',
        entityName: entityName,
        newState: newState,
        previousState: previousState,
        changesSummary: changesSummary || (entityName ? `${action} on ${entityName}` : `${action} on ${entityId}`),
        status: 'SUCCESS',
      };
    } else {
      entry = entryOrSession;
    }

    const sanitizedNewState = sanitizeLogPayload(entry.newState);
    const sanitizedPrevState = sanitizeLogPayload(entry.previousState);
    const sanitizedDetails = sanitizeLogPayload(entry.details);
    const sanitizedMetadata = sanitizeLogPayload(entry.metadata);

    const newLog: AuditLogEntry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
      ipAddress: '127.0.0.1 (Local Session)',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'TGG-Server-Engine',
      deviceType: 'Desktop',
      status: entry.status || 'SUCCESS',
      organizationId: entry.organizationId || 'org_the_great_garden',
      actorId: entry.actorId || 'usr_system',
      actorName: entry.actorName || 'System Service',
      actorEmail: entry.actorEmail || 'system@thegreatgarden.edu',
      actorRole: entry.actorRole || 'super_admin',
      action: entry.action || 'CAMPUS_SETTINGS_UPDATED',
      entityType: entry.entityType || 'Campus',
      entityId: entry.entityId || 'system',
      ...entry,
      newState: sanitizedNewState,
      previousState: sanitizedPrevState,
      details: sanitizedDetails,
      metadata: sanitizedMetadata,
    };

    this.logs.unshift(newLog);
    this.notify();
    return newLog;
  }

  public logAction(
    session: UserSession | null | undefined,
    action: string,
    entityType: string,
    entityId: string,
    description: string,
    metadata?: any
  ): AuditLogEntry {
    return this.log(
      session || ({
        userId: 'usr_system',
        fullName: 'System Service',
        email: 'system@thegreatgarden.edu',
        activeRole: 'super_admin',
        organizationId: metadata?.organizationId || 'org_the_great_garden',
        campusId: metadata?.campusId,
      } as UserSession),
      action as any,
      entityType as any,
      entityId,
      description,
      undefined,
      undefined,
      description
    );
  }

  public getLogs(params?: Partial<AuditFilterParams>, session?: UserSession | null): AuditLogEntry[] {
    let filtered = [...this.logs];

    // Tenant and RBAC authorization check
    if (session && session.activeRole !== 'super_admin') {
      const isAuditAuthorized = ['school_admin', 'director', 'board_member', 'compliance_officer', 'auditor'].includes(session.activeRole);
      if (!isAuditAuthorized) {
        return []; // Non-compliance roles cannot view institutional audit trails
      }
      if (session.organizationId) {
        filtered = filtered.filter((l) => l.organizationId === session.organizationId);
      }
      if (session.campusId && !['school_admin', 'director'].includes(session.activeRole)) {
        filtered = filtered.filter((l) => l.campusId === session.campusId);
      }
    }

    if (params?.actorRole) {
      filtered = filtered.filter((l) => l.actorRole === params.actorRole);
    }
    if (params?.action) {
      filtered = filtered.filter((l) => l.action === params.action);
    }
    if (params?.entityType) {
      filtered = filtered.filter((l) => l.entityType === params.entityType);
    }
    if (params?.searchQuery) {
      const q = params.searchQuery.toLowerCase();
      filtered = filtered.filter(
        (l) =>
          l.actorName.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.entityId.toLowerCase().includes(q) ||
          (l.changesSummary && l.changesSummary.toLowerCase().includes(q))
      );
    }

    return filtered;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const auditService = new AuditLogger();
export const auditLogger = auditService;

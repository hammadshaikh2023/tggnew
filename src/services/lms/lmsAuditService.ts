/**
 * The Great Garden School OS - LMS Audit Service
 * Canonical audit trail recording for LMS lifecycle events.
 */

import { UserSession } from '../../types/auth';

export interface LMSAuditRecord {
  id: string;
  organizationId: string;
  campusId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  entity: 'COURSE' | 'MODULE' | 'LESSON' | 'CONTENT' | 'ACTIVITY' | 'QUIZ' | 'ATTEMPT' | 'DISCUSSION' | 'SESSION' | 'LESSON_PLAN' | 'SETTINGS';
  entityId: string;
  entityNumber?: string;
  timestamp: string; // ISO
  before?: any;
  after?: any;
  reason?: string;
}

class LMSAuditService {
  private auditLogs: LMSAuditRecord[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem('tgg_lms_audit_logs');
        if (data) {
          this.auditLogs = JSON.parse(data);
        }
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_audit_logs', JSON.stringify(this.auditLogs));
      }
    } catch {
      // Memory fallback
    }
  }

  public log(
    payload: {
      organizationId: string;
      campusId: string;
      action: string;
      entity: LMSAuditRecord['entity'];
      entityId: string;
      entityNumber?: string;
      before?: any;
      after?: any;
      reason?: string;
    },
    session?: UserSession | null
  ): LMSAuditRecord {
    const record: LMSAuditRecord = {
      id: `lms-aud-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      organizationId: payload.organizationId || session?.organizationId || 'org-main',
      campusId: payload.campusId || session?.campusId || 'campus-main',
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Automated',
      actorRole: session?.activeRole || 'system',
      action: payload.action,
      entity: payload.entity,
      entityId: payload.entityId,
      entityNumber: payload.entityNumber,
      timestamp: new Date().toISOString(),
      before: payload.before,
      after: payload.after,
      reason: payload.reason,
    };

    this.auditLogs.unshift(record);
    if (this.auditLogs.length > 2000) {
      this.auditLogs = this.auditLogs.slice(0, 2000);
    }
    this.saveToStorage();
    return record;
  }

  public getLogs(organizationId?: string, campusId?: string, entity?: LMSAuditRecord['entity']): LMSAuditRecord[] {
    return this.auditLogs.filter((log) => {
      if (organizationId && log.organizationId !== organizationId) return false;
      if (campusId && log.campusId !== campusId) return false;
      if (entity && log.entity !== entity) return false;
      return true;
    });
  }
}

export const lmsAuditService = new LMSAuditService();

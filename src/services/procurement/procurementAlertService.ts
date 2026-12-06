/**
 * The Great Garden School OS - Procurement Alert Center Service
 * Factual notifications for overdue approvals, delivery delays, compliance certificate
 * expiries, short/over-receipts, damaged stock, and three-way match reconciliation variances.
 */

import { ProcurementAlert } from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_PROCUREMENT_ALERTS } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  ALERTS: 'tgg_procurement_alerts_v1',
};

class ProcurementAlertService {
  private alerts: ProcurementAlert[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ALERTS);
      this.alerts = stored ? JSON.parse(stored) : [...SEED_PROCUREMENT_ALERTS];
    } catch {
      this.alerts = [...SEED_PROCUREMENT_ALERTS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(this.alerts));
    } catch {
      // Storage quota
    }
  }

  public getAllAlerts(params?: {
    organizationId?: string;
    campusId?: string;
    status?: string;
    category?: string;
    severity?: string;
  }): ProcurementAlert[] {
    let list = [...this.alerts];

    if (params?.organizationId) {
      list = list.filter((a) => a.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      list = list.filter((a) => a.campusId === params.campusId);
    }
    if (params?.status) {
      list = list.filter((a) => a.status === params.status);
    }
    if (params?.category) {
      list = list.filter((a) => a.category === params.category);
    }
    if (params?.severity) {
      list = list.filter((a) => a.severity === params.severity);
    }

    return list;
  }

  public acknowledgeAlert(id: string, session?: UserSession | null): ProcurementAlert {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) throw new Error(`Alert ${id} not found.`);

    alert.status = 'ACKNOWLEDGED';
    this.saveState();
    return alert;
  }

  public resolveAlert(id: string, session?: UserSession | null): ProcurementAlert {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) throw new Error(`Alert ${id} not found.`);

    alert.status = 'RESOLVED';
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedByUserId = session?.userId || 'usr_officer';
    this.saveState();

    auditService.log({
      action: 'PROCUREMENT_ALERT_RESOLVED' as any,
      organizationId: alert.organizationId,
      campusId: alert.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PROCUREMENT_ALERT' as any,
      entityId: alert.id,
      entityName: alert.title,
      changesSummary: `Resolved procurement alert: "${alert.title}"`,
      details: { alertId: alert.id, category: alert.category },
      status: 'SUCCESS',
    });

    return alert;
  }
}

export const procurementAlertService = new ProcurementAlertService();

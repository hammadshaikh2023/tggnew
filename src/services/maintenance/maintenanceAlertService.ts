/**
 * The Great Garden School OS - Maintenance Alert Center Service
 * Phase 18C: Multi-tenant automated alerts for SLA breaches, critical hazards,
 * overdue work orders, contract expiries, and downtime warnings.
 */

import {
  MaintenanceAlert,
  MaintenanceAlertSeverity,
} from '../../types/maintenance';
import { SEED_MAINTENANCE_ALERTS } from '../../db/maintenanceSeeds';

const STORAGE_KEY = 'tgg_maintenance_alerts_v1';

export class MaintenanceAlertService {
  private alerts: MaintenanceAlert[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.alerts = stored ? JSON.parse(stored) : [...SEED_MAINTENANCE_ALERTS];
    } catch {
      this.alerts = [...SEED_MAINTENANCE_ALERTS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.alerts));
    } catch {
      // Quota
    }
  }

  public getAllAlerts(params?: {
    organizationId?: string;
    campusId?: string;
    severity?: MaintenanceAlertSeverity;
    isResolved?: boolean;
  }): MaintenanceAlert[] {
    let list = [...this.alerts];

    if (params?.organizationId) {
      list = list.filter((a) => a.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      list = list.filter((a) => a.campusId === params.campusId);
    }
    if (params?.severity) {
      list = list.filter((a) => a.severity === params.severity);
    }
    if (params?.isResolved !== undefined) {
      list = list.filter((a) => a.isResolved === params.isResolved);
    }

    return list;
  }

  public resolveAlert(id: string, resolvedBy: string): MaintenanceAlert {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) throw new Error(`Alert "${id}" not found.`);

    alert.isResolved = true;
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedBy = resolvedBy;
    this.saveState();

    return alert;
  }

  public createAlert(alert: Omit<MaintenanceAlert, 'id' | 'createdAt' | 'isResolved'>): MaintenanceAlert {
    const newAlert: MaintenanceAlert = {
      ...alert,
      id: `m_alert_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isResolved: false,
      createdAt: new Date().toISOString(),
    };

    this.alerts.unshift(newAlert);
    this.saveState();
    return newAlert;
  }
}

export const maintenanceAlertService = new MaintenanceAlertService();

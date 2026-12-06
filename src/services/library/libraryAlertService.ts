/**
 * The Great Garden School OS - Library Alert & Operational Thresholds Service (Phase 14D)
 * Proactive anomaly detection across physical inventory discrepancies, circulation overdue spikes,
 * digital license expiration horizons, reservation bottlenecks, and collection maintenance backlog.
 */

import { LibraryAlert, LibraryAlertThresholdConfig } from '../../types/libraryAudit';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { libraryCirculationService } from './libraryCirculationService';
import { libraryService } from './libraryService';
import { SEED_LIBRARY_ALERTS, SEED_ALERT_THRESHOLDS } from '../../db/libraryAuditSeeds';

const STORAGE_KEYS = {
  ALERTS: 'tgg_library_alerts_v1',
  THRESHOLDS: 'tgg_library_alert_thresholds_v1',
};

export class LibraryAlertService {
  private static instance: LibraryAlertService;

  private alerts: LibraryAlert[] = [];
  private thresholds: LibraryAlertThresholdConfig = SEED_ALERT_THRESHOLDS;
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
    this.evaluateSystemHealth();
  }

  public static getInstance(): LibraryAlertService {
    if (!LibraryAlertService.instance) {
      LibraryAlertService.instance = new LibraryAlertService();
    }
    return LibraryAlertService.instance;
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

  private loadFromStorage() {
    try {
      const alertsData = localStorage.getItem(STORAGE_KEYS.ALERTS);
      this.alerts = alertsData ? JSON.parse(alertsData) : [...SEED_LIBRARY_ALERTS];

      const threshData = localStorage.getItem(STORAGE_KEYS.THRESHOLDS);
      this.thresholds = threshData ? JSON.parse(threshData) : { ...SEED_ALERT_THRESHOLDS };
    } catch (e) {
      console.error('Error loading library alerts storage:', e);
      this.alerts = [...SEED_LIBRARY_ALERTS];
      this.thresholds = { ...SEED_ALERT_THRESHOLDS };
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(this.alerts));
      localStorage.setItem(STORAGE_KEYS.THRESHOLDS, JSON.stringify(this.thresholds));
      this.notify();
    } catch (e) {
      console.error('Error saving library alerts storage:', e);
    }
  }

  // ==========================================
  // QUERIES & GETTERS
  // ==========================================

  public getAlerts(branchId?: string): LibraryAlert[] {
    if (!branchId || branchId === 'ALL') {
      return [...this.alerts];
    }
    return this.alerts.filter((a) => !a.branchId || a.branchId === branchId);
  }

  public getActiveAlertsCount(branchId?: string): number {
    return this.getAlerts(branchId).filter((a) => a.status === 'ACTIVE').length;
  }

  public getThresholds(): LibraryAlertThresholdConfig {
    return { ...this.thresholds };
  }

  public updateThresholds(
    newThresholds: Partial<LibraryAlertThresholdConfig>,
    session?: UserSession | null
  ): LibraryAlertThresholdConfig {
    this.thresholds = { ...this.thresholds, ...newThresholds };
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_SETTINGS_UPDATED' as any,
        'LibrarySettings' as any,
        'alert_thresholds',
        'Alert Thresholds',
        this.thresholds,
        undefined,
        'Updated operational alert thresholds for library monitoring'
      );
    }

    this.evaluateSystemHealth();
    return this.thresholds;
  }

  // ==========================================
  // ANOMALY EVALUATION ENGINE
  // ==========================================

  public evaluateSystemHealth(): void {
    const loans = libraryCirculationService.getLoans();
    const overdues = loans.filter((l) => l.status === 'OVERDUE');
    const copies = libraryService.getAllCopies();
    const lostCopies = copies.filter((c) => c.status === 'LOST');
    const damagedCopies = copies.filter((c) => c.status === 'DAMAGED');

    // 1. Overdue Loan Anomaly Check
    if (overdues.length >= this.thresholds.overdueCountThreshold) {
      const existing = this.alerts.find(
        (a) => a.type === 'OVERDUE_SPIKE' && a.status === 'ACTIVE'
      );
      if (!existing) {
        this.alerts.unshift({
          id: `alt_${Date.now()}_overdue`,
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          type: 'OVERDUE_SPIKE',
          severity: 'HIGH',
          title: 'High Overdue Loan Volume Detected',
          message: `${overdues.length} loans are actively overdue, exceeding system threshold (${this.thresholds.overdueCountThreshold}).`,
          metricValue: overdues.length,
          thresholdValue: this.thresholds.overdueCountThreshold,
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
          actionUrl: 'CIRCULATION_OVERDUE',
        });
      }
    }

    // 2. Lost Copies Anomaly
    if (lostCopies.length >= this.thresholds.lostCopiesMaxThreshold) {
      const existing = this.alerts.find(
        (a) => a.type === 'HIGH_LOST_COUNT' && a.status === 'ACTIVE'
      );
      if (!existing) {
        this.alerts.unshift({
          id: `alt_${Date.now()}_lost`,
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          type: 'HIGH_LOST_COUNT',
          severity: 'HIGH',
          title: 'Elevated Lost Copies Threshold Exceeded',
          message: `${lostCopies.length} physical copies are currently flagged LOST. Investigation required.`,
          metricValue: lostCopies.length,
          thresholdValue: this.thresholds.lostCopiesMaxThreshold,
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
          actionUrl: 'PHYSICAL_COPIES',
        });
      }
    }

    // 3. Maintenance / Damaged Copies Backlog
    if (damagedCopies.length >= this.thresholds.damagedCopiesMaxThreshold) {
      const existing = this.alerts.find(
        (a) => a.type === 'MAINTENANCE_BACKLOG' && a.status === 'ACTIVE'
      );
      if (!existing) {
        this.alerts.unshift({
          id: `alt_${Date.now()}_maint`,
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          type: 'MAINTENANCE_BACKLOG',
          severity: 'MEDIUM',
          title: 'Damaged Books Maintenance Queue Accumulation',
          message: `${damagedCopies.length} books in DAMAGED status await restoration or replacement fine recovery.`,
          metricValue: damagedCopies.length,
          thresholdValue: this.thresholds.damagedCopiesMaxThreshold,
          status: 'ACTIVE',
          createdAt: new Date().toISOString(),
          actionUrl: 'PHYSICAL_COPIES',
        });
      }
    }

    this.saveToStorage();
  }

  public runAnomalyScan(): LibraryAlert[] {
    this.evaluateSystemHealth();
    return this.getAlerts();
  }

  // ==========================================
  // ACTIONS
  // ==========================================

  public acknowledgeAlert(alertId: string, session?: UserSession | null): void {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (!alert) return;

    alert.status = 'ACKNOWLEDGED';
    alert.acknowledgedAt = new Date().toISOString();
    alert.acknowledgedBy = session?.fullName || 'Staff Member';
    this.saveToStorage();
  }

  public resolveAlert(alertId: string, resolutionNotes?: string, session?: UserSession | null): void {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (!alert) return;

    alert.status = 'RESOLVED';
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedBy = session?.fullName || 'Staff Member';
    alert.resolvedByName = session?.fullName || 'Staff Member';
    alert.resolutionNotes = resolutionNotes;
    this.saveToStorage();
  }

  public dismissAlert(alertId: string): void {
    this.alerts = this.alerts.filter((a) => a.id !== alertId);
    this.saveToStorage();
  }
}

export const libraryAlertService = LibraryAlertService.getInstance();

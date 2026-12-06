/**
 * The Great Garden School OS - Admissions Alert Center Service
 * Phase 16D: Factual operational alerts, anomaly detection, capacity warnings, and resolution workflow.
 * Strictly non-punitive and descriptive.
 */

import { AdmissionAlert, AlertCategory, AlertSeverity } from '../../types/admissionsIntelligence';
import { INITIAL_ALERTS } from './admissionsPhase16dSeedData';
import { admissionCycleService } from './admissionCycleService';
import { admissionOfferService } from './admissionOfferService';
import { admissionSlaService } from './admissionSlaService';
import { admissionEnrollmentConversionService } from './admissionEnrollmentConversionService';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEY = 'tgg_admission_alerts_v16d';

class AdmissionAlertService {
  private alerts: AdmissionAlert[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.alerts = JSON.parse(stored);
      } else {
        this.alerts = [...INITIAL_ALERTS];
        this.persist();
      }
    } catch {
      this.alerts = [...INITIAL_ALERTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.alerts));
    } catch (err) {
      console.warn('Failed to persist admission alerts:', err);
    }
  }

  public getAlerts(filters?: {
    organizationId?: string;
    campusId?: string;
    category?: AlertCategory;
    severity?: AlertSeverity;
    isResolved?: boolean;
    searchQuery?: string;
  }): AdmissionAlert[] {
    let list = [...this.alerts];

    if (filters?.organizationId) {
      list = list.filter((a) => a.organizationId === filters.organizationId);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((a) => !a.campusId || a.campusId === filters.campusId);
    }
    if (filters?.category) {
      list = list.filter((a) => a.category === filters.category);
    }
    if (filters?.severity) {
      list = list.filter((a) => a.severity === filters.severity);
    }
    if (filters?.isResolved !== undefined) {
      list = list.filter((a) => a.isResolved === filters.isResolved);
    }
    if (filters?.searchQuery) {
      const q = filters.searchQuery.toLowerCase().trim();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.reason.toLowerCase().includes(q) ||
          a.entityReference.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => {
      // Unresolved first, then critical, then latest
      if (a.isResolved !== b.isResolved) return a.isResolved ? 1 : -1;
      const sevWeight = { CRITICAL: 0, WARNING: 1, INFO: 2 };
      if (sevWeight[a.severity] !== sevWeight[b.severity]) {
        return sevWeight[a.severity] - sevWeight[b.severity];
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  public getAlertById(id: string): AdmissionAlert | undefined {
    return this.alerts.find((a) => a.id === id);
  }

  /**
   * Scans system for live operational alerts & anomalies.
   */
  public runLiveScan(orgId: string = 'org_the_great_garden', campusId?: string): AdmissionAlert[] {
    const offerings = admissionCycleService.getOfferings({ organizationId: orgId, campusId });
    const offers = admissionOfferService.getOffers({ organizationId: orgId, campusId });
    const slaRecords = admissionSlaService.evaluateSlaRecords(orgId, campusId);
    const conversions = admissionEnrollmentConversionService.getConversions({ organizationId: orgId, campusId });

    // 1. Capacity warnings
    for (const off of offerings) {
      const cap = off.applicationCapacity || 30;
      const activeOffers = offers.filter((o) => (o.offeringId === off.id || (o as unknown as { admissionOfferingId?: string }).admissionOfferingId === off.id) && (o.status === 'ISSUED' || o.status === 'ACCEPTED')).length;
      const pct = Math.round((activeOffers / cap) * 100);

      const alertId = `alt_cap_${off.id}`;
      const existing = this.alerts.find((a) => a.id === alertId);

      if (pct >= 90 && !existing) {
        this.alerts.unshift({
          id: alertId,
          organizationId: off.organizationId,
          campusId: off.campusId,
          campusName: off.campusName,
          category: 'CAPACITY',
          severity: pct >= 100 ? 'CRITICAL' : 'WARNING',
          title: `${off.displayName} at ${pct}% Capacity`,
          reason: `Reserved offers (${activeOffers}) have reached ${pct}% of planned capacity (${cap} seats).`,
          entityType: 'AdmissionOffering',
          entityId: off.id,
          entityReference: off.displayName,
          actionRecommendation: 'Review waitlist prioritization and prepare admissions freeze notice.',
          isAcknowledged: false,
          isResolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    // 2. Overdue SLA warnings
    const overdueSlas = slaRecords.filter((s) => s.status === 'OVERDUE');
    for (const s of overdueSlas) {
      const alertId = `alt_sla_${s.id}`;
      if (!this.alerts.some((a) => a.id === alertId)) {
        this.alerts.unshift({
          id: alertId,
          organizationId: s.organizationId,
          campusId: s.campusId,
          campusName: s.campusName,
          category: 'SLA',
          severity: 'WARNING',
          title: `Overdue SLA: ${s.slaRuleName}`,
          reason: s.exactCause || `Item exceeded SLA window by ${s.elapsedHours} hours.`,
          entityType: s.entityType,
          entityId: s.entityId,
          entityReference: s.entityReference,
          actionRecommendation: 'Assign dedicated officer to resolve bottleneck.',
          isAcknowledged: false,
          isResolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    // 3. Accepted offers missing conversion
    const acceptedOffers = offers.filter((o) => o.status === 'ACCEPTED');
    for (const ofr of acceptedOffers) {
      const hasConversion = conversions.some((c) => c.offerId === ofr.id);
      const alertId = `alt_conv_missing_${ofr.id}`;
      if (!hasConversion && !this.alerts.some((a) => a.id === alertId)) {
        this.alerts.unshift({
          id: alertId,
          organizationId: ofr.organizationId,
          campusId: ofr.campusId,
          campusName: ofr.campusName,
          category: 'ENROLLMENT',
          severity: 'WARNING',
          title: `Accepted Offer Missing Enrollment Conversion: #${ofr.offerNumber}`,
          reason: `Family accepted offer for ${ofr.applicantName}, but formal student conversion has not been initialized.`,
          entityType: 'AdmissionOffer',
          entityId: ofr.id,
          entityReference: `Offer #${ofr.offerNumber} (${ofr.applicantName})`,
          actionRecommendation: 'Open Enrollment Conversion Hub and proceed with identity resolution.',
          isAcknowledged: false,
          isResolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    this.persist();
    return this.getAlerts({ organizationId: orgId, campusId });
  }

  public acknowledgeAlert(id: string, session: UserSession | null): AdmissionAlert {
    const alert = this.getAlertById(id);
    if (!alert) throw new Error('Alert not found');

    alert.isAcknowledged = true;
    alert.acknowledgedByUserId = session?.userId || 'usr_admissions';
    alert.acknowledgedByUserName = session?.fullName || 'Admissions Staff';
    alert.acknowledgedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      organizationId: alert.organizationId,
      campusId: alert.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Staff',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'admission_officer',
      action: 'ADMISSIONS_ALERT_ACKNOWLEDGED',
      entityType: 'AdmissionAlert',
      entityId: alert.id,
      entityName: alert.title,
      changesSummary: `Acknowledged alert: "${alert.title}"`,
      status: 'SUCCESS',
    });

    return alert;
  }

  public resolveAlert(id: string, resolutionNotes: string, session: UserSession | null): AdmissionAlert {
    const alert = this.getAlertById(id);
    if (!alert) throw new Error('Alert not found');

    alert.isResolved = true;
    alert.resolvedByUserId = session?.userId || 'usr_admissions';
    alert.resolvedByUserName = session?.fullName || 'Admissions Staff';
    alert.resolvedAt = new Date().toISOString();
    alert.resolutionNotes = resolutionNotes;

    this.persist();

    auditService.log({
      organizationId: alert.organizationId,
      campusId: alert.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Staff',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'admission_officer',
      action: 'ADMISSIONS_ALERT_RESOLVED',
      entityType: 'AdmissionAlert',
      entityId: alert.id,
      entityName: alert.title,
      changesSummary: `Resolved alert "${alert.title}" with notes: ${resolutionNotes}`,
      status: 'SUCCESS',
    });

    return alert;
  }
}

export const admissionAlertService = new AdmissionAlertService();

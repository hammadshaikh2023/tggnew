/**
 * The Great Garden School OS - Admissions Campaign Attribution Service
 * Phase 16D: First-touch and latest-touch marketing attribution, conversion tracking, and campaign ROI analytics.
 * Strictly descriptive: does not infer or fabricate unrecorded touchpoints.
 */

import {
  CampaignAttributionRecord,
  CampaignPerformanceStats,
  AttributionChangeHistory,
} from '../../types/admissionsIntelligence';
import { AdmissionSource } from '../../types/admissions';
import { INITIAL_ATTRIBUTIONS } from './admissionsPhase16dSeedData';
import { admissionCampaignService } from './admissionCampaignService';
import { prospectService } from './prospectService';
import { admissionApplicationService } from './admissionApplicationService';
import { admissionOfferService } from './admissionOfferService';
import { admissionEnrollmentConversionService } from './admissionEnrollmentConversionService';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEY = 'tgg_admission_attributions_v16d';

class AdmissionAttributionService {
  private attributions: CampaignAttributionRecord[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.attributions = JSON.parse(stored);
      } else {
        this.attributions = [...INITIAL_ATTRIBUTIONS];
        this.persist();
      }
    } catch {
      this.attributions = [...INITIAL_ATTRIBUTIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.attributions));
    } catch (err) {
      console.warn('Failed to persist admission attributions:', err);
    }
  }

  public getAttributions(filters?: {
    organizationId?: string;
    campusId?: string;
    campaignId?: string;
  }): CampaignAttributionRecord[] {
    let list = [...this.attributions];
    if (filters?.organizationId) {
      list = list.filter((a) => a.organizationId === filters.organizationId);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((a) => a.campusId === filters.campusId);
    }
    if (filters?.campaignId) {
      list = list.filter(
        (a) =>
          a.firstTouchCampaignId === filters.campaignId ||
          a.latestTouchCampaignId === filters.campaignId
      );
    }
    return list;
  }

  public getAttributionByApplicationId(appId: string): CampaignAttributionRecord | undefined {
    return this.attributions.find((a) => a.applicationId === appId);
  }

  /**
   * Records or updates attribution for an intake applicant/application.
   */
  public recordTouch(
    payload: {
      organizationId: string;
      campusId: string;
      applicantId?: string;
      applicationId?: string;
      prospectId?: string;
      applicantName: string;
      source: AdmissionSource;
      campaignId?: string;
    },
    session: UserSession | null
  ): CampaignAttributionRecord {
    const existing = this.attributions.find(
      (a) =>
        (payload.applicationId && a.applicationId === payload.applicationId) ||
        (payload.applicantId && a.applicantId === payload.applicantId) ||
        (payload.prospectId && a.prospectId === payload.prospectId)
    );

    const campaign = payload.campaignId ? admissionCampaignService.getCampaignById(payload.campaignId) : undefined;
    const now = new Date().toISOString();

    if (!existing) {
      const newRecord: CampaignAttributionRecord = {
        id: `attr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        organizationId: payload.organizationId,
        campusId: payload.campusId,
        applicantId: payload.applicantId,
        applicationId: payload.applicationId,
        prospectId: payload.prospectId,
        applicantName: payload.applicantName,
        firstTouchSource: payload.source,
        firstTouchCampaignId: campaign?.id,
        firstTouchCampaignCode: campaign?.code,
        firstTouchRecordedAt: now,
        latestTouchSource: payload.source,
        latestTouchCampaignId: campaign?.id,
        latestTouchCampaignCode: campaign?.code,
        latestTouchRecordedAt: now,
        conversionMilestones: {},
        attributionHistory: [],
      };

      this.attributions.unshift(newRecord);
      this.persist();
      return newRecord;
    }

    // Preserve first touch, update latest touch with history audit
    const changeEntry: AttributionChangeHistory = {
      previousSource: existing.latestTouchSource,
      newSource: payload.source,
      previousCampaignId: existing.latestTouchCampaignId,
      newCampaignId: campaign?.id,
      changedAt: now,
      changedByUserId: session?.userId || 'usr_admissions',
      changedByUserName: session?.fullName || 'Admissions Staff',
      reason: 'Recorded latest interaction touchpoint',
    };

    existing.latestTouchSource = payload.source;
    existing.latestTouchCampaignId = campaign?.id;
    existing.latestTouchCampaignCode = campaign?.code;
    existing.latestTouchRecordedAt = now;
    existing.attributionHistory.push(changeEntry);

    if (payload.applicationId && !existing.applicationId) existing.applicationId = payload.applicationId;
    if (payload.applicantId && !existing.applicantId) existing.applicantId = payload.applicantId;

    this.persist();

    auditService.log({
      organizationId: existing.organizationId,
      campusId: existing.campusId,
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Staff',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'admission_officer',
      action: 'ATTRIBUTION_UPDATED',
      entityType: 'CampaignAttribution',
      entityId: existing.id,
      entityName: existing.applicantName,
      changesSummary: `Updated latest touch for ${existing.applicantName} to source ${payload.source} (${campaign?.code || 'No Campaign'})`,
      status: 'SUCCESS',
    });

    return existing;
  }

  /**
   * Computes comprehensive descriptive campaign performance statistics.
   */
  public getCampaignPerformanceStats(orgId: string = 'org_the_great_garden', campusId?: string): CampaignPerformanceStats[] {
    const campaigns = admissionCampaignService.getCampaigns({ organizationId: orgId, campusId });
    const applications = admissionApplicationService.getApplications({ organizationId: orgId, campusId });
    const offers = admissionOfferService.getOffers({ organizationId: orgId, campusId });
    const conversions = admissionEnrollmentConversionService.getConversions({ organizationId: orgId, campusId });
    const prospects = prospectService.getProspects({ organizationId: orgId, campusId });

    return campaigns.map((cmp) => {
      // Find all applications or prospects mapped to this campaign (by first or latest touch, or matching code/source)
      const matchedAttributions = this.attributions.filter(
        (attr) =>
          attr.firstTouchCampaignId === cmp.id ||
          attr.latestTouchCampaignId === cmp.id ||
          attr.firstTouchCampaignCode === cmp.code
      );

      const matchedAppIds = new Set(matchedAttributions.map((a) => a.applicationId).filter(Boolean));

      // Also match applications with same source if campaign was active during submission
      const directApps = applications.filter((app) => matchedAppIds.has(app.id) || (app.source === cmp.source && app.applicationDate >= cmp.startDate && app.applicationDate <= cmp.endDate));
      const directAppIds = new Set(directApps.map((a) => a.id));

      const matchedProspects = prospects.filter(
        (p) => p.source === cmp.source && p.inquiryDate >= cmp.startDate && p.inquiryDate <= cmp.endDate
      );

      const completeApps = directApps.filter((a) => a.completenessStatus === 'COMPLETE');
      const matchedOffers = offers.filter((o) => directAppIds.has(o.applicationId));
      const acceptedOffers = matchedOffers.filter((o) => o.status === 'ACCEPTED');
      const enrolled = conversions.filter((c) => directAppIds.has(c.applicationId) && c.conversionStatus === 'COMPLETED');

      const budgetAmountMinor = cmp.budgetAmountMinor || 0;
      const actualSpendMinor = cmp.actualSpendMinor || 0;
      const appCount = directApps.length;
      const enrolledCount = enrolled.length;

      const costPerApp = appCount > 0 && actualSpendMinor > 0 ? Math.round(actualSpendMinor / appCount) : 0;
      const costPerEnrollment = enrolledCount > 0 && actualSpendMinor > 0 ? Math.round(actualSpendMinor / enrolledCount) : 0;

      return {
        campaignId: cmp.id,
        campaignCode: cmp.code,
        campaignName: cmp.name,
        source: cmp.source,
        medium: cmp.medium,
        status: cmp.status,
        prospectsCount: matchedProspects.length,
        applicationsCount: appCount,
        completeApplicationsCount: completeApps.length,
        offersIssuedCount: matchedOffers.length,
        offersAcceptedCount: acceptedOffers.length,
        enrolledStudentsCount: enrolledCount,
        budgetAmountMinor,
        actualSpendMinor,
        costPerApplicationMinor: costPerApp,
        costPerEnrollmentMinor: costPerEnrollment,
        currency: cmp.currency || 'USD',
      };
    });
  }
}

export const admissionAttributionService = new AdmissionAttributionService();

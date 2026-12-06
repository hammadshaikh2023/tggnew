/**
 * The Great Garden School OS - Admissions Operational SLA Engine
 * Phase 16D: Factual operational turn-around monitoring across prospects, reviews, and offers.
 * Strictly descriptive: identifies bottlenecks and exact delay causes without punitive staff ranking.
 */

import {
  AdmissionSlaRule,
  AdmissionSlaRecord,
  SlaStatus,
  SlaItemType,
} from '../../types/admissionsIntelligence';
import { INITIAL_SLA_RULES } from './admissionsPhase16dSeedData';
import { prospectService } from './prospectService';
import { admissionApplicationService } from './admissionApplicationService';
import { admissionOfferService } from './admissionOfferService';
import { admissionInterviewService } from './admissionInterviewService';
import { admissionDocumentService } from './admissionDocumentService';

const SLA_RULES_STORAGE_KEY = 'tgg_admission_sla_rules_v16d';

class AdmissionSlaService {
  private rules: AdmissionSlaRule[] = [];

  constructor() {
    this.loadRules();
  }

  private loadRules(): void {
    try {
      const stored = localStorage.getItem(SLA_RULES_STORAGE_KEY);
      this.rules = stored ? JSON.parse(stored) : [...INITIAL_SLA_RULES];
      if (!stored) this.persistRules();
    } catch {
      this.rules = [...INITIAL_SLA_RULES];
    }
  }

  private persistRules(): void {
    try {
      localStorage.setItem(SLA_RULES_STORAGE_KEY, JSON.stringify(this.rules));
    } catch (err) {
      console.warn('Failed to persist SLA rules:', err);
    }
  }

  public getRules(): AdmissionSlaRule[] {
    return [...this.rules];
  }

  public getRuleByType(type: SlaItemType): AdmissionSlaRule | undefined {
    return this.rules.find((r) => r.itemType === type && r.isActive);
  }

  public updateRule(id: string, updates: Partial<AdmissionSlaRule>): AdmissionSlaRule {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('SLA rule not found');
    this.rules[idx] = { ...this.rules[idx], ...updates };
    this.persistRules();
    return this.rules[idx];
  }

  /**
   * Generates live, real-time SLA records by evaluating actual operational entities.
   */
  public evaluateSlaRecords(orgId: string = 'org_the_great_garden', campusId?: string): AdmissionSlaRecord[] {
    const records: AdmissionSlaRecord[] = [];
    const now = Date.now();

    // 1. Evaluate Prospects (Initial Contact target: 24h)
    const prospectRule = this.getRuleByType('PROSPECT_CONTACT');
    if (prospectRule) {
      const prospects = prospectService.getProspects({ organizationId: orgId, campusId });
      for (const p of prospects) {
        if (p.status === 'NEW') {
          const startedAt = new Date(p.inquiryDate || p.createdAt).getTime();
          const dueAt = startedAt + prospectRule.targetHours * 3600 * 1000;
          const warningAt = dueAt - prospectRule.warningHours * 3600 * 1000;
          const elapsedHours = Math.round((now - startedAt) / (3600 * 1000));
          const remainingHours = Math.round((dueAt - now) / (3600 * 1000));

          let status: SlaStatus = 'ON_TRACK';
          let exactCause = 'Inquiry logged; awaiting initial outreach call or welcome email';

          if (now > dueAt) {
            status = 'OVERDUE';
            exactCause = `No contact logged within ${prospectRule.targetHours}h SLA window (elapsed ${elapsedHours}h)`;
          } else if (now >= warningAt) {
            status = 'DUE_SOON';
            exactCause = `Due soon: only ${remainingHours} hours remaining to meet 24h initial contact SLA`;
          }

          records.push({
            id: `sla_prospect_${p.id}`,
            organizationId: p.organizationId,
            campusId: p.campusId,
            campusName: p.campusName,
            slaRuleId: prospectRule.id,
            slaRuleName: prospectRule.name,
            itemType: 'PROSPECT_CONTACT',
            entityType: 'PROSPECT',
            entityId: p.id,
            entityReference: `${p.parentName} (${p.childFirstName} ${p.childLastName})`,
            assignedUserId: p.assignedUserId,
            assignedUserName: p.assignedUserName,
            startedAt: new Date(startedAt).toISOString(),
            dueAt: new Date(dueAt).toISOString(),
            warningAt: new Date(warningAt).toISOString(),
            status,
            elapsedHours,
            remainingHours,
            exactCause,
          });
        }
      }
    }

    // 2. Evaluate Submitted Applications (Admin Review target: 48h)
    const reviewRule = this.getRuleByType('APPLICATION_REVIEW');
    if (reviewRule) {
      const applications = admissionApplicationService.getApplications({ organizationId: orgId, campusId });
      for (const a of applications) {
        if (a.status === 'SUBMITTED' || a.status === 'UNDER_ADMIN_REVIEW') {
          const startedAt = new Date(a.submissionDate || a.applicationDate).getTime();
          const dueAt = startedAt + reviewRule.targetHours * 3600 * 1000;
          const warningAt = dueAt - reviewRule.warningHours * 3600 * 1000;
          const elapsedHours = Math.round((now - startedAt) / (3600 * 1000));
          const remainingHours = Math.round((dueAt - now) / (3600 * 1000));

          let status: SlaStatus = 'ON_TRACK';
          let exactCause = 'Application submitted; awaiting formal officer verification and completeness sign-off';

          if (now > dueAt) {
            status = 'OVERDUE';
            exactCause = `Initial administrative review pending beyond 48h limit (${elapsedHours}h elapsed)`;
          } else if (now >= warningAt) {
            status = 'DUE_SOON';
            exactCause = `Review window closes in ${remainingHours}h`;
          }

          records.push({
            id: `sla_app_${a.id}`,
            organizationId: a.organizationId,
            campusId: a.campusId,
            campusName: a.campusName,
            slaRuleId: reviewRule.id,
            slaRuleName: reviewRule.name,
            itemType: 'APPLICATION_REVIEW',
            entityType: 'APPLICATION',
            entityId: a.id,
            entityReference: `#${a.applicationNumber} (${a.applicantName})`,
            assignedUserId: a.assignedAdmissionsOfficerId,
            assignedUserName: a.assignedAdmissionsOfficerName || 'Unassigned Staff',
            startedAt: new Date(startedAt).toISOString(),
            dueAt: new Date(dueAt).toISOString(),
            warningAt: new Date(warningAt).toISOString(),
            status,
            elapsedHours,
            remainingHours,
            exactCause,
          });
        }
      }
    }

    // 3. Evaluate Unverified Uploaded Documents (Verification target: 72h)
    const docRule = this.getRuleByType('DOCUMENT_VERIFICATION');
    if (docRule) {
      const pendingDocs = admissionDocumentService.getDocuments()
        .filter((d) => d.organizationId === orgId && (!campusId || d.campusId === campusId) && d.verificationStatus === 'PENDING');

      for (const doc of pendingDocs) {
        const startedAt = new Date(doc.uploadedAt).getTime();
        const dueAt = startedAt + docRule.targetHours * 3600 * 1000;
        const warningAt = dueAt - docRule.warningHours * 3600 * 1000;
        const elapsedHours = Math.round((now - startedAt) / (3600 * 1000));
        const remainingHours = Math.round((dueAt - now) / (3600 * 1000));

        let status: SlaStatus = 'ON_TRACK';
        let exactCause = 'Document uploaded; awaiting compliance verification against academic record standards';

        if (now > dueAt) {
          status = 'OVERDUE';
          exactCause = `Verification delayed beyond ${docRule.targetHours}h SLA (${elapsedHours}h elapsed)`;
        } else if (now >= warningAt) {
          status = 'DUE_SOON';
          exactCause = `Document verification due within ${remainingHours}h`;
        }

        records.push({
          id: `sla_doc_${doc.id}`,
          organizationId: doc.organizationId,
          campusId: doc.campusId,
          campusName: 'Campus Intake',
          slaRuleId: docRule.id,
          slaRuleName: docRule.name,
          itemType: 'DOCUMENT_VERIFICATION',
          entityType: 'DOCUMENT',
          entityId: doc.id,
          entityReference: `${doc.documentName || doc.fileName} (${doc.documentType})`,
          startedAt: new Date(startedAt).toISOString(),
          dueAt: new Date(dueAt).toISOString(),
          warningAt: new Date(warningAt).toISOString(),
          status,
          elapsedHours,
          remainingHours,
          exactCause,
        });
      }
    }

    // 4. Evaluate Issued Offers (Response target: 7 days)
    const offerRule = this.getRuleByType('OFFER_RESPONSE');
    if (offerRule) {
      const offers = admissionOfferService.getOffers({ organizationId: orgId, campusId });
      for (const ofr of offers) {
        if (ofr.status === 'ISSUED') {
          const startedAt = new Date(ofr.issueDate || ofr.createdAt).getTime();
          const dueAt = new Date(ofr.expiryDate).getTime();
          const warningAt = dueAt - offerRule.warningHours * 3600 * 1000;
          const elapsedHours = Math.round((now - startedAt) / (3600 * 1000));
          const remainingHours = Math.round((dueAt - now) / (3600 * 1000));

          let status: SlaStatus = 'ON_TRACK';
          let exactCause = 'Formal offer issued; awaiting family acceptance or deposit submission';

          if (now > dueAt) {
            status = 'OVERDUE';
            exactCause = `Offer passed formal expiry deadline on ${ofr.expiryDate}`;
          } else if (now >= warningAt) {
            status = 'DUE_SOON';
            exactCause = `Offer expires in ${Math.max(1, remainingHours)} hours`;
          }

          records.push({
            id: `sla_ofr_${ofr.id}`,
            organizationId: ofr.organizationId,
            campusId: ofr.campusId,
            campusName: ofr.campusName,
            slaRuleId: offerRule.id,
            slaRuleName: offerRule.name,
            itemType: 'OFFER_RESPONSE',
            entityType: 'OFFER',
            entityId: ofr.id,
            entityReference: `Offer #${ofr.offerNumber} (${ofr.applicantName})`,
            startedAt: new Date(startedAt).toISOString(),
            dueAt: new Date(dueAt).toISOString(),
            warningAt: new Date(warningAt).toISOString(),
            status,
            elapsedHours,
            remainingHours,
            exactCause,
          });
        }
      }
    }

    return records.sort((a, b) => {
      // Prioritize overdue, then due soon, then on track
      const priority = { OVERDUE: 0, DUE_SOON: 1, ON_TRACK: 2, COMPLETED: 3, PAUSED: 4, NOT_APPLICABLE: 5 };
      if (priority[a.status] !== priority[b.status]) {
        return priority[a.status] - priority[b.status];
      }
      return a.remainingHours - b.remainingHours;
    });
  }
}

export const admissionSlaService = new AdmissionSlaService();

/**
 * The Great Garden School OS - Admission Decision Service
 * Strict human-authorized decision workflow, immutable decision records, and manual override tracking.
 */

import {
  AdmissionDecisionRecord,
  AdmissionDecisionType,
  AdmissionApplication,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { admissionApplicationService } from './admissionApplicationService';
import { admissionEvaluationCalculationService } from './admissionEvaluationCalculationService';
import { admissionWaitlistService } from './admissionWaitlistService';

const STORAGE_KEY = 'tgg_admissions_decisions';

class AdmissionDecisionService {
  private decisions: AdmissionDecisionRecord[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.decisions = JSON.parse(stored);
      }
    } catch {
      this.decisions = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.decisions));
    } catch (e) {
      console.warn('Failed to persist decisions', e);
    }
  }

  public getDecisions(filter?: {
    organizationId?: string;
    campusId?: string;
    cycleId?: string;
    offeringId?: string;
    decision?: AdmissionDecisionType;
    applicationId?: string;
  }): AdmissionDecisionRecord[] {
    return this.decisions.filter((d) => {
      if (filter?.organizationId && d.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && d.campusId !== filter.campusId && d.campusId !== 'all') return false;
      if (filter?.cycleId && d.cycleId !== filter.cycleId) return false;
      if (filter?.offeringId && d.offeringId !== filter.offeringId) return false;
      if (filter?.decision && d.decision !== filter.decision) return false;
      if (filter?.applicationId && d.applicationId !== filter.applicationId) return false;
      return true;
    });
  }

  public getDecisionForApplication(applicationId: string): AdmissionDecisionRecord | undefined {
    return this.decisions.find((d) => d.applicationId === applicationId);
  }

  /**
   * Finalize a human-authorized admission decision.
   * Enforces no automatic admissions; records the decision maker's identity, rationale, and score snapshot.
   */
  public finalizeDecision(
    application: AdmissionApplication,
    decision: AdmissionDecisionType,
    params: {
      reasonCategory: string;
      reasonDetails: string;
      hasManualOverride?: boolean;
      overrideReason?: string;
    },
    session?: UserSession | null
  ): AdmissionDecisionRecord {
    // Check if immutable decision record already exists
    const existing = this.decisions.find((d) => d.applicationId === application.id);
    if (existing && existing.isLocked) {
      throw new Error(`A finalized decision (${existing.decision}) already exists for this application and is locked.`);
    }

    const evalSummary = admissionEvaluationCalculationService.getSummaryForApplication(application.id);

    const record: AdmissionDecisionRecord = {
      id: `dec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: application.organizationId,
      campusId: application.campusId,
      cycleId: application.admissionCycleId,
      offeringId: application.admissionOfferingId,
      applicationId: application.id,
      applicantId: application.applicantId,
      applicantName: application.applicantName,
      decision,
      decisionDate: new Date().toISOString().split('T')[0],
      decisionMakerUserId: session?.userId || 'user_adm_director',
      decisionMakerUserName: session?.fullName || 'Admissions Review Board Chair',
      decisionMakerRole: session?.activeRole || 'principal',
      reasonCategory: params.reasonCategory,
      reasonDetails: params.reasonDetails,
      evaluationScoreSnapshot: evalSummary?.calculatedScore || 0,
      evaluationPlanVersion: evalSummary?.planVersion || 1,
      hasManualOverride: !!params.hasManualOverride,
      overrideReason: params.overrideReason,
      approvedAt: new Date().toISOString(),
      isLocked: true,
      createdAt: new Date().toISOString(),
    };

    this.decisions.push(record);
    this.persist();

    // Update application state machine
    if (decision === 'OFFER') {
      admissionApplicationService.transitionStatus(
        application.id,
        'READY_FOR_DECISION',
        `Admission approved by ${record.decisionMakerUserName}. Ready for Offer Issuance.`,
        session
      );
    } else if (decision === 'WAITLIST') {
      admissionApplicationService.transitionStatus(
        application.id,
        'WAITLISTED',
        `Placed on waitlist: ${params.reasonDetails}`,
        session
      );
      // Create waitlist entry
      admissionWaitlistService.addToWaitlist(
        {
          organizationId: application.organizationId,
          campusId: application.campusId,
          cycleId: application.admissionCycleId,
          offeringId: application.admissionOfferingId,
          offeringName: application.offeringDisplayName,
          applicationId: application.id,
          applicantId: application.applicantId,
          applicantName: application.applicantName,
          priorityCategory: application.priorityCategory,
          notes: params.reasonDetails,
        },
        session
      );
    } else if (decision === 'REJECT') {
      admissionApplicationService.transitionStatus(
        application.id,
        'REJECTED',
        `Application rejected: ${params.reasonDetails}`,
        session
      );
    } else if (decision === 'WITHDRAWN') {
      admissionApplicationService.transitionStatus(
        application.id,
        'WITHDRAWN',
        `Application withdrawn: ${params.reasonDetails}`,
        session
      );
    }

    auditService.log(
      getAuditSession(session, record.decisionMakerUserName, record.decisionMakerUserId),
      record.hasManualOverride
        ? ('ADMISSION_DECISION_OVERRIDDEN' as any)
        : ('ADMISSION_DECISION_FINALIZED' as any),
      'AdmissionDecisionRecord' as any,
      record.id,
      `${record.decision} - ${record.applicantName}`,
      {
        decision: record.decision,
        reasonCategory: record.reasonCategory,
        hasManualOverride: record.hasManualOverride,
        overrideReason: record.overrideReason,
        scoreSnapshot: record.evaluationScoreSnapshot,
      }
    );

    return record;
  }

  public seedDecisions(seedList: AdmissionDecisionRecord[]): void {
    if (this.decisions.length === 0) {
      this.decisions = [...seedList];
      this.persist();
    }
  }
}

export const admissionDecisionService = new AdmissionDecisionService();

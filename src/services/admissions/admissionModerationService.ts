/**
 * The Great Garden School OS - Admission Moderation & Calibration Service
 * Evaluator scoring distributions, cross-panel variance analysis, and correction requests.
 */

import {
  AdmissionEvaluationCorrectionRequest,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { admissionAssessmentService } from './admissionAssessmentService';

const STORAGE_KEY = 'tgg_admissions_corrections';

class AdmissionModerationService {
  private corrections: AdmissionEvaluationCorrectionRequest[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.corrections = JSON.parse(stored);
      }
    } catch {
      this.corrections = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.corrections));
    } catch (e) {
      console.warn('Failed to persist moderation data', e);
    }
  }

  public getCorrectionRequests(filter?: {
    organizationId?: string;
    campusId?: string;
    status?: 'REQUESTED' | 'REVIEW' | 'APPROVED' | 'REJECTED';
    applicationId?: string;
  }): AdmissionEvaluationCorrectionRequest[] {
    return this.corrections.filter((c) => {
      if (filter?.organizationId && c.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && c.campusId !== filter.campusId && c.campusId !== 'all') return false;
      if (filter?.status && c.status !== filter.status) return false;
      if (filter?.applicationId && c.applicationId !== filter.applicationId) return false;
      return true;
    });
  }

  public requestScoreCorrection(
    params: {
      organizationId: string;
      campusId: string;
      applicationId: string;
      evaluationResultId: string;
      reason: string;
      originalScore: number;
      proposedScore: number;
    },
    session?: UserSession | null
  ): AdmissionEvaluationCorrectionRequest {
    const req: AdmissionEvaluationCorrectionRequest = {
      id: `corr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: params.organizationId,
      campusId: params.campusId,
      applicationId: params.applicationId,
      evaluationResultId: params.evaluationResultId,
      requestedByUserId: session?.userId || 'user_evaluator_01',
      requestedByUserName: session?.fullName || 'Assigned Evaluator',
      reason: params.reason,
      originalScore: params.originalScore,
      proposedScore: params.proposedScore,
      status: 'REQUESTED',
      createdAt: new Date().toISOString(),
    };

    this.corrections.push(req);
    this.persist();

    auditService.log(
      getAuditSession(session, req.requestedByUserName, req.requestedByUserId),
      'ADMISSION_EVALUATION_CORRECTION_REQUESTED' as any,
      'AdmissionEvaluationCorrection' as any,
      req.id,
      `Correction for Result ${req.evaluationResultId}`,
      {
        originalScore: req.originalScore,
        proposedScore: req.proposedScore,
        reason: req.reason,
      }
    );

    return req;
  }

  public resolveCorrectionRequest(
    requestId: string,
    action: 'APPROVED' | 'REJECTED',
    reviewNotes: string,
    session?: UserSession | null
  ): AdmissionEvaluationCorrectionRequest {
    const req = this.corrections.find((c) => c.id === requestId);
    if (!req) throw new Error(`Correction request ${requestId} not found.`);

    req.status = action;
    req.reviewedByUserId = session?.userId || 'user_adm_director';
    req.reviewedByUserName = session?.fullName || 'Admissions Moderation Chair';
    req.reviewNotes = reviewNotes;
    req.resolvedAt = new Date().toISOString();

    if (action === 'APPROVED') {
      // Find assessment result and update it with audit trail
      const results = admissionAssessmentService.getResultsForAssessment(req.applicationId); // or by resultId
      const matchingRes = results.find((r) => r.id === req.evaluationResultId);
      if (matchingRes) {
        matchingRes.rawScore = req.proposedScore;
        matchingRes.normalizedScore =
          matchingRes.maxScore > 0 ? (req.proposedScore / matchingRes.maxScore) * 100 : 0;
        matchingRes.status = 'REVISED';
        matchingRes.comments = `${matchingRes.comments || ''} [Moderation Approved: ${reviewNotes}]`;
      }
    }

    this.persist();

    auditService.log(
      getAuditSession(session, req.reviewedByUserName, req.reviewedByUserId),
      'ADMISSION_EVALUATION_CORRECTION_RESOLVED' as any,
      'AdmissionEvaluationCorrection' as any,
      req.id,
      `Moderation ${action}`,
      {
        action,
        reviewNotes,
        originalScore: req.originalScore,
        approvedScore: req.proposedScore,
      }
    );

    return req;
  }

  /**
   * Statistical calibration: Evaluator grading distribution and anomaly detection.
   */
  public getCalibrationMetrics(orgId: string, campusId?: string) {
    // Gather all assessment results across the campus
    const filter = { organizationId: orgId, campusId };
    const assessments = admissionAssessmentService.getAssessments(filter);

    let totalScored = 0;
    let sumScorePct = 0;
    const evaluatorScores: Record<string, { name: string; count: number; sumPct: number; scores: number[] }> = {};

    assessments.forEach((a) => {
      if (a.percentageScore !== undefined) {
        totalScored += 1;
        sumScorePct += a.percentageScore;
        const invigilator = a.invigilatorUserName || 'Default Evaluator';
        if (!evaluatorScores[invigilator]) {
          evaluatorScores[invigilator] = { name: invigilator, count: 0, sumPct: 0, scores: [] };
        }
        evaluatorScores[invigilator].count += 1;
        evaluatorScores[invigilator].sumPct += a.percentageScore;
        evaluatorScores[invigilator].scores.push(a.percentageScore);
      }
    });

    const averageCampusScore = totalScored > 0 ? Math.round((sumScorePct / totalScored) * 10) / 10 : 0;

    const evaluatorStats = Object.values(evaluatorScores).map((e) => {
      const avg = Math.round((e.sumPct / e.count) * 10) / 10;
      const variance = Math.round(
        (e.scores.reduce((acc, val) => acc + Math.pow(val - avg, 2), 0) / e.count) * 10
      ) / 10;
      return {
        evaluatorName: e.name,
        evaluationsCount: e.count,
        averageScore: avg,
        variance,
        deviationFromCampusMean: Math.round((avg - averageCampusScore) * 10) / 10,
        leniencyIndex: avg > averageCampusScore + 8 ? 'HIGH_LENIENCY' : avg < averageCampusScore - 8 ? 'STRICT' : 'BALANCED',
      };
    });

    return {
      totalEvaluated: totalScored,
      averageCampusScore,
      evaluatorStats,
      pendingCorrections: this.corrections.filter((c) => c.status === 'REQUESTED').length,
    };
  }

  public seedCorrections(seedList: AdmissionEvaluationCorrectionRequest[]): void {
    if (this.corrections.length === 0) {
      this.corrections = [...seedList];
      this.persist();
    }
  }
}

export const admissionModerationService = new AdmissionModerationService();

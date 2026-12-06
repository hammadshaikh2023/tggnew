/**
 * The Great Garden School OS - Admission Evaluation Calculation Service
 * Deterministic scoring engine with criteria weighting, normalization, rubrics, and thresholds.
 */

import {
  AdmissionEvaluationPlan,
  ApplicationEvaluationSummary,
  CriterionScoreDetail,
  EvaluationCompletenessStatus,
  AdmissionApplication,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { admissionAssessmentService } from './admissionAssessmentService';
import { admissionInterviewService } from './admissionInterviewService';
import { admissionEvaluationPlanService } from './admissionEvaluationPlanService';

const STORAGE_KEY = 'tgg_admissions_evaluation_summaries';

class AdmissionEvaluationCalculationService {
  private summaries: Record<string, ApplicationEvaluationSummary> = {}; // Keyed by applicationId

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.summaries = JSON.parse(stored);
      }
    } catch {
      this.summaries = {};
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.summaries));
    } catch (e) {
      console.warn('Failed to persist evaluation summaries', e);
    }
  }

  public getSummaryForApplication(applicationId: string): ApplicationEvaluationSummary | undefined {
    return this.summaries[applicationId];
  }

  /**
   * Deterministically calculate the evaluation score for an application based on the Plan's criteria.
   */
  public calculateEvaluation(
    application: AdmissionApplication,
    session?: UserSession | null
  ): ApplicationEvaluationSummary {
    const plan = admissionEvaluationPlanService.getActivePlanForOffering(application.admissionOfferingId);
    if (!plan) {
      // Return a blank summary if no plan configured
      const emptySummary: ApplicationEvaluationSummary = {
        applicationId: application.id,
        planId: 'none',
        planVersion: 1,
        calculatedScore: 0,
        totalMaxScore: 100,
        passingThreshold: 60,
        isPassing: false,
        criteriaScores: [],
        completeness: 'NOT_STARTED',
        calculatedAt: new Date().toISOString(),
      };
      this.summaries[application.id] = emptySummary;
      return emptySummary;
    }

    const assessment = admissionAssessmentService.getAssessmentForApplication(application.id);
    const assessmentResults = assessment ? admissionAssessmentService.getResultsForAssessment(assessment.id) : [];
    const interview = admissionInterviewService.getInterviewForApplication(application.id);

    const criteriaScores: CriterionScoreDetail[] = [];
    let completedRequiredCount = 0;
    let totalRequiredCount = 0;

    for (const crit of plan.criteria) {
      if (crit.required) totalRequiredCount += 1;

      let rawScore = 0;
      let maxScore = crit.maxScore || 100;
      let hasData = false;

      // Map scores based on evaluation method
      if (crit.method === 'WRITTEN_TEST' || crit.method === 'MANUAL_ASSESSMENT' || crit.category === 'ACADEMIC_READINESS') {
        const matchingResult = assessmentResults.find((r) => r.criterionId === crit.id || r.criterionId === crit.code);
        if (matchingResult) {
          rawScore = matchingResult.rawScore;
          maxScore = matchingResult.maxScore || crit.maxScore;
          hasData = true;
        } else if (assessment && assessment.percentageScore !== undefined) {
          // Fallback to overall assessment percentage if individual criterion is unlinked
          rawScore = Math.round((assessment.percentageScore / 100) * crit.maxScore);
          hasData = true;
        }
      } else if (crit.method === 'INTERVIEW' || crit.category === 'INTERVIEW') {
        if (interview && interview.overallScore !== undefined) {
          rawScore = Math.round((interview.overallScore / (interview.maxScore || 100)) * crit.maxScore);
          hasData = true;
        }
      } else if (crit.method === 'RUBRIC' && crit.rubricLevels && crit.rubricLevels.length > 0) {
        const matchingResult = assessmentResults.find((r) => r.criterionId === crit.id);
        if (matchingResult) {
          rawScore = matchingResult.rawScore;
          hasData = true;
        }
      } else if (crit.method === 'DOCUMENT_REVIEW' || crit.category === 'PRIOR_ACADEMIC_RECORD') {
        // Prior record score mapped from application completeness or form rating
        rawScore = Math.round((application.completenessScore / 100) * crit.maxScore);
        hasData = true;
      }

      if (hasData && crit.required) {
        completedRequiredCount += 1;
      }

      const normalizedScore = maxScore > 0 ? Math.round((rawScore / maxScore) * 10000) / 100 : 0;
      const weightedScore = Math.round((normalizedScore * (crit.weight / 100)) * 100) / 100;
      const passed = crit.passingScore ? rawScore >= crit.passingScore : normalizedScore >= 50;

      criteriaScores.push({
        criterionId: crit.id,
        criterionName: crit.name,
        category: crit.category,
        weight: crit.weight,
        rawScore,
        maxScore,
        normalizedScore,
        weightedScore,
        passed,
        required: crit.required,
        method: crit.method,
      });
    }

    const calculatedTotalScore = Math.round(
      criteriaScores.reduce((sum, c) => sum + c.weightedScore, 0) * 10
    ) / 10;

    let completeness: EvaluationCompletenessStatus = 'NOT_STARTED';
    if (completedRequiredCount === 0) {
      completeness = 'NOT_STARTED';
    } else if (completedRequiredCount < totalRequiredCount) {
      completeness = 'IN_PROGRESS';
    } else {
      completeness = 'COMPLETE';
    }

    const summary: ApplicationEvaluationSummary = {
      applicationId: application.id,
      planId: plan.id,
      planVersion: plan.version,
      calculatedScore: calculatedTotalScore,
      totalMaxScore: 100,
      passingThreshold: plan.passingThreshold,
      isPassing: calculatedTotalScore >= plan.passingThreshold,
      criteriaScores,
      completeness,
      calculatedAt: new Date().toISOString(),
    };

    this.summaries[application.id] = summary;
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_EVALUATION_CALCULATED' as any,
      'AdmissionApplication' as any,
      application.id,
      application.applicantName,
      {
        planVersion: plan.version,
        calculatedScore: calculatedTotalScore,
        isPassing: summary.isPassing,
        completeness,
      }
    );

    return summary;
  }

  public seedSummaries(seedData: Record<string, ApplicationEvaluationSummary>): void {
    if (Object.keys(this.summaries).length === 0) {
      this.summaries = { ...seedData };
      this.persist();
    }
  }
}

export const admissionEvaluationCalculationService = new AdmissionEvaluationCalculationService();

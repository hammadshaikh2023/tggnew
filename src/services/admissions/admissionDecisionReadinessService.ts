/**
 * The Great Garden School OS - Admission Decision Readiness Service
 * Factual decision-readiness evaluation with exhaustive milestone checklist validation.
 */

import {
  AdmissionApplication,
  Applicant,
  DecisionReadiness,
  DecisionReadinessChecklistItem,
} from '../../types/admissions';
import { admissionEligibilityService } from './admissionEligibilityService';
import { admissionAssessmentService } from './admissionAssessmentService';
import { admissionInterviewService } from './admissionInterviewService';
import { admissionEvaluationCalculationService } from './admissionEvaluationCalculationService';
import { admissionDocumentService } from './admissionDocumentService';

class AdmissionDecisionReadinessService {
  /**
   * Factually checks whether an application has completed all evaluation prerequisites
   * required prior to human decision authorization.
   */
  public evaluateReadiness(
    application: AdmissionApplication,
    applicant: Applicant
  ): DecisionReadiness {
    const checklist: DecisionReadinessChecklistItem[] = [];

    // 1. Application Completeness
    const appComplete = application.completenessScore >= 80 || application.completenessStatus === 'COMPLETE';
    checklist.push({
      code: 'FORM_COMPLETENESS',
      label: 'Application Form Completion (>= 80%)',
      satisfied: appComplete,
      details: `Current score: ${application.completenessScore}% (${application.completenessStatus})`,
      isRequired: true,
    });

    // 2. Documents Verification
    const docs = admissionDocumentService.getDocumentsForApplication(application.id);
    const hasBirthCert = docs.some(
      (d) => d.documentType === 'BIRTH_CERTIFICATE' && (d.verificationStatus === 'VERIFIED' || d.verificationStatus === 'PENDING')
    );
    checklist.push({
      code: 'REQUIRED_DOCUMENTS',
      label: 'Identity & Mandatory Verification Documents',
      satisfied: docs.length > 0 && hasBirthCert,
      details: `${docs.length} uploaded document(s), Identity: ${hasBirthCert ? 'Verified/Submitted' : 'Missing'}`,
      isRequired: true,
    });

    // 3. Eligibility Engine Check
    const eligibility = admissionEligibilityService.getCheckForApplication(application.id);
    const isEligible = eligibility ? eligibility.status === 'ELIGIBLE' : false;
    checklist.push({
      code: 'ELIGIBILITY_CHECK',
      label: 'Institutional Eligibility Compliance (Age/Grade/Deadlines)',
      satisfied: isEligible,
      details: eligibility
        ? `Status: ${eligibility.status}${eligibility.failedRules.length ? ' - Failed: ' + eligibility.failedRules.join(', ') : ''}`
        : 'Pending Eligibility Evaluation',
      isRequired: true,
    });

    // 4. Entrance Assessment Completion
    const assessment = admissionAssessmentService.getAssessmentForApplication(application.id);
    const assessmentDone = assessment
      ? assessment.status === 'COMPLETED' && assessment.attendanceStatus === 'PRESENT'
      : false;
    checklist.push({
      code: 'ENTRANCE_ASSESSMENT',
      label: 'Entrance Academic Assessment',
      satisfied: assessmentDone,
      details: assessment
        ? `Status: ${assessment.status}, Attendance: ${assessment.attendanceStatus}, Score: ${assessment.percentageScore ?? 'Pending'}%`
        : 'Not scheduled / Not taken',
      isRequired: true,
    });

    // 5. Interview & Panel Evaluation
    const interview = admissionInterviewService.getInterviewForApplication(application.id);
    const interviewDone = interview ? interview.status === 'COMPLETED' : false;
    checklist.push({
      code: 'PANEL_INTERVIEW',
      label: 'Interviews & Panel Evaluation',
      satisfied: interviewDone,
      details: interview
        ? `Status: ${interview.status}, Outcome: ${interview.outcome || 'Pending'}, Score: ${interview.overallScore ?? 'N/A'}/100`
        : 'Not scheduled / Incomplete',
      isRequired: true,
    });

    // 6. Evaluation Calculation & Summary
    const summary = admissionEvaluationCalculationService.getSummaryForApplication(application.id);
    const evalDone = summary ? summary.completeness === 'COMPLETE' : false;
    checklist.push({
      code: 'EVALUATION_CALCULATION',
      label: 'Weighted Evaluation Scoring & Threshold Evaluation',
      satisfied: evalDone,
      details: summary
        ? `Calculated Score: ${summary.calculatedScore}% (Threshold: ${summary.passingThreshold}%, Meets: ${summary.isPassing ? 'Yes' : 'No'})`
        : 'Evaluation Not Calculated',
      isRequired: true,
    });

    const isReady = checklist.filter((item) => item.isRequired).every((item) => item.satisfied);

    return {
      applicationId: application.id,
      isReady,
      status: isReady ? 'READY_FOR_DECISION' : 'NOT_READY',
      checklist,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

export const admissionDecisionReadinessService = new AdmissionDecisionReadinessService();

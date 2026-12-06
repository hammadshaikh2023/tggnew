/**
 * The Great Garden School OS - Phase 16C Enrollment Eligibility Service
 * Evaluates comprehensive pre-conversion prerequisites and returns structured checklist
 * with precise blocking reasons.
 */

import {
  AdmissionApplication,
  AdmissionOffer,
  EnrollmentEligibilityResult,
  EnrollmentEligibilityChecklistItem,
} from '../../types/admissions';
import { admissionConditionService } from './admissionConditionService';
import { studentIdentityResolutionService } from './studentIdentityResolutionService';
import { guardianIdentityResolutionService } from './guardianIdentityResolutionService';
import { admissionBillingIntegrationService } from './admissionBillingIntegrationService';
import { academicYearService } from '../academic/academicYearService';
import { classSectionService } from '../academic/classSectionService';

export class EnrollmentEligibilityService {
  private static instance: EnrollmentEligibilityService;

  private constructor() {}

  public static getInstance(): EnrollmentEligibilityService {
    if (!EnrollmentEligibilityService.instance) {
      EnrollmentEligibilityService.instance = new EnrollmentEligibilityService();
    }
    return EnrollmentEligibilityService.instance;
  }

  /**
   * Run rigorous factual verification on an application and offer before conversion.
   */
  public evaluateEligibility(
    application: AdmissionApplication,
    offer?: AdmissionOffer,
    targetSectionId?: string
  ): EnrollmentEligibilityResult {
    const checklist: EnrollmentEligibilityChecklistItem[] = [];
    const blockingIssues: string[] = [];

    // 1. Offer Existence & Acceptance
    if (!offer) {
      checklist.push({
        code: 'OFFER_EXISTS',
        label: 'Formal Admission Offer Issued',
        satisfied: false,
        details: 'No formal admission offer record found for this application.',
        isRequired: true,
      });
      blockingIssues.push('Formal admission offer is missing.');
    } else {
      checklist.push({
        code: 'OFFER_EXISTS',
        label: `Formal Offer #${offer.offerNumber}`,
        satisfied: true,
        details: `Issued on ${offer.issueDate} for Grade: ${offer.offeredGrade}`,
        isRequired: true,
      });

      const isAccepted = offer.status === 'ACCEPTED' || offer.status === 'CONVERTED';
      checklist.push({
        code: 'OFFER_ACCEPTED',
        label: 'Offer Accepted by Guardian/Applicant',
        satisfied: isAccepted,
        details: isAccepted
          ? `Accepted on ${offer.responseDate || 'record'} by ${offer.respondedByUserName || 'Guardian'}`
          : `Current offer status is ${offer.status}. An accepted offer is required.`,
        isRequired: true,
      });
      if (!isAccepted) {
        blockingIssues.push(`Admission offer has not been accepted (status: ${offer.status}).`);
      }

      // Check Offer Expiry
      const now = new Date();
      const expiry = new Date(offer.expiryDate);
      const isExpired = !isAccepted && expiry < now;
      checklist.push({
        code: 'OFFER_VALID',
        label: 'Offer Validity & Expiry',
        satisfied: !isExpired,
        details: isExpired ? `Offer expired on ${offer.expiryDate}.` : `Valid through ${offer.expiryDate}.`,
        isRequired: true,
      });
      if (isExpired) {
        blockingIssues.push('Admission offer has expired. Extension or re-issue required.');
      }
    }

    // 2. Application Status
    const isAppEligible =
      application.status === 'OFFER_ACCEPTED' ||
      application.status === 'ENROLLED' ||
      application.status === 'OFFERED';
    checklist.push({
      code: 'APP_STATUS',
      label: 'Application State Machine Readiness',
      satisfied: isAppEligible,
      details: `Current application status: ${application.status}`,
      isRequired: true,
    });
    if (!isAppEligible) {
      blockingIssues.push(`Application status (${application.status}) is not eligible for enrollment conversion.`);
    }

    // 3. Offer Conditions Verification & Waivers
    if (offer) {
      const conditionReport = admissionConditionService.areAllConditionsSatisfied(offer.id);
      checklist.push({
        code: 'CONDITIONS_SATISFIED',
        label: 'Required Offer Conditions Satisfied or Waived',
        satisfied: conditionReport.satisfied,
        details: conditionReport.satisfied
          ? 'All mandatory conditions verified or officially waived.'
          : `${conditionReport.pendingCount} pending condition(s): ${conditionReport.blockingConditions.join('; ')}`,
        isRequired: true,
      });
      if (!conditionReport.satisfied) {
        blockingIssues.push(`Pending offer conditions: ${conditionReport.blockingConditions.join('; ')}`);
      }
    }

    // 4. Student Identity Resolution (Duplicate Check)
    const studentResolution = studentIdentityResolutionService.getResolution(application.id);
    const isStudentResolved = Boolean(studentResolution && studentResolution.action !== 'FLAG_FOR_REVIEW');
    checklist.push({
      code: 'STUDENT_IDENTITY_RESOLVED',
      label: 'Student Identity Resolution & Duplicate Check',
      satisfied: isStudentResolved,
      details: studentResolution
        ? `Resolved as ${studentResolution.action} (${studentResolution.matchedStudentName || 'Confirmed New Student'}) by ${studentResolution.resolvedByUserName}`
        : 'Duplicate review pending human verification.',
      isRequired: true,
    });
    if (!isStudentResolved) {
      blockingIssues.push('Student identity duplicate check must be reviewed and resolved before conversion.');
    }

    // 5. Guardian Identity Resolution
    const guardianResolution = guardianIdentityResolutionService.getResolution(application.id, 0);
    const isGuardianResolved = Boolean(guardianResolution && guardianResolution.action !== 'FLAG_FOR_REVIEW');
    checklist.push({
      code: 'GUARDIAN_IDENTITY_RESOLVED',
      label: 'Primary Guardian Identity & Household Resolution',
      satisfied: isGuardianResolved,
      details: guardianResolution
        ? `Resolved as ${guardianResolution.action} (${guardianResolution.matchedGuardianName || 'New Guardian Profile'}) by ${guardianResolution.resolvedByUserName}`
        : 'Guardian matching pending verification.',
      isRequired: true,
    });
    if (!isGuardianResolved) {
      blockingIssues.push('Primary guardian identity resolution required to prevent duplicate accounts.');
    }

    // 6. Academic Year & Grade Structure
    const activeYears = academicYearService.getAllAcademicYears();
    const hasAcademicYear = activeYears.length > 0;
    checklist.push({
      code: 'ACADEMIC_YEAR_OPEN',
      label: 'Target Academic Session Available',
      satisfied: hasAcademicYear,
      details: hasAcademicYear ? `Active sessions: ${activeYears.map((y) => y.name).join(', ')}` : 'No active academic year configured.',
      isRequired: true,
    });
    if (!hasAcademicYear) {
      blockingIssues.push('No open academic year available for placement.');
    }

    // 7. Finance Eligibility
    const finStatus = admissionBillingIntegrationService.evaluateFinancialEligibility(application.id, offer?.id || '');
    checklist.push({
      code: 'FINANCE_CLEARED',
      label: 'Admission Billing & Deposit Requirements',
      satisfied: finStatus.satisfied,
      details: finStatus.details,
      isRequired: true,
    });
    if (!finStatus.satisfied) {
      blockingIssues.push(`Financial condition blocking: ${finStatus.details}`);
    }

    return {
      applicationId: application.id,
      offerId: offer?.id || '',
      isEligible: blockingIssues.length === 0,
      status: blockingIssues.length === 0 ? 'READY' : 'NOT_READY',
      checklist,
      blockingIssues,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

export const enrollmentEligibilityService = EnrollmentEligibilityService.getInstance();

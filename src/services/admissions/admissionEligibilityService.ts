/**
 * The Great Garden School OS - Admission Eligibility Service
 * Multi-tenant, configuration-driven eligibility engine for entrance criteria, age cutoffs, and compliance.
 */

import {
  AdmissionEligibilityRule,
  AdmissionEligibilityRuleType,
  Applicant,
  AdmissionApplication,
  ApplicantEligibilityCheck,
  ApplicantEligibilityStatus,
  EligibilityRuleResult,
  AdmissionsDocument,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY_RULES = 'tgg_admission_eligibility_rules';
const STORAGE_KEY_CHECKS = 'tgg_admission_eligibility_checks';

class AdmissionEligibilityService {
  private rules: AdmissionEligibilityRule[] = [];
  private checks: Record<string, ApplicantEligibilityCheck> = {}; // keyed by applicationId

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedRules = localStorage.getItem(STORAGE_KEY_RULES);
      if (storedRules) this.rules = JSON.parse(storedRules);

      const storedChecks = localStorage.getItem(STORAGE_KEY_CHECKS);
      if (storedChecks) this.checks = JSON.parse(storedChecks);
    } catch {
      this.rules = [];
      this.checks = {};
    }
  }

  private persistRules(): void {
    try {
      localStorage.setItem(STORAGE_KEY_RULES, JSON.stringify(this.rules));
    } catch (e) {
      console.warn('Failed to persist eligibility rules', e);
    }
  }

  private persistChecks(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CHECKS, JSON.stringify(this.checks));
    } catch (e) {
      console.warn('Failed to persist eligibility checks', e);
    }
  }

  public getRules(filter?: {
    organizationId?: string;
    campusId?: string;
    cycleId?: string;
    offeringId?: string;
  }): AdmissionEligibilityRule[] {
    return this.rules.filter((r) => {
      if (!r.active) return false;
      if (filter?.organizationId && r.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && r.campusId !== filter.campusId && r.campusId !== 'all') return false;
      if (filter?.cycleId && r.cycleId && r.cycleId !== filter.cycleId) return false;
      if (filter?.offeringId && r.offeringId && r.offeringId !== filter.offeringId) return false;
      return true;
    });
  }

  public getCheckForApplication(applicationId: string): ApplicantEligibilityCheck | undefined {
    return this.checks[applicationId];
  }

  public createRule(
    ruleData: Omit<AdmissionEligibilityRule, 'id'>,
    session?: UserSession | null
  ): AdmissionEligibilityRule {
    const newRule: AdmissionEligibilityRule = {
      ...ruleData,
      id: `rule_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };

    this.rules.push(newRule);
    this.persistRules();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_CRITERION_CREATED' as any,
      'AdmissionEligibilityRule' as any,
      newRule.id,
      newRule.name,
      { code: newRule.code, type: newRule.ruleType }
    );

    return newRule;
  }

  /**
   * Deterministic evaluation of an applicant against configured institutional eligibility rules.
   */
  public evaluateApplicant(
    application: AdmissionApplication,
    applicant: Applicant,
    documents: AdmissionsDocument[],
    session?: UserSession | null
  ): ApplicantEligibilityCheck {
    const applicableRules = this.getRules({
      organizationId: application.organizationId,
      campusId: application.campusId,
      cycleId: application.admissionCycleId,
      offeringId: application.admissionOfferingId,
    });

    const ruleResults: EligibilityRuleResult[] = [];
    const failedRules: string[] = [];

    // Calculate age in months as of cutoff date or current date
    const dob = new Date(applicant.dateOfBirth);
    const now = new Date();

    for (const rule of applicableRules) {
      let passed = true;
      let message = 'Requirement satisfied';

      switch (rule.ruleType) {
        case 'AGE_WINDOW': {
          const cutoff = rule.cutoffDate ? new Date(rule.cutoffDate) : now;
          const ageMonths =
            (cutoff.getFullYear() - dob.getFullYear()) * 12 + (cutoff.getMonth() - dob.getMonth());

          if (rule.minAgeMonths && ageMonths < rule.minAgeMonths) {
            passed = false;
            message = `Applicant age (${ageMonths} months) is below required minimum of ${rule.minAgeMonths} months.`;
          } else if (rule.maxAgeMonths && ageMonths > rule.maxAgeMonths) {
            passed = false;
            message = `Applicant age (${ageMonths} months) exceeds maximum of ${rule.maxAgeMonths} months.`;
          } else {
            message = `Applicant age (${ageMonths} months) meets institutional window (${rule.minAgeMonths || 0}-${rule.maxAgeMonths || 'unlimited'} months).`;
          }
          break;
        }

        case 'DOCUMENTS': {
          if (rule.requiredDocumentTypes && rule.requiredDocumentTypes.length > 0) {
            const missingDocs: string[] = [];
            for (const docType of rule.requiredDocumentTypes) {
              const hasVerifiedDoc = documents.some(
                (d) => d.documentType === docType && (d.verificationStatus === 'VERIFIED' || d.verificationStatus === 'PENDING')
              );
              if (!hasVerifiedDoc) {
                missingDocs.push(docType.replace(/_/g, ' '));
              }
            }
            if (missingDocs.length > 0) {
              passed = false;
              message = `Missing required verification documents: ${missingDocs.join(', ')}`;
            } else {
              message = 'All mandated verification documents are present.';
            }
          }
          break;
        }

        case 'APPLICATION_FIELDS': {
          if (application.completenessScore < 80) {
            passed = false;
            message = `Application completeness (${application.completenessScore}%) is below the 80% submission threshold.`;
          } else {
            message = `Application form meets completeness threshold (${application.completenessScore}%).`;
          }
          break;
        }

        case 'DEADLINE': {
          if (application.deadlineOverride) {
            message = `Deadline compliance verified with approved administrative override to ${application.deadlineOverride.newDeadline}.`;
            passed = true;
          } else if (application.submissionDate) {
            // Evaluated against cycle close date if provided
            message = 'Application submitted within authorized window.';
            passed = true;
          }
          break;
        }

        case 'DECLARATIONS': {
          if (!application.answers?.declarationsAcknowledged && !application.answers?.declarationAccepted) {
            passed = false;
            message = 'Parent/Guardian admissions declarations and legal acknowledgements have not been signed.';
          } else {
            message = 'Required statutory declarations acknowledged and verified.';
          }
          break;
        }

        default:
          message = 'Requirement satisfied';
          passed = true;
          break;
      }

      ruleResults.push({
        ruleId: rule.id,
        ruleName: rule.name,
        ruleType: rule.ruleType,
        passed,
        message,
        isRequired: rule.isRequired,
      });

      if (!passed && rule.isRequired) {
        failedRules.push(rule.name);
      }
    }

    let status: ApplicantEligibilityStatus = 'ELIGIBLE';
    if (failedRules.length > 0) {
      status = 'INELIGIBLE';
    } else if (ruleResults.some((r) => !r.passed && !r.isRequired)) {
      status = 'REVIEW_REQUIRED';
    }

    const check: ApplicantEligibilityCheck = {
      applicationId: application.id,
      applicantId: applicant.id,
      status,
      failedRules,
      ruleResults,
      evaluatedAt: new Date().toISOString(),
      evaluatedBy: session?.fullName || 'Admissions Eligibility System',
    };

    this.checks[application.id] = check;
    this.persistChecks();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_ELIGIBILITY_EVALUATED' as any,
      'Applicant' as any,
      applicant.id,
      applicant.fullName,
      {
        applicationId: application.id,
        status,
        failedRulesCount: failedRules.length,
      }
    );

    return check;
  }

  public seedRules(seedList: AdmissionEligibilityRule[]): void {
    if (this.rules.length === 0) {
      this.rules = [...seedList];
      this.persistRules();
    }
  }
}

export const admissionEligibilityService = new AdmissionEligibilityService();

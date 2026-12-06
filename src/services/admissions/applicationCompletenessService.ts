/**
 * The Great Garden School OS - Application Completeness & Verification Engine
 * Audits an application across Identity, Guardians, Academic History, Forms, Documents, and Declarations.
 */

import {
  AdmissionApplication,
  Applicant,
  ApplicationCompletenessStatus,
  CompletenessEvaluation,
  CompletenessItemCheck,
} from '../../types/admissions';
import { applicationFormService } from './applicationFormService';

class ApplicationCompletenessService {
  public evaluate(
    application: AdmissionApplication,
    applicant: Applicant,
    documentsCount: number = 0,
    hasVerifiedBirthCert: boolean = false
  ): CompletenessEvaluation {
    const items: CompletenessItemCheck[] = [];

    // 1. Identity Check
    const hasName = Boolean(applicant.firstName && applicant.lastName);
    items.push({
      id: 'chk_identity_name',
      category: 'IDENTITY',
      title: 'Applicant Legal Name',
      isSatisfied: hasName,
      isRequired: true,
      details: hasName ? `${applicant.fullName}` : 'Missing first or last name',
    });

    const hasDob = Boolean(applicant.dateOfBirth);
    items.push({
      id: 'chk_identity_dob',
      category: 'IDENTITY',
      title: 'Date of Birth Verification',
      isSatisfied: hasDob,
      isRequired: true,
      details: hasDob ? `DOB: ${applicant.dateOfBirth}` : 'Date of birth is required',
    });

    const hasGender = Boolean(applicant.gender);
    items.push({
      id: 'chk_identity_gender',
      category: 'IDENTITY',
      title: 'Gender Specification',
      isSatisfied: hasGender,
      isRequired: true,
      details: hasGender ? `Gender: ${applicant.gender}` : 'Gender is required',
    });

    // 2. Guardian Check
    const primaryGuardian = applicant.guardians.find((g) => g.isPrimary) || applicant.guardians[0];
    const hasPrimaryGuardian = Boolean(primaryGuardian);
    items.push({
      id: 'chk_guardian_primary',
      category: 'GUARDIAN',
      title: 'Primary Guardian Designation',
      isSatisfied: hasPrimaryGuardian,
      isRequired: true,
      details: hasPrimaryGuardian
        ? `${primaryGuardian.fullName} (${primaryGuardian.relationship})`
        : 'At least one primary guardian must be registered',
    });

    const hasGuardianContact = Boolean(
      primaryGuardian?.email && (primaryGuardian?.phone || primaryGuardian?.alternatePhone)
    );
    items.push({
      id: 'chk_guardian_contact',
      category: 'GUARDIAN',
      title: 'Guardian Contact Information (Phone & Email)',
      isSatisfied: hasGuardianContact,
      isRequired: true,
      details: hasGuardianContact
        ? `${primaryGuardian?.email} | ${primaryGuardian?.phone}`
        : 'Primary guardian phone and email are required',
    });

    // 3. Academic Background Check
    const isHigherGrade = !['grade_kg', 'grade_nursery', 'grade_prek'].includes(
      application.gradeLevelId.toLowerCase()
    );
    const hasPriorSchool = Boolean(applicant.previousSchool);
    items.push({
      id: 'chk_academic_priorschool',
      category: 'ACADEMIC',
      title: 'Prior Schooling Record (Grades 1+)',
      isSatisfied: isHigherGrade ? hasPriorSchool : true,
      isRequired: isHigherGrade,
      details: isHigherGrade
        ? hasPriorSchool
          ? `Previous: ${applicant.previousSchool}`
          : 'Prior school name required for Grade 1 and above'
        : 'Exempt for Early Childhood',
    });

    // 4. Form Fields Check
    const template = applicationFormService.getTemplateById(application.formVersionId) ||
      applicationFormService.getTemplateForGrade(application.gradeLevelId);

    if (template) {
      for (const section of template.sections) {
        for (const field of section.fields) {
          if (field.required) {
            const val = application.answers[field.fieldCode];
            const isFilled = val !== undefined && val !== null && String(val).trim().length > 0;
            items.push({
              id: `chk_fld_${field.fieldCode}`,
              category: 'FORM_FIELDS',
              title: `${field.label}`,
              isSatisfied: isFilled,
              isRequired: true,
              details: isFilled ? 'Provided' : 'Required form question unanswered',
            });
          }
        }
      }
    }

    // 5. Declarations Check
    const declarationAcknowledged = Boolean(application.answers['declarationsAcknowledged']);
    items.push({
      id: 'chk_declaration',
      category: 'DECLARATION',
      title: 'Institutional Family Consent & Declaration',
      isSatisfied: declarationAcknowledged,
      isRequired: true,
      details: declarationAcknowledged ? 'Signed and confirmed' : 'Consent declaration must be accepted',
    });

    // 6. Documents Check
    const hasDocuments = documentsCount > 0;
    items.push({
      id: 'chk_documents_uploaded',
      category: 'DOCUMENTS',
      title: 'Mandatory Verification Documents',
      isSatisfied: hasDocuments,
      isRequired: true,
      details: hasDocuments
        ? `${documentsCount} document(s) registered${hasVerifiedBirthCert ? ' (Birth Certificate Verified)' : ''}`
        : 'Required supporting documents not yet uploaded',
    });

    // Tally score
    const requiredItems = items.filter((i) => i.isRequired);
    const satisfiedRequired = requiredItems.filter((i) => i.isSatisfied).length;
    const score = Math.round((satisfiedRequired / requiredItems.length) * 100);

    let status: ApplicationCompletenessStatus = 'INCOMPLETE';
    if (score === 100) {
      status = 'COMPLETE';
    } else if (score >= 70) {
      status = 'REVIEW_REQUIRED';
    }

    return {
      applicationId: application.id,
      status,
      score,
      totalRequired: requiredItems.length,
      satisfiedRequired,
      items,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

export const applicationCompletenessService = new ApplicationCompletenessService();

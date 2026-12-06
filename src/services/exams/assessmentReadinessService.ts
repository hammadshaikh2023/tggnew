/**
 * The Great Garden School OS - Assessment Readiness & Validation Engine (Phase 11A)
 * Evaluates whether an assessment definition is mathematically and structurally complete
 * before it can transition from DRAFT / CONFIGURING to READY (and be locked).
 */

import {
  AssessmentModel,
  ReadinessCheckResult,
  ReadinessIssue,
} from '../../types/exam';
import { gradingSchemeService } from './gradingSchemeService';

export class AssessmentReadinessService {
  private static instance: AssessmentReadinessService;

  private constructor() {}

  public static getInstance(): AssessmentReadinessService {
    if (!AssessmentReadinessService.instance) {
      AssessmentReadinessService.instance = new AssessmentReadinessService();
    }
    return AssessmentReadinessService.instance;
  }

  /**
   * Run comprehensive readiness checks on an assessment definition
   */
  public evaluateReadiness(assessment: AssessmentModel): ReadinessCheckResult {
    const blockers: ReadinessIssue[] = [];
    const warnings: ReadinessIssue[] = [];

    // 1. Basic Metadata Validation
    if (!assessment.name?.trim()) {
      blockers.push({
        code: 'MISSING_NAME',
        message: 'Assessment title/name is required.',
        severity: 'BLOCKER',
        category: 'METADATA',
      });
    }

    if (!assessment.code?.trim()) {
      blockers.push({
        code: 'MISSING_CODE',
        message: 'Assessment official code is required.',
        severity: 'BLOCKER',
        category: 'METADATA',
      });
    }

    if (!assessment.academicYearId) {
      blockers.push({
        code: 'MISSING_ACADEMIC_YEAR',
        message: 'An Academic Year must be assigned.',
        severity: 'BLOCKER',
        category: 'METADATA',
      });
    }

    if (!assessment.examTypeId) {
      blockers.push({
        code: 'MISSING_EXAM_TYPE',
        message: 'A master Exam Type must be selected.',
        severity: 'BLOCKER',
        category: 'METADATA',
      });
    }

    if (!assessment.startDate) {
      blockers.push({
        code: 'MISSING_START_DATE',
        message: 'Examination start date is required.',
        severity: 'BLOCKER',
        category: 'SCHEDULE',
      });
    }

    if (!assessment.endDate) {
      blockers.push({
        code: 'MISSING_END_DATE',
        message: 'Examination end date is required.',
        severity: 'BLOCKER',
        category: 'SCHEDULE',
      });
    }

    if (assessment.startDate && assessment.endDate) {
      const start = new Date(assessment.startDate);
      const end = new Date(assessment.endDate);
      if (start > end) {
        blockers.push({
          code: 'INVALID_DATE_RANGE',
          message: `Start date (${assessment.startDate}) cannot be after end date (${assessment.endDate}).`,
          severity: 'BLOCKER',
          category: 'SCHEDULE',
        });
      }
    }

    // 2. Scope Validation
    if (!assessment.scopeType) {
      blockers.push({
        code: 'MISSING_SCOPE_TYPE',
        message: 'Assessment scope type (Whole School, Academic Level, Class, or Section) must be specified.',
        severity: 'BLOCKER',
        category: 'SCOPE',
      });
    } else {
      if (
        (assessment.scopeType === 'ENTIRE_CLASS' || assessment.scopeType === 'SPECIFIC_SECTION') &&
        !assessment.classId
      ) {
        blockers.push({
          code: 'MISSING_CLASS_SELECTION',
          message: 'Target academic class must be specified for class-scoped assessments.',
          severity: 'BLOCKER',
          category: 'SCOPE',
        });
      }

      if (
        assessment.scopeType === 'SPECIFIC_SECTION' &&
        (!assessment.sectionIds || assessment.sectionIds.length === 0)
      ) {
        blockers.push({
          code: 'MISSING_SECTIONS',
          message: 'At least one target section must be selected for section-scoped assessments.',
          severity: 'BLOCKER',
          category: 'SCOPE',
        });
      }

      if (
        assessment.scopeType === 'ACADEMIC_LEVEL' &&
        !assessment.academicLevelId
      ) {
        blockers.push({
          code: 'MISSING_ACADEMIC_LEVEL',
          message: 'Target Academic Level must be selected for level-scoped assessments.',
          severity: 'BLOCKER',
          category: 'SCOPE',
        });
      }
    }

    // 3. Grading Scheme Validation
    if (
      assessment.gradingMethod === 'LETTER_GRADE' ||
      assessment.gradingMethod === 'GPA'
    ) {
      if (!assessment.gradingSchemeId) {
        blockers.push({
          code: 'MISSING_GRADING_SCHEME',
          message: `A Grading Scheme must be assigned when using ${assessment.gradingMethod}.`,
          severity: 'BLOCKER',
          category: 'GRADING',
        });
      } else {
        const scheme = gradingSchemeService.getGradingSchemeById(assessment.gradingSchemeId);
        if (!scheme) {
          blockers.push({
            code: 'INVALID_GRADING_SCHEME',
            message: 'Referenced grading scheme does not exist.',
            severity: 'BLOCKER',
            category: 'GRADING',
          });
        } else if (!scheme.bands || scheme.bands.length === 0) {
          blockers.push({
            code: 'EMPTY_GRADING_SCHEME',
            message: `Selected grading scheme "${scheme.name}" contains no grade bands.`,
            severity: 'BLOCKER',
            category: 'GRADING',
          });
        }
      }
    }

    // 4. Subject Participation Validation
    const includedSubjects = (assessment.subjects || []).filter((s) => s.included);
    if (includedSubjects.length === 0) {
      blockers.push({
        code: 'NO_INCLUDED_SUBJECTS',
        message: 'Assessment must configure at least one subject with "Included in Assessment" enabled.',
        severity: 'BLOCKER',
        category: 'SUBJECTS',
      });
    }

    let calculatedTotalMaxMarks = 0;
    let calculatedTotalPassMarks = 0;
    let totalComponents = 0;

    includedSubjects.forEach((subj) => {
      // Validate subject max & pass marks
      if (!subj.maximumMarks || subj.maximumMarks <= 0) {
        blockers.push({
          code: 'INVALID_SUBJECT_MAX_MARKS',
          message: `Subject "${subj.subjectName}": Maximum marks must be greater than 0.`,
          severity: 'BLOCKER',
          category: 'SUBJECTS',
        });
      }

      if (subj.passingMarks < 0) {
        blockers.push({
          code: 'NEGATIVE_PASSING_MARKS',
          message: `Subject "${subj.subjectName}": Passing marks cannot be negative.`,
          severity: 'BLOCKER',
          category: 'SUBJECTS',
        });
      }

      if (subj.passingMarks > subj.maximumMarks) {
        blockers.push({
          code: 'PASS_EXCEEDS_MAX',
          message: `Subject "${subj.subjectName}": Passing marks (${subj.passingMarks}) cannot exceed maximum marks (${subj.maximumMarks}).`,
          severity: 'BLOCKER',
          category: 'SUBJECTS',
        });
      }

      calculatedTotalMaxMarks += Number(subj.maximumMarks || 0);
      calculatedTotalPassMarks += Number(subj.passingMarks || 0);

      // Validate sub-components if componentMode is WITH_COMPONENTS
      if (subj.componentMode === 'WITH_COMPONENTS') {
        const activeComponents = (subj.components || []).filter(
          (c) => c.status !== 'inactive'
        );

        if (activeComponents.length === 0) {
          blockers.push({
            code: 'MISSING_COMPONENTS',
            message: `Subject "${subj.subjectName}" is configured with components, but has no components defined.`,
            severity: 'BLOCKER',
            category: 'COMPONENTS',
          });
        } else {
          totalComponents += activeComponents.length;
          let componentMarksSum = 0;

          activeComponents.forEach((cmp) => {
            if (!cmp.name?.trim()) {
              blockers.push({
                code: 'UNNAMED_COMPONENT',
                message: `Subject "${subj.subjectName}": Contains a component without a name.`,
                severity: 'BLOCKER',
                category: 'COMPONENTS',
              });
            }

            if (!cmp.maximumMarks || cmp.maximumMarks <= 0) {
              blockers.push({
                code: 'INVALID_COMPONENT_MARKS',
                message: `Subject "${subj.subjectName}" - Component "${cmp.name}": Maximum marks must be greater than 0.`,
                severity: 'BLOCKER',
                category: 'COMPONENTS',
              });
            }

            if (cmp.passingMarks > cmp.maximumMarks) {
              blockers.push({
                code: 'COMPONENT_PASS_EXCEEDS_MAX',
                message: `Subject "${subj.subjectName}" - Component "${cmp.name}": Passing marks (${cmp.passingMarks}) cannot exceed max marks (${cmp.maximumMarks}).`,
                severity: 'BLOCKER',
                category: 'COMPONENTS',
              });
            }

            componentMarksSum += Number(cmp.maximumMarks || 0);
          });

          // Check if component sum matches subject total max marks
          if (componentMarksSum !== subj.maximumMarks) {
            warnings.push({
              code: 'COMPONENT_SUM_MISMATCH',
              message: `Subject "${subj.subjectName}": Sum of components (${componentMarksSum}) does not equal subject maximum marks (${subj.maximumMarks}). Component weights will be scaled during mark aggregation.`,
              severity: 'WARNING',
              category: 'COMPONENTS',
            });
          }
        }
      } else {
        totalComponents += 1;
      }
    });

    // 5. General warnings
    if (!assessment.instructions?.trim()) {
      warnings.push({
        code: 'NO_INSTRUCTIONS',
        message: 'No official instructions or guidelines have been provided for invigilators and students.',
        severity: 'WARNING',
        category: 'METADATA',
      });
    }

    const isReady = blockers.length === 0;

    return {
      isReady,
      blockers,
      warnings,
      summary: {
        subjectsCount: includedSubjects.length,
        componentsCount: totalComponents,
        totalMaxMarks: calculatedTotalMaxMarks,
        totalPassMarks: calculatedTotalPassMarks,
      },
    };
  }
}

export const assessmentReadinessService = AssessmentReadinessService.getInstance();

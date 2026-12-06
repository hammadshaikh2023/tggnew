/**
 * The Great Garden School OS - Phase 11D
 * Pure Deterministic Calculation Engine for Final Results, Subject Consolidation,
 * Assessment Weighting, Term/Annual Aggregations, GPA & CGPA Foundations.
 */

import {
  AssessmentContribution,
  PassFailStatus,
  PromotionEligibilityStatus,
  ResultAnomalyFlag,
  ResultPeriodType,
  StudentSubjectResult,
  StudentTermResult,
  SubjectPassStatus,
} from '../../types/results';
import { GradingScheme, AssessmentModel } from '../../types/exam';
import { StudentComponentMark, MarksRoundingPolicy } from '../../types/marks';
import { MarksCalculationEngine } from './marksCalculationEngine';
import { Student } from '../../types/student';

export interface WeightValidationResult {
  isValid: boolean;
  totalWeight: number;
  isNormalized: boolean;
  errors: string[];
  warnings: string[];
}

export interface SubjectConfigInput {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  category?: string;
  credits?: number;
  subjectWeight?: number;
  maximumMarks?: number;
  passingMarks?: number;
  isMandatory?: boolean;
}

export class ResultCalculationEngine {
  /**
   * Applies configurable rounding policy to prevent floating-point drift.
   */
  public static round(value: number, policy: MarksRoundingPolicy = 'TWO_DECIMALS'): number {
    return MarksCalculationEngine.round(value, policy);
  }

  /**
   * Validates assessment weights according to institutional policy.
   * Can require exact 100% sum or allow proportional normalization.
   */
  public static validateAssessmentWeights(
    weights: { assessmentId: string; weight: number }[],
    requireExact100 = true
  ): WeightValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!weights || weights.length === 0) {
      errors.push('No assessment weights specified.');
      return { isValid: false, totalWeight: 0, isNormalized: false, errors, warnings };
    }

    let totalWeight = 0;
    const seenAssessments = new Set<string>();

    for (const item of weights) {
      if (seenAssessments.has(item.assessmentId)) {
        errors.push(`Duplicate assessment weight configuration for ID: ${item.assessmentId}`);
      }
      seenAssessments.add(item.assessmentId);

      if (item.weight < 0) {
        errors.push(`Assessment weight cannot be negative (specified: ${item.weight}%).`);
      }
      totalWeight += item.weight;
    }

    totalWeight = this.round(totalWeight, 'TWO_DECIMALS');

    if (Math.abs(totalWeight - 100) > 0.01) {
      if (requireExact100) {
        errors.push(`Total assessment weights must sum to 100% (currently sums to ${totalWeight}%).`);
      } else {
        warnings.push(`Assessment weights sum to ${totalWeight}%; will be normalized to 100% for calculation.`);
      }
    }

    return {
      isValid: errors.length === 0,
      totalWeight,
      isNormalized: Math.abs(totalWeight - 100) > 0.01 && !requireExact100,
      errors,
      warnings,
    };
  }

  /**
   * Calculates deterministic consolidated Subject Result across multiple assessments.
   * Input: approved marks, assessment weightings, grading scheme, and subject configuration.
   */
  public static calculateSubjectResult(params: {
    student: {
      id: string;
      fullName: string;
      rollNumber: string;
      admissionNumber: string;
      enrollmentId?: string;
      classId: string;
      className: string;
      sectionId: string;
      sectionName: string;
      campusId: string;
      organizationId: string;
    };
    subject: SubjectConfigInput;
    period: {
      type: ResultPeriodType;
      id: string;
      name: string;
      academicYearId: string;
    };
    assessments: {
      assessment: AssessmentModel;
      weight: number;
    }[];
    approvedMarks: StudentComponentMark[];
    gradingScheme?: GradingScheme | null;
    roundingPolicy?: MarksRoundingPolicy;
    allowProvisional?: boolean;
  }): StudentSubjectResult {
    const {
      student,
      subject,
      period,
      assessments,
      approvedMarks,
      gradingScheme,
      roundingPolicy = 'TWO_DECIMALS',
      allowProvisional = false,
    } = params;

    const credits = subject.credits ?? 1.0;
    const subjectWeight = subject.subjectWeight ?? 1.0;
    const breakdown: AssessmentContribution[] = [];

    // Calculate total weight for normalization if needed
    const totalConfigWeight = assessments.reduce((acc, a) => acc + a.weight, 0);
    const shouldNormalize = totalConfigWeight > 0 && Math.abs(totalConfigWeight - 100) > 0.01;

    let weightedPercentageSum = 0;
    let totalRawMarks = 0;
    let totalMaxMarks = 0;
    let hasMissingRequiredMark = false;
    let allAssessmentsAbsent = assessments.length > 0;
    let anyAssessmentExempt = false;

    for (const item of assessments) {
      const { assessment, weight } = item;
      const normalizedWeight = shouldNormalize
        ? (weight / totalConfigWeight) * 100
        : weight;

      // Find marks for this student, assessment, and subject
      const subjectMarks = approvedMarks.filter(
        (m) =>
          m.studentId === student.id &&
          m.assessmentId === assessment.id &&
          m.subjectId === subject.subjectId
      );

      if (subjectMarks.length === 0) {
        // Missing mark for required assessment
        hasMissingRequiredMark = true;
        allAssessmentsAbsent = false;
        breakdown.push({
          assessmentId: assessment.id,
          assessmentName: assessment.name,
          assessmentCode: assessment.code,
          weight: normalizedWeight,
          rawMarks: 0,
          maximumMarks: 100,
          percentage: 0,
          weightedContribution: 0,
          gradeCode: 'INC',
          gradePoint: 0,
          attendanceStatus: 'ABSENT',
          status: 'DRAFT',
          markVersion: 0,
        });
        continue;
      }

      // If mark is present, calculate subject component contribution
      // First, aggregate across components if this assessment has multiple components
      let compRaw = 0;
      let compMax = 0;
      let compAttendance = subjectMarks[0].attendanceStatus;
      let markStatus = subjectMarks[0].status;
      let markVer = subjectMarks[0].version || 1;

      for (const m of subjectMarks) {
        compRaw += m.rawMarks ?? 0;
        compMax += m.maximumMarks || 100;
        if (m.attendanceStatus === 'PRESENT') compAttendance = 'PRESENT';
        if (m.attendanceStatus === 'EXEMPT') anyAssessmentExempt = true;
      }

      if (compAttendance === 'PRESENT') {
        allAssessmentsAbsent = false;
      }

      const compPct = compMax > 0 ? (compRaw / compMax) * 100 : 0;
      const weightedContrib = this.round((compPct * normalizedWeight) / 100, roundingPolicy);

      const resolved = MarksCalculationEngine.resolveGradeBand(compPct, gradingScheme);

      weightedPercentageSum += weightedContrib;
      totalRawMarks += compRaw;
      totalMaxMarks += compMax;

      breakdown.push({
        assessmentId: assessment.id,
        assessmentName: assessment.name,
        assessmentCode: assessment.code,
        weight: normalizedWeight,
        rawMarks: compRaw,
        maximumMarks: compMax,
        percentage: this.round(compPct, roundingPolicy),
        weightedContribution: weightedContrib,
        gradeCode: resolved.gradeCode,
        gradePoint: resolved.gradePoint,
        attendanceStatus: compAttendance,
        status: markStatus,
        markVersion: markVer,
      });
    }

    const finalPercentage = this.round(weightedPercentageSum, roundingPolicy);
    const resolvedGrade = MarksCalculationEngine.resolveGradeBand(finalPercentage, gradingScheme);

    // Determine Subject Pass/Fail Status
    let passStatus: SubjectPassStatus = 'PASSED';
    let isPassing = resolvedGrade.isPassing;

    if (hasMissingRequiredMark && !allowProvisional) {
      passStatus = 'INCOMPLETE';
      isPassing = false;
    } else if (allAssessmentsAbsent) {
      passStatus = 'ABSENT';
      isPassing = false;
    } else if (anyAssessmentExempt && breakdown.length === 1) {
      passStatus = 'EXEMPT';
      isPassing = true;
    } else if (!isPassing) {
      passStatus = 'FAILED';
    }

    const lifecycleStatus = hasMissingRequiredMark
      ? 'INCOMPLETE'
      : allowProvisional
      ? 'DRAFT'
      : 'APPROVED';

    return {
      id: `sr_${student.id}_${subject.subjectId}_${period.id}`,
      organizationId: student.organizationId,
      campusId: student.campusId,
      academicYearId: period.academicYearId,
      periodType: period.type,
      periodId: period.id,
      periodName: period.name,
      studentId: student.id,
      studentName: student.fullName,
      rollNumber: student.rollNumber,
      admissionNumber: student.admissionNumber,
      enrollmentId: student.enrollmentId,
      classId: student.classId,
      className: student.className,
      sectionId: student.sectionId,
      sectionName: student.sectionName,
      subjectId: subject.subjectId,
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode,
      subjectCategory: subject.category || 'Core',
      credits,
      subjectWeight,
      totalRawMarks,
      totalMaximumMarks: totalMaxMarks,
      percentage: finalPercentage,
      weightedContribution: this.round(finalPercentage * subjectWeight, roundingPolicy),
      gradeCode: passStatus === 'INCOMPLETE' ? 'INC' : passStatus === 'ABSENT' ? 'AB' : resolvedGrade.gradeCode,
      gradeName: passStatus === 'INCOMPLETE' ? 'Incomplete' : passStatus === 'ABSENT' ? 'Absent' : resolvedGrade.gradeName,
      gradePoint: passStatus === 'INCOMPLETE' || passStatus === 'ABSENT' ? 0.0 : resolvedGrade.gradePoint,
      isPassing,
      passStatus,
      assessmentBreakdown: breakdown,
      isProvisional: allowProvisional,
      status: lifecycleStatus,
      version: 1,
    };
  }

  /**
   * Calculates Grade Point Average (GPA) deterministically based on subject credits and grade points.
   * Formula: Sum(gradePoint * credit) / Sum(credit)
   * Handles any scale (4.0, 5.0, 10.0) based on assigned grading scheme.
   */
  public static calculateGPA(
    subjects: StudentSubjectResult[],
    gpaScale = 4.0,
    roundingPolicy: MarksRoundingPolicy = 'TWO_DECIMALS'
  ): {
    gpa: number;
    totalCredits: number;
    earnedCredits: number;
  } {
    if (subjects.length === 0) {
      return { gpa: 0, totalCredits: 0, earnedCredits: 0 };
    }

    let totalCreditPoints = 0;
    let totalCredits = 0;
    let earnedCredits = 0;

    for (const sub of subjects) {
      if (sub.passStatus === 'EXEMPT') continue; // Exempt subjects don't penalize GPA

      const credit = sub.credits > 0 ? sub.credits : sub.subjectWeight > 0 ? sub.subjectWeight : 1.0;
      totalCredits += credit;

      if (sub.isPassing) {
        earnedCredits += credit;
      }

      totalCreditPoints += sub.gradePoint * credit;
    }

    if (totalCredits === 0) {
      return { gpa: 0, totalCredits: 0, earnedCredits: 0 };
    }

    const rawGpa = totalCreditPoints / totalCredits;
    const gpa = this.round(Math.min(rawGpa, gpaScale), roundingPolicy);

    return {
      gpa,
      totalCredits: this.round(totalCredits, roundingPolicy),
      earnedCredits: this.round(earnedCredits, roundingPolicy),
    };
  }

  /**
   * Calculates Cumulative GPA (CGPA) across multiple terms / semesters / years.
   * Uses credit-weighted sum rather than naive term GPA averages.
   */
  public static calculateCGPA(
    terms: {
      termId: string;
      subjects: StudentSubjectResult[];
    }[],
    gpaScale = 4.0,
    roundingPolicy: MarksRoundingPolicy = 'TWO_DECIMALS'
  ): number {
    let cumulativeCreditPoints = 0;
    let cumulativeCredits = 0;

    for (const term of terms) {
      for (const sub of term.subjects) {
        if (sub.passStatus === 'EXEMPT') continue;
        const credit = sub.credits > 0 ? sub.credits : 1.0;
        cumulativeCredits += credit;
        cumulativeCreditPoints += sub.gradePoint * credit;
      }
    }

    if (cumulativeCredits === 0) return 0;
    const rawCgpa = cumulativeCreditPoints / cumulativeCredits;
    return this.round(Math.min(rawCgpa, gpaScale), roundingPolicy);
  }

  /**
   * Calculates overall Term/Semester Result for a student from their consolidated Subject Results.
   * Incorporates subject weights, pass/fail rules, promotion eligibility, and statistical anomaly detection.
   */
  public static calculateTermResult(params: {
    student: {
      id: string;
      fullName: string;
      rollNumber: string;
      admissionNumber: string;
      avatarUrl?: string;
      enrollmentId?: string;
      classId: string;
      className: string;
      sectionId: string;
      sectionName: string;
      campusId: string;
      organizationId: string;
    };
    period: {
      type: ResultPeriodType;
      id: string;
      name: string;
      academicYearId: string;
      academicYearName: string;
    };
    subjectResults: StudentSubjectResult[];
    gradingScheme?: GradingScheme | null;
    promotionRules?: {
      minimumPercentage?: number; // e.g. 50%
      maximumFailedSubjects?: number; // e.g. 1
      mandatorySubjects?: string[]; // Subject IDs that must be passed
    };
    attendanceRate?: number;
    roundingPolicy?: MarksRoundingPolicy;
    allowProvisional?: boolean;
    calculatedBy?: string;
  }): StudentTermResult {
    const {
      student,
      period,
      subjectResults,
      gradingScheme,
      promotionRules = { minimumPercentage: 50, maximumFailedSubjects: 1 },
      attendanceRate = 96.0,
      roundingPolicy = 'TWO_DECIMALS',
      allowProvisional = false,
      calculatedBy = 'System Result Engine',
    } = params;

    let totalRawMarks = 0;
    let totalMaxMarks = 0;
    let weightedPercentageSum = 0;
    let totalSubjectWeight = 0;

    let passedCount = 0;
    let failedCount = 0;
    let absentCount = 0;
    let exemptCount = 0;
    let incompleteCount = 0;

    const anomalyFlags: ResultAnomalyFlag[] = [];

    for (const sub of subjectResults) {
      totalRawMarks += sub.totalRawMarks;
      totalMaxMarks += sub.totalMaximumMarks;

      const weight = sub.subjectWeight > 0 ? sub.subjectWeight : 1.0;
      totalSubjectWeight += weight;
      weightedPercentageSum += sub.percentage * weight;

      switch (sub.passStatus) {
        case 'PASSED':
          passedCount++;
          break;
        case 'FAILED':
          failedCount++;
          break;
        case 'ABSENT':
          absentCount++;
          anomalyFlags.push({
            id: `anom_abs_${sub.subjectId}`,
            type: 'ABSENTEE_WARNING',
            severity: 'warning',
            title: 'Subject Absenteeism',
            message: `Student was marked absent in all assessments for ${sub.subjectName}.`,
            subjectId: sub.subjectId,
            subjectName: sub.subjectName,
          });
          break;
        case 'EXEMPT':
          exemptCount++;
          break;
        case 'INCOMPLETE':
          incompleteCount++;
          anomalyFlags.push({
            id: `anom_inc_${sub.subjectId}`,
            type: 'INCOMPLETE_COMPONENTS',
            severity: 'critical',
            title: 'Incomplete Subject Mark',
            message: `Subject ${sub.subjectName} has missing approved marks.`,
            subjectId: sub.subjectId,
            subjectName: sub.subjectName,
          });
          break;
      }
    }

    const overallPercentage =
      totalSubjectWeight > 0
        ? this.round(weightedPercentageSum / totalSubjectWeight, roundingPolicy)
        : 0;

    // Resolve Overall Grade and GPA
    const resolvedGrade = MarksCalculationEngine.resolveGradeBand(overallPercentage, gradingScheme);
    const gpaScale = gradingScheme?.bands?.[0]?.gradePoint ? Math.max(...gradingScheme.bands.map(b => b.gradePoint)) : 4.0;
    const { gpa, totalCredits, earnedCredits } = this.calculateGPA(subjectResults, gpaScale, roundingPolicy);

    // Pass / Fail Consolidation Logic
    let passFailStatus: PassFailStatus = 'PASSED';

    if (incompleteCount > 0 && !allowProvisional) {
      passFailStatus = 'INCOMPLETE';
    } else if (failedCount > (promotionRules.maximumFailedSubjects ?? 1)) {
      passFailStatus = 'FAILED';
    } else if (overallPercentage < (promotionRules.minimumPercentage ?? 40)) {
      passFailStatus = 'FAILED';
    } else if (failedCount > 0) {
      passFailStatus = 'CONDITIONAL_PASS';
    }

    // Check mandatory subjects
    if (promotionRules.mandatorySubjects) {
      for (const reqSubId of promotionRules.mandatorySubjects) {
        const sub = subjectResults.find((s) => s.subjectId === reqSubId);
        if (sub && !sub.isPassing) {
          passFailStatus = 'FAILED';
          anomalyFlags.push({
            id: `anom_mand_${reqSubId}`,
            type: 'UNEXPECTED_FAILING_PATTERN',
            severity: 'critical',
            title: 'Mandatory Subject Failed',
            message: `Mandatory requirement ${sub.subjectName} not satisfied (scored ${sub.percentage}%).`,
            subjectId: reqSubId,
            subjectName: sub.subjectName,
          });
        }
      }
    }

    // Phase 7E Promotion Recommendation
    let promotionEligibility: PromotionEligibilityStatus = 'ELIGIBLE';
    let promotionRecommendation: 'promote' | 'repeat' | 'review' | 'graduate' | 'hold' = 'promote';
    let promotionNotes = 'Academic and attendance criteria fully satisfied.';

    if (incompleteCount > 0) {
      promotionEligibility = 'PENDING';
      promotionRecommendation = 'review';
      promotionNotes = 'Promotion pending resolution of incomplete subject marks.';
    } else if (passFailStatus === 'FAILED') {
      if (failedCount >= 3) {
        promotionEligibility = 'REPEAT_RECOMMENDED';
        promotionRecommendation = 'repeat';
        promotionNotes = `Repeat recommended due to ${failedCount} failed subjects (max allowed: ${promotionRules.maximumFailedSubjects}).`;
      } else {
        promotionEligibility = 'REVIEW_REQUIRED';
        promotionRecommendation = 'review';
        promotionNotes = 'Academic board review required due to failing marks.';
      }
    } else if (passFailStatus === 'CONDITIONAL_PASS') {
      promotionEligibility = 'REVIEW_REQUIRED';
      promotionRecommendation = 'review';
      promotionNotes = `Conditional pass with ${failedCount} deficit subject. Remedial work required.`;
    }

    // Outlier / Anomaly Flag Detection (Scores deviating sharply)
    const percentages = subjectResults.map((s) => s.percentage).filter((p) => !isNaN(p));
    if (percentages.length >= 3) {
      const minP = Math.min(...percentages);
      const maxP = Math.max(...percentages);
      if (maxP - minP >= 45) {
        anomalyFlags.push({
          id: 'anom_spread_high',
          type: 'UNUSUAL_SCORE_DISTRIBUTION',
          severity: 'info',
          title: 'High Performance Variance',
          message: `Score spread between highest (${maxP}%) and lowest (${minP}%) exceeds 45%.`,
        });
      }
    }

    const calculatedAt = new Date().toISOString();
    const resultId = `res_${student.id}_${period.id}`;

    return {
      id: resultId,
      organizationId: student.organizationId,
      campusId: student.campusId,
      academicYearId: period.academicYearId,
      academicYearName: period.academicYearName,
      periodType: period.type,
      periodId: period.id,
      periodName: period.name,
      studentId: student.id,
      studentName: student.fullName,
      rollNumber: student.rollNumber,
      admissionNumber: student.admissionNumber,
      studentAvatarUrl: student.avatarUrl,
      enrollmentId: student.enrollmentId,
      classId: student.classId,
      className: student.className,
      sectionId: student.sectionId,
      sectionName: student.sectionName,
      subjectResults,
      totalCredits,
      earnedCredits,
      totalRawMarks,
      totalMaxMarks,
      overallPercentage,
      overallGradeCode: passFailStatus === 'INCOMPLETE' ? 'INC' : resolvedGrade.gradeCode,
      overallGradeName: passFailStatus === 'INCOMPLETE' ? 'Incomplete' : resolvedGrade.gradeName,
      gpa,
      gpaScale,
      passedSubjectsCount: passedCount,
      failedSubjectsCount: failedCount,
      absentSubjectsCount: absentCount,
      exemptSubjectsCount: exemptCount,
      incompleteSubjectsCount: incompleteCount,
      passFailStatus,
      promotionEligibility,
      promotionRecommendation,
      promotionNotes,
      status: incompleteCount > 0 ? 'INCOMPLETE' : allowProvisional ? 'DRAFT' : 'UNDER_REVIEW',
      isProvisional: allowProvisional,
      recalculationRequired: false,
      anomalyFlags,
      attendanceRate,
      conduct: overallPercentage >= 85 ? 'Exemplary' : overallPercentage >= 70 ? 'Very Good' : 'Satisfactory',
      teacherRemarks:
        overallPercentage >= 85
          ? 'Outstanding academic dedication and intellectual curiosity throughout the term.'
          : overallPercentage >= 70
          ? 'Consistent performance with good class engagement.'
          : 'Requires targeted reinforcement in deficit subjects.',
      principalRemarks:
        overallPercentage >= 85
          ? 'Commended for Dean’s List honors.'
          : overallPercentage >= 60
          ? 'Promising term performance.'
          : 'Consultation with academic counselor recommended.',
      version: 1,
      versionHistory: [
        {
          version: 1,
          calculatedAt,
          calculatedBy,
          overallPercentage,
          gpa,
          passFailStatus,
          changeReason: 'Initial result calculation',
        },
      ],
      gradingSchemeId: gradingScheme?.id || 'scheme_standard',
      gradingSchemeName: gradingScheme?.name || 'Standard 4.0 Letter Grade Scale',
      calculationPolicy: 'Weighted Assessment Proportional Aggregation v1.0',
      calculatedAt,
      calculatedBy,
    };
  }
}

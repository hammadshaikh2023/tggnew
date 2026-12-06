/**
 * The Great Garden School OS - Homework Grading & Assessment Engine (Phase 9B)
 * Calculates marks percentages, resolves institutional grade thresholds,
 * validates score inputs, and manages audited grade corrections.
 */

import { HomeworkGradeCorrection } from '../../types/homeworkSubmission';

export interface GradeScaleEntry {
  minPercentage: number;
  grade: string;
  isPassing: boolean;
  gpaPoint?: number;
  description: string;
}

export const INSTITUTIONAL_GRADE_SCALE: GradeScaleEntry[] = [
  { minPercentage: 97, grade: 'A+', isPassing: true, gpaPoint: 4.0, description: 'High Distinction / Mastery' },
  { minPercentage: 93, grade: 'A', isPassing: true, gpaPoint: 4.0, description: 'Excellent / Distinction' },
  { minPercentage: 90, grade: 'A-', isPassing: true, gpaPoint: 3.7, description: 'Superior Achievement' },
  { minPercentage: 87, grade: 'B+', isPassing: true, gpaPoint: 3.3, description: 'Very Good' },
  { minPercentage: 83, grade: 'B', isPassing: true, gpaPoint: 3.0, description: 'Good / Proficient' },
  { minPercentage: 80, grade: 'B-', isPassing: true, gpaPoint: 2.7, description: 'Above Average' },
  { minPercentage: 77, grade: 'C+', isPassing: true, gpaPoint: 2.3, description: 'Competent' },
  { minPercentage: 73, grade: 'C', isPassing: true, gpaPoint: 2.0, description: 'Satisfactory / Average' },
  { minPercentage: 70, grade: 'C-', isPassing: true, gpaPoint: 1.7, description: 'Minimal Pass' },
  { minPercentage: 60, grade: 'D', isPassing: true, gpaPoint: 1.0, description: 'Needs Substantial Improvement' },
  { minPercentage: 0, grade: 'F', isPassing: false, gpaPoint: 0.0, description: 'Failing / Unsatisfactory' },
];

export class HomeworkGradingService {
  /**
   * Calculate percentage accurately rounded to 2 decimal places.
   */
  public static calculatePercentage(marksAwarded: number, maxMarks: number): number {
    if (!maxMarks || maxMarks <= 0) return 0;
    const pct = (marksAwarded / maxMarks) * 100;
    return Math.round(pct * 100) / 100;
  }

  /**
   * Resolves letter grade from percentage using the institutional grade scale.
   */
  public static resolveLetterGrade(percentage: number): string {
    const matched = INSTITUTIONAL_GRADE_SCALE.find((scale) => percentage >= scale.minPercentage);
    return matched ? matched.grade : 'F';
  }

  /**
   * Validates if score is passing based on passMarks or grade threshold.
   */
  public static isPassingScore(marksAwarded: number, maxMarks: number, passMarks?: number): boolean {
    if (passMarks !== undefined && passMarks !== null) {
      return marksAwarded >= passMarks;
    }
    const pct = this.calculatePercentage(marksAwarded, maxMarks);
    return pct >= 60;
  }

  /**
   * Validates marks entry. Returns errors if invalid.
   */
  public static validateMarks(
    marks: number | undefined,
    maxMarks: number,
    allowExtraCredit = false
  ): { isValid: boolean; error?: string } {
    if (marks === undefined || marks === null || isNaN(marks)) {
      return { isValid: false, error: 'Marks awarded must be a valid number.' };
    }

    if (marks < 0) {
      return { isValid: false, error: 'Marks awarded cannot be negative.' };
    }

    if (!allowExtraCredit && marks > maxMarks) {
      return {
        isValid: false,
        error: `Marks awarded (${marks}) cannot exceed maximum allowed marks (${maxMarks}).`,
      };
    }

    return { isValid: true };
  }

  /**
   * Applies late penalty according to institutional homework policy.
   */
  public static calculateLatePenalty(
    marks: number,
    policy?: 'none' | 'warning_only' | 'deduct_percentage' | 'manual_decision',
    percentPerDay = 10,
    minutesLate = 0
  ): { originalMarks: number; penalizedMarks: number; deductedMarks: number } {
    if (!policy || policy === 'none' || policy === 'warning_only' || minutesLate <= 0) {
      return { originalMarks: marks, penalizedMarks: marks, deductedMarks: 0 };
    }

    if (policy === 'deduct_percentage') {
      const daysLate = Math.ceil(minutesLate / (24 * 60));
      const totalDeductionPercent = Math.min(daysLate * percentPerDay, 50); // Cap at 50%
      const deducted = (marks * totalDeductionPercent) / 100;
      const penalized = Math.max(0, marks - deducted);
      return {
        originalMarks: marks,
        penalizedMarks: Math.round(penalized * 100) / 100,
        deductedMarks: Math.round(deducted * 100) / 100,
      };
    }

    return { originalMarks: marks, penalizedMarks: marks, deductedMarks: 0 };
  }

  /**
   * Creates an audited grade correction entry.
   */
  public static createGradeCorrectionRecord(
    oldMarks: number,
    newMarks: number,
    reason: string,
    changedById: string,
    changedByName: string,
    maxMarks: number
  ): HomeworkGradeCorrection {
    const oldPct = this.calculatePercentage(oldMarks, maxMarks);
    const newPct = this.calculatePercentage(newMarks, maxMarks);
    const oldGrade = this.resolveLetterGrade(oldPct);
    const newGrade = this.resolveLetterGrade(newPct);

    return {
      id: `gcorr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      oldMarks,
      newMarks,
      oldGrade,
      newGrade,
      reason,
      changedById,
      changedByName,
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * The Great Garden School OS - Phase 11C
 * Deterministic Marks, Percentage, Grade Resolution, Weighting & Statistical Calculation Engine.
 */

import {
  AttendanceEligibilityStatus,
  MarksRoundingPolicy,
  MarksStatisticalAnomaly,
  MarksValidationResult,
  StudentComponentMark,
} from '../../types/marks';
import { GradingScheme, GradeBand } from '../../types/exam';

export class MarksCalculationEngine {
  /**
   * Validates a raw mark input against component maximum and passing rules.
   * Explicitly prevents negative marks and silently clamping excessive values.
   */
  public static validateRawMarks(
    rawMarks: number | undefined | null,
    maximumMarks: number,
    allowExtraCredit = false
  ): MarksValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (rawMarks === undefined || rawMarks === null) {
      return { isValid: true, errors, warnings };
    }

    if (typeof rawMarks !== 'number' || isNaN(rawMarks)) {
      errors.push('Marks value must be a valid numeric entry.');
      return { isValid: false, errors, warnings };
    }

    if (rawMarks < 0) {
      errors.push(`Marks cannot be negative (entered: ${rawMarks}).`);
    }

    if (rawMarks > maximumMarks) {
      if (allowExtraCredit) {
        warnings.push(`Marks exceed maximum (${rawMarks} > ${maximumMarks}) as extra credit.`);
      } else {
        errors.push(`Marks cannot exceed the maximum allocated limit of ${maximumMarks} (entered: ${rawMarks}).`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Applies configurable rounding policy to avoid cumulative floating point errors.
   */
  public static round(value: number, policy: MarksRoundingPolicy = 'TWO_DECIMALS'): number {
    if (isNaN(value)) return 0;

    switch (policy) {
      case 'NONE':
        return value;
      case 'INTEGER':
        return Math.round(value);
      case 'ONE_DECIMAL':
        return Math.round((value + Number.EPSILON) * 10) / 10;
      case 'TWO_DECIMALS':
      default:
        return Math.round((value + Number.EPSILON) * 100) / 100;
    }
  }

  /**
   * Deterministically calculates component percentage.
   */
  public static calculatePercentage(
    rawMarks: number,
    maximumMarks: number,
    roundingPolicy: MarksRoundingPolicy = 'TWO_DECIMALS'
  ): number {
    if (maximumMarks <= 0) return 0;
    const rawPercentage = (rawMarks / maximumMarks) * 100;
    return this.round(rawPercentage, roundingPolicy);
  }

  /**
   * Resolves letter grade, grade points, and passing status from a GradingScheme's bands.
   * Handles edge boundary precision (e.g. 89.999% between 80-89.99 and 90-100) without gaps.
   */
  public static resolveGradeBand(
    percentage: number,
    scheme?: GradingScheme | null
  ): {
    gradeCode: string;
    gradeName: string;
    gradePoint: number;
    isPassing: boolean;
    color?: string;
  } {
    if (!scheme || !scheme.bands || scheme.bands.length === 0) {
      // Default fallback if no grading scheme is assigned
      const isPass = percentage >= 40;
      return {
        gradeCode: isPass ? (percentage >= 80 ? 'A' : percentage >= 60 ? 'B' : 'C') : 'F',
        gradeName: isPass ? 'Passing' : 'Unsatisfactory',
        gradePoint: isPass ? (percentage >= 80 ? 4.0 : percentage >= 60 ? 3.0 : 2.0) : 0.0,
        isPassing: isPass,
        color: isPass ? '#10b981' : '#ef4444',
      };
    }

    // Sort bands descending by minPercentage
    const sortedBands = [...scheme.bands].sort((a, b) => b.minPercentage - a.minPercentage);

    // If student score is above max of top band (extra credit), return top band
    if (percentage >= sortedBands[0].maxPercentage) {
      const top = sortedBands[0];
      return {
        gradeCode: top.gradeCode,
        gradeName: top.gradeName,
        gradePoint: top.gradePoint,
        isPassing: top.isPassing,
        color: top.color,
      };
    }

    // Iterate through bands with epsilon tolerance for boundary precision
    for (let i = 0; i < sortedBands.length; i++) {
      const band = sortedBands[i];
      const nextLowerBand = sortedBands[i + 1];

      // If this is the lowest band, match anything down to 0
      const effectiveMin = nextLowerBand ? band.minPercentage : 0;

      // Handle standard upper-boundary matching
      if (percentage >= effectiveMin - 0.001 && percentage <= band.maxPercentage + 0.001) {
        return {
          gradeCode: band.gradeCode,
          gradeName: band.gradeName,
          gradePoint: band.gradePoint,
          isPassing: band.isPassing,
          color: band.color,
        };
      }
    }

    // Lowest fallback
    const lowest = sortedBands[sortedBands.length - 1];
    return {
      gradeCode: lowest.gradeCode,
      gradeName: lowest.gradeName,
      gradePoint: lowest.gradePoint,
      isPassing: lowest.isPassing,
      color: lowest.color,
    };
  }

  /**
   * Calculates weighted component marks and aggregated subject-level totals.
   */
  public static calculateSubjectMarks(
    components: StudentComponentMark[],
    subjectConfig: {
      maximumMarks: number;
      passingMarks: number;
      weight?: number;
    },
    scheme?: GradingScheme | null,
    roundingPolicy: MarksRoundingPolicy = 'TWO_DECIMALS'
  ): {
    totalRawMarks: number;
    totalMaximumMarks: number;
    percentage: number;
    weightedPercentage: number;
    gradeCode: string;
    gradeName: string;
    gradePoint: number;
    isPassing: boolean;
    attendanceStatus: AttendanceEligibilityStatus;
  } {
    if (components.length === 0) {
      return {
        totalRawMarks: 0,
        totalMaximumMarks: subjectConfig.maximumMarks,
        percentage: 0,
        weightedPercentage: 0,
        gradeCode: 'U',
        gradeName: 'Ungraded',
        gradePoint: 0,
        isPassing: false,
        attendanceStatus: 'PRESENT',
      };
    }

    // Determine aggregate attendance: if any component is PRESENT, student was present
    let aggAttendance: AttendanceEligibilityStatus = 'PRESENT';
    const allAbsent = components.every((c) => c.attendanceStatus === 'ABSENT');
    const allExcused = components.every((c) => c.attendanceStatus === 'EXCUSED');
    const allExempt = components.every((c) => c.attendanceStatus === 'EXEMPT');

    if (allAbsent) aggAttendance = 'ABSENT';
    else if (allExcused) aggAttendance = 'EXCUSED';
    else if (allExempt) aggAttendance = 'EXEMPT';

    // Calculate sum of raw marks and sum of maximum marks
    let totalRawMarks = 0;
    let totalMaxMarks = 0;
    let totalWeight = 0;
    let weightedSum = 0;

    for (const comp of components) {
      const raw = comp.rawMarks ?? 0;
      const max = comp.maximumMarks || 1;
      const weight = comp.componentWeight || max;

      totalRawMarks += raw;
      totalMaxMarks += max;
      totalWeight += weight;

      const compPct = (raw / max) * 100;
      weightedSum += compPct * weight;
    }

    const simplePercentage = totalMaxMarks > 0 ? (totalRawMarks / totalMaxMarks) * 100 : 0;
    const weightedPercentage = totalWeight > 0 ? weightedSum / totalWeight : simplePercentage;

    const finalPct = this.round(weightedPercentage, roundingPolicy);
    const resolvedGrade = this.resolveGradeBand(finalPct, scheme);

    // Passing criteria: overall percentage meets passing mark threshold, AND grade band isPassing
    const passingThresholdPct = subjectConfig.maximumMarks > 0
      ? (subjectConfig.passingMarks / subjectConfig.maximumMarks) * 100
      : 40;

    const isPassing = finalPct >= passingThresholdPct && resolvedGrade.isPassing;

    return {
      totalRawMarks: this.round(totalRawMarks, roundingPolicy),
      totalMaximumMarks: totalMaxMarks,
      percentage: finalPct,
      weightedPercentage: this.round(weightedPercentage, roundingPolicy),
      gradeCode: resolvedGrade.gradeCode,
      gradeName: resolvedGrade.gradeName,
      gradePoint: resolvedGrade.gradePoint,
      isPassing: isPassing,
      attendanceStatus: aggAttendance,
    };
  }

  /**
   * Outlier Detection: Identifies statistical anomalies across a cohort using Z-Scores.
   * Formulates neutral, objective descriptive statements without derogatory accusations.
   */
  public static detectStatisticalOutliers(
    marks: {
      markId: string;
      studentId: string;
      studentName: string;
      rollNumber: string;
      rawMarks?: number;
      percentage?: number;
      attendanceStatus: AttendanceEligibilityStatus;
    }[]
  ): MarksStatisticalAnomaly[] {
    const validScores = marks
      .filter((m) => m.attendanceStatus === 'PRESENT' && typeof m.percentage === 'number')
      .map((m) => ({
        markId: m.markId,
        studentId: m.studentId,
        studentName: m.studentName,
        rollNumber: m.rollNumber,
        rawMarks: m.rawMarks ?? 0,
        percentage: m.percentage!,
      }));

    if (validScores.length < 4) {
      return []; // Not enough sample size for statistically valid Z-score
    }

    // Calculate mean
    const sum = validScores.reduce((acc, curr) => acc + curr.percentage, 0);
    const mean = sum / validScores.length;

    // Calculate variance and standard deviation
    const variance =
      validScores.reduce((acc, curr) => acc + Math.pow(curr.percentage - mean, 2), 0) /
      validScores.length;
    const stdDev = Math.sqrt(variance);

    if (stdDev === 0) return [];

    const anomalies: MarksStatisticalAnomaly[] = [];

    for (const score of validScores) {
      const zScore = (score.percentage - mean) / stdDev;

      // Z-Score magnitude of >= 1.8 indicates notable cohort statistical variance
      if (Math.abs(zScore) >= 1.8) {
        const isHigh = zScore > 0;
        const anomalyType: 'UNUSUALLY_HIGH' | 'UNUSUALLY_LOW' | 'STATISTICAL_OUTLIER' =
          Math.abs(zScore) >= 2.5
            ? 'STATISTICAL_OUTLIER'
            : isHigh
            ? 'UNUSUALLY_HIGH'
            : 'UNUSUALLY_LOW';

        const diffPercent = Math.abs(score.percentage - mean).toFixed(1);
        const description = isHigh
          ? `Score is ${Math.abs(zScore).toFixed(2)}σ above cohort average (${diffPercent}% variance from mean of ${mean.toFixed(1)}%).`
          : `Score is ${Math.abs(zScore).toFixed(2)}σ below cohort average (${diffPercent}% variance from mean of ${mean.toFixed(1)}%).`;

        anomalies.push({
          markId: score.markId,
          studentId: score.studentId,
          studentName: score.studentName,
          rollNumber: score.rollNumber,
          rawMarks: score.rawMarks,
          percentage: score.percentage,
          classMean: this.round(mean, 'TWO_DECIMALS'),
          standardDeviation: this.round(stdDev, 'TWO_DECIMALS'),
          zScore: this.round(zScore, 'TWO_DECIMALS'),
          anomalyType,
          description,
        });
      }
    }

    return anomalies;
  }

  /**
   * Computes descriptive cohort statistics.
   */
  public static calculateCohortStats(
    marks: {
      rawMarks?: number;
      percentage?: number;
      attendanceStatus: AttendanceEligibilityStatus;
      isPassing?: boolean;
    }[]
  ): {
    totalStudents: number;
    enteredCount: number;
    presentCount: number;
    absentCount: number;
    excusedCount: number;
    exemptCount: number;
    mean: number;
    median: number;
    highest: number;
    lowest: number;
    stdDev: number;
    passCount: number;
    failCount: number;
    passRate: number;
  } {
    const totalStudents = marks.length;
    let presentCount = 0;
    let absentCount = 0;
    let excusedCount = 0;
    let exemptCount = 0;
    let passCount = 0;
    let failCount = 0;

    const validPercentages: number[] = [];

    for (const m of marks) {
      if (m.attendanceStatus === 'ABSENT') absentCount++;
      else if (m.attendanceStatus === 'EXCUSED') excusedCount++;
      else if (m.attendanceStatus === 'EXEMPT') exemptCount++;
      else if (m.attendanceStatus === 'PRESENT') {
        presentCount++;
        if (typeof m.percentage === 'number') {
          validPercentages.push(m.percentage);
          if (m.isPassing) passCount++;
          else failCount++;
        }
      }
    }

    const enteredCount = validPercentages.length;

    if (enteredCount === 0) {
      return {
        totalStudents,
        enteredCount: 0,
        presentCount,
        absentCount,
        excusedCount,
        exemptCount,
        mean: 0,
        median: 0,
        highest: 0,
        lowest: 0,
        stdDev: 0,
        passCount: 0,
        failCount: 0,
        passRate: 0,
      };
    }

    // Mean
    const sum = validPercentages.reduce((acc, curr) => acc + curr, 0);
    const mean = this.round(sum / enteredCount, 'TWO_DECIMALS');

    // Median
    const sorted = [...validPercentages].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 !== 0
        ? sorted[mid]
        : this.round((sorted[mid - 1] + sorted[mid]) / 2, 'TWO_DECIMALS');

    // Min / Max
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];

    // Standard Deviation
    const variance =
      sorted.reduce((acc, curr) => acc + Math.pow(curr - mean, 2), 0) / enteredCount;
    const stdDev = this.round(Math.sqrt(variance), 'TWO_DECIMALS');

    // Pass rate
    const passRate = this.round((passCount / enteredCount) * 100, 'TWO_DECIMALS');

    return {
      totalStudents,
      enteredCount,
      presentCount,
      absentCount,
      excusedCount,
      exemptCount,
      mean,
      median,
      highest,
      lowest,
      stdDev,
      passCount,
      failCount,
      passRate,
    };
  }

  /**
   * Validates Grading Scheme completeness and gap/overlap integrity.
   */
  public static validateGradingScheme(scheme: GradingScheme): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!scheme.bands || scheme.bands.length === 0) {
      errors.push('Grading scheme contains no score bands.');
      return { isValid: false, errors, warnings };
    }

    // Check bounds
    const sorted = [...scheme.bands].sort((a, b) => a.minPercentage - b.minPercentage);

    if (sorted[0].minPercentage > 0) {
      warnings.push(`Grading scale starts at ${sorted[0].minPercentage}% rather than 0%. Scores below this may be unclassified.`);
    }

    const last = sorted[sorted.length - 1];
    if (last.maxPercentage < 100) {
      warnings.push(`Grading scale terminates at ${last.maxPercentage}% rather than 100%. Scores above this may be unclassified.`);
    }

    // Check overlaps & gaps between adjacent bands
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];

      if (current.maxPercentage > next.minPercentage) {
        errors.push(`Overlap detected between bands '${current.gradeCode}' (max ${current.maxPercentage}%) and '${next.gradeCode}' (min ${next.minPercentage}%).`);
      } else if (next.minPercentage - current.maxPercentage > 0.05) {
        warnings.push(`Gap detected between bands '${current.gradeCode}' (max ${current.maxPercentage}%) and '${next.gradeCode}' (min ${next.minPercentage}%).`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

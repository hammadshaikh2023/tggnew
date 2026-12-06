/**
 * The Great Garden School OS - Formative Gradebook Service
 * Phase 20B: Standards-based Competency Matrix, Outcome Mastery Aggregation & Trend Analysis.
 */

import {
  FormativeGradebookRow,
  StudentOutcomeCell,
  MasteryScale,
  OutcomeDomain,
} from '../../types/learningOutcomes';
import { learningOutcomeService } from './learningOutcomeService';
import { competencyEvidenceService } from './competencyEvidenceService';
import { rubricService } from './rubricService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_GRADEBOOK_OVERRIDES = 'tgg_lms_formative_gradebook_overrides';

interface GradebookOverride {
  studentId: string;
  outcomeId: string;
  level: MasteryScale;
  scorePercentage: number;
  feedback: string;
  updatedAt: string;
}

class FormativeGradebookService {
  private overrides: GradebookOverride[] = [];
  private loaded = false;

  private getOverrides(): GradebookOverride[] {
    if (this.loaded) return this.overrides;
    this.loaded = true;
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_GRADEBOOK_OVERRIDES);
        if (data) this.overrides = JSON.parse(data);
      }
    } catch {
      // Memory fallback
    }
    return this.overrides;
  }

  private setOverrides(overrides: GradebookOverride[]): void {
    this.overrides = overrides;
    this.loaded = true;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_GRADEBOOK_OVERRIDES, JSON.stringify(overrides));
      }
    } catch (e) {
      // Memory fallback
    }
  }

  public getGradebook(
    orgId: string,
    campusId: string,
    params: {
      subjectId?: string;
      gradeId?: string;
      sectionId?: string;
      courseId?: string;
    }
  ): {
    rows: FormativeGradebookRow[];
    outcomes: Array<{ id: string; code: string; title: string; domain: OutcomeDomain }>;
    classStats: {
      averageProgress: number;
      totalEvidencesCollected: number;
      masteryBreakdown: Record<MasteryScale, number>;
    };
  } {
    // 1. Get all active outcomes for this subject/grade
    const outcomes = learningOutcomeService.getAllOutcomes(orgId, campusId, {
      subjectId: params.subjectId,
      gradeId: params.gradeId,
      status: 'ACTIVE',
    });

    // 2. Mock student cohorts if no student master connected
    const studentRoster = [
      { id: 'usr-student-alex', name: 'Alex Morgan', rollNumber: '08-A-01' },
      { id: 'usr-student-maya', name: 'Maya Lin', rollNumber: '08-A-02' },
      { id: 'usr-student-jordan', name: 'Jordan Patel', rollNumber: '08-A-03' },
      { id: 'usr-student-sam', name: 'Samira Khan', rollNumber: '08-A-04' },
      { id: 'usr-student-liam', name: 'Liam Davies', rollNumber: '08-A-05' },
    ];

    const allEvidence = competencyEvidenceService.getAllEvidence(orgId, campusId);
    const allAssessments = rubricService.getAllAssessments(orgId, campusId);
    const overrides = this.getOverrides();

    const rows: FormativeGradebookRow[] = studentRoster.map((student) => {
      const studentEvidences = allEvidence.filter((e) => e.studentId === student.id);
      const studentAssessments = allAssessments.filter((a) => a.studentId === student.id);

      const outcomeScores: Record<string, StudentOutcomeCell> = {};
      const domainTotals: Partial<Record<OutcomeDomain, { sum: number; count: number }>> = {};

      let totalAssessed = 0;
      let totalPercentageSum = 0;

      outcomes.forEach((outc) => {
        // Check for manual teacher override
        const override = overrides.find((o) => o.studentId === student.id && o.outcomeId === outc.id);

        // Find evidences for this outcome
        const matchingEvidences = studentEvidences.filter((e) => e.outcomeIds.includes(outc.id));
        // Find rubric assessments linked to this outcome or subject
        const matchingAssessments = studentAssessments.filter(
          (a) => a.criteriaScores.some((cs) => cs.criterionId.includes(outc.code)) || matchingEvidences.length > 0
        );

        let currentLevel: MasteryScale = 'NOT_ASSESSED';
        let scorePercentage = 0;
        let latestFeedback = '';
        let lastDate = '';
        let trend: 'UPWARD' | 'STABLE' | 'NEEDS_SUPPORT' = 'STABLE';

        if (override) {
          currentLevel = override.level;
          scorePercentage = override.scorePercentage;
          latestFeedback = override.feedback;
          lastDate = override.updatedAt;
          trend = 'UPWARD';
        } else if (matchingEvidences.length > 0) {
          const latestEvd = matchingEvidences[0];
          currentLevel = latestEvd.masteryDemonstrated;
          lastDate = latestEvd.dateObserved;
          latestFeedback = latestEvd.teacherFeedback || latestEvd.observationNotes;

          switch (currentLevel) {
            case 'ADVANCED':
              scorePercentage = 95;
              trend = 'UPWARD';
              break;
            case 'PROFICIENT':
              scorePercentage = 82;
              trend = 'UPWARD';
              break;
            case 'DEVELOPING':
              scorePercentage = 64;
              trend = 'STABLE';
              break;
            case 'EMERGING':
              scorePercentage = 45;
              trend = 'NEEDS_SUPPORT';
              break;
            default:
              scorePercentage = 0;
          }
        } else if (matchingAssessments.length > 0) {
          const latestAssessment = matchingAssessments[0];
          scorePercentage = latestAssessment.percentageScore;
          lastDate = latestAssessment.dateAssessed;
          latestFeedback = latestAssessment.overallFeedback;
          if (scorePercentage >= 90) currentLevel = 'ADVANCED';
          else if (scorePercentage >= 75) currentLevel = 'PROFICIENT';
          else if (scorePercentage >= 55) currentLevel = 'DEVELOPING';
          else currentLevel = 'EMERGING';
        }

        if (currentLevel !== 'NOT_ASSESSED') {
          totalAssessed++;
          totalPercentageSum += scorePercentage;

          if (!domainTotals[outc.domain]) {
            domainTotals[outc.domain] = { sum: 0, count: 0 };
          }
          domainTotals[outc.domain]!.sum += scorePercentage;
          domainTotals[outc.domain]!.count += 1;
        }

        outcomeScores[outc.id] = {
          outcomeId: outc.id,
          outcomeCode: outc.code,
          outcomeTitle: outc.title,
          domain: outc.domain,
          currentLevel,
          scorePercentage,
          evidenceCount: matchingEvidences.length,
          lastAssessedDate: lastDate || '—',
          trend,
          latestFeedback: latestFeedback || 'Awaiting authentic evidence observation.',
          evidenceIds: matchingEvidences.map((e) => e.id),
        };
      });

      const domainMastery: Partial<Record<OutcomeDomain, number>> = {};
      Object.entries(domainTotals).forEach(([dom, val]) => {
        domainMastery[dom as OutcomeDomain] = Math.round(val.sum / val.count);
      });

      const aggProgress = outcomes.length > 0 ? Math.round((totalAssessed / outcomes.length) * 100) : 0;

      return {
        studentId: student.id,
        studentName: student.name,
        rollNumber: student.rollNumber,
        gradeId: params.gradeId || 'grade-08',
        sectionId: params.sectionId || 'sec-a',
        subjectId: params.subjectId || 'sub-science-08',
        courseId: params.courseId || 'crs-sci-801',
        outcomeScores,
        domainMastery,
        totalOutcomesAssessed: totalAssessed,
        totalOutcomesCount: outcomes.length,
        aggregateProgressPercentage: aggProgress,
      };
    });

    // Class Stats
    let totalProgressSum = 0;
    const masteryBreakdown: Record<MasteryScale, number> = {
      NOT_ASSESSED: 0,
      EMERGING: 0,
      DEVELOPING: 0,
      PROFICIENT: 0,
      ADVANCED: 0,
    };

    rows.forEach((r) => {
      totalProgressSum += r.aggregateProgressPercentage;
      Object.values(r.outcomeScores).forEach((cell) => {
        masteryBreakdown[cell.currentLevel] = (masteryBreakdown[cell.currentLevel] || 0) + 1;
      });
    });

    const averageProgress = rows.length > 0 ? Math.round(totalProgressSum / rows.length) : 0;

    return {
      rows,
      outcomes: outcomes.map((o) => ({
        id: o.id,
        code: o.code,
        title: o.title,
        domain: o.domain,
      })),
      classStats: {
        averageProgress,
        totalEvidencesCollected: allEvidence.length,
        masteryBreakdown,
      },
    };
  }

  public updateOutcomeGrade(
    studentId: string,
    outcomeId: string,
    level: MasteryScale,
    scorePercentage: number,
    feedback: string,
    _session: UserSession
  ): void {
    const overrides = this.getOverrides();
    const existingIndex = overrides.findIndex((o) => o.studentId === studentId && o.outcomeId === outcomeId);
    const record: GradebookOverride = {
      studentId,
      outcomeId,
      level,
      scorePercentage,
      feedback,
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      overrides[existingIndex] = record;
    } else {
      overrides.push(record);
    }

    this.setOverrides(overrides);
  }
}

export const formativeGradebookService = new FormativeGradebookService();

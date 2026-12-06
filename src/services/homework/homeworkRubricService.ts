/**
 * The Great Garden School OS - Homework Rubric Engine (Phase 9B)
 * Rubric management, criterion scoring evaluations, score-to-marks scaling,
 * and immutable review snapshots.
 */

import { HomeworkRubric, HomeworkRubricScore } from '../../types/homeworkSubmission';
import { SEED_HOMEWORK_RUBRICS } from '../../db/homeworkRubricSeeds';

const RUBRIC_STORAGE_KEY = 'tgg_homework_rubrics_v1';

class HomeworkRubricService {
  private rubrics: HomeworkRubric[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(RUBRIC_STORAGE_KEY);
      if (stored) {
        this.rubrics = JSON.parse(stored);
      } else {
        this.rubrics = [...SEED_HOMEWORK_RUBRICS];
        this.saveToStorage();
      }
    } catch {
      this.rubrics = [...SEED_HOMEWORK_RUBRICS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(RUBRIC_STORAGE_KEY, JSON.stringify(this.rubrics));
    } catch (e) {
      console.error('Failed to persist homework rubrics', e);
    }
  }

  public getAllRubrics(): HomeworkRubric[] {
    return [...this.rubrics];
  }

  public getRubricById(id: string): HomeworkRubric | undefined {
    return this.rubrics.find((r) => r.id === id);
  }

  public getRubricsBySubject(subjectId: string): HomeworkRubric[] {
    return this.rubrics.filter((r) => !r.subjectId || r.subjectId === subjectId);
  }

  /**
   * Calculates total rubric score from scored criteria.
   */
  public calculateTotalScore(scores: HomeworkRubricScore[]): number {
    return scores.reduce((sum, s) => sum + (s.pointsAwarded || 0), 0);
  }

  /**
   * Converts rubric score into equivalent numeric homework marks.
   */
  public convertRubricScoreToMarks(
    scores: HomeworkRubricScore[],
    rubricMaxPoints: number,
    homeworkMaxMarks: number
  ): number {
    if (!rubricMaxPoints || rubricMaxPoints <= 0) return 0;
    const totalPoints = this.calculateTotalScore(scores);
    const scaledMarks = (totalPoints / rubricMaxPoints) * homeworkMaxMarks;
    return Math.round(scaledMarks * 10) / 10;
  }

  /**
   * Creates an immutable rubric snapshot for attachment to a submission review.
   */
  public createRubricSnapshot(
    rubricId: string,
    scores: HomeworkRubricScore[]
  ): {
    rubricId: string;
    rubricTitle: string;
    scores: HomeworkRubricScore[];
    totalScore: number;
    maxScore: number;
  } {
    const rubric = this.getRubricById(rubricId);
    const rubricTitle = rubric ? rubric.title : 'Assessment Rubric';
    const maxScore = rubric ? rubric.totalMaxPoints : scores.reduce((sum, s) => sum + (s.maxPoints || 5), 0);
    const totalScore = this.calculateTotalScore(scores);

    return {
      rubricId,
      rubricTitle,
      scores,
      totalScore,
      maxScore,
    };
  }
}

export const homeworkRubricService = new HomeworkRubricService();

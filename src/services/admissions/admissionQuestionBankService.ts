/**
 * The Great Garden School OS - Admission Question Bank Service
 * Question repository, structured assessment items, and randomized snapshotting.
 */

import { AdmissionQuestion, QuestionStatus } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY = 'tgg_admissions_question_bank';

class AdmissionQuestionBankService {
  private questions: AdmissionQuestion[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.questions = JSON.parse(stored);
      }
    } catch {
      this.questions = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.questions));
    } catch (e) {
      console.warn('Failed to persist question bank', e);
    }
  }

  public getQuestions(filter?: {
    organizationId?: string;
    gradeLevelId?: string;
    subjectCategory?: string;
    status?: QuestionStatus;
  }): AdmissionQuestion[] {
    return this.questions.filter((q) => {
      if (filter?.organizationId && q.organizationId !== filter.organizationId) return false;
      if (filter?.gradeLevelId && q.gradeLevelId !== filter.gradeLevelId) return false;
      if (filter?.subjectCategory && q.subjectCategory !== filter.subjectCategory) return false;
      if (filter?.status && q.status !== filter.status) return false;
      return true;
    });
  }

  public getQuestionById(id: string): AdmissionQuestion | undefined {
    return this.questions.find((q) => q.id === id);
  }

  public createQuestion(
    questionData: Omit<AdmissionQuestion, 'id' | 'version' | 'createdAt'>,
    session?: UserSession | null
  ): AdmissionQuestion {
    const newQuestion: AdmissionQuestion = {
      ...questionData,
      id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      version: 1,
      createdAt: new Date().toISOString(),
    };

    this.questions.push(newQuestion);
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_QUESTION_CREATED' as any,
      'AdmissionQuestion' as any,
      newQuestion.id,
      newQuestion.questionText.substring(0, 40),
      {
        subject: newQuestion.subjectCategory,
        grade: newQuestion.gradeLevelName,
        maxMarks: newQuestion.maxMarks,
      }
    );

    return newQuestion;
  }

  public updateQuestion(
    id: string,
    updates: Partial<AdmissionQuestion>,
    session?: UserSession | null
  ): AdmissionQuestion {
    const idx = this.questions.findIndex((q) => q.id === id);
    if (idx === -1) throw new Error(`Question ${id} not found.`);

    const updated: AdmissionQuestion = {
      ...this.questions[idx],
      ...updates,
      version: this.questions[idx].version + 1,
    };

    this.questions[idx] = updated;
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_QUESTION_UPDATED' as any,
      'AdmissionQuestion' as any,
      updated.id,
      updated.questionText.substring(0, 40),
      { version: updated.version }
    );

    return updated;
  }

  /**
   * Generates a reproducible test instance snapshot from the question bank.
   * Strips correct answers for applicant consumption.
   */
  public generateTestInstance(
    gradeLevelId: string,
    subjectCategory: string,
    count: number,
    includeAnswerKeys: boolean = false
  ): { questions: AdmissionQuestion[]; totalMaxMarks: number } {
    const pool = this.getQuestions({ gradeLevelId, subjectCategory, status: 'PUBLISHED' });
    const selected = pool.slice(0, count);

    const sanitizedQuestions = selected.map((q) => ({
      ...q,
      correctAnswerKey: includeAnswerKeys ? q.correctAnswerKey : undefined,
    }));

    const totalMaxMarks = sanitizedQuestions.reduce((sum, q) => sum + q.maxMarks, 0);

    return {
      questions: sanitizedQuestions,
      totalMaxMarks,
    };
  }

  public seedQuestions(seedList: AdmissionQuestion[]): void {
    if (this.questions.length === 0) {
      this.questions = [...seedList];
      this.persist();
    }
  }
}

export const admissionQuestionBankService = new AdmissionQuestionBankService();

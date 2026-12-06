/**
 * The Great Garden School OS - LMS Activity & Quiz Service
 * Phase 20A: Formative Learning Activities, Quizzes, Question Bank & Deterministic Grading.
 */

import {
  LearningActivity,
  LMSQuiz,
  LMSQuestion,
  LMSQuizAttempt,
  QuestionVersion,
  ActivityStatus,
} from '../../types/lms';
import { UserSession } from '../../types/auth';
import { lmsAuditService } from './lmsAuditService';

class LMSActivityService {
  private activities: LearningActivity[] = [];
  private quizzes: LMSQuiz[] = [];
  private questions: LMSQuestion[] = [];
  private attempts: LMSQuizAttempt[] = [];

  constructor() {
    this.loadFromStorage();
    if (this.questions.length === 0) {
      this.seedInitialData();
    }
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const a = localStorage.getItem('tgg_lms_activities');
        if (a) this.activities = JSON.parse(a);
        const q = localStorage.getItem('tgg_lms_quizzes');
        if (q) this.quizzes = JSON.parse(q);
        const qb = localStorage.getItem('tgg_lms_questions');
        if (qb) this.questions = JSON.parse(qb);
        const at = localStorage.getItem('tgg_lms_quiz_attempts');
        if (at) this.attempts = JSON.parse(at);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_activities', JSON.stringify(this.activities));
        localStorage.setItem('tgg_lms_quizzes', JSON.stringify(this.quizzes));
        localStorage.setItem('tgg_lms_questions', JSON.stringify(this.questions));
        localStorage.setItem('tgg_lms_quiz_attempts', JSON.stringify(this.attempts));
      }
    } catch {
      // Memory fallback
    }
  }

  private generateActivityNumber(): string {
    const year = new Date().getFullYear();
    const count = this.activities.length + 1;
    return `TGG-ACT-${year}-${count.toString().padStart(6, '0')}`;
  }

  private generateQuizNumber(): string {
    const year = new Date().getFullYear();
    const count = this.quizzes.length + 1;
    return `TGG-QUIZ-${year}-${count.toString().padStart(6, '0')}`;
  }

  // ==========================================================================
  // FORMATIVE LEARNING ACTIVITIES
  // ==========================================================================

  public getActivitiesByCourse(courseId: string): LearningActivity[] {
    return this.activities.filter((a) => a.courseId === courseId);
  }

  public getActivitiesByLesson(lessonId: string): LearningActivity[] {
    return this.activities.filter((a) => a.lessonId === lessonId);
  }

  public getActivityById(activityId: string): LearningActivity | undefined {
    return this.activities.find((a) => a.id === activityId);
  }

  public createActivity(
    payload: Omit<LearningActivity, 'id' | 'activityNumber' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LearningActivity {
    const newAct: LearningActivity = {
      ...payload,
      id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      activityNumber: this.generateActivityNumber(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.activities.push(newAct);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newAct.organizationId,
        campusId: newAct.campusId,
        action: 'ACTIVITY_CREATED',
        entity: 'ACTIVITY',
        entityId: newAct.id,
        entityNumber: newAct.activityNumber,
        after: newAct,
      },
      session
    );

    return newAct;
  }

  public updateActivity(activityId: string, updates: Partial<LearningActivity>): LearningActivity | undefined {
    const idx = this.activities.findIndex((a) => a.id === activityId);
    if (idx === -1) return undefined;

    this.activities[idx] = {
      ...this.activities[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    return this.activities[idx];
  }

  // ==========================================================================
  // QUIZZES
  // ==========================================================================

  public getQuizzesByCourse(courseId: string): LMSQuiz[] {
    return this.quizzes.filter((q) => q.courseId === courseId);
  }

  public getQuizById(quizId: string): LMSQuiz | undefined {
    return this.quizzes.find((q) => q.id === quizId);
  }

  public createQuiz(
    payload: Omit<LMSQuiz, 'id' | 'quizNumber' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LMSQuiz {
    const newQuiz: LMSQuiz = {
      ...payload,
      id: `quiz-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      quizNumber: this.generateQuizNumber(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.quizzes.push(newQuiz);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newQuiz.organizationId,
        campusId: newQuiz.campusId,
        action: 'QUIZ_CREATED',
        entity: 'QUIZ',
        entityId: newQuiz.id,
        entityNumber: newQuiz.quizNumber,
        after: newQuiz,
      },
      session
    );

    return newQuiz;
  }

  public updateQuiz(quizId: string, updates: Partial<LMSQuiz>): LMSQuiz | undefined {
    const idx = this.quizzes.findIndex((q) => q.id === quizId);
    if (idx === -1) return undefined;

    this.quizzes[idx] = {
      ...this.quizzes[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    return this.quizzes[idx];
  }

  // ==========================================================================
  // QUESTION BANK
  // ==========================================================================

  public getQuestions(organizationId: string, campusId?: string, subjectId?: string): LMSQuestion[] {
    return this.questions.filter((q) => {
      if (q.organizationId !== organizationId) return false;
      if (campusId && q.campusId !== campusId) return false;
      if (subjectId && q.subjectId !== subjectId) return false;
      return true;
    });
  }

  /**
   * Safe Question retrieval for students:
   * Masks correctAnswer and explanation to prevent answer leakage!
   */
  public getQuestionsForQuiz(quizId: string, isStudent: boolean = false): Omit<LMSQuestion, 'correctAnswer' | 'explanation'>[] | LMSQuestion[] {
    const quiz = this.getQuizById(quizId);
    if (!quiz) return [];

    const matched = this.questions.filter((q) => quiz.questionIds.includes(q.id));
    if (!isStudent) {
      return matched;
    }

    // Mask sensitive answers for students
    return matched.map((q) => {
      const { correctAnswer, explanation, ...safeQuestion } = q;
      return safeQuestion;
    });
  }

  public createQuestion(
    payload: Omit<LMSQuestion, 'id' | 'version' | 'versions' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LMSQuestion {
    const newQ: LMSQuestion = {
      ...payload,
      id: `qb-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      version: 1,
      versions: [
        {
          versionNumber: 1,
          questionText: payload.questionText,
          choices: payload.choices,
          correctAnswer: payload.correctAnswer,
          explanation: payload.explanation,
          changeSummary: 'Initial creation',
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.questions.push(newQ);
    this.saveToStorage();
    return newQ;
  }

  public updateQuestion(
    questionId: string,
    updates: Partial<LMSQuestion>,
    changeSummary?: string
  ): LMSQuestion | undefined {
    const idx = this.questions.findIndex((q) => q.id === questionId);
    if (idx === -1) return undefined;

    const current = this.questions[idx];
    let newVersion = current.version;
    const history: QuestionVersion[] = [...current.versions];

    if (changeSummary) {
      newVersion += 1;
      history.push({
        versionNumber: newVersion,
        questionText: updates.questionText || current.questionText,
        choices: updates.choices || current.choices,
        correctAnswer: updates.correctAnswer !== undefined ? updates.correctAnswer : current.correctAnswer,
        explanation: updates.explanation || current.explanation,
        changeSummary: changeSummary || `Revision v${newVersion}`,
        createdAt: new Date().toISOString(),
      });
    }

    const updated: LMSQuestion = {
      ...current,
      ...updates,
      version: newVersion,
      versions: history,
      updatedAt: new Date().toISOString(),
    };

    this.questions[idx] = updated;
    this.saveToStorage();
    return updated;
  }

  // ==========================================================================
  // QUIZ ATTEMPTS & DETERMINISTIC GRADING
  // ==========================================================================

  public getAttemptsByQuiz(quizId: string): LMSQuizAttempt[] {
    return this.attempts.filter((a) => a.quizId === quizId);
  }

  public getStudentAttempts(quizId: string, studentId: string): LMSQuizAttempt[] {
    return this.attempts.filter((a) => a.quizId === quizId && a.studentId === studentId);
  }

  public startQuizAttempt(
    quizId: string,
    studentId: string,
    studentName: string,
    organizationId: string,
    campusId: string
  ): LMSQuizAttempt {
    const quiz = this.getQuizById(quizId);
    if (!quiz) throw new Error('Quiz not found');

    const previousAttempts = this.getStudentAttempts(quizId, studentId);
    if (previousAttempts.length >= quiz.maxAttempts) {
      throw new Error(`Maximum attempts (${quiz.maxAttempts}) reached for this quiz.`);
    }

    const newAttempt: LMSQuizAttempt = {
      id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      organizationId,
      campusId,
      quizId,
      courseId: quiz.courseId,
      studentId,
      studentName,
      attemptNumber: previousAttempts.length + 1,
      startedAt: new Date().toISOString(),
      answers: {},
      status: 'IN_PROGRESS',
    };

    this.attempts.push(newAttempt);
    this.saveToStorage();
    return newAttempt;
  }

  /**
   * Deterministic Automatic Grading Engine:
   * Accurately grades multiple choice, multiple select, and true/false.
   */
  public submitQuizAttempt(
    attemptId: string,
    answers: Record<string, any>
  ): LMSQuizAttempt {
    const idx = this.attempts.findIndex((a) => a.id === attemptId);
    if (idx === -1) throw new Error('Attempt record not found');

    const attempt = this.attempts[idx];
    const quiz = this.getQuizById(attempt.quizId);
    if (!quiz) throw new Error('Quiz not found');

    const quizQuestions = this.questions.filter((q) => quiz.questionIds.includes(q.id));
    let totalScore = 0;
    const maxScore = quizQuestions.length;

    quizQuestions.forEach((q) => {
      const studentAns = answers[q.id];
      if (studentAns === undefined || studentAns === null) return;

      if (q.questionType === 'MULTIPLE_CHOICE' || q.questionType === 'TRUE_FALSE') {
        if (String(studentAns).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) {
          totalScore += 1;
        }
      } else if (q.questionType === 'MULTIPLE_SELECT') {
        const correctSet = new Set(Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]);
        const studentSet = new Set(Array.isArray(studentAns) ? studentAns : [studentAns]);
        if (correctSet.size === studentSet.size && [...correctSet].every((val) => studentSet.has(val))) {
          totalScore += 1;
        }
      } else if (q.questionType === 'SHORT_TEXT') {
        if (String(studentAns).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) {
          totalScore += 1;
        }
      } else if (q.questionType === 'ORDERING') {
        const correctArr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
        const studentArr = Array.isArray(studentAns) ? studentAns : [];
        if (
          correctArr.length > 0 &&
          correctArr.length === studentArr.length &&
          correctArr.every((val: any, i: number) => String(val).trim().toLowerCase() === String(studentArr[i]).trim().toLowerCase())
        ) {
          totalScore += 1;
        }
      } else if (q.questionType === 'MATCHING') {
        if (typeof q.correctAnswer === 'object' && q.correctAnswer !== null && typeof studentAns === 'object' && studentAns !== null) {
          const keys = Object.keys(q.correctAnswer);
          if (
            keys.length > 0 &&
            keys.every((k) => String(q.correctAnswer[k]).trim().toLowerCase() === String(studentAns[k]).trim().toLowerCase())
          ) {
            totalScore += 1;
          }
        }
      }
    });

    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
    const passingThreshold = quiz.passingScorePercentage || 70;
    const passed = percentage >= passingThreshold;

    const evaluated: LMSQuizAttempt = {
      ...attempt,
      answers,
      submittedAt: new Date().toISOString(),
      score: totalScore,
      maxScore,
      percentage,
      feedback: passed
        ? `Great job! You achieved ${percentage}%, meeting the passing threshold of ${passingThreshold}%.`
        : `Completed with ${percentage}%. You may review the lesson content and try again if attempts remain.`,
      status: 'SUBMITTED',
      gradedAt: new Date().toISOString(),
      gradedBy: 'Auto-Grading Engine',
    };

    this.attempts[idx] = evaluated;
    this.saveToStorage();

    lmsAuditService.log({
      organizationId: evaluated.organizationId,
      campusId: evaluated.campusId,
      action: 'QUIZ_ATTEMPT_SUBMITTED',
      entity: 'ATTEMPT',
      entityId: evaluated.id,
      after: { score: totalScore, percentage, passed },
      reason: `Student ${evaluated.studentName} completed quiz ${quiz.quizNumber}`,
    });

    return evaluated;
  }

  // ==========================================================================
  // SEED DATA
  // ==========================================================================

  private seedInitialData() {
    const orgId = 'org-main';
    const campusId = 'campus-main';

    const q1: LMSQuestion = {
      id: 'qb-101',
      organizationId: orgId,
      campusId,
      subjectId: 'sub-science',
      subjectName: 'Physical & Natural Sciences',
      gradeId: 'grade-8',
      gradeName: 'Grade 8',
      topic: 'Cellular Energetics',
      difficulty: 'MEDIUM',
      questionType: 'MULTIPLE_CHOICE',
      questionText: 'Which organelle compartment houses the light-dependent electron transport chain in plants?',
      choices: [
        { id: 'opt-a', text: 'Stroma' },
        { id: 'opt-b', text: 'Thylakoid Membrane' },
        { id: 'opt-c', text: 'Outer Chloroplast Envelope' },
        { id: 'opt-d', text: 'Cristae Lumen' },
      ],
      correctAnswer: 'opt-b',
      explanation: 'Photosystems I and II and ATP synthase are embedded within the thylakoid lipid bilayer.',
      tags: ['biology', 'photosynthesis', 'organelles'],
      authorId: 'tch-001',
      authorName: 'Dr. Evelyn Reed',
      status: 'ACTIVE',
      version: 1,
      versions: [],
      createdAt: '2026-09-02T08:00:00Z',
      updatedAt: '2026-09-02T08:00:00Z',
    };

    const q2: LMSQuestion = {
      id: 'qb-102',
      organizationId: orgId,
      campusId,
      subjectId: 'sub-science',
      subjectName: 'Physical & Natural Sciences',
      gradeId: 'grade-8',
      gradeName: 'Grade 8',
      topic: 'Photosynthesis Byproducts',
      difficulty: 'EASY',
      questionType: 'TRUE_FALSE',
      questionText: 'Molecular oxygen (O2) produced during photosynthesis originates from the splitting of carbon dioxide (CO2).',
      choices: [
        { id: 'opt-true', text: 'True' },
        { id: 'opt-false', text: 'False' },
      ],
      correctAnswer: 'opt-false',
      explanation: 'Oxygen is derived strictly from photolysis of water (H2O) at the oxygen-evolving complex of Photosystem II.',
      tags: ['biology', 'photolysis'],
      authorId: 'tch-001',
      authorName: 'Dr. Evelyn Reed',
      status: 'ACTIVE',
      version: 1,
      versions: [],
      createdAt: '2026-09-02T08:00:00Z',
      updatedAt: '2026-09-02T08:00:00Z',
    };

    const q3: LMSQuestion = {
      id: 'qb-103',
      organizationId: orgId,
      campusId,
      subjectId: 'sub-science',
      subjectName: 'Physical & Natural Sciences',
      gradeId: 'grade-8',
      gradeName: 'Grade 8',
      topic: 'Calvin Cycle',
      difficulty: 'HARD',
      questionType: 'MULTIPLE_CHOICE',
      questionText: 'What key enzyme catalyzes carbon dioxide fixation onto ribulose 1,5-bisphosphate?',
      choices: [
        { id: 'opt-a', text: 'ATP Synthase' },
        { id: 'opt-b', text: 'RuBisCO' },
        { id: 'opt-c', text: 'DNA Polymerase III' },
        { id: 'opt-d', text: 'Amylase' },
      ],
      correctAnswer: 'opt-b',
      explanation: 'RuBisCO (Ribulose-1,5-bisphosphate carboxylase-oxygenase) is the primary carbon-fixing catalyst.',
      tags: ['biology', 'calvin-cycle', 'enzymes'],
      authorId: 'tch-001',
      authorName: 'Dr. Evelyn Reed',
      status: 'ACTIVE',
      version: 1,
      versions: [],
      createdAt: '2026-09-02T08:00:00Z',
      updatedAt: '2026-09-02T08:00:00Z',
    };

    this.questions = [q1, q2, q3];

    const quiz1: LMSQuiz = {
      id: 'quiz-401',
      quizNumber: 'TGG-QUIZ-2026-000001',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      lessonId: 'les-201',
      title: 'Formative Check: Chloroplast Architecture & Photolysis',
      instructions: 'Answer all 3 questions. You have 15 minutes and up to 3 attempts. Passing threshold is 66%.',
      questionIds: ['qb-101', 'qb-102', 'qb-103'],
      timeLimitMinutes: 15,
      maxAttempts: 3,
      randomizeQuestions: true,
      feedbackPolicy: 'AFTER_SUBMISSION',
      passingScorePercentage: 66,
      status: 'PUBLISHED',
      createdAt: '2026-09-03T09:00:00Z',
      updatedAt: '2026-09-03T09:00:00Z',
    };

    this.quizzes = [quiz1];

    const act1: LearningActivity = {
      id: 'act-401',
      activityNumber: 'TGG-ACT-2026-000001',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      lessonId: 'les-201',
      type: 'QUIZ',
      title: 'Check for Understanding: Chloroplast Ultrastructure',
      instructions: 'Take the 3-question formative quiz to check your comprehension of thylakoid membranes.',
      availability: {
        startDate: '2026-09-03',
        dueDate: '2026-10-15',
      },
      attemptPolicy: {
        maxAttempts: 3,
        allowRetake: true,
      },
      gradingMode: 'AUTO_GRADED',
      points: 10,
      timeLimitMinutes: 15,
      status: 'PUBLISHED',
      quizId: 'quiz-401',
      createdAt: '2026-09-03T09:00:00Z',
      updatedAt: '2026-09-03T09:00:00Z',
    };

    const act2: LearningActivity = {
      id: 'act-402',
      activityNumber: 'TGG-ACT-2026-000002',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      lessonId: 'les-202',
      type: 'REFLECTION',
      title: 'Reflective Journal: Thermodynamic Efficiency in Plants',
      instructions: 'Explain why only ~1-2% of solar radiation striking a leaf is converted into stored chemical energy.',
      availability: {
        startDate: '2026-09-05',
        dueDate: '2026-10-20',
      },
      attemptPolicy: {
        maxAttempts: 1,
        allowRetake: false,
      },
      gradingMode: 'TEACHER_REVIEW',
      points: 5,
      status: 'PUBLISHED',
      createdAt: '2026-09-05T09:00:00Z',
      updatedAt: '2026-09-05T09:00:00Z',
    };

    this.activities = [act1, act2];
    this.saveToStorage();
  }
}

export const lmsActivityService = new LMSActivityService();

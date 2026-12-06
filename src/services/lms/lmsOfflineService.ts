/**
 * The Great Garden School OS - LMS Offline & PWA Sync Engine
 * Phase 20A: Offline Learning Packs, Teacher Offline Drafts,
 * Student Offline Quiz Attempts & Idempotent Sync.
 */

import { UserSession } from '../../types/auth';
import {
  LearningCourse,
  LearningLesson,
  LearningContentItem,
  LMSQuiz,
  LMSQuizAttempt,
} from '../../types/lms';
import { lmsCourseService } from './lmsCourseService';
import { lmsContentService } from './lmsContentService';
import { lmsActivityService } from './lmsActivityService';
import { lmsAuditService } from './lmsAuditService';

export interface OfflineLearningPack {
  courseId: string;
  courseTitle: string;
  courseCode: string;
  downloadedAt: string;
  lessons: Array<{
    id: string;
    lessonNumber: string;
    title: string;
    summary: string;
    learningObjectives: string[];
    studentInstructions?: string;
    estimatedMinutes: number;
    // NOTE: teacherInstructions is explicitly excluded for student privacy/security
  }>;
  contentItems: Array<{
    id: string;
    title: string;
    contentType: string;
    fileReference?: string;
    externalUrl?: string;
  }>;
}

export interface OfflineDraft {
  operationId: string;
  entityType: 'LESSON' | 'CONTENT' | 'ACTIVITY' | 'LESSON_PLAN';
  courseId: string;
  payload: any;
  authorId: string;
  authorName: string;
  createdAt: string;
  syncStatus: 'PENDING' | 'SYNCED' | 'CONFLICT';
  conflictReason?: string;
}

class LMSOfflineService {
  private offlinePacks: Map<string, OfflineLearningPack> = new Map();
  private drafts: OfflineDraft[] = [];
  private offlineAttempts: LMSQuizAttempt[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const p = localStorage.getItem('tgg_lms_offline_packs');
        if (p) {
          const list: OfflineLearningPack[] = JSON.parse(p);
          list.forEach((pack) => this.offlinePacks.set(pack.courseId, pack));
        }
        const d = localStorage.getItem('tgg_lms_offline_drafts');
        if (d) this.drafts = JSON.parse(d);
        const a = localStorage.getItem('tgg_lms_offline_attempts');
        if (a) this.offlineAttempts = JSON.parse(a);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(
          'tgg_lms_offline_packs',
          JSON.stringify(Array.from(this.offlinePacks.values()))
        );
        localStorage.setItem('tgg_lms_offline_drafts', JSON.stringify(this.drafts));
        localStorage.setItem('tgg_lms_offline_attempts', JSON.stringify(this.offlineAttempts));
      }
    } catch {
      // Memory fallback
    }
  }

  // ==========================================================================
  // 1. OFFLINE LEARNING PACKS (Student / PWA Safe)
  // ==========================================================================

  public generateOfflinePack(courseId: string): OfflineLearningPack | null {
    const course = lmsCourseService.getCourseById(courseId);
    if (!course) return null;

    const lessons = lmsCourseService.getLessonsByCourse(courseId).filter((l) => l.status === 'PUBLISHED');
    const content = lmsContentService
      .getContentByCourse(courseId)
      .filter((c) => c.status === 'PUBLISHED' && c.availableOffline);

    // Filter strictly to prevent leaking teacher notes or answers
    const sanitizedLessons = lessons.map((l) => ({
      id: l.id,
      lessonNumber: l.lessonNumber,
      title: l.title,
      summary: l.summary,
      learningObjectives: l.learningObjectives,
      studentInstructions: l.studentInstructions,
      estimatedMinutes: l.estimatedMinutes,
    }));

    const sanitizedContent = content.map((c) => ({
      id: c.id,
      title: c.title,
      contentType: c.contentType,
      fileReference: c.fileReference,
      externalUrl: c.externalUrl,
    }));

    const pack: OfflineLearningPack = {
      courseId: course.id,
      courseTitle: course.title,
      courseCode: course.courseCode,
      downloadedAt: new Date().toISOString(),
      lessons: sanitizedLessons,
      contentItems: sanitizedContent,
    };

    this.offlinePacks.set(courseId, pack);
    this.saveToStorage();
    return pack;
  }

  public getOfflinePack(courseId: string): OfflineLearningPack | undefined {
    return this.offlinePacks.get(courseId);
  }

  public getAllOfflinePacks(): OfflineLearningPack[] {
    return Array.from(this.offlinePacks.values());
  }

  public removeOfflinePack(courseId: string): boolean {
    const deleted = this.offlinePacks.delete(courseId);
    if (deleted) this.saveToStorage();
    return deleted;
  }

  // ==========================================================================
  // 2. TEACHER OFFLINE DRAFTS & IDEMPOTENT SYNC
  // ==========================================================================

  public saveOfflineDraft(
    entityType: OfflineDraft['entityType'],
    courseId: string,
    payload: any,
    session?: UserSession | null
  ): OfflineDraft {
    const operationId = `op-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`;
    const draft: OfflineDraft = {
      operationId,
      entityType,
      courseId,
      payload,
      authorId: session?.userId || 'offline-teacher',
      authorName: session?.fullName || 'Teacher',
      createdAt: new Date().toISOString(),
      syncStatus: 'PENDING',
    };

    this.drafts.push(draft);
    this.saveToStorage();
    return draft;
  }

  public getPendingDrafts(): OfflineDraft[] {
    return this.drafts.filter((d) => d.syncStatus === 'PENDING');
  }

  public syncPendingDrafts(session?: UserSession | null): {
    syncedCount: number;
    conflictsCount: number;
    syncedDrafts: OfflineDraft[];
  } {
    let syncedCount = 0;
    let conflictsCount = 0;
    const syncedDrafts: OfflineDraft[] = [];

    this.drafts.forEach((draft) => {
      if (draft.syncStatus !== 'PENDING') return;

      try {
        if (draft.entityType === 'LESSON') {
          lmsCourseService.createLesson(draft.payload, session);
          draft.syncStatus = 'SYNCED';
          syncedCount++;
          syncedDrafts.push(draft);
        } else if (draft.entityType === 'CONTENT') {
          lmsContentService.createContentItem(draft.payload, session);
          draft.syncStatus = 'SYNCED';
          syncedCount++;
          syncedDrafts.push(draft);
        } else if (draft.entityType === 'ACTIVITY') {
          lmsActivityService.createActivity(draft.payload, session);
          draft.syncStatus = 'SYNCED';
          syncedCount++;
          syncedDrafts.push(draft);
        }
      } catch (err: any) {
        draft.syncStatus = 'CONFLICT';
        draft.conflictReason = err?.message || 'Conflict occurred during synchronization.';
        conflictsCount++;
      }
    });

    this.saveToStorage();
    return { syncedCount, conflictsCount, syncedDrafts };
  }

  // ==========================================================================
  // 3. OFFLINE QUIZ ATTEMPTS & SYNC VALIDATION
  // ==========================================================================

  public recordOfflineQuizAttempt(attempt: LMSQuizAttempt): void {
    // Check if duplicate attempt
    const existing = this.offlineAttempts.find((a) => a.id === attempt.id);
    if (!existing) {
      this.offlineAttempts.push(attempt);
      this.saveToStorage();
    }
  }

  public syncOfflineQuizAttempts(session?: UserSession | null): {
    synced: number;
    rejected: number;
    errors: string[];
  } {
    let synced = 0;
    let rejected = 0;
    const errors: string[] = [];

    const pending = [...this.offlineAttempts];
    pending.forEach((att) => {
      try {
        const quiz = lmsActivityService.getQuizById(att.quizId);
        if (!quiz) {
          rejected++;
          errors.push(`Quiz ${att.quizId} not found on server.`);
          return;
        }

        // Validate student ownership
        if (session && session.activeRole === 'student' && session.userId !== att.studentId) {
          rejected++;
          errors.push(`Student authorization mismatch for attempt ${att.id}.`);
          return;
        }

        // Validate max attempts
        const serverAttempts = lmsActivityService.getStudentAttempts(att.quizId, att.studentId);
        if (serverAttempts.some((sa) => sa.id === att.id)) {
          // Already synced
          return;
        }
        if (serverAttempts.length >= quiz.maxAttempts) {
          rejected++;
          errors.push(`Max attempts exceeded for student ${att.studentName} on quiz ${quiz.quizNumber}.`);
          return;
        }

        // Evaluate and save attempt
        const start = lmsActivityService.startQuizAttempt(
          att.quizId,
          att.studentId,
          att.studentName,
          att.organizationId,
          att.campusId
        );
        lmsActivityService.submitQuizAttempt(start.id, att.answers);
        synced++;
      } catch (err: any) {
        rejected++;
        errors.push(err?.message || 'Failed to sync attempt');
      }
    });

    // Clean up processed
    this.offlineAttempts = [];
    this.saveToStorage();

    return { synced, rejected, errors };
  }
}

export const lmsOfflineService = new LMSOfflineService();

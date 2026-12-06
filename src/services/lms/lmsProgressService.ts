/**
 * The Great Garden School OS - LMS Progress Service
 * Phase 20A: Factual Completion Tracking, Content Access & Course Progress.
 */

import { StudentLearningProgress, ContentAccessRecord, LearningCourse } from '../../types/lms';
import { lmsCourseService } from './lmsCourseService';
import { lmsActivityService } from './lmsActivityService';

class LMSProgressService {
  private progressRecords: StudentLearningProgress[] = [];
  private accessRecords: ContentAccessRecord[] = [];

  constructor() {
    this.loadFromStorage();
    if (this.progressRecords.length === 0) {
      this.seedInitialProgress();
    }
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const p = localStorage.getItem('tgg_lms_progress_records');
        if (p) this.progressRecords = JSON.parse(p);
        const a = localStorage.getItem('tgg_lms_content_access');
        if (a) this.accessRecords = JSON.parse(a);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_progress_records', JSON.stringify(this.progressRecords));
        localStorage.setItem('tgg_lms_content_access', JSON.stringify(this.accessRecords));
      }
    } catch {
      // Memory fallback
    }
  }

  public getStudentProgress(courseId: string, studentId: string): StudentLearningProgress {
    let record = this.progressRecords.find((p) => p.courseId === courseId && p.studentId === studentId);
    if (!record) {
      record = {
        id: `prog-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        organizationId: 'org-main',
        campusId: 'campus-main',
        courseId,
        studentId,
        completedLessonIds: [],
        completedContentIds: [],
        submittedActivityIds: [],
        quizAttemptIds: [],
        lastAccessedAt: new Date().toISOString(),
        overallCompletionPercentage: 0,
      };
      this.progressRecords.push(record);
      this.saveToStorage();
    }
    return record;
  }

  public markLessonComplete(courseId: string, studentId: string, lessonId: string): StudentLearningProgress {
    const record = this.getStudentProgress(courseId, studentId);
    if (!record.completedLessonIds.includes(lessonId)) {
      record.completedLessonIds.push(lessonId);
    }
    record.lastAccessedAt = new Date().toISOString();
    this.recalculatePercentage(record);
    this.saveToStorage();
    return record;
  }

  public markContentComplete(courseId: string, studentId: string, contentId: string): StudentLearningProgress {
    const record = this.getStudentProgress(courseId, studentId);
    if (!record.completedContentIds.includes(contentId)) {
      record.completedContentIds.push(contentId);
    }
    record.lastAccessedAt = new Date().toISOString();
    this.recordContentAccess(studentId, 'Enrolled Student', contentId, courseId, 'COMPLETED');
    this.recalculatePercentage(record);
    this.saveToStorage();
    return record;
  }

  public recordActivitySubmission(courseId: string, studentId: string, activityId: string): StudentLearningProgress {
    const record = this.getStudentProgress(courseId, studentId);
    if (!record.submittedActivityIds.includes(activityId)) {
      record.submittedActivityIds.push(activityId);
    }
    record.lastAccessedAt = new Date().toISOString();
    this.recalculatePercentage(record);
    this.saveToStorage();
    return record;
  }

  public recordQuizAttempt(courseId: string, studentId: string, attemptId: string): StudentLearningProgress {
    const record = this.getStudentProgress(courseId, studentId);
    if (!record.quizAttemptIds.includes(attemptId)) {
      record.quizAttemptIds.push(attemptId);
    }
    record.lastAccessedAt = new Date().toISOString();
    this.recalculatePercentage(record);
    this.saveToStorage();
    return record;
  }

  public evaluateCourseCompletion(courseId: string, studentId: string): { isComplete: boolean; reason: string } {
    const course = lmsCourseService.getCourseById(courseId);
    if (!course) return { isComplete: false, reason: 'Course not found' };

    const record = this.getStudentProgress(courseId, studentId);
    const rule = course.completionRule;

    switch (rule?.type) {
      case 'ALL_LESSONS': {
        const publishedLessons = lmsCourseService.getLessonsByCourse(courseId).filter((l) => l.status === 'PUBLISHED');
        const allDone = publishedLessons.length > 0 && publishedLessons.every((l) => record.completedLessonIds.includes(l.id));
        return {
          isComplete: allDone,
          reason: allDone ? 'All published lessons completed' : `${record.completedLessonIds.length}/${publishedLessons.length} lessons completed`,
        };
      }
      case 'MIN_PERCENTAGE': {
        const minPct = rule.minimumPercentage || 80;
        const reached = record.overallCompletionPercentage >= minPct;
        return {
          isComplete: reached,
          reason: reached ? `Threshold reached (${record.overallCompletionPercentage}% >= ${minPct}%)` : `Current ${record.overallCompletionPercentage}% is below required ${minPct}%`,
        };
      }
      case 'QUIZ_AND_ACTIVITIES': {
        const requiredQuizzes = rule.requiredQuizIds || [];
        const hasPassed = requiredQuizzes.length === 0 || record.quizAttemptIds.length > 0;
        return {
          isComplete: hasPassed && record.overallCompletionPercentage >= 50,
          reason: hasPassed ? 'Quizzes passed and learning activities submitted' : 'Required quizzes have not yet reached passing criteria',
        };
      }
      case 'MANUAL_TEACHER_SIGN_OFF':
      default: {
        return {
          isComplete: record.overallCompletionPercentage === 100,
          reason: 'Awaiting manual teacher completion confirmation or full progress sign-off',
        };
      }
    }
  }

  public recordContentAccess(
    studentId: string,
    studentName: string,
    contentId: string,
    courseId: string,
    action: 'OPENED' | 'COMPLETED' | 'DOWNLOADED'
  ): ContentAccessRecord {
    const rec: ContentAccessRecord = {
      id: `acc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      studentId,
      studentName,
      contentId,
      courseId,
      accessedAt: new Date().toISOString(),
      action,
    };
    this.accessRecords.push(rec);
    this.saveToStorage();
    return rec;
  }

  private recalculatePercentage(record: StudentLearningProgress) {
    const lessons = lmsCourseService.getLessonsByCourse(record.courseId);
    const totalLessons = lessons.length;
    if (totalLessons === 0) {
      record.overallCompletionPercentage = 100;
      return;
    }
    const completedCount = record.completedLessonIds.length;
    record.overallCompletionPercentage = Math.min(100, Math.round((completedCount / totalLessons) * 100));
  }

  public getCourseProgressSummary(courseId: string): {
    totalEnrolled: number;
    completedCount: number;
    inProgressCount: number;
    averageCompletionPercentage: number;
  } {
    const enrollments = lmsCourseService.getEnrollmentsByCourse(courseId);
    if (enrollments.length === 0) {
      return { totalEnrolled: 0, completedCount: 0, inProgressCount: 0, averageCompletionPercentage: 0 };
    }

    const records = this.progressRecords.filter((p) => p.courseId === courseId);
    let totalPct = 0;
    let completed = 0;

    enrollments.forEach((e) => {
      const p = records.find((rec) => rec.studentId === e.studentId);
      const pct = p ? p.overallCompletionPercentage : e.overallProgressPercentage || 0;
      totalPct += pct;
      if (pct >= 100) completed += 1;
    });

    return {
      totalEnrolled: enrollments.length,
      completedCount: completed,
      inProgressCount: enrollments.length - completed,
      averageCompletionPercentage: Math.round(totalPct / enrollments.length),
    };
  }

  private seedInitialProgress() {
    this.progressRecords = [
      {
        id: 'prog-01',
        organizationId: 'org-main',
        campusId: 'campus-main',
        courseId: 'crs-sci-8',
        studentId: 'stu-001',
        completedLessonIds: ['les-201'],
        completedContentIds: ['cnt-301', 'cnt-302'],
        submittedActivityIds: ['act-401'],
        quizAttemptIds: ['att-001'],
        lastAccessedAt: '2026-10-06T14:00:00Z',
        overallCompletionPercentage: 50,
      },
      {
        id: 'prog-02',
        organizationId: 'org-main',
        campusId: 'campus-main',
        courseId: 'crs-sci-8',
        studentId: 'stu-002',
        completedLessonIds: ['les-201', 'les-202'],
        completedContentIds: ['cnt-301', 'cnt-302', 'cnt-303'],
        submittedActivityIds: ['act-401', 'act-402'],
        quizAttemptIds: ['att-002'],
        lastAccessedAt: '2026-10-06T16:00:00Z',
        overallCompletionPercentage: 100,
      },
    ];
    this.saveToStorage();
  }
}

export const lmsProgressService = new LMSProgressService();

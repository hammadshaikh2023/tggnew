/**
 * The Great Garden School OS - LMS Integration Adapters
 * Phase 20A: Cross-domain references & integration adapters for
 * Homework, Assessments, Timetable periods, Curriculum, Digital Library & Communications.
 */

import { UserSession } from '../../types/auth';
import { lmsCourseService } from './lmsCourseService';
import { lmsAuditService } from './lmsAuditService';

export interface CrossDomainLinkage {
  entityType: 'HOMEWORK' | 'ASSESSMENT' | 'TIMETABLE' | 'CURRICULUM' | 'LIBRARY';
  referenceId: string;
  referenceTitle: string;
  targetLessonId: string;
  targetCourseId: string;
  createdAt: string;
}

class LMSIntegrationService {
  private linkages: CrossDomainLinkage[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('tgg_lms_cross_linkages');
        if (stored) this.linkages = JSON.parse(stored);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_cross_linkages', JSON.stringify(this.linkages));
      }
    } catch {
      // Memory fallback
    }
  }

  /**
   * Link Lesson to Homework Record
   */
  public linkHomework(
    lessonId: string,
    homeworkId: string,
    homeworkTitle: string,
    session?: UserSession | null
  ): boolean {
    const lesson = lmsCourseService.getLessonById(lessonId);
    if (!lesson) return false;

    lmsCourseService.updateLesson(
      lessonId,
      { homeworkReferenceId: homeworkId },
      `Linked homework task: ${homeworkTitle}`,
      session
    );

    this.linkages.push({
      entityType: 'HOMEWORK',
      referenceId: homeworkId,
      referenceTitle: homeworkTitle,
      targetLessonId: lessonId,
      targetCourseId: lesson.courseId,
      createdAt: new Date().toISOString(),
    });
    this.saveToStorage();
    return true;
  }

  /**
   * Link Lesson to Formal Assessment
   */
  public linkAssessment(
    lessonId: string,
    assessmentId: string,
    assessmentTitle: string,
    session?: UserSession | null
  ): boolean {
    const lesson = lmsCourseService.getLessonById(lessonId);
    if (!lesson) return false;

    lmsCourseService.updateLesson(
      lessonId,
      { assessmentReferenceId: assessmentId },
      `Linked academic assessment: ${assessmentTitle}`,
      session
    );

    this.linkages.push({
      entityType: 'ASSESSMENT',
      referenceId: assessmentId,
      referenceTitle: assessmentTitle,
      targetLessonId: lessonId,
      targetCourseId: lesson.courseId,
      createdAt: new Date().toISOString(),
    });
    this.saveToStorage();
    return true;
  }

  /**
   * Link Lesson to Timetable Period
   */
  public linkTimetablePeriod(
    lessonId: string,
    periodId: string,
    periodSummary: string,
    session?: UserSession | null
  ): boolean {
    const lesson = lmsCourseService.getLessonById(lessonId);
    if (!lesson) return false;

    lmsCourseService.updateLesson(
      lessonId,
      { timetablePeriodId: periodId },
      `Scheduled in timetable period: ${periodSummary}`,
      session
    );

    this.linkages.push({
      entityType: 'TIMETABLE',
      referenceId: periodId,
      referenceTitle: periodSummary,
      targetLessonId: lessonId,
      targetCourseId: lesson.courseId,
      createdAt: new Date().toISOString(),
    });
    this.saveToStorage();
    return true;
  }

  /**
   * Link Lesson to Digital Library E-Resource
   */
  public linkDigitalLibraryResource(
    lessonId: string,
    resourceId: string,
    resourceTitle: string,
    session?: UserSession | null
  ): boolean {
    const lesson = lmsCourseService.getLessonById(lessonId);
    if (!lesson) return false;

    lmsCourseService.updateLesson(
      lessonId,
      { digitalLibraryResourceId: resourceId },
      `Referenced library e-resource: ${resourceTitle}`,
      session
    );

    this.linkages.push({
      entityType: 'LIBRARY',
      referenceId: resourceId,
      referenceTitle: resourceTitle,
      targetLessonId: lessonId,
      targetCourseId: lesson.courseId,
      createdAt: new Date().toISOString(),
    });
    this.saveToStorage();
    return true;
  }

  /**
   * Post Course Announcement through Communications
   */
  public dispatchCourseAnnouncement(
    courseId: string,
    title: string,
    body: string,
    session?: UserSession | null
  ): { announcementId: string; dispatchedAt: string } {
    const course = lmsCourseService.getCourseById(courseId);
    if (!course) throw new Error('Course not found');

    const announcementId = `ann-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const dispatchedAt = new Date().toISOString();

    lmsAuditService.log(
      {
        organizationId: course.organizationId,
        campusId: course.campusId,
        action: 'COURSE_ANNOUNCEMENT_DISPATCHED',
        entity: 'COURSE',
        entityId: course.id,
        entityNumber: course.courseNumber,
        reason: `Broadcast announcement: "${title}" to enrolled cohort`,
      },
      session
    );

    return { announcementId, dispatchedAt };
  }

  public getLinkagesByLesson(lessonId: string): CrossDomainLinkage[] {
    return this.linkages.filter((l) => l.targetLessonId === lessonId);
  }

  public getLinkagesByCourse(courseId: string): CrossDomainLinkage[] {
    return this.linkages.filter((l) => l.targetCourseId === courseId);
  }
}

export const lmsIntegrationService = new LMSIntegrationService();

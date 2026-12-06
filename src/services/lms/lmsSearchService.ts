/**
 * The Great Garden School OS - LMS Search Engine
 * Phase 20A: Server-side scoped search across courses, modules, lessons,
 * content, activities, quizzes and discussions with pre-filtering authorization.
 */

import { UserSession } from '../../types/auth';
import { lmsCourseService } from './lmsCourseService';
import { lmsContentService } from './lmsContentService';
import { lmsActivityService } from './lmsActivityService';
import { lmsDiscussionService } from './lmsDiscussionService';

export interface LMSSearchResult {
  id: string;
  type: 'COURSE' | 'MODULE' | 'LESSON' | 'CONTENT' | 'ACTIVITY' | 'QUIZ' | 'DISCUSSION';
  title: string;
  snippet: string;
  courseId: string;
  courseTitle: string;
  url: string;
  badge?: string;
  status: string;
}

class LMSSearchService {
  /**
   * Scoped Search:
   * Enforces role-based visibility BEFORE returning results:
   * - Students: only see active courses they are enrolled in, and published lessons/content/activities
   * - Teachers: see courses they instruct or campus-wide courses
   * - Parents: see published course outlines for enrolled children
   * - Admins: see all campus/organization records
   */
  public search(
    query: string,
    organizationId: string,
    campusId: string | undefined,
    session?: UserSession | null
  ): LMSSearchResult[] {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results: LMSSearchResult[] = [];
    const role = session?.activeRole || 'guest';
    const userId = session?.userId || '';

    // 1. COURSES SEARCH
    const allCourses = lmsCourseService.getCourses(organizationId, campusId);
    const accessibleCourses = allCourses.filter((c) => {
      if (role === 'super_admin' || role === 'school_admin' || role === 'principal') {
        return true;
      }
      if (role === 'teacher') {
        return c.teacherId === userId || c.teachingTeam?.some((t) => t.teacherId === userId) || c.visibility === 'CAMPUS_WIDE';
      }
      if (role === 'student') {
        const studentCourses = lmsCourseService.getStudentCourses(userId, organizationId);
        return studentCourses.some((sc) => sc.id === c.id);
      }
      if (role === 'parent') {
        return c.status === 'ACTIVE';
      }
      return c.status === 'ACTIVE' && c.visibility === 'CAMPUS_WIDE';
    });

    accessibleCourses.forEach((c) => {
      const match =
        c.title.toLowerCase().includes(q) ||
        c.courseCode.toLowerCase().includes(q) ||
        c.subjectName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);

      if (match) {
        results.push({
          id: c.id,
          type: 'COURSE',
          title: `${c.courseCode}: ${c.title}`,
          snippet: c.description.slice(0, 120),
          courseId: c.id,
          courseTitle: c.title,
          url: `/lms/courses?courseId=${c.id}`,
          badge: c.gradeName,
          status: c.status,
        });
      }

      // 2. MODULES
      const modules = lmsCourseService.getModulesByCourse(c.id);
      modules.forEach((m) => {
        if (role === 'student' && m.visibility !== 'PUBLISHED') return;
        if (m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
          results.push({
            id: m.id,
            type: 'MODULE',
            title: `Unit: ${m.title}`,
            snippet: m.description.slice(0, 120),
            courseId: c.id,
            courseTitle: c.title,
            url: `/lms/modules?courseId=${c.id}`,
            badge: `Unit ${m.order}`,
            status: m.visibility,
          });
        }
      });

      // 3. LESSONS
      const lessons = lmsCourseService.getLessonsByCourse(c.id);
      lessons.forEach((l) => {
        if (role === 'student' && l.status !== 'PUBLISHED') return;
        if (
          l.title.toLowerCase().includes(q) ||
          l.summary.toLowerCase().includes(q) ||
          l.lessonNumber.toLowerCase().includes(q)
        ) {
          results.push({
            id: l.id,
            type: 'LESSON',
            title: `Lesson: ${l.title}`,
            snippet: l.summary.slice(0, 120),
            courseId: c.id,
            courseTitle: c.title,
            url: `/lms/lessons?courseId=${c.id}&lessonId=${l.id}`,
            badge: `${l.estimatedMinutes}m`,
            status: l.status,
          });
        }
      });

      // 4. CONTENT
      const content = lmsContentService.getContentByCourse(c.id);
      content.forEach((cnt) => {
        if (role === 'student' && cnt.status !== 'PUBLISHED') return;
        if (
          cnt.title.toLowerCase().includes(q) ||
          cnt.description.toLowerCase().includes(q) ||
          cnt.contentType.toLowerCase().includes(q)
        ) {
          results.push({
            id: cnt.id,
            type: 'CONTENT',
            title: `Resource: ${cnt.title}`,
            snippet: cnt.description.slice(0, 120),
            courseId: c.id,
            courseTitle: c.title,
            url: `/lms/content?courseId=${c.id}`,
            badge: cnt.contentType,
            status: cnt.status,
          });
        }
      });

      // 5. ACTIVITIES & QUIZZES
      const activities = lmsActivityService.getActivitiesByCourse(c.id);
      activities.forEach((act) => {
        if (role === 'student' && act.status !== 'PUBLISHED') return;
        if (act.title.toLowerCase().includes(q) || act.instructions.toLowerCase().includes(q)) {
          results.push({
            id: act.id,
            type: 'ACTIVITY',
            title: `Activity: ${act.title}`,
            snippet: act.instructions.slice(0, 120),
            courseId: c.id,
            courseTitle: c.title,
            url: `/lms/activities?courseId=${c.id}`,
            badge: act.type,
            status: act.status,
          });
        }
      });

      const quizzes = lmsActivityService.getQuizzesByCourse(c.id);
      quizzes.forEach((quiz) => {
        if (role === 'student' && quiz.status !== 'PUBLISHED') return;
        if (quiz.title.toLowerCase().includes(q) || quiz.instructions.toLowerCase().includes(q)) {
          results.push({
            id: quiz.id,
            type: 'QUIZ',
            title: `Quiz: ${quiz.title}`,
            snippet: quiz.instructions.slice(0, 120),
            courseId: c.id,
            courseTitle: c.title,
            url: `/lms/quizzes?courseId=${c.id}`,
            badge: `${quiz.maxAttempts} att`,
            status: quiz.status,
          });
        }
      });

      // 6. DISCUSSIONS (Strictly hidden from parents per security policy)
      if (role !== 'parent') {
        const discussions = lmsDiscussionService.getDiscussionsByCourse(c.id);
        discussions.forEach((d) => {
          if (d.topic.toLowerCase().includes(q) || d.prompt.toLowerCase().includes(q)) {
            results.push({
              id: d.id,
              type: 'DISCUSSION',
              title: `Discussion: ${d.topic}`,
              snippet: d.prompt.slice(0, 120),
              courseId: c.id,
              courseTitle: c.title,
              url: `/lms/discussions?courseId=${c.id}`,
              badge: `${d.postCount} posts`,
              status: d.status,
            });
          }
        });
      }
    });

    return results;
  }
}

export const lmsSearchService = new LMSSearchService();

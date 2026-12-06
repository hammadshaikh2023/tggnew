/**
 * The Great Garden School OS - LMS Analytics & Dashboard Service
 * Phase 20A: Real, factual metric aggregates for Command Center,
 * Teacher Dashboard, Student My Learning & Parent Learning Views.
 */

import { lmsCourseService } from './lmsCourseService';
import { lmsContentService } from './lmsContentService';
import { lmsActivityService } from './lmsActivityService';
import { lmsProgressService } from './lmsProgressService';
import { lmsLessonPlanService } from './lmsLessonPlanService';
import { lmsDataQualityService } from './lmsDataQualityService';
import { LearningCourse, StudentLearningProgress } from '../../types/lms';

export interface LMSCommandCenterKpis {
  totalCourses: number;
  activeCourses: number;
  publishedLessons: number;
  totalContent: number;
  formativeQuizzes: number;
  quizAttempts: number;
  pendingLessonPlans: number;
  dataQualityIssues: number;
  overallCompletionAverage: number;
}

export interface TeacherDashboardMetrics {
  assignedCourses: LearningCourse[];
  totalStudentsEnrolled: number;
  publishedLessonsCount: number;
  draftLessonsCount: number;
  pendingLessonPlansCount: number;
  recentQuizAttemptsCount: number;
  courseCompletionAverages: Record<string, number>;
}

export interface StudentDashboardMetrics {
  enrolledCourses: LearningCourse[];
  completedLessonsCount: number;
  totalLessonsCount: number;
  overallProgressPercentage: number;
  upcomingQuizzes: Array<{ quizId: string; title: string; courseTitle: string; maxAttempts: number }>;
  recentScores: Array<{ quizTitle: string; score: number; maxScore: number; percentage: number; date: string }>;
}

export interface ParentDashboardMetrics {
  childId: string;
  childName: string;
  enrolledCourses: Array<{
    course: LearningCourse;
    progress: StudentLearningProgress;
    completedLessons: number;
    totalLessons: number;
  }>;
}

class LMSAnalyticsService {
  /**
   * Institutional Command Center KPIs
   */
  public getCommandCenterKpis(organizationId: string, campusId?: string): LMSCommandCenterKpis {
    const courses = lmsCourseService.getCourses(organizationId, campusId);
    const active = courses.filter((c) => c.status === 'ACTIVE');

    let publishedLessons = 0;
    let totalContent = 0;
    let totalQuizzes = 0;
    let totalAttempts = 0;
    let totalCompletion = 0;

    courses.forEach((c) => {
      const lessons = lmsCourseService.getLessonsByCourse(c.id);
      publishedLessons += lessons.filter((l) => l.status === 'PUBLISHED').length;

      const content = lmsContentService.getContentByCourse(c.id);
      totalContent += content.length;

      const quizzes = lmsActivityService.getQuizzesByCourse(c.id);
      totalQuizzes += quizzes.length;
      quizzes.forEach((q) => {
        totalAttempts += lmsActivityService.getAttemptsByQuiz(q.id).length;
      });

      const summary = lmsProgressService.getCourseProgressSummary(c.id);
      totalCompletion += summary.averageCompletionPercentage;
    });

    const plans = lmsLessonPlanService.getLessonPlans(organizationId, campusId);
    const pendingPlans = plans.filter((p) => p.status === 'SUBMITTED').length;
    const dqIssues = lmsDataQualityService.scanIssues(organizationId).filter((i) => !i.isResolved).length;

    const avgCompletion = courses.length > 0 ? Math.round(totalCompletion / courses.length) : 0;

    return {
      totalCourses: courses.length,
      activeCourses: active.length,
      publishedLessons,
      totalContent,
      formativeQuizzes: totalQuizzes,
      quizAttempts: totalAttempts,
      pendingLessonPlans: pendingPlans,
      dataQualityIssues: dqIssues,
      overallCompletionAverage: avgCompletion,
    };
  }

  /**
   * Teacher Dashboard Metrics
   */
  public getTeacherDashboardMetrics(
    teacherId: string,
    organizationId: string,
    campusId?: string
  ): TeacherDashboardMetrics {
    const allCourses = lmsCourseService.getCourses(organizationId, campusId);
    const assigned = allCourses.filter(
      (c) => c.teacherId === teacherId || c.teachingTeam?.some((t) => t.teacherId === teacherId)
    );

    let totalStudents = 0;
    let publishedLessons = 0;
    let draftLessons = 0;
    let attemptsCount = 0;
    const courseCompletionAverages: Record<string, number> = {};

    assigned.forEach((c) => {
      const enrollments = lmsCourseService.getEnrollmentsByCourse(c.id);
      totalStudents += enrollments.length;

      const lessons = lmsCourseService.getLessonsByCourse(c.id);
      lessons.forEach((l) => {
        if (l.status === 'PUBLISHED') publishedLessons++;
        else draftLessons++;
      });

      const quizzes = lmsActivityService.getQuizzesByCourse(c.id);
      quizzes.forEach((q) => {
        attemptsCount += lmsActivityService.getAttemptsByQuiz(q.id).length;
      });

      const summary = lmsProgressService.getCourseProgressSummary(c.id);
      courseCompletionAverages[c.id] = summary.averageCompletionPercentage;
    });

    const plans = lmsLessonPlanService.getLessonPlans(organizationId, campusId, teacherId);
    const pendingPlans = plans.filter((p) => p.status === 'SUBMITTED').length;

    return {
      assignedCourses: assigned,
      totalStudentsEnrolled: totalStudents,
      publishedLessonsCount: publishedLessons,
      draftLessonsCount: draftLessons,
      pendingLessonPlansCount: pendingPlans,
      recentQuizAttemptsCount: attemptsCount,
      courseCompletionAverages,
    };
  }

  /**
   * Student Dashboard Metrics
   */
  public getStudentDashboardMetrics(studentId: string, organizationId: string): StudentDashboardMetrics {
    const studentCourses = lmsCourseService.getStudentCourses(studentId, organizationId);
    let completedLessonsCount = 0;
    let totalLessonsCount = 0;
    let totalPct = 0;

    const upcomingQuizzes: StudentDashboardMetrics['upcomingQuizzes'] = [];
    const recentScores: StudentDashboardMetrics['recentScores'] = [];

    studentCourses.forEach((c) => {
      const progress = lmsProgressService.getStudentProgress(c.id, studentId);
      const lessons = lmsCourseService.getLessonsByCourse(c.id).filter((l) => l.status === 'PUBLISHED');

      completedLessonsCount += progress.completedLessonIds.length;
      totalLessonsCount += lessons.length;
      totalPct += progress.overallCompletionPercentage;

      const quizzes = lmsActivityService.getQuizzesByCourse(c.id).filter((q) => q.status === 'PUBLISHED');
      quizzes.forEach((q) => {
        const attempts = lmsActivityService.getStudentAttempts(q.id, studentId);
        if (attempts.length < q.maxAttempts) {
          upcomingQuizzes.push({
            quizId: q.id,
            title: q.title,
            courseTitle: c.title,
            maxAttempts: q.maxAttempts,
          });
        }
        attempts.forEach((att) => {
          if (att.score !== undefined && att.maxScore !== undefined) {
            recentScores.push({
              quizTitle: q.title,
              score: att.score,
              maxScore: att.maxScore,
              percentage: att.percentage || 0,
              date: att.submittedAt ? att.submittedAt.slice(0, 10) : 'Recent',
            });
          }
        });
      });
    });

    const overallPct = studentCourses.length > 0 ? Math.round(totalPct / studentCourses.length) : 0;

    return {
      enrolledCourses: studentCourses,
      completedLessonsCount,
      totalLessonsCount,
      overallProgressPercentage: overallPct,
      upcomingQuizzes,
      recentScores,
    };
  }

  /**
   * Parent Learning View Metrics
   */
  public getParentDashboardMetrics(
    childId: string,
    childName: string,
    organizationId: string
  ): ParentDashboardMetrics {
    const studentCourses = lmsCourseService.getStudentCourses(childId, organizationId);

    const enrolledCourses = studentCourses.map((c) => {
      const progress = lmsProgressService.getStudentProgress(c.id, childId);
      const lessons = lmsCourseService.getLessonsByCourse(c.id).filter((l) => l.status === 'PUBLISHED');
      return {
        course: c,
        progress,
        completedLessons: progress.completedLessonIds.length,
        totalLessons: lessons.length,
      };
    });

    return {
      childId,
      childName,
      enrolledCourses,
    };
  }
}

export const lmsAnalyticsService = new LMSAnalyticsService();

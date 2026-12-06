/**
 * The Great Garden School OS - Homework Progress & Role Intelligence Service (Phase 9C)
 * Delivers dedicated progress calculations for Students, Parents, Teachers, and School Principals.
 */

import { UserSession } from '../../types/auth';
import { HomeworkModel } from '../../types/homework';
import { HomeworkSubmission } from '../../types/homeworkSubmission';
import {
  StudentHomeworkProgress,
  ParentChildHomeworkProgress,
  TeacherHomeworkPerformance,
  TeacherGradingBacklogItem,
  PrincipalHomeworkSummary,
} from '../../types/homeworkAnalytics';
import { homeworkService } from './homeworkService';
import { homeworkSubmissionService } from './homeworkSubmissionService';
import { homeworkAnalyticsService } from './homeworkAnalyticsService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { teacherService } from '../teachers/teacherService';
import { parentPortalService } from '../parents/parentPortalService';

class HomeworkProgressService {
  /**
   * Get Student Homework Progress
   */
  public getStudentProgress(
    studentId: string,
    timeframe: 'this_week' | 'this_month' | 'current_term' | 'all' = 'all',
    session: UserSession | null
  ): StudentHomeworkProgress {
    const activeEnrollment = studentEnrollmentService.getActiveEnrollmentForStudent(studentId);

    const className = activeEnrollment?.className || 'Grade 10';
    const sectionName = activeEnrollment?.sectionName || 'Section A';
    const studentName = activeEnrollment?.studentName || session?.fullName || 'Student';
    const admissionNumber = activeEnrollment?.admissionNumber || 'ADM-001';

    // Get all published homework for this student's class/section
    const allHomework = homeworkService.getAll({}, session).filter(
      (h) =>
        h.status === 'published' &&
        (h.classId === activeEnrollment?.classId || !activeEnrollment?.classId) &&
        (h.sectionId === activeEnrollment?.sectionId || !h.sectionId || !activeEnrollment?.sectionId)
    );

    // Apply timeframe filter
    const now = new Date();
    let filteredHw = allHomework;

    if (timeframe === 'this_week') {
      const weekStart = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
      filteredHw = allHomework.filter((h) => new Date(h.issueDate) >= weekStart);
    } else if (timeframe === 'this_month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      filteredHw = allHomework.filter((h) => new Date(h.issueDate) >= monthStart);
    }

    // Get submissions by this student
    const studentSubmissions = homeworkSubmissionService.getAllSubmissions({ studentId }, session);
    const subMap = new Map<string, HomeworkSubmission>();
    studentSubmissions.forEach((s) => {
      subMap.set(s.homeworkId, s);
    });

    let submittedCount = 0;
    let missingCount = 0;
    let overdueCount = 0;
    let gradedCount = 0;
    let exemptedCount = 0;

    const recentHomeworkList: StudentHomeworkProgress['recentHomework'] = [];
    const upcomingDeadlinesList: StudentHomeworkProgress['upcomingDeadlines'] = [];

    filteredHw.forEach((h) => {
      const sub = subMap.get(h.id);
      const isPastDue = new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59')).getTime() < now.getTime();
      const dueTimeObj = new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59'));
      const hoursRemaining = Math.round((dueTimeObj.getTime() - now.getTime()) / (1000 * 3600));

      if (sub && !sub.isDraft) {
        if (sub.status === 'excused' || sub.status === 'waived' || sub.exemption) {
          exemptedCount++;
        } else {
          submittedCount++;
          if (sub.status === 'graded' || sub.finalMarks !== undefined) {
            gradedCount++;
          }
        }
      } else {
        if (isPastDue) {
          missingCount++;
          overdueCount++;
        }
      }

      // Add to recent homework list (up to 10)
      if (recentHomeworkList.length < 10) {
        recentHomeworkList.push({
          id: h.id,
          title: h.title,
          subjectName: h.subjectName,
          dueDate: h.dueDate,
          dueTime: h.dueTime,
          status: sub ? sub.status : 'not_submitted',
          marks: sub?.finalMarks,
          maxMarks: h.maxMarks,
          grade: sub?.finalGrade,
          isLate: sub?.lateStatus === 'late' || sub?.lateStatus === 'very_late',
        });
      }

      // Add to upcoming deadlines if not yet past due and not submitted
      if (hoursRemaining > 0 && (!sub || sub.isDraft)) {
        upcomingDeadlinesList.push({
          id: h.id,
          title: h.title,
          subjectName: h.subjectName,
          dueDate: h.dueDate,
          dueTime: h.dueTime,
          hoursRemaining,
          status: sub?.isDraft ? 'draft_saved' : 'pending_submission',
        });
      }
    });

    // Sort upcoming deadlines by closest due date first
    upcomingDeadlinesList.sort((a, b) => a.hoursRemaining - b.hoursRemaining);

    // Calculate score percentage
    const scoredSubs = studentSubmissions.filter((s) => s.finalPercentage !== undefined);
    const avgScore =
      scoredSubs.length > 0
        ? Math.round((scoredSubs.reduce((a, b) => a + (b.finalPercentage || 0), 0) / scoredSubs.length) * 10) / 10
        : undefined;

    const denominator = Math.max(1, filteredHw.length - exemptedCount);
    const completionRate = Math.min(100, Math.round((submittedCount / denominator) * 1000) / 10);

    return {
      studentId,
      studentName,
      admissionNumber,
      className,
      sectionName,
      timeframe,
      totalAssigned: filteredHw.length,
      submittedCount,
      missingCount,
      overdueCount,
      gradedCount,
      exemptedCount,
      averageScorePercentage: avgScore,
      completionRate,
      recentHomework: recentHomeworkList,
      upcomingDeadlines: upcomingDeadlinesList,
    };
  }

  /**
   * Get Parent Child Progress (scoped to parent's children)
   */
  public getParentChildrenProgress(session: UserSession | null): ParentChildHomeworkProgress[] {
    if (!session) return [];
    const children = parentPortalService.getAuthorizedChildren(session);

    return children.map((c) => {
      const progress = this.getStudentProgress(c.id, 'all', session);
      return {
        childId: c.id,
        childName: c.fullName,
        admissionNumber: c.admissionNumber,
        className: c.classSectionName || 'Grade 10',
        sectionName: '',
        avatarUrl: c.avatarUrl,
        progress,
      };
    });
  }

  /**
   * Get Teacher Performance & Grading Backlog Dashboard
   */
  public getTeacherPerformance(teacherId: string, session: UserSession | null): TeacherHomeworkPerformance {
    const allTeachers = teacherService.getTeachers({ page: 1, pageSize: 100 }, session).teachers;
    const teacher = allTeachers.find((t) => t.id === teacherId);
    const teacherName = teacher?.fullName || session?.fullName || 'Teacher';

    const homework = homeworkService.getAll({ teacherId }, session);
    const published = homework.filter((h) => h.status === 'published');
    const now = new Date();

    const activeHw = published.filter((h) => new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59')) >= now);
    const overdueHw = published.filter((h) => new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59')) < now);
    const dueSoon = published.filter((h) => {
      const diff = (new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59')).getTime() - now.getTime()) / (1000 * 3600);
      return diff > 0 && diff <= 48;
    });

    const allSubs = homeworkSubmissionService.getAllSubmissions();
    const hwIds = new Set(homework.map((h) => h.id));
    const teacherSubs = allSubs.filter((s) => hwIds.has(s.homeworkId) && !s.isDraft);

    const pendingReviewSubs = teacherSubs.filter(
      (s) => s.status === 'submitted' || s.status === 'late' || s.status === 'under_review'
    );
    const gradedSubs = teacherSubs.filter((s) => s.status === 'graded' || s.finalMarks !== undefined);

    // Build backlog items
    const backlogItems: TeacherGradingBacklogItem[] = [];
    homework.forEach((h) => {
      const hSubs = pendingReviewSubs.filter((s) => s.homeworkId === h.id);
      if (hSubs.length > 0) {
        // Sort submissions to find the oldest
        const sorted = [...hSubs].sort(
          (a, b) => new Date(a.submittedAt || a.createdAt).getTime() - new Date(b.submittedAt || b.createdAt).getTime()
        );
        const oldest = sorted[0];
        const oldestDate = oldest.submittedAt || oldest.createdAt;
        const daysWaiting = Math.max(
          1,
          Math.floor((now.getTime() - new Date(oldestDate).getTime()) / (1000 * 3600 * 24))
        );

        backlogItems.push({
          homeworkId: h.id,
          homeworkTitle: h.title,
          subjectName: h.subjectName,
          className: h.className,
          sectionName: h.sectionName || 'All Sections',
          teacherId,
          teacherName,
          dueDate: h.dueDate,
          submissionsWaiting: hSubs.length,
          oldestSubmissionDate: oldestDate,
          daysWaiting,
          gradingMethod: h.gradingMethod,
        });
      }
    });

    // Sort backlog: Oldest days waiting first, then most pending
    backlogItems.sort((a, b) => b.daysWaiting - a.daysWaiting || b.submissionsWaiting - a.submissionsWaiting);

    // Low completion classes detection
    const lowCompletionClasses: TeacherHomeworkPerformance['lowCompletionClasses'] = [];
    const classPerformance = homeworkAnalyticsService.getClassPerformance({}, session);
    classPerformance.forEach((cp) => {
      if (cp.completionRate < 70 && cp.totalAssigned > 0) {
        lowCompletionClasses.push({
          classId: cp.classId,
          className: cp.className,
          sectionName: 'All',
          subjectName: homework.find((h) => h.classId === cp.classId)?.subjectName || 'General',
          completionRate: cp.completionRate,
        });
      }
    });

    const expectedTotal = Math.max(1, published.length * 24);
    const submissionRate = Math.min(100, Math.round((teacherSubs.length / expectedTotal) * 1000) / 10);
    const gradingCompletionRate =
      teacherSubs.length > 0 ? Math.round((gradedSubs.length / teacherSubs.length) * 1000) / 10 : 0;

    return {
      teacherId,
      teacherName,
      email: teacher?.email,
      assignedCount: homework.length,
      activeCount: activeHw.length,
      dueSoonCount: dueSoon.length,
      overdueCount: overdueHw.length,
      totalSubmissions: teacherSubs.length,
      pendingReviews: pendingReviewSubs.length,
      gradedCount: gradedSubs.length,
      submissionRate,
      gradingCompletionRate,
      backlogItems,
      lowCompletionClasses,
    };
  }

  /**
   * Get Principal & School Admin Executive Summary
   */
  public getPrincipalExecutiveSummary(session: UserSession | null): PrincipalHomeworkSummary {
    const kpis = homeworkAnalyticsService.getExecutiveKPIs({}, session);
    const classes = homeworkAnalyticsService.getClassPerformance({}, session);
    const now = new Date();

    const classesWithHighMissing = classes
      .filter((c) => c.missingCount > 0)
      .map((c) => ({
        className: c.className,
        sectionName: 'All Sections',
        missingCount: c.missingCount,
        missingRate:
          c.totalExpectedSubmissions > 0
            ? Math.round((c.missingCount / c.totalExpectedSubmissions) * 1000) / 10
            : 0,
      }))
      .sort((a, b) => b.missingCount - a.missingCount)
      .slice(0, 5);

    const classesWithLowSubmission = classes
      .filter((c) => c.totalAssigned > 0 && c.completionRate < 80)
      .map((c) => ({
        className: c.className,
        sectionName: 'All Sections',
        submissionRate: c.completionRate,
      }))
      .sort((a, b) => a.submissionRate - b.submissionRate)
      .slice(0, 5);

    const teachers = teacherService.getTeachers({ page: 1, pageSize: 100 }, session).teachers;
    const topGradingBacklogTeachers = teachers
      .map((t) => {
        const perf = this.getTeacherPerformance(t.id, session);
        return {
          teacherName: t.fullName,
          pendingCount: perf.pendingReviews,
          oldestDaysWaiting: perf.backlogItems[0]?.daysWaiting || 0,
        };
      })
      .filter((t) => t.pendingCount > 0)
      .sort((a, b) => b.pendingCount - a.pendingCount)
      .slice(0, 5);

    // Deadlines summary
    const allHw = homeworkService.getAll({}, session).filter((h) => h.status === 'published');
    let dueToday = 0;
    let dueTomorrow = 0;
    let dueThisWeek = 0;

    allHw.forEach((h) => {
      const due = new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59'));
      const diffDays = (due.getTime() - now.getTime()) / (1000 * 3600 * 24);
      if (diffDays >= 0 && diffDays <= 1) dueToday++;
      else if (diffDays > 1 && diffDays <= 2) dueTomorrow++;
      else if (diffDays > 2 && diffDays <= 7) dueThisWeek++;
    });

    return {
      kpis,
      totalActiveHomework: kpis.publishedCount,
      unreviewedSubmissions: kpis.awaitingReviewCount,
      classesWithHighMissing,
      classesWithLowSubmission,
      topGradingBacklogTeachers,
      upcomingDeadlinesSummary: {
        dueToday,
        dueTomorrow,
        dueThisWeek,
      },
    };
  }
}

export const homeworkProgressService = new HomeworkProgressService();

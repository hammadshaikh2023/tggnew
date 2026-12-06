/**
 * The Great Garden School OS - Homework Activity Timeline Service (Phase 9C)
 * Constructs chronological, privacy-safe audit & lifecycle timelines for assignments.
 */

import { UserSession } from '../../types/auth';
import { HomeworkTimelineEvent } from '../../types/homeworkAnalytics';
import { homeworkService } from './homeworkService';
import { homeworkSubmissionService } from './homeworkSubmissionService';

class HomeworkTimelineService {
  /**
   * Get Timeline events for a specific homework assignment
   */
  public getTimelineForHomework(homeworkId: string, session: UserSession | null): HomeworkTimelineEvent[] {
    const hw = homeworkService.getById(homeworkId, session);
    if (!hw) return [];

    const isStudentOrParent = session?.activeRole === 'student' || session?.activeRole === 'parent';
    const events: HomeworkTimelineEvent[] = [];

    // 1. Created Event
    events.push({
      id: `evt_created_${hw.id}`,
      homeworkId: hw.id,
      eventType: 'created',
      title: 'Homework Created',
      description: `Assignment authored by ${hw.teacherName} with due date ${hw.dueDate}.`,
      actorId: hw.teacherId,
      actorName: hw.teacherName,
      actorRole: 'teacher',
      timestamp: hw.createdAt,
      isInternalOnly: false,
    });

    // 2. Scheduled or Published Event
    if (hw.status === 'scheduled' && hw.scheduledPublishAt) {
      events.push({
        id: `evt_sched_${hw.id}`,
        homeworkId: hw.id,
        eventType: 'scheduled',
        title: 'Publication Scheduled',
        description: `Set to automatically publish on ${hw.scheduledPublishAt}.`,
        actorId: hw.teacherId,
        actorName: hw.teacherName,
        actorRole: 'teacher',
        timestamp: hw.createdAt,
        isInternalOnly: false,
      });
    }

    if (hw.status === 'published' || hw.status === 'completed') {
      events.push({
        id: `evt_pub_${hw.id}`,
        homeworkId: hw.id,
        eventType: 'published',
        title: 'Homework Published',
        description: `Deliverables broadcast to ${hw.className} roster. Submissions enabled.`,
        actorId: hw.teacherId,
        actorName: hw.teacherName,
        actorRole: 'teacher',
        timestamp: hw.publishedAt || hw.createdAt,
        isInternalOnly: false,
      });
    }

    // 3. Submissions & Grading Events
    const submissions = homeworkSubmissionService.getAllSubmissions({ homeworkId: hw.id });

    submissions.forEach((sub) => {
      // For student/parent, only show events related to their student
      if (isStudentOrParent) {
        const studentId = session?.activeRole === 'student' ? session.userId : undefined;
        // In parent mode, check if linked
        const isSelfStudent = studentId && sub.studentId === studentId;
        const isLinkedChild = session?.linkedStudentIds?.includes(sub.studentId);
        if (!isSelfStudent && !isLinkedChild) {
          return;
        }
      }

      if (sub.submittedAt) {
        const latestAttempt = sub.attempts?.[sub.attempts.length - 1];
        const fileCount = latestAttempt?.files?.length || sub.draftContent?.files?.length || 0;
        events.push({
          id: `evt_sub_${sub.id}`,
          homeworkId: hw.id,
          submissionId: sub.id,
          eventType: 'submission_received',
          title: `Submission Received from ${sub.studentName}`,
          description: `Coursework submitted with ${fileCount} attached files (${sub.lateStatus === 'late' ? 'Late' : 'On-time'}).`,
          actorId: sub.studentId,
          actorName: sub.studentName,
          actorRole: 'student',
          timestamp: sub.submittedAt,
          isInternalOnly: false,
        });
      }

      if (sub.status === 'resubmission_requested') {
        events.push({
          id: `evt_resub_${sub.id}`,
          homeworkId: hw.id,
          submissionId: sub.id,
          eventType: 'resubmission_requested',
          title: `Resubmission Requested for ${sub.studentName}`,
          description: sub.latestReview?.resubmissionDetails?.reason || sub.latestReview?.feedback?.generalFeedback || 'Teacher requested corrections before final grading.',
          actorId: sub.latestReview?.reviewerId || hw.teacherId,
          actorName: sub.latestReview?.reviewerName || hw.teacherName,
          actorRole: 'teacher',
          timestamp: sub.updatedAt,
          isInternalOnly: false,
        });
      }

      if (sub.status === 'graded' && sub.finalMarks !== undefined) {
        events.push({
          id: `evt_grade_${sub.id}`,
          homeworkId: hw.id,
          submissionId: sub.id,
          eventType: 'grade_added',
          title: `Graded: ${sub.studentName} (${sub.finalMarks}/${hw.maxMarks || 100})`,
          description: `Evaluated by ${sub.latestReview?.reviewerName || hw.teacherName}. Grade: ${sub.finalGrade || 'Pass'}.`,
          actorId: sub.latestReview?.reviewerId || hw.teacherId,
          actorName: sub.latestReview?.reviewerName || hw.teacherName,
          actorRole: 'teacher',
          timestamp: sub.gradedAt || sub.updatedAt,
          isInternalOnly: false,
        });
      }

      if (sub.exemption) {
        events.push({
          id: `evt_exemption_${sub.id}`,
          homeworkId: hw.id,
          submissionId: sub.id,
          eventType: 'exemption_granted',
          title: `Exemption Granted: ${sub.studentName}`,
          description: `Excused/Waived: ${sub.exemption.reason}`,
          actorId: sub.exemption.grantedById || hw.teacherId,
          actorName: sub.exemption.grantedByName || hw.teacherName,
          actorRole: 'teacher',
          timestamp: sub.exemption.grantedAt,
          isInternalOnly: false,
        });
      }
    });

    // Filter out internal only events for students/parents
    let result = events;
    if (isStudentOrParent) {
      result = events.filter((e) => !e.isInternalOnly);
    }

    // Sort by timestamp descending
    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
}

export const homeworkTimelineService = new HomeworkTimelineService();

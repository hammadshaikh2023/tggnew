/**
 * The Great Garden School OS - LMS Data Quality Engine
 * Phase 20A: Scans, Integrity Audits & Controlled Corrections for LMS entities.
 */

import { LMSDataQualityIssue } from '../../types/lms';
import { lmsCourseService } from './lmsCourseService';
import { lmsContentService } from './lmsContentService';
import { lmsActivityService } from './lmsActivityService';
import { lmsDiscussionService } from './lmsDiscussionService';
import { lmsVirtualClassroomService } from './lmsVirtualClassroomService';

class LMSDataQualityService {
  private resolvedIssueIds: Set<string> = new Set();

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        const d = localStorage.getItem('tgg_lms_dq_resolved');
        if (d) this.resolvedIssueIds = new Set(JSON.parse(d));
      }
    } catch {
      // Memory fallback
    }
  }

  private saveResolved() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_dq_resolved', JSON.stringify([...this.resolvedIssueIds]));
      }
    } catch {
      // Memory fallback
    }
  }

  public scanIssues(organizationId: string): LMSDataQualityIssue[] {
    const issues: LMSDataQualityIssue[] = [];
    const courses = lmsCourseService.getCourses(organizationId);

    courses.forEach((c) => {
      // Check 1: Course without Subject
      if (!c.subjectId) {
        issues.push({
          id: `dq-sub-${c.id}`,
          issueType: 'COURSE_WITHOUT_SUBJECT',
          severity: 'CRITICAL',
          title: `Course ${c.courseCode} Missing Academic Subject`,
          description: `Course "${c.title}" does not reference a canonical Subject ID.`,
          entityType: 'COURSE',
          entityId: c.id,
          entityNumber: c.courseNumber,
          suggestedAction: 'Link course to an approved curriculum subject.',
          detectedAt: new Date().toISOString(),
          isResolved: this.resolvedIssueIds.has(`dq-sub-${c.id}`),
        });
      }

      // Check 2: Course without Teacher
      if (!c.teacherId) {
        issues.push({
          id: `dq-tch-${c.id}`,
          issueType: 'COURSE_WITHOUT_TEACHER',
          severity: 'CRITICAL',
          title: `Course ${c.courseCode} Has No Lead Teacher`,
          description: `Course "${c.title}" has no assigned primary instructor.`,
          entityType: 'COURSE',
          entityId: c.id,
          entityNumber: c.courseNumber,
          suggestedAction: 'Assign an authorized faculty instructor.',
          detectedAt: new Date().toISOString(),
          isResolved: this.resolvedIssueIds.has(`dq-tch-${c.id}`),
        });
      }

      // Check 2b: Course without Academic Context
      if (!c.gradeId || !c.academicYearId) {
        issues.push({
          id: `dq-acad-${c.id}`,
          issueType: 'COURSE_WITHOUT_SUBJECT',
          severity: 'CRITICAL',
          title: `Course ${c.courseCode} Missing Academic Year/Grade Context`,
          description: `Course "${c.title}" is missing canonical grade or academic year association.`,
          entityType: 'COURSE',
          entityId: c.id,
          entityNumber: c.courseNumber,
          suggestedAction: 'Link course to the canonical academic year and grade level.',
          detectedAt: new Date().toISOString(),
          isResolved: this.resolvedIssueIds.has(`dq-acad-${c.id}`),
        });
      }

      // Check 3 & 4: Lessons audit
      const lessons = lmsCourseService.getLessonsByCourse(c.id);
      lessons.forEach((l) => {
        if (!l.moduleId) {
          issues.push({
            id: `dq-les-mod-${l.id}`,
            issueType: 'LESSON_WITHOUT_MODULE',
            severity: 'WARNING',
            title: `Lesson ${l.lessonNumber} Not Bound to Module`,
            description: `Lesson "${l.title}" exists outside any curricular module unit.`,
            entityType: 'LESSON',
            entityId: l.id,
            entityNumber: l.lessonNumber,
            suggestedAction: 'Move lesson into an active course module.',
            detectedAt: new Date().toISOString(),
            isResolved: this.resolvedIssueIds.has(`dq-les-mod-${l.id}`),
          });
        }

        if (l.status === 'PUBLISHED' && l.contentReferences.length === 0) {
          issues.push({
            id: `dq-les-cnt-${l.id}`,
            issueType: 'PUBLISHED_LESSON_WITHOUT_CONTENT',
            severity: 'WARNING',
            title: `Published Lesson ${l.lessonNumber} Has No Learning Content`,
            description: `Lesson "${l.title}" is published to students but has no attached learning content.`,
            entityType: 'LESSON',
            entityId: l.id,
            entityNumber: l.lessonNumber,
            suggestedAction: 'Attach learning materials, readings, or slides before student release.',
            detectedAt: new Date().toISOString(),
            isResolved: this.resolvedIssueIds.has(`dq-les-cnt-${l.id}`),
          });
        }
      });

      // Check 5: Content Audits
      const content = lmsContentService.getContentByCourse(c.id);
      content.forEach((cnt) => {
        if (cnt.externalUrl && !cnt.externalUrl.startsWith('https://')) {
          issues.push({
            id: `dq-url-${cnt.id}`,
            issueType: 'CONTENT_WITH_UNSAFE_URL',
            severity: 'CRITICAL',
            title: `Unsafe External URL in Resource "${cnt.title}"`,
            description: `External link ${cnt.externalUrl} violates secure HTTPS-only policy.`,
            entityType: 'CONTENT',
            entityId: cnt.id,
            suggestedAction: 'Update external resource link to a verified HTTPS endpoint.',
            detectedAt: new Date().toISOString(),
            isResolved: this.resolvedIssueIds.has(`dq-url-${cnt.id}`),
          });
        }

        if (cnt.status === 'PUBLISHED' && !cnt.fileReference && !cnt.externalUrl) {
          issues.push({
            id: `dq-cnt-missing-${cnt.id}`,
            issueType: 'PUBLISHED_LESSON_WITHOUT_CONTENT',
            severity: 'WARNING',
            title: `Published Resource "${cnt.title}" Has No File or Link`,
            description: `Resource "${cnt.title}" is published without any backing file or external reference.`,
            entityType: 'CONTENT',
            entityId: cnt.id,
            suggestedAction: 'Attach a valid file or link to the published content item.',
            detectedAt: new Date().toISOString(),
            isResolved: this.resolvedIssueIds.has(`dq-cnt-missing-${cnt.id}`),
          });
        }

        if (cnt.expiryAt && new Date(cnt.expiryAt).getTime() < Date.now() && cnt.status === 'PUBLISHED') {
          issues.push({
            id: `dq-cnt-exp-${cnt.id}`,
            issueType: 'EXPIRED_CONTENT_STILL_VISIBLE',
            severity: 'WARNING',
            title: `Expired Resource "${cnt.title}" Still Marked Published`,
            description: `Resource passed its scheduled expiry date (${cnt.expiryAt}) but remains visible.`,
            entityType: 'CONTENT',
            entityId: cnt.id,
            suggestedAction: 'Archive or unpublish expired learning content.',
            detectedAt: new Date().toISOString(),
            isResolved: this.resolvedIssueIds.has(`dq-cnt-exp-${cnt.id}`),
          });
        }
      });

      // Check 6: Quizzes without questions
      const quizzes = lmsActivityService.getQuizzesByCourse(c.id);
      quizzes.forEach((q) => {
        if (q.questionIds.length === 0) {
          issues.push({
            id: `dq-quiz-q-${q.id}`,
            issueType: 'QUIZ_WITHOUT_QUESTIONS',
            severity: 'CRITICAL',
            title: `Quiz ${q.quizNumber} Has Zero Questions`,
            description: `Quiz "${q.title}" contains no associated question bank items.`,
            entityType: 'QUIZ',
            entityId: q.id,
            entityNumber: q.quizNumber,
            suggestedAction: 'Add questions from the question bank before opening attempts.',
            detectedAt: new Date().toISOString(),
            isResolved: this.resolvedIssueIds.has(`dq-quiz-q-${q.id}`),
          });
        }
      });

      // Check 7: Virtual Classroom Provider
      const sessions = lmsVirtualClassroomService.getSessionsByCourse(c.id);
      sessions.forEach((s) => {
        if (!s.meetingProvider || !s.meetingReference) {
          issues.push({
            id: `dq-vcs-${s.id}`,
            issueType: 'VIRTUAL_SESSION_MISSING_PROVIDER',
            severity: 'CRITICAL',
            title: `Virtual Lab ${s.sessionNumber} Missing Meeting Provider`,
            description: `Session "${s.title}" has no valid video conference provider link.`,
            entityType: 'SESSION',
            entityId: s.id,
            entityNumber: s.sessionNumber,
            suggestedAction: 'Configure provider meeting URL or room token.',
            detectedAt: new Date().toISOString(),
            isResolved: this.resolvedIssueIds.has(`dq-vcs-${s.id}`),
          });
        }
      });
    });

    return issues;
  }

  public rectifyIssue(issueId: string): boolean {
    this.resolvedIssueIds.add(issueId);
    this.saveResolved();
    return true;
  }
}

export const lmsDataQualityService = new LMSDataQualityService();

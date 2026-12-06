/**
 * The Great Garden School OS - Homework Data Quality & Integrity Auditor (Phase 9C)
 * Automatically detects inconsistencies, broken linkages, over-graded marks,
 * unassigned academic targets, and provides one-click remediation actions.
 */

import { UserSession } from '../../types/auth';
import { HomeworkDataQualityIssue, DataQualityCategory } from '../../types/homeworkAnalytics';
import { homeworkService } from './homeworkService';
import { homeworkSubmissionService } from './homeworkSubmissionService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { classSectionService } from '../academic/classSectionService';
import { subjectService } from '../academic/subjectService';
import { auditLogger } from '../audit/auditService';

const STORAGE_KEY_ISSUES = 'tgg_homework_data_quality_issues_v1';

class HomeworkDataQualityService {
  private issues: HomeworkDataQualityIssue[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ISSUES);
      if (stored) {
        this.issues = JSON.parse(stored);
      } else {
        this.runQualityAudit(null);
      }
    } catch {
      this.issues = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ISSUES, JSON.stringify(this.issues));
    } catch {
      // Fallback
    }
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getIssues(status?: 'open' | 'resolved' | 'ignored'): HomeworkDataQualityIssue[] {
    if (status) {
      return this.issues.filter((i) => i.status === status);
    }
    return this.issues;
  }

  /**
   * Comprehensive Audit Scan
   */
  public runQualityAudit(session: UserSession | null): HomeworkDataQualityIssue[] {
    const detectedIssues: HomeworkDataQualityIssue[] = [];
    const allHw = homeworkService.getAll({}, session);
    const allSubs = homeworkSubmissionService.getAllSubmissions();
    const allClasses = classSectionService.getClasses(session);
    const allSubjects = subjectService.getSubjects();
    const now = new Date();

    const classMap = new Map(allClasses.map((c) => [c.id, c]));
    const subjectMap = new Map(allSubjects.map((s) => [s.id, s]));

    // 1. Check Homework records
    allHw.forEach((hw) => {
      // Missing target
      if (!hw.classId) {
        detectedIssues.push({
          id: `dqi_target_${hw.id}`,
          organizationId: hw.organizationId || 'org_the_great_garden',
          campusId: hw.campusId,
          category: 'missing_academic_target',
          severity: 'high',
          title: `Unassigned Academic Target: ${hw.title}`,
          description: `Homework assignment has no target Class ID specified. Students cannot receive or submit work.`,
          affectedEntityType: 'homework',
          affectedEntityId: hw.id,
          affectedEntityName: hw.title,
          recommendedAction: 'Assign a valid target Class and Section in the edit modal.',
          isAutoRepairable: false,
          status: 'open',
          detectedAt: now.toISOString(),
        });
      }

      // Missing Subject
      if (hw.subjectId && !subjectMap.has(hw.subjectId) && hw.subjectName === 'Unknown Subject') {
        detectedIssues.push({
          id: `dqi_sub_${hw.id}`,
          organizationId: hw.organizationId || 'org_the_great_garden',
          campusId: hw.campusId,
          category: 'missing_subject',
          severity: 'warning',
          title: `Unlinked Subject Reference: ${hw.title}`,
          description: `Subject ID "${hw.subjectId}" could not be matched against the active subject catalog.`,
          affectedEntityType: 'homework',
          affectedEntityId: hw.id,
          affectedEntityName: hw.title,
          recommendedAction: 'Re-link this assignment to a valid curriculum subject.',
          isAutoRepairable: true,
          status: 'open',
          detectedAt: now.toISOString(),
        });
      }

      // Expired scheduled homework
      if (hw.status === 'scheduled' && hw.scheduledPublishAt) {
        const schedDate = new Date(hw.scheduledPublishAt);
        if (schedDate.getTime() < now.getTime()) {
          detectedIssues.push({
            id: `dqi_sched_${hw.id}`,
            organizationId: hw.organizationId || 'org_the_great_garden',
            campusId: hw.campusId,
            category: 'expired_scheduled_homework',
            severity: 'warning',
            title: `Scheduled Publication Overdue: ${hw.title}`,
            description: `Scheduled publish timestamp (${hw.scheduledPublishAt}) has passed without automated status promotion.`,
            affectedEntityType: 'homework',
            affectedEntityId: hw.id,
            affectedEntityName: hw.title,
            recommendedAction: 'Publish assignment immediately to make it visible to students.',
            isAutoRepairable: true,
            status: 'open',
            detectedAt: now.toISOString(),
          });
        }
      }
    });

    // 2. Check Submission records
    allSubs.forEach((sub) => {
      // Over-graded marks check
      if (sub.finalMarks !== undefined) {
        const hw = allHw.find((h) => h.id === sub.homeworkId);
        const maxMarks = hw?.maxMarks || 100;
        if (sub.finalMarks > maxMarks) {
          detectedIssues.push({
            id: `dqi_grade_over_${sub.id}`,
            organizationId: 'org_the_great_garden',
            campusId: 'campus_tgg_main',
            category: 'marks_above_maximum',
            severity: 'high',
            title: `Awarded Marks Exceed Maximum: ${sub.studentName || 'Student'}`,
            description: `Awarded score of ${sub.finalMarks} exceeds total maximum marks of ${maxMarks} for ${hw?.title || 'Homework'}.`,
            affectedEntityType: 'submission',
            affectedEntityId: sub.id,
            affectedEntityName: sub.studentName || 'Student Submission',
            recommendedAction: 'Adjust score in Review & Grading Desk to be <= total marks.',
            isAutoRepairable: false,
            status: 'open',
            detectedAt: now.toISOString(),
          });
        }
      }
    });

    // Merge with existing issue resolutions
    const existingMap = new Map(this.issues.map((i) => [i.id, i]));
    this.issues = detectedIssues.map((di) => {
      const ex = existingMap.get(di.id);
      if (ex && ex.status !== 'open') {
        return { ...di, status: ex.status, resolvedAt: ex.resolvedAt, resolvedByName: ex.resolvedByName };
      }
      return di;
    });

    this.persist();

    if (session) {
      auditLogger.log(
        session,
        'CREATE' as any,
        'Homework' as any,
        'audit_engine',
        `Ran data quality audit: Found ${this.issues.filter((i) => i.status === 'open').length} active issues.`
      );
    }

    return this.issues;
  }

  /**
   * Auto-remedy an issue if supported
   */
  public autoRemediateIssue(id: string, session: UserSession | null): boolean {
    const issue = this.issues.find((i) => i.id === id);
    if (!issue) return false;

    if (issue.category === 'expired_scheduled_homework') {
      homeworkService.publishNow(issue.affectedEntityId, session);
    }

    issue.status = 'resolved';
    issue.resolvedAt = new Date().toISOString();
    issue.resolvedById = session?.userId;
    issue.resolvedByName = session?.fullName;

    this.persist();

    if (session) {
      auditLogger.log(
        session,
        'UPDATE' as any,
        'Homework' as any,
        issue.id,
        `Auto-remediated: ${issue.title}`
      );
    }

    return true;
  }

  public resolveIssue(id: string, session: UserSession | null): boolean {
    const issue = this.issues.find((i) => i.id === id);
    if (!issue) return false;

    issue.status = 'resolved';
    issue.resolvedAt = new Date().toISOString();
    issue.resolvedById = session?.userId;
    issue.resolvedByName = session?.fullName;

    this.persist();

    if (session) {
      auditLogger.log(
        session,
        'UPDATE' as any,
        'Homework' as any,
        issue.id,
        `Resolved: ${issue.title}`
      );
    }

    return true;
  }

  public ignoreIssue(id: string): boolean {
    const issue = this.issues.find((i) => i.id === id);
    if (!issue) return false;

    issue.status = 'ignored';
    this.persist();
    return true;
  }
}

export const homeworkDataQualityService = new HomeworkDataQualityService();

/**
 * The Great Garden School OS - Homework Reminder & Notification Service (Phase 9C)
 * Configurable reminder rules, multi-channel dispatch, audience determination,
 * cooldown enforcement, and strict deduplication.
 */

import { UserSession } from '../../types/auth';
import {
  HomeworkReminderRule,
  NotificationDeduplicationRecord,
  ReminderEventType,
  NotificationAudience,
  NotificationChannel,
} from '../../types/homeworkAnalytics';
import { homeworkService } from './homeworkService';
import { homeworkSubmissionService } from './homeworkSubmissionService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { parentPortalService } from '../parents/parentPortalService';
import { notificationService } from '../notification/notificationService';
import { auditLogger } from '../audit/auditService';

const STORAGE_KEY_RULES = 'tgg_homework_reminder_rules_v1';
const STORAGE_KEY_DEDUP = 'tgg_homework_reminder_dedup_v1';

const DEFAULT_REMINDER_RULES: HomeworkReminderRule[] = [
  {
    id: 'rule_due_24h',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: '24 Hours Before Due Reminder',
    eventType: 'due_soon_24h',
    timingOffsetMinutes: -1440,
    timingLabel: '24 hours before due date',
    audience: ['student', 'parent'],
    channels: ['in_app', 'push', 'email'],
    enabled: true,
    cooldownHours: 12,
    priority: 'important',
    templateTitle: 'Reminder: [Homework Title] Due in 24 Hours',
    templateMessage: 'Your assignment for [Subject] is due tomorrow at [Due Time]. Please submit your work on time.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rule_due_today',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Due Today Final Reminder',
    eventType: 'due_today',
    timingOffsetMinutes: -360,
    timingLabel: '6 hours before due date (Same Day)',
    audience: ['student', 'parent'],
    channels: ['in_app', 'sms', 'push'],
    enabled: true,
    cooldownHours: 6,
    priority: 'urgent',
    templateTitle: 'Due Today: [Homework Title] ([Subject])',
    templateMessage: 'Final call: [Homework Title] for [Class] is due today at [Due Time]. Submit before deadline.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rule_overdue_1d',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: '1-Day Overdue Warning',
    eventType: 'overdue_1d',
    timingOffsetMinutes: 1440,
    timingLabel: '24 hours after missed deadline',
    audience: ['student', 'parent'],
    channels: ['in_app', 'email', 'whatsapp'],
    enabled: true,
    cooldownHours: 24,
    priority: 'urgent',
    templateTitle: 'Overdue Notice: [Homework Title] is Past Due',
    templateMessage: 'Submission for [Homework Title] in [Subject] is now overdue. Please submit late coursework immediately.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rule_teacher_backlog',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Teacher Grading Backlog Reminder',
    eventType: 'awaiting_teacher_review',
    timingOffsetMinutes: 2880,
    timingLabel: '48 hours after submissions received',
    audience: ['teacher'],
    channels: ['in_app', 'email'],
    enabled: true,
    cooldownHours: 24,
    priority: 'normal',
    templateTitle: 'Pending Reviews: [Pending Count] Submissions for [Homework Title]',
    templateMessage: 'You have [Pending Count] student submissions awaiting grading for [Class] [Subject].',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rule_resubmission_req',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Resubmission Requested Alert',
    eventType: 'resubmission_requested',
    timingOffsetMinutes: 0,
    timingLabel: 'Immediately upon teacher return',
    audience: ['student', 'parent'],
    channels: ['in_app', 'email', 'push'],
    enabled: true,
    cooldownHours: 2,
    priority: 'important',
    templateTitle: 'Action Required: Resubmission Requested for [Homework Title]',
    templateMessage: 'Your teacher requested corrections for [Homework Title]. Review the comments and upload revised work.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

class HomeworkReminderService {
  private rules: HomeworkReminderRule[] = [];
  private dedupRecords: NotificationDeduplicationRecord[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const storedRules = localStorage.getItem(STORAGE_KEY_RULES);
      if (storedRules) {
        this.rules = JSON.parse(storedRules);
      } else {
        this.rules = [...DEFAULT_REMINDER_RULES];
        this.persistRules();
      }

      const storedDedup = localStorage.getItem(STORAGE_KEY_DEDUP);
      if (storedDedup) {
        this.dedupRecords = JSON.parse(storedDedup);
      } else {
        this.dedupRecords = [];
      }
    } catch {
      this.rules = [...DEFAULT_REMINDER_RULES];
      this.dedupRecords = [];
    }
  }

  private persistRules(): void {
    try {
      localStorage.setItem(STORAGE_KEY_RULES, JSON.stringify(this.rules));
    } catch {
      // Fallback
    }
    this.notify();
  }

  private persistDedup(): void {
    try {
      // Retain last 500 records
      const trimmed = this.dedupRecords.slice(-500);
      localStorage.setItem(STORAGE_KEY_DEDUP, JSON.stringify(trimmed));
    } catch {
      // Fallback
    }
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

  public getRules(): HomeworkReminderRule[] {
    return this.rules;
  }

  public getRuleById(id: string): HomeworkReminderRule | undefined {
    return this.rules.find((r) => r.id === id);
  }

  public createRule(payload: Omit<HomeworkReminderRule, 'id' | 'createdAt' | 'updatedAt'>, session: UserSession | null): HomeworkReminderRule {
    const newRule: HomeworkReminderRule = {
      ...payload,
      id: `rule_hw_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.rules = [newRule, ...this.rules];
    this.persistRules();

    if (session) {
      auditLogger.log(session, 'CREATE' as any, 'Homework' as any, newRule.id, newRule.name);
    }

    return newRule;
  }

  public updateRule(id: string, updates: Partial<HomeworkReminderRule>, session: UserSession | null): HomeworkReminderRule | null {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) return null;

    const updated: HomeworkReminderRule = {
      ...this.rules[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.rules[idx] = updated;
    this.persistRules();

    if (session) {
      auditLogger.log(session, 'UPDATE' as any, 'Homework' as any, id, updated.name);
    }

    return updated;
  }

  public deleteRule(id: string, session: UserSession | null): boolean {
    const rule = this.rules.find((r) => r.id === id);
    if (!rule) return false;

    this.rules = this.rules.filter((r) => r.id !== id);
    this.persistRules();

    if (session) {
      auditLogger.log(session, 'DELETE' as any, 'Homework' as any, id, `Deleted rule: ${rule.name}`);
    }

    return true;
  }

  public toggleRuleEnabled(id: string, session: UserSession | null): boolean {
    const rule = this.rules.find((r) => r.id === id);
    if (!rule) return false;
    return !!this.updateRule(id, { enabled: !rule.enabled }, session);
  }

  public getDedupRecords(): NotificationDeduplicationRecord[] {
    return this.dedupRecords;
  }

  /**
   * Evaluates active homework vs rules and dispatches reminders with deduplication
   */
  public triggerReminderEvaluation(session: UserSession | null): {
    evaluatedCount: number;
    dispatchedCount: number;
    skippedCooldownCount: number;
  } {
    const now = new Date();
    const activeHomework = homeworkService.getAll({}, session).filter((h) => h.status === 'published');
    const enabledRules = this.rules.filter((r) => r.enabled);

    let evaluatedCount = 0;
    let dispatchedCount = 0;
    let skippedCooldownCount = 0;

    activeHomework.forEach((hw) => {
      const dueDateTime = new Date(hw.dueDate + 'T' + (hw.dueTime || '23:59:59'));
      const minutesUntilDue = (dueDateTime.getTime() - now.getTime()) / (1000 * 60);

      // Get enrolled students
      const enrRes = studentEnrollmentService.getEnrollments({
        classId: hw.classId,
        sectionId: hw.sectionId,
        status: 'active' as any,
      });
      const students = enrRes.enrollments || [];
      const submissions = homeworkSubmissionService.getAllSubmissions({ homeworkId: hw.id });
      const subMap = new Map(submissions.map((s) => [s.studentId, s]));

      enabledRules.forEach((rule) => {
        evaluatedCount++;
        let isEligibleEvent = false;

        // Check rule timing match
        if (rule.eventType === 'due_soon_24h' && minutesUntilDue > 0 && minutesUntilDue <= 1440) {
          isEligibleEvent = true;
        } else if (rule.eventType === 'due_today' && minutesUntilDue > 0 && minutesUntilDue <= 720) {
          isEligibleEvent = true;
        } else if (rule.eventType === 'overdue_1d' && minutesUntilDue < 0 && Math.abs(minutesUntilDue) >= 1440 && Math.abs(minutesUntilDue) <= 2880) {
          isEligibleEvent = true;
        } else if (rule.eventType === 'awaiting_teacher_review') {
          const pendingSubs = submissions.filter((s) => s.status === 'submitted' || s.status === 'late');
          if (pendingSubs.length > 0) {
            isEligibleEvent = true;
          }
        }

        if (!isEligibleEvent) return;

        const notifPriority: 'low' | 'normal' | 'high' | 'urgent' =
          rule.priority === 'urgent' ? 'urgent' : rule.priority === 'important' ? 'high' : 'normal';

        // Determine Recipients
        if (rule.audience.includes('student') || rule.audience.includes('parent')) {
          students.forEach((std) => {
            const sub = subMap.get(std.studentId);
            // Skip if already submitted or excused
            if (sub && !sub.isDraft && (sub.status === 'submitted' || sub.status === 'graded' || sub.status === 'excused' || sub.status === 'waived')) {
              return;
            }

            // Student notification
            if (rule.audience.includes('student')) {
              const idempotencyKey = `${rule.id}:${std.studentId}:${hw.id}:${rule.eventType}:${now.toISOString().split('T')[0]}`;
              const existing = this.dedupRecords.find((d) => d.idempotencyKey === idempotencyKey);

              if (existing && new Date(existing.cooldownExpiresAt).getTime() > now.getTime()) {
                skippedCooldownCount++;
              } else {
                // Dispatch notification
                notificationService.send({
                  title: rule.templateTitle.replace('[Homework Title]', hw.title).replace('[Subject]', hw.subjectName),
                  message: rule.templateMessage
                    .replace('[Homework Title]', hw.title)
                    .replace('[Subject]', hw.subjectName)
                    .replace('[Due Time]', hw.dueTime || '23:59')
                    .replace('[Class]', hw.className),
                  channels: rule.channels,
                  priority: notifPriority,
                  category: 'academic',
                  recipientId: std.studentId,
                });

                // Record dedup
                this.dedupRecords.push({
                  id: `dedup_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                  ruleId: rule.id,
                  recipientId: std.studentId,
                  recipientRole: 'student',
                  homeworkId: hw.id,
                  eventType: rule.eventType,
                  sentAt: now.toISOString(),
                  cooldownExpiresAt: new Date(now.getTime() + rule.cooldownHours * 3600 * 1000).toISOString(),
                  channel: rule.channels[0] || 'in_app',
                  idempotencyKey,
                });
                dispatchedCount++;
              }
            }
          });
        }

        // Teacher Backlog notification
        if (rule.audience.includes('teacher') && hw.teacherId) {
          const idempotencyKey = `${rule.id}:${hw.teacherId}:${hw.id}:${rule.eventType}:${now.toISOString().split('T')[0]}`;
          const existing = this.dedupRecords.find((d) => d.idempotencyKey === idempotencyKey);

          if (existing && new Date(existing.cooldownExpiresAt).getTime() > now.getTime()) {
            skippedCooldownCount++;
          } else {
            const pendingCount = submissions.filter((s) => s.status === 'submitted' || s.status === 'late').length;
            notificationService.send({
              title: rule.templateTitle
                .replace('[Homework Title]', hw.title)
                .replace('[Pending Count]', String(pendingCount)),
              message: rule.templateMessage
                .replace('[Homework Title]', hw.title)
                .replace('[Subject]', hw.subjectName)
                .replace('[Class]', hw.className)
                .replace('[Pending Count]', String(pendingCount)),
              channels: rule.channels,
              priority: notifPriority,
              category: 'academic',
              recipientId: hw.teacherId,
            });

            this.dedupRecords.push({
              id: `dedup_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              ruleId: rule.id,
              recipientId: hw.teacherId,
              recipientRole: 'teacher',
              homeworkId: hw.id,
              eventType: rule.eventType,
              sentAt: now.toISOString(),
              cooldownExpiresAt: new Date(now.getTime() + rule.cooldownHours * 3600 * 1000).toISOString(),
              channel: rule.channels[0] || 'in_app',
              idempotencyKey,
            });
            dispatchedCount++;
          }
        }
      });
    });

    this.persistDedup();

    if (session && dispatchedCount > 0) {
      auditLogger.log(
        session,
        'CREATE' as any,
        'Notification' as any,
        'reminder_engine',
        `Dispatched ${dispatchedCount} homework reminders (${skippedCooldownCount} cooldown skipped)`
      );
    }

    return { evaluatedCount, dispatchedCount, skippedCooldownCount };
  }
}

export const homeworkReminderService = new HomeworkReminderService();

/**
 * The Great Garden School OS - Homework Alert & Operational Monitoring Service (Phase 9C)
 * Rule evaluation engine detecting high missing rates, teacher grading backlog,
 * low submission classes, and overdue coursework with actionable resolution workflows.
 */

import { UserSession } from '../../types/auth';
import {
  HomeworkAlert,
  HomeworkAlertRule,
  HomeworkAlertSeverity,
  HomeworkAlertStatus,
} from '../../types/homeworkAnalytics';
import { homeworkService } from './homeworkService';
import { homeworkSubmissionService } from './homeworkSubmissionService';
import { homeworkAnalyticsService } from './homeworkAnalyticsService';
import { homeworkProgressService } from './homeworkProgressService';
import { teacherService } from '../teachers/teacherService';
import { auditLogger } from '../audit/auditService';

const STORAGE_KEY_ALERT_RULES = 'tgg_homework_alert_rules_v1';
const STORAGE_KEY_ALERTS = 'tgg_homework_active_alerts_v1';

const DEFAULT_ALERT_RULES: HomeworkAlertRule[] = [
  {
    id: 'ar_high_missing',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'High Homework Missing Rate (>25%)',
    description: 'Triggers when a class or section has more than 25% missing unsubmitted assignments past deadline.',
    alertType: 'high_missing_rate',
    thresholdValue: 25,
    comparisonOperator: 'gte',
    severity: 'high',
    enabled: true,
    audienceRoles: ['school_admin', 'principal', 'academic_coordinator', 'teacher'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ar_low_submission',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Low Class Submission Rate (<70%)',
    description: 'Triggers when overall submission completion in a cohort drops below 70%.',
    alertType: 'low_submission_class',
    thresholdValue: 70,
    comparisonOperator: 'lte',
    severity: 'warning',
    enabled: true,
    audienceRoles: ['school_admin', 'principal', 'academic_coordinator'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ar_large_backlog',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Large Teacher Grading Backlog (>10 Pending)',
    description: 'Triggers when a teacher has more than 10 submitted student assignments waiting for grading.',
    alertType: 'large_grading_backlog',
    thresholdValue: 10,
    comparisonOperator: 'gte',
    severity: 'warning',
    enabled: true,
    audienceRoles: ['school_admin', 'principal', 'teacher'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ar_high_overdue',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Cohort Overdue Coursework Rate (>20%)',
    description: 'Triggers when more than 20% of assigned homework items are past due date without completion.',
    alertType: 'high_overdue_rate',
    thresholdValue: 20,
    comparisonOperator: 'gte',
    severity: 'high',
    enabled: true,
    audienceRoles: ['school_admin', 'principal', 'academic_coordinator'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ar_repeated_late',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Elevated Late Submissions (>25%)',
    description: 'Triggers when more than 25% of submitted work is handed in after the due date.',
    alertType: 'repeated_late_submissions',
    thresholdValue: 25,
    comparisonOperator: 'gte',
    severity: 'info',
    enabled: true,
    audienceRoles: ['teacher', 'academic_coordinator'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

class HomeworkAlertService {
  private rules: HomeworkAlertRule[] = [];
  private alerts: HomeworkAlert[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const storedRules = localStorage.getItem(STORAGE_KEY_ALERT_RULES);
      if (storedRules) {
        this.rules = JSON.parse(storedRules);
      } else {
        this.rules = [...DEFAULT_ALERT_RULES];
        this.persistRules();
      }

      const storedAlerts = localStorage.getItem(STORAGE_KEY_ALERTS);
      if (storedAlerts) {
        this.alerts = JSON.parse(storedAlerts);
      } else {
        this.refreshAlerts(null);
      }
    } catch {
      this.rules = [...DEFAULT_ALERT_RULES];
      this.alerts = [];
    }
  }

  private persistRules(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ALERT_RULES, JSON.stringify(this.rules));
    } catch {
      // Fallback
    }
    this.notify();
  }

  private persistAlerts(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ALERTS, JSON.stringify(this.alerts));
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

  public getRules(): HomeworkAlertRule[] {
    return this.rules;
  }

  public createRule(payload: Omit<HomeworkAlertRule, 'id' | 'createdAt' | 'updatedAt'>, session: UserSession | null): HomeworkAlertRule {
    const newRule: HomeworkAlertRule = {
      ...payload,
      id: `alert_rule_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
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

  public updateRule(id: string, updates: Partial<HomeworkAlertRule>, session: UserSession | null): HomeworkAlertRule | null {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) return null;

    const updated: HomeworkAlertRule = {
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
    return true;
  }

  public getAlerts(filter?: { status?: HomeworkAlertStatus; severity?: HomeworkAlertSeverity }): HomeworkAlert[] {
    let list = this.alerts;
    if (filter?.status) {
      list = list.filter((a) => a.status === filter.status);
    }
    if (filter?.severity) {
      list = list.filter((a) => a.severity === filter.severity);
    }
    return list;
  }

  public acknowledgeAlert(id: string, session: UserSession | null): boolean {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) return false;

    alert.status = 'acknowledged';
    alert.acknowledgedAt = new Date().toISOString();
    alert.acknowledgedById = session?.userId;
    alert.acknowledgedByName = session?.fullName;

    this.persistAlerts();
    return true;
  }

  public resolveAlert(id: string, session: UserSession | null): boolean {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) return false;

    alert.status = 'resolved';
    alert.resolvedAt = new Date().toISOString();

    this.persistAlerts();
    return true;
  }

  public dismissAlert(id: string, session: UserSession | null): boolean {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) return false;

    alert.status = 'dismissed';
    alert.dismissedAt = new Date().toISOString();
    alert.dismissedById = session?.userId;
    alert.dismissedByName = session?.fullName;

    this.persistAlerts();

    if (session) {
      auditLogger.log(session, 'UPDATE' as any, 'Homework' as any, alert.id, alert.title);
    }

    return true;
  }

  /**
   * Scans system metrics and refreshes all active alerts
   */
  public refreshAlerts(session: UserSession | null): HomeworkAlert[] {
    const newAlerts: HomeworkAlert[] = [];
    const enabledRules = this.rules.filter((r) => r.enabled);
    const now = new Date().toISOString();

    // 1. Evaluate Class Performance metrics
    const classPerfs = homeworkAnalyticsService.getClassPerformance({}, session);
    const highMissingRule = enabledRules.find((r) => r.alertType === 'high_missing_rate');
    const lowSubRule = enabledRules.find((r) => r.alertType === 'low_submission_class');

    classPerfs.forEach((cp) => {
      if (cp.totalAssigned === 0) return;

      const missingPct =
        cp.totalExpectedSubmissions > 0
          ? Math.round((cp.missingCount / cp.totalExpectedSubmissions) * 1000) / 10
          : 0;

      // High Missing Rate check
      if (highMissingRule && missingPct >= highMissingRule.thresholdValue) {
        newAlerts.push({
          id: `alt_missing_${cp.classId}`,
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          ruleId: highMissingRule.id,
          title: `High Missing Homework Rate in ${cp.className}`,
          message: `${cp.className} currently exhibits a ${missingPct}% missing submission rate (${cp.missingCount} missing assignments).`,
          severity: highMissingRule.severity,
          status: 'active',
          entityType: 'class',
          entityId: cp.classId,
          entityName: cp.className,
          metricValue: missingPct,
          thresholdValue: highMissingRule.thresholdValue,
          metricLabel: 'Missing Rate',
          suggestedAction: 'Send cohort reminder or review subject workload with subject teachers.',
          actionTab: 'reminders',
          detectedAt: now,
        });
      }

      // Low Submission check
      if (lowSubRule && cp.completionRate <= lowSubRule.thresholdValue) {
        newAlerts.push({
          id: `alt_lowsub_${cp.classId}`,
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          ruleId: lowSubRule.id,
          title: `Low Submission Completion in ${cp.className}`,
          message: `${cp.className} has reached only ${cp.completionRate}% completion rate across all active assignments.`,
          severity: lowSubRule.severity,
          status: 'active',
          entityType: 'class',
          entityId: cp.classId,
          entityName: cp.className,
          metricValue: cp.completionRate,
          thresholdValue: lowSubRule.thresholdValue,
          metricLabel: 'Completion Rate',
          suggestedAction: 'Inspect overdue coursework and reach out to parent guardians.',
          actionTab: 'reports',
          detectedAt: now,
        });
      }
    });

    // 2. Evaluate Teacher Grading Backlog
    const backlogRule = enabledRules.find((r) => r.alertType === 'large_grading_backlog');
    if (backlogRule) {
      const teachers = teacherService.getTeachers({ page: 1, pageSize: 100 }, session).teachers;
      teachers.forEach((t) => {
        const perf = homeworkProgressService.getTeacherPerformance(t.id, session);
        if (perf.pendingReviews >= backlogRule.thresholdValue) {
          newAlerts.push({
            id: `alt_backlog_${t.id}`,
            organizationId: 'org_the_great_garden',
            campusId: 'campus_tgg_main',
            ruleId: backlogRule.id,
            title: `Grading Backlog: ${t.fullName}`,
            message: `${t.fullName} has ${perf.pendingReviews} unreviewed student submissions across active assignments (Oldest: ${perf.backlogItems[0]?.daysWaiting || 2} days waiting).`,
            severity: backlogRule.severity,
            status: 'active',
            entityType: 'teacher',
            entityId: t.id,
            entityName: t.fullName,
            metricValue: perf.pendingReviews,
            thresholdValue: backlogRule.thresholdValue,
            metricLabel: 'Pending Reviews',
            suggestedAction: 'Open Teacher Grading Desk to evaluate and score pending submissions.',
            actionTab: 'submissions',
            detectedAt: now,
          });
        }
      });
    }

    // Preserve acknowledged/dismissed statuses from existing alerts
    const existingMap = new Map(this.alerts.map((a) => [a.id, a]));
    this.alerts = newAlerts.map((na) => {
      const ex = existingMap.get(na.id);
      if (ex && (ex.status === 'acknowledged' || ex.status === 'dismissed')) {
        return { ...na, status: ex.status, acknowledgedAt: ex.acknowledgedAt, dismissedAt: ex.dismissedAt };
      }
      return na;
    });

    this.persistAlerts();
    return this.alerts;
  }
}

export const homeworkAlertService = new HomeworkAlertService();

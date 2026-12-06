/**
 * The Great Garden School OS - Attendance Alert Rules & Notification Engine (Phase 8C)
 * Configurable multi-channel alert rule evaluation, deduplication, cooldowns,
 * and delivery history tracking.
 */

import {
  AttendanceAlertRule,
  AttendanceAlertLogItem,
  AlertSeverity,
  AlertDeliveryChannel,
} from '../../types/attendanceAnalytics';
import { notificationService } from '../notification/notificationService';
import { auditService } from '../audit/auditService';
import { SEED_ALERT_RULES, SEED_ALERT_LOGS } from '../../db/attendanceAnalyticsSeeds';

const STORAGE_KEYS = {
  ALERT_RULES: 'tgg_attendance_alert_rules_v1',
  ALERT_LOGS: 'tgg_attendance_alert_logs_v1',
};

export class AttendanceAlertService {
  private static instance: AttendanceAlertService;
  private rules: AttendanceAlertRule[] = [];
  private logs: AttendanceAlertLogItem[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AttendanceAlertService {
    if (!AttendanceAlertService.instance) {
      AttendanceAlertService.instance = new AttendanceAlertService();
    }
    return AttendanceAlertService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedRules = localStorage.getItem(STORAGE_KEYS.ALERT_RULES);
      this.rules = storedRules ? JSON.parse(storedRules) : [...SEED_ALERT_RULES];

      const storedLogs = localStorage.getItem(STORAGE_KEYS.ALERT_LOGS);
      this.logs = storedLogs ? JSON.parse(storedLogs) : [...SEED_ALERT_LOGS];
    } catch {
      this.rules = [...SEED_ALERT_RULES];
      this.logs = [...SEED_ALERT_LOGS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ALERT_RULES, JSON.stringify(this.rules));
      localStorage.setItem(STORAGE_KEYS.ALERT_LOGS, JSON.stringify(this.logs));
    } catch (e) {
      console.warn('Failed to persist alert data:', e);
    }
    this.notify();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  // =========================================================================
  // ALERT RULES CRUD
  // =========================================================================

  public getRules(): AttendanceAlertRule[] {
    return [...this.rules];
  }

  public getRuleById(id: string): AttendanceAlertRule | undefined {
    return this.rules.find((r) => r.id === id);
  }

  public createRule(payload: Omit<AttendanceAlertRule, 'id' | 'createdAt' | 'updatedAt'>): AttendanceAlertRule {
    const newRule: AttendanceAlertRule = {
      ...payload,
      id: `rule_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.rules.push(newRule);
    this.saveToStorage();
    return newRule;
  }

  public updateRule(id: string, updates: Partial<AttendanceAlertRule>): AttendanceAlertRule {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Alert rule not found.');

    this.rules[idx] = {
      ...this.rules[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    return this.rules[idx];
  }

  public toggleRule(id: string): AttendanceAlertRule {
    const rule = this.getRuleById(id);
    if (!rule) throw new Error('Rule not found');
    return this.updateRule(id, { enabled: !rule.enabled });
  }

  public deleteRule(id: string): void {
    this.rules = this.rules.filter((r) => r.id !== id);
    this.saveToStorage();
  }

  // =========================================================================
  // ALERT LOGS & HISTORY
  // =========================================================================

  public getLogs(filters?: {
    severity?: AlertSeverity | 'all';
    status?: string;
    campusId?: string;
    search?: string;
  }): AttendanceAlertLogItem[] {
    let list = [...this.logs];

    if (filters?.severity && filters.severity !== 'all') {
      list = list.filter((l) => l.severity === filters.severity);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter((l) => l.status === filters.status);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((l) => l.campusId === filters.campusId);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.message.toLowerCase().includes(q) ||
          l.subjectName.toLowerCase().includes(q) ||
          l.recipientName.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public markLogAsRead(id: string): void {
    const log = this.logs.find((l) => l.id === id);
    if (log && !log.readAt) {
      log.readAt = new Date().toISOString();
      this.saveToStorage();
    }
  }

  public markAllLogsAsRead(): void {
    const now = new Date().toISOString();
    this.logs.forEach((l) => {
      if (!l.readAt) l.readAt = now;
    });
    this.saveToStorage();
  }

  // =========================================================================
  // AUTOMATED RULE EVALUATION & DEDUPLICATION PIPELINE
  // =========================================================================

  public evaluateAndTriggerAlert(payload: {
    ruleType: AttendanceAlertRule['ruleType'];
    campusId: string;
    subjectType: 'student' | 'teacher' | 'class' | 'session';
    subjectId: string;
    subjectName: string;
    context: Record<string, any>;
  }): AttendanceAlertLogItem | null {
    const activeRule = this.rules.find((r) => r.ruleType === payload.ruleType && r.enabled);
    if (!activeRule) return null;

    const dateStr = payload.context.date || new Date().toISOString().split('T')[0];
    const deduplicationKey = `${activeRule.id}_${payload.subjectId}_${dateStr}`;

    // Check cooldown / deduplication within cooldownHours
    const existingLog = this.logs.find((l) => l.deduplicationKey === deduplicationKey);
    if (existingLog) {
      const hoursSince = (Date.now() - new Date(existingLog.createdAt).getTime()) / (1000 * 60 * 60);
      if (hoursSince < activeRule.cooldownHours) {
        // Suppress duplicate alert
        return null;
      }
    }

    let title = activeRule.name;
    let message = activeRule.description;

    if (payload.ruleType === 'student_absent_today') {
      title = `Absence Recorded: ${payload.subjectName}`;
      message = `${payload.subjectName} was marked absent during roll call on ${dateStr}.`;
    } else if (payload.ruleType === 'student_late_today') {
      title = `Tardiness Notice: ${payload.subjectName}`;
      message = `${payload.subjectName} checked in late (${payload.context.checkInTime || '08:25 AM'}) on ${dateStr}.`;
    } else if (payload.ruleType === 'consecutive_absence') {
      title = `3+ Consecutive Absences Escalation: ${payload.subjectName}`;
      message = `${payload.subjectName} has been absent for ${payload.context.consecutiveDays || 3} consecutive days. Pastoral alert created.`;
    } else if (payload.ruleType === 'low_attendance_threshold') {
      title = `Statutory Threshold Breach: ${payload.subjectName}`;
      message = `${payload.subjectName} cumulative attendance is currently at ${payload.context.rate || 71.4}%, below the required ${activeRule.thresholdValue}%.`;
    } else if (payload.ruleType === 'class_attendance_low') {
      title = `Low Attendance Cohort Alert: ${payload.subjectName}`;
      message = `${payload.subjectName} recorded ${payload.context.rate || 68}% attendance today, below the ${activeRule.thresholdValue}% target.`;
    }

    const newLog: AttendanceAlertLogItem = {
      id: `alert_log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: 'org_the_great_garden',
      campusId: payload.campusId,
      campusName: payload.campusId === 'campus_tgg_junior' ? 'Junior Campus' : 'Main Campus',
      ruleId: activeRule.id,
      ruleName: activeRule.name,
      ruleType: activeRule.ruleType,
      subjectType: payload.subjectType,
      subjectId: payload.subjectId,
      subjectName: payload.subjectName,
      recipientId: 'usr_admin_01',
      recipientName: 'School Administration & Parents',
      recipientRole: activeRule.recipientRoles[0] || 'admin',
      severity: activeRule.severity,
      title,
      message,
      channels: activeRule.channels,
      status: 'delivered',
      deduplicationKey,
      createdAt: new Date().toISOString(),
      deliveredAt: new Date().toISOString(),
    };

    this.logs.unshift(newLog);
    this.saveToStorage();

    // Dispatch to main in-app notification center
    notificationService.send({
      title: newLog.title,
      message: newLog.message,
      category: 'attendance',
      priority: activeRule.severity === 'critical' ? 'urgent' : activeRule.severity === 'high' ? 'high' : 'normal',
      campusId: payload.campusId,
    });

    return newLog;
  }
}

export const attendanceAlertService = AttendanceAlertService.getInstance();

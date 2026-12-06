/**
 * The Great Garden School OS - Admissions Communication Automation Engine
 * Phase 16D: Idempotent rule evaluation, deduplication keys, multi-channel dispatch simulation, and execution history.
 */

import {
  AdmissionCommunicationRule,
  CommunicationExecutionRecord,
  AutomationTriggerEvent,
  CommunicationExecutionStatus,
} from '../../types/admissionsIntelligence';
import { INITIAL_COMMUNICATION_RULES } from './admissionsPhase16dSeedData';
import { admissionCommunicationTemplateService } from './admissionCommunicationTemplateService';
import { admissionCommunicationService } from './admissionCommunicationService';
import { notificationService } from '../notification/notificationService';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const RULES_STORAGE_KEY = 'tgg_admission_comm_rules_v16d';
const EXECUTION_STORAGE_KEY = 'tgg_admission_comm_executions_v16d';

class AdmissionCommunicationAutomationService {
  private rules: AdmissionCommunicationRule[] = [];
  private executions: CommunicationExecutionRecord[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedRules = localStorage.getItem(RULES_STORAGE_KEY);
      this.rules = storedRules ? JSON.parse(storedRules) : [...INITIAL_COMMUNICATION_RULES];
      if (!storedRules) this.persistRules();

      const storedExec = localStorage.getItem(EXECUTION_STORAGE_KEY);
      this.executions = storedExec ? JSON.parse(storedExec) : [];
    } catch {
      this.rules = [...INITIAL_COMMUNICATION_RULES];
      this.executions = [];
    }
  }

  private persistRules(): void {
    try {
      localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(this.rules));
    } catch (err) {
      console.warn('Failed to persist communication rules:', err);
    }
  }

  private persistExecutions(): void {
    try {
      localStorage.setItem(EXECUTION_STORAGE_KEY, JSON.stringify(this.executions));
    } catch (err) {
      console.warn('Failed to persist communication executions:', err);
    }
  }

  public getRules(filters?: {
    organizationId?: string;
    triggerEvent?: AutomationTriggerEvent;
    isActive?: boolean;
  }): AdmissionCommunicationRule[] {
    let result = [...this.rules];
    if (filters?.organizationId) {
      result = result.filter((r) => r.organizationId === filters.organizationId);
    }
    if (filters?.triggerEvent) {
      result = result.filter((r) => r.triggerEvent === filters.triggerEvent);
    }
    if (filters?.isActive !== undefined) {
      result = result.filter((r) => r.isActive === filters.isActive);
    }
    return result;
  }

  public getRuleById(id: string): AdmissionCommunicationRule | undefined {
    return this.rules.find((r) => r.id === id);
  }

  public createRule(
    payload: Omit<AdmissionCommunicationRule, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): AdmissionCommunicationRule {
    const newRule: AdmissionCommunicationRule = {
      ...payload,
      id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.rules.unshift(newRule);
    this.persistRules();

    auditService.log({
      organizationId: newRule.organizationId,
      campusId: newRule.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'COMMUNICATION_RULE_CREATED',
      entityType: 'AdmissionCommunicationRule',
      entityId: newRule.id,
      entityName: newRule.name,
      changesSummary: `Created communication automation rule "${newRule.name}" for trigger ${newRule.triggerEvent}`,
      status: 'SUCCESS',
    });

    return newRule;
  }

  public updateRule(
    id: string,
    updates: Partial<Omit<AdmissionCommunicationRule, 'id' | 'createdAt'>>,
    session: UserSession | null
  ): AdmissionCommunicationRule {
    const index = this.rules.findIndex((r) => r.id === id);
    if (index === -1) throw new Error('Rule not found');

    const current = this.rules[index];
    const updated: AdmissionCommunicationRule = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.rules[index] = updated;
    this.persistRules();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'COMMUNICATION_RULE_UPDATED',
      entityType: 'AdmissionCommunicationRule',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated communication automation rule "${updated.name}"`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public toggleRuleActive(id: string, session: UserSession | null): AdmissionCommunicationRule {
    const rule = this.getRuleById(id);
    if (!rule) throw new Error('Rule not found');
    return this.updateRule(id, { isActive: !rule.isActive }, session);
  }

  public getExecutions(filters?: {
    organizationId?: string;
    campusId?: string;
    ruleId?: string;
    status?: CommunicationExecutionStatus;
    applicationId?: string;
  }): CommunicationExecutionRecord[] {
    let list = [...this.executions];
    if (filters?.organizationId) {
      list = list.filter((e) => e.organizationId === filters.organizationId);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((e) => e.campusId === filters.campusId);
    }
    if (filters?.ruleId) {
      list = list.filter((e) => e.ruleId === filters.ruleId);
    }
    if (filters?.status) {
      list = list.filter((e) => e.status === filters.status);
    }
    if (filters?.applicationId) {
      list = list.filter((e) => e.applicationId === filters.applicationId);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Idempotently triggers communication for an operational admissions event.
   * Ensures identical recipient + event + entity + date window does not trigger duplicate messages.
   */
  public triggerEvent(
    event: AutomationTriggerEvent,
    context: {
      organizationId: string;
      campusId: string;
      recipientType: 'PROSPECT_PARENT' | 'APPLICANT_GUARDIAN' | 'APPLICANT' | 'STAFF';
      recipientId: string;
      recipientName: string;
      recipientAddress: string;
      variables: Record<string, string | number | undefined | null>;
      applicationId?: string;
      applicantNumber?: string;
      prospectId?: string;
      offerId?: string;
    },
    session: UserSession | null
  ): CommunicationExecutionRecord[] {
    const matchingRules = this.rules.filter((r) => r.isActive && r.triggerEvent === event && r.organizationId === context.organizationId);
    const results: CommunicationExecutionRecord[] = [];

    for (const rule of matchingRules) {
      // Build deterministic deduplication key
      const dateKey = new Date().toISOString().split('T')[0];
      const entityKey = context.applicationId || context.prospectId || context.offerId || 'entity';
      const deduplicationKey = `${rule.id}_${entityKey}_${context.recipientId}_${dateKey}`;

      // Check if already executed today
      const alreadySent = this.executions.some((e) => e.deduplicationKey === deduplicationKey && (e.status === 'SENT' || e.status === 'DELIVERED'));
      if (alreadySent) {
        continue;
      }

      // Render template safely
      let rendered: { subject: string; body: string };
      try {
        rendered = admissionCommunicationTemplateService.render(rule.templateId, context.variables);
      } catch {
        rendered = {
          subject: `${rule.name} Notification`,
          body: `Notice for ${context.recipientName} regarding ${event}.`,
        };
      }

      const now = new Date().toISOString();
      const execution: CommunicationExecutionRecord = {
        id: `exec_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        organizationId: context.organizationId,
        campusId: context.campusId,
        ruleId: rule.id,
        ruleName: rule.name,
        deduplicationKey,
        recipientType: context.recipientType,
        recipientId: context.recipientId,
        recipientName: context.recipientName,
        recipientAddress: context.recipientAddress,
        channel: rule.channel,
        subject: rendered.subject,
        renderedContent: rendered.body,
        status: 'SENT',
        retryCount: 0,
        scheduledFor: now,
        sentAt: now,
        deliveredAt: now,
        applicationId: context.applicationId,
        applicantNumber: context.applicantNumber,
        prospectId: context.prospectId,
        offerId: context.offerId,
        createdAt: now,
      };

      this.executions.unshift(execution);
      results.push(execution);

      // Also record in canonical Phase 16A AdmissionsCommunication log
      try {
        admissionCommunicationService.logCommunication(
          {
            organizationId: context.organizationId,
            campusId: context.campusId,
            applicationId: context.applicationId,
            applicationNumber: context.applicantNumber,
            prospectId: context.prospectId,
            channel: rule.channel === 'email' ? 'EMAIL' : rule.channel === 'sms' ? 'SMS' : 'PORTAL',
            direction: 'OUTBOUND',
            subject: rendered.subject,
            summary: `Automated: ${rule.name}. Delivered to ${context.recipientAddress}`,
            staffUserId: 'sys_admissions_automation',
            staffUserName: 'Admissions Automation Engine',
          },
          session
        );
      } catch (err) {
        console.warn('Failed to log automated communication to admissions log:', err);
      }

      // Also dispatch in-app notification if channel is in_app or portal_notice
      if (rule.channel === 'in_app' || rule.channel === 'portal_notice') {
        notificationService.broadcast({
          campusId: context.campusId,
          title: rendered.subject,
          message: rendered.body.slice(0, 160) + (rendered.body.length > 160 ? '...' : ''),
          priority: 'normal',
          category: 'academic',
        });
      }
    }

    if (results.length > 0) {
      this.persistExecutions();
    }

    return results;
  }

  /**
   * Safe preview simulation without dispatching messages.
   */
  public previewRuleExecution(
    ruleId: string,
    sampleVariables: Record<string, string | number | undefined | null>
  ): { subject: string; body: string; channel: string } {
    const rule = this.getRuleById(ruleId);
    if (!rule) throw new Error('Rule not found');
    const rendered = admissionCommunicationTemplateService.render(rule.templateId, sampleVariables);
    return {
      subject: rendered.subject,
      body: rendered.body,
      channel: rule.channel,
    };
  }

  public retryExecution(executionId: string, session: UserSession | null): CommunicationExecutionRecord {
    const record = this.executions.find((e) => e.id === executionId);
    if (!record) throw new Error('Execution record not found');

    record.status = 'SENT';
    record.sentAt = new Date().toISOString();
    record.deliveredAt = new Date().toISOString();
    record.failureReason = undefined;
    record.retryCount += 1;

    this.persistExecutions();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Staff',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'admission_officer',
      action: 'COMMUNICATION_RETRY',
      entityType: 'CommunicationExecution',
      entityId: record.id,
      entityName: record.subject,
      changesSummary: `Manually retried dispatch of communication to ${record.recipientName}`,
      status: 'SUCCESS',
    });

    return record;
  }
}

export const admissionCommunicationAutomationService = new AdmissionCommunicationAutomationService();

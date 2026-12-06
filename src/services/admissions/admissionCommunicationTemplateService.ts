/**
 * The Great Garden School OS - Admissions Communication Template Service
 * Phase 16D: Safe templating, variable substitution, and message rendering.
 * Strictly free of executable expressions or unsafe evaluation.
 */

import {
  AdmissionCommunicationTemplate,
  CommunicationTemplateCategory,
  CommunicationChannelType,
} from '../../types/admissionsIntelligence';
import { INITIAL_COMMUNICATION_TEMPLATES } from './admissionsPhase16dSeedData';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEY = 'tgg_admission_comm_templates_v16d';

class AdmissionCommunicationTemplateService {
  private templates: AdmissionCommunicationTemplate[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.templates = JSON.parse(stored);
      } else {
        this.templates = [...INITIAL_COMMUNICATION_TEMPLATES];
        this.persist();
      }
    } catch {
      this.templates = [...INITIAL_COMMUNICATION_TEMPLATES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.templates));
    } catch (err) {
      console.warn('Failed to persist communication templates:', err);
    }
  }

  public getTemplates(filters?: {
    organizationId?: string;
    category?: CommunicationTemplateCategory;
    channel?: CommunicationChannelType;
    isActive?: boolean;
  }): AdmissionCommunicationTemplate[] {
    let result = [...this.templates];

    if (filters?.organizationId) {
      result = result.filter((t) => t.organizationId === filters.organizationId);
    }
    if (filters?.category) {
      result = result.filter((t) => t.category === filters.category);
    }
    if (filters?.channel) {
      result = result.filter((t) => t.supportedChannels.includes(filters.channel!));
    }
    if (filters?.isActive !== undefined) {
      result = result.filter((t) => t.isActive === filters.isActive);
    }

    return result;
  }

  public getTemplateById(id: string): AdmissionCommunicationTemplate | undefined {
    return this.templates.find((t) => t.id === id);
  }

  public createTemplate(
    payload: Omit<AdmissionCommunicationTemplate, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): AdmissionCommunicationTemplate {
    const newTemplate: AdmissionCommunicationTemplate = {
      ...payload,
      id: `tmpl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.templates.unshift(newTemplate);
    this.persist();

    auditService.log({
      organizationId: newTemplate.organizationId,
      campusId: 'campus_tgg_main',
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'COMMUNICATION_TEMPLATE_CREATED',
      entityType: 'AdmissionCommunicationTemplate',
      entityId: newTemplate.id,
      entityName: newTemplate.name,
      changesSummary: `Created communication template "${newTemplate.name}" (${newTemplate.code})`,
      status: 'SUCCESS',
    });

    return newTemplate;
  }

  public updateTemplate(
    id: string,
    updates: Partial<Omit<AdmissionCommunicationTemplate, 'id' | 'createdAt'>>,
    session: UserSession | null
  ): AdmissionCommunicationTemplate {
    const index = this.templates.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Communication template not found');

    const current = this.templates[index];
    const updated: AdmissionCommunicationTemplate = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.templates[index] = updated;
    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: 'campus_tgg_main',
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'COMMUNICATION_TEMPLATE_UPDATED',
      entityType: 'AdmissionCommunicationTemplate',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated communication template "${updated.name}" (${updated.code})`,
      status: 'SUCCESS',
    });

    return updated;
  }

  /**
   * Safe variable substitution engine.
   * Replaces allowed {{variable}} tags using strictly sanitized dictionary lookups.
   */
  public render(
    templateId: string,
    variables: Record<string, string | number | undefined | null>
  ): { subject: string; body: string } {
    const template = this.getTemplateById(templateId);
    if (!template) {
      throw new Error(`Communication template "${templateId}" not found`);
    }

    const replaceVariables = (text: string): string => {
      return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
        const val = variables[key];
        return val !== undefined && val !== null ? String(val) : `[${key}]`;
      });
    };

    return {
      subject: replaceVariables(template.subjectTemplate),
      body: replaceVariables(template.bodyTemplate),
    };
  }
}

export const admissionCommunicationTemplateService = new AdmissionCommunicationTemplateService();

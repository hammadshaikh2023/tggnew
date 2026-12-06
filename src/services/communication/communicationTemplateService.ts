/**
 * The Great Garden School OS - Communication Template Service
 * Phase 19A: Pre-approved institutional templates, placeholder variable interpolation,
 * category presets, and channel/priority defaults.
 */

import { CommunicationTemplate } from '../../types/communication';
import { SEED_COMMUNICATION_TEMPLATES } from '../../db/communicationSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_communication_templates_v1';

export class CommunicationTemplateService {
  private templates: CommunicationTemplate[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.templates = JSON.parse(stored);
      } else {
        this.templates = [...SEED_COMMUNICATION_TEMPLATES];
        this.saveToStorage();
      }
    } catch {
      this.templates = [...SEED_COMMUNICATION_TEMPLATES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.templates));
    } catch {}
  }

  public getTemplates(
    organizationId: string,
    filters?: {
      category?: string;
      searchQuery?: string;
    }
  ): CommunicationTemplate[] {
    let result = this.templates.filter((t) => t.organizationId === organizationId);

    if (filters) {
      if (filters.category && filters.category !== 'ALL') {
        result = result.filter((t) => t.category === filters.category);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        result = result.filter(
          (t) =>
            t.name.toLowerCase().includes(query) ||
            t.code.toLowerCase().includes(query) ||
            t.subjectTemplate.toLowerCase().includes(query) ||
            t.bodyTemplate.toLowerCase().includes(query)
        );
      }
    }

    return result.sort((a, b) => a.name.localeCompare(b.name));
  }

  public getTemplateById(organizationId: string, id: string): CommunicationTemplate | undefined {
    return this.templates.find((t) => t.organizationId === organizationId && t.id === id);
  }

  public interpolate(
    templateText: string,
    variables: Record<string, string | number | undefined>
  ): string {
    let result = templateText;
    for (const [key, val] of Object.entries(variables)) {
      const pattern = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(pattern, val !== undefined ? String(val) : '');
    }
    return result;
  }

  public createTemplate(
    templateData: Omit<CommunicationTemplate, 'id' | 'createdAt' | 'updatedAt'>,
    currentUser: UserSession
  ): CommunicationTemplate {
    const now = new Date().toISOString();
    const newTemplate: CommunicationTemplate = {
      ...templateData,
      id: `tmpl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    this.templates.push(newTemplate);
    this.saveToStorage();

    auditService.log(
      currentUser,
      'CREATE',
      'communication',
      newTemplate.id,
      newTemplate.name,
      newTemplate
    );

    return newTemplate;
  }

  public updateTemplate(
    id: string,
    updates: Partial<CommunicationTemplate>,
    currentUser: UserSession
  ): CommunicationTemplate {
    const index = this.templates.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Template not found');

    const updated: CommunicationTemplate = {
      ...this.templates[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.templates[index] = updated;
    this.saveToStorage();

    auditService.log(
      currentUser,
      'UPDATE',
      'communication',
      updated.id,
      updated.name,
      updates
    );

    return updated;
  }

  public deleteTemplate(id: string, currentUser: UserSession): void {
    const index = this.templates.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Template not found');

    const tmpl = this.templates[index];
    this.templates.splice(index, 1);
    this.saveToStorage();

    auditService.log(
      currentUser,
      'DELETE',
      'communication',
      id,
      tmpl.name
    );
  }
}

export const communicationTemplateService = new CommunicationTemplateService();

/**
 * The Great Garden School OS - Application Form & Versioning Service
 * Manages configurable form templates, sections, fields, validations, and submission answers.
 */

import {
  ApplicationFormSection,
  ApplicationFormTemplate,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_APPLICATION_FORM_TEMPLATES } from './admissionsSeedData';

const STORAGE_KEY_FORMS = 'tgg_admission_form_templates';

class ApplicationFormService {
  private templates: ApplicationFormTemplate[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_FORMS);
      this.templates = stored ? JSON.parse(stored) : [...SEED_APPLICATION_FORM_TEMPLATES];
    } catch {
      this.templates = [...SEED_APPLICATION_FORM_TEMPLATES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_FORMS, JSON.stringify(this.templates));
    } catch (e) {
      console.warn('Failed to persist form templates', e);
    }
  }

  public getTemplates(orgId: string = 'org_the_great_garden'): ApplicationFormTemplate[] {
    return this.templates.filter((t) => t.organizationId === orgId);
  }

  public getTemplateById(id: string): ApplicationFormTemplate | undefined {
    return this.templates.find((t) => t.id === id);
  }

  public getTemplateForGrade(gradeLevelId: string): ApplicationFormTemplate | undefined {
    return (
      this.templates.find((t) => t.isActive && t.gradeLevelIds.includes(gradeLevelId)) ||
      this.templates.find((t) => t.isActive)
    );
  }

  public createTemplate(
    payload: Omit<ApplicationFormTemplate, 'id' | 'version' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): ApplicationFormTemplate {
    const now = new Date().toISOString();
    const newTemplate: ApplicationFormTemplate = {
      ...payload,
      id: `form_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.templates.unshift(newTemplate);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_FORM_CREATED' as any,
      'ApplicationFormTemplate' as any,
      newTemplate.id,
      newTemplate.name,
      newTemplate,
      null,
      `Created application form template ${newTemplate.name} (v1)`
    );

    return newTemplate;
  }

  public createNewVersion(
    templateId: string,
    updatedSections: ApplicationFormSection[],
    session?: UserSession | null
  ): ApplicationFormTemplate {
    const existing = this.templates.find((t) => t.id === templateId);
    if (!existing) throw new Error(`Template ${templateId} not found.`);

    // Deactivate old template
    existing.isActive = false;

    const now = new Date().toISOString();
    const newVersion: ApplicationFormTemplate = {
      ...existing,
      id: `form_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      version: existing.version + 1,
      isActive: true,
      sections: updatedSections,
      createdAt: now,
      updatedAt: now,
    };

    this.templates.unshift(newVersion);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_FORM_VERSIONED' as any,
      'ApplicationFormTemplate' as any,
      newVersion.id,
      `${newVersion.name} v${newVersion.version}`,
      newVersion,
      existing,
      `Published new form version ${newVersion.version} for ${newVersion.name}`
    );

    return newVersion;
  }
}

export const applicationFormService = new ApplicationFormService();

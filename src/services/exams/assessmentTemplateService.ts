/**
 * The Great Garden School OS - Assessment Template Service (Phase 11A)
 * Manages Reusable Assessment Blueprints, component structures, and instantiations.
 */

import {
  AssessmentTemplate,
  CreateAssessmentTemplatePayload,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_ASSESSMENT_TEMPLATES } from '../../db/examSeeds';
import { examTypeService } from './examTypeService';

const STORAGE_KEY = 'tgg_assessment_templates_v1';

export class AssessmentTemplateService {
  private static instance: AssessmentTemplateService;
  private templates: AssessmentTemplate[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AssessmentTemplateService {
    if (!AssessmentTemplateService.instance) {
      AssessmentTemplateService.instance = new AssessmentTemplateService();
    }
    return AssessmentTemplateService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.templates = JSON.parse(stored);
      } else {
        this.templates = [...SEED_ASSESSMENT_TEMPLATES];
        this.persist();
      }
    } catch {
      this.templates = [...SEED_ASSESSMENT_TEMPLATES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.templates));
    } catch (e) {
      console.error('Failed to persist assessment templates:', e);
    }
    this.notifyListeners();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('Template listener error:', err);
      }
    });
  }

  public getTemplates(
    filters?: {
      organizationId?: string;
      campusId?: string;
      examTypeId?: string;
      status?: string;
      searchQuery?: string;
    },
    session?: UserSession | null
  ): AssessmentTemplate[] {
    const orgId = filters?.organizationId || session?.organizationId || 'org_the_great_garden';

    return this.templates.filter((t) => {
      if (t.organizationId !== orgId) return false;

      if (filters?.campusId && filters.campusId !== 'all') {
        if (t.campusId !== 'all' && t.campusId !== filters.campusId) {
          return false;
        }
      }

      if (filters?.examTypeId && filters.examTypeId !== 'all') {
        if (t.examTypeId !== filters.examTypeId) return false;
      }

      if (filters?.status && filters.status !== 'all') {
        if (t.status !== filters.status) return false;
      }

      if (filters?.searchQuery) {
        const q = filters.searchQuery.toLowerCase().trim();
        const matches =
          t.name.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          (t.description && t.description.toLowerCase().includes(q)) ||
          t.examTypeName.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }

  public getTemplateById(id: string): AssessmentTemplate | undefined {
    return this.templates.find((t) => t.id === id);
  }

  public createTemplate(
    payload: CreateAssessmentTemplatePayload,
    session: UserSession
  ): AssessmentTemplate {
    if (!payload.name?.trim()) throw new Error('Template Name is required.');
    if (!payload.code?.trim()) throw new Error('Template Code is required.');
    if (!payload.examTypeId) throw new Error('Exam Type is required.');

    const examType = examTypeService.getExamTypeById(payload.examTypeId);
    if (!examType) throw new Error('Selected Exam Type not found.');

    const orgId = session.organizationId || 'org_the_great_garden';
    const normCode = payload.code.trim().toUpperCase();

    const existing = this.templates.find(
      (t) => t.code.toUpperCase() === normCode && t.organizationId === orgId
    );
    if (existing) {
      throw new Error(`Assessment template with code "${normCode}" already exists.`);
    }

    const newTemplate: AssessmentTemplate = {
      id: `tpl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      organizationId: orgId,
      campusId: payload.campusId || 'all',
      name: payload.name.trim(),
      code: normCode,
      description: payload.description?.trim(),
      examTypeId: payload.examTypeId,
      examTypeName: examType.name,
      gradingSchemeId: payload.gradingSchemeId,
      gradingMethod: payload.gradingMethod || examType.defaultGradingMethod || 'LETTER_GRADE',
      resultCalculationMode: payload.resultCalculationMode || 'WEIGHTED_COMPONENTS',
      defaultWeight: payload.defaultWeight,
      defaultDuration: payload.defaultDuration ?? examType.defaultDuration ?? 90,
      defaultMaximumMarks: payload.defaultMaximumMarks ?? examType.defaultMaximumMarks ?? 100,
      defaultPassingMarks: payload.defaultPassingMarks ?? examType.defaultPassingMarks ?? 40,
      defaultComponents: payload.defaultComponents || [],
      defaultSubjectSettings: payload.defaultSubjectSettings || {
        compulsoryWeight: 100,
        componentMode: 'WITH_COMPONENTS',
      },
      isSystem: false,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session.userId,
      createdByName: session.fullName || (session as any).name || 'Administrator',
    };

    this.templates.push(newTemplate);
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_TEMPLATE_CREATED',
      'AssessmentTemplate',
      newTemplate.id,
      newTemplate.name,
      newTemplate,
      undefined,
      `Created assessment template: ${newTemplate.name} (${newTemplate.code})`
    );

    return newTemplate;
  }

  public duplicateTemplate(id: string, session: UserSession): AssessmentTemplate {
    const source = this.getTemplateById(id);
    if (!source) throw new Error('Template not found.');

    const payload: CreateAssessmentTemplatePayload = {
      name: `${source.name} (Copy)`,
      code: `${source.code}_COPY_${Date.now().toString().slice(-4)}`,
      description: source.description,
      examTypeId: source.examTypeId,
      gradingSchemeId: source.gradingSchemeId,
      gradingMethod: source.gradingMethod,
      resultCalculationMode: source.resultCalculationMode,
      defaultWeight: source.defaultWeight,
      defaultDuration: source.defaultDuration,
      defaultMaximumMarks: source.defaultMaximumMarks,
      defaultPassingMarks: source.defaultPassingMarks,
      defaultComponents: [...source.defaultComponents],
      defaultSubjectSettings: { ...source.defaultSubjectSettings },
    };

    return this.createTemplate(payload, session);
  }

  public deleteTemplate(id: string, session: UserSession): boolean {
    const target = this.getTemplateById(id);
    if (!target) throw new Error('Template not found.');

    if (target.isSystem) {
      throw new Error('System-defined default templates cannot be deleted.');
    }

    this.templates = this.templates.filter((t) => t.id !== id);
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_TEMPLATE_DELETED',
      'AssessmentTemplate',
      target.id,
      target.name,
      undefined,
      target,
      `Deleted assessment template: ${target.name}`
    );

    return true;
  }
}

export const assessmentTemplateService = AssessmentTemplateService.getInstance();

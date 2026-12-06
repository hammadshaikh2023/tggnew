/**
 * The Great Garden School OS - Exam Type Service (Phase 11A)
 * Manages Master Exam Types Catalog with scoping, audit logging, and CSV export.
 */

import {
  ExamType,
  CreateExamTypePayload,
  UpdateExamTypePayload,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_EXAM_TYPES } from '../../db/examSeeds';

const STORAGE_KEY = 'tgg_exam_types_v1';

export class ExamTypeService {
  private static instance: ExamTypeService;
  private examTypes: ExamType[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): ExamTypeService {
    if (!ExamTypeService.instance) {
      ExamTypeService.instance = new ExamTypeService();
    }
    return ExamTypeService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.examTypes = JSON.parse(stored);
      } else {
        this.examTypes = [...SEED_EXAM_TYPES];
        this.persist();
      }
    } catch {
      this.examTypes = [...SEED_EXAM_TYPES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.examTypes));
    } catch (e) {
      console.error('Failed to persist exam types:', e);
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
        console.error('Listener notification error:', err);
      }
    });
  }

  public getExamTypes(
    filters?: {
      organizationId?: string;
      campusId?: string;
      category?: string;
      status?: string;
      searchQuery?: string;
    },
    session?: UserSession | null
  ): ExamType[] {
    const orgId = filters?.organizationId || session?.organizationId || 'org_the_great_garden';

    return this.examTypes
      .filter((t) => {
        // Multi-tenant check
        if (t.organizationId !== orgId) return false;

        // Campus check (campusId === 'all' applies to all campuses)
        if (filters?.campusId && filters.campusId !== 'all') {
          if (t.campusId !== 'all' && t.campusId !== filters.campusId) {
            return false;
          }
        }

        // Category filter
        if (filters?.category && filters.category !== 'all') {
          if (t.category !== filters.category) return false;
        }

        // Status filter
        if (filters?.status && filters.status !== 'all') {
          if (t.status !== filters.status) return false;
        }

        // Search query
        if (filters?.searchQuery) {
          const q = filters.searchQuery.toLowerCase().trim();
          const matches =
            t.name.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q) ||
            (t.description && t.description.toLowerCase().includes(q)) ||
            t.category.toLowerCase().includes(q) ||
            t.assessmentNature.toLowerCase().includes(q);
          if (!matches) return false;
        }

        return true;
      })
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  }

  public getExamTypeById(id: string): ExamType | undefined {
    return this.examTypes.find((t) => t.id === id);
  }

  public getExamTypeByCode(code: string, organizationId?: string): ExamType | undefined {
    const norm = code.trim().toUpperCase();
    return this.examTypes.find(
      (t) => t.code.toUpperCase() === norm && (!organizationId || t.organizationId === organizationId)
    );
  }

  public createExamType(payload: CreateExamTypePayload, session: UserSession): ExamType {
    if (!payload.name?.trim()) {
      throw new Error('Exam Type Name is required.');
    }
    if (!payload.code?.trim()) {
      throw new Error('Exam Type Code is required.');
    }

    const orgId = session.organizationId || 'org_the_great_garden';
    const normalizedCode = payload.code.trim().toUpperCase();

    // Check code uniqueness
    const existing = this.getExamTypeByCode(normalizedCode, orgId);
    if (existing) {
      throw new Error(`An exam type with code "${normalizedCode}" already exists.`);
    }

    const newExamType: ExamType = {
      id: `exam_type_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      organizationId: orgId,
      campusId: payload.campusId || 'all',
      name: payload.name.trim(),
      code: normalizedCode,
      description: payload.description?.trim(),
      category: payload.category || 'FORMATIVE',
      assessmentNature: payload.assessmentNature || 'EXAM',
      defaultDuration: payload.defaultDuration ?? 90,
      defaultMaximumMarks: payload.defaultMaximumMarks ?? 100,
      defaultPassingMarks: payload.defaultPassingMarks ?? 40,
      defaultGradingMethod: payload.defaultGradingMethod || 'LETTER_GRADE',
      applicableAcademicLevels: payload.applicableAcademicLevels || [],
      applicableClasses: payload.applicableClasses || [],
      status: 'active',
      displayOrder: payload.displayOrder ?? this.examTypes.length + 1,
      isSystemDefined: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session.userId,
    };

    this.examTypes.push(newExamType);
    this.persist();

    auditService.log(
      session,
      'EXAM_TYPE_CREATED',
      'ExamType',
      newExamType.id,
      newExamType.name,
      newExamType,
      undefined,
      `Created exam type: ${newExamType.name} (${newExamType.code})`
    );

    return newExamType;
  }

  public updateExamType(id: string, payload: UpdateExamTypePayload, session: UserSession): ExamType {
    const index = this.examTypes.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error(`Exam Type not found with ID: ${id}`);
    }

    const current = this.examTypes[index];
    const previousState = { ...current };

    if (payload.code && payload.code.trim().toUpperCase() !== current.code) {
      const codeUpper = payload.code.trim().toUpperCase();
      const codeCheck = this.examTypes.find(
        (t) => t.id !== id && t.code.toUpperCase() === codeUpper && t.organizationId === current.organizationId
      );
      if (codeCheck) {
        throw new Error(`Exam Type code "${codeUpper}" is already in use.`);
      }
      current.code = codeUpper;
    }

    if (payload.name) current.name = payload.name.trim();
    if (payload.description !== undefined) current.description = payload.description?.trim();
    if (payload.category) current.category = payload.category;
    if (payload.assessmentNature) current.assessmentNature = payload.assessmentNature;
    if (payload.defaultDuration !== undefined) current.defaultDuration = payload.defaultDuration;
    if (payload.defaultMaximumMarks !== undefined) current.defaultMaximumMarks = payload.defaultMaximumMarks;
    if (payload.defaultPassingMarks !== undefined) current.defaultPassingMarks = payload.defaultPassingMarks;
    if (payload.defaultGradingMethod) current.defaultGradingMethod = payload.defaultGradingMethod;
    if (payload.applicableAcademicLevels) current.applicableAcademicLevels = payload.applicableAcademicLevels;
    if (payload.applicableClasses) current.applicableClasses = payload.applicableClasses;
    if (payload.displayOrder !== undefined) current.displayOrder = payload.displayOrder;
    if (payload.status) current.status = payload.status;

    current.updatedAt = new Date().toISOString();
    current.updatedBy = session.userId;

    this.examTypes[index] = current;
    this.persist();

    auditService.log(
      session,
      'EXAM_TYPE_UPDATED',
      'ExamType',
      current.id,
      current.name,
      current,
      previousState,
      `Updated exam type: ${current.name} (${current.code})`
    );

    return current;
  }

  public deleteExamType(id: string, session: UserSession): boolean {
    const target = this.examTypes.find((t) => t.id === id);
    if (!target) {
      throw new Error(`Exam Type not found.`);
    }

    if (target.isSystemDefined) {
      throw new Error(`System defined exam types cannot be deleted. You may deactivate them instead.`);
    }

    this.examTypes = this.examTypes.filter((t) => t.id !== id);
    this.persist();

    auditService.log(
      session,
      'EXAM_TYPE_DELETED',
      'ExamType',
      target.id,
      target.name,
      undefined,
      target,
      `Deleted exam type: ${target.name} (${target.code})`
    );

    return true;
  }

  public exportExamTypesToCSV(session: UserSession): string {
    const types = this.getExamTypes(undefined, session);
    const headers = [
      'ID',
      'Name',
      'Code',
      'Category',
      'Assessment Nature',
      'Default Duration (Mins)',
      'Default Max Marks',
      'Default Pass Marks',
      'Default Grading Method',
      'Status',
      'System Defined',
    ];

    const rows = types.map((t) => [
      `"${t.id}"`,
      `"${t.name.replace(/"/g, '""')}"`,
      `"${t.code}"`,
      `"${t.category}"`,
      `"${t.assessmentNature}"`,
      t.defaultDuration,
      t.defaultMaximumMarks,
      t.defaultPassingMarks,
      `"${t.defaultGradingMethod}"`,
      `"${t.status}"`,
      t.isSystemDefined ? 'YES' : 'NO',
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }
}

export const examTypeService = ExamTypeService.getInstance();

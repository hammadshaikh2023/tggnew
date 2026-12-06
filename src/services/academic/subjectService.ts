/**
 * The Great Garden School OS - Subject & Class-Subject Configuration Service (Phase 7B)
 * Manages Master Subject Catalog and Relational Class-Subject Configurations.
 * Provides multi-campus & academic year scoping, contextual marks/period overriding,
 * duplicate protection, and audit logging.
 */

import {
  SubjectModel,
  ClassSubjectConfigModel,
  CreateSubjectPayload,
  UpdateSubjectPayload,
  CreateClassSubjectConfigPayload,
  UpdateClassSubjectConfigPayload,
} from '../../types/academic';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { teacherService } from '../teachers/teacherService';
import { classSectionService } from './classSectionService';
import {
  SEED_SUBJECTS_EXT,
  SEED_CLASS_SUBJECT_CONFIGS,
} from '../../db/academicSeeds';

const STORAGE_KEYS = {
  SUBJECTS: 'tgg_academic_subjects_v1',
  CONFIGS: 'tgg_academic_class_subject_configs_v1',
};

export class SubjectService {
  private static instance: SubjectService;
  private subjects: SubjectModel[] = [];
  private configs: ClassSubjectConfigModel[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): SubjectService {
    if (!SubjectService.instance) {
      SubjectService.instance = new SubjectService();
    }
    return SubjectService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedSubs = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
      this.subjects = storedSubs ? JSON.parse(storedSubs) : [...SEED_SUBJECTS_EXT];

      const storedConfigs = localStorage.getItem(STORAGE_KEYS.CONFIGS);
      this.configs = storedConfigs ? JSON.parse(storedConfigs) : [...SEED_CLASS_SUBJECT_CONFIGS];
    } catch {
      this.subjects = [...SEED_SUBJECTS_EXT];
      this.configs = [...SEED_CLASS_SUBJECT_CONFIGS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(this.subjects));
      localStorage.setItem(STORAGE_KEYS.CONFIGS, JSON.stringify(this.configs));
    } catch (e) {
      console.error('Failed to persist academic subjects state:', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('Error in SubjectService listener:', err);
      }
    });
  }

  // ============================================================
  // MASTER SUBJECT CATALOG
  // ============================================================

  public getSubjects(filters?: {
    departmentId?: string;
    subjectType?: string;
    status?: string;
    searchTerm?: string;
  }): SubjectModel[] {
    let result = this.subjects;

    if (filters?.departmentId && filters.departmentId !== 'all') {
      result = result.filter((s) => s.departmentId === filters.departmentId);
    }
    if (filters?.subjectType && filters.subjectType !== 'all') {
      result = result.filter((s) => s.subjectType === filters.subjectType);
    }
    if (filters?.status && filters.status !== 'all') {
      result = result.filter((s) => s.status === filters.status);
    }
    if (filters?.searchTerm && filters.searchTerm.trim()) {
      const term = filters.searchTerm.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(term) ||
          s.code.toLowerCase().includes(term) ||
          s.shortName.toLowerCase().includes(term) ||
          (s.departmentName && s.departmentName.toLowerCase().includes(term))
      );
    }

    // Enrich with dynamic configuration counts
    return result.map((s) => {
      const classConfigs = this.configs.filter((c) => c.subjectId === s.id && c.status === 'active');
      return {
        ...s,
        configuredClassesCount: classConfigs.length,
      };
    });
  }

  public getSubjectById(id: string): SubjectModel | undefined {
    const sub = this.subjects.find((s) => s.id === id);
    if (!sub) return undefined;
    const classConfigs = this.configs.filter((c) => c.subjectId === sub.id && c.status === 'active');
    return {
      ...sub,
      configuredClassesCount: classConfigs.length,
    };
  }

  public createSubject(payload: CreateSubjectPayload, session: UserSession | null): SubjectModel {
    if (!payload.name?.trim()) throw new Error('Subject name is required.');
    if (!payload.code?.trim()) throw new Error('Subject code is required.');

    const cleanCode = payload.code.trim().toUpperCase();
    const cleanName = payload.name.trim();

    // Check duplicate code
    const existing = this.subjects.find((s) => s.code.toUpperCase() === cleanCode);
    if (existing) throw new Error(`Subject with code "${cleanCode}" already exists.`);

    let deptName = '';
    if (payload.departmentId) {
      const dept = teacherService.getDepartmentById(payload.departmentId);
      deptName = dept?.name || '';
    }

    const newSubject: SubjectModel = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      departmentId: payload.departmentId,
      departmentName: deptName || undefined,
      name: cleanName,
      shortName: payload.shortName?.trim() || cleanName,
      code: cleanCode,
      subjectType: payload.subjectType || 'Core',
      description: payload.description?.trim() || '',
      status: 'active',
      gradingMethod: payload.gradingMethod || 'percentage',
      defaultMaxMarks: Number(payload.defaultMaxMarks) || 100,
      defaultPassMarks: Number(payload.defaultPassMarks) || 40,
      defaultWeeklyPeriods: Number(payload.defaultWeeklyPeriods) || 4,
      defaultCreditWeight: Number(payload.defaultCreditWeight) || 3.0,
      isLabRequired: Boolean(payload.isLabRequired),
      configuredClassesCount: 0,
      assignedTeachersCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.subjects.push(newSubject);
    this.persist();

    auditService.log({
      organizationId: newSubject.organizationId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SUBJECT_CREATED',
      entityType: 'Subject',
      entityId: newSubject.id,
      entityName: newSubject.name,
      changesSummary: `Created subject ${newSubject.name} (${newSubject.code}) [${newSubject.subjectType}]`,
      status: 'SUCCESS',
    });

    return newSubject;
  }

  public updateSubject(id: string, payload: UpdateSubjectPayload, session: UserSession | null): SubjectModel {
    const index = this.subjects.findIndex((s) => s.id === id);
    if (index === -1) throw new Error('Subject not found.');

    const current = this.subjects[index];

    if (payload.code && payload.code.trim().toUpperCase() !== current.code) {
      const cleanCode = payload.code.trim().toUpperCase();
      const duplicate = this.subjects.find((s) => s.id !== id && s.code.toUpperCase() === cleanCode);
      if (duplicate) throw new Error(`Subject with code "${cleanCode}" already exists.`);
    }

    let deptName = current.departmentName;
    if (payload.departmentId !== undefined) {
      if (payload.departmentId) {
        const dept = teacherService.getDepartmentById(payload.departmentId);
        deptName = dept?.name || '';
      } else {
        deptName = undefined;
      }
    }

    const updated: SubjectModel = {
      ...current,
      name: payload.name?.trim() ?? current.name,
      shortName: payload.shortName?.trim() ?? current.shortName,
      code: payload.code ? payload.code.trim().toUpperCase() : current.code,
      departmentId: payload.departmentId !== undefined ? payload.departmentId : current.departmentId,
      departmentName: deptName,
      subjectType: payload.subjectType ?? current.subjectType,
      description: payload.description !== undefined ? payload.description.trim() : current.description,
      gradingMethod: payload.gradingMethod ?? current.gradingMethod,
      defaultMaxMarks: payload.defaultMaxMarks !== undefined ? Number(payload.defaultMaxMarks) : current.defaultMaxMarks,
      defaultPassMarks: payload.defaultPassMarks !== undefined ? Number(payload.defaultPassMarks) : current.defaultPassMarks,
      defaultWeeklyPeriods: payload.defaultWeeklyPeriods !== undefined ? Number(payload.defaultWeeklyPeriods) : current.defaultWeeklyPeriods,
      defaultCreditWeight: payload.defaultCreditWeight !== undefined ? Number(payload.defaultCreditWeight) : current.defaultCreditWeight,
      isLabRequired: payload.isLabRequired !== undefined ? Boolean(payload.isLabRequired) : current.isLabRequired,
      status: payload.status ?? current.status,
      updatedAt: new Date().toISOString(),
    };

    this.subjects[index] = updated;

    // Update denormalized subject name and code in configs
    if (updated.name !== current.name || updated.code !== current.code) {
      this.configs = this.configs.map((c) =>
        c.subjectId === id
          ? {
              ...c,
              subjectName: updated.name,
              subjectCode: updated.code,
              departmentId: updated.departmentId,
              departmentName: updated.departmentName,
            }
          : c
      );
    }

    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SUBJECT_UPDATED',
      entityType: 'Subject',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated subject catalog record for ${updated.name}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public archiveSubject(id: string, session: UserSession | null): void {
    const sub = this.subjects.find((s) => s.id === id);
    if (!sub) throw new Error('Subject not found.');

    this.updateSubject(id, { status: 'archived' }, session);

    auditService.log({
      organizationId: sub.organizationId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SUBJECT_ARCHIVED',
      entityType: 'Subject',
      entityId: sub.id,
      entityName: sub.name,
      changesSummary: `Archived subject ${sub.name}`,
      status: 'SUCCESS',
    });
  }

  public restoreSubject(id: string, session: UserSession | null): void {
    const sub = this.subjects.find((s) => s.id === id);
    if (!sub) throw new Error('Subject not found.');

    this.updateSubject(id, { status: 'active' }, session);

    auditService.log({
      organizationId: sub.organizationId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SUBJECT_RESTORED',
      entityType: 'Subject',
      entityId: sub.id,
      entityName: sub.name,
      changesSummary: `Restored active status for subject ${sub.name}`,
      status: 'SUCCESS',
    });
  }

  // ============================================================
  // CLASS-SUBJECT CONFIGURATIONS (Relational)
  // ============================================================

  public getClassSubjectConfigs(filters?: {
    campusId?: string;
    academicYearId?: string;
    classId?: string;
    subjectId?: string;
    status?: string;
  }): ClassSubjectConfigModel[] {
    let result = this.configs;

    if (filters?.campusId && filters.campusId !== 'all') {
      result = result.filter((c) => c.campusId === filters.campusId);
    }
    if (filters?.academicYearId && filters.academicYearId !== 'all') {
      result = result.filter((c) => c.academicYearId === filters.academicYearId);
    }
    if (filters?.classId && filters.classId !== 'all') {
      result = result.filter((c) => c.classId === filters.classId);
    }
    if (filters?.subjectId && filters.subjectId !== 'all') {
      result = result.filter((c) => c.subjectId === filters.subjectId);
    }
    if (filters?.status && filters.status !== 'all') {
      result = result.filter((c) => c.status === filters.status);
    }

    return result;
  }

  public createClassSubjectConfig(
    payload: CreateClassSubjectConfigPayload,
    session: UserSession | null
  ): ClassSubjectConfigModel {
    if (!payload.classId) throw new Error('Class is required.');
    if (!payload.subjectId) throw new Error('Subject is required.');
    if (!payload.academicYearId) throw new Error('Academic Year is required.');
    if (!payload.campusId) throw new Error('Campus is required.');

    const cls = classSectionService.getClassById(payload.classId);
    if (!cls) throw new Error('Associated class not found.');

    const sub = this.subjects.find((s) => s.id === payload.subjectId);
    if (!sub) throw new Error('Associated subject not found.');

    // Compound unique check: (academicYearId + campusId + classId + subjectId)
    const existing = this.configs.find(
      (c) =>
        c.academicYearId === payload.academicYearId &&
        c.campusId === payload.campusId &&
        c.classId === payload.classId &&
        c.subjectId === payload.subjectId
    );
    if (existing) {
      throw new Error(`Subject "${sub.name}" is already configured for class "${cls.name}" in this academic year and campus.`);
    }

    const newConfig: ClassSubjectConfigModel = {
      id: `csc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      campusName: payload.campusId === 'campus_tgg_main' ? 'Main Campus' : 'Junior Campus',
      academicYearId: payload.academicYearId,
      academicYearName: payload.academicYearId === 'ay_2026_2027' ? '2026–2027' : '2027–2028',
      classId: payload.classId,
      className: cls.name,
      subjectId: payload.subjectId,
      subjectName: sub.name,
      subjectCode: sub.code,
      departmentId: sub.departmentId,
      departmentName: sub.departmentName,
      isRequired: payload.isRequired ?? true,
      weeklyPeriods: payload.weeklyPeriods ?? sub.defaultWeeklyPeriods,
      maxMarks: payload.maxMarks ?? sub.defaultMaxMarks,
      passMarks: payload.passMarks ?? sub.defaultPassMarks,
      gradingMethod: payload.gradingMethod ?? sub.gradingMethod,
      creditWeight: payload.creditWeight ?? sub.defaultCreditWeight,
      status: 'active',
      syllabusStatus: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.configs.push(newConfig);
    this.persist();

    auditService.log({
      organizationId: newConfig.organizationId,
      campusId: newConfig.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'CLASS_SUBJECT_CONFIG_CREATED',
      entityType: 'ClassSubjectConfiguration',
      entityId: newConfig.id,
      entityName: `${cls.name} — ${sub.name}`,
      changesSummary: `Configured ${sub.name} for ${cls.name} (Max Marks: ${newConfig.maxMarks}, Periods: ${newConfig.weeklyPeriods}/wk)`,
      status: 'SUCCESS',
    });

    return newConfig;
  }

  public updateClassSubjectConfig(
    id: string,
    payload: UpdateClassSubjectConfigPayload,
    session: UserSession | null
  ): ClassSubjectConfigModel {
    const index = this.configs.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Class-subject configuration not found.');

    const current = this.configs[index];

    const updated: ClassSubjectConfigModel = {
      ...current,
      isRequired: payload.isRequired !== undefined ? payload.isRequired : current.isRequired,
      weeklyPeriods: payload.weeklyPeriods !== undefined ? Number(payload.weeklyPeriods) : current.weeklyPeriods,
      maxMarks: payload.maxMarks !== undefined ? Number(payload.maxMarks) : current.maxMarks,
      passMarks: payload.passMarks !== undefined ? Number(payload.passMarks) : current.passMarks,
      gradingMethod: payload.gradingMethod ?? current.gradingMethod,
      creditWeight: payload.creditWeight !== undefined ? Number(payload.creditWeight) : current.creditWeight,
      status: payload.status ?? current.status,
      syllabusStatus: payload.syllabusStatus ?? current.syllabusStatus,
      updatedAt: new Date().toISOString(),
    };

    this.configs[index] = updated;
    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'CLASS_SUBJECT_CONFIG_UPDATED',
      entityType: 'ClassSubjectConfiguration',
      entityId: updated.id,
      entityName: `${updated.className} — ${updated.subjectName}`,
      changesSummary: `Updated subject configuration for ${updated.className} — ${updated.subjectName} (Max: ${updated.maxMarks})`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public deleteClassSubjectConfig(id: string, session: UserSession | null): void {
    const index = this.configs.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Configuration not found.');

    const config = this.configs[index];
    this.configs.splice(index, 1);
    this.persist();

    auditService.log({
      organizationId: config.organizationId,
      campusId: config.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'CLASS_SUBJECT_CONFIG_DELETED',
      entityType: 'ClassSubjectConfiguration',
      entityId: config.id,
      entityName: `${config.className} — ${config.subjectName}`,
      changesSummary: `Removed subject ${config.subjectName} assignment from ${config.className}`,
      status: 'SUCCESS',
    });
  }

  // ============================================================
  // BULK IMPORT & EXPORT
  // ============================================================

  public exportSubjectsJSON(): string {
    return JSON.stringify(
      {
        subjects: this.subjects,
        classConfigs: this.configs,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  public importSubjectsBatch(
    items: Partial<CreateSubjectPayload>[],
    session: UserSession | null
  ): { successCount: number; errors: string[] } {
    let successCount = 0;
    const errors: string[] = [];

    items.forEach((item, index) => {
      try {
        if (!item.name || !item.code) {
          throw new Error(`Row ${index + 1}: Missing subject name or code`);
        }
        this.createSubject(
          {
            name: item.name,
            shortName: item.shortName || item.name,
            code: item.code,
            departmentId: item.departmentId,
            subjectType: item.subjectType || 'Core',
            description: item.description,
            gradingMethod: item.gradingMethod || 'percentage',
            defaultMaxMarks: item.defaultMaxMarks || 100,
            defaultPassMarks: item.defaultPassMarks || 40,
            defaultWeeklyPeriods: item.defaultWeeklyPeriods || 4,
            defaultCreditWeight: item.defaultCreditWeight || 3.0,
            isLabRequired: Boolean(item.isLabRequired),
          },
          session
        );
        successCount++;
      } catch (err: any) {
        errors.push(err.message || `Row ${index + 1} failed.`);
      }
    });

    if (successCount > 0) {
      auditService.log({
        organizationId: session?.organizationId || 'org_the_great_garden',
        actorId: session?.userId || 'usr_admin_01',
        actorName: session?.fullName || 'School Administrator',
        actorEmail: session?.email || 'admin@thegreatgarden.edu',
        actorRole: session?.activeRole || 'school_admin',
        action: 'BULK_SUBJECTS_IMPORTED',
        entityType: 'Subject',
        entityId: 'bulk_import',
        entityName: 'Bulk Subjects Import',
        changesSummary: `Imported ${successCount} subjects successfully with ${errors.length} errors`,
        status: 'SUCCESS',
      });
    }

    return { successCount, errors };
  }
}

export const subjectService = SubjectService.getInstance();

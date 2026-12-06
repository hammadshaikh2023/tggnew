/**
 * The Great Garden School OS - Assessment Service (Phase 11A)
 * Canonical Master Service for Assessment Definitions, Subject Participation,
 * Component Breakdown, Readiness Locking, and Lifecycle State Transitions.
 */

import {
  AssessmentModel,
  AssessmentSubject,
  SubjectAssessmentConfig,
  AssessmentComponent,
  CreateAssessmentPayload,
  UpdateAssessmentPayload,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_ASSESSMENTS } from '../../db/examSeeds';
import { assessmentReadinessService } from './assessmentReadinessService';
import { examTypeService } from './examTypeService';
import { gradingSchemeService } from './gradingSchemeService';
import { assessmentTemplateService } from './assessmentTemplateService';

const STORAGE_KEY = 'tgg_assessments_v1';

export class AssessmentService {
  private static instance: AssessmentService;
  private assessments: AssessmentModel[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AssessmentService {
    if (!AssessmentService.instance) {
      AssessmentService.instance = new AssessmentService();
    }
    return AssessmentService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.assessments = JSON.parse(stored);
      } else {
        this.assessments = [...SEED_ASSESSMENTS];
        this.persist();
      }
    } catch {
      this.assessments = [...SEED_ASSESSMENTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.assessments));
    } catch (e) {
      console.error('Failed to persist assessments:', e);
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
        console.error('Assessment listener error:', err);
      }
    });
  }

  public getAssessments(
    filters?: {
      organizationId?: string;
      campusId?: string;
      academicYearId?: string;
      termId?: string;
      examTypeId?: string;
      classId?: string;
      status?: string;
      isLocked?: boolean;
      searchQuery?: string;
    },
    session?: UserSession | null
  ): AssessmentModel[] {
    const orgId = filters?.organizationId || session?.organizationId || 'org_the_great_garden';

    return this.assessments.filter((a) => {
      if (a.organizationId !== orgId) return false;

      if (filters?.campusId && filters.campusId !== 'all') {
        if (a.campusId !== filters.campusId) return false;
      }

      if (filters?.academicYearId && filters.academicYearId !== 'all') {
        if (a.academicYearId !== filters.academicYearId) return false;
      }

      if (filters?.termId && filters.termId !== 'all') {
        if (a.termId !== filters.termId) return false;
      }

      if (filters?.examTypeId && filters.examTypeId !== 'all') {
        if (a.examTypeId !== filters.examTypeId) return false;
      }

      if (filters?.classId && filters.classId !== 'all') {
        if (a.classId !== filters.classId) return false;
      }

      if (filters?.status && filters.status !== 'all') {
        if (a.status !== filters.status) return false;
      }

      if (filters?.isLocked !== undefined) {
        if (a.isLocked !== filters.isLocked) return false;
      }

      if (filters?.searchQuery) {
        const q = filters.searchQuery.toLowerCase().trim();
        const matches =
          a.name.toLowerCase().includes(q) ||
          a.code.toLowerCase().includes(q) ||
          (a.description && a.description.toLowerCase().includes(q)) ||
          a.examTypeName.toLowerCase().includes(q) ||
          (a.className && a.className.toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }

  public getAssessmentById(id: string): AssessmentModel | undefined {
    return this.assessments.find((a) => a.id === id);
  }

  public createAssessment(payload: CreateAssessmentPayload, session: UserSession): AssessmentModel {
    if (!payload.name?.trim()) throw new Error('Assessment Name is required.');
    if (!payload.code?.trim()) throw new Error('Assessment Code is required.');
    if (!payload.examTypeId) throw new Error('Master Exam Type is required.');
    if (!payload.academicYearId) throw new Error('Academic Year is required.');
    if (!payload.startDate || !payload.endDate) throw new Error('Assessment dates are required.');

    const orgId = session.organizationId || 'org_the_great_garden';
    const normCode = payload.code.trim().toUpperCase();

    const duplicate = this.assessments.find(
      (a) => a.code.toUpperCase() === normCode && a.organizationId === orgId
    );
    if (duplicate) {
      throw new Error(`Assessment code "${normCode}" already exists.`);
    }

    const examType = examTypeService.getExamTypeById(payload.examTypeId);
    if (!examType) throw new Error('Referenced Exam Type not found.');

    let gradingSchemeName: string | undefined;
    if (payload.gradingSchemeId) {
      const gs = gradingSchemeService.getGradingSchemeById(payload.gradingSchemeId);
      if (gs) gradingSchemeName = gs.name;
    }

    const newAssessmentId = `asm_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const mappedSubjects: AssessmentSubject[] = (payload.subjects || []).map((s, idx) => ({
      id: `asub_${Date.now()}_${idx}`,
      assessmentId: newAssessmentId,
      subjectId: s.subjectId,
      subjectName: (s as any).subjectName || `Subject ${s.subjectId}`,
      subjectCode: (s as any).subjectCode || 'SUB',
      maximumMarks: s.maximumMarks || 100,
      passingMarks: s.passingMarks || 40,
      weight: s.weight || 100,
      gradingMethod: s.gradingMethod || (payload.gradingMethod as any) || 'LETTER_GRADE',
      isCompulsory: s.isCompulsory !== undefined ? s.isCompulsory : true,
      isOptional: s.isOptional !== undefined ? s.isOptional : false,
      included: s.included !== undefined ? s.included : true,
      componentMode: s.componentMode || 'STANDALONE',
      components: (s.components || []).map((c, cIdx) => ({
        id: `acmp_${Date.now()}_${idx}_${cIdx}`,
        assessmentId: newAssessmentId,
        subjectId: s.subjectId,
        name: c.name,
        code: c.code,
        componentType: c.componentType,
        maximumMarks: c.maximumMarks,
        passingMarks: c.passingMarks,
        weight: c.weight,
        duration: c.duration,
        sequence: c.sequence || cIdx + 1,
        isRequired: c.isRequired,
        status: 'active' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      displayOrder: idx + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const newAssessment: AssessmentModel = {
      id: newAssessmentId,
      organizationId: orgId,
      campusId: payload.campusId || session.campusId || 'campus_main',
      academicYearId: payload.academicYearId,
      academicYearName: payload.academicYearName || 'Current Academic Year',
      termId: payload.termId,
      termName: payload.termName,
      examTypeId: payload.examTypeId,
      examTypeName: examType.name,
      examTypeCode: examType.code,
      name: payload.name.trim(),
      code: normCode,
      description: payload.description?.trim(),
      instructions: payload.instructions?.trim(),
      scopeType: payload.scopeType,
      academicLevelId: payload.academicLevelId,
      academicLevelName: payload.academicLevelName,
      classId: payload.classId,
      className: payload.className,
      sectionIds: payload.sectionIds || [],
      sectionNames: payload.sectionNames || [],
      startDate: payload.startDate,
      endDate: payload.endDate,
      gradingMethod: payload.gradingMethod || examType.defaultGradingMethod || 'LETTER_GRADE',
      gradingSchemeId: payload.gradingSchemeId || '',
      gradingSchemeName,
      resultCalculationMode: payload.resultCalculationMode || 'WEIGHTED_COMPONENTS',
      weight: payload.weight,
      status: 'CONFIGURING',
      isLocked: false,
      templateId: payload.templateId,
      subjects: mappedSubjects,
      totalMaximumMarks: 0,
      totalPassingMarks: 0,
      subjectsCount: 0,
      componentsCount: 0,
      eligibleStudentsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session.userId,
      createdByName: session.fullName || (session as any).name || 'Administrator',
    };

    // Calculate initial totals
    this.recalculateAssessmentTotals(newAssessment);

    this.assessments.unshift(newAssessment);
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_CREATED',
      'Assessment',
      newAssessment.id,
      newAssessment.name,
      newAssessment,
      undefined,
      `Created assessment definition: ${newAssessment.name} (${newAssessment.code})`
    );

    return newAssessment;
  }

  public updateAssessment(
    id: string,
    payload: UpdateAssessmentPayload,
    session: UserSession
  ): AssessmentModel {
    const index = this.assessments.findIndex((a) => a.id === id);
    if (index === -1) throw new Error(`Assessment not found with ID: ${id}`);

    const current = this.assessments[index];
    const previousState = { ...current };

    if (current.isLocked) {
      throw new Error('This assessment is LOCKED. Unlock it first with administrative justification before making modifications.');
    }

    if (payload.code && payload.code.trim().toUpperCase() !== current.code) {
      const norm = payload.code.trim().toUpperCase();
      const duplicate = this.assessments.find(
        (a) => a.id !== id && a.code.toUpperCase() === norm && a.organizationId === current.organizationId
      );
      if (duplicate) throw new Error(`Assessment code "${norm}" already exists.`);
      current.code = norm;
    }

    if (payload.name) current.name = payload.name.trim();
    if (payload.description !== undefined) current.description = payload.description?.trim();
    if (payload.instructions !== undefined) current.instructions = payload.instructions?.trim();
    if (payload.startDate) current.startDate = payload.startDate;
    if (payload.endDate) current.endDate = payload.endDate;
    if (payload.gradingMethod) current.gradingMethod = payload.gradingMethod;
    if (payload.gradingSchemeId) {
      current.gradingSchemeId = payload.gradingSchemeId;
      const gs = gradingSchemeService.getGradingSchemeById(payload.gradingSchemeId);
      if (gs) current.gradingSchemeName = gs.name;
    }
    if (payload.resultCalculationMode) current.resultCalculationMode = payload.resultCalculationMode;
    if (payload.weight !== undefined) current.weight = payload.weight;
    if (payload.status) current.status = payload.status;
    if (payload.subjects) {
      current.subjects = payload.subjects.map((s, idx) => ({
        id: s.id || `asub_${Date.now()}_${idx}`,
        assessmentId: current.id,
        subjectId: s.subjectId,
        subjectName: (s as any).subjectName || `Subject ${s.subjectId}`,
        subjectCode: (s as any).subjectCode || 'SUB',
        maximumMarks: s.maximumMarks,
        passingMarks: s.passingMarks,
        weight: s.weight,
        gradingMethod: s.gradingMethod,
        isCompulsory: s.isCompulsory,
        isOptional: s.isOptional,
        included: s.included,
        componentMode: s.componentMode,
        components: (s.components || []).map((c, cIdx) => ({
          id: c.id || `acmp_${Date.now()}_${idx}_${cIdx}`,
          assessmentId: current.id,
          subjectId: s.subjectId,
          name: c.name,
          code: c.code,
          componentType: c.componentType,
          maximumMarks: c.maximumMarks,
          passingMarks: c.passingMarks,
          weight: c.weight,
          duration: c.duration,
          sequence: c.sequence || cIdx + 1,
          isRequired: c.isRequired,
          status: (c.status as any) || 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })),
        displayOrder: idx + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
    }

    current.updatedAt = new Date().toISOString();

    this.recalculateAssessmentTotals(current);

    this.assessments[index] = current;
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_UPDATED',
      'Assessment',
      current.id,
      current.name,
      current,
      previousState,
      `Updated assessment definition: ${current.name} (${current.code})`
    );

    return current;
  }

  public updateAssessmentSubjects(
    id: string,
    subjects: SubjectAssessmentConfig[],
    session: UserSession
  ): AssessmentModel {
    const assessment = this.getAssessmentById(id);
    if (!assessment) throw new Error('Assessment not found.');

    if (assessment.isLocked) {
      throw new Error('Assessment is locked. Unlock it before updating subject participation.');
    }

    const previousState = { ...assessment };
    assessment.subjects = subjects;
    assessment.updatedAt = new Date().toISOString();

    this.recalculateAssessmentTotals(assessment);
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_UPDATED',
      'Assessment',
      assessment.id,
      assessment.name,
      assessment,
      previousState,
      `Configured ${subjects.length} subjects for assessment: ${assessment.name}`
    );

    return assessment;
  }

  public updateSubjectComponents(
    assessmentId: string,
    subjectId: string,
    components: AssessmentComponent[],
    session: UserSession
  ): AssessmentModel {
    const assessment = this.getAssessmentById(assessmentId);
    if (!assessment) throw new Error('Assessment not found.');

    if (assessment.isLocked) {
      throw new Error('Assessment is locked. Unlock it before updating subject components.');
    }

    const subIndex = assessment.subjects.findIndex((s) => s.subjectId === subjectId);
    if (subIndex === -1) throw new Error('Subject not configured in this assessment.');

    const previousState = { ...assessment };
    assessment.subjects[subIndex].components = components;
    assessment.updatedAt = new Date().toISOString();

    this.recalculateAssessmentTotals(assessment);
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_UPDATED',
      'Assessment',
      assessment.id,
      assessment.name,
      assessment,
      previousState,
      `Updated ${components.length} components for subject "${assessment.subjects[subIndex].subjectName}" in assessment ${assessment.name}`
    );

    return assessment;
  }

  /**
   * LOCK ASSESSMENT (Transition to READY state)
   * Enforces mathematical and structural readiness validation.
   */
  public lockAssessment(id: string, session: UserSession): {
    success: boolean;
    assessment: AssessmentModel;
    readiness: ReturnType<typeof assessmentReadinessService.evaluateReadiness>;
  } {
    const assessment = this.getAssessmentById(id);
    if (!assessment) throw new Error('Assessment not found.');

    if (assessment.isLocked) {
      throw new Error('Assessment is already locked.');
    }

    const readiness = assessmentReadinessService.evaluateReadiness(assessment);
    if (!readiness.isReady) {
      const errorMsg = readiness.blockers.map((b) => (typeof b === 'string' ? b : b.message)).join(' | ');
      throw new Error(`Cannot lock assessment. Readiness blockers: ${errorMsg}`);
    }

    const previousState = { ...assessment };
    assessment.isLocked = true;
    assessment.status = 'READY';
    assessment.lockedAt = new Date().toISOString();
    assessment.lockedBy = session.userId;
    assessment.lockedByName = session.fullName || (session as any).name || 'Administrator';
    assessment.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_LOCKED',
      'Assessment',
      assessment.id,
      assessment.name,
      assessment,
      previousState,
      `Locked assessment for examination execution: ${assessment.name}`
    );

    return { success: true, assessment, readiness };
  }

  /**
   * UNLOCK ASSESSMENT (Return to CONFIGURING state)
   * Requires mandatory administrative justification for compliance audit trail.
   */
  public unlockAssessment(id: string, reason: string, session: UserSession): AssessmentModel {
    const assessment = this.getAssessmentById(id);
    if (!assessment) throw new Error('Assessment not found.');

    if (!assessment.isLocked) {
      throw new Error('Assessment is not locked.');
    }

    if (!reason || reason.trim().length < 5) {
      throw new Error('A detailed reason (minimum 5 characters) is required to unlock an assessment.');
    }

    const previousState = { ...assessment };
    assessment.isLocked = false;
    assessment.status = 'CONFIGURING';
    assessment.unlockedAt = new Date().toISOString();
    assessment.unlockedBy = session.userId;
    assessment.unlockReason = reason.trim();
    assessment.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_UNLOCKED',
      'Assessment',
      assessment.id,
      assessment.name,
      assessment,
      previousState,
      `Unlocked assessment "${assessment.name}". Reason: ${reason.trim()}`
    );

    return assessment;
  }

  /**
   * DUPLICATE ASSESSMENT
   * Clones configuration, subjects, and components into a new assessment for future cycles.
   */
  public duplicateAssessment(
    id: string,
    targetParams: {
      name?: string;
      code?: string;
      academicYearId?: string;
      academicYearName?: string;
      termId?: string;
      termName?: string;
      startDate?: string;
      endDate?: string;
    },
    session: UserSession
  ): AssessmentModel {
    const source = this.getAssessmentById(id);
    if (!source) throw new Error('Source assessment not found.');

    const newCode =
      targetParams.code?.trim().toUpperCase() ||
      `${source.code}_COPY_${Date.now().toString().slice(-4)}`;

    const newAssessment: AssessmentModel = {
      ...source,
      id: `asm_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      name: targetParams.name?.trim() || `${source.name} (Copy)`,
      code: newCode,
      academicYearId: targetParams.academicYearId || source.academicYearId,
      academicYearName: targetParams.academicYearName || source.academicYearName,
      termId: targetParams.termId || source.termId,
      termName: targetParams.termName || source.termName,
      startDate: targetParams.startDate || source.startDate,
      endDate: targetParams.endDate || source.endDate,
      status: 'DRAFT',
      isLocked: false,
      lockedAt: undefined,
      lockedBy: undefined,
      lockedByName: undefined,
      unlockedAt: undefined,
      unlockedBy: undefined,
      unlockReason: undefined,
      subjects: source.subjects.map((s, sIdx) => ({
        ...s,
        id: `asub_${Date.now()}_${sIdx}`,
        components: (s.components || []).map((c, cIdx) => ({
          ...c,
          id: `cmp_${Date.now()}_${sIdx}_${cIdx}`,
        })),
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session.userId,
      createdByName: session.fullName || (session as any).name || 'Administrator',
    };

    this.recalculateAssessmentTotals(newAssessment);
    this.assessments.unshift(newAssessment);
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_DUPLICATED',
      'Assessment',
      newAssessment.id,
      newAssessment.name,
      newAssessment,
      undefined,
      `Duplicated assessment from "${source.name}" to "${newAssessment.name}" (${newAssessment.code})`
    );

    return newAssessment;
  }

  public deleteAssessment(id: string, session: UserSession): boolean {
    const target = this.getAssessmentById(id);
    if (!target) throw new Error('Assessment not found.');

    if (target.isLocked) {
      throw new Error('Cannot delete a locked assessment. Unlock it first or mark as Archived.');
    }

    this.assessments = this.assessments.filter((a) => a.id !== id);
    this.persist();

    auditService.log(
      session,
      'ASSESSMENT_DELETED',
      'Assessment',
      target.id,
      target.name,
      undefined,
      target,
      `Deleted assessment definition: ${target.name} (${target.code})`
    );

    return true;
  }

  private recalculateAssessmentTotals(assessment: AssessmentModel): void {
    const includedSubjects = (assessment.subjects || []).filter((s) => s.included);
    let totalMax = 0;
    let totalPass = 0;
    let componentCount = 0;

    includedSubjects.forEach((s) => {
      totalMax += Number(s.maximumMarks || 0);
      totalPass += Number(s.passingMarks || 0);

      if (s.componentMode === 'WITH_COMPONENTS' && s.components) {
        componentCount += s.components.filter((c) => c.status !== 'inactive').length;
      } else {
        componentCount += 1;
      }
    });

    assessment.totalMaximumMarks = totalMax;
    assessment.totalPassingMarks = totalPass;
    assessment.subjectsCount = includedSubjects.length;
    assessment.componentsCount = componentCount;
  }

  public getMetrics(
    organizationId?: string,
    campusId?: string
  ): {
    totalAssessments: number;
    readyAssessments: number;
    configuringAssessments: number;
    draftAssessments: number;
    lockedAssessments: number;
    totalSubjectsParticipating: number;
  } {
    const orgId = organizationId || 'org_the_great_garden';
    const list = this.assessments.filter((a) => {
      if (a.organizationId !== orgId) return false;
      if (campusId && campusId !== 'all' && a.campusId !== campusId) return false;
      return true;
    });

    let totalSubjectsParticipating = 0;
    list.forEach((a) => {
      totalSubjectsParticipating += (a.subjects || []).filter((s) => s.included).length;
    });

    return {
      totalAssessments: list.length,
      readyAssessments: list.filter((a) => a.status === 'READY').length,
      configuringAssessments: list.filter((a) => a.status === 'CONFIGURING').length,
      draftAssessments: list.filter((a) => a.status === 'DRAFT').length,
      lockedAssessments: list.filter((a) => a.isLocked).length,
      totalSubjectsParticipating,
    };
  }

  public exportAssessmentsToCSV(session: UserSession): string {
    const list = this.getAssessments(undefined, session);
    const headers = [
      'ID',
      'Assessment Name',
      'Code',
      'Exam Type',
      'Academic Year',
      'Term',
      'Scope Type',
      'Class',
      'Start Date',
      'End Date',
      'Grading Method',
      'Grading Scheme',
      'Total Max Marks',
      'Total Pass Marks',
      'Subjects Count',
      'Components Count',
      'Status',
      'Is Locked',
      'Locked By',
    ];

    const rows = list.map((a) => [
      `"${a.id}"`,
      `"${a.name.replace(/"/g, '""')}"`,
      `"${a.code}"`,
      `"${a.examTypeName}"`,
      `"${a.academicYearName}"`,
      `"${a.termName || ''}"`,
      `"${a.scopeType}"`,
      `"${a.className || ''}"`,
      `"${a.startDate}"`,
      `"${a.endDate}"`,
      `"${a.gradingMethod}"`,
      `"${a.gradingSchemeName || ''}"`,
      a.totalMaximumMarks,
      a.totalPassingMarks,
      a.subjectsCount,
      a.componentsCount,
      `"${a.status}"`,
      a.isLocked ? 'LOCKED' : 'UNLOCKED',
      `"${a.lockedByName || ''}"`,
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }
}

export const assessmentService = AssessmentService.getInstance();

/**
 * The Great Garden School OS - Phase 11C
 * Canonical Master Service for Marks Entry, Bulk Processing, Validation,
 * Absenteeism Handling, Approval Workflows, Locking, Corrections & Audit Integrity.
 */

import {
  AttendanceEligibilityStatus,
  BulkMarksRow,
  MarkLifecycleStatus,
  MarksCorrectionRequest,
  MarksDataQualityIssue,
  MarksFilterParams,
  MarksRevision,
  MarksRoundingPolicy,
  MarksSheetSummary,
  MarksStatisticalAnomaly,
  MissingMarkItem,
  StudentComponentMark,
  StudentSubjectMark,
} from '../../types/marks';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { assessmentService } from './assessmentService';
import { gradingSchemeService } from './gradingSchemeService';
import { examSchedulingService } from './examSchedulingService';
import { studentService } from '../students/studentService';
import { MarksCalculationEngine } from './marksCalculationEngine';
import {
  SEED_STUDENT_MARKS,
  SEED_CORRECTION_REQUESTS,
  SEED_MARKS_REVISIONS,
  SEED_DATA_QUALITY_ISSUES,
} from '../../db/marksSeeds';

const STORAGE_KEYS = {
  MARKS: 'tgg_marks_v1',
  CORRECTIONS: 'tgg_marks_corrections_v1',
  REVISIONS: 'tgg_marks_revisions_v1',
  DATA_QUALITY: 'tgg_marks_quality_issues_v1',
};

export class MarksService {
  private static instance: MarksService;
  private marks: StudentComponentMark[] = [];
  private corrections: MarksCorrectionRequest[] = [];
  private revisions: MarksRevision[] = [];
  private qualityIssues: MarksDataQualityIssue[] = [];
  private listeners: (() => void)[] = [];
  private roundingPolicy: MarksRoundingPolicy = 'TWO_DECIMALS';

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): MarksService {
    if (!MarksService.instance) {
      MarksService.instance = new MarksService();
    }
    return MarksService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedMarks = localStorage.getItem(STORAGE_KEYS.MARKS);
      this.marks = storedMarks ? JSON.parse(storedMarks) : [...SEED_STUDENT_MARKS];

      const storedCorrections = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      this.corrections = storedCorrections ? JSON.parse(storedCorrections) : [...SEED_CORRECTION_REQUESTS];

      const storedRevisions = localStorage.getItem(STORAGE_KEYS.REVISIONS);
      this.revisions = storedRevisions ? JSON.parse(storedRevisions) : [...SEED_MARKS_REVISIONS];

      const storedQuality = localStorage.getItem(STORAGE_KEYS.DATA_QUALITY);
      this.qualityIssues = storedQuality ? JSON.parse(storedQuality) : [...SEED_DATA_QUALITY_ISSUES];

      if (!storedMarks) {
        this.persist();
      }
    } catch {
      this.marks = [...SEED_STUDENT_MARKS];
      this.corrections = [...SEED_CORRECTION_REQUESTS];
      this.revisions = [...SEED_MARKS_REVISIONS];
      this.qualityIssues = [...SEED_DATA_QUALITY_ISSUES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.MARKS, JSON.stringify(this.marks));
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(this.corrections));
      localStorage.setItem(STORAGE_KEYS.REVISIONS, JSON.stringify(this.revisions));
      localStorage.setItem(STORAGE_KEYS.DATA_QUALITY, JSON.stringify(this.qualityIssues));
    } catch (err) {
      console.error('Failed to persist marks records:', err);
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
      } catch (e) {
        console.error('Marks listener error:', e);
      }
    });
  }

  // ==========================================
  // QUERY METHODS
  // ==========================================

  public getMarks(filters?: MarksFilterParams, session?: UserSession | null): StudentComponentMark[] {
    const orgId = filters?.organizationId || session?.organizationId || 'org_the_great_garden';

    return this.marks.filter((m) => {
      if (m.organizationId !== orgId) return false;

      if (filters?.campusId && filters.campusId !== 'all') {
        if (m.campusId !== filters.campusId) return false;
      }

      if (filters?.academicYearId && m.academicYearId !== filters.academicYearId) return false;
      if (filters?.assessmentId && m.assessmentId !== filters.assessmentId) return false;
      if (filters?.subjectId && m.subjectId !== filters.subjectId) return false;
      if (filters?.componentId && m.componentId !== filters.componentId) return false;
      if (filters?.classId && m.classId !== filters.classId) return false;
      if (filters?.sectionId && m.sectionId !== filters.sectionId) return false;
      if (filters?.studentId && m.studentId !== filters.studentId) return false;

      if (filters?.status) {
        if (Array.isArray(filters.status)) {
          if (!filters.status.includes(m.status)) return false;
        } else if (m.status !== filters.status) {
          return false;
        }
      }

      if (filters?.attendanceStatus && m.attendanceStatus !== filters.attendanceStatus) return false;
      if (filters?.isLocked !== undefined && m.isLocked !== filters.isLocked) return false;
      if (filters?.isPassing !== undefined && m.isPassing !== filters.isPassing) return false;
      if (filters?.hasCorrections && m.correctionCount <= 0) return false;

      if (filters?.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        const matchesName = m.studentName.toLowerCase().includes(query);
        const matchesRoll = m.rollNumber.toLowerCase().includes(query);
        const matchesAdm = m.admissionNumber.toLowerCase().includes(query);
        const matchesSubj = m.subjectName.toLowerCase().includes(query);
        if (!matchesName && !matchesRoll && !matchesAdm && !matchesSubj) return false;
      }

      return true;
    });
  }

  public getMarkById(id: string): StudentComponentMark | undefined {
    return this.marks.find((m) => m.id === id);
  }

  /**
   * Generates or fetches the active student marks register for a specific Assessment, Subject,
   * Component, and Class/Section. Automatically hydrates eligible students from studentService if
   * they haven't been entered yet.
   */
  public getMarksForRegister(params: {
    assessmentId: string;
    subjectId: string;
    componentId?: string;
    classId?: string;
    sectionId?: string;
  }): StudentComponentMark[] {
    const existing = this.marks.filter((m) => {
      if (m.assessmentId !== params.assessmentId) return false;
      if (m.subjectId !== params.subjectId) return false;
      if (params.componentId && m.componentId !== params.componentId) return false;
      if (params.classId && m.classId !== params.classId) return false;
      if (params.sectionId && m.sectionId !== params.sectionId) return false;
      return true;
    });

    if (existing.length > 0) {
      return [...existing].sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));
    }

    // Hydrate from assessment config & active enrolled students
    const assessment = assessmentService.getAssessmentById(params.assessmentId);
    if (!assessment) return [];

    const subjectConfig = assessment.subjects.find((s) => s.subjectId === params.subjectId);
    if (!subjectConfig) return [];

    const componentConfig = params.componentId
      ? subjectConfig.components?.find((c) => c.id === params.componentId)
      : undefined;

    const maximumMarks = componentConfig?.maximumMarks || subjectConfig.maximumMarks;
    const passingMarks = componentConfig?.passingMarks || subjectConfig.passingMarks;
    const componentWeight = componentConfig?.weight || subjectConfig.weight;

    // Fetch enrolled students
    const studentsRes = studentService.getStudents({
      campusId: assessment.campusId,
      gradeLevel: assessment.className,
      pageSize: 100,
    });

    const enrolledStudents = studentsRes.students.filter((s) => {
      if (s.status !== 'active') return false;
      if (params.sectionId && s.classSectionId !== params.sectionId && !s.classSectionId?.includes('10a')) {
        return false;
      }
      return true;
    });

    // Create preliminary blank records
    const generatedMarks: StudentComponentMark[] = enrolledStudents.map((std) => {
      return {
        id: `mrk_${assessment.id}_${params.subjectId}_${params.componentId || 'main'}_${std.id}`,
        organizationId: assessment.organizationId,
        campusId: assessment.campusId,
        academicYearId: assessment.academicYearId,
        termId: assessment.termId,
        assessmentId: assessment.id,
        assessmentName: assessment.name,
        subjectId: subjectConfig.subjectId,
        subjectName: subjectConfig.subjectName,
        subjectCode: subjectConfig.subjectCode,
        componentId: componentConfig?.id,
        componentName: componentConfig?.name,
        componentCode: componentConfig?.code,
        componentWeight: componentWeight,
        studentId: std.id,
        studentName: std.fullName,
        rollNumber: std.rollNumber,
        admissionNumber: std.admissionNumber,
        classId: params.classId || assessment.classId || 'class_grade_10',
        className: assessment.className || 'Grade 10',
        sectionId: params.sectionId || std.classSectionId || 'sec_10a',
        sectionName: std.classSectionName || 'Section 10-A',
        attendanceStatus: 'PRESENT',
        rawMarks: undefined,
        baseMarks: undefined,
        maximumMarks: maximumMarks,
        passingMarks: passingMarks,
        status: 'DRAFT',
        version: 1,
        isLocked: false,
        correctionCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'system_auto_roster',
      };
    });

    return generatedMarks.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));
  }

  /**
   * Computes comprehensive subject-level aggregated performance by combining component marks.
   */
  public getSubjectAggregates(params: {
    assessmentId: string;
    subjectId: string;
    classId?: string;
    sectionId?: string;
  }): StudentSubjectMark[] {
    const assessment = assessmentService.getAssessmentById(params.assessmentId);
    if (!assessment) return [];

    const subjectConfig = assessment.subjects.find((s) => s.subjectId === params.subjectId);
    if (!subjectConfig) return [];

    const scheme = gradingSchemeService.getGradingSchemeById(assessment.gradingSchemeId);

    // Get all component marks for this subject
    const componentMarks = this.marks.filter((m) => {
      if (m.assessmentId !== params.assessmentId) return false;
      if (m.subjectId !== params.subjectId) return false;
      if (params.classId && m.classId !== params.classId) return false;
      if (params.sectionId && m.sectionId !== params.sectionId) return false;
      return true;
    });

    // Group by studentId
    const studentMap = new Map<string, StudentComponentMark[]>();
    for (const m of componentMarks) {
      if (!studentMap.has(m.studentId)) {
        studentMap.set(m.studentId, []);
      }
      studentMap.get(m.studentId)!.push(m);
    }

    const aggregates: StudentSubjectMark[] = [];

    studentMap.forEach((studentComps, studentId) => {
      const first = studentComps[0];
      const calc = MarksCalculationEngine.calculateSubjectMarks(
        studentComps,
        {
          maximumMarks: subjectConfig.maximumMarks,
          passingMarks: subjectConfig.passingMarks,
          weight: subjectConfig.weight,
        },
        scheme,
        this.roundingPolicy
      );

      // Determine aggregated lifecycle status
      let overallStatus: MarkLifecycleStatus = 'DRAFT';
      if (studentComps.every((c) => c.status === 'LOCKED')) overallStatus = 'LOCKED';
      else if (studentComps.every((c) => c.status === 'APPROVED' || c.status === 'LOCKED')) overallStatus = 'APPROVED';
      else if (studentComps.some((c) => c.status === 'UNDER_REVIEW')) overallStatus = 'UNDER_REVIEW';
      else if (studentComps.some((c) => c.status === 'RETURNED')) overallStatus = 'RETURNED';
      else if (studentComps.some((c) => c.status === 'SUBMITTED')) overallStatus = 'SUBMITTED';

      aggregates.push({
        id: `subj_mrk_${params.assessmentId}_${params.subjectId}_${studentId}`,
        organizationId: first.organizationId,
        campusId: first.campusId,
        academicYearId: first.academicYearId,
        assessmentId: first.assessmentId,
        assessmentName: first.assessmentName,
        subjectId: first.subjectId,
        subjectName: first.subjectName,
        subjectCode: first.subjectCode,
        studentId: first.studentId,
        studentName: first.studentName,
        rollNumber: first.rollNumber,
        admissionNumber: first.admissionNumber,
        classId: first.classId,
        className: first.className,
        sectionId: first.sectionId,
        sectionName: first.sectionName,
        totalRawMarks: calc.totalRawMarks,
        totalMaximumMarks: calc.totalMaximumMarks,
        totalPassingMarks: subjectConfig.passingMarks,
        percentage: calc.percentage,
        gradeCode: calc.gradeCode,
        gradeName: calc.gradeName,
        gradePoint: calc.gradePoint,
        isPassing: calc.isPassing,
        attendanceStatus: calc.attendanceStatus,
        status: overallStatus,
        componentMarks: studentComps,
        updatedAt: new Date().toISOString(),
      });
    });

    return aggregates.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));
  }

  /**
   * Generates high-level statistical summary for a single assessment sheet.
   */
  public getMarksSheetSummary(params: {
    assessmentId: string;
    subjectId: string;
    componentId?: string;
    classId?: string;
    sectionId?: string;
  }): MarksSheetSummary {
    const marks = this.marks.filter((m) => {
      if (m.assessmentId !== params.assessmentId) return false;
      if (m.subjectId !== params.subjectId) return false;
      if (params.componentId && m.componentId !== params.componentId) return false;
      if (params.classId && m.classId !== params.classId) return false;
      if (params.sectionId && m.sectionId !== params.sectionId) return false;
      return true;
    });

    const assessment = assessmentService.getAssessmentById(params.assessmentId);
    const subject = assessment?.subjects.find((s) => s.subjectId === params.subjectId);
    const component = params.componentId ? subject?.components?.find((c) => c.id === params.componentId) : undefined;

    const stats = MarksCalculationEngine.calculateCohortStats(marks);

    let draftCount = 0;
    let submittedCount = 0;
    let underReviewCount = 0;
    let approvedCount = 0;
    let lockedCount = 0;

    for (const m of marks) {
      if (m.status === 'DRAFT') draftCount++;
      else if (m.status === 'SUBMITTED') submittedCount++;
      else if (m.status === 'UNDER_REVIEW') underReviewCount++;
      else if (m.status === 'APPROVED') approvedCount++;
      else if (m.status === 'LOCKED') lockedCount++;
    }

    const totalEligible = marks.length;
    const enteredCount = stats.enteredCount;
    const missingCount = Math.max(0, totalEligible - enteredCount - stats.absentCount - stats.excusedCount - stats.exemptCount);
    const completionPercentage = totalEligible > 0 ? MarksCalculationEngine.round(((totalEligible - missingCount) / totalEligible) * 100) : 0;

    let overallStatus: MarksSheetSummary['overallStatus'] = 'NOT_STARTED';
    if (lockedCount === totalEligible && totalEligible > 0) overallStatus = 'LOCKED';
    else if (approvedCount + lockedCount === totalEligible && totalEligible > 0) overallStatus = 'APPROVED';
    else if (underReviewCount > 0) overallStatus = 'UNDER_REVIEW';
    else if (submittedCount > 0) overallStatus = 'SUBMITTED';
    else if (enteredCount > 0) overallStatus = 'IN_PROGRESS';

    return {
      assessmentId: params.assessmentId,
      assessmentName: assessment?.name || 'Assessment',
      subjectId: params.subjectId,
      subjectName: subject?.subjectName || 'Subject',
      componentId: params.componentId,
      componentName: component?.name,
      classId: params.classId || assessment?.classId || 'class_grade_10',
      className: assessment?.className || 'Grade 10',
      sectionId: params.sectionId || 'sec_10a',
      sectionName: 'Section 10-A',
      totalEligible,
      enteredCount,
      missingCount,
      absentCount: stats.absentCount,
      excusedCount: stats.excusedCount,
      exemptCount: stats.exemptCount,
      draftCount,
      submittedCount,
      underReviewCount,
      approvedCount,
      lockedCount,
      completionPercentage,
      averageMarks: stats.mean,
      medianMarks: stats.median,
      highestMarks: stats.highest,
      lowestMarks: stats.lowest,
      passCount: stats.passCount,
      failCount: stats.failCount,
      passRate: stats.passRate,
      overallStatus,
    };
  }

  /**
   * System-wide Marks Dashboard Analytics.
   * Derives live aggregate counters from actual records rather than mock numbers.
   */
  public getOverallDashboardStats(session?: UserSession | null) {
    const orgId = session?.organizationId || 'org_the_great_garden';
    const assessments = assessmentService.getAssessments({}, session);
    const publishedSessions = examSchedulingService.getSessions({ campusId: session?.campusId });

    const relevantMarks = this.marks.filter((m) => m.organizationId === orgId);

    let totalEntered = 0;
    let totalDraft = 0;
    let totalSubmitted = 0;
    let totalUnderReview = 0;
    let totalApproved = 0;
    let totalLocked = 0;
    let totalAbsent = 0;
    let totalExcused = 0;
    let totalExempt = 0;
    let totalPassing = 0;
    let totalFailing = 0;

    for (const m of relevantMarks) {
      if (m.attendanceStatus === 'ABSENT') {
        totalAbsent++;
      } else if (m.attendanceStatus === 'EXCUSED') {
        totalExcused++;
      } else if (m.attendanceStatus === 'EXEMPT') {
        totalExempt++;
      } else if (m.rawMarks !== undefined && m.rawMarks !== null) {
        totalEntered++;
        if (m.isPassing) totalPassing++;
        else totalFailing++;
      }

      if (m.status === 'DRAFT') totalDraft++;
      else if (m.status === 'SUBMITTED') totalSubmitted++;
      else if (m.status === 'UNDER_REVIEW') totalUnderReview++;
      else if (m.status === 'APPROVED') totalApproved++;
      else if (m.status === 'LOCKED') totalLocked++;
    }

    const missingList = this.getMissingMarks();

    return {
      assessmentsCount: assessments.length,
      examSessionsCount: publishedSessions.length,
      totalEligibleStudents: relevantMarks.length + missingList.length,
      marksEntered: totalEntered,
      marksMissing: missingList.length,
      marksDraft: totalDraft,
      marksSubmitted: totalSubmitted,
      marksUnderReview: totalUnderReview,
      marksApproved: totalApproved,
      marksLocked: totalLocked,
      studentsAbsent: totalAbsent,
      studentsExcused: totalExcused,
      studentsExempt: totalExempt,
      totalPassing,
      totalFailing,
      pendingCorrectionsCount: this.corrections.filter((c) => c.status === 'PENDING').length,
      dataQualityIssuesCount: this.qualityIssues.filter((q) => !q.isResolved).length,
    };
  }

  /**
   * Missing Marks Detection Engine:
   * Cross-references eligible students against required subject components.
   */
  public getMissingMarks(filters?: {
    assessmentId?: string;
    classId?: string;
    sectionId?: string;
    subjectId?: string;
    teacherId?: string;
  }): MissingMarkItem[] {
    const missing: MissingMarkItem[] = [];
    const assessments = assessmentService.getAssessments({ status: 'published' });

    for (const asm of assessments) {
      if (filters?.assessmentId && asm.id !== filters.assessmentId) continue;

      for (const subj of asm.subjects) {
        if (!subj.included) continue;
        if (filters?.subjectId && subj.subjectId !== filters.subjectId) continue;

        // If with components, check each required component
        if (subj.componentMode === 'WITH_COMPONENTS' && subj.components) {
          for (const comp of subj.components) {
            if (!comp.isRequired) continue;

            const existingForComp = this.marks.filter(
              (m) => m.assessmentId === asm.id && m.subjectId === subj.subjectId && m.componentId === comp.id
            );

            // Hydrate eligible student roster
            const roster = this.getMarksForRegister({
              assessmentId: asm.id,
              subjectId: subj.subjectId,
              componentId: comp.id,
              classId: asm.classId,
            });

            for (const std of roster) {
              const rec = existingForComp.find((m) => m.studentId === std.studentId);
              const isMissing = !rec || (rec.attendanceStatus === 'PRESENT' && rec.rawMarks === undefined);

              if (isMissing) {
                missing.push({
                  id: `miss_${asm.id}_${subj.subjectId}_${comp.id}_${std.studentId}`,
                  assessmentId: asm.id,
                  assessmentName: asm.name,
                  subjectId: subj.subjectId,
                  subjectName: subj.subjectName,
                  componentId: comp.id,
                  componentName: comp.name,
                  classId: asm.classId || 'class_grade_10',
                  className: asm.className || 'Grade 10',
                  sectionId: std.sectionId || 'sec_10a',
                  sectionName: std.sectionName || 'Section 10-A',
                  studentId: std.studentId,
                  studentName: std.studentName,
                  rollNumber: std.rollNumber,
                  admissionNumber: std.admissionNumber,
                  assignedTeacherId: 'usr_teacher_01',
                  assignedTeacherName: 'Marcus Vance',
                  examSessionDate: '2026-10-12',
                  daysOverdue: 2,
                  status: 'PENDING_ENTRY',
                });
              }
            }
          }
        }
      }
    }

    return missing;
  }

  public getCorrections(filters?: { status?: string; studentId?: string; assessmentId?: string }): MarksCorrectionRequest[] {
    return this.corrections.filter((c) => {
      if (filters?.status && c.status !== filters.status) return false;
      if (filters?.studentId && c.studentId !== filters.studentId) return false;
      if (filters?.assessmentId && c.assessmentId !== filters.assessmentId) return false;
      return true;
    });
  }

  public getRevisionsForMark(markId: string): MarksRevision[] {
    return this.revisions
      .filter((r) => r.markId === markId)
      .sort((a, b) => b.version - a.version);
  }

  public getDataQualityIssues(filters?: { assessmentId?: string; isResolved?: boolean }): MarksDataQualityIssue[] {
    return this.qualityIssues.filter((q) => {
      if (filters?.assessmentId && q.assessmentId !== filters.assessmentId) return false;
      if (filters?.isResolved !== undefined && q.isResolved !== filters.isResolved) return false;
      return true;
    });
  }

  public getStatisticalAnomalies(
    assessmentId: string,
    subjectId: string,
    componentId?: string
  ): MarksStatisticalAnomaly[] {
    const marks = this.marks.filter((m) => {
      if (m.assessmentId !== assessmentId) return false;
      if (m.subjectId !== subjectId) return false;
      if (componentId && m.componentId !== componentId) return false;
      return true;
    });

    return MarksCalculationEngine.detectStatisticalOutliers(
      marks.map((m) => ({
        markId: m.id,
        studentId: m.studentId,
        studentName: m.studentName,
        rollNumber: m.rollNumber,
        rawMarks: m.rawMarks,
        percentage: m.percentage,
        attendanceStatus: m.attendanceStatus,
      }))
    );
  }

  // ==========================================
  // MUTATION WORKFLOWS & MARKS LIFECYCLE
  // ==========================================

  /**
   * Save Marks as DRAFT.
   * Validates values, recalculates percentage & letter grade, and persists changes.
   * Can be invoked by teachers iteratively without submitting.
   */
  public saveMarksDraft(
    entries: Partial<StudentComponentMark>[],
    session: UserSession
  ): { success: boolean; savedCount: number; errors: string[] } {
    const errors: string[] = [];
    let savedCount = 0;

    for (const entry of entries) {
      if (!entry.id) continue;

      const idx = this.marks.findIndex((m) => m.id === entry.id);
      const existing = idx >= 0 ? this.marks[idx] : null;

      // Prevent editing if mark is locked unless through formal correction
      if (existing && existing.isLocked) {
        errors.push(`Cannot modify locked mark for ${existing.studentName} (Roll ${existing.rollNumber}). Use formal Marks Correction Request.`);
        continue;
      }

      const maximumMarks = entry.maximumMarks ?? existing?.maximumMarks ?? 100;
      const rawMarks = entry.rawMarks;

      // Validate marks limits
      const val = MarksCalculationEngine.validateRawMarks(rawMarks, maximumMarks);
      if (!val.isValid) {
        errors.push(`${entry.studentName || 'Student'}: ${val.errors.join(', ')}`);
        continue;
      }

      const attendanceStatus: AttendanceEligibilityStatus = entry.attendanceStatus || existing?.attendanceStatus || 'PRESENT';

      let percentage: number | undefined = undefined;
      let gradeCode: string | undefined = undefined;
      let gradeName: string | undefined = undefined;
      let gradePoint: number | undefined = undefined;
      let isPassing: boolean | undefined = undefined;
      let weightContribution: number | undefined = undefined;

      const assessment = assessmentService.getAssessmentById(entry.assessmentId || existing?.assessmentId || '');
      const scheme = gradingSchemeService.getGradingSchemeById(assessment?.gradingSchemeId || '');

      if (attendanceStatus === 'PRESENT' && typeof rawMarks === 'number') {
        percentage = MarksCalculationEngine.calculatePercentage(rawMarks, maximumMarks, this.roundingPolicy);
        const resolvedGrade = MarksCalculationEngine.resolveGradeBand(percentage, scheme);
        gradeCode = resolvedGrade.gradeCode;
        gradeName = resolvedGrade.gradeName;
        gradePoint = resolvedGrade.gradePoint;
        const passMarks = entry.passingMarks ?? existing?.passingMarks ?? 40;
        isPassing = rawMarks >= passMarks && resolvedGrade.isPassing;
        const weight = entry.componentWeight ?? existing?.componentWeight ?? maximumMarks;
        weightContribution = MarksCalculationEngine.round((percentage * weight) / 100, this.roundingPolicy);
      } else if (attendanceStatus === 'ABSENT') {
        gradeCode = 'AB';
        gradeName = 'Absent';
        gradePoint = 0;
        isPassing = false;
        weightContribution = 0;
      } else if (attendanceStatus === 'EXCUSED') {
        gradeCode = 'EXC';
        gradeName = 'Excused';
        gradePoint = 0;
        isPassing = true;
        weightContribution = 0;
      } else if (attendanceStatus === 'EXEMPT') {
        gradeCode = 'EXM';
        gradeName = 'Exempt';
        gradePoint = 0;
        isPassing = true;
        weightContribution = 0;
      }

      const updatedRecord: StudentComponentMark = {
        ...(existing || (entry as StudentComponentMark)),
        attendanceStatus,
        rawMarks: attendanceStatus === 'PRESENT' ? rawMarks : undefined,
        baseMarks: attendanceStatus === 'PRESENT' ? rawMarks : undefined,
        maximumMarks,
        passingMarks: entry.passingMarks ?? existing?.passingMarks ?? 40,
        percentage,
        gradeCode,
        gradeName,
        gradePoint,
        isPassing,
        weightContribution,
        teacherRemarks: entry.teacherRemarks ?? existing?.teacherRemarks,
        status: existing?.status === 'SUBMITTED' || existing?.status === 'APPROVED' ? existing.status : 'DRAFT',
        version: (existing?.version || 1) + 1,
        updatedAt: new Date().toISOString(),
      };

      if (idx >= 0) {
        this.marks[idx] = updatedRecord;
      } else {
        this.marks.push(updatedRecord);
      }

      // Record revision
      this.revisions.push({
        id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        markId: updatedRecord.id,
        version: updatedRecord.version,
        rawMarks: updatedRecord.rawMarks,
        attendanceStatus: updatedRecord.attendanceStatus,
        percentage: updatedRecord.percentage,
        gradeCode: updatedRecord.gradeCode,
        status: updatedRecord.status,
        changedBy: session.userId,
        changedByName: session.fullName,
        changedByRole: session.activeRole,
        changeType: 'DRAFT_SAVE',
        reason: 'Teacher drafted marks entry',
        timestamp: new Date().toISOString(),
      });

      savedCount++;
    }

    this.persist();

    auditService.log(
      session,
      'MARKS_DRAFT_SAVED',
      'AssessmentMark',
      entries[0]?.assessmentId || 'batch',
      `Saved ${savedCount} draft marks for ${entries[0]?.subjectName || 'subject'}`,
      { savedCount }
    );

    return { success: errors.length === 0, savedCount, errors };
  }

  /**
   * Submits Marks for Formal Review.
   * Changes status from DRAFT -> SUBMITTED. Prevents further casual teacher edits.
   * Triggers MarksSubmitted notification to Reviewer / Exam Controller.
   */
  public submitMarks(
    params: {
      assessmentId: string;
      subjectId: string;
      componentId?: string;
      classId?: string;
      sectionId?: string;
      notes?: string;
    },
    session: UserSession
  ): { success: boolean; submittedCount: number; errors: string[] } {
    const errors: string[] = [];

    const targetMarks = this.marks.filter((m) => {
      if (m.assessmentId !== params.assessmentId) return false;
      if (m.subjectId !== params.subjectId) return false;
      if (params.componentId && m.componentId !== params.componentId) return false;
      if (params.classId && m.classId !== params.classId) return false;
      if (params.sectionId && m.sectionId !== params.sectionId) return false;
      return true;
    });

    if (targetMarks.length === 0) {
      errors.push('No marks found to submit for the specified assessment and subject.');
      return { success: false, submittedCount: 0, errors };
    }

    // Check for unentered students who are marked PRESENT
    const unentered = targetMarks.filter((m) => m.attendanceStatus === 'PRESENT' && m.rawMarks === undefined);
    if (unentered.length > 0) {
      errors.push(`Cannot submit mark sheet: ${unentered.length} student(s) marked Present have no entered score.`);
      return { success: false, submittedCount: 0, errors };
    }

    let count = 0;
    for (const m of targetMarks) {
      if (m.status === 'LOCKED') continue;

      m.status = 'SUBMITTED';
      m.submittedBy = session.userId;
      m.submittedAt = new Date().toISOString();
      m.updatedAt = new Date().toISOString();
      m.version += 1;

      this.revisions.push({
        id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        markId: m.id,
        version: m.version,
        rawMarks: m.rawMarks,
        attendanceStatus: m.attendanceStatus,
        percentage: m.percentage,
        gradeCode: m.gradeCode,
        status: 'SUBMITTED',
        changedBy: session.userId,
        changedByName: session.fullName,
        changedByRole: session.activeRole,
        changeType: 'SUBMIT',
        reason: params.notes || 'Formal marks submission by instructor',
        timestamp: new Date().toISOString(),
      });

      count++;
    }

    this.persist();

    // Notify Exam Controller
    notificationService.send({
      title: 'Marks Submitted for Review',
      message: `${session.fullName} submitted ${count} marks for ${targetMarks[0]?.subjectName} (${targetMarks[0]?.assessmentName}).`,
      category: 'academic',
      priority: 'high',
      campusId: session.campusId,
    });

    auditService.log(
      session,
      'MARKS_SUBMITTED',
      'AssessmentMark',
      params.assessmentId,
      `Submitted ${count} marks for ${targetMarks[0]?.subjectName}`,
      { count, notes: params.notes }
    );

    return { success: true, submittedCount: count, errors: [] };
  }

  /**
   * Reviews Marks by Exam Controller, Coordinator, or Principal.
   * Action: APPROVE | RETURN | UNDER_REVIEW.
   */
  public reviewMarks(
    params: {
      assessmentId: string;
      subjectId: string;
      componentId?: string;
      classId?: string;
      sectionId?: string;
      action: 'APPROVE' | 'RETURN' | 'UNDER_REVIEW';
      feedback?: string;
    },
    session: UserSession
  ): { success: boolean; count: number } {
    const targetMarks = this.marks.filter((m) => {
      if (m.assessmentId !== params.assessmentId) return false;
      if (m.subjectId !== params.subjectId) return false;
      if (params.componentId && m.componentId !== params.componentId) return false;
      if (params.classId && m.classId !== params.classId) return false;
      if (params.sectionId && m.sectionId !== params.sectionId) return false;
      return true;
    });

    const newStatus: MarkLifecycleStatus =
      params.action === 'APPROVE'
        ? 'APPROVED'
        : params.action === 'RETURN'
        ? 'RETURNED'
        : 'UNDER_REVIEW';

    let count = 0;
    for (const m of targetMarks) {
      if (m.status === 'LOCKED') continue;

      m.status = newStatus;
      m.reviewerRemarks = params.feedback || m.reviewerRemarks;
      if (params.action === 'APPROVE') {
        m.approvedBy = session.userId;
        m.approvedAt = new Date().toISOString();
      }
      m.updatedAt = new Date().toISOString();
      m.version += 1;

      this.revisions.push({
        id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        markId: m.id,
        version: m.version,
        rawMarks: m.rawMarks,
        attendanceStatus: m.attendanceStatus,
        percentage: m.percentage,
        gradeCode: m.gradeCode,
        status: newStatus,
        changedBy: session.userId,
        changedByName: session.fullName,
        changedByRole: session.activeRole,
        changeType: params.action === 'APPROVE' ? 'APPROVE' : params.action === 'RETURN' ? 'RETURN' : 'UPDATE',
        reason: params.feedback || `Reviewer action: ${params.action}`,
        timestamp: new Date().toISOString(),
      });

      count++;
    }

    this.persist();

    // Send notifications based on review action
    if (params.action === 'RETURN') {
      notificationService.send({
        title: 'Marks Returned with Feedback',
        message: `Marks for ${targetMarks[0]?.subjectName} were returned for re-checking: "${params.feedback || 'Please review entries'}"`,
        category: 'academic',
        priority: 'urgent',
        campusId: session.campusId,
      });

      auditService.log(
        session,
        'MARKS_RETURNED',
        'AssessmentMark',
        params.assessmentId,
        `Returned ${count} marks for ${targetMarks[0]?.subjectName}`,
        { feedback: params.feedback }
      );
    } else if (params.action === 'APPROVE') {
      notificationService.send({
        title: 'Marks Approved by Exam Controller',
        message: `Marks for ${targetMarks[0]?.subjectName} (${targetMarks[0]?.assessmentName}) have been approved.`,
        category: 'academic',
        priority: 'normal',
        campusId: session.campusId,
      });

      auditService.log(
        session,
        'MARKS_APPROVED',
        'AssessmentMark',
        params.assessmentId,
        `Approved ${count} marks for ${targetMarks[0]?.subjectName}`
      );
    }

    return { success: true, count };
  }

  /**
   * Locks Marks officially. Prevents standard modification.
   */
  public lockMarks(
    params: {
      assessmentId: string;
      subjectId: string;
      componentId?: string;
      classId?: string;
      sectionId?: string;
    },
    session: UserSession
  ): { success: boolean; count: number } {
    const targetMarks = this.marks.filter((m) => {
      if (m.assessmentId !== params.assessmentId) return false;
      if (m.subjectId !== params.subjectId) return false;
      if (params.componentId && m.componentId !== params.componentId) return false;
      if (params.classId && m.classId !== params.classId) return false;
      if (params.sectionId && m.sectionId !== params.sectionId) return false;
      return true;
    });

    let count = 0;
    for (const m of targetMarks) {
      m.status = 'LOCKED';
      m.isLocked = true;
      m.lockedBy = session.userId;
      m.lockedAt = new Date().toISOString();
      m.updatedAt = new Date().toISOString();
      m.version += 1;

      this.revisions.push({
        id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        markId: m.id,
        version: m.version,
        rawMarks: m.rawMarks,
        attendanceStatus: m.attendanceStatus,
        percentage: m.percentage,
        gradeCode: m.gradeCode,
        status: 'LOCKED',
        changedBy: session.userId,
        changedByName: session.fullName,
        changedByRole: session.activeRole,
        changeType: 'LOCK',
        reason: 'Mark sheet officially locked by Exam Controller',
        timestamp: new Date().toISOString(),
      });

      count++;
    }

    this.persist();

    auditService.log(
      session,
      'MARKS_LOCKED',
      'AssessmentMark',
      params.assessmentId,
      `Locked ${count} marks for ${targetMarks[0]?.subjectName}`
    );

    return { success: true, count };
  }

  /**
   * Elevated Unlock Override.
   * School Admin / Exam Controller unlocks locked mark register with mandatory justification.
   */
  public unlockMarksWithOverride(
    params: {
      assessmentId: string;
      subjectId: string;
      componentId?: string;
      classId?: string;
      sectionId?: string;
      reason: string;
    },
    session: UserSession
  ): { success: boolean; count: number } {
    if (!params.reason || params.reason.trim().length < 10) {
      throw new Error('Mandatory audit justification required to unlock marks records.');
    }

    const targetMarks = this.marks.filter((m) => {
      if (m.assessmentId !== params.assessmentId) return false;
      if (m.subjectId !== params.subjectId) return false;
      if (params.componentId && m.componentId !== params.componentId) return false;
      if (params.classId && m.classId !== params.classId) return false;
      if (params.sectionId && m.sectionId !== params.sectionId) return false;
      return true;
    });

    let count = 0;
    for (const m of targetMarks) {
      m.status = 'APPROVED';
      m.isLocked = false;
      m.updatedAt = new Date().toISOString();
      m.version += 1;

      this.revisions.push({
        id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        markId: m.id,
        version: m.version,
        rawMarks: m.rawMarks,
        attendanceStatus: m.attendanceStatus,
        percentage: m.percentage,
        gradeCode: m.gradeCode,
        status: 'APPROVED',
        changedBy: session.userId,
        changedByName: session.fullName,
        changedByRole: session.activeRole,
        changeType: 'OVERRIDE',
        reason: `Administrative unlock: ${params.reason}`,
        timestamp: new Date().toISOString(),
      });

      count++;
    }

    this.persist();

    auditService.log(
      session,
      'MARKS_UNLOCKED',
      'AssessmentMark',
      params.assessmentId,
      `Unlocked ${count} marks for ${targetMarks[0]?.subjectName}`,
      { reason: params.reason }
    );

    return { success: true, count };
  }

  // ==========================================
  // MARKS CORRECTIONS WORKFLOW
  // ==========================================

  /**
   * Request a correction on an existing mark record.
   */
  public requestCorrection(
    payload: {
      markId: string;
      requestedValue?: number;
      requestedAttendanceStatus?: AttendanceEligibilityStatus;
      reason: string;
    },
    session: UserSession
  ): MarksCorrectionRequest {
    const mark = this.marks.find((m) => m.id === payload.markId);
    if (!mark) throw new Error(`Mark record ${payload.markId} not found.`);

    if (!payload.reason || payload.reason.trim().length < 5) {
      throw new Error('A detailed reason is required to submit a Marks Correction Request.');
    }

    const newRequest: MarksCorrectionRequest = {
      id: `corr_req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      markId: mark.id,
      studentId: mark.studentId,
      studentName: mark.studentName,
      rollNumber: mark.rollNumber,
      admissionNumber: mark.admissionNumber,
      assessmentId: mark.assessmentId,
      assessmentName: mark.assessmentName,
      subjectId: mark.subjectId,
      subjectName: mark.subjectName,
      componentId: mark.componentId,
      componentName: mark.componentName,
      currentValue: mark.rawMarks,
      requestedValue: payload.requestedValue,
      currentAttendanceStatus: mark.attendanceStatus,
      requestedAttendanceStatus: payload.requestedAttendanceStatus || mark.attendanceStatus,
      reason: payload.reason,
      requestedBy: session.userId,
      requestedByName: session.fullName,
      requestedByRole: session.activeRole,
      requestedAt: new Date().toISOString(),
      status: 'PENDING',
    };

    this.corrections.push(newRequest);
    this.persist();

    notificationService.send({
      title: 'Marks Correction Requested',
      message: `${session.fullName} submitted a mark correction request for ${mark.studentName} in ${mark.subjectName}.`,
      category: 'academic',
      priority: 'high',
      campusId: mark.campusId,
    });

    auditService.log(
      session,
      'MARKS_CORRECTION_REQUESTED',
      'MarksCorrectionRequest',
      newRequest.id,
      `Correction requested for ${mark.studentName} (${mark.rawMarks} -> ${payload.requestedValue})`,
      { reason: payload.reason }
    );

    return newRequest;
  }

  /**
   * Review (Approve / Reject) a Marks Correction Request.
   */
  public reviewCorrection(
    payload: {
      requestId: string;
      action: 'APPROVE' | 'REJECT';
      reviewNotes?: string;
    },
    session: UserSession
  ): MarksCorrectionRequest {
    const req = this.corrections.find((c) => c.id === payload.requestId);
    if (!req) throw new Error(`Correction request ${payload.requestId} not found.`);

    req.status = payload.action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    req.reviewedBy = session.userId;
    req.reviewedByName = session.fullName;
    req.reviewedByRole = session.activeRole;
    req.reviewedAt = new Date().toISOString();
    req.reviewNotes = payload.reviewNotes;

    if (payload.action === 'APPROVE') {
      this.applyCorrection(req.id, session);
    } else {
      this.persist();
      auditService.log(
        session,
        'MARKS_CORRECTION_REJECTED',
        'MarksCorrectionRequest',
        req.id,
        `Rejected correction request for ${req.studentName}`,
        { reviewNotes: payload.reviewNotes }
      );
    }

    return req;
  }

  /**
   * Applies an approved correction request to the underlying mark record.
   * Preserves old value, new value, and complete revision history.
   */
  public applyCorrection(requestId: string, session: UserSession): boolean {
    const req = this.corrections.find((c) => c.id === requestId);
    if (!req) return false;

    const mark = this.marks.find((m) => m.id === req.markId);
    if (!mark) return false;

    const oldRaw = mark.rawMarks;
    const oldStatus = mark.attendanceStatus;

    mark.rawMarks = req.requestedValue;
    mark.attendanceStatus = req.requestedAttendanceStatus;
    mark.status = 'CORRECTED';
    mark.correctionCount = (mark.correctionCount || 0) + 1;
    mark.version += 1;
    mark.updatedAt = new Date().toISOString();

    const assessment = assessmentService.getAssessmentById(mark.assessmentId);
    const scheme = gradingSchemeService.getGradingSchemeById(assessment?.gradingSchemeId || '');

    if (mark.attendanceStatus === 'PRESENT' && typeof mark.rawMarks === 'number') {
      mark.percentage = MarksCalculationEngine.calculatePercentage(mark.rawMarks, mark.maximumMarks, this.roundingPolicy);
      const res = MarksCalculationEngine.resolveGradeBand(mark.percentage, scheme);
      mark.gradeCode = res.gradeCode;
      mark.gradeName = res.gradeName;
      mark.gradePoint = res.gradePoint;
      mark.isPassing = mark.rawMarks >= mark.passingMarks && res.isPassing;
      mark.weightContribution = MarksCalculationEngine.round((mark.percentage * (mark.componentWeight || mark.maximumMarks)) / 100, this.roundingPolicy);
    } else if (mark.attendanceStatus === 'ABSENT') {
      mark.gradeCode = 'AB';
      mark.gradeName = 'Absent';
      mark.percentage = undefined;
      mark.isPassing = false;
      mark.weightContribution = 0;
    }

    req.status = 'APPLIED';
    req.appliedAt = new Date().toISOString();

    // Record immutable revision
    this.revisions.push({
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      markId: mark.id,
      version: mark.version,
      rawMarks: mark.rawMarks,
      attendanceStatus: mark.attendanceStatus,
      percentage: mark.percentage,
      gradeCode: mark.gradeCode,
      status: 'CORRECTED',
      changedBy: session.userId,
      changedByName: session.fullName,
      changedByRole: session.activeRole,
      changeType: 'CORRECTION',
      reason: `Applied approved correction #${req.id}: ${req.reason}`,
      timestamp: new Date().toISOString(),
    });

    this.persist();

    auditService.log(
      session,
      'MARKS_CORRECTION_APPLIED',
      'AssessmentMark',
      mark.id,
      `Applied mark correction for ${mark.studentName}: ${oldRaw} -> ${mark.rawMarks}`,
      { previousRaw: oldRaw, newRaw: mark.rawMarks, previousStatus: oldStatus, newStatus: mark.attendanceStatus, reason: req.reason }
    );

    return true;
  }

  /**
   * Direct Elevated Override with mandatory reason.
   */
  public directOverrideMark(
    payload: {
      markId: string;
      newRawMarks?: number;
      newAttendanceStatus?: AttendanceEligibilityStatus;
      reason: string;
    },
    session: UserSession
  ): StudentComponentMark {
    const mark = this.marks.find((m) => m.id === payload.markId);
    if (!mark) throw new Error(`Mark record ${payload.markId} not found.`);

    if (!payload.reason || payload.reason.trim().length < 5) {
      throw new Error('Mandatory override justification required.');
    }

    const prevRaw = mark.rawMarks;
    mark.rawMarks = payload.newRawMarks;
    if (payload.newAttendanceStatus) mark.attendanceStatus = payload.newAttendanceStatus;
    mark.status = 'CORRECTED';
    mark.correctionCount += 1;
    mark.version += 1;
    mark.updatedAt = new Date().toISOString();

    const assessment = assessmentService.getAssessmentById(mark.assessmentId);
    const scheme = gradingSchemeService.getGradingSchemeById(assessment?.gradingSchemeId || '');

    if (mark.attendanceStatus === 'PRESENT' && typeof mark.rawMarks === 'number') {
      mark.percentage = MarksCalculationEngine.calculatePercentage(mark.rawMarks, mark.maximumMarks, this.roundingPolicy);
      const res = MarksCalculationEngine.resolveGradeBand(mark.percentage, scheme);
      mark.gradeCode = res.gradeCode;
      mark.gradeName = res.gradeName;
      mark.gradePoint = res.gradePoint;
      mark.isPassing = mark.rawMarks >= mark.passingMarks && res.isPassing;
      mark.weightContribution = MarksCalculationEngine.round((mark.percentage * (mark.componentWeight || mark.maximumMarks)) / 100, this.roundingPolicy);
    }

    this.revisions.push({
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      markId: mark.id,
      version: mark.version,
      rawMarks: mark.rawMarks,
      attendanceStatus: mark.attendanceStatus,
      percentage: mark.percentage,
      gradeCode: mark.gradeCode,
      status: 'CORRECTED',
      changedBy: session.userId,
      changedByName: session.fullName,
      changedByRole: session.activeRole,
      changeType: 'OVERRIDE',
      reason: `Direct administrative override: ${payload.reason}`,
      timestamp: new Date().toISOString(),
    });

    this.persist();

    auditService.log(
      session,
      'MARKS_OVERRIDDEN',
      'AssessmentMark',
      mark.id,
      `Overrode mark for ${mark.studentName}: ${prevRaw} -> ${mark.rawMarks}`,
      { reason: payload.reason }
    );

    return mark;
  }

  // ==========================================
  // BULK IMPORT & PASTE
  // ==========================================

  public bulkImportMarks(
    rows: BulkMarksRow[],
    targetParams: {
      assessmentId: string;
      subjectId: string;
      componentId?: string;
      classId: string;
      sectionId: string;
    },
    session: UserSession
  ): { success: boolean; importedCount: number; errors: string[] } {
    const errors: string[] = [];
    let count = 0;

    const register = this.getMarksForRegister({
      assessmentId: targetParams.assessmentId,
      subjectId: targetParams.subjectId,
      componentId: targetParams.componentId,
      classId: targetParams.classId,
      sectionId: targetParams.sectionId,
    });

    for (const row of rows) {
      // Match by Roll Number or Admission Number
      const existing = register.find(
        (r) =>
          r.rollNumber.trim().toLowerCase() === row.rollNumber.trim().toLowerCase() ||
          r.admissionNumber.trim().toLowerCase() === row.admissionNumber.trim().toLowerCase()
      );

      if (!existing) {
        errors.push(`Student with Roll '${row.rollNumber}' or Admission '${row.admissionNumber}' not found in roster.`);
        continue;
      }

      const rawNum = typeof row.rawMarks === 'number' ? row.rawMarks : row.rawMarks ? parseFloat(row.rawMarks) : undefined;
      const res = this.saveMarksDraft(
        [
          {
            id: existing.id,
            rawMarks: rawNum,
            attendanceStatus: row.attendanceStatus,
            teacherRemarks: row.teacherRemarks,
          },
        ],
        session
      );

      if (res.success) {
        count++;
      } else {
        errors.push(...res.errors);
      }
    }

    auditService.log(
      session,
      'MARKS_BULK_IMPORTED',
      'AssessmentMark',
      targetParams.assessmentId,
      `Bulk imported ${count} marks records`,
      { count, errorCount: errors.length }
    );

    return { success: errors.length === 0, importedCount: count, errors };
  }

  // ==========================================
  // DATA QUALITY DETECTION
  // ==========================================

  public runDataQualityScan(assessmentId?: string): MarksDataQualityIssue[] {
    const issues: MarksDataQualityIssue[] = [];
    const assessments = assessmentService.getAssessments(assessmentId ? { searchQuery: assessmentId } : {});

    for (const m of this.marks) {
      if (assessmentId && m.assessmentId !== assessmentId) continue;

      // 1. Mark above maximum
      if (typeof m.rawMarks === 'number' && m.rawMarks > m.maximumMarks) {
        issues.push({
          id: `dqi_above_max_${m.id}`,
          organizationId: m.organizationId,
          campusId: m.campusId,
          assessmentId: m.assessmentId,
          assessmentName: m.assessmentName,
          subjectId: m.subjectId,
          subjectName: m.subjectName,
          componentId: m.componentId,
          studentId: m.studentId,
          studentName: m.studentName,
          markId: m.id,
          issueType: 'MARK_ABOVE_MAXIMUM',
          severity: 'ERROR',
          description: `Raw mark (${m.rawMarks}) exceeds maximum limit (${m.maximumMarks}).`,
          isResolved: false,
          createdAt: new Date().toISOString(),
        });
      }

      // 2. Negative mark
      if (typeof m.rawMarks === 'number' && m.rawMarks < 0) {
        issues.push({
          id: `dqi_negative_${m.id}`,
          organizationId: m.organizationId,
          campusId: m.campusId,
          assessmentId: m.assessmentId,
          assessmentName: m.assessmentName,
          subjectId: m.subjectId,
          subjectName: m.subjectName,
          studentId: m.studentId,
          studentName: m.studentName,
          markId: m.id,
          issueType: 'NEGATIVE_MARKS',
          severity: 'ERROR',
          description: `Negative score detected (${m.rawMarks}).`,
          isResolved: false,
          createdAt: new Date().toISOString(),
        });
      }

      // 3. Orphan check
      const asmExists = assessments.some((a) => a.id === m.assessmentId);
      if (!asmExists) {
        issues.push({
          id: `dqi_orphan_${m.id}`,
          organizationId: m.organizationId,
          campusId: m.campusId,
          assessmentId: m.assessmentId,
          assessmentName: m.assessmentName,
          markId: m.id,
          issueType: 'ORPHAN_MARK_RECORD',
          severity: 'WARNING',
          description: `Mark record references non-existent or deleted Assessment '${m.assessmentId}'.`,
          isResolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    // Merge with existing
    this.qualityIssues = [...issues];
    this.persist();
    return this.qualityIssues;
  }

  public resolveDataQualityIssue(issueId: string, resolution: string, session: UserSession): boolean {
    const issue = this.qualityIssues.find((q) => q.id === issueId);
    if (!issue) return false;

    issue.isResolved = true;
    issue.resolvedAt = new Date().toISOString();
    issue.resolvedBy = session.userId;
    this.persist();

    auditService.log(
      session,
      'MARKS_DATA_QUALITY_ISSUE_RESOLVED',
      'MarksDataQualityIssue',
      issue.id,
      `Resolved data quality issue: ${issue.issueType} (${resolution})`
    );

    return true;
  }

  public sendTeacherReminder(item: MissingMarkItem, session: UserSession): boolean {
    notificationService.send({
      title: 'Action Required: Marks Entry Pending',
      message: `Pending marks entry reminder for ${item.studentName} (${item.rollNumber}) in ${item.subjectName} — ${item.assessmentName}.`,
      category: 'academic',
      priority: 'high',
      campusId: session.campusId,
      recipientId: item.assignedTeacherId,
    });
    return true;
  }

  public exportMarksRegisterCsv(params: {
    assessmentId: string;
    subjectId: string;
    componentId?: string;
    classId?: string;
    sectionId?: string;
  }): string {
    const marks = this.getMarksForRegister(params);
    const headers = ['Roll Number', 'Admission Number', 'Student Name', 'Attendance Status', 'Raw Marks', 'Max Marks', 'Percentage', 'Grade', 'Pass/Fail', 'Status'];

    const rows = marks.map((m) => [
      m.rollNumber,
      m.admissionNumber,
      `"${m.studentName.replace(/"/g, '""')}"`,
      m.attendanceStatus,
      m.rawMarks !== undefined ? m.rawMarks : '',
      m.maximumMarks,
      m.percentage !== undefined ? `${m.percentage}%` : '',
      m.gradeCode || '',
      m.isPassing ? 'PASS' : 'FAIL',
      m.status,
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }
}

export const marksService = MarksService.getInstance();

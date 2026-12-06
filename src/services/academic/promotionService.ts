/**
 * The Great Garden School OS - Student Promotion, Repeat & Retention Engine (Phase 7E)
 * Core business engine for promotion rules, cohort analysis, manual overrides,
 * bulk transactional execution, capacity checks, and immutable history ledgers.
 */

import {
  PromotionRule,
  PromotionCandidate,
  PromotionBatch,
  PromotionHistoryRecord,
  PromotionRecommendationType,
  RollNumberStrategy,
  RepeatStudentPayload,
  PromotionRuleStatus,
} from '../../types/promotion';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { academicYearService } from './academicYearService';
import { classSectionService } from './classSectionService';
import { academicSettingsService } from './academicSettingsService';
import {
  SEED_PROMOTION_RULES,
  SEED_PROMOTION_HISTORY,
} from '../../db/promotionSeeds';

const STORAGE_KEYS = {
  RULES: 'tgg_promotion_rules_v1',
  BATCHES: 'tgg_promotion_batches_v1',
  HISTORY: 'tgg_promotion_history_v1',
};

export class PromotionService {
  private static instance: PromotionService;
  private rules: PromotionRule[] = [];
  private batches: PromotionBatch[] = [];
  private history: PromotionHistoryRecord[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): PromotionService {
    if (!PromotionService.instance) {
      PromotionService.instance = new PromotionService();
    }
    return PromotionService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedRules = localStorage.getItem(STORAGE_KEYS.RULES);
      this.rules = storedRules ? JSON.parse(storedRules) : [...SEED_PROMOTION_RULES];

      const storedBatches = localStorage.getItem(STORAGE_KEYS.BATCHES);
      this.batches = storedBatches ? JSON.parse(storedBatches) : [];

      const storedHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
      this.history = storedHistory ? JSON.parse(storedHistory) : [...SEED_PROMOTION_HISTORY];
    } catch {
      this.rules = [...SEED_PROMOTION_RULES];
      this.batches = [];
      this.history = [...SEED_PROMOTION_HISTORY];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(this.rules));
      localStorage.setItem(STORAGE_KEYS.BATCHES, JSON.stringify(this.batches));
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
    } catch (err) {
      console.warn('Failed to save promotion data to storage:', err);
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
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Promotion listener error:', err);
      }
    });
  }

  // ==========================================
  // PROMOTION RULES MANAGEMENT
  // ==========================================

  public getRules(organizationId: string = 'org_the_great_garden', campusId?: string): PromotionRule[] {
    let list = this.rules.filter((r) => r.organizationId === organizationId);
    if (campusId && campusId !== 'all') {
      list = list.filter((r) => !r.campusId || r.campusId === 'all' || r.campusId === campusId);
    }
    return list.sort((a, b) => a.priority - b.priority);
  }

  public getRuleById(id: string): PromotionRule | null {
    return this.rules.find((r) => r.id === id) || null;
  }

  public createRule(
    rule: Omit<PromotionRule, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): { success: boolean; data?: PromotionRule; error?: string } {
    if (!rule.name || !rule.name.trim()) {
      return { success: false, error: 'Policy rule name is required.' };
    }
    if (!rule.code || !rule.code.trim()) {
      return { success: false, error: 'Policy rule code is required.' };
    }

    const newRule: PromotionRule = {
      ...rule,
      id: `prule_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.rules.push(newRule);
    this.saveToStorage();

    auditService.log({
      organizationId: rule.organizationId,
      campusId: rule.campusId || 'campus_downtown',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'PROMOTION_RULE_CREATED',
      entityType: 'PromotionRule',
      entityId: newRule.id,
      entityName: newRule.name,
      changesSummary: `Created promotion policy rule "${newRule.name}" (Code: ${newRule.code}, Priority: ${newRule.priority})`,
      status: 'SUCCESS',
    });

    return { success: true, data: newRule };
  }

  public updateRule(
    id: string,
    updates: Partial<PromotionRule>,
    session?: UserSession | null
  ): { success: boolean; data?: PromotionRule; error?: string } {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) return { success: false, error: 'Promotion rule not found.' };

    const old = this.rules[idx];
    const updated: PromotionRule = {
      ...old,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.rules[idx] = updated;
    this.saveToStorage();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId || 'campus_downtown',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'PROMOTION_RULE_UPDATED',
      entityType: 'PromotionRule',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated promotion policy rule "${updated.name}" (Status: ${updated.status})`,
      status: 'SUCCESS',
    });

    return { success: true, data: updated };
  }

  public deleteRule(id: string, session?: UserSession | null): { success: boolean; error?: string } {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) return { success: false, error: 'Promotion rule not found.' };

    const rule = this.rules[idx];
    if (rule.isDefault) {
      return { success: false, error: 'Default institutional promotion rule cannot be deleted.' };
    }

    this.rules.splice(idx, 1);
    this.saveToStorage();

    auditService.log({
      organizationId: rule.organizationId,
      campusId: rule.campusId || 'campus_downtown',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'PROMOTION_RULE_DELETED',
      entityType: 'PromotionRule',
      entityId: id,
      entityName: rule.name,
      changesSummary: `Deleted promotion policy rule "${rule.name}"`,
      status: 'SUCCESS',
    });

    return { success: true };
  }

  /**
   * Evaluates the best applicable rule for a class/student
   */
  public findApplicableRule(classId: string, campusId?: string): PromotionRule {
    const classObj = classSectionService.getClassById(classId);
    const activeRules = this.rules.filter((r) => r.status === 'active');

    // 1. Direct class match
    if (classObj) {
      const classMatch = activeRules.find((r) => r.classIds && r.classIds.includes(classId));
      if (classMatch) return classMatch;

      // 2. Academic Level match
      if (classObj.academicLevelId) {
        const levelMatch = activeRules.find((r) => r.academicLevelId === classObj.academicLevelId);
        if (levelMatch) return levelMatch;
      }
    }

    // 3. Lowest priority number (highest precedence)
    const sorted = [...activeRules].sort((a, b) => a.priority - b.priority);
    return sorted[0] || SEED_PROMOTION_RULES[0];
  }

  // ==========================================
  // PROMOTION ANALYSIS & CANDIDATE PREPARATION
  // ==========================================

  public analyzeCohortForPromotion(params: {
    sourceAcademicYearId: string;
    targetAcademicYearId: string;
    campusId: string;
    sourceClassId: string;
    sourceSectionId?: string; // 'all' or specific section
    targetClassId?: string; // optional override, else auto-determines next grade
    targetSectionId?: string;
    rollNumberStrategy?: RollNumberStrategy;
  }, session?: UserSession | null): PromotionCandidate[] {
    const sourceYear = academicYearService.getAcademicYearById(params.sourceAcademicYearId);
    const targetYear = academicYearService.getAcademicYearById(params.targetAcademicYearId);
    const sourceClass = classSectionService.getClassById(params.sourceClassId);
    const settings = academicSettingsService.getSettings(session?.organizationId || 'org_the_great_garden');

    if (!sourceYear || !targetYear || !sourceClass) {
      throw new Error('Invalid academic years or class selected for promotion analysis.');
    }

    // Check if target year is closed
    if (targetYear.status === 'closed' || targetYear.status === 'archived') {
      throw new Error(`Target academic year "${targetYear.name}" is closed/locked. Promotion cannot be targeted to a closed year.`);
    }

    // Determine target class if not specified
    let targetClass = params.targetClassId ? classSectionService.getClassById(params.targetClassId) : null;
    if (!targetClass) {
      // Find class with sequence = current + 1
      const allClasses = classSectionService.getClasses(params.campusId !== 'all' ? params.campusId : undefined);
      const nextClass = allClasses.find((c) => c.sequence === sourceClass.sequence + 1);
      targetClass = nextClass || sourceClass;
    }

    // Retrieve active enrollments for source cohort
    const enrollmentsResult = studentEnrollmentService.getEnrollments({
      academicYearId: params.sourceAcademicYearId,
      campusId: params.campusId !== 'all' ? params.campusId : undefined,
      classId: params.sourceClassId,
      sectionId: params.sourceSectionId !== 'all' ? params.sourceSectionId : undefined,
      status: 'active',
    });

    const isFinalGrade = sourceClass.sequence >= 12 || sourceClass.name.toLowerCase().includes('12');
    const applicableRule = this.findApplicableRule(params.sourceClassId, params.campusId);
    const targetSections = classSectionService.getSections({
      academicYearId: params.targetAcademicYearId,
      classId: targetClass.id,
      campusId: params.campusId !== 'all' ? params.campusId : undefined,
    });

    // Track assigned counts for target sections
    const sectionOccupancyMap = new Map<string, number>();
    targetSections.forEach((sec) => {
      const existingInTarget = studentEnrollmentService.getEnrollments({
        academicYearId: params.targetAcademicYearId,
        sectionId: sec.id,
        status: 'active',
      }).totalCount;
      sectionOccupancyMap.set(sec.id, existingInTarget);
    });

    const candidates: PromotionCandidate[] = enrollmentsResult.enrollments.map((enr, index) => {
      let recType: PromotionRecommendationType = 'promote';
      let recReason = `Standard grade progression under ${applicableRule.name}.`;

      if (isFinalGrade) {
        recType = 'graduate';
        recReason = 'Senior cohort student eligible for formal high school graduation.';
      } else if (applicableRule.manualApprovalRequired) {
        recType = 'promote';
        recReason = `Recommendation calculated by ${applicableRule.name}; awaiting administrative review.`;
      }

      // Determine matching target section
      let chosenTargetSection = targetSections.find(
        (s) => s.name.toLowerCase() === enr.sectionName.toLowerCase()
      ) || targetSections[0];

      let targetSectionId = chosenTargetSection ? chosenTargetSection.id : enr.sectionId;
      let targetSectionName = chosenTargetSection ? chosenTargetSection.name : enr.sectionName;

      // Check section capacity
      let hasCapacityError = false;
      const validationWarnings: string[] = [];
      const validationErrors: string[] = [];

      if (chosenTargetSection) {
        const currentCount = sectionOccupancyMap.get(chosenTargetSection.id) || 0;
        const newCount = currentCount + 1;
        sectionOccupancyMap.set(chosenTargetSection.id, newCount);

        if (chosenTargetSection.capacity && newCount > chosenTargetSection.capacity) {
          hasCapacityError = true;
          validationWarnings.push(
            `Target section ${chosenTargetSection.name} capacity (${chosenTargetSection.capacity}) will be exceeded by ${newCount - chosenTargetSection.capacity} students.`
          );
        }
      } else {
        validationErrors.push('No corresponding target section found in target academic year.');
      }

      // Check if student already has active enrollment in target year
      const duplicateInTarget = studentEnrollmentService.getEnrollments({
        academicYearId: params.targetAcademicYearId,
        status: 'active',
      }).enrollments.some((item) => item.studentId === enr.studentId);

      if (duplicateInTarget) {
        validationErrors.push('Student already holds an active enrollment in the target academic year.');
      }

      const rollStrategy = params.rollNumberStrategy || settings.defaultRollNumberStrategy;
      let targetRollNumber: string | undefined;

      if (rollStrategy === 'keep_roll_number') {
        targetRollNumber = enr.rollNumber;
      } else if (rollStrategy === 'auto_assign') {
        const secCode = chosenTargetSection ? chosenTargetSection.code || chosenTargetSection.name.split(' ')[0] : 'S';
        targetRollNumber = `${secCode}-${String(index + 1).padStart(2, '0')}`;
      }

      return {
        id: `cand_${enr.id}_${Date.now()}_${index}`,
        studentId: enr.studentId,
        studentName: enr.studentName,
        admissionNumber: enr.admissionNumber,
        studentAvatarUrl: enr.studentAvatarUrl,
        gender: enr.gender,
        currentEnrollmentId: enr.id,
        currentAcademicYearId: enr.academicYearId,
        currentAcademicYearName: enr.academicYearName,
        currentCampusId: enr.campusId,
        currentCampusName: enr.campusName,
        currentClassId: enr.classId,
        currentClassName: enr.className,
        currentSectionId: enr.sectionId,
        currentSectionName: enr.sectionName,
        currentRollNumber: enr.rollNumber,
        
        appliedRuleId: applicableRule.id,
        appliedRuleName: applicableRule.name,
        // Since Exams and Attendance are future modules:
        academicEligibility: 'awaiting_results_data',
        attendanceEligibility: 'awaiting_attendance_data',
        
        systemRecommendation: recType,
        recommendationReason: recReason,
        finalDecision: recType,
        reviewStatus: 'recommended',
        isOverridden: false,

        targetAcademicYearId: params.targetAcademicYearId,
        targetAcademicYearName: targetYear.name,
        targetClassId: targetClass!.id,
        targetClassName: targetClass!.name,
        targetSectionId,
        targetSectionName,
        targetRollNumber,
        rollNumberStrategy: rollStrategy,

        hasCapacityError,
        hasDuplicateError: duplicateInTarget,
        validationWarnings,
        validationErrors,
      };
    });

    // Audit analysis run
    auditService.log({
      organizationId: sourceYear.organizationId,
      campusId: params.campusId !== 'all' ? params.campusId : 'campus_downtown',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'PROMOTION_ANALYSIS_RUN',
      entityType: 'PromotionBatch',
      entityId: `analysis_${params.sourceClassId}_${Date.now()}`,
      entityName: `Promotion Analysis: ${sourceClass.name} (${sourceYear.name} → ${targetYear.name})`,
      changesSummary: `Analyzed ${candidates.length} students in ${sourceClass.name} under rule "${applicableRule.name}". Target: ${targetClass.name}.`,
      status: 'SUCCESS',
    });

    return candidates;
  }

  // ==========================================
  // MANUAL OVERRIDE
  // ==========================================

  public overrideCandidateDecision(
    candidate: PromotionCandidate,
    newDecision: PromotionRecommendationType,
    reason: string,
    targetOverrides?: {
      targetClassId?: string;
      targetClassName?: string;
      targetSectionId?: string;
      targetSectionName?: string;
      targetRollNumber?: string;
    },
    session?: UserSession | null
  ): PromotionCandidate {
    if (!reason || !reason.trim()) {
      throw new Error('A detailed justification reason is mandatory when overriding promotion recommendations.');
    }

    const updated: PromotionCandidate = {
      ...candidate,
      finalDecision: newDecision,
      isOverridden: true,
      overrideReason: reason.trim(),
      overriddenByUserId: session?.userId || 'usr_principal',
      overriddenByUserName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
      overriddenAt: new Date().toISOString(),
      reviewStatus: 'overridden',
      ...(targetOverrides?.targetClassId && {
        targetClassId: targetOverrides.targetClassId,
        targetClassName: targetOverrides.targetClassName || candidate.targetClassName,
      }),
      ...(targetOverrides?.targetSectionId && {
        targetSectionId: targetOverrides.targetSectionId,
        targetSectionName: targetOverrides.targetSectionName || candidate.targetSectionName,
      }),
      ...(targetOverrides?.targetRollNumber && {
        targetRollNumber: targetOverrides.targetRollNumber,
      }),
    };

    auditService.log({
      organizationId: candidate.currentCampusId ? 'org_the_great_garden' : 'org_the_great_garden',
      campusId: candidate.currentCampusId,
      actorId: session?.userId || 'usr_principal',
      actorName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
      actorEmail: session?.email || 'principal@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'principal',
      action: 'PROMOTION_OVERRIDDEN',
      entityType: 'PromotionCandidate',
      entityId: candidate.id,
      entityName: `${candidate.studentName} Decision Override`,
      changesSummary: `Overrode system recommendation (${candidate.systemRecommendation.toUpperCase()}) to ${newDecision.toUpperCase()} for ${candidate.studentName}. Reason: ${reason.trim()}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  // ==========================================
  // TRANSACTIONAL EXECUTION & PROMOTION COMMITS
  // ==========================================

  public executePromotionBatch(
    candidates: PromotionCandidate[],
    batchTitle?: string,
    session?: UserSession | null
  ): {
    success: boolean;
    batchId?: string;
    promotedCount: number;
    repeatCount: number;
    graduatedCount: number;
    errors: string[];
  } {
    if (!candidates || candidates.length === 0) {
      return { success: false, promotedCount: 0, repeatCount: 0, graduatedCount: 0, errors: ['No candidates provided for execution.'] };
    }

    const errors: string[] = [];
    const criticalBlockers = candidates.filter((c) => c.validationErrors && c.validationErrors.length > 0);
    if (criticalBlockers.length > 0) {
      return {
        success: false,
        promotedCount: 0,
        repeatCount: 0,
        graduatedCount: 0,
        errors: criticalBlockers.map((c) => `${c.studentName}: ${c.validationErrors?.join(', ')}`),
      };
    }

    const firstCand = candidates[0];
    const sourceYear = academicYearService.getAcademicYearById(firstCand.currentAcademicYearId);
    const targetYear = academicYearService.getAcademicYearById(firstCand.targetAcademicYearId);

    if (!targetYear || targetYear.status === 'closed' || targetYear.status === 'archived') {
      return {
        success: false,
        promotedCount: 0,
        repeatCount: 0,
        graduatedCount: 0,
        errors: [`Target academic session "${targetYear?.name || 'Unknown'}" is closed or invalid.`],
      };
    }

    const batchId = `pbatch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let promotedCount = 0;
    let repeatCount = 0;
    let graduatedCount = 0;

    const rollbackSnapshots: {
      newEnrollmentIds: string[];
      oldEnrollmentsPreviousStatus: { id: string; status: any }[];
      newHistoryIds: string[];
    } = {
      newEnrollmentIds: [],
      oldEnrollmentsPreviousStatus: [],
      newHistoryIds: [],
    };

    try {
      // Execute each candidate
      candidates.forEach((cand) => {
        if (cand.finalDecision === 'promote') {
          // 1. Create new enrollment in target year
          const newEnrollment = studentEnrollmentService.enrollStudent(
            {
              studentId: cand.studentId,
              campusId: cand.currentCampusId,
              academicYearId: cand.targetAcademicYearId,
              classId: cand.targetClassId,
              sectionId: cand.targetSectionId,
              rollNumber: cand.targetRollNumber || cand.currentRollNumber,
              enrollmentType: 'academic_promotion',
              reason: `Annual cohort promotion from ${cand.currentClassName} (${cand.currentAcademicYearName}) to ${cand.targetClassName}`,
              status: 'active',
              enrollmentDate: new Date().toISOString().split('T')[0],
              effectiveStartDate: targetYear.startDate || new Date().toISOString().split('T')[0],
            },
            session
          );
          rollbackSnapshots.newEnrollmentIds.push(newEnrollment.id);

          // 2. Mark old enrollment as completed
          const oldEnr = studentEnrollmentService.getEnrollmentById(cand.currentEnrollmentId);
          if (oldEnr) {
            rollbackSnapshots.oldEnrollmentsPreviousStatus.push({ id: oldEnr.id, status: oldEnr.status });
            studentEnrollmentService.updateEnrollment(
              oldEnr.id,
              {
                status: 'completed',
                effectiveEndDate: targetYear.startDate || new Date().toISOString().split('T')[0],
                notes: `Promoted to ${cand.targetClassName} - ${cand.targetSectionName} for ${cand.targetAcademicYearName}`,
              },
              session
            );
          }

          // 3. Create immutable Promotion History Record
          const histRecord: PromotionHistoryRecord = {
            id: `phist_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            organizationId: sourceYear?.organizationId || 'org_the_great_garden',
            campusId: cand.currentCampusId,
            campusName: cand.currentCampusName,
            studentId: cand.studentId,
            studentName: cand.studentName,
            admissionNumber: cand.admissionNumber,
            batchId,
            fromAcademicYearId: cand.currentAcademicYearId,
            fromAcademicYearName: cand.currentAcademicYearName,
            fromClassId: cand.currentClassId,
            fromClassName: cand.currentClassName,
            fromSectionId: cand.currentSectionId,
            fromSectionName: cand.currentSectionName,
            fromRollNumber: cand.currentRollNumber,
            toAcademicYearId: cand.targetAcademicYearId,
            toAcademicYearName: cand.targetAcademicYearName,
            toClassId: cand.targetClassId,
            toClassName: cand.targetClassName,
            toSectionId: cand.targetSectionId,
            toSectionName: cand.targetSectionName,
            toRollNumber: cand.targetRollNumber || cand.currentRollNumber,
            decision: 'promote',
            originalRecommendation: cand.systemRecommendation,
            wasOverridden: cand.isOverridden,
            overrideReason: cand.overrideReason,
            ruleNameApplied: cand.appliedRuleName,
            approvedByUserId: session?.userId || 'usr_principal',
            approvedByUserName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
            executedByUserId: session?.userId || 'usr_admin',
            executedByUserName: session?.fullName || 'Administrator',
            executedAt: new Date().toISOString(),
            sourceEnrollmentId: cand.currentEnrollmentId,
            targetEnrollmentId: newEnrollment.id,
            status: 'active',
            notes: cand.notes || 'Promoted successfully via promotion engine.',
          };
          this.history.unshift(histRecord);
          rollbackSnapshots.newHistoryIds.push(histRecord.id);
          promotedCount++;
        } else if (cand.finalDecision === 'repeat') {
          // Repeat in same or new section
          const newEnrollment = studentEnrollmentService.enrollStudent(
            {
              studentId: cand.studentId,
              campusId: cand.currentCampusId,
              academicYearId: cand.targetAcademicYearId,
              classId: cand.targetClassId,
              sectionId: cand.targetSectionId,
              rollNumber: cand.targetRollNumber || cand.currentRollNumber,
              enrollmentType: 're_enrollment',
              reason: `Academic retention / repeat in ${cand.targetClassName} (${cand.targetAcademicYearName})`,
              status: 'active',
              enrollmentDate: new Date().toISOString().split('T')[0],
              effectiveStartDate: targetYear.startDate || new Date().toISOString().split('T')[0],
            },
            session
          );
          rollbackSnapshots.newEnrollmentIds.push(newEnrollment.id);

          const oldEnr = studentEnrollmentService.getEnrollmentById(cand.currentEnrollmentId);
          if (oldEnr) {
            rollbackSnapshots.oldEnrollmentsPreviousStatus.push({ id: oldEnr.id, status: oldEnr.status });
            studentEnrollmentService.updateEnrollment(
              oldEnr.id,
              {
                status: 'completed',
                effectiveEndDate: targetYear.startDate || new Date().toISOString().split('T')[0],
                notes: `Retained for repeat in ${cand.targetClassName} for ${cand.targetAcademicYearName}`,
              },
              session
            );
          }

          const histRecord: PromotionHistoryRecord = {
            id: `phist_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            organizationId: sourceYear?.organizationId || 'org_the_great_garden',
            campusId: cand.currentCampusId,
            campusName: cand.currentCampusName,
            studentId: cand.studentId,
            studentName: cand.studentName,
            admissionNumber: cand.admissionNumber,
            batchId,
            fromAcademicYearId: cand.currentAcademicYearId,
            fromAcademicYearName: cand.currentAcademicYearName,
            fromClassId: cand.currentClassId,
            fromClassName: cand.currentClassName,
            fromSectionId: cand.currentSectionId,
            fromSectionName: cand.currentSectionName,
            fromRollNumber: cand.currentRollNumber,
            toAcademicYearId: cand.targetAcademicYearId,
            toAcademicYearName: cand.targetAcademicYearName,
            toClassId: cand.targetClassId,
            toClassName: cand.targetClassName,
            toSectionId: cand.targetSectionId,
            toSectionName: cand.targetSectionName,
            toRollNumber: cand.targetRollNumber || cand.currentRollNumber,
            decision: 'repeat',
            originalRecommendation: cand.systemRecommendation,
            wasOverridden: cand.isOverridden,
            overrideReason: cand.overrideReason,
            ruleNameApplied: cand.appliedRuleName,
            approvedByUserId: session?.userId || 'usr_principal',
            approvedByUserName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
            executedByUserId: session?.userId || 'usr_admin',
            executedByUserName: session?.fullName || 'Administrator',
            executedAt: new Date().toISOString(),
            sourceEnrollmentId: cand.currentEnrollmentId,
            targetEnrollmentId: newEnrollment.id,
            status: 'active',
            notes: cand.notes || 'Retained for repeat year.',
          };
          this.history.unshift(histRecord);
          rollbackSnapshots.newHistoryIds.push(histRecord.id);
          repeatCount++;
        }
      });

      // Save promotion batch metadata
      const newBatch: PromotionBatch = {
        id: batchId,
        organizationId: sourceYear?.organizationId || 'org_the_great_garden',
        campusId: firstCand.currentCampusId,
        campusName: firstCand.currentCampusName,
        title: batchTitle || `Cohort Promotion: ${firstCand.currentClassName} → ${firstCand.targetClassName}`,
        sourceAcademicYearId: firstCand.currentAcademicYearId,
        sourceAcademicYearName: firstCand.currentAcademicYearName,
        targetAcademicYearId: firstCand.targetAcademicYearId,
        targetAcademicYearName: firstCand.targetAcademicYearName,
        sourceClassId: firstCand.currentClassId,
        sourceClassName: firstCand.currentClassName,
        targetClassId: firstCand.targetClassId,
        targetClassName: firstCand.targetClassName,
        totalCandidates: candidates.length,
        promotedCount,
        repeatCount,
        graduatedCount,
        reviewCount: 0,
        overrideCount: candidates.filter((c) => c.isOverridden).length,
        status: 'completed',
        createdByUserId: session?.userId || 'usr_admin',
        createdByUserName: session?.fullName || 'Administrator',
        approvedByUserId: session?.userId || 'usr_principal',
        approvedByUserName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
        approvedAt: new Date().toISOString(),
        executedByUserId: session?.userId || 'usr_admin',
        executedByUserName: session?.fullName || 'Administrator',
        executedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        candidates,
      };

      this.batches.unshift(newBatch);
      this.saveToStorage();

      auditService.log({
        organizationId: sourceYear?.organizationId || 'org_the_great_garden',
        campusId: firstCand.currentCampusId,
        actorId: session?.userId || 'usr_admin',
        actorName: session?.fullName || 'Administrator',
        actorEmail: session?.email || 'admin@thegreatgarden.edu',
        actorRole: (session?.activeRole as any) || 'school_admin',
        action: 'PROMOTION_EXECUTED',
        entityType: 'PromotionBatch',
        entityId: batchId,
        entityName: newBatch.title,
        changesSummary: `Executed bulk promotion transaction for ${candidates.length} students: ${promotedCount} Promoted, ${repeatCount} Repeated, ${graduatedCount} Graduated. Source: ${firstCand.currentAcademicYearName}, Target: ${firstCand.targetAcademicYearName}.`,
        status: 'SUCCESS',
      });

      return {
        success: true,
        batchId,
        promotedCount,
        repeatCount,
        graduatedCount,
        errors,
      };
    } catch (txError: any) {
      console.error('Promotion transaction failed! Rolling back changes...', txError);
      // Transaction Rollback
      rollbackSnapshots.newEnrollmentIds.forEach((enrId) => {
        studentEnrollmentService.deleteEnrollment(enrId, session);
      });
      rollbackSnapshots.oldEnrollmentsPreviousStatus.forEach((item) => {
        studentEnrollmentService.updateEnrollment(item.id, { status: item.status }, session);
      });
      this.history = this.history.filter((h) => !rollbackSnapshots.newHistoryIds.includes(h.id));
      this.saveToStorage();

      auditService.log({
        organizationId: sourceYear?.organizationId || 'org_the_great_garden',
        campusId: firstCand.currentCampusId,
        actorId: session?.userId || 'usr_admin',
        actorName: session?.fullName || 'Administrator',
        actorEmail: session?.email || 'admin@thegreatgarden.edu',
        actorRole: (session?.activeRole as any) || 'school_admin',
        action: 'PROMOTION_ROLLBACK',
        entityType: 'PromotionBatch',
        entityId: batchId,
        entityName: `Failed Batch Rollback`,
        changesSummary: `Encountered fatal exception during batch promotion. Transaction rolled back cleanly. Error: ${txError.message || 'Unknown error'}`,
        status: 'FAILURE',
      });

      return {
        success: false,
        promotedCount: 0,
        repeatCount: 0,
        graduatedCount: 0,
        errors: [`Promotion transaction failed and was rolled back: ${txError.message || 'Unknown error'}`],
      };
    }
  }

  // ==========================================
  // STUDENT REPEAT / RETENTION WORKFLOW
  // ==========================================

  public executeStudentRepeat(
    payload: RepeatStudentPayload,
    session?: UserSession | null
  ): { success: boolean; data?: PromotionHistoryRecord; error?: string } {
    const student = studentService.getStudentById(payload.studentId);
    const oldEnr = studentEnrollmentService.getEnrollmentById(payload.currentEnrollmentId);
    const targetYear = academicYearService.getAcademicYearById(payload.targetAcademicYearId);
    const targetClass = classSectionService.getClassById(payload.targetClassId);
    const targetSection = classSectionService.getSectionById(payload.targetSectionId);

    if (!student || !oldEnr || !targetYear || !targetClass || !targetSection) {
      return { success: false, error: 'Invalid student, enrollment record, or target placement provided.' };
    }

    if (targetYear.status === 'closed' || targetYear.status === 'archived') {
      return { success: false, error: 'Cannot enroll student for repeat in a closed/archived academic year.' };
    }

    // 1. Create new active enrollment
    const newEnr = studentEnrollmentService.enrollStudent(
      {
        studentId: student.id,
        campusId: oldEnr.campusId,
        academicYearId: targetYear.id,
        classId: targetClass.id,
        sectionId: targetSection.id,
        rollNumber: payload.assignedRollNumber || oldEnr.rollNumber,
        enrollmentType: 're_enrollment',
        reason: `Student Repeat (${payload.repeatReasonCategory}): ${payload.detailedReason}`,
        notes: payload.notes,
        status: 'active',
        enrollmentDate: new Date().toISOString().split('T')[0],
        effectiveStartDate: targetYear.startDate || new Date().toISOString().split('T')[0],
      },
      session
    );

    // 2. Mark old enrollment as completed / retained
    studentEnrollmentService.updateEnrollment(
      oldEnr.id,
      {
        status: 'completed',
        effectiveEndDate: targetYear.startDate || new Date().toISOString().split('T')[0],
        notes: `Retained for academic repeat in ${targetClass.name} - ${targetSection.name} (${targetYear.name})`,
      },
      session
    );

    // 3. Record Promotion History Record
    const histRecord: PromotionHistoryRecord = {
      id: `phist_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: oldEnr.organizationId,
      campusId: oldEnr.campusId,
      campusName: oldEnr.campusName,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      fromAcademicYearId: oldEnr.academicYearId,
      fromAcademicYearName: oldEnr.academicYearName,
      fromClassId: oldEnr.classId,
      fromClassName: oldEnr.className,
      fromSectionId: oldEnr.sectionId,
      fromSectionName: oldEnr.sectionName,
      fromRollNumber: oldEnr.rollNumber,
      toAcademicYearId: targetYear.id,
      toAcademicYearName: targetYear.name,
      toClassId: targetClass.id,
      toClassName: targetClass.name,
      toSectionId: targetSection.id,
      toSectionName: targetSection.name,
      toRollNumber: newEnr.rollNumber,
      decision: 'repeat',
      originalRecommendation: 'repeat',
      wasOverridden: false,
      approvedByUserId: session?.userId || 'usr_principal',
      approvedByUserName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
      executedByUserId: session?.userId || 'usr_admin',
      executedByUserName: session?.fullName || 'Administrator',
      executedAt: new Date().toISOString(),
      sourceEnrollmentId: oldEnr.id,
      targetEnrollmentId: newEnr.id,
      status: 'active',
      notes: `Repeat Category: ${payload.repeatReasonCategory}. Parent Consent: ${payload.parentConsentReceived ? 'Yes' : 'No'}. Justification: ${payload.detailedReason}`,
    };

    this.history.unshift(histRecord);
    this.saveToStorage();

    auditService.log({
      organizationId: oldEnr.organizationId,
      campusId: oldEnr.campusId,
      actorId: session?.userId || 'usr_principal',
      actorName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
      actorEmail: session?.email || 'principal@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'principal',
      action: 'STUDENT_REPEAT_RECORDED',
      entityType: 'PromotionHistory',
      entityId: histRecord.id,
      entityName: `${student.fullName} Academic Repeat`,
      changesSummary: `Recorded academic retention/repeat for ${student.fullName} in ${targetClass.name} - ${targetSection.name} (${targetYear.name}). Reason: ${payload.repeatReasonCategory}`,
      status: 'SUCCESS',
    });

    return { success: true, data: histRecord };
  }

  // ==========================================
  // PROMOTION HISTORY QUERIES
  // ==========================================

  public getPromotionHistory(filters?: {
    academicYearId?: string;
    campusId?: string;
    classId?: string;
    studentId?: string;
    decision?: PromotionRecommendationType | 'all';
    search?: string;
  }, session?: UserSession | null): PromotionHistoryRecord[] {
    let list = [...this.history];

    if (session && session.campusId && session.activeRole !== 'super_admin') {
      list = list.filter((h) => h.campusId === session.campusId);
    } else if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((h) => h.campusId === filters.campusId);
    }

    if (filters?.academicYearId && filters.academicYearId !== 'all') {
      list = list.filter(
        (h) => h.fromAcademicYearId === filters.academicYearId || h.toAcademicYearId === filters.academicYearId
      );
    }

    if (filters?.studentId) {
      list = list.filter((h) => h.studentId === filters.studentId);
    }

    if (filters?.classId && filters.classId !== 'all') {
      list = list.filter((h) => h.fromClassId === filters.classId || h.toClassId === filters.classId);
    }

    if (filters?.decision && filters.decision !== 'all') {
      list = list.filter((h) => h.decision === filters.decision);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (h) =>
          h.studentName.toLowerCase().includes(q) ||
          h.admissionNumber.toLowerCase().includes(q) ||
          h.fromClassName.toLowerCase().includes(q) ||
          h.toClassName.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime());
  }

  public getPromotionBatches(): PromotionBatch[] {
    return [...this.batches].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
}

export const promotionService = PromotionService.getInstance();

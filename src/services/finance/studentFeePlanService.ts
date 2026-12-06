/**
 * The Great Garden School OS - Phase 12A
 * Student Fee Plan Engine
 * Manages Student-Specific Fee Plans, Class Bulk Assignment, Optional Addon Opt-Ins,
 * Adjustments, and Lifecycle Status Transitions.
 */

import {
  StudentFeePlan,
  StudentFeePlanStatus,
  StudentFeePlanLineItem,
  StudentFeePlanAdjustment,
} from '../../types/finance';
import { SEED_STUDENT_FEE_PLANS } from '../../db/financeSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { feeStructureService } from './feeStructureService';
import { feeCalculationService } from './feeCalculationService';
import { studentService } from '../students/studentService';
import { classSectionService } from '../academic/classSectionService';

const STORAGE_KEY = 'tgg_student_fee_plans_v1';

export class StudentFeePlanService {
  private static instance: StudentFeePlanService;
  private plans: StudentFeePlan[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentFeePlanService {
    if (!StudentFeePlanService.instance) {
      StudentFeePlanService.instance = new StudentFeePlanService();
    }
    return StudentFeePlanService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.plans = stored ? JSON.parse(stored) : [...SEED_STUDENT_FEE_PLANS];
    } catch (e) {
      console.error('Failed to load student fee plans:', e);
      this.plans = [...SEED_STUDENT_FEE_PLANS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.plans));
      this.notify();
    } catch (error) {
      console.error('Failed to persist student fee plans:', error);
    }
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  // ----------------------------------------------------
  // Querying
  // ----------------------------------------------------
  public getFeePlans(filters?: {
    studentId?: string;
    campusId?: string;
    academicYearId?: string;
    classId?: string;
    status?: StudentFeePlanStatus;
    search?: string;
  }): StudentFeePlan[] {
    let result = [...this.plans];

    if (filters?.studentId) {
      result = result.filter((p) => p.studentId === filters.studentId);
    }
    if (filters?.campusId) {
      result = result.filter((p) => p.campusId === filters.campusId);
    }
    if (filters?.academicYearId) {
      result = result.filter((p) => p.academicYearId === filters.academicYearId);
    }
    if (filters?.classId) {
      result = result.filter((p) => p.classId === filters.classId);
    }
    if (filters?.status) {
      result = result.filter((p) => p.status === filters.status);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (p) =>
          p.studentName.toLowerCase().includes(q) ||
          p.admissionNumber.toLowerCase().includes(q) ||
          p.feeStructureName.toLowerCase().includes(q) ||
          p.className.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime());
  }

  public getFeePlanById(id: string): StudentFeePlan | undefined {
    return this.plans.find((p) => p.id === id);
  }

  public getFeePlanByStudent(studentId: string, academicYearId?: string): StudentFeePlan | undefined {
    return this.plans.find(
      (p) =>
        p.studentId === studentId &&
        (p.status === 'ACTIVE' || p.status === 'DRAFT') &&
        (!academicYearId || p.academicYearId === academicYearId)
    );
  }

  public getPlanByStudent(studentId: string, academicYearId?: string): StudentFeePlan | undefined {
    return this.getFeePlanByStudent(studentId, academicYearId);
  }

  // ----------------------------------------------------
  // Single Assignment with Duplicate Prevention
  // ----------------------------------------------------
  public assignFeePlan(
    payload: {
      studentId: string;
      feeStructureId: string;
      academicYearId: string;
      optedInOptionalFeeTypeIds?: string[];
      notes?: string;
      status?: StudentFeePlanStatus;
    },
    session?: UserSession | null
  ): StudentFeePlan {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student with ID '${payload.studentId}' not found.`);
    }

    const structure = feeStructureService.getStructureById(payload.feeStructureId);
    if (!structure) {
      throw new Error(`Fee structure with ID '${payload.feeStructureId}' not found.`);
    }

    // Duplicate Prevention Rule: A student cannot have multiple ACTIVE plans for the same academic year
    const existingActivePlan = this.plans.find(
      (p) =>
        p.studentId === payload.studentId &&
        p.academicYearId === payload.academicYearId &&
        (p.status === 'ACTIVE' || p.status === 'DRAFT')
    );

    if (existingActivePlan) {
      throw new Error(
        `Student ${student.fullName} (${student.admissionNumber}) already has an active fee plan (${existingActivePlan.feeStructureName}) for this academic year. Please cancel or update the existing plan.`
      );
    }

    const optedIn = payload.optedInOptionalFeeTypeIds || [];
    const preview = feeCalculationService.previewFeePlan(payload.studentId, structure, optedIn);

    // Build line items
    const lineItems: StudentFeePlanLineItem[] = structure.lineItems.map((item) => ({
      lineItemId: item.id,
      feeTypeId: item.feeTypeId,
      feeTypeName: item.feeTypeName,
      feeTypeCode: item.feeTypeCode,
      categoryName: item.categoryName,
      amountMinor: item.amountMinor,
      frequency: item.frequency,
      isMandatory: item.isMandatory,
      isOptedIn: item.isMandatory || optedIn.includes(item.feeTypeId),
      isTaxable: item.isTaxable,
      taxRatePercentage: item.taxRatePercentage,
      displayOrder: item.displayOrder,
    }));

    // Build adjustments
    const adjustments: StudentFeePlanAdjustment[] = [];

    if (preview.breakdown.siblingDiscountMinor > 0 && preview.breakdown.siblingDetails) {
      adjustments.push({
        id: `adj_sib_${Date.now()}`,
        type: 'sibling_discount',
        name: `Sibling Discount (${preview.breakdown.siblingDetails.discountPercentage}% Birth Order #${preview.breakdown.siblingDetails.birthOrder})`,
        sourceId: 'sib_policy_verified',
        amountMinor: preview.breakdown.siblingDiscountMinor,
        percentage: preview.breakdown.siblingDetails.discountPercentage,
        isDeduction: true,
        reason: `Verified ${preview.breakdown.siblingDetails.siblingCount} siblings enrolled`,
      });
    }

    if (preview.breakdown.scholarshipDiscountMinor > 0 && preview.breakdown.scholarshipDetails) {
      adjustments.push({
        id: `adj_sch_${Date.now()}`,
        type: 'scholarship',
        name: `${preview.breakdown.scholarshipDetails.name} (${preview.breakdown.scholarshipDetails.percentage || 0}%)`,
        sourceId: preview.breakdown.scholarshipDetails.code,
        amountMinor: preview.breakdown.scholarshipDiscountMinor,
        percentage: preview.breakdown.scholarshipDetails.percentage,
        isDeduction: true,
        reason: 'Approved Institutional Scholarship',
      });
    }

    if (preview.breakdown.waiverDiscountMinor > 0 && preview.breakdown.waiverDetails) {
      adjustments.push({
        id: `adj_waiv_${Date.now()}`,
        type: 'fee_waiver',
        name: `Fee Waiver: ${preview.breakdown.waiverDetails.feeTypeName}`,
        sourceId: 'waiver_policy',
        amountMinor: preview.breakdown.waiverDiscountMinor,
        isDeduction: true,
        reason: preview.breakdown.waiverDetails.reason,
      });
    }

    const newPlan: StudentFeePlan = {
      id: `sfp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: structure.organizationId,
      campusId: student.campusId || structure.campusId || 'campus_tgg_main',
      campusName: student.campusName || structure.campusName || 'Main Campus',
      academicYearId: payload.academicYearId,
      academicYearName: structure.academicYearName,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      classId: student.classSectionId || structure.classId || 'cls_general',
      className: student.gradeLevel || structure.className || 'General',
      sectionId: student.classSectionId || 'sec_general',
      sectionName: student.classSectionName || 'General Section',
      feeStructureId: structure.id,
      feeStructureName: structure.name,
      feeStructureVersion: structure.version,
      currency: structure.currency,
      lineItems,
      adjustments,
      baseMandatoryTotalMinor: preview.breakdown.baseMandatoryMinor,
      optionalAddonsTotalMinor: preview.breakdown.optionalSelectedMinor,
      totalAdjustmentsDeductionMinor: preview.breakdown.totalDeductionsMinor,
      netPlannedTotalMinor: preview.breakdown.finalPlannedAnnualMinor,
      status: payload.status || 'ACTIVE',
      notes: payload.notes,
      assignedById: session?.userId || 'system',
      assignedByName: session?.fullName || 'System User',
      assignedAt: new Date().toISOString(),
      effectiveFrom: structure.effectiveFrom,
      effectiveUntil: structure.effectiveUntil,
      updatedAt: new Date().toISOString(),
    };

    this.plans.unshift(newPlan);
    this.persist();

    auditService.log({
      action: 'FEE_PLAN_CREATED',
      entityType: 'student_fee_plan',
      entityId: newPlan.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: newPlan.campusId,
      details: {
        studentName: newPlan.studentName,
        admissionNumber: newPlan.admissionNumber,
        structure: newPlan.feeStructureName,
        netPlannedAnnual: newPlan.netPlannedTotalMinor,
      },
    });

    return newPlan;
  }

  // ----------------------------------------------------
  // Bulk Assignment for Class or Grade
  // ----------------------------------------------------
  public bulkAssignFeePlan(
    payload: {
      classSectionId?: string;
      gradeLevel?: string;
      feeStructureId: string;
      academicYearId: string;
      optedInOptionalFeeTypeIds?: string[];
      overwriteExisting?: boolean;
    },
    session?: UserSession | null
  ): { assignedCount: number; skippedCount: number; errors: string[] } {
    const allStudents = studentService.getAllStudents();
    const eligibleStudents = allStudents.filter((s) => {
      if (s.status !== 'active') return false;
      if (payload.classSectionId && s.classSectionId !== payload.classSectionId) return false;
      if (payload.gradeLevel && s.gradeLevel !== payload.gradeLevel) return false;
      return true;
    });

    let assignedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    for (const student of eligibleStudents) {
      try {
        const existing = this.plans.find(
          (p) =>
            p.studentId === student.id &&
            p.academicYearId === payload.academicYearId &&
            p.status === 'ACTIVE'
        );

        if (existing) {
          if (payload.overwriteExisting) {
            existing.status = 'CANCELLED';
            existing.notes = `Superseded by bulk plan reassignment on ${new Date().toLocaleDateString()}`;
          } else {
            skippedCount++;
            continue;
          }
        }

        this.assignFeePlan(
          {
            studentId: student.id,
            feeStructureId: payload.feeStructureId,
            academicYearId: payload.academicYearId,
            optedInOptionalFeeTypeIds: payload.optedInOptionalFeeTypeIds,
            notes: 'Bulk class enrollment fee plan assignment',
          },
          session
        );
        assignedCount++;
      } catch (err: any) {
        errors.push(`${student.fullName} (${student.admissionNumber}): ${err.message}`);
      }
    }

    return { assignedCount, skippedCount, errors };
  }

  // ----------------------------------------------------
  // Update Opt-Ins for Optional Fees
  // ----------------------------------------------------
  public updateOptionalFeeOptIns(
    planId: string,
    optedInFeeTypeIds: string[],
    session?: UserSession | null
  ): StudentFeePlan {
    const plan = this.getFeePlanById(planId);
    if (!plan) throw new Error('Fee plan not found');

    const structure = feeStructureService.getStructureById(plan.feeStructureId);
    if (!structure) throw new Error('Underlying fee structure not found');

    const preview = feeCalculationService.previewFeePlan(
      plan.studentId,
      structure,
      optedInFeeTypeIds
    );

    // Update line items opt-in status
    plan.lineItems = plan.lineItems.map((item) => ({
      ...item,
      isOptedIn: item.isMandatory || optedInFeeTypeIds.includes(item.feeTypeId),
    }));

    plan.optionalAddonsTotalMinor = preview.breakdown.optionalSelectedMinor;
    plan.netPlannedTotalMinor = preview.breakdown.finalPlannedAnnualMinor;
    plan.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      action: 'FEE_PLAN_UPDATED',
      entityType: 'student_fee_plan',
      entityId: plan.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: plan.campusId,
      details: {
        change: 'Updated optional fee opt-ins',
        optedInCount: optedInFeeTypeIds.length,
        newNetPlannedTotal: plan.netPlannedTotalMinor,
      },
    });

    return plan;
  }

  // ----------------------------------------------------
  // Lifecycle Status Transition
  // ----------------------------------------------------
  public updatePlanStatus(
    planId: string,
    status: StudentFeePlanStatus,
    reason?: string,
    session?: UserSession | null
  ): StudentFeePlan {
    const plan = this.getFeePlanById(planId);
    if (!plan) throw new Error('Fee plan not found');

    const prevStatus = plan.status;
    plan.status = status;
    if (reason) {
      plan.notes = plan.notes ? `${plan.notes} | ${reason}` : reason;
    }
    plan.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      action: status === 'ACTIVE' ? 'FEE_PLAN_ACTIVATED' : 'FEE_PLAN_CANCELLED',
      entityType: 'student_fee_plan',
      entityId: plan.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: plan.campusId,
      details: {
        previousStatus: prevStatus,
        newStatus: status,
        reason,
      },
    });

    return plan;
  }
}

export const studentFeePlanService = StudentFeePlanService.getInstance();

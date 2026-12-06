/**
 * The Great Garden School OS - Phase 12A
 * Discounts, Scholarships, Waivers, and Late Fee Service
 */

import {
  DiscountPolicy,
  Scholarship,
  ScholarshipAssignment,
  FeeWaiver,
  LateFeeRule,
} from '../../types/finance';
import {
  SEED_DISCOUNT_POLICIES,
  SEED_SCHOLARSHIPS,
  SEED_SCHOLARSHIP_ASSIGNMENTS,
  SEED_FEE_WAIVERS,
  SEED_LATE_FEE_RULES,
} from '../../db/financeSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEYS = {
  DISCOUNTS: 'tgg_discount_policies_v1',
  SCHOLARSHIPS: 'tgg_scholarships_v1',
  SCHOLARSHIP_ASGS: 'tgg_scholarship_assignments_v1',
  WAIVERS: 'tgg_fee_waivers_v1',
  LATE_FEES: 'tgg_late_fee_rules_v1',
};

export class DiscountScholarshipService {
  private static instance: DiscountScholarshipService;
  private discounts: DiscountPolicy[] = [];
  private scholarships: Scholarship[] = [];
  private scholarshipAssignments: ScholarshipAssignment[] = [];
  private waivers: FeeWaiver[] = [];
  private lateFeeRules: LateFeeRule[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): DiscountScholarshipService {
    if (!DiscountScholarshipService.instance) {
      DiscountScholarshipService.instance = new DiscountScholarshipService();
    }
    return DiscountScholarshipService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedDisc = localStorage.getItem(STORAGE_KEYS.DISCOUNTS);
      this.discounts = storedDisc ? JSON.parse(storedDisc) : [...SEED_DISCOUNT_POLICIES];

      const storedSch = localStorage.getItem(STORAGE_KEYS.SCHOLARSHIPS);
      this.scholarships = storedSch ? JSON.parse(storedSch) : [...SEED_SCHOLARSHIPS];

      const storedAsgs = localStorage.getItem(STORAGE_KEYS.SCHOLARSHIP_ASGS);
      this.scholarshipAssignments = storedAsgs
        ? JSON.parse(storedAsgs)
        : [...SEED_SCHOLARSHIP_ASSIGNMENTS];

      const storedWaivers = localStorage.getItem(STORAGE_KEYS.WAIVERS);
      this.waivers = storedWaivers ? JSON.parse(storedWaivers) : [...SEED_FEE_WAIVERS];

      const storedLate = localStorage.getItem(STORAGE_KEYS.LATE_FEES);
      this.lateFeeRules = storedLate ? JSON.parse(storedLate) : [...SEED_LATE_FEE_RULES];
    } catch (e) {
      console.error('Failed to load discounts/scholarships/waivers:', e);
      this.discounts = [...SEED_DISCOUNT_POLICIES];
      this.scholarships = [...SEED_SCHOLARSHIPS];
      this.scholarshipAssignments = [...SEED_SCHOLARSHIP_ASSIGNMENTS];
      this.waivers = [...SEED_FEE_WAIVERS];
      this.lateFeeRules = [...SEED_LATE_FEE_RULES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DISCOUNTS, JSON.stringify(this.discounts));
      localStorage.setItem(STORAGE_KEYS.SCHOLARSHIPS, JSON.stringify(this.scholarships));
      localStorage.setItem(STORAGE_KEYS.SCHOLARSHIP_ASGS, JSON.stringify(this.scholarshipAssignments));
      localStorage.setItem(STORAGE_KEYS.WAIVERS, JSON.stringify(this.waivers));
      localStorage.setItem(STORAGE_KEYS.LATE_FEES, JSON.stringify(this.lateFeeRules));
      this.notify();
    } catch (error) {
      console.error('Failed to persist discounts/scholarships/waivers:', error);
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
  // Discounts
  // ----------------------------------------------------
  public getDiscounts(): DiscountPolicy[] {
    return [...this.discounts].sort((a, b) => a.priority - b.priority);
  }

  public getDiscountById(id: string): DiscountPolicy | undefined {
    return this.discounts.find((d) => d.id === id);
  }

  public createDiscount(
    payload: Omit<DiscountPolicy, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): DiscountPolicy {
    const newDisc: DiscountPolicy = {
      ...payload,
      id: `disc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.discounts.push(newDisc);
    this.persist();

    auditService.log({
      action: 'DISCOUNT_CREATED',
      entityType: 'discount',
      entityId: newDisc.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: newDisc.campusId || 'all_campuses',
      details: { name: newDisc.name, code: newDisc.code, value: newDisc.value },
    });

    return newDisc;
  }

  public updateDiscount(
    id: string,
    updates: Partial<DiscountPolicy>,
    session?: UserSession | null
  ): DiscountPolicy {
    const idx = this.discounts.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error('Discount not found');
    const updated = { ...this.discounts[idx], ...updates };
    this.discounts[idx] = updated;
    this.persist();

    auditService.log({
      action: 'DISCOUNT_UPDATED',
      entityType: 'discount',
      entityId: updated.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: updated.campusId || 'all_campuses',
      details: { updates },
    });

    return updated;
  }

  // ----------------------------------------------------
  // Scholarships
  // ----------------------------------------------------
  public getScholarships(): Scholarship[] {
    return [...this.scholarships];
  }

  public getScholarshipById(id: string): Scholarship | undefined {
    return this.scholarships.find((s) => s.id === id);
  }

  public createScholarship(
    payload: Omit<Scholarship, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): Scholarship {
    const newSch: Scholarship = {
      ...payload,
      id: `sch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.scholarships.push(newSch);
    this.persist();

    auditService.log({
      action: 'SCHOLARSHIP_CREATED',
      entityType: 'scholarship',
      entityId: newSch.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: 'all_campuses',
      details: { name: newSch.name, code: newSch.code, type: newSch.type, value: newSch.value },
    });

    return newSch;
  }

  public getScholarshipAssignments(studentId?: string): ScholarshipAssignment[] {
    if (studentId) {
      return this.scholarshipAssignments.filter((a) => a.studentId === studentId);
    }
    return [...this.scholarshipAssignments];
  }

  public assignScholarship(
    payload: Omit<ScholarshipAssignment, 'id' | 'assignedAt'>,
    session?: UserSession | null
  ): ScholarshipAssignment {
    const newAsg: ScholarshipAssignment = {
      ...payload,
      id: `sch_asg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      assignedAt: new Date().toISOString(),
    };
    this.scholarshipAssignments.push(newAsg);
    this.persist();

    auditService.log({
      action: 'SCHOLARSHIP_ASSIGNED',
      entityType: 'scholarship_assignment',
      entityId: newAsg.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: session?.campusId || 'all_campuses',
      details: {
        studentId: newAsg.studentId,
        studentName: newAsg.studentName,
        scholarship: newAsg.scholarshipName,
      },
    });

    return newAsg;
  }

  public reviewScholarshipAssignment(
    id: string,
    decision: 'approved' | 'rejected',
    notes?: string,
    session?: UserSession | null
  ): ScholarshipAssignment {
    const idx = this.scholarshipAssignments.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Scholarship assignment not found');

    const updated: ScholarshipAssignment = {
      ...this.scholarshipAssignments[idx],
      status: decision,
      approvedById: session?.userId,
      approvedByName: session?.fullName,
      approvedAt: new Date().toISOString(),
      rejectionReason: decision === 'rejected' ? notes : undefined,
    };

    this.scholarshipAssignments[idx] = updated;
    this.persist();

    auditService.log({
      action: decision === 'approved' ? 'SCHOLARSHIP_APPROVED' : 'SCHOLARSHIP_REJECTED',
      entityType: 'scholarship_assignment',
      entityId: updated.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: session?.campusId || 'all_campuses',
      details: { decision, notes },
    });

    return updated;
  }

  // ----------------------------------------------------
  // Fee Waivers
  // ----------------------------------------------------
  public getWaivers(studentId?: string): FeeWaiver[] {
    if (studentId) {
      return this.waivers.filter((w) => w.studentId === studentId);
    }
    return [...this.waivers];
  }

  public createWaiver(
    payload: Omit<FeeWaiver, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): FeeWaiver {
    const newWaiver: FeeWaiver = {
      ...payload,
      id: `waiver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.waivers.push(newWaiver);
    this.persist();

    auditService.log({
      action: 'WAIVER_CREATED',
      entityType: 'fee_waiver',
      entityId: newWaiver.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: newWaiver.campusId,
      details: {
        student: newWaiver.studentName,
        feeType: newWaiver.feeTypeName,
        value: newWaiver.value,
        type: newWaiver.waiverType,
      },
    });

    return newWaiver;
  }

  public reviewWaiver(
    id: string,
    status: 'approved' | 'rejected',
    approvalNotes?: string,
    session?: UserSession | null
  ): FeeWaiver {
    const idx = this.waivers.findIndex((w) => w.id === id);
    if (idx === -1) throw new Error('Waiver not found');

    const updated: FeeWaiver = {
      ...this.waivers[idx],
      status,
      approvedById: session?.userId,
      approvedByName: session?.fullName,
      approvedAt: new Date().toISOString(),
      approvalNotes,
    };

    this.waivers[idx] = updated;
    this.persist();

    auditService.log({
      action: status === 'approved' ? 'WAIVER_APPROVED' : 'WAIVER_REJECTED',
      entityType: 'fee_waiver',
      entityId: updated.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: updated.campusId,
      details: { status, approvalNotes },
    });

    return updated;
  }

  // ----------------------------------------------------
  // Late Fee Rules
  // ----------------------------------------------------
  public getLateFeeRules(): LateFeeRule[] {
    return [...this.lateFeeRules];
  }

  public updateLateFeeRule(
    id: string,
    updates: Partial<LateFeeRule>,
    session?: UserSession | null
  ): LateFeeRule {
    const idx = this.lateFeeRules.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Late fee rule not found');

    const updated = { ...this.lateFeeRules[idx], ...updates };
    this.lateFeeRules[idx] = updated;
    this.persist();

    auditService.log({
      action: 'LATE_FEE_POLICY_CHANGED',
      entityType: 'late_fee_rule',
      entityId: updated.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: updated.campusId || 'all_campuses',
      details: { updates },
    });

    return updated;
  }
}

export const discountScholarshipService = DiscountScholarshipService.getInstance();

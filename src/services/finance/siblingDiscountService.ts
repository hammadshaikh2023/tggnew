/**
 * The Great Garden School OS - Phase 12A
 * Sibling Discount Service
 * Discovers and validates siblings based on real verified family/guardian relationships,
 * not simplistic surname guessing.
 */

import { SiblingDiscountPolicy } from '../../types/finance';
import { SEED_SIBLING_POLICY } from '../../db/financeSeeds';
import { studentService } from '../students/studentService';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const SIBLING_STORAGE_KEY = 'tgg_sibling_discount_policy_v1';

export interface VerifiedSiblingInfo {
  siblingCount: number;
  birthOrder: number; // 1 = oldest, 2 = second oldest, etc.
  discountPercentage: number;
  policyApplied: boolean;
  sharedGuardianName?: string;
  siblings: {
    id: string;
    name: string;
    admissionNumber: string;
    className: string;
    dateOfBirth?: string;
    isCurrentStudent: boolean;
    birthOrder: number;
    discountPercentage: number;
  }[];
}

export class SiblingDiscountService {
  private static instance: SiblingDiscountService;
  private policy: SiblingDiscountPolicy;
  private listeners: (() => void)[] = [];

  private constructor() {
    this.policy = this.loadFromStorage();
  }

  public static getInstance(): SiblingDiscountService {
    if (!SiblingDiscountService.instance) {
      SiblingDiscountService.instance = new SiblingDiscountService();
    }
    return SiblingDiscountService.instance;
  }

  private loadFromStorage(): SiblingDiscountPolicy {
    try {
      const stored = localStorage.getItem(SIBLING_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
    return { ...SEED_SIBLING_POLICY };
  }

  private persist(): void {
    try {
      localStorage.setItem(SIBLING_STORAGE_KEY, JSON.stringify(this.policy));
      this.notify();
    } catch (error) {
      console.error('Failed to persist sibling policy:', error);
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

  public getPolicy(): SiblingDiscountPolicy {
    return { ...this.policy };
  }

  public updatePolicy(updates: Partial<SiblingDiscountPolicy>, session?: UserSession | null): SiblingDiscountPolicy {
    this.policy = {
      ...this.policy,
      ...updates,
    };
    this.persist();

    auditService.log({
      action: 'SIBLING_POLICY_CHANGED',
      entityType: 'sibling_policy',
      entityId: this.policy.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: 'all_campuses',
      details: { updates },
    });

    return { ...this.policy };
  }

  /**
   * Evaluates verified siblings for a specific student using guardian graph links
   */
  public evaluateSiblingsForStudent(studentId: string): VerifiedSiblingInfo {
    const allStudents = studentService.getAllStudents();
    const currentStudent = allStudents.find((s) => s.id === studentId);

    if (!currentStudent || !currentStudent.guardians || currentStudent.guardians.length === 0) {
      return {
        siblingCount: 1,
        birthOrder: 1,
        discountPercentage: 0,
        policyApplied: false,
        siblings: [],
      };
    }

    // Extract guardian IDs
    const currentGuardianIds = new Set(
      currentStudent.guardians
        .map((g) => g.guardianId || (g as any).guardian?.id)
        .filter(Boolean)
    );

    if (currentGuardianIds.size === 0) {
      return {
        siblingCount: 1,
        birthOrder: 1,
        discountPercentage: 0,
        policyApplied: false,
        siblings: [],
      };
    }

    // Find all active students who share at least one verified guardian
    const siblingStudents = allStudents.filter((other) => {
      if (other.status !== 'active') return false;
      if (!other.guardians || other.guardians.length === 0) return false;
      return other.guardians.some((og) => {
        const id = og.guardianId || (og as any).guardian?.id;
        return id && currentGuardianIds.has(id);
      });
    });

    if (siblingStudents.length <= 1) {
      return {
        siblingCount: 1,
        birthOrder: 1,
        discountPercentage: 0,
        policyApplied: false,
        siblings: [
          {
            id: currentStudent.id,
            name: currentStudent.fullName,
            admissionNumber: currentStudent.admissionNumber,
            className: currentStudent.gradeLevel || 'Standard',
            dateOfBirth: currentStudent.dateOfBirth,
            isCurrentStudent: true,
            birthOrder: 1,
            discountPercentage: 0,
          },
        ],
      };
    }

    // Sort siblings by birth date ascending (oldest first)
    // If birth date missing, fallback to admission date
    siblingStudents.sort((a, b) => {
      const dobA = a.dateOfBirth ? new Date(a.dateOfBirth).getTime() : 0;
      const dobB = b.dateOfBirth ? new Date(b.dateOfBirth).getTime() : 0;
      if (dobA && dobB) return dobA - dobB;
      const admA = a.admissionDate ? new Date(a.admissionDate).getTime() : 0;
      const admB = b.admissionDate ? new Date(b.admissionDate).getTime() : 0;
      return admA - admB;
    });

    const siblingsList = siblingStudents.map((sib, index) => {
      const order = index + 1;
      const tier = this.policy.tiers.find((t) => t.childOrder === order) ||
        this.policy.tiers[this.policy.tiers.length - 1]; // last tier if 3rd+
      const discount = this.policy.isEnabled && tier ? tier.discountPercentage : 0;

      return {
        id: sib.id,
        name: sib.fullName,
        admissionNumber: sib.admissionNumber,
        className: sib.gradeLevel || 'Standard',
        dateOfBirth: sib.dateOfBirth,
        isCurrentStudent: sib.id === currentStudent.id,
        birthOrder: order,
        discountPercentage: discount,
      };
    });

    const currentSiblingEntry = siblingsList.find((s) => s.id === currentStudent.id);
    const birthOrder = currentSiblingEntry ? currentSiblingEntry.birthOrder : 1;
    const discountPercentage = currentSiblingEntry ? currentSiblingEntry.discountPercentage : 0;

    const primaryGuardian = currentStudent.guardians.find((g) => g.isPrimary) || currentStudent.guardians[0];
    const guardianName = (primaryGuardian as any).guardian?.fullName || 'Verified Family Guardian';

    return {
      siblingCount: siblingStudents.length,
      birthOrder,
      discountPercentage,
      policyApplied: this.policy.isEnabled && discountPercentage > 0,
      sharedGuardianName: guardianName,
      siblings: siblingsList,
    };
  }
}

export const siblingDiscountService = SiblingDiscountService.getInstance();

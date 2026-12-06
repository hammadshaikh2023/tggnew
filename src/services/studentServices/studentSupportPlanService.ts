/**
 * The Great Garden School OS - Student Support Plan Service
 * Manages structured educational and behavioral student support plans with milestones and reviews.
 */

import { StudentSupportPlan, SupportPlanStatus } from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_SUPPORT_PLANS } from './studentServicesSeedData';

const SSP_STORAGE_KEY = 'tgg_student_support_plans_v1';

export class StudentSupportPlanService {
  private static instance: StudentSupportPlanService;
  private plans: StudentSupportPlan[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentSupportPlanService {
    if (!StudentSupportPlanService.instance) {
      StudentSupportPlanService.instance = new StudentSupportPlanService();
    }
    return StudentSupportPlanService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(SSP_STORAGE_KEY);
      this.plans = stored ? JSON.parse(stored) : [...SEED_SUPPORT_PLANS];
    } catch {
      this.plans = [...SEED_SUPPORT_PLANS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(SSP_STORAGE_KEY, JSON.stringify(this.plans));
    } catch (err) {
      console.warn('Failed to persist student support plans:', err);
    }
    this.notify();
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

  public generatePlanNumber(year = new Date().getFullYear()): string {
    const prefix = `TGG-SSP-${year}-`;
    const yearPlans = this.plans.filter((p) => p.planNumber.startsWith(prefix));
    let maxSeq = 14;
    yearPlans.forEach((p) => {
      const seq = parseInt(p.planNumber.replace(prefix, ''), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    });
    return `${prefix}${(maxSeq + 1).toString().padStart(4, '0')}`;
  }

  public getPlans(filter?: {
    organizationId?: string;
    campusId?: string;
    studentId?: string;
    caseId?: string;
    status?: SupportPlanStatus;
  }): StudentSupportPlan[] {
    let result = [...this.plans];

    if (filter?.organizationId) {
      result = result.filter((p) => p.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((p) => p.campusId === filter.campusId);
    }
    if (filter?.studentId) {
      result = result.filter((p) => p.studentId === filter.studentId);
    }
    if (filter?.caseId) {
      result = result.filter((p) => p.caseId === filter.caseId);
    }
    if (filter?.status) {
      result = result.filter((p) => p.status === filter.status);
    }

    return result.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  }

  public getPlanById(id: string): StudentSupportPlan | undefined {
    return this.plans.find((p) => p.id === id);
  }

  public createPlan(
    payload: Omit<StudentSupportPlan, 'id' | 'planNumber' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentSupportPlan {
    const planNumber = this.generatePlanNumber();
    const now = new Date().toISOString();

    const plan: StudentSupportPlan = {
      ...payload,
      id: `ssp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      planNumber,
      createdAt: now,
      updatedAt: now,
    };

    this.plans.unshift(plan);
    this.persist();

    auditService.log({
      organizationId: plan.organizationId,
      campusId: plan.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: plan.id,
      entityName: `${plan.planNumber} (${plan.studentName})`,
      changesSummary: `Established student support plan #${plan.planNumber} for ${plan.studentName}`,
      status: 'SUCCESS',
    });

    return plan;
  }

  public toggleActionMilestone(
    planId: string,
    actionId: string,
    session?: UserSession | null
  ): StudentSupportPlan {
    const plan = this.getPlanById(planId);
    if (!plan) throw new Error('Support plan not found');

    const act = plan.actions.find((a) => a.id === actionId);
    if (!act) throw new Error('Milestone action not found');

    act.isCompleted = !act.isCompleted;
    act.completedAt = act.isCompleted ? new Date().toISOString() : undefined;
    plan.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      organizationId: plan.organizationId,
      campusId: plan.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: plan.id,
      entityName: plan.planNumber,
      changesSummary: `Toggled milestone action "${act.description}" to ${act.isCompleted ? 'COMPLETED' : 'PENDING'}`,
      status: 'SUCCESS',
    });

    return plan;
  }

  public updatePlanStatus(
    id: string,
    status: SupportPlanStatus,
    outcomeSummary?: string,
    session?: UserSession | null
  ): StudentSupportPlan {
    const plan = this.getPlanById(id);
    if (!plan) throw new Error('Support plan not found');

    plan.status = status;
    plan.updatedAt = new Date().toISOString();
    if (outcomeSummary) plan.outcomeSummary = outcomeSummary;

    this.persist();

    auditService.log({
      organizationId: plan.organizationId,
      campusId: plan.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: plan.id,
      entityName: plan.planNumber,
      changesSummary: `Updated support plan #${plan.planNumber} status to ${status}`,
      status: 'SUCCESS',
    });

    return plan;
  }
}

export const studentSupportPlanService = StudentSupportPlanService.getInstance();

/**
 * The Great Garden School OS - Admission Evaluation Plan Service
 * Multi-tenant, version-controlled evaluation plans, criteria, rubrics, and thresholds.
 */

import {
  AdmissionEvaluationPlan,
  AdmissionEvaluationPlanStatus,
  EvaluationCriterion,
  EvaluationCriterionCategory,
  EvaluationMethod,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY = 'tgg_admissions_evaluation_plans';

class AdmissionEvaluationPlanService {
  private plans: AdmissionEvaluationPlan[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.plans = JSON.parse(stored);
      }
    } catch {
      this.plans = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.plans));
    } catch (e) {
      console.warn('Failed to persist admission evaluation plans', e);
    }
  }

  public getPlans(filter?: {
    organizationId?: string;
    campusId?: string;
    admissionCycleId?: string;
    admissionOfferingId?: string;
    status?: AdmissionEvaluationPlanStatus;
  }): AdmissionEvaluationPlan[] {
    return this.plans.filter((p) => {
      if (filter?.organizationId && p.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && p.campusId !== filter.campusId && p.campusId !== 'all') return false;
      if (filter?.admissionCycleId && p.admissionCycleId !== filter.admissionCycleId) return false;
      if (filter?.admissionOfferingId && p.admissionOfferingId !== filter.admissionOfferingId) return false;
      if (filter?.status && p.status !== filter.status) return false;
      return true;
    });
  }

  public getPlanById(id: string): AdmissionEvaluationPlan | undefined {
    return this.plans.find((p) => p.id === id);
  }

  public getActivePlanForOffering(offeringId: string): AdmissionEvaluationPlan | undefined {
    return this.plans.find((p) => p.admissionOfferingId === offeringId && p.status === 'ACTIVE');
  }

  public createPlan(
    planData: Omit<AdmissionEvaluationPlan, 'id' | 'version' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): AdmissionEvaluationPlan {
    const newPlan: AdmissionEvaluationPlan = {
      ...planData,
      id: `eval_plan_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.plans.push(newPlan);
    this.persist();

    auditService.log(
      getAuditSession(session, planData.createdBy),
      'ADMISSION_EVALUATION_PLAN_CREATED' as any,
      'AdmissionEvaluationPlan' as any,
      newPlan.id,
      newPlan.name,
      {
        cycleId: newPlan.admissionCycleId,
        offeringId: newPlan.admissionOfferingId,
        version: newPlan.version,
        criteriaCount: newPlan.criteria.length,
      }
    );

    return newPlan;
  }

  /**
   * Versioned update: Active plans cannot be silently changed.
   * If an active plan requires modifications, a new version is created.
   */
  public updatePlan(
    id: string,
    updates: Partial<AdmissionEvaluationPlan>,
    session?: UserSession | null,
    forceNewVersion: boolean = false
  ): AdmissionEvaluationPlan {
    const existingIndex = this.plans.findIndex((p) => p.id === id);
    if (existingIndex === -1) {
      throw new Error(`Evaluation plan with id ${id} not found.`);
    }

    const currentPlan = this.plans[existingIndex];

    // If active and structural changes are made, or forceNewVersion is true, create new version
    if ((currentPlan.status === 'ACTIVE' && (updates.criteria || updates.passingThreshold)) || forceNewVersion) {
      return this.createVersionedPlan(currentPlan, updates, session);
    }

    const updatedPlan: AdmissionEvaluationPlan = {
      ...currentPlan,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: session?.fullName || 'Admissions Administrator',
    };

    this.plans[existingIndex] = updatedPlan;
    this.persist();

    auditService.log(
      getAuditSession(session, updatedPlan.updatedBy),
      'ADMISSION_EVALUATION_PLAN_UPDATED' as any,
      'AdmissionEvaluationPlan' as any,
      updatedPlan.id,
      updatedPlan.name,
      { version: updatedPlan.version, status: updatedPlan.status }
    );

    return updatedPlan;
  }

  public createVersionedPlan(
    basePlan: AdmissionEvaluationPlan,
    modifications: Partial<AdmissionEvaluationPlan>,
    session?: UserSession | null
  ): AdmissionEvaluationPlan {
    const newVersionPlan: AdmissionEvaluationPlan = {
      ...basePlan,
      ...modifications,
      id: `eval_plan_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      version: basePlan.version + 1,
      name: modifications.name || `${basePlan.name} (v${basePlan.version + 1})`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session?.fullName || 'Admissions Administrator',
      updatedBy: session?.fullName || 'Admissions Administrator',
    };

    // Close or archive the old plan if new plan is active
    if (newVersionPlan.status === 'ACTIVE') {
      basePlan.status = 'CLOSED';
      basePlan.updatedAt = new Date().toISOString();
    }

    this.plans.push(newVersionPlan);
    this.persist();

    auditService.log(
      getAuditSession(session, newVersionPlan.createdBy),
      'ADMISSION_EVALUATION_PLAN_CREATED' as any,
      'AdmissionEvaluationPlan' as any,
      newVersionPlan.id,
      newVersionPlan.name,
      {
        previousPlanId: basePlan.id,
        previousVersion: basePlan.version,
        newVersion: newVersionPlan.version,
      }
    );

    return newVersionPlan;
  }

  public setStatus(
    id: string,
    status: AdmissionEvaluationPlanStatus,
    session?: UserSession | null
  ): AdmissionEvaluationPlan {
    const plan = this.plans.find((p) => p.id === id);
    if (!plan) throw new Error(`Plan ${id} not found.`);

    // If activating this plan, deactivate other active plans for the same offering
    if (status === 'ACTIVE') {
      this.plans.forEach((p) => {
        if (p.admissionOfferingId === plan.admissionOfferingId && p.id !== id && p.status === 'ACTIVE') {
          p.status = 'CLOSED';
          p.updatedAt = new Date().toISOString();
        }
      });
    }

    plan.status = status;
    plan.updatedAt = new Date().toISOString();
    plan.updatedBy = session?.fullName || 'Admissions Administrator';
    this.persist();

    auditService.log(
      getAuditSession(session, plan.updatedBy),
      'ADMISSION_EVALUATION_PLAN_STATUS_CHANGED' as any,
      'AdmissionEvaluationPlan' as any,
      plan.id,
      plan.name,
      { newStatus: status }
    );

    return plan;
  }

  public seedPlans(seedList: AdmissionEvaluationPlan[]): void {
    if (this.plans.length === 0) {
      this.plans = [...seedList];
      this.persist();
    }
  }
}

export const admissionEvaluationPlanService = new AdmissionEvaluationPlanService();

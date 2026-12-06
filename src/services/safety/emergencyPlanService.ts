/**
 * The Great Garden School OS - Emergency Plan Service
 * Phase 19C: Campus safety plans, SOPs, step-by-step procedures,
 * mandatory actions, review compliance, and plan activations.
 */

import { EmergencyPlan, EmergencyPlanStatus, EmergencyProcedureStep } from '../../types/safety';
import { SEED_EMERGENCY_PLANS } from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_safety_emergency_plans_v1';

export class EmergencyPlanService {
  private plans: EmergencyPlan[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.plans = JSON.parse(stored);
      } else {
        this.plans = [...SEED_EMERGENCY_PLANS];
        this.saveToStorage();
      }
    } catch {
      this.plans = [...SEED_EMERGENCY_PLANS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.plans));
    } catch {
      // ignore
    }
  }

  public getPlans(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: EmergencyPlanStatus;
      incidentType?: string;
      search?: string;
    }
  ): EmergencyPlan[] {
    return this.plans.filter((p) => {
      if (organizationId && p.organizationId !== organizationId) return false;
      if (filters?.campusId && p.campusId !== filters.campusId) return false;
      if (filters?.status && p.status !== filters.status) return false;
      if (filters?.incidentType && p.incidentType !== filters.incidentType) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          p.planNumber.toLowerCase().includes(query) ||
          p.title.toLowerCase().includes(query) ||
          p.incidentType.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }

  public getPlanById(id: string): EmergencyPlan | undefined {
    return this.plans.find((p) => p.id === id);
  }

  public createPlan(
    payload: {
      campusId: string;
      title: string;
      incidentType: EmergencyPlan['incidentType'];
      procedures: EmergencyProcedureStep[];
      ownerName: string;
      ownerTitle: string;
      reviewMonths: number;
    },
    session: UserSession
  ): EmergencyPlan {
    const year = new Date().getFullYear();
    const sequence = String(this.plans.length + 1).padStart(6, '0');
    const planNumber = `TGG-PLAN-${year}-${sequence}`;
    const id = `plan-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date();
    const effectiveDate = now.toISOString().split('T')[0];

    const nextReview = new Date();
    nextReview.setMonth(nextReview.getMonth() + payload.reviewMonths);
    const reviewDate = nextReview.toISOString().split('T')[0];

    const newPlan: EmergencyPlan = {
      id,
      planNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      title: payload.title,
      incidentType: payload.incidentType,
      version: 1,
      status: 'APPROVED',
      effectiveDate,
      reviewDate,
      ownerName: payload.ownerName || session.name || 'Safety Director',
      ownerTitle: payload.ownerTitle || 'Lead Safety Officer',
      procedures: payload.procedures,
      designatedRoles: [
        { role: 'INCIDENT_COMMANDER', defaultTitle: 'Principal / Safety Director' },
        { role: 'SAFETY_OFFICER', defaultTitle: 'Facilities Lead' },
      ],
      assemblyPointIds: ['ap-1', 'ap-2'],
      communicationTemplates: [
        {
          stage: 'INITIAL_ALERT',
          channel: 'ALL',
          templateText: `EMERGENCY ALERT: ${payload.title} activated. Follow faculty instructions.`,
        },
      ],
      checklist: [
        { id: 'chk-1', task: 'Verify all students cleared hallways', required: true },
        { id: 'chk-2', task: 'Assemble emergency communication post', required: true },
      ],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.plans.unshift(newPlan);
    this.saveToStorage();

    auditService.logAction(
      session,
      'create',
      'safety',
      newPlan.id,
      `Emergency Action Plan created: ${planNumber} (${payload.title})`
    );

    return newPlan;
  }

  public updatePlan(
    id: string,
    updates: Partial<EmergencyPlan>,
    session: UserSession
  ): EmergencyPlan {
    const index = this.plans.findIndex((p) => p.id === id);
    if (index === -1) throw new Error(`Plan not found: ${id}`);

    const existing = this.plans[index];
    const updated: EmergencyPlan = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.plans[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'edit',
      'safety',
      existing.id,
      `Emergency Plan updated: ${existing.planNumber}`
    );

    return updated;
  }
}

export const emergencyPlanService = new EmergencyPlanService();

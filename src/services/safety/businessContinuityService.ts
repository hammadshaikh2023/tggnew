/**
 * The Great Garden School OS - Business Continuity & Emergency Closures Service
 * Phase 19C: Mission-critical educational operations, RTO/RPO targets,
 * emergency school closures, distance learning pivots, and recovery checklists.
 */

import {
  BusinessContinuityPlan,
  ContinuityRecoveryTask,
  EmergencyClosure,
  EmergencyClosureScope,
} from '../../types/safety';
import {
  SEED_BUSINESS_CONTINUITY_PLANS,
  SEED_CONTINUITY_RECOVERY_TASKS,
} from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_BCP = 'tgg_safety_bcp_v1';
const STORAGE_KEY_TASKS = 'tgg_safety_bcp_tasks_v1';
const STORAGE_KEY_CLOSURES = 'tgg_safety_closures_v1';

export class BusinessContinuityService {
  private plans: BusinessContinuityPlan[] = [];
  private recoveryTasks: ContinuityRecoveryTask[] = [];
  private closures: EmergencyClosure[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedPlans = localStorage.getItem(STORAGE_KEY_BCP);
      if (storedPlans) {
        this.plans = JSON.parse(storedPlans);
      } else {
        this.plans = [...SEED_BUSINESS_CONTINUITY_PLANS];
        this.savePlansToStorage();
      }

      const storedTasks = localStorage.getItem(STORAGE_KEY_TASKS);
      if (storedTasks) {
        this.recoveryTasks = JSON.parse(storedTasks);
      } else {
        this.recoveryTasks = [...SEED_CONTINUITY_RECOVERY_TASKS];
        this.saveTasksToStorage();
      }

      const storedClosures = localStorage.getItem(STORAGE_KEY_CLOSURES);
      if (storedClosures) {
        this.closures = JSON.parse(storedClosures);
      }
    } catch {
      this.plans = [...SEED_BUSINESS_CONTINUITY_PLANS];
      this.recoveryTasks = [...SEED_CONTINUITY_RECOVERY_TASKS];
    }
  }

  private savePlansToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_BCP, JSON.stringify(this.plans));
    } catch {
      // ignore
    }
  }

  private saveTasksToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(this.recoveryTasks));
    } catch {
      // ignore
    }
  }

  private saveClosuresToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CLOSURES, JSON.stringify(this.closures));
    } catch {
      // ignore
    }
  }

  // ==========================================
  // CONTINUITY PLANS & TASKS
  // ==========================================

  public getPlans(organizationId: string, campusId?: string): BusinessContinuityPlan[] {
    return this.plans.filter((p) => {
      if (organizationId && p.organizationId !== organizationId) return false;
      if (campusId && p.campusId !== campusId) return false;
      return true;
    });
  }

  public getPlanById(id: string): BusinessContinuityPlan | undefined {
    return this.plans.find((p) => p.id === id);
  }

  public getRecoveryTasks(organizationId: string, functionName?: string): ContinuityRecoveryTask[] {
    return this.recoveryTasks.filter((t) => {
      if (organizationId && t.organizationId !== organizationId) return false;
      if (functionName && t.functionName !== functionName) return false;
      return true;
    });
  }

  public updateRecoveryTaskStatus(
    taskId: string,
    status: ContinuityRecoveryTask['status'],
    session: UserSession
  ): ContinuityRecoveryTask {
    const task = this.recoveryTasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`Task not found: ${taskId}`);

    task.status = status;
    if (status === 'COMPLETED') {
      task.completedAt = new Date().toISOString();
    }
    this.saveTasksToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      task.id,
      `Continuity recovery task "${task.taskTitle}" status updated to ${status}`
    );

    return task;
  }

  // ==========================================
  // EMERGENCY CLOSURES
  // ==========================================

  public getClosures(organizationId: string, campusId?: string): EmergencyClosure[] {
    return this.closures.filter((c) => {
      if (organizationId && c.organizationId !== organizationId) return false;
      if (campusId && c.campusId !== campusId) return false;
      return true;
    });
  }

  public declareEmergencyClosure(
    payload: {
      campusId: string;
      reason: string;
      scope: EmergencyClosureScope;
      affectedBuildings?: string[];
      closureStartDate: string;
      expectedReopenDate?: string;
      pivotToRemoteLearning: boolean;
      remoteLearningPlatform?: string;
      instructions: string;
    },
    session: UserSession
  ): EmergencyClosure {
    const year = new Date().getFullYear();
    const closureNumber = `TGG-CLS-${year}-${String(this.closures.length + 1).padStart(6, '0')}`;
    const id = `cls-${Date.now()}`;
    const now = new Date().toISOString();

    const newClosure: EmergencyClosure = {
      id,
      closureNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      reason: payload.reason,
      closureScope: payload.scope,
      affectedBuildings: payload.affectedBuildings,
      effectiveFrom: payload.closureStartDate,
      effectiveTo: payload.expectedReopenDate || '',
      authorizedBy: session.fullName || 'Superintendent / Board Chair',
      authorizedTitle: 'Superintendent',
      approvedAt: now,
      academicCalendarImpacted: payload.pivotToRemoteLearning,
      status: 'ACTIVE',
      reopeningNotes: payload.instructions,
      createdAt: now,
      updatedAt: now,
    };

    this.closures.unshift(newClosure);
    this.saveClosuresToStorage();

    auditService.logAction(
      session,
      'create',
      'safety',
      newClosure.id,
      `Emergency Closure declared: ${closureNumber} (${payload.scope}) - Reason: ${payload.reason}`
    );

    return newClosure;
  }

  public liftClosure(closureId: string, reopenNotes: string, session: UserSession): EmergencyClosure {
    const closure = this.closures.find((c) => c.id === closureId);
    if (!closure) throw new Error(`Closure not found: ${closureId}`);

    const now = new Date().toISOString();
    closure.status = 'ENDED';
    closure.effectiveTo = now;
    closure.reopeningNotes = `${closure.reopeningNotes ? closure.reopeningNotes + '\n\n' : ''}[REOPENING NOTES]: ${reopenNotes}`;
    closure.updatedAt = now;

    this.saveClosuresToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      closure.id,
      `Emergency closure ${closure.closureNumber} ended. Campus reopened.`
    );

    return closure;
  }
}

export const businessContinuityService = new BusinessContinuityService();

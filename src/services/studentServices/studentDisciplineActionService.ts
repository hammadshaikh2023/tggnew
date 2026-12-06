/**
 * The Great Garden School OS - Student Discipline & Restorative Action Service
 * Manages formal actions, warnings, behavior agreements, and restorative mediation workflows.
 */

import {
  StudentDisciplineAction,
  StudentRestorativeAction,
  DisciplineActionStatus,
  RestorativeOutcome,
} from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_DISCIPLINE_ACTIONS,
  SEED_RESTORATIVE_ACTIONS,
} from './studentServicesSeedData';

const ACTIONS_STORAGE_KEY = 'tgg_discipline_actions_v1';
const RESTORATIVE_STORAGE_KEY = 'tgg_restorative_actions_v1';

export class StudentDisciplineActionService {
  private static instance: StudentDisciplineActionService;
  private actions: StudentDisciplineAction[] = [];
  private restorativeActions: StudentRestorativeAction[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentDisciplineActionService {
    if (!StudentDisciplineActionService.instance) {
      StudentDisciplineActionService.instance = new StudentDisciplineActionService();
    }
    return StudentDisciplineActionService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedActions = localStorage.getItem(ACTIONS_STORAGE_KEY);
      this.actions = storedActions ? JSON.parse(storedActions) : [...SEED_DISCIPLINE_ACTIONS];

      const storedRest = localStorage.getItem(RESTORATIVE_STORAGE_KEY);
      this.restorativeActions = storedRest ? JSON.parse(storedRest) : [...SEED_RESTORATIVE_ACTIONS];
    } catch {
      this.actions = [...SEED_DISCIPLINE_ACTIONS];
      this.restorativeActions = [...SEED_RESTORATIVE_ACTIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(this.actions));
      localStorage.setItem(RESTORATIVE_STORAGE_KEY, JSON.stringify(this.restorativeActions));
    } catch (err) {
      console.warn('Failed to persist discipline and restorative actions:', err);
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

  // ==========================================
  // DISCIPLINE ACTIONS & WARNINGS
  // ==========================================
  public getActions(filter?: {
    caseId?: string;
    studentId?: string;
    status?: DisciplineActionStatus;
    warningLevel?: StudentDisciplineAction['warningLevel'];
  }): StudentDisciplineAction[] {
    let result = [...this.actions];

    if (filter?.caseId) {
      result = result.filter((a) => a.caseId === filter.caseId);
    }
    if (filter?.studentId) {
      result = result.filter((a) => a.studentId === filter.studentId);
    }
    if (filter?.status) {
      result = result.filter((a) => a.status === filter.status);
    }
    if (filter?.warningLevel && filter.warningLevel !== 'NONE') {
      result = result.filter((a) => a.warningLevel === filter.warningLevel);
    }

    return result.sort((a, b) => new Date(b.issuedDate).getTime() - new Date(a.issuedDate).getTime());
  }

  public createAction(
    payload: Omit<StudentDisciplineAction, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentDisciplineAction {
    const now = new Date().toISOString();
    const action: StudentDisciplineAction = {
      ...payload,
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    this.actions.unshift(action);
    this.persist();

    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: action.id,
      entityName: `${action.actionType} (${action.studentName})`,
      changesSummary: `Issued ${action.actionType} (${action.warningLevel || 'STANDARD'}) to ${action.studentName}`,
      status: 'SUCCESS',
    });

    return action;
  }

  public updateActionStatus(
    id: string,
    status: DisciplineActionStatus,
    session?: UserSession | null
  ): StudentDisciplineAction {
    const action = this.actions.find((a) => a.id === id);
    if (!action) throw new Error('Action not found');

    action.status = status;
    action.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: action.id,
      entityName: action.actionType,
      changesSummary: `Updated action ${action.actionType} status to ${status}`,
      status: 'SUCCESS',
    });

    return action;
  }

  // ==========================================
  // RESTORATIVE ACTIONS
  // ==========================================
  public getRestorativeActions(filter?: {
    caseId?: string;
    studentId?: string;
    outcome?: RestorativeOutcome;
  }): StudentRestorativeAction[] {
    let result = [...this.restorativeActions];

    if (filter?.caseId) {
      result = result.filter((r) => r.caseId === filter.caseId);
    }
    if (filter?.studentId) {
      result = result.filter((r) => r.studentId === filter.studentId);
    }
    if (filter?.outcome) {
      result = result.filter((r) => r.outcome === filter.outcome);
    }

    return result.sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime());
  }

  public createRestorativeAction(
    payload: Omit<StudentRestorativeAction, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentRestorativeAction {
    const now = new Date().toISOString();
    const rest: StudentRestorativeAction = {
      ...payload,
      id: `rest_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    this.restorativeActions.unshift(rest);
    this.persist();

    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'counselor',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: rest.id,
      entityName: `${rest.restorativeType} (${rest.studentName})`,
      changesSummary: `Created restorative action ${rest.restorativeType} for ${rest.studentName}`,
      status: 'SUCCESS',
    });

    return rest;
  }

  public completeRestorativeAction(
    id: string,
    outcome: RestorativeOutcome,
    reflectionNotes?: string,
    session?: UserSession | null
  ): StudentRestorativeAction {
    const rest = this.restorativeActions.find((r) => r.id === id);
    if (!rest) throw new Error('Restorative action not found');

    rest.outcome = outcome;
    rest.completedAt = new Date().toISOString();
    rest.updatedAt = new Date().toISOString();
    if (reflectionNotes) rest.reflectionNotes = reflectionNotes;

    this.persist();

    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorRole: session?.activeRole || 'counselor',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: rest.id,
      entityName: rest.restorativeType,
      changesSummary: `Concluded restorative action ${rest.restorativeType} with outcome: ${outcome}`,
      status: 'SUCCESS',
    });

    return rest;
  }
}

export const studentDisciplineActionService = StudentDisciplineActionService.getInstance();

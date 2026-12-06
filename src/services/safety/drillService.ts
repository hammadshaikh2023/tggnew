/**
 * The Great Garden School OS - Safety Drill Service
 * Phase 19C: Evacuation drills, fire drills, lockdown/shelter-in-place exercises,
 * timing benchmarks, participant headcounts, and corrective actions.
 */

import {
  SafetyDrill,
  SafetyDrillType,
  DrillStatus,
  DrillObservation,
  SafetyCorrectiveAction,
} from '../../types/safety';
import {
  SEED_SAFETY_DRILLS,
  SEED_CORRECTIVE_ACTIONS,
} from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_DRILLS = 'tgg_safety_drills_v1';
const STORAGE_KEY_ACTIONS = 'tgg_safety_corrective_actions_v1';

export class DrillService {
  private drills: SafetyDrill[] = [];
  private correctiveActions: SafetyCorrectiveAction[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedDrills = localStorage.getItem(STORAGE_KEY_DRILLS);
      if (storedDrills) {
        this.drills = JSON.parse(storedDrills);
      } else {
        this.drills = [...SEED_SAFETY_DRILLS];
        this.saveDrillsToStorage();
      }

      const storedActions = localStorage.getItem(STORAGE_KEY_ACTIONS);
      if (storedActions) {
        this.correctiveActions = JSON.parse(storedActions);
      } else {
        this.correctiveActions = [...SEED_CORRECTIVE_ACTIONS];
        this.saveActionsToStorage();
      }
    } catch {
      this.drills = [...SEED_SAFETY_DRILLS];
      this.correctiveActions = [...SEED_CORRECTIVE_ACTIONS];
    }
  }

  private saveDrillsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_DRILLS, JSON.stringify(this.drills));
    } catch {
      // ignore
    }
  }

  private saveActionsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIONS, JSON.stringify(this.correctiveActions));
    } catch {
      // ignore
    }
  }

  public getDrills(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: DrillStatus;
      type?: SafetyDrillType;
      search?: string;
    }
  ): SafetyDrill[] {
    return this.drills.filter((d) => {
      if (organizationId && d.organizationId !== organizationId) return false;
      if (filters?.campusId && d.campusId !== filters.campusId) return false;
      if (filters?.status && d.status !== filters.status) return false;
      if (filters?.type && d.drillType !== filters.type) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          d.drillNumber.toLowerCase().includes(query) ||
          d.planTitle.toLowerCase().includes(query) ||
          d.drillType.toLowerCase().includes(query) ||
          d.observers.join(' ').toLowerCase().includes(query)
        );
      }
      return true;
    });
  }

  public getDrillById(id: string): SafetyDrill | undefined {
    return this.drills.find((d) => d.id === id);
  }

  public getCorrectiveActions(
    organizationId: string,
    filters?: {
      campusId?: string;
      source?: SafetyCorrectiveAction['source'];
      status?: SafetyCorrectiveAction['status'];
    }
  ): SafetyCorrectiveAction[] {
    return this.correctiveActions.filter((a) => {
      if (organizationId && a.organizationId !== organizationId) return false;
      if (filters?.campusId && a.campusId !== filters.campusId) return false;
      if (filters?.source && a.source !== filters.source) return false;
      if (filters?.status && a.status !== filters.status) return false;
      return true;
    });
  }

  public scheduleDrill(
    payload: {
      campusId: string;
      title: string;
      type: SafetyDrillType;
      scheduledDate: string;
      scheduledStartTime: string;
      targetEvacuationSeconds: number;
      coordinatorId: string;
      coordinatorName: string;
      assignedZones: string[];
      assignedAssemblyPoints: string[];
      objectives: string[];
    },
    session: UserSession
  ): SafetyDrill {
    const year = new Date().getFullYear();
    const sequence = String(this.drills.length + 1).padStart(4, '0');
    const drillNumber = `TGG-DRL-${year}-${sequence}`;
    const id = `drl-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newDrill: SafetyDrill = {
      id,
      drillNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      drillType: payload.type,
      planId: `plan-${Date.now()}`,
      planVersion: 1,
      planTitle: payload.title,
      status: 'PLANNED',
      scheduledDate: payload.scheduledDate,
      startTime: payload.scheduledStartTime,
      targetEvacuationTimeSeconds: payload.targetEvacuationSeconds,
      participantsSummary: {
        studentsExpected: 800,
        studentsParticipated: 0,
        staffExpected: 65,
        staffParticipated: 0,
        visitorsPresent: 12,
      },
      assemblyPointsUsed: payload.assignedAssemblyPoints,
      observers: payload.coordinatorName ? [payload.coordinatorName] : ['Campus Safety Lead'],
      observations: [],
      findingsSummary: payload.objectives?.join('; ') || '',
      correctiveActionIds: [],
      createdAt: now,
      updatedAt: now,
    };

    this.drills.unshift(newDrill);
    this.saveDrillsToStorage();

    auditService.logAction(
      session,
      'create',
      'safety',
      newDrill.id,
      `Safety Drill scheduled: ${drillNumber} (${payload.title}) for ${payload.scheduledDate}`
    );

    return newDrill;
  }

  public startDrill(id: string, session: UserSession): SafetyDrill {
    const drill = this.drills.find((d) => d.id === id);
    if (!drill) throw new Error(`Drill not found: ${id}`);

    const now = new Date().toISOString();
    drill.status = 'IN_PROGRESS';
    drill.startTime = now;
    drill.updatedAt = now;

    this.saveDrillsToStorage();

    auditService.logAction(
      session,
      'start',
      'safety',
      drill.id,
      `Safety Drill initiated: ${drill.drillNumber} (${drill.planTitle})`
    );

    return drill;
  }

  public addObservation(
    drillId: string,
    observation: Omit<DrillObservation, 'id' | 'timestamp'>,
    _session: UserSession
  ): SafetyDrill {
    const drill = this.drills.find((d) => d.id === drillId);
    if (!drill) throw new Error(`Drill not found: ${drillId}`);

    const newObs: DrillObservation = {
      category: observation.category,
      description: observation.description,
      severity: observation.severity,
    };

    drill.observations.push(newObs);
    drill.updatedAt = new Date().toISOString();
    this.saveDrillsToStorage();

    return drill;
  }

  public completeDrill(
    id: string,
    payload: {
      actualEvacuationSeconds: number;
      participantsCount: number;
      rating?: string;
      summaryNotes: string;
      newCorrectiveActions?: Array<{
        title: string;
        description: string;
        priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
        assignedToName: string;
        dueDate: string;
      }>;
    },
    session: UserSession
  ): SafetyDrill {
    const drill = this.drills.find((d) => d.id === id);
    if (!drill) throw new Error(`Drill not found: ${id}`);

    const now = new Date().toISOString();
    drill.status = 'COMPLETED';
    drill.endTime = now;
    drill.actualEvacuationTimeSeconds = payload.actualEvacuationSeconds;
    drill.participantsSummary.studentsParticipated = payload.participantsCount;
    drill.findingsSummary = payload.summaryNotes + (payload.rating ? ` [Rating: ${payload.rating}]` : '');
    drill.updatedAt = now;

    // generate corrective actions if any provided
    if (payload.newCorrectiveActions && payload.newCorrectiveActions.length > 0) {
      payload.newCorrectiveActions.forEach((act, idx) => {
        const year = new Date().getFullYear();
        const actionNum = `TGG-SCA-${year}-${String(this.correctiveActions.length + 1).padStart(6, '0')}`;
        const newAct: SafetyCorrectiveAction = {
          id: `act-${Date.now()}-${idx}`,
          actionNumber: actionNum,
          organizationId: session.organizationId || 'org-main',
          campusId: drill.campusId,
          campusName: drill.campusName || 'Main Campus',
          source: 'DRILL',
          sourceReferenceNumber: drill.drillNumber,
          title: act.title,
          description: act.description,
          priority: act.priority,
          status: 'OPEN',
          assignedTo: act.assignedToName,
          assignedRole: 'Campus Safety Lead',
          targetDate: act.dueDate,
          createdAt: now,
          updatedAt: now,
        };
        this.correctiveActions.unshift(newAct);
        drill.correctiveActionIds.push(newAct.id);
      });
      this.saveActionsToStorage();
    }

    this.saveDrillsToStorage();

    auditService.logAction(
      session,
      'complete',
      'safety',
      drill.id,
      `Safety Drill completed: ${drill.drillNumber} (Duration: ${payload.actualEvacuationSeconds}s)`
    );

    return drill;
  }

  public updateCorrectiveActionStatus(
    actionId: string,
    newStatus: SafetyCorrectiveAction['status'],
    resolutionNotes: string,
    session: UserSession
  ): SafetyCorrectiveAction {
    const action = this.correctiveActions.find((a) => a.id === actionId);
    if (!action) throw new Error(`Corrective action not found: ${actionId}`);

    action.status = newStatus;
    if (newStatus === 'COMPLETED' || newStatus === 'VERIFIED' || newStatus === 'CLOSED') {
      action.resolutionNotes = resolutionNotes;
      action.completedAt = new Date().toISOString();
    }
    action.updatedAt = new Date().toISOString();

    this.saveActionsToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      action.id,
      `Corrective Action ${action.actionNumber} status updated to ${newStatus}`
    );

    return action;
  }
}

export const drillService = new DrillService();

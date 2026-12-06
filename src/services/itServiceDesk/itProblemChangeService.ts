/**
 * The Great Garden School OS - IT Problem & Change Service
 * Phase 19D: Problem Investigation & Incident Linking, Root-Cause Analysis,
 * RFC Change Control, Impact Assessment, Rollback Validations, and CAB Approvals.
 */

import {
  ITProblem,
  ITProblemStatus,
  ITChangeRequest,
  ITChangeStatus,
  ITChangeRisk,
  ITChangeApproval,
} from '../../types/itServiceDesk';
import {
  SEED_IT_PROBLEMS,
  SEED_IT_CHANGES,
} from '../../db/itServiceDeskSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_PROBLEMS = 'tgg_it_problems_v1';
const STORAGE_KEY_CHANGES = 'tgg_it_changes_v1';

export class ITProblemChangeService {
  private problems: ITProblem[] = [];
  private changes: ITChangeRequest[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedProb = localStorage.getItem(STORAGE_KEY_PROBLEMS);
      if (storedProb) {
        this.problems = JSON.parse(storedProb);
      } else {
        this.problems = [...SEED_IT_PROBLEMS];
        this.saveProblems();
      }

      const storedChg = localStorage.getItem(STORAGE_KEY_CHANGES);
      if (storedChg) {
        this.changes = JSON.parse(storedChg);
      } else {
        this.changes = [...SEED_IT_CHANGES];
        this.saveChanges();
      }
    } catch {
      this.problems = [...SEED_IT_PROBLEMS];
      this.changes = [...SEED_IT_CHANGES];
    }
  }

  private saveProblems(): void {
    try {
      localStorage.setItem(STORAGE_KEY_PROBLEMS, JSON.stringify(this.problems));
    } catch {
      // ignore
    }
  }

  private saveChanges(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CHANGES, JSON.stringify(this.changes));
    } catch {
      // ignore
    }
  }

  // ==========================================================================
  // PROBLEM MANAGEMENT
  // ==========================================================================

  public getProblems(organizationId: string, campusId?: string): ITProblem[] {
    return this.problems.filter((p) => {
      if (organizationId && p.organizationId !== organizationId) return false;
      if (campusId && p.campusId !== campusId) return false;
      return true;
    });
  }

  public getProblemById(id: string): ITProblem | undefined {
    return this.problems.find((p) => p.id === id || p.problemNumber === id);
  }

  public createProblem(
    payload: {
      campusId?: string;
      title: string;
      symptoms: string;
      affectedService: string;
      ownerName: string;
      relatedIncidentIds?: string[];
      relatedTicketIds?: string[];
      knownCause?: string;
      workaround?: string;
    },
    session: UserSession
  ): ITProblem {
    const year = new Date().getFullYear();
    const count = this.problems.length + 1;
    const problemNumber = `TGG-PBL-${year}-${String(count).padStart(6, '0')}`;
    const id = `pbl-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newProblem: ITProblem = {
      id,
      problemNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      title: payload.title.trim(),
      symptoms: payload.symptoms.trim(),
      affectedService: payload.affectedService,
      ownerName: payload.ownerName,
      status: 'OPEN',
      relatedIncidentIds: payload.relatedIncidentIds || [],
      relatedTicketIds: payload.relatedTicketIds || [],
      knownCause: payload.knownCause,
      workaround: payload.workaround,
      createdAt: now,
      updatedAt: now,
    };

    this.problems.unshift(newProblem);
    this.saveProblems();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newProblem.id,
      `IT Problem record logged: ${problemNumber} (${payload.title})`
    );

    return newProblem;
  }

  public linkIncidentToProblem(problemId: string, incidentId: string, session: UserSession): ITProblem {
    const problem = this.problems.find((p) => p.id === problemId);
    if (!problem) throw new Error(`Problem not found: ${problemId}`);

    if (!problem.relatedIncidentIds.includes(incidentId)) {
      problem.relatedIncidentIds.push(incidentId);
      problem.updatedAt = new Date().toISOString();
      this.saveProblems();

      auditService.logAction(
        session,
        'edit',
        'it_service_desk',
        problem.id,
        `Linked Incident ${incidentId} to Problem ${problem.problemNumber}`
      );
    }

    return problem;
  }

  public updateProblemRootCause(
    problemId: string,
    payload: {
      rootCause: string;
      correctiveAction: string;
      status: ITProblemStatus;
      linkedChangeId?: string;
    },
    session: UserSession
  ): ITProblem {
    const problem = this.problems.find((p) => p.id === problemId);
    if (!problem) throw new Error(`Problem not found: ${problemId}`);

    const now = new Date().toISOString();
    problem.rootCause = payload.rootCause;
    problem.correctiveAction = payload.correctiveAction;
    problem.status = payload.status;
    if (payload.linkedChangeId) {
      problem.linkedChangeId = payload.linkedChangeId;
    }
    if (payload.status === 'RESOLVED') {
      problem.resolvedAt = now;
    }
    problem.updatedAt = now;
    this.saveProblems();

    auditService.logAction(
      session,
      'resolve',
      'it_service_desk',
      problem.id,
      `Problem ${problem.problemNumber} updated: ${payload.status}`
    );

    return problem;
  }

  // ==========================================================================
  // CHANGE MANAGEMENT
  // ==========================================================================

  public getChanges(organizationId: string, campusId?: string): ITChangeRequest[] {
    return this.changes.filter((c) => {
      if (organizationId && c.organizationId !== organizationId) return false;
      if (campusId && c.campusId !== campusId) return false;
      return true;
    });
  }

  public getChangeById(id: string): ITChangeRequest | undefined {
    return this.changes.find((c) => c.id === id || c.changeNumber === id);
  }

  public createChangeRequest(
    payload: {
      campusId?: string;
      title: string;
      description: string;
      reasonForChange: string;
      affectedServices: string[];
      risk: ITChangeRisk;
      implementationLead: string;
      plannedStartTime: string;
      plannedEndTime: string;
      implementationSteps: string[];
      validationChecklist: string[];
      rollbackPlan: string;
      rollbackOwner: string;
      rollbackConditions: string;
      outageRequired: boolean;
      linkedProblemId?: string;
    },
    session: UserSession
  ): ITChangeRequest {
    const year = new Date().getFullYear();
    const count = this.changes.length + 1;
    const changeNumber = `TGG-CHG-${year}-${String(count).padStart(6, '0')}`;
    const id = `chg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const approvals: ITChangeApproval[] = [
      {
        role: 'TECHNICAL_REVIEWER',
        approverName: 'Pending Technical Review',
        status: 'PENDING',
      },
      {
        role: 'CHANGE_MANAGER',
        approverName: 'Pending CAB Approval',
        status: 'PENDING',
      },
    ];

    const newChange: ITChangeRequest = {
      id,
      changeNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      title: payload.title.trim(),
      description: payload.description.trim(),
      reasonForChange: payload.reasonForChange.trim(),
      affectedServices: payload.affectedServices,
      risk: payload.risk,
      status: 'SUBMITTED',
      requesterName: session.fullName || 'IT Staff',
      implementationLead: payload.implementationLead,
      plannedStartTime: payload.plannedStartTime,
      plannedEndTime: payload.plannedEndTime,
      implementationSteps: payload.implementationSteps,
      validationChecklist: payload.validationChecklist,
      rollbackPlan: payload.rollbackPlan.trim(),
      rollbackOwner: payload.rollbackOwner.trim(),
      rollbackConditions: payload.rollbackConditions.trim(),
      approvals,
      linkedProblemId: payload.linkedProblemId,
      outageRequired: payload.outageRequired,
      createdAt: now,
      updatedAt: now,
    };

    this.changes.unshift(newChange);
    this.saveChanges();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newChange.id,
      `IT Change Request submitted: ${changeNumber} (${payload.title}) [Risk: ${payload.risk}]`
    );

    return newChange;
  }

  public approveChange(
    changeId: string,
    role: ITChangeApproval['role'],
    comments: string,
    session: UserSession
  ): ITChangeRequest {
    const change = this.changes.find((c) => c.id === changeId);
    if (!change) throw new Error(`Change request not found: ${changeId}`);

    const now = new Date().toISOString();
    const approval = change.approvals.find((a) => a.role === role);
    if (approval) {
      approval.status = 'APPROVED';
      approval.approverName = session.fullName || 'Authorized Approver';
      approval.approvedAt = now;
      approval.comments = comments;
    }

    const allApproved = change.approvals.every((a) => a.status === 'APPROVED');
    if (allApproved) {
      change.status = 'APPROVED';
    }

    change.updatedAt = now;
    this.saveChanges();

    auditService.logAction(
      session,
      'approve',
      'it_service_desk',
      change.id,
      `Change ${change.changeNumber} approved by ${role} (${session.fullName})`
    );

    return change;
  }

  public updateChangeStatus(
    changeId: string,
    newStatus: ITChangeStatus,
    session: UserSession
  ): ITChangeRequest {
    const change = this.changes.find((c) => c.id === changeId);
    if (!change) throw new Error(`Change request not found: ${changeId}`);

    const now = new Date().toISOString();
    change.status = newStatus;
    if (newStatus === 'IMPLEMENTING' && !change.actualStartTime) {
      change.actualStartTime = now;
    } else if (newStatus === 'COMPLETED' || newStatus === 'ROLLED_BACK' || newStatus === 'FAILED') {
      change.actualEndTime = now;
    }
    change.updatedAt = now;
    this.saveChanges();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      change.id,
      `Change ${change.changeNumber} status updated to ${newStatus}`
    );

    return change;
  }
}

export const itProblemChangeService = new ITProblemChangeService();

/**
 * The Great Garden School OS - Admission Evaluator Service
 * Evaluator assignments, conflict of interest declarations, and scoped evaluator workspaces.
 */

import {
  AdmissionEvaluatorAssignment,
  EvaluatorRoleType,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY = 'tgg_admissions_evaluator_assignments';

class AdmissionEvaluatorService {
  private assignments: AdmissionEvaluatorAssignment[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.assignments = JSON.parse(stored);
      }
    } catch {
      this.assignments = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.assignments));
    } catch (e) {
      console.warn('Failed to persist evaluator assignments', e);
    }
  }

  public getAssignments(filter?: {
    organizationId?: string;
    campusId?: string;
    applicationId?: string;
    evaluatorUserId?: string;
    role?: EvaluatorRoleType;
  }): AdmissionEvaluatorAssignment[] {
    return this.assignments.filter((a) => {
      if (filter?.organizationId && a.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && a.campusId !== filter.campusId && a.campusId !== 'all') return false;
      if (filter?.applicationId && a.applicationId !== filter.applicationId) return false;
      if (filter?.evaluatorUserId && a.evaluatorUserId !== filter.evaluatorUserId) return false;
      if (filter?.role && a.role !== filter.role) return false;
      return true;
    });
  }

  public assignEvaluator(
    assignmentData: Omit<AdmissionEvaluatorAssignment, 'id' | 'assignedAt' | 'status'>,
    session?: UserSession | null
  ): AdmissionEvaluatorAssignment {
    // Check if evaluator is already assigned in the same role to this application
    const existing = this.assignments.find(
      (a) =>
        a.applicationId === assignmentData.applicationId &&
        a.evaluatorUserId === assignmentData.evaluatorUserId &&
        a.role === assignmentData.role
    );

    if (existing) {
      return existing;
    }

    const assignment: AdmissionEvaluatorAssignment = {
      ...assignmentData,
      id: `eval_asgn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      assignedAt: new Date().toISOString(),
      status: 'PENDING',
    };

    this.assignments.push(assignment);
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_EVALUATOR_ASSIGNED' as any,
      'AdmissionEvaluatorAssignment' as any,
      assignment.id,
      `${assignment.evaluatorUserName} -> ${assignment.applicantName}`,
      {
        applicationId: assignment.applicationId,
        role: assignment.role,
      }
    );

    return assignment;
  }

  public declareConflict(
    assignmentId: string,
    hasConflict: boolean,
    notes?: string,
    session?: UserSession | null
  ): AdmissionEvaluatorAssignment {
    const assignment = this.assignments.find((a) => a.id === assignmentId);
    if (!assignment) throw new Error(`Assignment ${assignmentId} not found.`);

    assignment.conflictDeclaration = {
      hasConflict,
      notes,
      declaredAt: new Date().toISOString(),
    };

    if (hasConflict) {
      assignment.status = 'RECUSED';
    } else {
      assignment.status = 'ACCEPTED';
    }

    this.persist();

    auditService.log(
      getAuditSession(session, assignment.evaluatorUserName, assignment.evaluatorUserId),
      'ADMISSION_EVALUATOR_CONFLICT_DECLARED' as any,
      'AdmissionEvaluatorAssignment' as any,
      assignment.id,
      assignment.evaluatorUserName,
      { hasConflict, recused: assignment.status === 'RECUSED' }
    );

    return assignment;
  }

  public completeAssignment(assignmentId: string, session?: UserSession | null): void {
    const assignment = this.assignments.find((a) => a.id === assignmentId);
    if (assignment) {
      assignment.status = 'COMPLETED';
      assignment.completedAt = new Date().toISOString();
      this.persist();
    }
  }

  public seedAssignments(seedList: AdmissionEvaluatorAssignment[]): void {
    if (this.assignments.length === 0) {
      this.assignments = [...seedList];
      this.persist();
    }
  }
}

export const admissionEvaluatorService = new AdmissionEvaluatorService();

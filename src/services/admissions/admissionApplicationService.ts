/**
 * The Great Garden School OS - Admission Application Lifecycle Service
 * Controls application intake, state machine transitions, completeness evaluations,
 * officer assignments, deadline enforcement, and audit logs.
 */

import {
  AdmissionApplication,
  AdmissionApplicationStatus,
  ApplicationFilterParams,
  DeadlineOverride,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { admissionsNumberingService } from './admissionsNumberingService';
import { admissionCycleService } from './admissionCycleService';
import { applicantService } from './applicantService';
import { applicationCompletenessService } from './applicationCompletenessService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_APPLICATIONS } from './admissionsSeedData';

const STORAGE_KEY_APPLICATIONS = 'tgg_admission_applications';

class AdmissionApplicationService {
  private applications: AdmissionApplication[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_APPLICATIONS);
      this.applications = stored ? JSON.parse(stored) : [...SEED_APPLICATIONS];
    } catch {
      this.applications = [...SEED_APPLICATIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_APPLICATIONS, JSON.stringify(this.applications));
    } catch (e) {
      console.warn('Failed to persist applications', e);
    }
  }

  public getApplications(params?: ApplicationFilterParams): AdmissionApplication[] {
    let result = [...this.applications];

    if (params?.organizationId) {
      result = result.filter((a) => a.organizationId === params.organizationId);
    }

    if (params?.campusId) {
      result = result.filter((a) => a.campusId === params.campusId);
    }

    if (params?.admissionCycleId) {
      result = result.filter((a) => a.admissionCycleId === params.admissionCycleId);
    }

    if (params?.admissionOfferingId) {
      result = result.filter((a) => a.admissionOfferingId === params.admissionOfferingId);
    }

    if (params?.gradeLevelId) {
      result = result.filter((a) => a.gradeLevelId === params.gradeLevelId);
    }

    if (params?.status) {
      result = result.filter((a) => a.status === params.status);
    }

    if (params?.completenessStatus) {
      result = result.filter((a) => a.completenessStatus === params.completenessStatus);
    }

    if (params?.assignedOfficerId) {
      result = result.filter((a) => a.assignedAdmissionsOfficerId === params.assignedOfficerId);
    }

    if (params?.priority) {
      result = result.filter((a) => a.priority === params.priority);
    }

    if (params?.source) {
      result = result.filter((a) => a.source === params.source);
    }

    if (params?.searchQuery) {
      const q = params.searchQuery.toLowerCase();
      result = result.filter(
        (a) =>
          a.applicationNumber.toLowerCase().includes(q) ||
          a.applicantNumber.toLowerCase().includes(q) ||
          a.applicantName.toLowerCase().includes(q) ||
          a.gradeLevelName.toLowerCase().includes(q)
      );
    }

    return result;
  }

  public getApplicationById(id: string): AdmissionApplication | undefined {
    return this.applications.find((a) => a.id === id);
  }

  public getApplicationByNumber(applicationNumber: string): AdmissionApplication | undefined {
    return this.applications.find((a) => a.applicationNumber === applicationNumber);
  }

  public getApplicationsByApplicantId(applicantId: string): AdmissionApplication[] {
    return this.applications.filter((a) => a.applicantId === applicantId);
  }

  /**
   * Creates a new application draft or initial submission.
   */
  public createApplication(
    payload: Omit<
      AdmissionApplication,
      | 'id'
      | 'applicationNumber'
      | 'completenessStatus'
      | 'completenessScore'
      | 'createdAt'
      | 'updatedAt'
    >,
    session?: UserSession | null
  ): AdmissionApplication {
    const year = new Date().getFullYear().toString();
    const applicationNumber = admissionsNumberingService.generateApplicationNumber(
      payload.organizationId,
      year
    );

    const now = new Date().toISOString();

    const newApp: AdmissionApplication = {
      ...payload,
      id: `appl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      applicationNumber,
      completenessStatus: 'INCOMPLETE',
      completenessScore: 30,
      createdAt: now,
      updatedAt: now,
    };

    // Evaluate completeness if applicant exists
    const applicant = applicantService.getApplicantById(payload.applicantId);
    if (applicant) {
      const evalResult = applicationCompletenessService.evaluate(newApp, applicant, 0, false);
      newApp.completenessStatus = evalResult.status;
      newApp.completenessScore = evalResult.score;
    }

    this.applications.unshift(newApp);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Intake'),
      'ADMISSION_APPLICATION_CREATED' as any,
      'AdmissionApplication' as any,
      newApp.id,
      `${newApp.applicationNumber} (${newApp.applicantName})`,
      newApp,
      null,
      `Created application ${newApp.applicationNumber} for ${newApp.applicantName} in ${newApp.offeringDisplayName}`
    );

    return newApp;
  }

  /**
   * Updates application answers and recalculates completeness.
   */
  public updateAnswers(
    id: string,
    answers: Record<string, any>,
    session?: UserSession | null
  ): AdmissionApplication {
    const app = this.applications.find((a) => a.id === id);
    if (!app) throw new Error(`Application ${id} not found.`);

    app.answers = { ...app.answers, ...answers };
    app.updatedAt = new Date().toISOString();

    const applicant = applicantService.getApplicantById(app.applicantId);
    if (applicant) {
      const evalResult = applicationCompletenessService.evaluate(app, applicant, app.documentsCount || 0);
      app.completenessStatus = evalResult.status;
      app.completenessScore = evalResult.score;
    }

    this.persist();

    auditService.log(
      getAuditSession(session, 'Applicant Portal / Staff'),
      'ADMISSION_APPLICATION_UPDATED' as any,
      'AdmissionApplication' as any,
      app.id,
      app.applicationNumber,
      { answersSummary: Object.keys(answers).length, score: app.completenessScore },
      null,
      `Updated form answers for ${app.applicationNumber}`
    );

    return app;
  }

  /**
   * Transitions application state with strict validation rules and deadline check.
   */
  public transitionStatus(
    id: string,
    targetStatus: AdmissionApplicationStatus,
    reason?: string,
    session?: UserSession | null
  ): AdmissionApplication {
    const app = this.applications.find((a) => a.id === id);
    if (!app) throw new Error(`Application ${id} not found.`);

    const oldStatus = app.status;

    // Validate state machine
    const allowedTransitions: Record<AdmissionApplicationStatus, AdmissionApplicationStatus[]> = {
      DRAFT: ['IN_PROGRESS', 'SUBMITTED', 'WITHDRAWN', 'CANCELLED'],
      IN_PROGRESS: ['SUBMITTED', 'DRAFT', 'WITHDRAWN', 'CANCELLED'],
      SUBMITTED: ['UNDER_ADMIN_REVIEW', 'INCOMPLETE', 'WITHDRAWN', 'CANCELLED', 'WAITLISTED', 'READY_FOR_DECISION'],
      UNDER_ADMIN_REVIEW: ['INCOMPLETE', 'EVALUATION_IN_PROGRESS', 'READY_FOR_DECISION', 'DECISION_PENDING', 'WAITLISTED', 'OFFERED', 'REJECTED', 'CLOSED', 'WITHDRAWN', 'CANCELLED'],
      EVALUATION_IN_PROGRESS: ['READY_FOR_DECISION', 'UNDER_ADMIN_REVIEW', 'WAITLISTED', 'INCOMPLETE', 'WITHDRAWN', 'CANCELLED'],
      READY_FOR_DECISION: ['DECISION_PENDING', 'OFFERED', 'WAITLISTED', 'REJECTED', 'UNDER_ADMIN_REVIEW', 'WITHDRAWN', 'CANCELLED'],
      DECISION_PENDING: ['OFFERED', 'WAITLISTED', 'REJECTED', 'READY_FOR_DECISION', 'WITHDRAWN', 'CANCELLED'],
      OFFERED: ['OFFER_ACCEPTED', 'OFFER_DECLINED', 'WITHDRAWN', 'CANCELLED', 'CLOSED'],
      OFFER_ACCEPTED: ['ENROLLED', 'CLOSED', 'WITHDRAWN'],
      OFFER_DECLINED: ['WAITLISTED', 'CLOSED', 'WITHDRAWN'],
      WAITLISTED: ['OFFERED', 'UNDER_ADMIN_REVIEW', 'CLOSED', 'WITHDRAWN', 'CANCELLED'],
      REJECTED: ['UNDER_ADMIN_REVIEW', 'CLOSED', 'WITHDRAWN'],
      INCOMPLETE: ['SUBMITTED', 'WITHDRAWN', 'CANCELLED', 'CLOSED'],
      WITHDRAWN: ['DRAFT', 'SUBMITTED'], // Only on appeal / exceptional override
      CANCELLED: ['DRAFT'],
      ENROLLED: ['CLOSED', 'WITHDRAWN'],
      CLOSED: [],
    };

    if (!allowedTransitions[oldStatus].includes(targetStatus)) {
      throw new Error(
        `Invalid application status transition from ${oldStatus} to ${targetStatus}. Allowed: ${allowedTransitions[oldStatus].join(', ') || 'None'}`
      );
    }

    // Deadline check if submitting
    if (targetStatus === 'SUBMITTED') {
      const cycle = admissionCycleService.getCycleById(app.admissionCycleId);
      if (cycle) {
        const todayStr = new Date().toISOString().split('T')[0];
        const hasPassedDeadline = todayStr > cycle.applicationCloseDate;
        if (hasPassedDeadline && !app.deadlineOverride) {
          throw new Error(
            `Application deadline (${cycle.applicationCloseDate}) has passed for cycle ${cycle.name}. An authorized deadline override is required to submit.`
          );
        }
      }
      app.submissionDate = new Date().toISOString();
      admissionCycleService.incrementOfferingApplicationCount(app.admissionOfferingId);
    }

    if (targetStatus === 'WITHDRAWN') {
      app.withdrawnReason = reason;
      app.withdrawnAt = new Date().toISOString();
    } else if (targetStatus === 'CANCELLED') {
      app.cancellationReason = reason;
      app.cancelledAt = new Date().toISOString();
    }

    app.status = targetStatus;
    app.updatedAt = new Date().toISOString();
    this.persist();

    // Also synchronize applicant lifecycle status if appropriate
    if (targetStatus === 'SUBMITTED') {
      applicantService.updateApplicantStatus(app.applicantId, 'SUBMITTED', session);
    } else if (targetStatus === 'UNDER_ADMIN_REVIEW') {
      applicantService.updateApplicantStatus(app.applicantId, 'UNDER_REVIEW', session);
    }

    auditService.log(
      getAuditSession(session, 'Admissions Officer'),
      'ADMISSION_APPLICATION_STATUS_CHANGED' as any,
      'AdmissionApplication' as any,
      app.id,
      app.applicationNumber,
      { status: targetStatus, reason },
      { status: oldStatus },
      `Application ${app.applicationNumber} transitioned from ${oldStatus} to ${targetStatus}${reason ? `: ${reason}` : ''}`
    );

    return app;
  }

  /**
   * Applies an authorized deadline override.
   */
  public applyDeadlineOverride(
    id: string,
    override: DeadlineOverride,
    session?: UserSession | null
  ): AdmissionApplication {
    const app = this.applications.find((a) => a.id === id);
    if (!app) throw new Error(`Application ${id} not found.`);

    app.deadlineOverride = override;
    app.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Officer', override.approvedBy),
      'ADMISSION_DEADLINE_OVERRIDDEN' as any,
      'AdmissionApplication' as any,
      app.id,
      app.applicationNumber,
      override,
      null,
      `Authorized application deadline extension until ${override.newDeadline}. Reason: ${override.reason}`
    );

    return app;
  }

  /**
   * Assigns an application to an admissions officer.
   */
  public assignOfficer(
    id: string,
    officerId: string,
    officerName: string,
    session?: UserSession | null
  ): AdmissionApplication {
    const app = this.applications.find((a) => a.id === id);
    if (!app) throw new Error(`Application ${id} not found.`);

    const previousOfficer = app.assignedAdmissionsOfficerName;
    app.assignedAdmissionsOfficerId = officerId;
    app.assignedAdmissionsOfficerName = officerName;
    app.assignedAt = new Date().toISOString();
    app.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_APPLICATION_ASSIGNED' as any,
      'AdmissionApplication' as any,
      app.id,
      app.applicationNumber,
      { assignedAdmissionsOfficerId: officerId, assignedAdmissionsOfficerName: officerName },
      { previousOfficer },
      `Assigned application ${app.applicationNumber} to ${officerName}`
    );

    return app;
  }

  public incrementCounts(
    id: string,
    field: 'internalNotesCount' | 'tasksCount' | 'documentsCount',
    delta: number = 1
  ): void {
    const app = this.applications.find((a) => a.id === id);
    if (!app) return;
    app[field] = (app[field] || 0) + delta;
    this.persist();
  }
}

export const admissionApplicationService = new AdmissionApplicationService();

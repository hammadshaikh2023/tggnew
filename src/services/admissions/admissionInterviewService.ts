/**
 * The Great Garden School OS - Admission Interview Service
 * Multi-member interview panel management, scheduling, confidential rubrics, and outcomes.
 */

import {
  AdmissionInterview,
  InterviewOutcome,
  InterviewStatus,
  InterviewType,
  InterviewPanelMember,
  InterviewStructuredNotes,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY = 'tgg_admissions_interviews';

class AdmissionInterviewService {
  private interviews: AdmissionInterview[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.interviews = JSON.parse(stored);
      }
    } catch {
      this.interviews = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.interviews));
    } catch (e) {
      console.warn('Failed to persist interviews', e);
    }
  }

  public getInterviews(filter?: {
    organizationId?: string;
    campusId?: string;
    cycleId?: string;
    applicationId?: string;
    status?: InterviewStatus;
    interviewerUserId?: string;
  }): AdmissionInterview[] {
    return this.interviews.filter((i) => {
      if (filter?.organizationId && i.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && i.campusId !== filter.campusId && i.campusId !== 'all') return false;
      if (filter?.cycleId && i.cycleId !== filter.cycleId) return false;
      if (filter?.applicationId && i.applicationId !== filter.applicationId) return false;
      if (filter?.status && i.status !== filter.status) return false;
      if (
        filter?.interviewerUserId &&
        !i.panel.some((p) => p.userId === filter.interviewerUserId)
      ) {
        return false;
      }
      return true;
    });
  }

  public getInterviewById(id: string): AdmissionInterview | undefined {
    return this.interviews.find((i) => i.id === id);
  }

  public getInterviewForApplication(applicationId: string): AdmissionInterview | undefined {
    return this.interviews.find((i) => i.applicationId === applicationId);
  }

  public getInterviewsForApplication(applicationId: string): AdmissionInterview[] {
    return this.interviews.filter((i) => i.applicationId === applicationId);
  }

  public scheduleInterview(
    data: Omit<AdmissionInterview, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): AdmissionInterview {
    const existing = this.interviews.find((i) => i.applicationId === data.applicationId);
    if (existing && existing.status !== 'CANCELLED' && existing.status !== 'RESCHEDULED') {
      throw new Error(`Application ${data.applicationId} already has an active interview scheduled.`);
    }

    const newInterview: AdmissionInterview = {
      ...data,
      id: `intv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.interviews.push(newInterview);
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_INTERVIEW_SCHEDULED' as any,
      'AdmissionInterview' as any,
      newInterview.id,
      `${newInterview.interviewType} Interview - ${newInterview.applicantName}`,
      {
        scheduledDate: newInterview.scheduledDate,
        startTime: newInterview.startTime,
        panelMembersCount: newInterview.panel.length,
      }
    );

    return newInterview;
  }

  public updateInterview(
    id: string,
    updates: Partial<AdmissionInterview>,
    session?: UserSession | null
  ): AdmissionInterview {
    const idx = this.interviews.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error(`Interview ${id} not found.`);

    const updated: AdmissionInterview = {
      ...this.interviews[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.interviews[idx] = updated;
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_INTERVIEW_UPDATED' as any,
      'AdmissionInterview' as any,
      updated.id,
      updated.applicantName,
      { status: updated.status, outcome: updated.outcome }
    );

    return updated;
  }

  public submitPanelEvaluation(
    interviewId: string,
    evaluatorUserId: string,
    evaluation: {
      individualScore: number;
      individualComments: string;
      structuredNotes?: Partial<InterviewStructuredNotes>;
      overallOutcome?: InterviewOutcome;
    },
    session?: UserSession | null
  ): AdmissionInterview {
    const interview = this.interviews.find((i) => i.id === interviewId);
    if (!interview) throw new Error(`Interview ${interviewId} not found.`);

    const panelMember = interview.panel.find((p) => p.userId === evaluatorUserId);
    if (!panelMember) {
      throw new Error(`User ${evaluatorUserId} is not an assigned panel member for interview ${interviewId}.`);
    }

    if (panelMember.status === 'RECUSED') {
      throw new Error(`Panel member ${panelMember.userName} has recused themselves due to declared conflict of interest.`);
    }

    panelMember.individualScore = evaluation.individualScore;
    panelMember.individualComments = evaluation.individualComments;
    panelMember.status = 'ATTENDED';

    // Aggregate overall scores from attended panel members
    const attendedMembers = interview.panel.filter((p) => p.individualScore !== undefined);
    if (attendedMembers.length > 0) {
      const avgScore =
        attendedMembers.reduce((sum, p) => sum + (p.individualScore || 0), 0) / attendedMembers.length;
      interview.overallScore = Math.round(avgScore * 10) / 10;
      interview.maxScore = 100;
    }

    if (evaluation.structuredNotes) {
      interview.structuredNotes = {
        strengths: evaluation.structuredNotes.strengths || interview.structuredNotes?.strengths || '',
        concerns: evaluation.structuredNotes.concerns || interview.structuredNotes?.concerns || '',
        observations: evaluation.structuredNotes.observations || interview.structuredNotes?.observations || '',
        recommendation: evaluation.structuredNotes.recommendation || interview.structuredNotes?.recommendation || '',
        confidentialComments:
          evaluation.structuredNotes.confidentialComments ||
          interview.structuredNotes?.confidentialComments ||
          '',
      };
    }

    if (evaluation.overallOutcome) {
      interview.outcome = evaluation.overallOutcome;
      interview.status = 'COMPLETED';
    }

    interview.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, panelMember.userName, panelMember.userId),
      'ADMISSION_INTERVIEW_EVALUATED' as any,
      'AdmissionInterview' as any,
      interview.id,
      `Panelist: ${panelMember.userName}`,
      {
        individualScore: evaluation.individualScore,
        outcome: interview.outcome,
      }
    );

    return interview;
  }

  public seedInterviews(seedList: AdmissionInterview[]): void {
    if (this.interviews.length === 0) {
      this.interviews = [...seedList];
      this.persist();
    }
  }
}

export const admissionInterviewService = new AdmissionInterviewService();

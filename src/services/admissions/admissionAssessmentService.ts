/**
 * The Great Garden School OS - Admission Assessment Service
 * Entrance tests, group assessment sessions, room allocations, applicant attendance, and scores.
 */

import {
  AdmissionAssessment,
  AdmissionAssessmentSession,
  AdmissionAssessmentResult,
  AssessmentAttendanceStatus,
  AssessmentSessionStatus,
  AdmissionAssessmentStatus,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY_SESSIONS = 'tgg_admissions_assessment_sessions';
const STORAGE_KEY_ASSESSMENTS = 'tgg_admissions_assessments';
const STORAGE_KEY_RESULTS = 'tgg_admissions_assessment_results';

class AdmissionAssessmentService {
  private sessions: AdmissionAssessmentSession[] = [];
  private assessments: AdmissionAssessment[] = [];
  private results: AdmissionAssessmentResult[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedSessions = localStorage.getItem(STORAGE_KEY_SESSIONS);
      if (storedSessions) this.sessions = JSON.parse(storedSessions);

      const storedAssessments = localStorage.getItem(STORAGE_KEY_ASSESSMENTS);
      if (storedAssessments) this.assessments = JSON.parse(storedAssessments);

      const storedResults = localStorage.getItem(STORAGE_KEY_RESULTS);
      if (storedResults) this.results = JSON.parse(storedResults);
    } catch {
      this.sessions = [];
      this.assessments = [];
      this.results = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(this.sessions));
      localStorage.setItem(STORAGE_KEY_ASSESSMENTS, JSON.stringify(this.assessments));
      localStorage.setItem(STORAGE_KEY_RESULTS, JSON.stringify(this.results));
    } catch (e) {
      console.warn('Failed to persist assessment data', e);
    }
  }

  // ==========================================
  // SESSIONS & ROOM ALLOCATION
  // ==========================================

  public getSessions(filter?: {
    organizationId?: string;
    campusId?: string;
    cycleId?: string;
    status?: AssessmentSessionStatus;
  }): AdmissionAssessmentSession[] {
    return this.sessions.filter((s) => {
      if (filter?.organizationId && s.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && s.campusId !== filter.campusId && s.campusId !== 'all') return false;
      if (filter?.cycleId && s.cycleId !== filter.cycleId) return false;
      if (filter?.status && s.status !== filter.status) return false;
      return true;
    });
  }

  public getSessionById(id: string): AdmissionAssessmentSession | undefined {
    return this.sessions.find((s) => s.id === id);
  }

  public createSession(
    sessionData: Omit<AdmissionAssessmentSession, 'id' | 'assignedCount' | 'createdAt'>,
    session?: UserSession | null
  ): AdmissionAssessmentSession {
    const newSession: AdmissionAssessmentSession = {
      ...sessionData,
      id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      assignedCount: 0,
      createdAt: new Date().toISOString(),
    };

    this.sessions.push(newSession);
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_ASSESSMENT_SESSION_CREATED' as any,
      'AdmissionAssessmentSession' as any,
      newSession.id,
      newSession.title,
      {
        room: newSession.locationRoom,
        capacity: newSession.capacity,
        date: newSession.scheduledDate,
      }
    );

    return newSession;
  }

  // ==========================================
  // APPLICANT ASSESSMENTS
  // ==========================================

  public getAssessments(filter?: {
    organizationId?: string;
    campusId?: string;
    cycleId?: string;
    applicationId?: string;
    assessmentSessionId?: string;
    status?: AdmissionAssessmentStatus;
  }): AdmissionAssessment[] {
    return this.assessments.filter((a) => {
      if (filter?.organizationId && a.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && a.campusId !== filter.campusId && a.campusId !== 'all') return false;
      if (filter?.cycleId && a.cycleId !== filter.cycleId) return false;
      if (filter?.applicationId && a.applicationId !== filter.applicationId) return false;
      if (filter?.assessmentSessionId && a.assessmentSessionId !== filter.assessmentSessionId) return false;
      if (filter?.status && a.status !== filter.status) return false;
      return true;
    });
  }

  public getAssessmentForApplication(applicationId: string): AdmissionAssessment | undefined {
    return this.assessments.find((a) => a.applicationId === applicationId);
  }

  public scheduleAssessment(
    data: Omit<AdmissionAssessment, 'id' | 'isLocked' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): AdmissionAssessment {
    // Check if duplicate assignment exists for same application
    const existing = this.assessments.find((a) => a.applicationId === data.applicationId);
    if (existing) {
      throw new Error(`Application ${data.applicationId} already has an assessment scheduled (${existing.id}).`);
    }

    // If assigned to a session, check capacity
    if (data.assessmentSessionId) {
      const sess = this.sessions.find((s) => s.id === data.assessmentSessionId);
      if (sess) {
        if (sess.assignedCount >= sess.capacity) {
          throw new Error(`Assessment session '${sess.title}' is full (capacity: ${sess.capacity}).`);
        }
        sess.assignedCount += 1;
      }
    }

    const newAssessment: AdmissionAssessment = {
      ...data,
      id: `asmt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isLocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.assessments.push(newAssessment);
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_ASSESSMENT_CREATED' as any,
      'AdmissionAssessment' as any,
      newAssessment.id,
      newAssessment.title,
      {
        applicantId: newAssessment.applicantId,
        scheduledDate: newAssessment.scheduledDate,
        room: newAssessment.locationRoom,
      }
    );

    return newAssessment;
  }

  public recordAttendance(
    assessmentId: string,
    attendanceStatus: AssessmentAttendanceStatus,
    session?: UserSession | null
  ): AdmissionAssessment {
    const assessment = this.assessments.find((a) => a.id === assessmentId);
    if (!assessment) throw new Error(`Assessment ${assessmentId} not found.`);

    assessment.attendanceStatus = attendanceStatus;
    if (attendanceStatus === 'PRESENT') {
      assessment.status = 'IN_PROGRESS';
    } else if (attendanceStatus === 'ABSENT' || attendanceStatus === 'CANCELLED') {
      assessment.status = 'CANCELLED';
    }
    assessment.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_ASSESSMENT_ATTENDANCE_RECORDED' as any,
      'AdmissionAssessment' as any,
      assessment.id,
      assessment.applicantName,
      { attendanceStatus }
    );

    return assessment;
  }

  public getAssessmentsForApplication(applicationId: string): AdmissionAssessment[] {
    return this.assessments.filter((a) => a.applicationId === applicationId);
  }

  // ==========================================
  // ASSESSMENT RESULTS & SCORING
  // ==========================================

  public getResultsForAssessment(assessmentId: string): AdmissionAssessmentResult[] {
    return this.results.filter((r) => r.assessmentId === assessmentId);
  }

  public submitAssessmentScore(
    scoreData: Omit<AdmissionAssessmentResult, 'id' | 'normalizedScore' | 'isLocked'>,
    session?: UserSession | null
  ): AdmissionAssessmentResult {
    // Check if score is already submitted and locked
    const existingIndex = this.results.findIndex(
      (r) => r.assessmentId === scoreData.assessmentId && r.criterionId === scoreData.criterionId
    );

    if (existingIndex !== -1 && this.results[existingIndex].isLocked) {
      throw new Error('This assessment result is locked and cannot be directly modified. Submit an Evaluation Correction Request.');
    }

    const normalized = scoreData.maxScore > 0 ? (scoreData.rawScore / scoreData.maxScore) * 100 : 0;
    const roundedNormalized = Math.round(normalized * 100) / 100;

    const result: AdmissionAssessmentResult = {
      ...scoreData,
      id: existingIndex !== -1 ? this.results[existingIndex].id : `asmt_res_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      normalizedScore: roundedNormalized,
      status: 'SUBMITTED',
      submittedAt: new Date().toISOString(),
      isLocked: true, // Lock by default on submission
    };

    if (existingIndex !== -1) {
      this.results[existingIndex] = result;
    } else {
      this.results.push(result);
    }

    // Update parent assessment totals
    const assessment = this.assessments.find((a) => a.id === scoreData.assessmentId);
    if (assessment) {
      const assessmentResults = this.results.filter((r) => r.assessmentId === scoreData.assessmentId);
      const totalRaw = assessmentResults.reduce((sum, r) => sum + r.rawScore, 0);
      const totalMax = assessmentResults.reduce((sum, r) => sum + r.maxScore, 0);
      assessment.scoredMarks = totalRaw;
      assessment.totalMaxMarks = totalMax > 0 ? totalMax : assessment.totalMaxMarks;
      assessment.percentageScore = assessment.totalMaxMarks > 0 ? Math.round((totalRaw / assessment.totalMaxMarks) * 1000) / 10 : 0;
      assessment.status = 'COMPLETED';
      assessment.isLocked = true;
      assessment.updatedAt = new Date().toISOString();
    }

    this.persist();

    auditService.log(
      getAuditSession(session, scoreData.evaluatorUserName, scoreData.evaluatorUserId),
      'ADMISSION_ASSESSMENT_RESULT_SUBMITTED' as any,
      'AdmissionAssessmentResult' as any,
      result.id,
      `Criterion: ${result.criterionId}`,
      {
        rawScore: result.rawScore,
        maxScore: result.maxScore,
        normalizedScore: result.normalizedScore,
      }
    );

    return result;
  }

  public seedAssessments(
    sessions: AdmissionAssessmentSession[],
    assessments: AdmissionAssessment[],
    results: AdmissionAssessmentResult[]
  ): void {
    if (this.sessions.length === 0) {
      this.sessions = [...sessions];
      this.assessments = [...assessments];
      this.results = [...results];
      this.persist();
    }
  }
}

export const admissionAssessmentService = new AdmissionAssessmentService();

/**
 * The Great Garden School OS - LMS Virtual Classroom Service
 * Phase 20A: Live Virtual Sessions, Meeting Provider Adapters & Recordings.
 */

import { VirtualClassroomSession, MeetingProvider, VirtualSessionStatus } from '../../types/lms';
import { UserSession } from '../../types/auth';
import { lmsAuditService } from './lmsAuditService';

class LMSVirtualClassroomService {
  private sessions: VirtualClassroomSession[] = [];

  constructor() {
    this.loadFromStorage();
    if (this.sessions.length === 0) {
      this.seedInitialSessions();
    }
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem('tgg_lms_virtual_sessions');
        if (data) this.sessions = JSON.parse(data);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_virtual_sessions', JSON.stringify(this.sessions));
      }
    } catch {
      // Memory fallback
    }
  }

  private generateSessionNumber(): string {
    const year = new Date().getFullYear();
    const count = this.sessions.length + 1;
    return `TGG-VCS-${year}-${count.toString().padStart(6, '0')}`;
  }

  /**
   * Provider Adapter Abstraction
   * Generates secure endpoint references without leaking credentials to client.
   */
  public generateMeetingReference(provider: MeetingProvider, courseId: string, title: string): string {
    const cleanTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 30);
    const roomCode = Math.random().toString(36).substring(2, 8);

    switch (provider) {
      case 'INTERNAL_SECURE_MEET':
        return `https://classroom.thegreatgarden.edu/live/${courseId}-${roomCode}`;
      case 'GOOGLE_MEET_REF':
        return `https://meet.google.com/tgg-${cleanTitle.slice(0, 4)}-${roomCode.slice(0, 3)}`;
      case 'TEAMS_REF':
        return `https://teams.microsoft.com/l/meetup-join/tgg-school-${roomCode}`;
      case 'ZOOM_REF':
        return `https://thegreatgarden.zoom.us/j/9482${Math.floor(100000 + Math.random() * 900000)}`;
      default:
        return `https://classroom.thegreatgarden.edu/live/${courseId}-${roomCode}`;
    }
  }

  public getSessionsByCourse(courseId: string): VirtualClassroomSession[] {
    return this.sessions.filter((s) => s.courseId === courseId);
  }

  public getSessionById(sessionId: string): VirtualClassroomSession | undefined {
    return this.sessions.find((s) => s.id === sessionId);
  }

  public scheduleSession(
    payload: Omit<VirtualClassroomSession, 'id' | 'sessionNumber' | 'participantsCount' | 'status' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): VirtualClassroomSession {
    const newSession: VirtualClassroomSession = {
      ...payload,
      id: `vcs-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      sessionNumber: this.generateSessionNumber(),
      status: 'SCHEDULED',
      participantsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.sessions.unshift(newSession);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newSession.organizationId,
        campusId: newSession.campusId,
        action: 'VIRTUAL_SESSION_SCHEDULED',
        entity: 'SESSION',
        entityId: newSession.id,
        entityNumber: newSession.sessionNumber,
        after: newSession,
      },
      session
    );

    return newSession;
  }

  public startSession(sessionId: string, session?: UserSession | null): VirtualClassroomSession | undefined {
    const idx = this.sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) return undefined;

    this.sessions[idx].status = 'LIVE';
    this.sessions[idx].actualStart = new Date().toISOString();
    this.sessions[idx].updatedAt = new Date().toISOString();
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: this.sessions[idx].organizationId,
        campusId: this.sessions[idx].campusId,
        action: 'VIRTUAL_SESSION_STARTED_LIVE',
        entity: 'SESSION',
        entityId: sessionId,
        entityNumber: this.sessions[idx].sessionNumber,
      },
      session
    );

    return this.sessions[idx];
  }

  public endSession(sessionId: string, session?: UserSession | null): VirtualClassroomSession | undefined {
    const idx = this.sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) return undefined;

    this.sessions[idx].status = 'COMPLETED';
    this.sessions[idx].actualEnd = new Date().toISOString();
    this.sessions[idx].updatedAt = new Date().toISOString();
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: this.sessions[idx].organizationId,
        campusId: this.sessions[idx].campusId,
        action: 'VIRTUAL_SESSION_COMPLETED',
        entity: 'SESSION',
        entityId: sessionId,
        entityNumber: this.sessions[idx].sessionNumber,
      },
      session
    );

    return this.sessions[idx];
  }

  public attachRecording(sessionId: string, recordingUrl: string, session?: UserSession | null): VirtualClassroomSession | undefined {
    const idx = this.sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) return undefined;

    this.sessions[idx].recordingReference = recordingUrl;
    this.sessions[idx].updatedAt = new Date().toISOString();
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: this.sessions[idx].organizationId,
        campusId: this.sessions[idx].campusId,
        action: 'RECORDING_ATTACHED',
        entity: 'SESSION',
        entityId: sessionId,
      },
      session
    );

    return this.sessions[idx];
  }

  private seedInitialSessions() {
    const orgId = 'org-main';
    const campusId = 'campus-main';

    const s1: VirtualClassroomSession = {
      id: 'vcs-701',
      sessionNumber: 'TGG-VCS-2026-000001',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      courseTitle: 'Grade 8 Science: Living Systems & Thermodynamic Principles',
      lessonId: 'les-201',
      lessonTitle: 'Lesson 1.1: The Anatomy of a Chloroplast',
      teacherId: 'tch-001',
      teacherName: 'Dr. Evelyn Reed',
      title: 'Live Lab Walkthrough: Elodea Leaf Wet-Mount Microscopy',
      scheduledStart: '2026-10-12T10:00:00Z',
      scheduledEnd: '2026-10-12T10:50:00Z',
      meetingProvider: 'INTERNAL_SECURE_MEET',
      meetingReference: 'https://classroom.thegreatgarden.edu/live/crs-sci-8-lab01',
      status: 'SCHEDULED',
      participantsCount: 0,
      createdAt: '2026-09-10T08:00:00Z',
      updatedAt: '2026-09-10T08:00:00Z',
    };

    this.sessions = [s1];
    this.saveToStorage();
  }
}

export const lmsVirtualClassroomService = new LMSVirtualClassroomService();

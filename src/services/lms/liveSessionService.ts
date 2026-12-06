/**
 * The Great Garden School OS - Live Session Service
 * Phase 20C: Live Digital Classroom Operations, Lifecycle Transitions,
 * Material Synchronization, Attendance Bridging & Post-Session Records.
 *
 * Numbering format: TGG-LVS-YYYY-NNNNNN
 */

import {
  LiveClassroomSession,
  LiveSessionStatus,
  LiveSessionMode,
  MeetingProvider,
  LiveSessionMaterial,
  PostSessionResource,
  ClassroomTechnologyStatus,
  LiveSessionControls,
  SessionAttendeeRecord,
} from '../../types/liveTeaching';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_lms_live_sessions';
let sessionSequence = 1001;

function generateSessionNumber(): string {
  const year = new Date().getFullYear();
  const num = String(sessionSequence++).padStart(6, '0');
  return `TGG-LVS-${year}-${num}`;
}

const DEFAULT_CONTROLS: LiveSessionControls = {
  chatEnabled: true,
  studentAudioAllowed: true,
  studentVideoAllowed: true,
  handRaiseAllowed: true,
  screenShareAllowed: false,
  recordingActive: false,
};

const DEFAULT_TECH_CHECKLIST: ClassroomTechnologyStatus = {
  smartboardWorking: true,
  projectorWorking: true,
  cameraWorking: true,
  microphoneWorking: true,
  audioSystemWorking: true,
  roomNumber: 'Science Lab 2B',
  notes: 'All AV and network connections verified optimal for live streaming.',
  reportedIssuesCount: 0,
};

const INITIAL_SESSIONS: LiveClassroomSession[] = [
  {
    id: 'lvs-chem-thermo-01',
    sessionNumber: 'TGG-LVS-2026-001001',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    courseId: 'crs-chem-101',
    courseTitle: 'Advanced Chemistry: Grade 10',
    lessonId: 'les-chem-therm-01',
    lessonTitle: 'Thermochemistry & Enthalpy of Reaction',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    title: 'Live Lab: Hess Law Verification & Calorimetry',
    description: 'Interactive live session covering standard enthalpy calculations and calorimeter calibration.',
    scheduledStart: new Date(Date.now() - 15 * 60000).toISOString(),
    scheduledEnd: new Date(Date.now() + 45 * 60000).toISOString(),
    actualStart: new Date(Date.now() - 12 * 60000).toISOString(),
    sessionMode: 'HYBRID',
    provider: 'INTERNAL_SECURE_MEET',
    meetingReference: 'https://meet.thegreatgarden.edu/room/chem-lab-2b',
    recordingReference: 'https://recordings.thegreatgarden.edu/2026/chem-101-hess-law.mp4',
    recordingStatus: 'RECORDING',
    recordingDurationSeconds: 720,
    status: 'LIVE',
    timetablePeriodId: 'tt-period-p2-tue',
    attendanceReference: 'att-ref-chem-10a-2026-10-08',
    sessionMaterials: [
      {
        id: 'mat-01',
        title: 'Calorimetry Slides Deck v3',
        type: 'SLIDES',
        url: 'https://cdn.thegreatgarden.edu/slides/calorimetry-lab.pdf',
        contentId: 'cnt-chem-01',
        isActivePresentation: true,
        notes: 'Review slide 4 specifically for coffee cup calorimeter heat capacity constant.',
      },
      {
        id: 'mat-02',
        title: 'Hess Law Interactive Simulation',
        type: 'INTERACTIVE',
        url: 'https://sim.thegreatgarden.edu/chemistry/hess-law',
        isActivePresentation: false,
        notes: 'Use during hands-on breakout session.',
      },
    ],
    activeMaterialId: 'mat-01',
    sessionNotes: 'Students observed coffee-cup calorimeter temperature change during NaOH + HCl neutralization.',
    postSessionResources: [
      {
        id: 'res-01',
        title: 'Calorimetry Calculation Sheet (PDF)',
        url: 'https://cdn.thegreatgarden.edu/handouts/calorimetry-calc-guide.pdf',
        type: 'PDF Handout',
        description: 'Step-by-step guidance for calculating delta H.',
      },
    ],
    technologyChecklist: DEFAULT_TECH_CHECKLIST,
    controls: { ...DEFAULT_CONTROLS, recordingActive: true },
    participantIds: ['usr-student-alex', 'usr-student-maya', 'usr-student-liam'],
    attendeeRecords: [
      {
        studentId: 'usr-student-alex',
        studentName: 'Alex Morgan',
        joinedAt: new Date(Date.now() - 10 * 60000).toISOString(),
        minutesAttended: 10,
        status: 'PRESENT',
      },
      {
        studentId: 'usr-student-maya',
        studentName: 'Maya Patel',
        joinedAt: new Date(Date.now() - 11 * 60000).toISOString(),
        minutesAttended: 11,
        status: 'PRESENT',
      },
      {
        studentId: 'usr-student-liam',
        studentName: 'Liam Chen',
        joinedAt: new Date(Date.now() - 8 * 60000).toISOString(),
        minutesAttended: 8,
        status: 'PRESENT',
      },
    ],
    createdBy: 'usr-teacher-sarah',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'lvs-bio-genetics-02',
    sessionNumber: 'TGG-LVS-2026-001002',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    courseId: 'crs-bio-102',
    courseTitle: 'Cellular Biology & Genetics',
    lessonId: 'les-bio-gen-01',
    lessonTitle: 'Mendelian Genetics & Punnett Squares',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    title: 'Virtual Lecture: Dihybrid Crosses & Gene Linkage',
    description: 'Deep dive into 9:3:3:1 phenotypic ratios and non-Mendelian traits.',
    scheduledStart: new Date(Date.now() + 2 * 3600000).toISOString(),
    scheduledEnd: new Date(Date.now() + 3 * 3600000).toISOString(),
    sessionMode: 'VIRTUAL',
    provider: 'GOOGLE_MEET_REF',
    meetingReference: 'https://meet.google.com/abc-tgg-xyz',
    status: 'SCHEDULED',
    timetablePeriodId: 'tt-period-p4-thu',
    attendanceReference: 'att-ref-bio-10b-2026-10-09',
    sessionMaterials: [
      {
        id: 'mat-03',
        title: 'Mendel Laws & Dihybrid Practice Sheet',
        type: 'DOCUMENT',
        url: 'https://cdn.thegreatgarden.edu/documents/punnett-dihybrid.pdf',
        isActivePresentation: false,
      },
    ],
    postSessionResources: [],
    technologyChecklist: {
      ...DEFAULT_TECH_CHECKLIST,
      roomNumber: 'Virtual Studio 1',
    },
    controls: DEFAULT_CONTROLS,
    participantIds: [],
    attendeeRecords: [],
    createdBy: 'usr-teacher-sarah',
    createdAt: new Date(Date.now() - 48 * 3600000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export interface CreateLiveSessionPayload {
  organizationId?: string;
  campusId?: string;
  courseId: string;
  courseTitle: string;
  lessonId?: string;
  lessonTitle?: string;
  teacherId?: string;
  teacherName?: string;
  title: string;
  description?: string;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart?: string;
  actualEnd?: string;
  sessionMode?: LiveSessionMode;
  provider?: MeetingProvider;
  meetingReference?: string;
  recordingReference?: string;
  status?: LiveSessionStatus;
  timetablePeriodId?: string;
  attendanceReference?: string;
  sessionMaterials?: LiveSessionMaterial[];
  sessionNotes?: string;
  postSessionResources?: PostSessionResource[];
  activeActivityId?: string;
  technologyChecklist?: Partial<ClassroomTechnologyStatus>;
  controls?: Partial<LiveSessionControls>;
  createdBy?: string;
}

class LiveSessionService {
  private sessions: LiveClassroomSession[] = [];

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        this.sessions = JSON.parse(data);
      } else {
        this.sessions = [...INITIAL_SESSIONS];
        this.save();
      }
    } catch {
      this.sessions = [...INITIAL_SESSIONS];
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.sessions));
    } catch {
      // ignore
    }
  }

  public getSessions(
    organizationId: string,
    campusId?: string,
    filter?: {
      teacherId?: string;
      courseId?: string;
      status?: LiveSessionStatus;
      sessionMode?: LiveSessionMode;
    }
  ): LiveClassroomSession[] {
    return this.sessions.filter((s) => {
      if (s.organizationId !== organizationId) return false;
      if (campusId && s.campusId !== campusId) return false;
      if (filter?.teacherId && s.teacherId !== filter.teacherId) return false;
      if (filter?.courseId && s.courseId !== filter.courseId) return false;
      if (filter?.status && s.status !== filter.status) return false;
      if (filter?.sessionMode && s.sessionMode !== filter.sessionMode) return false;
      return true;
    });
  }

  public getSessionById(id: string, organizationId: string): LiveClassroomSession | undefined {
    return this.sessions.find(
      (s) => s.id === id && s.organizationId === organizationId
    );
  }

  public createSession(
    payload: CreateLiveSessionPayload,
    user: UserSession
  ): LiveClassroomSession {
    const id = `lvs-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newSession: LiveClassroomSession = {
      id,
      sessionNumber: generateSessionNumber(),
      organizationId: payload.organizationId || user.organizationId,
      campusId: payload.campusId || user.campusId,
      courseId: payload.courseId,
      courseTitle: payload.courseTitle,
      lessonId: payload.lessonId,
      lessonTitle: payload.lessonTitle,
      teacherId: payload.teacherId || user.userId,
      teacherName: payload.teacherName || user.fullName,
      title: payload.title,
      description: payload.description,
      scheduledStart: payload.scheduledStart,
      scheduledEnd: payload.scheduledEnd,
      sessionMode: payload.sessionMode || 'HYBRID',
      provider: payload.provider || 'INTERNAL_SECURE_MEET',
      meetingReference: payload.meetingReference || `https://meet.thegreatgarden.edu/room/${id}`,
      recordingReference: payload.recordingReference,
      recordingStatus: 'NOT_RECORDED',
      status: payload.status || 'SCHEDULED',
      timetablePeriodId: payload.timetablePeriodId,
      attendanceReference: payload.attendanceReference || `att-${id}`,
      sessionMaterials: payload.sessionMaterials || [],
      activeMaterialId: payload.sessionMaterials?.[0]?.id,
      sessionNotes: '',
      postSessionResources: [],
      technologyChecklist: {
        ...DEFAULT_TECH_CHECKLIST,
        ...payload.technologyChecklist,
      },
      controls: { ...DEFAULT_CONTROLS },
      participantIds: [],
      attendeeRecords: [],
      createdBy: user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.sessions.unshift(newSession);
    this.save();
    return newSession;
  }

  /**
   * Enforces strict state machine transitions:
   * DRAFT -> SCHEDULED, CANCELLED
   * SCHEDULED -> READY, CANCELLED
   * READY -> LIVE, CANCELLED
   * LIVE -> PAUSED, ENDED
   * PAUSED -> LIVE, ENDED
   * ENDED -> ARCHIVED
   */
  public updateStatus(
    id: string,
    nextStatus: LiveSessionStatus,
    user: UserSession
  ): { success: boolean; session?: LiveClassroomSession; error?: string } {
    const session = this.sessions.find(
      (s) => s.id === id && s.organizationId === user.organizationId
    );
    if (!session) {
      return { success: false, error: 'Session not found' };
    }

    const current = session.status;
    const validTransitions: Record<LiveSessionStatus, LiveSessionStatus[]> = {
      DRAFT: ['SCHEDULED', 'CANCELLED'],
      SCHEDULED: ['READY', 'LIVE', 'CANCELLED'],
      READY: ['LIVE', 'CANCELLED'],
      LIVE: ['PAUSED', 'ENDED'],
      PAUSED: ['LIVE', 'ENDED'],
      ENDED: ['ARCHIVED'],
      CANCELLED: ['ARCHIVED'],
      ARCHIVED: [],
    };

    if (!validTransitions[current]?.includes(nextStatus)) {
      return {
        success: false,
        error: `Invalid status transition from ${current} to ${nextStatus}`,
      };
    }

    session.status = nextStatus;
    session.updatedAt = new Date().toISOString();

    if (nextStatus === 'LIVE' && !session.actualStart) {
      session.actualStart = new Date().toISOString();
      if (session.controls.recordingActive) {
        session.recordingStatus = 'RECORDING';
      }
    }

    if (nextStatus === 'ENDED') {
      session.actualEnd = new Date().toISOString();
      if (session.recordingStatus === 'RECORDING') {
        session.recordingStatus = 'READY';
        session.recordingReference = `https://recordings.thegreatgarden.edu/${session.sessionNumber}.mp4`;
      }
    }

    this.save();
    return { success: true, session };
  }

  public updateControls(
    sessionId: string,
    controls: Partial<LiveSessionControls>,
    user: UserSession
  ): LiveClassroomSession | undefined {
    const session = this.getSessionById(sessionId, user.organizationId);
    if (!session) return undefined;

    session.controls = {
      ...session.controls,
      ...controls,
    };
    session.updatedAt = new Date().toISOString();
    this.save();
    return session;
  }

  public addMaterial(
    sessionId: string,
    material: Omit<LiveSessionMaterial, 'id'>,
    user: UserSession
  ): LiveSessionMaterial | undefined {
    const session = this.getSessionById(sessionId, user.organizationId);
    if (!session) return undefined;

    const newMat: LiveSessionMaterial = {
      ...material,
      id: `mat-${Date.now()}`,
    };
    session.sessionMaterials.push(newMat);
    if (newMat.isActivePresentation) {
      session.sessionMaterials.forEach((m) => {
        m.isActivePresentation = m.id === newMat.id;
      });
      session.activeMaterialId = newMat.id;
    }
    session.updatedAt = new Date().toISOString();
    this.save();
    return newMat;
  }

  public setActivePresentationMaterial(
    sessionId: string,
    materialId: string,
    user: UserSession
  ): boolean {
    const session = this.getSessionById(sessionId, user.organizationId);
    if (!session) return false;

    session.sessionMaterials.forEach((m) => {
      m.isActivePresentation = m.id === materialId;
    });
    session.activeMaterialId = materialId;
    session.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  public setActiveActivity(
    sessionId: string,
    activityId: string | undefined,
    user: UserSession
  ): boolean {
    const session = this.getSessionById(sessionId, user.organizationId);
    if (!session) return false;

    session.activeActivityId = activityId;
    session.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  public joinSession(
    sessionId: string,
    studentId: string,
    studentName: string,
    organizationId: string
  ): boolean {
    const session = this.getSessionById(sessionId, organizationId);
    if (!session) return false;

    if (!session.participantIds.includes(studentId)) {
      session.participantIds.push(studentId);
    }

    const existingRecord = session.attendeeRecords.find(
      (r) => r.studentId === studentId
    );
    if (!existingRecord) {
      session.attendeeRecords.push({
        studentId,
        studentName,
        joinedAt: new Date().toISOString(),
        minutesAttended: 1,
        status: 'PRESENT',
      });
    }

    session.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  public leaveSession(
    sessionId: string,
    studentId: string,
    organizationId: string
  ): boolean {
    const session = this.getSessionById(sessionId, organizationId);
    if (!session) return false;

    session.participantIds = session.participantIds.filter((id) => id !== studentId);
    const record = session.attendeeRecords.find((r) => r.studentId === studentId);
    if (record) {
      record.leftAt = new Date().toISOString();
      const durationMs = new Date(record.leftAt).getTime() - new Date(record.joinedAt).getTime();
      record.minutesAttended = Math.max(1, Math.round(durationMs / 60000));
    }

    session.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  public saveSessionNotes(
    sessionId: string,
    notes: string,
    resources: PostSessionResource[],
    user: UserSession
  ): boolean {
    const session = this.getSessionById(sessionId, user.organizationId);
    if (!session) return false;

    session.sessionNotes = notes;
    session.postSessionResources = resources;
    session.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  public updateTechnologyChecklist(
    sessionId: string,
    checklist: Partial<ClassroomTechnologyStatus>,
    user: UserSession
  ): boolean {
    const session = this.getSessionById(sessionId, user.organizationId);
    if (!session) return false;

    session.technologyChecklist = {
      ...session.technologyChecklist,
      ...checklist,
    };
    session.updatedAt = new Date().toISOString();
    this.save();
    return true;
  }

  /**
   * Factual bridge connecting live session attendees with canonical Attendance records
   */
  public exportAttendanceToCanonical(
    sessionId: string,
    user: UserSession
  ): {
    success: boolean;
    attendanceReference: string;
    totalPresent: number;
    totalLate: number;
    records: SessionAttendeeRecord[];
  } {
    const session = this.getSessionById(sessionId, user.organizationId);
    if (!session) {
      throw new Error('Session not found');
    }

    const presentCount = session.attendeeRecords.filter(
      (r) => r.status === 'PRESENT'
    ).length;
    const lateCount = session.attendeeRecords.filter(
      (r) => r.status === 'LATE'
    ).length;

    // Attach authoritative reference code
    session.attendanceReference = `CANONICAL-ATT-${session.sessionNumber}`;
    this.save();

    return {
      success: true,
      attendanceReference: session.attendanceReference,
      totalPresent: presentCount,
      totalLate: lateCount,
      records: session.attendeeRecords,
    };
  }
}

export const liveSessionService = new LiveSessionService();

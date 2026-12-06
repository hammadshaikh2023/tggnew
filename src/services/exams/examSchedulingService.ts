/**
 * The Great Garden School OS - Exam Scheduling & Operations Service (Phase 11B)
 * Comprehensive management of Exam Sessions, Room Allocations, Invigilator Assignments,
 * Seating Plans, Conflict Detection Engine, Versioning & Operational Changes.
 */

import {
  ExamSession,
  CreateExamSessionPayload,
  UpdateExamSessionPayload,
  DurationOverridePayload,
  ExamRoomAllocation,
  AllocateRoomPayload,
  ExamInvigilatorAssignment,
  AssignInvigilatorPayload,
  TeacherInvigilatorWorkload,
  ExamSeatingPlan,
  GenerateSeatingPlanPayload,
  SeatSwapPayload,
  ExamSeat,
  ExamOperationalChange,
  CreateOperationalChangePayload,
  ExamConflict,
  WaiveConflictPayload,
  ExamScheduleVersion,
  VersionDiff,
  ExamSchedulingSettings,
  ExamReadinessResult,
  StudentExamTimetableItem,
  TeacherExamDutyItem,
} from '../../types/examScheduling';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { timetableService } from '../timetable/timetableService';
import { teacherService } from '../teachers/teacherService';
import { teacherLeaveService } from '../teachers/teacherLeaveService';
import { studentService } from '../students/studentService';
import { academicCalendarService } from '../academic/academicCalendarService';
import { assessmentService } from './assessmentService';
import {
  SEED_EXAM_SETTINGS,
  SEED_EXAM_SESSIONS,
  SEED_EXAM_ROOM_ALLOCATIONS,
  SEED_INVIGILATOR_ASSIGNMENTS,
  SEED_SEATING_PLANS,
  SEED_OPERATIONAL_CHANGES,
  SEED_SCHEDULE_VERSIONS,
  SEED_EXAM_CONFLICTS,
} from '../../db/examSchedulingSeeds';

const STORAGE_KEYS = {
  SESSIONS: 'tgg_exam_sessions_v1',
  ROOM_ALLOCATIONS: 'tgg_exam_room_allocations_v1',
  INVIGILATORS: 'tgg_exam_invigilators_v1',
  SEATING_PLANS: 'tgg_exam_seating_plans_v1',
  OPERATIONAL_CHANGES: 'tgg_exam_operational_changes_v1',
  SCHEDULE_VERSIONS: 'tgg_exam_schedule_versions_v1',
  CONFLICTS: 'tgg_exam_conflicts_v1',
  SETTINGS: 'tgg_exam_scheduling_settings_v1',
};

class ExamSchedulingService {
  private static instance: ExamSchedulingService;

  private sessions: ExamSession[] = [];
  private roomAllocations: ExamRoomAllocation[] = [];
  private invigilatorAssignments: ExamInvigilatorAssignment[] = [];
  private seatingPlans: ExamSeatingPlan[] = [];
  private operationalChanges: ExamOperationalChange[] = [];
  private scheduleVersions: ExamScheduleVersion[] = [];
  private conflicts: ExamConflict[] = [];
  private settings: ExamSchedulingSettings = { ...SEED_EXAM_SETTINGS };
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): ExamSchedulingService {
    if (!ExamSchedulingService.instance) {
      ExamSchedulingService.instance = new ExamSchedulingService();
    }
    return ExamSchedulingService.instance;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('Error in exam scheduling listener:', err);
      }
    });
  }

  private loadFromStorage(): void {
    try {
      const storedSessions = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      this.sessions = storedSessions ? JSON.parse(storedSessions) : [...SEED_EXAM_SESSIONS];

      const storedAllocations = localStorage.getItem(STORAGE_KEYS.ROOM_ALLOCATIONS);
      this.roomAllocations = storedAllocations ? JSON.parse(storedAllocations) : [...SEED_EXAM_ROOM_ALLOCATIONS];

      const storedInvigilators = localStorage.getItem(STORAGE_KEYS.INVIGILATORS);
      this.invigilatorAssignments = storedInvigilators ? JSON.parse(storedInvigilators) : [...SEED_INVIGILATOR_ASSIGNMENTS];

      const storedSeating = localStorage.getItem(STORAGE_KEYS.SEATING_PLANS);
      this.seatingPlans = storedSeating ? JSON.parse(storedSeating) : [...SEED_SEATING_PLANS];

      const storedChanges = localStorage.getItem(STORAGE_KEYS.OPERATIONAL_CHANGES);
      this.operationalChanges = storedChanges ? JSON.parse(storedChanges) : [...SEED_OPERATIONAL_CHANGES];

      const storedVersions = localStorage.getItem(STORAGE_KEYS.SCHEDULE_VERSIONS);
      this.scheduleVersions = storedVersions ? JSON.parse(storedVersions) : [...SEED_SCHEDULE_VERSIONS];

      const storedConflicts = localStorage.getItem(STORAGE_KEYS.CONFLICTS);
      this.conflicts = storedConflicts ? JSON.parse(storedConflicts) : [...SEED_EXAM_CONFLICTS];

      const storedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (storedSettings) {
        this.settings = JSON.parse(storedSettings);
      }
    } catch (err) {
      console.error('Failed to load exam scheduling data from storage:', err);
      this.sessions = [...SEED_EXAM_SESSIONS];
      this.roomAllocations = [...SEED_EXAM_ROOM_ALLOCATIONS];
      this.invigilatorAssignments = [...SEED_INVIGILATOR_ASSIGNMENTS];
      this.seatingPlans = [...SEED_SEATING_PLANS];
      this.operationalChanges = [...SEED_OPERATIONAL_CHANGES];
      this.scheduleVersions = [...SEED_SCHEDULE_VERSIONS];
      this.conflicts = [...SEED_EXAM_CONFLICTS];
      this.settings = { ...SEED_EXAM_SETTINGS };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(this.sessions));
      localStorage.setItem(STORAGE_KEYS.ROOM_ALLOCATIONS, JSON.stringify(this.roomAllocations));
      localStorage.setItem(STORAGE_KEYS.INVIGILATORS, JSON.stringify(this.invigilatorAssignments));
      localStorage.setItem(STORAGE_KEYS.SEATING_PLANS, JSON.stringify(this.seatingPlans));
      localStorage.setItem(STORAGE_KEYS.OPERATIONAL_CHANGES, JSON.stringify(this.operationalChanges));
      localStorage.setItem(STORAGE_KEYS.SCHEDULE_VERSIONS, JSON.stringify(this.scheduleVersions));
      localStorage.setItem(STORAGE_KEYS.CONFLICTS, JSON.stringify(this.conflicts));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      this.notifyListeners();
    } catch (err) {
      console.error('Failed to save exam scheduling data to storage:', err);
    }
  }

  // =========================================================================
  // 1. SESSIONS ENGINE
  // =========================================================================

  public getSessions(
    filters?:
      | string
      | {
          assessmentId?: string;
          academicYearId?: string;
          termId?: string;
          campusId?: string;
          classId?: string;
          status?: string;
          date?: string;
          search?: string;
        }
  ): ExamSession[] {
    const normalized = typeof filters === 'string' ? { assessmentId: filters } : filters;
    return this.sessions.filter((s) => {
      if (normalized?.assessmentId && s.assessmentId !== normalized.assessmentId) return false;
      if (normalized?.academicYearId && s.academicYearId !== normalized.academicYearId) return false;
      if (normalized?.termId && s.termId !== normalized.termId) return false;
      if (normalized?.campusId && s.campusId !== normalized.campusId && s.campusId !== 'all') return false;
      if (normalized?.classId && !s.classIds.includes(normalized.classId)) return false;
      if (normalized?.status && s.status !== normalized.status) return false;
      if (normalized?.date && s.sessionDate !== normalized.date) return false;
      if (typeof normalized?.search === 'string' && normalized.search.trim()) {
        const q = normalized.search.toLowerCase();
        const matchTitle = s.subjectName.toLowerCase().includes(q);
        const matchCode = s.subjectCode.toLowerCase().includes(q);
        const matchAsm = s.assessmentName.toLowerCase().includes(q);
        const matchCmp = (s.componentName || '').toLowerCase().includes(q);
        if (!matchTitle && !matchCode && !matchAsm && !matchCmp) return false;
      }
      return true;
    }).sort((a, b) => {
      if (a.sessionDate !== b.sessionDate) {
        return a.sessionDate.localeCompare(b.sessionDate);
      }
      return a.startTime.localeCompare(b.startTime);
    });
  }

  public getSessionById(id: string): ExamSession | undefined {
    return this.sessions.find((s) => s.id === id);
  }

  public calculateEndTime(startTime: string, durationMinutes: number): string {
    const [hours, mins] = startTime.split(':').map(Number);
    const totalMins = hours * 60 + mins + durationMinutes;
    const endHours = Math.floor(totalMins / 60) % 24;
    const endMins = totalMins % 60;
    return `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
  }

  public createSession(payload: CreateExamSessionPayload, session: UserSession): ExamSession {
    const endTime = payload.endTime || this.calculateEndTime(payload.startTime, payload.durationMinutes);
    const now = new Date().toISOString();

    // Determine eligible students count
    const allStudents = studentService.getAllStudents(session);
    const eligibleStudents = allStudents.filter((std) => {
      if (payload.classIds && payload.classIds.length > 0) {
        // match grade/class
        const matchesClass = payload.classNames?.some((cn) => std.gradeLevel.toLowerCase().includes(cn.toLowerCase()));
        if (!matchesClass && !payload.classIds.includes(std.gradeLevel)) return false;
      }
      return std.status === 'active';
    });

    const newSession: ExamSession = {
      id: `ses_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId: payload.organizationId || session.organizationId,
      campusId: payload.campusId || session.campusId || 'campus_tgg_main',
      academicYearId: payload.academicYearId,
      termId: payload.termId,
      assessmentId: payload.assessmentId,
      assessmentName: payload.assessmentName || 'Assessment',
      assessmentCode: payload.assessmentCode || 'ASM',
      subjectId: payload.subjectId,
      subjectName: payload.subjectName,
      subjectCode: payload.subjectCode,
      componentId: payload.componentId,
      componentName: payload.componentName,
      componentCode: payload.componentCode,
      classIds: payload.classIds,
      classNames: payload.classNames || ['Class'],
      sectionIds: payload.sectionIds,
      sectionNames: payload.sectionNames || ['Section A'],
      sessionDate: payload.sessionDate,
      startTime: payload.startTime,
      endTime,
      durationMinutes: payload.durationMinutes,
      originalDurationMinutes: payload.originalDurationMinutes || payload.durationMinutes,
      durationOverrideReason: payload.durationOverrideReason,
      durationOverrideAuthorizedBy: payload.durationOverrideAuthorizedBy,
      sessionType: payload.sessionType || 'written',
      status: 'SCHEDULED',
      version: 1,
      isPublished: false,
      totalEligibleStudents: eligibleStudents.length || 30,
      allocatedStudentsCount: 0,
      roomAllocationsCount: 0,
      invigilatorsCount: 0,
      seatingGenerated: false,
      specialInstructions: payload.specialInstructions,
      createdAt: now,
      updatedAt: now,
      createdBy: session.userId,
    };

    this.sessions.push(newSession);
    this.saveToStorage();

    auditService.log({
      organizationId: newSession.organizationId,
      campusId: newSession.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'CREATE' as any,
      entityType: 'ExamSession' as any,
      entityId: newSession.id,
      entityName: `${newSession.subjectName} (${newSession.sessionDate})`,
      changesSummary: `Created exam session for ${newSession.subjectName} on ${newSession.sessionDate} ${newSession.startTime}-${newSession.endTime}`,
      status: 'SUCCESS',
    });

    // Run auto-conflict check
    this.runConflictCheck(newSession.id);

    return newSession;
  }

  public updateSession(id: string, payload: UpdateExamSessionPayload, session: UserSession): ExamSession {
    const idx = this.sessions.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error(`Exam session not found for ID: ${id}`);

    const prev = { ...this.sessions[idx] };
    const duration = payload.durationMinutes !== undefined ? payload.durationMinutes : prev.durationMinutes;
    const startTime = payload.startTime || prev.startTime;
    const endTime = payload.endTime || (payload.durationMinutes || payload.startTime ? this.calculateEndTime(startTime, duration) : prev.endTime);

    const updated: ExamSession = {
      ...prev,
      ...payload,
      startTime,
      endTime,
      durationMinutes: duration,
      updatedAt: new Date().toISOString(),
    };

    this.sessions[idx] = updated;
    this.saveToStorage();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'UPDATE' as any,
      entityType: 'ExamSession' as any,
      entityId: updated.id,
      entityName: updated.subjectName,
      changesSummary: `Updated exam session ${updated.subjectName} (${updated.sessionDate} ${updated.startTime})`,
      status: 'SUCCESS',
    });

    this.runConflictCheck(updated.id);
    return updated;
  }

  public deleteSession(id: string, session: UserSession): void {
    const idx = this.sessions.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error(`Exam session not found for ID: ${id}`);
    const deleted = this.sessions[idx];

    // Remove associated allocations, invigilators, seating
    this.roomAllocations = this.roomAllocations.filter((a) => a.sessionId !== id);
    this.invigilatorAssignments = this.invigilatorAssignments.filter((i) => i.sessionId !== id);
    this.seatingPlans = this.seatingPlans.filter((sp) => sp.sessionId !== id);
    this.conflicts = this.conflicts.filter((c) => c.sessionId !== id && c.relatedSessionId !== id);

    this.sessions.splice(idx, 1);
    this.saveToStorage();

    auditService.log({
      organizationId: deleted.organizationId,
      campusId: deleted.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'DELETE' as any,
      entityType: 'ExamSession' as any,
      entityId: deleted.id,
      entityName: deleted.subjectName,
      changesSummary: `Deleted exam session ${deleted.subjectName} on ${deleted.sessionDate}`,
      status: 'SUCCESS',
    });
  }

  public overrideDuration(payload: DurationOverridePayload, session: UserSession): ExamSession {
    const s = this.getSessionById(payload.sessionId);
    if (!s) throw new Error('Session not found');

    const original = s.originalDurationMinutes || s.durationMinutes;
    const newEndTime = this.calculateEndTime(s.startTime, payload.newDurationMinutes);

    return this.updateSession(
      payload.sessionId,
      {
        durationMinutes: payload.newDurationMinutes,
        originalDurationMinutes: original,
        durationOverrideReason: payload.reason,
        durationOverrideAuthorizedBy: payload.authorizedBy || session.fullName,
        endTime: newEndTime,
      },
      session
    );
  }

  public autoGenerateScheduleFromAssessment(
    assessmentId: string,
    startDate: string,
    session: UserSession
  ): ExamSession[] {
    const assessment = assessmentService.getAssessmentById(assessmentId);
    if (!assessment) throw new Error('Assessment not found');

    const created: ExamSession[] = [];
    let currentDate = new Date(startDate);

    // Filter out weekends and holidays
    const getNextWorkingDate = (date: Date): Date => {
      const d = new Date(date);
      while (d.getDay() === 0 || d.getDay() === 6) {
        d.setDate(d.getDate() + 1);
      }
      return d;
    };

    assessment.subjects.forEach((subj) => {
      currentDate = getNextWorkingDate(currentDate);
      const dateStr = currentDate.toISOString().split('T')[0];

      if (subj.componentMode === 'WITH_COMPONENTS' && subj.components && subj.components.length > 0) {
        subj.components.forEach((cmp, cmpIdx) => {
          const startTime = cmpIdx === 0 ? '09:00' : '11:00';
          const duration = cmp.duration || 90;
          const newSession = this.createSession(
            {
              academicYearId: assessment.academicYearId,
              termId: assessment.termId,
              assessmentId: assessment.id,
              assessmentName: assessment.name,
              assessmentCode: assessment.code,
              subjectId: subj.subjectId,
              subjectName: subj.subjectName,
              subjectCode: subj.subjectCode,
              componentId: cmp.id,
              componentName: cmp.name,
              componentCode: cmp.code,
              classIds: assessment.classId ? [assessment.classId] : ['class_grade_10'],
              classNames: assessment.className ? [assessment.className] : ['Grade 10'],
              sectionIds: assessment.sectionIds || ['sec_10_a', 'sec_10_b'],
              sectionNames: assessment.sectionNames || ['Section A', 'Section B'],
              sessionDate: dateStr,
              startTime,
              durationMinutes: duration,
              sessionType: cmp.componentType === 'PRACTICAL' ? 'practical' : cmp.componentType === 'ORAL' ? 'oral' : 'written',
            },
            session
          );
          created.push(newSession);
        });
      } else {
        const newSession = this.createSession(
          {
            academicYearId: assessment.academicYearId,
            termId: assessment.termId,
            assessmentId: assessment.id,
            assessmentName: assessment.name,
            assessmentCode: assessment.code,
            subjectId: subj.subjectId,
            subjectName: subj.subjectName,
            subjectCode: subj.subjectCode,
            classIds: assessment.classId ? [assessment.classId] : ['class_grade_10'],
            classNames: assessment.className ? [assessment.className] : ['Grade 10'],
            sectionIds: assessment.sectionIds || ['sec_10_a', 'sec_10_b'],
            sectionNames: assessment.sectionNames || ['Section A', 'Section B'],
            sessionDate: dateStr,
            startTime: '09:00',
            durationMinutes: 90,
            sessionType: 'written',
          },
          session
        );
        created.push(newSession);
      }

      // advance day
      currentDate.setDate(currentDate.getDate() + 1);
    });

    return created;
  }

  public autoScheduleAssessment(
    assessmentId: string,
    options: {
      startDate?: string;
      dailyStartTime?: string;
      breakMinutesBetweenPapers?: number;
      skipWeekends?: boolean;
      defaultRoomId?: string;
    },
    session: UserSession
  ): ExamSession[] {
    const startDate = options.startDate || new Date().toISOString().split('T')[0];
    return this.autoGenerateScheduleFromAssessment(assessmentId, startDate, session);
  }

  public runConflictCheckForAssessment(assessmentId: string): ExamConflict[] {
    const targetSessions = this.sessions.filter((s) => s.assessmentId === assessmentId);
    if (targetSessions.length === 0) {
      return this.runConflictCheck();
    }
    const allDetected: ExamConflict[] = [];
    targetSessions.forEach((s) => {
      const res = this.runConflictCheck(s.id);
      res.forEach((c) => {
        if (!allDetected.some((x) => x.id === c.id)) {
          allDetected.push(c);
        }
      });
    });
    return allDetected;
  }

  // =========================================================================
  // 2. ROOM ALLOCATION
  // =========================================================================

  public getRoomAllocations(sessionId?: string): ExamRoomAllocation[] {
    if (!sessionId) return this.roomAllocations;
    return this.roomAllocations.filter((r) => r.sessionId === sessionId);
  }

  public allocateRoom(payload: AllocateRoomPayload, session: UserSession): ExamRoomAllocation {
    const s = this.getSessionById(payload.sessionId);
    if (!s) throw new Error(`Exam session not found: ${payload.sessionId}`);

    // Fetch room from timetable service
    const room = timetableService.getRoomById(payload.roomId);
    if (!room) throw new Error(`Room not found in infrastructure catalog: ${payload.roomId}`);

    // Determine students for this room
    const allStudents = studentService.getAllStudents(session);
    const eligibleStudents = allStudents.filter((std) => {
      if (s.classIds.length > 0) {
        const matchesClass = s.classNames.some((cn) => std.gradeLevel.toLowerCase().includes(cn.toLowerCase()));
        if (!matchesClass && !s.classIds.includes(std.gradeLevel)) return false;
      }
      return std.status === 'active';
    });

    const studentIds = payload.studentIds || eligibleStudents.map((std) => std.id).slice(0, room.capacity);

    const now = new Date().toISOString();
    const newAllocation: ExamRoomAllocation = {
      id: `alloc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId: payload.sessionId,
      roomId: room.id,
      roomName: room.name,
      roomNumber: room.roomNumber,
      buildingName: room.building,
      floor: room.floor,
      roomType: room.roomType,
      capacity: room.capacity,
      studentIds,
      allocatedCount: studentIds.length,
      sectionIds: payload.sectionIds || s.sectionIds,
      status: 'allocated',
      notes: payload.notes,
      createdAt: now,
      updatedAt: now,
    };

    this.roomAllocations.push(newAllocation);

    // Update session metrics
    s.roomAllocationsCount = this.roomAllocations.filter((a) => a.sessionId === s.id).length;
    s.allocatedStudentsCount = this.roomAllocations
      .filter((a) => a.sessionId === s.id)
      .reduce((sum, a) => sum + a.allocatedCount, 0);

    this.saveToStorage();

    auditService.log({
      organizationId: s.organizationId,
      campusId: s.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'CREATE' as any,
      entityType: 'RoomAllocation' as any,
      entityId: newAllocation.id,
      entityName: `${room.name} for ${s.subjectName}`,
      changesSummary: `Allocated room ${room.name} (Cap: ${room.capacity}) to ${s.subjectName} with ${studentIds.length} students`,
      status: 'SUCCESS',
    });

    this.runConflictCheck(s.id);
    return newAllocation;
  }

  public removeRoomAllocation(allocationId: string, session: UserSession): void {
    const idx = this.roomAllocations.findIndex((a) => a.id === allocationId);
    if (idx === -1) return;
    const deleted = this.roomAllocations[idx];

    // Remove seating plan associated with this room allocation
    this.seatingPlans = this.seatingPlans.filter(
      (sp) => !(sp.sessionId === deleted.sessionId && sp.roomId === deleted.roomId)
    );

    this.roomAllocations.splice(idx, 1);

    const s = this.getSessionById(deleted.sessionId);
    if (s) {
      s.roomAllocationsCount = this.roomAllocations.filter((a) => a.sessionId === s.id).length;
      s.allocatedStudentsCount = this.roomAllocations
        .filter((a) => a.sessionId === s.id)
        .reduce((sum, a) => sum + a.allocatedCount, 0);
      s.seatingGenerated = this.seatingPlans.some((sp) => sp.sessionId === s.id);
    }

    this.saveToStorage();

    auditService.log({
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'DELETE' as any,
      entityType: 'RoomAllocation' as any,
      entityId: deleted.id,
      entityName: deleted.roomName,
      changesSummary: `De-allocated room ${deleted.roomName} from session`,
      status: 'SUCCESS',
    });

    if (s) this.runConflictCheck(s.id);
  }

  // =========================================================================
  // 3. INVIGILATOR ASSIGNMENTS & WORKLOAD
  // =========================================================================

  public getInvigilatorAssignments(sessionId?: string): ExamInvigilatorAssignment[] {
    if (!sessionId) return this.invigilatorAssignments;
    return this.invigilatorAssignments.filter((i) => i.sessionId === sessionId);
  }

  public assignInvigilator(payload: AssignInvigilatorPayload, session: UserSession): ExamInvigilatorAssignment {
    const s = this.getSessionById(payload.sessionId);
    if (!s) throw new Error(`Exam session not found: ${payload.sessionId}`);

    const teacher = teacherService.getTeacherById(payload.teacherId);
    if (!teacher) throw new Error(`Teacher not found: ${payload.teacherId}`);

    // Check if room specified or pick first room allocation
    const roomAllocation = payload.roomAllocationId
      ? this.roomAllocations.find((a) => a.id === payload.roomAllocationId)
      : this.roomAllocations.find((a) => a.sessionId === s.id);

    const newAssignment: ExamInvigilatorAssignment = {
      id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId: s.id,
      sessionTitle: `${s.subjectName}${s.componentName ? ` — ${s.componentName}` : ''}`,
      roomAllocationId: roomAllocation?.id,
      roomId: roomAllocation?.roomId,
      roomName: roomAllocation?.roomName,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      teacherEmail: teacher.email,
      teacherEmployeeId: teacher.employeeId,
      role: payload.role,
      sessionDate: s.sessionDate,
      startTime: s.startTime,
      endTime: s.endTime,
      status: 'assigned',
      assignedBy: session.userId,
      assignedAt: new Date().toISOString(),
      notes: payload.notes,
    };

    this.invigilatorAssignments.push(newAssignment);

    // Update session invigilator count
    s.invigilatorsCount = this.invigilatorAssignments.filter((i) => i.sessionId === s.id).length;

    this.saveToStorage();

    auditService.log({
      organizationId: s.organizationId,
      campusId: s.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'CREATE' as any,
      entityType: 'InvigilatorAssignment' as any,
      entityId: newAssignment.id,
      entityName: `${teacher.fullName} as ${payload.role}`,
      changesSummary: `Assigned ${teacher.fullName} as ${payload.role} for ${s.subjectName} on ${s.sessionDate}`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Exam Invigilation Duty: ${s.subjectName}`,
      message: `You have been appointed as ${payload.role.replace(/_/g, ' ')} for ${s.subjectName} on ${s.sessionDate} (${s.startTime}–${s.endTime}) in ${roomAllocation?.roomName || 'Assigned Hall'}.`,
      priority: 'normal',
      category: 'general',
      campusId: s.campusId,
      recipientId: teacher.id,
    });

    this.runConflictCheck(s.id);
    return newAssignment;
  }

  public removeInvigilator(assignmentId: string, session: UserSession): void {
    const idx = this.invigilatorAssignments.findIndex((i) => i.id === assignmentId);
    if (idx === -1) return;
    const deleted = this.invigilatorAssignments[idx];

    this.invigilatorAssignments.splice(idx, 1);

    const s = this.getSessionById(deleted.sessionId);
    if (s) {
      s.invigilatorsCount = this.invigilatorAssignments.filter((i) => i.sessionId === s.id).length;
    }

    this.saveToStorage();

    auditService.log({
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'DELETE' as any,
      entityType: 'InvigilatorAssignment' as any,
      entityId: deleted.id,
      entityName: deleted.teacherName,
      changesSummary: `Removed invigilator duty for ${deleted.teacherName}`,
      status: 'SUCCESS',
    });

    if (s) this.runConflictCheck(s.id);
  }

  public getTeacherWorkload(): TeacherInvigilatorWorkload[] {
    const teachers = teacherService.getAllTeachers();
    return teachers.map((t) => {
      const duties = this.invigilatorAssignments.filter((i) => i.teacherId === t.id);
      const totalMinutes = duties.reduce((acc, d) => {
        const s = this.getSessionById(d.sessionId);
        return acc + (s ? s.durationMinutes : 90);
      }, 0);

      const dates = Array.from(new Set(duties.map((d) => d.sessionDate)));

      // Check leave
      const leaves = teacherLeaveService.getRequests({ teacherId: t.id });
      const isOnLeave = dates.some((d) =>
        leaves.some((l) => l.status === 'Approved' && l.startDate <= d && l.endDate >= d)
      );

      // Check overlapping sessions
      let hasOverlaps = false;
      for (let i = 0; i < duties.length; i++) {
        for (let j = i + 1; j < duties.length; j++) {
          if (
            duties[i].sessionDate === duties[j].sessionDate &&
            duties[i].startTime < duties[j].endTime &&
            duties[i].endTime > duties[j].startTime
          ) {
            hasOverlaps = true;
            break;
          }
        }
      }

      return {
        teacherId: t.id,
        teacherName: t.fullName,
        teacherCode: t.employeeId,
        assignedSessionsCount: duties.length,
        totalHours: Math.round((totalMinutes / 60) * 10) / 10,
        datesAssigned: dates,
        isOnLeaveOnAssignedDates: isOnLeave,
        hasOverlaps,
      };
    });
  }

  public getTeacherDuties(teacherId: string): TeacherExamDutyItem[] {
    const duties = this.invigilatorAssignments.filter((i) => i.teacherId === teacherId);
    return duties.map((d) => {
      const s = this.getSessionById(d.sessionId);
      const coInvigilators = this.invigilatorAssignments
        .filter((other) => other.sessionId === d.sessionId && other.teacherId !== teacherId)
        .map((other) => `${other.teacherName} (${other.role.replace(/_/g, ' ')})`);

      return {
        id: d.id,
        sessionId: d.sessionId,
        assessmentName: s?.assessmentName || 'Mid-Term Examination',
        subjectName: s?.subjectName || d.sessionTitle,
        componentName: s?.componentName,
        role: d.role,
        date: d.sessionDate,
        startTime: d.startTime,
        endTime: d.endTime,
        durationMinutes: s?.durationMinutes || 90,
        roomName: d.roomName || 'Examination Hall',
        roomNumber: 'HAL-01',
        buildingName: 'Academic Pavilion',
        floor: 'Floor 1',
        totalStudents: s?.allocatedStudentsCount || 34,
        coInvigilators,
        status: d.status,
        instructions: s?.specialInstructions,
      };
    }).sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });
  }

  // =========================================================================
  // 4. SEATING PLAN GENERATOR & GRID LAYOUT
  // =========================================================================

  public getSeatingPlansForSession(sessionId: string): ExamSeatingPlan[] {
    return this.seatingPlans.filter((sp) => sp.sessionId === sessionId);
  }

  public getSeatingPlanById(id: string): ExamSeatingPlan | undefined {
    return this.seatingPlans.find((sp) => sp.id === id);
  }

  public generateSeatingPlan(payload: GenerateSeatingPlanPayload, session: UserSession): ExamSeatingPlan {
    const s = this.getSessionById(payload.sessionId);
    if (!s) throw new Error(`Exam session not found: ${payload.sessionId}`);

    const room = timetableService.getRoomById(payload.roomId);
    if (!room) throw new Error(`Room not found: ${payload.roomId}`);

    const allocation = this.roomAllocations.find(
      (a) => a.sessionId === s.id && a.roomId === payload.roomId
    );
    if (!allocation) throw new Error(`Room allocation does not exist for session ${s.id} in room ${payload.roomId}`);

    // Rows and Columns calculation based on capacity or requested
    const rows = payload.rows || Math.min(8, Math.ceil(Math.sqrt(room.capacity)));
    const columns = payload.columns || Math.ceil(room.capacity / rows);
    const totalSeats = rows * columns;

    const policy = payload.policy || this.settings.defaultSeatingPolicy || 'alternating_sections';
    const numberingFormat = payload.numberingFormat || this.settings.defaultNumberingFormat || 'row_col';
    const blocked = payload.blockedSeats || [];
    const aisles = payload.aisleColumns || (columns >= 6 ? [Math.floor(columns / 2)] : []);

    // Fetch and sort students based on policy
    const allStudents = studentService.getAllStudents(session);
    let eligibleStudents = allStudents.filter((std) => allocation.studentIds.includes(std.id));
    if (eligibleStudents.length === 0) {
      eligibleStudents = allStudents
        .filter((std) => s.classNames.some((cn) => std.gradeLevel.toLowerCase().includes(cn.toLowerCase())))
        .slice(0, room.capacity);
    }

    // Apply policy sorting
    if (policy === 'alphabetical') {
      eligibleStudents.sort((a, b) => a.fullName.localeCompare(b.fullName));
    } else if (policy === 'roll_number') {
      eligibleStudents.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));
    } else if (policy === 'randomized') {
      eligibleStudents.sort(() => Math.random() - 0.5);
    } else if (policy === 'alternating_sections') {
      // Divide by section and alternate
      const secA = eligibleStudents.filter((std) => std.classSectionName?.includes('10-A') || std.classSectionId?.includes('10a'));
      const secB = eligibleStudents.filter((std) => !secA.includes(std));
      const interleaved: typeof eligibleStudents = [];
      const maxLen = Math.max(secA.length, secB.length);
      for (let i = 0; i < maxLen; i++) {
        if (secA[i]) interleaved.push(secA[i]);
        if (secB[i]) interleaved.push(secB[i]);
      }
      eligibleStudents = interleaved;
    }

    const seats: ExamSeat[] = [];
    let studentIdx = 0;
    const planId = `sp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    for (let r = 1; r <= rows; r++) {
      const rowLetter = String.fromCharCode(64 + r);
      for (let c = 1; c <= columns; c++) {
        let seatNumber = `${rowLetter}-${c.toString().padStart(2, '0')}`;
        if (numberingFormat === 'sequential') {
          seatNumber = `SEAT-${((r - 1) * columns + c).toString().padStart(3, '0')}`;
        }

        const isBlocked = blocked.includes(seatNumber) || blocked.includes(`R${r}C${c}`);
        const student = !isBlocked && studentIdx < eligibleStudents.length ? eligibleStudents[studentIdx++] : undefined;

        seats.push({
          id: `seat_${planId}_r${r}_c${c}`,
          seatingPlanId: planId,
          sessionId: s.id,
          roomId: room.id,
          seatNumber,
          row: r,
          col: c,
          studentId: student?.id,
          studentName: student?.fullName,
          rollNumber: student?.rollNumber,
          admissionNumber: student?.admissionNumber,
          classId: s.classIds[0],
          className: student?.gradeLevel || s.classNames[0],
          sectionId: student?.classSectionId,
          sectionName: student?.classSectionName,
          isBlocked,
        });
      }
    }

    const newPlan: ExamSeatingPlan = {
      id: planId,
      sessionId: s.id,
      roomId: room.id,
      roomName: room.name,
      rows,
      columns,
      totalSeats,
      aisleColumns: aisles,
      blockedSeats: blocked,
      teacherDeskPosition: payload.teacherDeskPosition || 'front_center',
      policy,
      numberingFormat,
      seats,
      seatedStudentsCount: seats.filter((st) => st.studentId).length,
      emptySeatsCount: seats.filter((st) => !st.studentId && !st.isBlocked).length,
      version: 1,
      isLocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Remove existing plan for this session and room if any
    this.seatingPlans = this.seatingPlans.filter(
      (sp) => !(sp.sessionId === s.id && sp.roomId === room.id)
    );
    this.seatingPlans.push(newPlan);

    s.seatingGenerated = true;
    allocation.status = 'seating_generated';

    this.saveToStorage();

    auditService.log({
      organizationId: s.organizationId,
      campusId: s.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'CREATE' as any,
      entityType: 'SeatingPlan' as any,
      entityId: newPlan.id,
      entityName: `Seating Plan ${room.name} (${s.subjectName})`,
      changesSummary: `Generated seating plan for ${room.name} with ${newPlan.seatedStudentsCount} seated students (${policy})`,
      status: 'SUCCESS',
    });

    this.runConflictCheck(s.id);
    return newPlan;
  }

  public swapSeats(payload: SeatSwapPayload, session: UserSession): ExamSeatingPlan {
    const plan = this.getSeatingPlanById(payload.seatingPlanId);
    if (!plan) throw new Error('Seating plan not found');

    const seatA = plan.seats.find((st) => st.id === payload.seatIdA);
    const seatB = plan.seats.find((st) => st.id === payload.seatIdB);
    if (!seatA || !seatB) throw new Error('Target seats not found');

    // Swap student assignments
    const tempStudent = {
      studentId: seatA.studentId,
      studentName: seatA.studentName,
      rollNumber: seatA.rollNumber,
      admissionNumber: seatA.admissionNumber,
      classId: seatA.classId,
      className: seatA.className,
      sectionId: seatA.sectionId,
      sectionName: seatA.sectionName,
    };

    seatA.studentId = seatB.studentId;
    seatA.studentName = seatB.studentName;
    seatA.rollNumber = seatB.rollNumber;
    seatA.admissionNumber = seatB.admissionNumber;
    seatA.classId = seatB.classId;
    seatA.className = seatB.className;
    seatA.sectionId = seatB.sectionId;
    seatA.sectionName = seatB.sectionName;

    seatB.studentId = tempStudent.studentId;
    seatB.studentName = tempStudent.studentName;
    seatB.rollNumber = tempStudent.rollNumber;
    seatB.admissionNumber = tempStudent.admissionNumber;
    seatB.classId = tempStudent.classId;
    seatB.className = tempStudent.className;
    seatB.sectionId = tempStudent.sectionId;
    seatB.sectionName = tempStudent.sectionName;

    plan.version += 1;
    plan.updatedAt = new Date().toISOString();

    this.saveToStorage();

    auditService.log({
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'UPDATE' as any,
      entityType: 'SeatingPlan' as any,
      entityId: plan.id,
      entityName: `Seat Swap: ${seatA.seatNumber} <-> ${seatB.seatNumber}`,
      changesSummary: `Swapped student seats between ${seatA.seatNumber} and ${seatB.seatNumber}. Reason: ${payload.reason || 'Administrative adjustment'}`,
      status: 'SUCCESS',
    });

    return plan;
  }

  public lockSeatingPlan(planId: string, isLocked: boolean, session: UserSession): ExamSeatingPlan {
    const plan = this.getSeatingPlanById(planId);
    if (!plan) throw new Error('Seating plan not found');

    plan.isLocked = isLocked;
    plan.updatedAt = new Date().toISOString();
    this.saveToStorage();

    auditService.log({
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: isLocked ? 'LOCK' as any : 'UNLOCK' as any,
      entityType: 'SeatingPlan' as any,
      entityId: plan.id,
      entityName: plan.roomName,
      changesSummary: `${isLocked ? 'Locked' : 'Unlocked'} seating plan for ${plan.roomName}`,
      status: 'SUCCESS',
    });

    return plan;
  }

  // =========================================================================
  // 5. OPERATIONAL CHANGES ENGINE
  // =========================================================================

  public getOperationalChanges(assessmentId?: string, sessionId?: string): ExamOperationalChange[] {
    return this.operationalChanges.filter((ch) => {
      if (assessmentId && ch.assessmentId !== assessmentId) return false;
      if (sessionId && ch.sessionId !== sessionId) return false;
      return true;
    }).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }

  public createOperationalChange(
    payload: CreateOperationalChangePayload,
    session: UserSession
  ): ExamOperationalChange {
    const s = this.getSessionById(payload.sessionId);
    if (!s) throw new Error(`Session not found: ${payload.sessionId}`);

    const now = new Date().toISOString();
    const newChange: ExamOperationalChange = {
      id: `op_change_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId: s.id,
      sessionTitle: `${s.subjectName}${s.componentName ? ` — ${s.componentName}` : ''}`,
      assessmentId: s.assessmentId,
      assessmentName: s.assessmentName,
      changeType: payload.changeType,
      title: payload.title,
      reason: payload.reason,
      previousValue: payload.previousValue,
      newValue: payload.newValue,
      effectiveDate: payload.effectiveDate,
      requestedBy: session.userId,
      requestedByName: session.fullName,
      requestedAt: now,
      status: payload.autoApprove ? 'APPROVED' : 'PENDING',
      approvedBy: payload.autoApprove ? session.userId : undefined,
      approvedByName: payload.autoApprove ? session.fullName : undefined,
      approvedAt: payload.autoApprove ? now : undefined,
      impact: {
        studentsCount: s.allocatedStudentsCount || s.totalEligibleStudents,
        teachersCount: s.invigilatorsCount || 1,
        roomsCount: s.roomAllocationsCount || 1,
        sectionsCount: s.sectionIds.length || 1,
      },
      notificationsSent: false,
    };

    if (payload.autoApprove) {
      this.applyOperationalChangeEffect(newChange, session);
    }

    this.operationalChanges.unshift(newChange);
    this.saveToStorage();

    auditService.log({
      organizationId: s.organizationId,
      campusId: s.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'CREATE' as any,
      entityType: 'OperationalChange' as any,
      entityId: newChange.id,
      entityName: newChange.title,
      changesSummary: `Created operational change: ${newChange.title} (${newChange.changeType}) - ${newChange.status}`,
      status: 'SUCCESS',
    });

    return newChange;
  }

  public approveOperationalChange(changeId: string, session: UserSession): ExamOperationalChange {
    const idx = this.operationalChanges.findIndex((ch) => ch.id === changeId);
    if (idx === -1) throw new Error('Operational change not found');

    const ch = this.operationalChanges[idx];
    ch.status = 'APPROVED';
    ch.approvedBy = session.userId;
    ch.approvedByName = session.fullName;
    ch.approvedAt = new Date().toISOString();

    this.applyOperationalChangeEffect(ch, session);
    this.saveToStorage();

    auditService.log({
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'APPROVE' as any,
      entityType: 'OperationalChange' as any,
      entityId: ch.id,
      entityName: ch.title,
      changesSummary: `Approved operational change: ${ch.title}`,
      status: 'SUCCESS',
    });

    return ch;
  }

  private applyOperationalChangeEffect(ch: ExamOperationalChange, session: UserSession): void {
    const s = this.getSessionById(ch.sessionId);
    if (!s) return;

    s.version += 1;

    // Send notifications if enabled
    if (this.settings.autoNotifyOnOperationalChange && !ch.notificationsSent) {
      notificationService.send({
        title: `Exam Schedule Change: ${s.subjectName}`,
        message: `${ch.title}: ${ch.reason}. Effective ${ch.effectiveDate}.`,
        priority: 'high',
        category: 'general',
        campusId: s.campusId,
      });
      ch.notificationsSent = true;
      ch.notificationsSentAt = new Date().toISOString();
    }
  }

  // =========================================================================
  // 6. CONFLICT ENGINE
  // =========================================================================

  public getConflicts(
    filters?:
      | string
      | {
          assessmentId?: string;
          sessionId?: string;
          severity?: 'critical' | 'warning' | 'info';
          waived?: boolean;
        }
  ): ExamConflict[] {
    const normalized = typeof filters === 'string' ? { assessmentId: filters } : filters;
    const assessmentSessionIds = normalized?.assessmentId
      ? new Set(this.sessions.filter((s) => s.assessmentId === normalized.assessmentId).map((s) => s.id))
      : null;

    return this.conflicts.filter((c) => {
      if (
        assessmentSessionIds &&
        !assessmentSessionIds.has(c.sessionId) &&
        (!c.relatedSessionId || !assessmentSessionIds.has(c.relatedSessionId))
      ) {
        return false;
      }
      if (normalized?.sessionId && c.sessionId !== normalized.sessionId && c.relatedSessionId !== normalized.sessionId) {
        return false;
      }
      if (normalized?.severity && c.severity !== normalized.severity) return false;
      if (normalized?.waived !== undefined && c.isWaived !== normalized.waived) return false;
      return true;
    });
  }

  public runConflictCheck(targetSessionId?: string): ExamConflict[] {
    const detected: ExamConflict[] = [];
    const sessionsToCheck = targetSessionId
      ? this.sessions.filter((s) => s.id === targetSessionId)
      : this.sessions;

    const allRooms = timetableService.getRooms(this.settings.organizationId);
    const holidays = academicCalendarService.getHolidays(this.settings.organizationId);

    sessionsToCheck.forEach((s) => {
      // 1. Holiday Check
      const isHoliday = holidays.some(
        (h) => h.startDate <= s.sessionDate && h.endDate >= s.sessionDate
      );
      if (isHoliday && this.settings.preventSchedulingOnHolidays) {
        detected.push({
          id: `cnf_hol_${s.id}`,
          type: 'HOLIDAY_CONFLICT',
          severity: 'critical',
          title: 'Scheduled on Institutional Holiday',
          description: `Exam session for ${s.subjectName} is scheduled on ${s.sessionDate}, which coincides with an official academic calendar holiday.`,
          sessionId: s.id,
          sessionTitle: s.subjectName,
          date: s.sessionDate,
          isWaived: false,
          canAutoFix: true,
          createdAt: new Date().toISOString(),
        });
      }

      // 2. Room Overlap Check
      const sAllocations = this.roomAllocations.filter((a) => a.sessionId === s.id);
      sAllocations.forEach((alloc) => {
        // Room capacity check
        const roomDef = allRooms.find((r) => r.id === alloc.roomId);
        if (roomDef && alloc.allocatedCount > roomDef.capacity) {
          detected.push({
            id: `cnf_cap_${alloc.id}`,
            type: 'CAPACITY_EXCEEDED',
            severity: 'critical',
            title: 'Room Capacity Exceeded',
            description: `${alloc.roomName} has an authorized capacity of ${roomDef.capacity}, but ${alloc.allocatedCount} students are allocated.`,
            sessionId: s.id,
            sessionTitle: s.subjectName,
            relatedEntityId: alloc.roomId,
            relatedEntityName: alloc.roomName,
            date: s.sessionDate,
            isWaived: false,
            canAutoFix: false,
            createdAt: new Date().toISOString(),
          });
        }

        // Overlapping room usage in other sessions
        const otherAllocations = this.roomAllocations.filter(
          (other) => other.sessionId !== s.id && other.roomId === alloc.roomId
        );
        otherAllocations.forEach((otherAlloc) => {
          const otherS = this.getSessionById(otherAlloc.sessionId);
          if (
            otherS &&
            otherS.sessionDate === s.sessionDate &&
            otherS.startTime < s.endTime &&
            otherS.endTime > s.startTime
          ) {
            detected.push({
              id: `cnf_rm_ovr_${s.id}_${otherS.id}`,
              type: 'ROOM_OVERLAP',
              severity: 'critical',
              title: 'Double Booking: Exam Room Conflict',
              description: `${alloc.roomName} is simultaneously assigned to ${s.subjectName} (${s.startTime}–${s.endTime}) and ${otherS.subjectName} (${otherS.startTime}–${otherS.endTime}).`,
              sessionId: s.id,
              sessionTitle: s.subjectName,
              relatedSessionId: otherS.id,
              relatedSessionTitle: otherS.subjectName,
              relatedEntityId: alloc.roomId,
              relatedEntityName: alloc.roomName,
              date: s.sessionDate,
              isWaived: false,
              canAutoFix: true,
              createdAt: new Date().toISOString(),
            });
          }
        });
      });

      // 3. Invigilator Overlap & Leave Check
      const sInvigilators = this.invigilatorAssignments.filter((i) => i.sessionId === s.id);
      if (sInvigilators.length === 0 && s.status !== 'DRAFT') {
        detected.push({
          id: `cnf_no_inv_${s.id}`,
          type: 'NO_PRIMARY_INVIGILATOR',
          severity: 'warning',
          title: 'Missing Primary Invigilator',
          description: `No invigilator assigned to ${s.subjectName} on ${s.sessionDate}.`,
          sessionId: s.id,
          sessionTitle: s.subjectName,
          date: s.sessionDate,
          isWaived: false,
          canAutoFix: false,
          createdAt: new Date().toISOString(),
        });
      }

      sInvigilators.forEach((inv) => {
        // Teacher on approved leave check
        const leaves = teacherLeaveService.getRequests({ teacherId: inv.teacherId });
        const onLeave = leaves.find(
          (l) => l.status === 'Approved' && l.startDate <= s.sessionDate && l.endDate >= s.sessionDate
        );
        if (onLeave && this.settings.preventInvigilationOnLeave) {
          detected.push({
            id: `cnf_inv_leave_${inv.id}`,
            type: 'INVIGILATOR_LEAVE',
            severity: 'critical',
            title: 'Invigilator on Approved Leave',
            description: `${inv.teacherName} is scheduled to invigilate on ${s.sessionDate}, but has approved ${onLeave.leaveTypeName} leave.`,
            sessionId: s.id,
            sessionTitle: s.subjectName,
            relatedEntityId: inv.teacherId,
            relatedEntityName: inv.teacherName,
            date: s.sessionDate,
            isWaived: false,
            canAutoFix: true,
            createdAt: new Date().toISOString(),
          });
        }

        // Teacher overlap in other sessions
        const otherDuties = this.invigilatorAssignments.filter(
          (other) => other.sessionId !== s.id && other.teacherId === inv.teacherId
        );
        otherDuties.forEach((od) => {
          const otherS = this.getSessionById(od.sessionId);
          if (
            otherS &&
            otherS.sessionDate === s.sessionDate &&
            otherS.startTime < s.endTime &&
            otherS.endTime > s.startTime
          ) {
            detected.push({
              id: `cnf_inv_ovr_${s.id}_${otherS.id}`,
              type: 'INVIGILATOR_OVERLAP',
              severity: 'critical',
              title: 'Invigilator Double Booking',
              description: `${inv.teacherName} is assigned to concurrent exam sessions: ${s.subjectName} and ${otherS.subjectName}.`,
              sessionId: s.id,
              sessionTitle: s.subjectName,
              relatedSessionId: otherS.id,
              relatedSessionTitle: otherS.subjectName,
              relatedEntityId: inv.teacherId,
              relatedEntityName: inv.teacherName,
              date: s.sessionDate,
              isWaived: false,
              canAutoFix: false,
              createdAt: new Date().toISOString(),
            });
          }
        });
      });

      // 4. Student Same-Day & Overlap Check
      const sameDateSessions = this.sessions.filter(
        (other) => other.id !== s.id && other.sessionDate === s.sessionDate
      );
      sameDateSessions.forEach((otherS) => {
        // Check if common classes/sections
        const hasCommonSection = s.sectionIds.some((sec) => otherS.sectionIds.includes(sec));
        if (hasCommonSection) {
          // Direct overlap
          if (otherS.startTime < s.endTime && otherS.endTime > s.startTime) {
            detected.push({
              id: `cnf_std_ovr_${s.id}_${otherS.id}`,
              type: 'STUDENT_OVERLAP',
              severity: 'critical',
              title: 'Student Exam Overlap',
              description: `Students in ${s.classNames.join(', ')} are scheduled for both ${s.subjectName} and ${otherS.subjectName} simultaneously.`,
              sessionId: s.id,
              sessionTitle: s.subjectName,
              relatedSessionId: otherS.id,
              relatedSessionTitle: otherS.subjectName,
              date: s.sessionDate,
              isWaived: false,
              canAutoFix: true,
              createdAt: new Date().toISOString(),
            });
          }

          // Min break check (< 30 mins)
          const [sEndH, sEndM] = s.endTime.split(':').map(Number);
          const [oStartH, oStartM] = otherS.startTime.split(':').map(Number);
          const breakMins = oStartH * 60 + oStartM - (sEndH * 60 + sEndM);
          if (breakMins > 0 && breakMins < this.settings.minBreakBetweenExamsMinutes) {
            detected.push({
              id: `cnf_std_break_${s.id}_${otherS.id}`,
              type: 'STUDENT_MIN_BREAK',
              severity: 'warning',
              title: 'Insufficient Break Between Exams',
              description: `Only ${breakMins} minutes between ${s.subjectName} and ${otherS.subjectName} (minimum requirement: ${this.settings.minBreakBetweenExamsMinutes} minutes).`,
              sessionId: s.id,
              sessionTitle: s.subjectName,
              relatedSessionId: otherS.id,
              relatedSessionTitle: otherS.subjectName,
              date: s.sessionDate,
              isWaived: false,
              canAutoFix: false,
              createdAt: new Date().toISOString(),
            });
          }
        }
      });
    });

    // Merge detected into this.conflicts (preserving existing waive status)
    const existingWaivedMap = new Map(
      this.conflicts.filter((c) => c.isWaived).map((c) => [c.id, c])
    );

    detected.forEach((d) => {
      const waived = existingWaivedMap.get(d.id);
      if (waived) {
        d.isWaived = true;
        d.waivedBy = waived.waivedBy;
        d.waiveReason = waived.waiveReason;
        d.waivedAt = waived.waivedAt;
      }
    });

    this.conflicts = detected;
    this.saveToStorage();
    return this.conflicts;
  }

  public waiveConflict(payload: WaiveConflictPayload, session: UserSession): ExamConflict {
    const c = this.conflicts.find((cnf) => cnf.id === payload.conflictId);
    if (!c) throw new Error('Conflict record not found');

    c.isWaived = true;
    c.waivedBy = session.fullName;
    c.waiveReason = payload.reason;
    c.waivedAt = new Date().toISOString();

    this.saveToStorage();

    auditService.log({
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'UPDATE' as any,
      entityType: 'ExamConflict' as any,
      entityId: c.id,
      entityName: c.title,
      changesSummary: `Waived exam conflict "${c.title}". Justification: ${payload.reason}`,
      status: 'SUCCESS',
    });

    return c;
  }

  // =========================================================================
  // 7. READINESS & PUBLISHING ENGINE
  // =========================================================================

  public evaluateAssessmentReadiness(assessmentId: string): ExamReadinessResult {
    const assessment = assessmentService.getAssessmentById(assessmentId);
    const sessions = this.getSessions({ assessmentId });

    const blockingErrors: string[] = [];
    const warnings: string[] = [];

    if (!assessment) {
      return {
        isReady: false,
        overallScore: 0,
        totalChecks: 6,
        passedChecks: 0,
        blockingErrors: ['Assessment record not found.'],
        warnings: [],
        details: {
          allSubjectsScheduled: false,
          allRoomsAllocated: false,
          allInvigilatorsAssigned: false,
          seatingGenerated: false,
          zeroCriticalConflicts: false,
          studentEligibilityConfirmed: false,
        },
      };
    }

    // 1. All subjects scheduled
    const allSubjectsScheduled =
      sessions.length >= assessment.subjects.length &&
      sessions.every((s) => s.sessionDate && s.startTime && s.endTime);
    if (!allSubjectsScheduled) {
      blockingErrors.push(`Unscheduled subjects detected: ${assessment.subjects.length - sessions.length} subjects still require session slots.`);
    }

    // 2. All rooms allocated
    const allRoomsAllocated = sessions.every((s) => s.roomAllocationsCount > 0);
    if (!allRoomsAllocated) {
      blockingErrors.push('One or more exam sessions have no room assigned.');
    }

    // 3. Invigilators assigned
    const allInvigilatorsAssigned = sessions.every((s) => s.invigilatorsCount > 0);
    if (!allInvigilatorsAssigned) {
      warnings.push('Some sessions are missing assigned faculty invigilators.');
    }

    // 4. Seating plans generated
    const seatingGenerated = sessions.every((s) => s.seatingGenerated);
    if (!seatingGenerated) {
      warnings.push('Seating plans have not been generated for all examination rooms.');
    }

    // 5. Zero critical conflicts
    const sessionIds = new Set(sessions.map((s) => s.id));
    const activeConflicts = this.conflicts.filter(
      (c) => (sessionIds.has(c.sessionId) || (c.relatedSessionId && sessionIds.has(c.relatedSessionId))) && !c.isWaived
    );
    const criticalConflicts = activeConflicts.filter((c) => c.severity === 'critical');
    const zeroCriticalConflicts = criticalConflicts.length === 0;
    if (!zeroCriticalConflicts) {
      blockingErrors.push(`${criticalConflicts.length} unresolved critical conflict(s) block publication.`);
    }

    // 6. Student eligibility confirmed
    const studentEligibilityConfirmed = sessions.every((s) => s.totalEligibleStudents > 0);

    let passedChecks = 0;
    if (allSubjectsScheduled) passedChecks++;
    if (allRoomsAllocated) passedChecks++;
    if (allInvigilatorsAssigned) passedChecks++;
    if (seatingGenerated) passedChecks++;
    if (zeroCriticalConflicts) passedChecks++;
    if (studentEligibilityConfirmed) passedChecks++;

    const isReady = blockingErrors.length === 0;
    const overallScore = Math.round((passedChecks / 6) * 100);

    return {
      isReady,
      overallScore,
      totalChecks: 6,
      passedChecks,
      blockingErrors,
      warnings,
      details: {
        allSubjectsScheduled,
        allRoomsAllocated,
        allInvigilatorsAssigned,
        seatingGenerated,
        zeroCriticalConflicts,
        studentEligibilityConfirmed,
      },
    };
  }

  public publishSchedule(assessmentId: string, session: UserSession): ExamScheduleVersion {
    const readiness = this.evaluateAssessmentReadiness(assessmentId);
    if (!readiness.isReady) {
      throw new Error(`Cannot publish schedule: ${readiness.blockingErrors.join('; ')}`);
    }

    const assessment = assessmentService.getAssessmentById(assessmentId);
    if (!assessment) throw new Error('Assessment not found');

    const sessions = this.getSessions({ assessmentId });
    const now = new Date().toISOString();

    sessions.forEach((s) => {
      s.status = 'PUBLISHED';
      s.isPublished = true;
      s.publishedAt = now;
      s.publishedBy = session.fullName;
    });

    // Create immutable version snapshot
    const currentVersions = this.getScheduleVersions(assessmentId);
    const newVersionNumber = currentVersions.length + 1;

    const sessionIds = new Set(sessions.map((s) => s.id));
    const rooms = this.roomAllocations.filter((r) => sessionIds.has(r.sessionId));
    const invigilators = this.invigilatorAssignments.filter((i) => sessionIds.has(i.sessionId));
    const seating = this.seatingPlans.filter((sp) => sessionIds.has(sp.sessionId));

    const versionSnapshot: ExamScheduleVersion = {
      id: `ver_${assessmentId}_v${newVersionNumber}`,
      versionNumber: newVersionNumber,
      assessmentId,
      assessmentName: assessment.name,
      changeSummary: `Official Schedule Version ${newVersionNumber} formally published by ${session.fullName}`,
      sessionsSnapshot: JSON.parse(JSON.stringify(sessions)),
      roomsSnapshot: JSON.parse(JSON.stringify(rooms)),
      invigilatorsSnapshot: JSON.parse(JSON.stringify(invigilators)),
      seatingSnapshot: JSON.parse(JSON.stringify(seating)),
      isPublished: true,
      publishedAt: now,
      createdBy: session.userId,
      createdByName: session.fullName,
      createdAt: now,
    };

    this.scheduleVersions.unshift(versionSnapshot);
    this.saveToStorage();

    auditService.log({
      organizationId: assessment.organizationId,
      campusId: assessment.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'PUBLISH' as any,
      entityType: 'ExamSchedule' as any,
      entityId: versionSnapshot.id,
      entityName: `${assessment.name} Schedule v${newVersionNumber}`,
      changesSummary: `Formally published exam schedule v${newVersionNumber} for ${assessment.name} with ${sessions.length} sessions`,
      status: 'SUCCESS',
    });

    notificationService.send({
      title: `Exam Schedule Published: ${assessment.name}`,
      message: `The official examination schedule for ${assessment.name} has been published. Please check your personalized examination timetable.`,
      priority: 'high',
      category: 'general',
      campusId: assessment.campusId,
    });

    return versionSnapshot;
  }

  // =========================================================================
  // 8. VERSIONING & COMPARISON
  // =========================================================================

  public getScheduleVersions(assessmentId?: string): ExamScheduleVersion[] {
    if (!assessmentId) return this.scheduleVersions;
    return this.scheduleVersions
      .filter((v) => v.assessmentId === assessmentId)
      .sort((a, b) => b.versionNumber - a.versionNumber);
  }

  public compareVersions(vAId: string, vBId: string): VersionDiff {
    const vA = this.scheduleVersions.find((v) => v.id === vAId);
    const vB = this.scheduleVersions.find((v) => v.id === vBId);

    if (!vA || !vB) {
      return {
        sessionsAdded: [],
        sessionsRemoved: [],
        sessionsMoved: [],
        roomsChanged: [],
        invigilatorsChanged: [],
      };
    }

    const aSessions = vA.sessionsSnapshot;
    const bSessions = vB.sessionsSnapshot;

    const aIds = new Set(aSessions.map((s) => s.id));
    const bIds = new Set(bSessions.map((s) => s.id));

    const sessionsAdded = bSessions.filter((s) => !aIds.has(s.id));
    const sessionsRemoved = aSessions.filter((s) => !bIds.has(s.id));

    const sessionsMoved: { session: ExamSession; oldDate: string; newDate: string }[] = [];
    bSessions.forEach((bS) => {
      const aS = aSessions.find((s) => s.id === bS.id);
      if (aS && (aS.sessionDate !== bS.sessionDate || aS.startTime !== bS.startTime)) {
        sessionsMoved.push({
          session: bS,
          oldDate: `${aS.sessionDate} ${aS.startTime}`,
          newDate: `${bS.sessionDate} ${bS.startTime}`,
        });
      }
    });

    const roomsChanged: { sessionTitle: string; oldRoom: string; newRoom: string }[] = [];
    vB.roomsSnapshot.forEach((bR) => {
      const aR = vA.roomsSnapshot.find((r) => r.sessionId === bR.sessionId);
      if (aR && aR.roomName !== bR.roomName) {
        const s = bSessions.find((s) => s.id === bR.sessionId);
        roomsChanged.push({
          sessionTitle: s?.subjectName || 'Exam Session',
          oldRoom: aR.roomName,
          newRoom: bR.roomName,
        });
      }
    });

    const invigilatorsChanged: { sessionTitle: string; oldInvigilator: string; newInvigilator: string }[] = [];
    vB.invigilatorsSnapshot.forEach((bI) => {
      const aI = vA.invigilatorsSnapshot.find((i) => i.sessionId === bI.sessionId && i.role === bI.role);
      if (aI && aI.teacherName !== bI.teacherName) {
        invigilatorsChanged.push({
          sessionTitle: bI.sessionTitle,
          oldInvigilator: aI.teacherName,
          newInvigilator: bI.teacherName,
        });
      }
    });

    return {
      sessionsAdded,
      sessionsRemoved,
      sessionsMoved,
      roomsChanged,
      invigilatorsChanged,
    };
  }

  // =========================================================================
  // 9. STUDENT TIMETABLE (FOR STUDENT & PARENT PORTALS)
  // =========================================================================

  public getStudentExamTimetable(studentId: string): StudentExamTimetableItem[] {
    const student = studentService.getStudentById(studentId);
    if (!student) return [];

    // Find all published or scheduled sessions applicable to student's class
    const applicableSessions = this.sessions.filter((s) => {
      if (!s.isPublished && s.status !== 'SCHEDULED' && s.status !== 'PUBLISHED') return false;
      const matchesClass = s.classNames.some((cn) => student.gradeLevel.toLowerCase().includes(cn.toLowerCase()));
      return matchesClass || s.classIds.includes(student.gradeLevel);
    });

    return applicableSessions.map((s) => {
      // Find room allocation for student
      const allocation = this.roomAllocations.find(
        (a) => a.sessionId === s.id && (a.studentIds.includes(studentId) || a.studentIds.length === 0)
      );

      // Find seat number in seating plan
      let seatNumber: string | undefined;
      const seatingPlan = this.seatingPlans.find((sp) => sp.sessionId === s.id && sp.roomId === allocation?.roomId);
      if (seatingPlan) {
        const seat = seatingPlan.seats.find((st) => st.studentId === studentId);
        if (seat) seatNumber = seat.seatNumber;
      }

      return {
        sessionId: s.id,
        assessmentId: s.assessmentId,
        assessmentName: s.assessmentName,
        subjectName: s.subjectName,
        subjectCode: s.subjectCode,
        componentName: s.componentName,
        componentCode: s.componentCode,
        date: s.sessionDate,
        startTime: s.startTime,
        endTime: s.endTime,
        durationMinutes: s.durationMinutes,
        roomName: allocation?.roomName || 'Main Campus Examination Hall A',
        roomNumber: allocation?.roomNumber || 'HAL-01',
        buildingName: allocation?.buildingName || 'Academic Pavilion North',
        floor: allocation?.floor || 'Floor 1',
        seatNumber,
        status: s.status,
        specialInstructions: s.specialInstructions,
      };
    }).sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });
  }

  // =========================================================================
  // 10. SETTINGS
  // =========================================================================

  public getSettings(): ExamSchedulingSettings {
    return this.settings;
  }

  public updateSettings(payload: Partial<ExamSchedulingSettings>, session: UserSession): ExamSchedulingSettings {
    this.settings = {
      ...this.settings,
      ...payload,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();

    auditService.log({
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: session.activeRole,
      action: 'UPDATE' as any,
      entityType: 'ExamSettings' as any,
      entityId: 'settings_exam_scheduling',
      entityName: 'Exam Scheduling Policies',
      changesSummary: 'Updated exam scheduling threshold settings and operational policies',
      status: 'SUCCESS',
    });

    return this.settings;
  }
}

export const examSchedulingService = ExamSchedulingService.getInstance();

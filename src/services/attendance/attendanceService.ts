/**
 * The Great Garden School OS - Student Attendance Engine Service (Phase 8A)
 * Multi-tenant, campus-isolated, session-aware attendance service.
 * Enforces active enrollment validation, closed academic year protections,
 * RBAC authorization, teacher assignment scoping, audit trails, and notification hooks.
 */

import {
  AttendanceSession,
  StudentAttendanceRecord,
  AttendanceCorrectionRequest,
  AttendanceFilterParams,
  PaginatedAttendanceResult,
  SaveAttendancePayload,
  CreateCorrectionRequestPayload,
  DailyAttendanceDashboardSummary,
  ClassAttendanceSummary,
  StudentAttendanceSummary,
  AttendanceStatus,
} from '../../types/attendance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { studentService } from '../students/studentService';
import { academicYearService } from '../academic/academicYearService';
import { classSectionService } from '../academic/classSectionService';
import { academicAssignmentService } from '../academic/academicAssignmentService';
import { attendanceSettingsService } from './attendanceSettingsService';
import { attendanceCalculationService } from './attendanceCalculationService';
import {
  SEED_ATTENDANCE_SESSIONS,
  SEED_ATTENDANCE_RECORDS,
  SEED_ATTENDANCE_CORRECTIONS,
} from '../../db/attendanceSeeds';

const STORAGE_KEYS = {
  SESSIONS: 'tgg_attendance_sessions_v1',
  RECORDS: 'tgg_attendance_records_v1',
  CORRECTIONS: 'tgg_attendance_corrections_v1',
};

export class AttendanceService {
  private static instance: AttendanceService;
  private sessions: AttendanceSession[] = [];
  private records: StudentAttendanceRecord[] = [];
  private corrections: AttendanceCorrectionRequest[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AttendanceService {
    if (!AttendanceService.instance) {
      AttendanceService.instance = new AttendanceService();
    }
    return AttendanceService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedSessions = localStorage.getItem(STORAGE_KEYS.SESSIONS);
      this.sessions = storedSessions ? JSON.parse(storedSessions) : [...SEED_ATTENDANCE_SESSIONS];

      const storedRecords = localStorage.getItem(STORAGE_KEYS.RECORDS);
      this.records = storedRecords ? JSON.parse(storedRecords) : [...SEED_ATTENDANCE_RECORDS];

      const storedCorrections = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      this.corrections = storedCorrections ? JSON.parse(storedCorrections) : [...SEED_ATTENDANCE_CORRECTIONS];
    } catch {
      this.sessions = [...SEED_ATTENDANCE_SESSIONS];
      this.records = [...SEED_ATTENDANCE_RECORDS];
      this.corrections = [...SEED_ATTENDANCE_CORRECTIONS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(this.sessions));
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(this.records));
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(this.corrections));
    } catch (err) {
      console.warn('Failed to persist attendance data:', err);
    }
    this.notify();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  // =========================================================================
  // RBAC & TEACHER SCOPING HELPER
  // =========================================================================

  /**
   * Verifies if the active user can mark/edit attendance for the target section.
   * Super Admins, School Admins, and Principals have broad campus authority.
   * Teachers must be assigned to the class/section.
   */
  public verifyMarkingPermission(
    classId: string,
    sectionId: string,
    session?: UserSession | null
  ): { allowed: boolean; reason?: string } {
    if (!session) {
      return { allowed: false, reason: 'Authentication required.' };
    }

    const role = session.activeRole;
    if (role === 'super_admin' || role === 'school_admin' || role === 'principal' || role === 'academic_coordinator') {
      return { allowed: true };
    }

    if (role === 'teacher') {
      // Check assignment
      const assignments = academicAssignmentService.getAssignments({
        teacherId: session.userId,
        classId,
        sectionId,
        status: 'active',
      });
      if (assignments.length > 0) {
        return { allowed: true };
      }
      // Also check email match in teacher records
      const allAssignments = academicAssignmentService.getAssignments({
        classId,
        sectionId,
        status: 'active',
      });
      const hasMatchingTeacher = allAssignments.some(
        (a) => a.teacherEmail?.toLowerCase() === session.email?.toLowerCase() || a.teacherId === session.userId
      );
      if (hasMatchingTeacher) {
        return { allowed: true };
      }

      return {
        allowed: false,
        reason: 'You are not assigned as a Class Teacher or Subject Teacher for this section.',
      };
    }

    return { allowed: false, reason: 'Unauthorized role for marking attendance.' };
  }

  // =========================================================================
  // SESSIONS MANAGEMENT
  // =========================================================================

  public getSessions(params?: {
    organizationId?: string;
    campusId?: string;
    academicYearId?: string;
    classId?: string;
    sectionId?: string;
    date?: string;
    status?: string;
  }): AttendanceSession[] {
    let result = [...this.sessions];

    if (params?.organizationId) {
      result = result.filter((s) => s.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      result = result.filter((s) => s.campusId === params.campusId);
    }
    if (params?.academicYearId && params.academicYearId !== 'all') {
      result = result.filter((s) => s.academicYearId === params.academicYearId);
    }
    if (params?.classId && params.classId !== 'all') {
      result = result.filter((s) => s.classId === params.classId);
    }
    if (params?.sectionId && params.sectionId !== 'all') {
      result = result.filter((s) => s.sectionId === params.sectionId);
    }
    if (params?.date) {
      result = result.filter((s) => s.date === params.date);
    }
    if (params?.status && params.status !== 'all') {
      result = result.filter((s) => s.status === params.status);
    }

    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  public getSessionById(id: string): AttendanceSession | undefined {
    return this.sessions.find((s) => s.id === id);
  }

  public findSession(
    organizationId: string,
    campusId: string,
    academicYearId: string,
    classId: string,
    sectionId: string,
    date: string,
    attendanceType: string = 'daily'
  ): AttendanceSession | undefined {
    return this.sessions.find(
      (s) =>
        s.organizationId === organizationId &&
        s.campusId === campusId &&
        s.academicYearId === academicYearId &&
        s.classId === classId &&
        s.sectionId === sectionId &&
        s.date === date &&
        s.attendanceType === attendanceType
    );
  }

  public getRecordsForSession(sessionId: string): StudentAttendanceRecord[] {
    return this.records.filter((r) => r.attendanceSessionId === sessionId);
  }

  public getAllSessions(): AttendanceSession[] {
    return [...this.sessions];
  }

  // =========================================================================
  // ATTENDANCE RECORDS QUERYING & FILTERING
  // =========================================================================

  public getRecords(
    params: AttendanceFilterParams,
    session?: UserSession | null
  ): PaginatedAttendanceResult {
    let result = [...this.records];

    if (session && session.campusId && session.activeRole !== 'super_admin') {
      result = result.filter((r) => r.campusId === session.campusId);
    }
    if (params.campusId && params.campusId !== 'all') {
      result = result.filter((r) => r.campusId === params.campusId);
    }
    if (params.academicYearId && params.academicYearId !== 'all') {
      result = result.filter((r) => r.academicYearId === params.academicYearId);
    }
    if (params.classId && params.classId !== 'all') {
      result = result.filter((r) => r.classId === params.classId);
    }
    if (params.sectionId && params.sectionId !== 'all') {
      result = result.filter((r) => r.sectionId === params.sectionId);
    }
    if (params.studentId) {
      result = result.filter((r) => r.studentId === params.studentId);
    }
    if (params.date) {
      result = result.filter((r) => r.date === params.date);
    }
    if (params.startDate) {
      result = result.filter((r) => r.date >= params.startDate!);
    }
    if (params.endDate) {
      result = result.filter((r) => r.date <= params.endDate!);
    }
    if (params.status && params.status !== 'all') {
      result = result.filter((r) => r.status === params.status);
    }
    if (params.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.studentName.toLowerCase().includes(q) ||
          r.admissionNumber.toLowerCase().includes(q) ||
          r.rollNumber.toLowerCase().includes(q) ||
          r.className.toLowerCase().includes(q) ||
          r.sectionName.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const total = result.length;
    const page = params.page || 1;
    const pageSize = params.pageSize || 20;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const paginatedRecords = result.slice(startIndex, startIndex + pageSize);

    return {
      records: paginatedRecords,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  // =========================================================================
  // CORE ATTENDANCE MARKING & SUBMISSION PIPELINE
  // =========================================================================

  /**
   * Save or Submit Attendance for a Class/Section.
   * Validates active enrollment, checks locked state, updates session aggregates,
   * emits notification alerts, and creates immutable audit logs.
   */
  public saveAttendance(
    payload: SaveAttendancePayload,
    session?: UserSession | null
  ): { session: AttendanceSession; records: StudentAttendanceRecord[] } {
    // 1. Validate Academic Year Status
    const ay = academicYearService.getAcademicYearById(payload.academicYearId);
    if (ay && (ay.status === 'closed' || ay.status === 'archived' || ay.isLocked)) {
      throw new Error(
        `Academic Year "${ay.name}" is closed or locked. Attendance cannot be recorded or modified for closed academic years.`
      );
    }

    // 2. Validate Authorization & Scoping
    const permCheck = this.verifyMarkingPermission(payload.classId, payload.sectionId, session);
    if (!permCheck.allowed) {
      throw new Error(permCheck.reason || 'Unauthorized to mark attendance for this section.');
    }

    // 3. Validate Date Boundaries against Institutional Settings
    const settings = attendanceSettingsService.getSettings(payload.campusId);
    const todayStr = new Date().toISOString().split('T')[0];

    if (!settings.allowFutureDateMarking && payload.date > todayStr) {
      throw new Error('Future date attendance marking is not permitted by school institutional policy.');
    }

    // Check past marking limit
    if (settings.allowPastDateMarkingDays > 0) {
      const pastLimit = new Date();
      pastLimit.setDate(pastLimit.getDate() - settings.allowPastDateMarkingDays);
      const pastLimitStr = pastLimit.toISOString().split('T')[0];
      if (payload.date < pastLimitStr && session?.activeRole === 'teacher') {
        throw new Error(
          `Attendance marking for dates older than ${settings.allowPastDateMarkingDays} days requires administrative approval.`
        );
      }
    }

    // 4. Retrieve Active Section Roster from Active Enrollments
    const roster = studentEnrollmentService.getRoster(
      payload.academicYearId,
      payload.campusId,
      payload.classId,
      payload.sectionId,
      session
    );

    if (!roster || roster.students.length === 0) {
      throw new Error('No active student enrollments found for the selected Class and Section.');
    }

    const classModel = classSectionService.getClassById(payload.classId);
    const sectionModel = classSectionService.getSectionById(payload.sectionId);

    // 5. Existing Session check & Lock validation
    let sessionObj = this.findSession(
      payload.organizationId,
      payload.campusId,
      payload.academicYearId,
      payload.classId,
      payload.sectionId,
      payload.date,
      payload.attendanceType
    );

    if (sessionObj && sessionObj.status === 'locked' && payload.action !== 'lock') {
      // Check if user is admin overriding or teacher blocked
      if (session?.activeRole === 'teacher' && !settings.allowTeachersToEditLocked) {
        throw new Error(
          'This attendance session is locked. Please submit an Attendance Correction Request for administrative approval.'
        );
      }
    }

    const nowIso = new Date().toISOString();
    const sessionId = sessionObj ? sessionObj.id : `att_sess_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    // 6. Process Records
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let halfDayCount = 0;
    const processedRecords: StudentAttendanceRecord[] = [];
    const newlyAbsentStudents: string[] = [];
    const newlyLateStudents: string[] = [];

    payload.records.forEach((recordItem) => {
      // Find active enrollment
      const enrolledStudent = roster.students.find((s) => s.studentId === recordItem.studentId);
      if (!enrolledStudent) {
        return; // Ignore students not actively enrolled in this section
      }

      // Check existing record
      const existingIdx = this.records.findIndex(
        (r) =>
          r.organizationId === payload.organizationId &&
          r.campusId === payload.campusId &&
          r.academicYearId === payload.academicYearId &&
          r.classId === payload.classId &&
          r.sectionId === payload.sectionId &&
          r.date === payload.date &&
          r.studentId === recordItem.studentId &&
          r.attendanceType === payload.attendanceType
      );

      const status: AttendanceStatus = recordItem.status;
      switch (status) {
        case 'present':
          presentCount++;
          break;
        case 'absent':
          absentCount++;
          if (payload.action === 'submit' && (!existingIdx || this.records[existingIdx]?.status !== 'absent')) {
            newlyAbsentStudents.push(enrolledStudent.studentName);
          }
          break;
        case 'late':
          lateCount++;
          if (payload.action === 'submit' && (!existingIdx || this.records[existingIdx]?.status !== 'late')) {
            newlyLateStudents.push(enrolledStudent.studentName);
          }
          break;
        case 'excused':
        case 'medical':
        case 'leave':
          excusedCount++;
          break;
        case 'half_day':
        case 'early_departure':
          halfDayCount++;
          break;
      }

      const rec: StudentAttendanceRecord = {
        id: existingIdx >= 0 ? this.records[existingIdx].id : `att_rec_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        organizationId: payload.organizationId,
        campusId: payload.campusId,
        academicYearId: payload.academicYearId,
        termId: payload.termId || ay?.terms?.find((t) => t.isCurrent)?.id,
        attendanceSessionId: sessionId,
        studentId: recordItem.studentId,
        studentName: enrolledStudent.studentName,
        admissionNumber: enrolledStudent.admissionNumber,
        rollNumber: enrolledStudent.rollNumber,
        studentAvatarUrl: enrolledStudent.studentAvatarUrl,
        enrollmentId: enrolledStudent.enrollmentId,
        classId: payload.classId,
        className: classModel?.name || roster.className,
        sectionId: payload.sectionId,
        sectionName: sectionModel?.name || roster.sectionName,
        date: payload.date,
        attendanceType: payload.attendanceType,
        status,
        checkInTime: recordItem.checkInTime || (status === 'present' ? '07:45' : status === 'late' ? '08:20' : undefined),
        checkOutTime: recordItem.checkOutTime || (status === 'present' || status === 'late' ? '15:30' : undefined),
        notes: recordItem.notes?.trim(),
        isConfidentialNote: recordItem.isConfidentialNote || false,
        sourceType: 'manual',
        markedById: session?.userId || 'usr_teacher',
        markedByName: session?.fullName || 'Teacher',
        markedAt: existingIdx >= 0 ? this.records[existingIdx].markedAt : nowIso,
        updatedById: session?.userId || 'usr_teacher',
        updatedByName: session?.fullName || 'Teacher',
        updatedAt: nowIso,
      };

      if (existingIdx >= 0) {
        this.records[existingIdx] = rec;
      } else {
        this.records.unshift(rec);
      }

      processedRecords.push(rec);
    });

    const totalStudents = roster.students.length;
    const notMarkedCount = Math.max(0, totalStudents - (presentCount + absentCount + lateCount + excusedCount + halfDayCount));

    const sessionStatus =
      payload.action === 'lock'
        ? 'locked'
        : payload.action === 'submit'
        ? 'submitted'
        : 'in_progress';

    if (sessionObj) {
      sessionObj = {
        ...sessionObj,
        status: sessionStatus,
        totalStudents,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        halfDayCount,
        notMarkedCount,
        submittedAt: payload.action === 'submit' || payload.action === 'lock' ? nowIso : sessionObj.submittedAt,
        submittedById: payload.action === 'submit' || payload.action === 'lock' ? session?.userId : sessionObj.submittedById,
        submittedByName: payload.action === 'submit' || payload.action === 'lock' ? session?.fullName : sessionObj.submittedByName,
        lockedAt: payload.action === 'lock' ? nowIso : sessionObj.lockedAt,
        lockedById: payload.action === 'lock' ? session?.userId : sessionObj.lockedById,
        lockedByName: payload.action === 'lock' ? session?.fullName : sessionObj.lockedByName,
        lockReason: payload.lockReason || sessionObj.lockReason,
        updatedAt: nowIso,
      };
      const sessIdx = this.sessions.findIndex((s) => s.id === sessionObj!.id);
      if (sessIdx >= 0) {
        this.sessions[sessIdx] = sessionObj;
      }
    } else {
      sessionObj = {
        id: sessionId,
        organizationId: payload.organizationId,
        campusId: payload.campusId,
        campusName: roster.campusName,
        academicYearId: payload.academicYearId,
        academicYearName: ay?.name || roster.academicYearName,
        termId: payload.termId,
        classId: payload.classId,
        className: classModel?.name || roster.className,
        sectionId: payload.sectionId,
        sectionName: sectionModel?.name || roster.sectionName,
        date: payload.date,
        attendanceType: payload.attendanceType,
        periodNumber: payload.periodNumber,
        periodName: payload.periodName,
        subjectId: payload.subjectId,
        status: sessionStatus,
        totalStudents,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        halfDayCount,
        notMarkedCount,
        markedById: session?.userId || 'usr_teacher',
        markedByName: session?.fullName || 'Teacher',
        markedByRole: session?.activeRole || 'teacher',
        submittedAt: payload.action === 'submit' || payload.action === 'lock' ? nowIso : undefined,
        submittedById: payload.action === 'submit' || payload.action === 'lock' ? session?.userId : undefined,
        submittedByName: payload.action === 'submit' || payload.action === 'lock' ? session?.fullName : undefined,
        lockedAt: payload.action === 'lock' ? nowIso : undefined,
        lockedById: payload.action === 'lock' ? session?.userId : undefined,
        lockedByName: payload.action === 'lock' ? session?.fullName : undefined,
        lockReason: payload.lockReason,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      this.sessions.unshift(sessionObj);
    }

    this.saveToStorage();

    // 7. Trigger Multi-Channel Notifications for Absence & Late Alerts
    if (payload.action === 'submit' || payload.action === 'lock') {
      if (settings.sendNotificationOnAbsence && newlyAbsentStudents.length > 0) {
        notificationService.send({
          title: `Daily Attendance Alert: ${newlyAbsentStudents.length} Students Absent`,
          message: `Absence recorded for ${newlyAbsentStudents.slice(0, 3).join(', ')}${
            newlyAbsentStudents.length > 3 ? ` and ${newlyAbsentStudents.length - 3} others` : ''
          } in ${classModel?.name || 'Class'} - ${sectionModel?.name || 'Section'} on ${payload.date}.`,
          priority: 'high',
          category: 'attendance',
          campusId: payload.campusId,
          channels: ['in_app', 'email', 'sms'],
        });
      }

      if (settings.sendNotificationOnLate && newlyLateStudents.length > 0) {
        notificationService.send({
          title: `Tardiness Logged: ${newlyLateStudents.length} Students Late`,
          message: `Late arrival recorded for ${newlyLateStudents.join(', ')} in ${sectionModel?.name || 'Section'} on ${payload.date}.`,
          priority: 'normal',
          category: 'attendance',
          campusId: payload.campusId,
          channels: ['in_app'],
        });
      }
    }

    // 8. Log Immutable Audit Record
    auditService.log({
      organizationId: payload.organizationId,
      campusId: payload.campusId,
      actorId: session?.userId || 'usr_teacher',
      actorName: session?.fullName || 'Teacher',
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'teacher',
      action: payload.action === 'submit' ? 'ATTENDANCE_SESSION_SUBMITTED' : payload.action === 'lock' ? 'ATTENDANCE_SESSION_LOCKED' : 'STUDENT_ATTENDANCE_MARKED',
      entityType: 'AttendanceSession',
      entityId: sessionId,
      entityName: `${classModel?.name} ${sectionModel?.name} (${payload.date})`,
      changesSummary: `Attendance ${payload.action} for ${totalStudents} students. Present: ${presentCount}, Absent: ${absentCount}, Late: ${lateCount}, Excused: ${excusedCount}.`,
      status: 'SUCCESS',
    });

    return { session: sessionObj, records: processedRecords };
  }

  // =========================================================================
  // LOCKING & ADMINISTRATIVE OVERRIDE
  // =========================================================================

  public lockSession(sessionId: string, reason: string, session?: UserSession | null): AttendanceSession {
    const sess = this.sessions.find((s) => s.id === sessionId);
    if (!sess) throw new Error('Attendance session not found.');

    sess.status = 'locked';
    sess.lockedAt = new Date().toISOString();
    sess.lockedById = session?.userId || 'usr_admin';
    sess.lockedByName = session?.fullName || 'Administrator';
    sess.lockReason = reason || 'Session locked by administrator.';
    sess.updatedAt = new Date().toISOString();

    this.saveToStorage();

    auditService.log({
      organizationId: sess.organizationId,
      campusId: sess.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ATTENDANCE_SESSION_LOCKED',
      entityType: 'AttendanceSession',
      entityId: sess.id,
      entityName: `${sess.className} ${sess.sectionName} (${sess.date})`,
      changesSummary: `Locked attendance session. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return sess;
  }

  public overrideSessionLock(sessionId: string, reason: string, session?: UserSession | null): AttendanceSession {
    const sess = this.sessions.find((s) => s.id === sessionId);
    if (!sess) throw new Error('Attendance session not found.');

    if (!session || (session.activeRole !== 'super_admin' && session.activeRole !== 'school_admin' && session.activeRole !== 'principal')) {
      throw new Error('Administrative authority required to unlock a finalized attendance register.');
    }

    sess.status = 'open';
    sess.unlockedAt = new Date().toISOString();
    sess.unlockedById = session.userId;
    sess.unlockedByName = session.fullName;
    sess.unlockReason = reason;
    sess.updatedAt = new Date().toISOString();

    this.saveToStorage();

    auditService.log({
      organizationId: sess.organizationId,
      campusId: sess.campusId,
      actorId: session.userId,
      actorName: session.fullName,
      actorEmail: session.email,
      actorRole: (session.activeRole as any) || 'school_admin',
      action: 'ATTENDANCE_LOCK_OVERRIDDEN',
      entityType: 'AttendanceSession',
      entityId: sess.id,
      entityName: `${sess.className} ${sess.sectionName} (${sess.date})`,
      changesSummary: `Administrative lock override executed. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return sess;
  }

  // =========================================================================
  // ATTENDANCE CORRECTION WORKFLOW
  // =========================================================================

  public createCorrectionRequest(
    payload: CreateCorrectionRequestPayload,
    session?: UserSession | null
  ): AttendanceCorrectionRequest {
    const record = this.records.find((r) => r.id === payload.attendanceRecordId);
    if (!record) throw new Error('Attendance record not found.');

    const newReq: AttendanceCorrectionRequest = {
      id: `att_corr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: record.organizationId,
      campusId: record.campusId,
      academicYearId: record.academicYearId,
      attendanceRecordId: record.id,
      attendanceSessionId: record.attendanceSessionId,
      studentId: record.studentId,
      studentName: record.studentName,
      admissionNumber: record.admissionNumber,
      rollNumber: record.rollNumber,
      className: record.className,
      sectionName: record.sectionName,
      date: record.date,
      currentStatus: record.status,
      requestedStatus: payload.requestedStatus,
      reason: payload.reason.trim(),
      requestedById: session?.userId || 'usr_teacher',
      requestedByName: session?.fullName || 'Teacher',
      requestedByRole: session?.activeRole || 'teacher',
      requestedAt: new Date().toISOString(),
      status: 'pending',
    };

    this.corrections.unshift(newReq);
    this.saveToStorage();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || 'usr_teacher',
      actorName: session?.fullName || 'Teacher',
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'teacher',
      action: 'ATTENDANCE_CORRECTION_REQUESTED',
      entityType: 'AttendanceCorrectionRequest',
      entityId: newReq.id,
      entityName: `Correction for ${record.studentName} (${record.date})`,
      changesSummary: `Requested change from ${record.status} to ${payload.requestedStatus}. Reason: ${payload.reason}`,
      status: 'SUCCESS',
    });

    return newReq;
  }

  public reviewCorrectionRequest(
    requestId: string,
    action: 'approve' | 'reject',
    reviewNotes: string,
    session?: UserSession | null
  ): AttendanceCorrectionRequest {
    const req = this.corrections.find((c) => c.id === requestId);
    if (!req) throw new Error('Correction request not found.');

    const nowIso = new Date().toISOString();
    req.status = action === 'approve' ? 'approved' : 'rejected';
    req.reviewedById = session?.userId || 'usr_admin';
    req.reviewedByName = session?.fullName || 'Administrator';
    req.reviewedByRole = session?.activeRole || 'school_admin';
    req.reviewedAt = nowIso;
    req.reviewNotes = reviewNotes.trim();

    if (action === 'approve') {
      // Apply the change to the record
      const rec = this.records.find((r) => r.id === req.attendanceRecordId);
      if (rec) {
        const oldStatus = rec.status;
        rec.status = req.requestedStatus;
        rec.updatedAt = nowIso;
        rec.updatedById = session?.userId || 'usr_admin';
        rec.updatedByName = session?.fullName || 'Administrator';
        rec.correctionId = req.id;
        req.appliedAt = nowIso;
        req.appliedById = session?.userId || 'usr_admin';
        req.appliedByName = session?.fullName || 'Administrator';

        // Recompute session counts
        const sess = this.sessions.find((s) => s.id === rec.attendanceSessionId);
        if (sess) {
          const sessionRecords = this.records.filter((r) => r.attendanceSessionId === sess.id);
          sess.presentCount = sessionRecords.filter((r) => r.status === 'present').length;
          sess.absentCount = sessionRecords.filter((r) => r.status === 'absent').length;
          sess.lateCount = sessionRecords.filter((r) => r.status === 'late').length;
          sess.excusedCount = sessionRecords.filter((r) => r.status === 'excused' || r.status === 'medical' || r.status === 'leave').length;
          sess.halfDayCount = sessionRecords.filter((r) => r.status === 'half_day' || r.status === 'early_departure').length;
          sess.updatedAt = nowIso;
        }

        auditService.log({
          organizationId: rec.organizationId,
          campusId: rec.campusId,
          actorId: session?.userId || 'usr_admin',
          actorName: session?.fullName || 'Administrator',
          actorEmail: session?.email || 'admin@thegreatgarden.edu',
          actorRole: (session?.activeRole as any) || 'school_admin',
          action: 'ATTENDANCE_CORRECTION_APPLIED',
          entityType: 'AttendanceRecord',
          entityId: rec.id,
          entityName: `${rec.studentName} (${rec.date})`,
          changesSummary: `Correction applied: changed status from ${oldStatus} to ${req.requestedStatus}. Notes: ${reviewNotes}`,
          status: 'SUCCESS',
        });
      }
    }

    this.saveToStorage();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: action === 'approve' ? 'ATTENDANCE_CORRECTION_APPROVED' : 'ATTENDANCE_CORRECTION_REJECTED',
      entityType: 'AttendanceCorrectionRequest',
      entityId: req.id,
      entityName: `Correction for ${req.studentName} (${req.date})`,
      changesSummary: `Correction request ${action}d. Review notes: ${reviewNotes}`,
      status: 'SUCCESS',
    });

    return req;
  }

  public getCorrections(params?: {
    campusId?: string;
    status?: string;
    studentId?: string;
  }): AttendanceCorrectionRequest[] {
    let result = [...this.corrections];

    if (params?.campusId && params.campusId !== 'all') {
      result = result.filter((c) => c.campusId === params.campusId);
    }
    if (params?.status && params.status !== 'all') {
      result = result.filter((c) => c.status === params.status);
    }
    if (params?.studentId) {
      result = result.filter((c) => c.studentId === params.studentId);
    }

    return result.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
  }

  // =========================================================================
  // DASHBOARDS & SUMMARIES
  // =========================================================================

  public getDailyCampusSummary(
    date: string,
    campusId?: string,
    academicYearId?: string,
    session?: UserSession | null
  ): DailyAttendanceDashboardSummary {
    const targetCampusId = campusId && campusId !== 'all' ? campusId : session?.campusId || 'campus_tgg_main';
    const activeYearId = academicYearId || academicYearService.getCurrentAcademicYear()?.id || 'ay_2026_2027';

    // Get all sections for this campus
    const sections = classSectionService.getSections({ campusId: targetCampusId });
    const classSummaries: ClassAttendanceSummary[] = [];

    let totalCampusStudents = 0;
    let campusPresent = 0;
    let campusAbsent = 0;
    let campusLate = 0;
    let campusExcused = 0;
    let campusNotMarked = 0;
    let classesCompleted = 0;

    sections.forEach((sec) => {
      const cls = classSectionService.getClassById(sec.classId);
      const roster = studentEnrollmentService.getRoster(activeYearId, targetCampusId, sec.classId, sec.id, session);
      const enrolledCount = roster?.students?.filter((s) => s.enrollmentStatus === 'active').length || 0;
      totalCampusStudents += enrolledCount;

      const sessionObj = this.findSession('org_the_great_garden', targetCampusId, activeYearId, sec.classId, sec.id, date);
      const isCompleted = sessionObj && (sessionObj.status === 'submitted' || sessionObj.status === 'locked');

      if (isCompleted) {
        classesCompleted++;
        campusPresent += sessionObj.presentCount;
        campusAbsent += sessionObj.absentCount;
        campusLate += sessionObj.lateCount;
        campusExcused += sessionObj.excusedCount;
        campusNotMarked += sessionObj.notMarkedCount;
      } else {
        campusNotMarked += enrolledCount;
      }

      const classPercentage =
        enrolledCount > 0 && sessionObj
          ? Math.round(((sessionObj.presentCount + sessionObj.lateCount + sessionObj.excusedCount) / enrolledCount) * 1000) / 10
          : 0;

      classSummaries.push({
        classId: sec.classId,
        className: cls?.name || sec.className,
        sectionId: sec.id,
        sectionName: sec.name,
        date,
        totalEnrolled: enrolledCount,
        presentCount: sessionObj?.presentCount || 0,
        absentCount: sessionObj?.absentCount || 0,
        lateCount: sessionObj?.lateCount || 0,
        excusedCount: sessionObj?.excusedCount || 0,
        notMarkedCount: isCompleted ? sessionObj?.notMarkedCount || 0 : enrolledCount,
        attendancePercentage: classPercentage,
        sessionStatus: sessionObj?.status,
        sessionId: sessionObj?.id,
        markedByName: sessionObj?.markedByName,
        submittedAt: sessionObj?.submittedAt,
      });
    });

    const settings = attendanceSettingsService.getSettings(targetCampusId);
    const denominator = campusPresent + campusAbsent + campusLate + (settings.excusedStatusBehavior === 'counts_as_present' ? campusExcused : 0);
    const overallPercentage =
      denominator > 0 ? Math.round(((campusPresent + campusLate + campusExcused) / denominator) * 1000) / 10 : 0;

    const recentCorrections = this.corrections
      .filter((c) => !targetCampusId || c.campusId === targetCampusId)
      .slice(0, 5);

    return {
      date,
      totalStudents: totalCampusStudents,
      presentCount: campusPresent,
      absentCount: campusAbsent,
      lateCount: campusLate,
      excusedCount: campusExcused,
      notMarkedCount: campusNotMarked,
      attendancePercentage: overallPercentage,
      totalClasses: sections.length,
      classesCompleted,
      classesPending: Math.max(0, sections.length - classesCompleted),
      classSummaries,
      recentCorrections,
    };
  }

  public getStudentSummary(
    studentId: string,
    academicYearId?: string,
    campusId?: string,
    session?: UserSession | null
  ): StudentAttendanceSummary | null {
    const student = studentService.getStudentById(studentId);
    if (!student) return null;

    const activeYearId = academicYearId || (student as any).academicYearId || 'ay_2026_2027';
    const ay = academicYearService.getAcademicYearById(activeYearId);

    const records = this.records.filter((r) => r.studentId === studentId);

    return attendanceCalculationService.generateStudentSummary(
      student.id,
      student.fullName,
      student.admissionNumber,
      student.rollNumber || '',
      student.gradeLevel || 'Grade 10',
      student.classSectionName || 'Section A',
      activeYearId,
      ay?.name || '2026–2027',
      records,
      campusId || student.campusId
    );
  }

  // =========================================================================
  // EXPORT UTILITY
  // =========================================================================

  public exportAttendance(
    params: AttendanceFilterParams,
    format: 'csv' | 'json' = 'csv',
    session?: UserSession | null
  ): { data: string; mimeType: string; fileName: string } {
    const { records } = this.getRecords({ ...params, pageSize: 5000 }, session);

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: params.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ATTENDANCE_EXPORTED',
      entityType: 'AttendanceRecord',
      entityId: 'export_batch',
      entityName: `Attendance Export (${records.length} records)`,
      changesSummary: `Exported ${records.length} attendance records in ${format.toUpperCase()} format.`,
      status: 'SUCCESS',
    });

    if (format === 'json') {
      return {
        data: JSON.stringify(records, null, 2),
        mimeType: 'application/json',
        fileName: `attendance_export_${new Date().toISOString().split('T')[0]}.json`,
      };
    }

    // CSV format
    const headers = [
      'Date',
      'Admission Number',
      'Roll Number',
      'Student Name',
      'Class',
      'Section',
      'Status',
      'Check In Time',
      'Check Out Time',
      'Remarks',
      'Marked By',
      'Marked At',
    ];

    const rows = records.map((r) => [
      `"${r.date}"`,
      `"${r.admissionNumber}"`,
      `"${r.rollNumber}"`,
      `"${r.studentName}"`,
      `"${r.className}"`,
      `"${r.sectionName}"`,
      `"${r.status.toUpperCase()}"`,
      `"${r.checkInTime || ''}"`,
      `"${r.checkOutTime || ''}"`,
      `"${(r.notes || '').replace(/"/g, '""')}"`,
      `"${r.markedByName}"`,
      `"${r.markedAt}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    return {
      data: csvContent,
      mimeType: 'text/csv;charset=utf-8;',
      fileName: `attendance_export_${new Date().toISOString().split('T')[0]}.csv`,
    };
  }
}

export const attendanceService = AttendanceService.getInstance();

/**
 * The Great Garden School OS - Timetable Operational Override Service (Phase 10D)
 * Manages date-specific timetable changes (cancellations, room moves, teacher substitutions,
 * time shifts) without modifying recurring canonical timetable definitions.
 * Provides conflict checking for replacements, audit logging, and stakeholder notifications.
 */

import {
  TimetableOperationalOverride,
  CreateOperationalOverridePayload,
  UpdateOperationalOverridePayload,
  OperationalChangeFilterParams,
  Weekday,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { auditLogger } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { classSectionService } from '../academic/classSectionService';
import { teacherService } from '../teachers/teacherService';
import { timetableService } from './timetableService';

const STORAGE_KEY = 'tgg_timetable_operational_overrides_v1';

// Seed initial date-specific operational changes
const SEED_OPERATIONAL_OVERRIDES: TimetableOperationalOverride[] = [
  {
    id: 'ovr_2026_09_18_p3_room',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'The Great Garden - Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    date: '2026-09-18', // Friday
    dayOfWeek: 'friday',
    classId: 'cls_g10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    periodId: 'prd_main_3',
    periodName: 'Period 3',
    startTime: '09:50',
    endTime: '10:40',
    changeType: 'room_changed',
    originalSubjectId: 'sub_phy',
    originalSubjectName: 'Advanced Physics (AP-1)',
    originalTeacherId: 'tch_001',
    originalTeacherName: 'Sarah Jenkins, M.Sc.',
    originalRoomId: 'rm_main_phy_lab',
    originalRoomName: 'Faraday Physics & Optics Laboratory',
    replacementRoomId: 'rm_main_aud',
    replacementRoomName: 'Main Campus Assembly Auditorium',
    reason: 'Joint guest lecture demonstration by visiting MIT Astrophysics professor.',
    isPublicToStudentsParents: true,
    publicNote: 'Physics Class relocated to Main Auditorium for visiting Astrophysics guest demonstration.',
    status: 'active',
    notifyStakeholders: true,
    createdBy: 'usr_school_admin_01',
    createdByName: 'School Admin',
    createdAt: '2026-09-08T10:00:00.000Z',
    updatedAt: '2026-09-08T10:00:00.000Z',
  },
  {
    id: 'ovr_2026_09_17_p7_cancelled',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'The Great Garden - Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    date: '2026-09-17', // Thursday
    dayOfWeek: 'thursday',
    classId: 'cls_g10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    periodId: 'prd_main_7',
    periodName: 'Period 7',
    startTime: '14:25',
    endTime: '15:15',
    changeType: 'cancelled',
    originalSubjectId: 'sub_robotics',
    originalSubjectName: 'STEM Fair Project Lab Workshop',
    originalTeacherId: 'tch_001',
    originalTeacherName: 'Sarah Jenkins, M.Sc.',
    originalRoomId: 'rm_main_hub',
    originalRoomName: 'Innovation Hub',
    reason: 'Scheduled electrical circuit maintenance & 3D printer calibration in Innovation Hub.',
    isPublicToStudentsParents: true,
    publicNote: 'Period 7 STEM Workshop cancelled for campus facility maintenance. Students dismissed at 14:20.',
    status: 'active',
    notifyStakeholders: true,
    createdBy: 'usr_school_admin_01',
    createdByName: 'School Admin',
    createdAt: '2026-09-08T11:30:00.000Z',
    updatedAt: '2026-09-08T11:30:00.000Z',
  },
  {
    id: 'ovr_2026_09_16_p2_sub',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'The Great Garden - Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    date: '2026-09-16', // Wednesday
    dayOfWeek: 'wednesday',
    classId: 'cls_g10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    periodId: 'prd_main_2',
    periodName: 'Period 2',
    startTime: '08:55',
    endTime: '09:45',
    changeType: 'substitute_assigned',
    originalSubjectId: 'sub_chem',
    originalSubjectName: 'Organic Chemistry',
    originalTeacherId: 'tch_003',
    originalTeacherName: 'Dr. Gregory House',
    originalRoomId: 'rm_main_chem_lab',
    originalRoomName: 'Chemistry Lab 2',
    replacementTeacherId: 'tch_006',
    replacementTeacherName: 'Elena Rostova, M.Sc.',
    reason: 'Faculty attending Regional Science Curriculum Symposium.',
    isPublicToStudentsParents: true,
    publicNote: 'Class instructed today by substitute faculty Elena Rostova, M.Sc. in Chemistry Lab 2.',
    status: 'active',
    notifyStakeholders: true,
    createdBy: 'usr_school_admin_01',
    createdByName: 'School Admin',
    createdAt: '2026-09-07T09:15:00.000Z',
    updatedAt: '2026-09-07T09:15:00.000Z',
  },
];

class TimetableOverrideService {
  private overrides: TimetableOperationalOverride[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    this.loadFromStorage();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  private loadFromStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        this.overrides = JSON.parse(saved);
      } else {
        this.overrides = [...SEED_OPERATIONAL_OVERRIDES];
        this.saveToStorage();
      }
    } catch {
      this.overrides = [...SEED_OPERATIONAL_OVERRIDES];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.overrides));
    } catch {
      // Ignore quota errors
    }
  }

  // =========================================================================
  // QUERY METHODS
  // =========================================================================

  public getOverrides(filters?: OperationalChangeFilterParams): TimetableOperationalOverride[] {
    return this.overrides.filter((ovr) => {
      if (filters?.organizationId && ovr.organizationId !== filters.organizationId) return false;
      if (filters?.campusId && ovr.campusId !== filters.campusId) return false;
      if (filters?.academicYearId && ovr.academicYearId !== filters.academicYearId) return false;
      if (filters?.classId && ovr.classId !== filters.classId) return false;
      if (filters?.sectionId && ovr.sectionId !== filters.sectionId) return false;
      if (filters?.date && ovr.date !== filters.date) return false;
      if (filters?.startDate && ovr.date < filters.startDate) return false;
      if (filters?.endDate && ovr.date > filters.endDate) return false;
      if (filters?.changeType && ovr.changeType !== filters.changeType) return false;
      if (filters?.status && ovr.status !== filters.status) return false;
      if (filters?.searchTerm) {
        const q = filters.searchTerm.toLowerCase();
        const matches =
          ovr.className.toLowerCase().includes(q) ||
          ovr.sectionName.toLowerCase().includes(q) ||
          (ovr.originalSubjectName && ovr.originalSubjectName.toLowerCase().includes(q)) ||
          (ovr.reason && ovr.reason.toLowerCase().includes(q)) ||
          (ovr.publicNote && ovr.publicNote.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }

  public getOverrideById(id: string): TimetableOperationalOverride | undefined {
    return this.overrides.find((o) => o.id === id);
  }

  public getOverridesForDate(date: string, campusId?: string): TimetableOperationalOverride[] {
    return this.overrides.filter(
      (o) => o.date === date && o.status === 'active' && (!campusId || o.campusId === campusId)
    );
  }

  public getOverridesForSectionAndDate(
    sectionId: string,
    date: string
  ): TimetableOperationalOverride[] {
    return this.overrides.filter(
      (o) => o.sectionId === sectionId && o.date === date && o.status === 'active'
    );
  }

  // =========================================================================
  // OPERATIONAL CONFLICT & VALIDATION CHECKS
  // =========================================================================

  public validateReplacementAvailability(params: {
    date: string;
    periodId: string;
    campusId: string;
    dayOfWeek: Weekday;
    replacementTeacherId?: string;
    replacementRoomId?: string;
    excludeOverrideId?: string;
  }): { valid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 1. Check replacement room
    if (params.replacementRoomId) {
      // Check other overrides for this room on the same date + period
      const conflictingRoomOverride = this.overrides.find(
        (o) =>
          o.id !== params.excludeOverrideId &&
          o.date === params.date &&
          o.periodId === params.periodId &&
          o.status === 'active' &&
          (o.replacementRoomId === params.replacementRoomId ||
            (o.originalRoomId === params.replacementRoomId && o.changeType !== 'room_changed'))
      );

      if (conflictingRoomOverride) {
        errors.push(
          `Selected replacement room is already booked on ${params.date} during this period by ${conflictingRoomOverride.className} (${conflictingRoomOverride.sectionName}).`
        );
      }

      // Check recurring canonical slots
      const canonicalSlots = timetableService.getSlots({
        campusId: params.campusId,
        dayOfWeek: params.dayOfWeek,
        periodId: params.periodId,
        roomId: params.replacementRoomId,
      });

      if (canonicalSlots.length > 0) {
        // Check if that slot was overridden/moved away
        const hasRelocation = this.overrides.some(
          (o) =>
            o.date === params.date &&
            o.periodId === params.periodId &&
            o.originalRoomId === params.replacementRoomId &&
            o.changeType === 'room_changed' &&
            o.status === 'active'
        );

        if (!hasRelocation) {
          warnings.push(
            `Selected replacement room is normally assigned to ${canonicalSlots[0].className} (${canonicalSlots[0].sectionName}) on ${params.dayOfWeek}s. Ensure coordination.`
          );
        }
      }
    }

    // 2. Check replacement teacher
    if (params.replacementTeacherId) {
      // Check other overrides on the same date + period
      const conflictingTeacherOverride = this.overrides.find(
        (o) =>
          o.id !== params.excludeOverrideId &&
          o.date === params.date &&
          o.periodId === params.periodId &&
          o.status === 'active' &&
          (o.replacementTeacherId === params.replacementTeacherId ||
            (o.originalTeacherId === params.replacementTeacherId && o.changeType !== 'teacher_changed' && o.changeType !== 'substitute_assigned'))
      );

      if (conflictingTeacherOverride) {
        errors.push(
          `Selected replacement faculty is already scheduled on ${params.date} during this period with ${conflictingTeacherOverride.className} (${conflictingTeacherOverride.sectionName}).`
        );
      }

      // Check recurring canonical slot for teacher
      const teacherSlots = timetableService.getSlots({
        campusId: params.campusId,
        dayOfWeek: params.dayOfWeek,
        periodId: params.periodId,
        teacherId: params.replacementTeacherId,
      });

      if (teacherSlots.length > 0) {
        warnings.push(
          `Selected faculty normally instructs ${teacherSlots[0].subjectName} for ${teacherSlots[0].sectionName} at this time. Verify coverage availability.`
        );
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  // =========================================================================
  // MUTATIONS (CRUD)
  // =========================================================================

  public createOverride(
    payload: CreateOperationalOverridePayload,
    session: UserSession
  ): { success: boolean; data?: TimetableOperationalOverride; error?: string; warnings?: string[] } {
    try {
      if (!payload.date || !payload.sectionId || !payload.periodId || !payload.changeType) {
        return { success: false, error: 'Date, Section, Period, and Change Type are required.' };
      }

      // Resolve Day of Week from date (e.g. YYYY-MM-DD)
      const dateObj = new Date(payload.date + 'T12:00:00Z');
      const weekdayNames: Weekday[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayOfWeek: Weekday = weekdayNames[dateObj.getUTCDay()];

      // Resolve Section details
      const section = classSectionService.getSectionById(payload.sectionId);
      const classId = payload.classId || section?.classId || 'cls_g10';
      const className = section?.className || 'Grade 10';
      const sectionName = section?.name || 'Section 10-A';

      // Resolve Period details
      const periods = timetableService.getPeriods(payload.organizationId, payload.campusId, payload.academicYearId);
      const period = periods.find((p) => p.id === payload.periodId);
      const periodName = period?.name || 'Period';
      const startTime = payload.replacementStartTime || period?.startTime || '08:00';
      const endTime = payload.replacementEndTime || period?.endTime || '08:45';

      // Find matching canonical slot to copy original values
      const existingSlots = timetableService.getSlots({
        organizationId: payload.organizationId,
        campusId: payload.campusId,
        academicYearId: payload.academicYearId,
        classId,
        sectionId: payload.sectionId,
        periodId: payload.periodId,
        dayOfWeek,
      });
      const canonicalSlot = payload.slotId
        ? timetableService.getSlotById(payload.slotId)
        : existingSlots[0];

      // Validate replacement availability
      const validation = this.validateReplacementAvailability({
        date: payload.date,
        periodId: payload.periodId,
        campusId: payload.campusId,
        dayOfWeek,
        replacementTeacherId: payload.replacementTeacherId,
        replacementRoomId: payload.replacementRoomId,
      });

      if (!validation.valid) {
        return { success: false, error: validation.errors.join(' ') };
      }

      // Resolve replacement names
      let replacementTeacherName: string | undefined;
      if (payload.replacementTeacherId) {
        const teacher = teacherService.getTeacherById(payload.replacementTeacherId);
        replacementTeacherName = teacher?.fullName;
      }

      let replacementRoomName: string | undefined;
      if (payload.replacementRoomId) {
        const rooms = timetableService.getRooms(payload.organizationId, payload.campusId);
        const room = rooms.find((r) => r.id === payload.replacementRoomId);
        replacementRoomName = room?.name;
      }

      const now = new Date().toISOString();
      const newOverride: TimetableOperationalOverride = {
        id: `ovr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        organizationId: payload.organizationId,
        campusId: payload.campusId,
        academicYearId: payload.academicYearId,
        date: payload.date,
        dayOfWeek,
        slotId: canonicalSlot?.id || payload.slotId,
        classId,
        className,
        sectionId: payload.sectionId,
        sectionName,
        periodId: payload.periodId,
        periodName,
        startTime,
        endTime,
        changeType: payload.changeType,
        originalSubjectId: canonicalSlot?.subjectId,
        originalSubjectName: canonicalSlot?.subjectName,
        originalTeacherId: canonicalSlot?.teacherId,
        originalTeacherName: canonicalSlot?.teacherName,
        originalRoomId: canonicalSlot?.roomId,
        originalRoomName: canonicalSlot?.roomName,
        replacementTeacherId: payload.replacementTeacherId,
        replacementTeacherName,
        replacementRoomId: payload.replacementRoomId,
        replacementRoomName,
        replacementStartTime: payload.replacementStartTime,
        replacementEndTime: payload.replacementEndTime,
        reason: payload.reason,
        isPublicToStudentsParents: true,
        publicNote: payload.publicNote || this.generateDefaultPublicNote(payload.changeType, {
          subjectName: canonicalSlot?.subjectName || 'Class',
          replacementRoomName,
          replacementTeacherName,
          reason: payload.reason,
        }),
        status: 'active',
        notifyStakeholders: payload.notifyStakeholders ?? true,
        createdBy: session.userId,
        createdByName: session.fullName,
        createdAt: now,
        updatedAt: now,
      };

      this.overrides.unshift(newOverride);
      this.saveToStorage();
      this.notify();

      // Audit logging
      auditLogger.log(
        session,
        'TIMETABLE_OVERRIDE_CREATED',
        'TimetableOperationalOverride',
        newOverride.id,
        `${newOverride.changeType.toUpperCase()}: ${newOverride.className} ${newOverride.sectionName} on ${newOverride.date}`,
        {
          changeType: newOverride.changeType,
          date: newOverride.date,
          period: newOverride.periodName,
          reason: newOverride.reason,
          replacementTeacher: replacementTeacherName,
          replacementRoom: replacementRoomName,
        }
      );

      // Notification dispatch
      if (newOverride.notifyStakeholders) {
        notificationService.send({
          title: `Schedule Update: ${newOverride.sectionName} on ${newOverride.date}`,
          message: newOverride.publicNote || `${newOverride.originalSubjectName || 'Class'} schedule has been updated for ${newOverride.date}.`,
          category: 'academic',
          campusId: newOverride.campusId,
          recipientId: 'usr_student_parent_broadcast',
        });
      }

      return {
        success: true,
        data: newOverride,
        warnings: validation.warnings.length > 0 ? validation.warnings : undefined,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to create operational change.' };
    }
  }

  public updateOverride(
    id: string,
    payload: UpdateOperationalOverridePayload,
    session: UserSession
  ): { success: boolean; data?: TimetableOperationalOverride; error?: string } {
    const index = this.overrides.findIndex((o) => o.id === id);
    if (index === -1) return { success: false, error: 'Operational override not found.' };

    const current = this.overrides[index];

    let replacementTeacherName = current.replacementTeacherName;
    if (payload.replacementTeacherId && payload.replacementTeacherId !== current.replacementTeacherId) {
      const teacher = teacherService.getTeacherById(payload.replacementTeacherId);
      replacementTeacherName = teacher?.fullName;
    }

    let replacementRoomName = current.replacementRoomName;
    if (payload.replacementRoomId && payload.replacementRoomId !== current.replacementRoomId) {
      const rooms = timetableService.getRooms(current.organizationId, current.campusId);
      const room = rooms.find((r) => r.id === payload.replacementRoomId);
      replacementRoomName = room?.name;
    }

    const updated: TimetableOperationalOverride = {
      ...current,
      changeType: payload.changeType || current.changeType,
      replacementTeacherId: payload.replacementTeacherId !== undefined ? payload.replacementTeacherId : current.replacementTeacherId,
      replacementTeacherName,
      replacementRoomId: payload.replacementRoomId !== undefined ? payload.replacementRoomId : current.replacementRoomId,
      replacementRoomName,
      replacementStartTime: payload.replacementStartTime !== undefined ? payload.replacementStartTime : current.replacementStartTime,
      replacementEndTime: payload.replacementEndTime !== undefined ? payload.replacementEndTime : current.replacementEndTime,
      reason: payload.reason !== undefined ? payload.reason : current.reason,
      publicNote: payload.publicNote !== undefined ? payload.publicNote : current.publicNote,
      status: payload.status || current.status,
      updatedAt: new Date().toISOString(),
    };

    this.overrides[index] = updated;
    this.saveToStorage();
    this.notify();

    auditLogger.log(
      session,
      'TIMETABLE_OVERRIDE_UPDATED',
      'TimetableOperationalOverride',
      updated.id,
      `Updated ${updated.changeType} for ${updated.sectionName} on ${updated.date}`,
      { changes: payload }
    );

    return { success: true, data: updated };
  }

  public revokeOverride(
    id: string,
    reason: string,
    session: UserSession
  ): { success: boolean; error?: string } {
    const index = this.overrides.findIndex((o) => o.id === id);
    if (index === -1) return { success: false, error: 'Operational override not found.' };

    const override = this.overrides[index];
    override.status = 'revoked';
    override.updatedAt = new Date().toISOString();

    this.saveToStorage();
    this.notify();

    auditLogger.log(
      session,
      'TIMETABLE_OVERRIDE_REVOKED',
      'TimetableOperationalOverride',
      override.id,
      `Revoked ${override.changeType} for ${override.sectionName} on ${override.date}`,
      { revokeReason: reason }
    );

    return { success: true };
  }

  private generateDefaultPublicNote(
    type: string,
    details: { subjectName: string; replacementRoomName?: string; replacementTeacherName?: string; reason?: string }
  ): string {
    switch (type) {
      case 'cancelled':
        return `${details.subjectName} class is cancelled on this date.`;
      case 'room_changed':
        return `${details.subjectName} class relocated to ${details.replacementRoomName || 'new room'}.`;
      case 'substitute_assigned':
      case 'teacher_changed':
        return `${details.subjectName} will be conducted by substitute instructor ${details.replacementTeacherName || 'faculty'}.`;
      case 'period_changed':
        return `${details.subjectName} period timing has been adjusted for this date.`;
      default:
        return details.reason || 'Operational timetable adjustment for this date.';
    }
  }
}

export const timetableOverrideService = new TimetableOverrideService();

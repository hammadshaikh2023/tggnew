import {
  AcademicCalendarEvent,
  HolidayModel,
  AcademicCalendarSettings,
  CalendarConflictWarning,
  CreateCalendarEventPayload,
  CreateHolidayPayload,
  CalendarEventType,
  CalendarVisibility,
} from '../../types/academic';
import { UserSession, RoleType } from '../../types/auth';
import {
  SEED_CALENDAR_EVENTS_EXT,
  SEED_HOLIDAYS_EXT,
  SEED_ACADEMIC_SETTINGS,
} from '../../db/academicSeeds';
import { academicYearService } from './academicYearService';
import { auditLogger } from '../audit/auditService';

const EVENTS_STORAGE_KEY = 'tgg_academic_calendar_events_v1';
const HOLIDAYS_STORAGE_KEY = 'tgg_academic_holidays_v1';
const SETTINGS_STORAGE_KEY = 'tgg_academic_calendar_settings_v1';

class AcademicCalendarService {
  private events: AcademicCalendarEvent[] = [];
  private holidays: HolidayModel[] = [];
  private settings: AcademicCalendarSettings = { ...SEED_ACADEMIC_SETTINGS };

  constructor() {
    this.loadInitialData();
  }

  private loadInitialData() {
    try {
      const savedEvents = localStorage.getItem(EVENTS_STORAGE_KEY);
      if (savedEvents) {
        this.events = JSON.parse(savedEvents);
      } else {
        this.events = [...SEED_CALENDAR_EVENTS_EXT];
        this.saveEvents();
      }

      const savedHolidays = localStorage.getItem(HOLIDAYS_STORAGE_KEY);
      if (savedHolidays) {
        this.holidays = JSON.parse(savedHolidays);
      } else {
        this.holidays = [...SEED_HOLIDAYS_EXT];
        this.saveHolidays();
      }

      const savedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (savedSettings) {
        this.settings = JSON.parse(savedSettings);
      } else {
        this.settings = { ...SEED_ACADEMIC_SETTINGS };
        this.saveSettings();
      }
    } catch {
      this.events = [...SEED_CALENDAR_EVENTS_EXT];
      this.holidays = [...SEED_HOLIDAYS_EXT];
      this.settings = { ...SEED_ACADEMIC_SETTINGS };
    }
  }

  private saveEvents() {
    try {
      localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(this.events));
    } catch (e) {
      console.error('Failed to save events', e);
    }
  }

  private saveHolidays() {
    try {
      localStorage.setItem(HOLIDAYS_STORAGE_KEY, JSON.stringify(this.holidays));
    } catch (e) {
      console.error('Failed to save holidays', e);
    }
  }

  private saveSettings() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  }

  // =========================================================================
  // RBAC VISIBILITY FILTERING
  // =========================================================================

  private isAuthorizedForVisibility(visibility: CalendarVisibility, role: RoleType): boolean {
    if (['super_admin', 'school_admin', 'principal', 'vice_principal', 'academic_coordinator'].includes(role)) {
      return true;
    }
    if (role === 'teacher') {
      return ['entire_school', 'campus', 'teachers', 'staff_only'].includes(visibility);
    }
    if (role === 'parent') {
      return ['entire_school', 'campus', 'parents'].includes(visibility);
    }
    if (role === 'student') {
      return ['entire_school', 'campus', 'students'].includes(visibility);
    }
    // Default staff
    return ['entire_school', 'campus', 'staff_only'].includes(visibility);
  }

  // =========================================================================
  // CALENDAR EVENTS CRUD
  // =========================================================================

  public getEvents(
    organizationId: string,
    userRole: RoleType,
    filters?: {
      academicYearId?: string;
      termId?: string;
      startDate?: string;
      endDate?: string;
      campusId?: string;
      eventType?: CalendarEventType;
      search?: string;
    }
  ): AcademicCalendarEvent[] {
    let list = this.events.filter((e) => e.organizationId === organizationId && e.status !== 'archived');

    // Role-based visibility enforcement
    list = list.filter((e) => this.isAuthorizedForVisibility(e.visibility, userRole));

    if (filters?.academicYearId) {
      list = list.filter((e) => e.academicYearId === filters.academicYearId);
    }

    if (filters?.termId) {
      list = list.filter((e) => e.termId === filters.termId);
    }

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((e) => e.campusScope === 'all' || e.campusId === filters.campusId);
    }

    if (filters?.eventType) {
      list = list.filter((e) => e.eventType === filters.eventType);
    }

    if (filters?.startDate) {
      list = list.filter((e) => e.endDate >= filters.startDate!);
    }

    if (filters?.endDate) {
      list = list.filter((e) => e.startDate <= filters.endDate!);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          (e.description && e.description.toLowerCase().includes(q)) ||
          (e.location && e.location.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }

  public getEventById(organizationId: string, eventId: string): AcademicCalendarEvent | null {
    return this.events.find((e) => e.id === eventId && e.organizationId === organizationId) || null;
  }

  public createEvent(
    organizationId: string,
    payload: CreateCalendarEventPayload,
    session: UserSession
  ): {
    success: boolean;
    data?: AcademicCalendarEvent;
    warnings?: CalendarConflictWarning[];
    error?: string;
  } {
    // Validation
    if (!payload.title || !payload.title.trim()) {
      return { success: false, error: 'Event title is required.' };
    }
    if (!payload.startDate || !payload.endDate) {
      return { success: false, error: 'Start and end dates are required.' };
    }
    if (new Date(payload.endDate) < new Date(payload.startDate)) {
      return { success: false, error: 'Event end date cannot precede start date.' };
    }

    const parentYear = academicYearService.getAcademicYearById(organizationId, payload.academicYearId);
    if (!parentYear) {
      return { success: false, error: 'Valid Academic Year must be selected.' };
    }
    if (parentYear.isLocked) {
      return { success: false, error: 'Cannot add events to a closed / locked academic year.' };
    }

    // Run conflict detection
    const warnings = this.detectConflicts(organizationId, {
      academicYearId: payload.academicYearId,
      startDate: payload.startDate,
      endDate: payload.endDate,
      eventType: payload.eventType,
      campusId: payload.campusId,
    });

    const now = new Date().toISOString();
    const newEvent: AcademicCalendarEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId,
      academicYearId: payload.academicYearId,
      academicYearName: parentYear.name,
      termId: payload.termId,
      campusScope: payload.campusScope || 'all',
      campusId: payload.campusId,
      title: payload.title.trim(),
      description: payload.description?.trim(),
      eventType: payload.eventType,
      startDate: payload.startDate,
      endDate: payload.endDate,
      startTime: payload.startTime,
      endTime: payload.endTime,
      allDay: payload.allDay,
      visibility: payload.visibility || 'entire_school',
      priority: payload.priority || 'normal',
      location: payload.location?.trim(),
      color: payload.color || this.getDefaultColorForType(payload.eventType),
      isRecurring: payload.isRecurring || false,
      recurrence: payload.recurrence,
      status: 'active',
      createdBy: session.userId,
      createdByName: session.fullName,
      createdAt: now,
      updatedAt: now,
    };

    this.events.unshift(newEvent);
    this.saveEvents();

    auditLogger.log(
      session,
      'CALENDAR_EVENT_CREATED',
      'AcademicCalendarEvent',
      newEvent.id,
      newEvent.title,
      {
        eventType: newEvent.eventType,
        startDate: newEvent.startDate,
        endDate: newEvent.endDate,
        visibility: newEvent.visibility,
        campusScope: newEvent.campusScope,
      }
    );

    return { success: true, data: newEvent, warnings };
  }

  public updateEvent(
    organizationId: string,
    eventId: string,
    payload: Partial<CreateCalendarEventPayload> & { status?: 'active' | 'cancelled' | 'archived' },
    session: UserSession
  ): {
    success: boolean;
    data?: AcademicCalendarEvent;
    warnings?: CalendarConflictWarning[];
    error?: string;
  } {
    const index = this.events.findIndex((e) => e.id === eventId && e.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Event not found.' };
    }

    const existing = this.events[index];
    const parentYear = academicYearService.getAcademicYearById(organizationId, existing.academicYearId);
    if (parentYear?.isLocked) {
      return { success: false, error: 'Cannot modify events of a closed / locked academic year.' };
    }

    const newStart = payload.startDate || existing.startDate;
    const newEnd = payload.endDate || existing.endDate;
    if (new Date(newEnd) < new Date(newStart)) {
      return { success: false, error: 'End date cannot precede start date.' };
    }

    const warnings = this.detectConflicts(organizationId, {
      academicYearId: existing.academicYearId,
      startDate: newStart,
      endDate: newEnd,
      eventType: payload.eventType || existing.eventType,
      campusId: payload.campusId || existing.campusId,
    });

    const now = new Date().toISOString();
    const updated: AcademicCalendarEvent = {
      ...existing,
      title: payload.title !== undefined ? payload.title.trim() : existing.title,
      description: payload.description !== undefined ? payload.description.trim() : existing.description,
      eventType: payload.eventType || existing.eventType,
      startDate: newStart,
      endDate: newEnd,
      startTime: payload.startTime !== undefined ? payload.startTime : existing.startTime,
      endTime: payload.endTime !== undefined ? payload.endTime : existing.endTime,
      allDay: payload.allDay !== undefined ? payload.allDay : existing.allDay,
      visibility: payload.visibility || existing.visibility,
      priority: payload.priority || existing.priority,
      location: payload.location !== undefined ? payload.location.trim() : existing.location,
      color: payload.color || existing.color,
      campusScope: payload.campusScope || existing.campusScope,
      campusId: payload.campusId !== undefined ? payload.campusId : existing.campusId,
      status: payload.status || existing.status,
      updatedAt: now,
    };

    this.events[index] = updated;
    this.saveEvents();

    auditLogger.log(
      session,
      'CALENDAR_EVENT_UPDATED',
      'AcademicCalendarEvent',
      updated.id,
      updated.title,
      { changes: payload }
    );

    return { success: true, data: updated, warnings };
  }

  public deleteEvent(
    organizationId: string,
    eventId: string,
    session: UserSession
  ): { success: boolean; error?: string } {
    const index = this.events.findIndex((e) => e.id === eventId && e.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Event not found.' };
    }

    const event = this.events[index];
    const parentYear = academicYearService.getAcademicYearById(organizationId, event.academicYearId);
    if (parentYear?.isLocked) {
      return { success: false, error: 'Cannot delete events from a closed / locked academic year.' };
    }

    this.events.splice(index, 1);
    this.saveEvents();

    auditLogger.log(
      session,
      'CALENDAR_EVENT_DELETED',
      'AcademicCalendarEvent',
      event.id,
      event.title,
      { action: 'permanent_event_deletion' }
    );

    return { success: true };
  }

  // =========================================================================
  // HOLIDAYS MANAGEMENT
  // =========================================================================

  public getHolidays(
    organizationId: string,
    filters?: {
      academicYearId?: string;
      campusId?: string;
      search?: string;
    }
  ): HolidayModel[] {
    let list = this.holidays.filter((h) => h.organizationId === organizationId);

    if (filters?.academicYearId) {
      list = list.filter((h) => h.academicYearId === filters.academicYearId);
    }

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((h) => h.campusScope === 'all' || h.campusId === filters.campusId);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (h) => h.name.toLowerCase().includes(q) || (h.description && h.description.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }

  public createHoliday(
    organizationId: string,
    payload: CreateHolidayPayload,
    session: UserSession
  ): { success: boolean; data?: HolidayModel; error?: string } {
    if (!payload.name || !payload.name.trim()) {
      return { success: false, error: 'Holiday name is required.' };
    }
    if (!payload.startDate || !payload.endDate) {
      return { success: false, error: 'Holiday start and end dates are required.' };
    }
    if (new Date(payload.endDate) < new Date(payload.startDate)) {
      return { success: false, error: 'Holiday end date cannot be before start date.' };
    }

    const now = new Date().toISOString();
    const newHoliday: HolidayModel = {
      id: `hol_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId,
      academicYearId: payload.academicYearId,
      campusScope: payload.campusScope || 'all',
      campusId: payload.campusId,
      name: payload.name.trim(),
      type: payload.type,
      startDate: payload.startDate,
      endDate: payload.endDate,
      description: payload.description?.trim(),
      affectsStaff: payload.affectsStaff ?? true,
      affectsStudents: payload.affectsStudents ?? true,
      createdAt: now,
      updatedAt: now,
    };

    this.holidays.push(newHoliday);
    this.saveHolidays();

    auditLogger.log(
      session,
      'HOLIDAY_CREATED',
      'Holiday',
      newHoliday.id,
      newHoliday.name,
      {
        type: newHoliday.type,
        startDate: newHoliday.startDate,
        endDate: newHoliday.endDate,
      }
    );

    return { success: true, data: newHoliday };
  }

  public updateHoliday(
    organizationId: string,
    holidayId: string,
    payload: Partial<CreateHolidayPayload>,
    session: UserSession
  ): { success: boolean; data?: HolidayModel; error?: string } {
    const index = this.holidays.findIndex((h) => h.id === holidayId && h.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Holiday not found.' };
    }

    const existing = this.holidays[index];
    const now = new Date().toISOString();
    const updated: HolidayModel = {
      ...existing,
      name: payload.name !== undefined ? payload.name.trim() : existing.name,
      type: payload.type || existing.type,
      startDate: payload.startDate || existing.startDate,
      endDate: payload.endDate || existing.endDate,
      campusScope: payload.campusScope || existing.campusScope,
      campusId: payload.campusId !== undefined ? payload.campusId : existing.campusId,
      description: payload.description !== undefined ? payload.description.trim() : existing.description,
      affectsStaff: payload.affectsStaff !== undefined ? payload.affectsStaff : existing.affectsStaff,
      affectsStudents: payload.affectsStudents !== undefined ? payload.affectsStudents : existing.affectsStudents,
      updatedAt: now,
    };

    this.holidays[index] = updated;
    this.saveHolidays();

    auditLogger.log(
      session,
      'HOLIDAY_UPDATED',
      'Holiday',
      updated.id,
      updated.name,
      { changes: payload }
    );

    return { success: true, data: updated };
  }

  public deleteHoliday(
    organizationId: string,
    holidayId: string,
    session: UserSession
  ): { success: boolean; error?: string } {
    const index = this.holidays.findIndex((h) => h.id === holidayId && h.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Holiday not found.' };
    }

    const holiday = this.holidays[index];
    this.holidays.splice(index, 1);
    this.saveHolidays();

    auditLogger.log(
      session,
      'HOLIDAY_DELETED',
      'Holiday',
      holiday.id,
      holiday.name,
      { action: 'holiday_deleted' }
    );

    return { success: true };
  }

  // =========================================================================
  // OPERATIONAL SETTINGS
  // =========================================================================

  public getSettings(organizationId: string): AcademicCalendarSettings {
    if (this.settings.organizationId === organizationId) {
      return this.settings;
    }
    return {
      ...SEED_ACADEMIC_SETTINGS,
      organizationId,
    };
  }

  public updateSettings(
    organizationId: string,
    payload: Partial<AcademicCalendarSettings>,
    session: UserSession
  ): { success: boolean; data: AcademicCalendarSettings } {
    const now = new Date().toISOString();
    this.settings = {
      ...this.settings,
      ...payload,
      organizationId,
      updatedAt: now,
      updatedBy: session.userId,
    };

    this.saveSettings();

    auditLogger.log(
      session,
      'ACADEMIC_SETTINGS_UPDATED',
      'AcademicCalendarSettings',
      this.settings.id,
      'Calendar Operational Settings',
      { updatedSettings: payload }
    );

    return { success: true, data: this.settings };
  }

  // =========================================================================
  // CONFLICT DETECTION ENGINE
  // =========================================================================

  public detectConflicts(
    organizationId: string,
    params: {
      academicYearId: string;
      startDate: string;
      endDate: string;
      eventType: CalendarEventType;
      campusId?: string;
    }
  ): CalendarConflictWarning[] {
    const warnings: CalendarConflictWarning[] = [];
    const ay = academicYearService.getAcademicYearById(organizationId, params.academicYearId);

    // 1. Boundary check with Academic Year
    if (ay) {
      if (new Date(params.startDate) < new Date(ay.startDate) || new Date(params.endDate) > new Date(ay.endDate)) {
        warnings.push({
          type: 'outside_academic_year',
          severity: 'warning',
          message: `Event dates (${params.startDate} to ${params.endDate}) extend outside the Academic Year window (${ay.startDate} to ${ay.endDate}).`,
        });
      }
    }

    // 2. Campus Closure Clashes
    const closures = this.events.filter(
      (e) =>
        e.organizationId === organizationId &&
        e.eventType === 'campus_closure' &&
        e.status === 'active' &&
        (!params.campusId || e.campusScope === 'all' || e.campusId === params.campusId)
    );

    for (const closure of closures) {
      const startA = new Date(params.startDate).getTime();
      const endA = new Date(params.endDate).getTime();
      const startB = new Date(closure.startDate).getTime();
      const endB = new Date(closure.endDate).getTime();

      if (Math.max(startA, startB) <= Math.min(endA, endB) && params.eventType !== 'campus_closure') {
        warnings.push({
          type: 'closure_overlap',
          severity: 'critical',
          message: `This event overlaps with campus closure: "${closure.title}" (${closure.startDate}).`,
          conflictingItemName: closure.title,
          conflictingItemDate: closure.startDate,
        });
      }
    }

    // 3. Holiday Clashes with Exams or School Days
    if (['exam', 'school_day', 'parent_meeting'].includes(params.eventType)) {
      const holidays = this.holidays.filter(
        (h) =>
          h.organizationId === organizationId &&
          (!params.campusId || h.campusScope === 'all' || h.campusId === params.campusId)
      );

      for (const hol of holidays) {
        const startA = new Date(params.startDate).getTime();
        const endA = new Date(params.endDate).getTime();
        const startB = new Date(hol.startDate).getTime();
        const endB = new Date(hol.endDate).getTime();

        if (Math.max(startA, startB) <= Math.min(endA, endB)) {
          warnings.push({
            type: 'holiday_overlap',
            severity: 'warning',
            message: `Event overlaps with holiday break: "${hol.name}" (${hol.startDate} to ${hol.endDate}).`,
            conflictingItemName: hol.name,
            conflictingItemDate: hol.startDate,
          });
        }
      }
    }

    return warnings;
  }

  public getDefaultColorForType(type: CalendarEventType): string {
    switch (type) {
      case 'school_day':
        return '#059669'; // emerald
      case 'holiday':
      case 'public_holiday':
        return '#ea580c'; // orange
      case 'half_day':
        return '#d97706'; // amber
      case 'campus_closure':
        return '#dc2626'; // red
      case 'exam':
        return '#e11d48'; // rose
      case 'parent_meeting':
        return '#8b5cf6'; // violet
      case 'teacher_training':
        return '#3b82f6'; // blue
      case 'staff_meeting':
        return '#6366f1'; // indigo
      case 'sports_day':
        return '#10b981'; // emerald
      case 'school_event':
        return '#06b6d4'; // cyan
      case 'admission_day':
        return '#a855f7'; // purple
      case 'result_day':
        return '#4f46e5'; // indigo
      case 'orientation':
        return '#14b8a6'; // teal
      default:
        return '#64748b'; // slate
    }
  }
}

export const academicCalendarService = new AcademicCalendarService();

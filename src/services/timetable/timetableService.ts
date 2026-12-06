/**
 * The Great Garden School OS - Timetable Foundation Service (Phase 10A)
 * Handles Working Days, Periods, Bell Schedules, Breaks, Rooms, Buildings, Floors,
 * Settings, Rules, Templates, Versions, Conflicts, Bell Schedule Timeline calculation,
 * and Readiness validation.
 */

import {
  TimetableWorkingDay,
  TimetablePeriod,
  TimetableBreak,
  RoomModel,
  BuildingModel,
  FloorModel,
  TimetableSettingsModel,
  TimetableRuleModel,
  TimetableTemplate,
  TimetableVersionModel,
  TimetableConflictRecord,
  BellScheduleItem,
  TimetableReadinessScore,
  TimetableMetrics,
  DayOfWeek,
  RoomType,
  RoomFeature,
  TimetableSlotModel,
  CreateTimetableSlotPayload,
  UpdateTimetableSlotPayload,
  MoveTimetableSlotPayload,
  DuplicateTimetableSlotPayload,
  CopyDayTimetablePayload,
  CopySectionTimetablePayload,
  BulkScheduleSlotPayload,
  PublishTimetableVersionPayload,
  RollbackTimetableVersionPayload,
  SubjectCoverageItem,
  SectionTimetableCompleteness,
  TeacherTimetableWorkload,
  RoomTimetableUsage,
  TimetableValidationReport,
  TimetableVersionDiff,
  TimetableSlotDiffItem,
  Weekday,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { auditLogger } from '../audit/auditService';
import {
  SEED_WORKING_DAYS,
  SEED_PERIODS,
  SEED_BREAKS,
  SEED_ROOMS,
  SEED_BUILDINGS,
  SEED_FLOORS,
  SEED_RULES,
  SEED_TIMETABLE_SETTINGS,
  SEED_TEMPLATES,
  SEED_VERSIONS,
  SEED_CONFLICTS,
  SEED_TIMETABLE_SLOTS,
} from '../../db/timetableSeeds';
import { classSectionService } from '../academic/classSectionService';
import { subjectService } from '../academic/subjectService';
import { academicAssignmentService } from '../academic/academicAssignmentService';
import { teacherService } from '../teachers/teacherService';

const STORAGE_KEYS = {
  WORKING_DAYS: 'tgg_timetable_working_days_v1',
  PERIODS: 'tgg_timetable_periods_v1',
  BREAKS: 'tgg_timetable_breaks_v1',
  ROOMS: 'tgg_timetable_rooms_v1',
  BUILDINGS: 'tgg_timetable_buildings_v1',
  FLOORS: 'tgg_timetable_floors_v1',
  RULES: 'tgg_timetable_rules_v1',
  SETTINGS: 'tgg_timetable_settings_v1',
  TEMPLATES: 'tgg_timetable_templates_v1',
  VERSIONS: 'tgg_timetable_versions_v1',
  CONFLICTS: 'tgg_timetable_conflicts_v1',
  SLOTS: 'tgg_timetable_slots_v1',
};

class TimetableService {
  private workingDays: TimetableWorkingDay[] = [];
  private periods: TimetablePeriod[] = [];
  private breaks: TimetableBreak[] = [];
  private rooms: RoomModel[] = [];
  private buildings: BuildingModel[] = [];
  private floors: FloorModel[] = [];
  private rules: TimetableRuleModel[] = [];
  private settings: TimetableSettingsModel[] = [];
  private templates: TimetableTemplate[] = [];
  private versions: TimetableVersionModel[] = [];
  private conflicts: TimetableConflictRecord[] = [];
  private slots: TimetableSlotModel[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.workingDays = [...SEED_WORKING_DAYS];
      this.periods = [...SEED_PERIODS];
      this.breaks = [...SEED_BREAKS];
      this.rooms = [...SEED_ROOMS];
      this.buildings = [...SEED_BUILDINGS];
      this.floors = [...SEED_FLOORS];
      this.rules = [...SEED_RULES];
      this.settings = [...SEED_TIMETABLE_SETTINGS];
      this.templates = [...SEED_TEMPLATES];
      this.versions = [...SEED_VERSIONS];
      this.conflicts = [...SEED_CONFLICTS];
      this.slots = [...SEED_TIMETABLE_SLOTS];
      return;
    }
    try {
      const wdData = localStorage.getItem(STORAGE_KEYS.WORKING_DAYS);
      this.workingDays = wdData ? JSON.parse(wdData) : [...SEED_WORKING_DAYS];

      const prdData = localStorage.getItem(STORAGE_KEYS.PERIODS);
      this.periods = prdData ? JSON.parse(prdData) : [...SEED_PERIODS];

      const brkData = localStorage.getItem(STORAGE_KEYS.BREAKS);
      this.breaks = brkData ? JSON.parse(brkData) : [...SEED_BREAKS];

      const rmData = localStorage.getItem(STORAGE_KEYS.ROOMS);
      this.rooms = rmData ? JSON.parse(rmData) : [...SEED_ROOMS];

      const bldData = localStorage.getItem(STORAGE_KEYS.BUILDINGS);
      this.buildings = bldData ? JSON.parse(bldData) : [...SEED_BUILDINGS];

      const flrData = localStorage.getItem(STORAGE_KEYS.FLOORS);
      this.floors = flrData ? JSON.parse(flrData) : [...SEED_FLOORS];

      const rlData = localStorage.getItem(STORAGE_KEYS.RULES);
      this.rules = rlData ? JSON.parse(rlData) : [...SEED_RULES];

      const stData = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      this.settings = stData ? JSON.parse(stData) : [...SEED_TIMETABLE_SETTINGS];

      const tmplData = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
      this.templates = tmplData ? JSON.parse(tmplData) : [...SEED_TEMPLATES];

      const verData = localStorage.getItem(STORAGE_KEYS.VERSIONS);
      this.versions = verData ? JSON.parse(verData) : [...SEED_VERSIONS];

      const cnfData = localStorage.getItem(STORAGE_KEYS.CONFLICTS);
      this.conflicts = cnfData ? JSON.parse(cnfData) : [...SEED_CONFLICTS];

      const sltData = localStorage.getItem(STORAGE_KEYS.SLOTS);
      this.slots = sltData ? JSON.parse(sltData) : [...SEED_TIMETABLE_SLOTS];
    } catch (e) {
      console.warn('TimetableService: LocalStorage parsing error, loading default seeds', e);
      this.workingDays = [...SEED_WORKING_DAYS];
      this.periods = [...SEED_PERIODS];
      this.breaks = [...SEED_BREAKS];
      this.rooms = [...SEED_ROOMS];
      this.buildings = [...SEED_BUILDINGS];
      this.floors = [...SEED_FLOORS];
      this.rules = [...SEED_RULES];
      this.settings = [...SEED_TIMETABLE_SETTINGS];
      this.templates = [...SEED_TEMPLATES];
      this.versions = [...SEED_VERSIONS];
      this.conflicts = [...SEED_CONFLICTS];
      this.slots = [...SEED_TIMETABLE_SLOTS];
    }
  }

  private saveToStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.notifyListeners();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.WORKING_DAYS, JSON.stringify(this.workingDays));
      localStorage.setItem(STORAGE_KEYS.PERIODS, JSON.stringify(this.periods));
      localStorage.setItem(STORAGE_KEYS.BREAKS, JSON.stringify(this.breaks));
      localStorage.setItem(STORAGE_KEYS.ROOMS, JSON.stringify(this.rooms));
      localStorage.setItem(STORAGE_KEYS.BUILDINGS, JSON.stringify(this.buildings));
      localStorage.setItem(STORAGE_KEYS.FLOORS, JSON.stringify(this.floors));
      localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(this.rules));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(this.templates));
      localStorage.setItem(STORAGE_KEYS.VERSIONS, JSON.stringify(this.versions));
      localStorage.setItem(STORAGE_KEYS.CONFLICTS, JSON.stringify(this.conflicts));
      localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(this.slots));
    } catch (e) {
      console.error('TimetableService: Error persisting to LocalStorage', e);
    }
    this.notifyListeners();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l());
  }

  // --- Helper Calculations ---
  public calculateDurationMinutes(startTime: string, endTime: string): number {
    if (!startTime || !endTime) return 0;
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const totalStart = startH * 60 + startM;
    const totalEnd = endH * 60 + endM;
    return Math.max(0, totalEnd - totalStart);
  }

  // ==========================================
  // 1. WORKING DAYS MANAGEMENT
  // ==========================================
  public getWorkingDays(organizationId: string, campusId: string, academicYearId?: string): TimetableWorkingDay[] {
    return this.workingDays.filter(
      (wd) =>
        wd.organizationId === organizationId &&
        wd.campusId === campusId &&
        (!academicYearId || wd.academicYearId === academicYearId)
    );
  }

  public updateWorkingDay(
    id: string,
    payload: Partial<TimetableWorkingDay>,
    session: UserSession
  ): TimetableWorkingDay {
    const index = this.workingDays.findIndex((wd) => wd.id === id);
    if (index === -1) throw new Error(`Working day configuration not found for ID ${id}`);

    const previous = { ...this.workingDays[index] };
    const updated: TimetableWorkingDay = {
      ...previous,
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    this.workingDays[index] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_WORKING_DAYS_UPDATED',
      'TimetableWorkingDay',
      updated.id,
      `${updated.dayName} (${updated.status})`,
      updated,
      previous,
      `Updated working day settings for ${updated.dayName}`
    );

    return updated;
  }

  public bulkUpdateWorkingDays(
    days: TimetableWorkingDay[],
    session: UserSession
  ): TimetableWorkingDay[] {
    days.forEach((day) => {
      const idx = this.workingDays.findIndex((w) => w.id === day.id);
      if (idx !== -1) {
        this.workingDays[idx] = { ...day, updatedAt: new Date().toISOString() };
      } else {
        this.workingDays.push({ ...day, updatedAt: new Date().toISOString() });
      }
    });

    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_WORKING_DAYS_UPDATED',
      'TimetableWorkingDay',
      session.campusId || 'all_campus',
      'Bulk Working Days Configuration',
      days,
      null,
      `Batch updated ${days.length} working days`
    );

    return days;
  }

  // ==========================================
  // 2. PERIODS & BELL SCHEDULE MANAGEMENT
  // ==========================================
  public getPeriods(
    organizationId: string,
    campusId: string,
    academicYearId?: string,
    includeArchived: boolean = false
  ): TimetablePeriod[] {
    return this.periods
      .filter(
        (p) =>
          p.organizationId === organizationId &&
          p.campusId === campusId &&
          (!academicYearId || p.academicYearId === academicYearId) &&
          (includeArchived || p.status !== 'archived')
      )
      .sort((a, b) => a.sequence - b.sequence);
  }

  public getPeriodById(id: string): TimetablePeriod | undefined {
    return this.periods.find((p) => p.id === id);
  }

  public createPeriod(
    payload: Omit<TimetablePeriod, 'id' | 'createdAt' | 'updatedAt' | 'durationMinutes'>,
    session: UserSession
  ): TimetablePeriod {
    const duration = this.calculateDurationMinutes(payload.startTime, payload.endTime);
    const newPeriod: TimetablePeriod = {
      ...payload,
      id: `prd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      durationMinutes: duration,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.periods.push(newPeriod);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_PERIOD_CREATED',
      'TimetablePeriod',
      newPeriod.id,
      newPeriod.name,
      newPeriod,
      null,
      `Created academic period ${newPeriod.name} (${newPeriod.startTime} - ${newPeriod.endTime})`
    );

    return newPeriod;
  }

  public updatePeriod(
    id: string,
    payload: Partial<TimetablePeriod>,
    session: UserSession
  ): TimetablePeriod {
    const idx = this.periods.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error(`Period not found for ID ${id}`);

    const previous = { ...this.periods[idx] };
    const startTime = payload.startTime || previous.startTime;
    const endTime = payload.endTime || previous.endTime;
    const durationMinutes = this.calculateDurationMinutes(startTime, endTime);

    const updated: TimetablePeriod = {
      ...previous,
      ...payload,
      durationMinutes,
      updatedAt: new Date().toISOString(),
    };

    this.periods[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_PERIOD_UPDATED',
      'TimetablePeriod',
      updated.id,
      updated.name,
      updated,
      previous,
      `Updated period ${updated.name}`
    );

    return updated;
  }

  public archivePeriod(id: string, session: UserSession): TimetablePeriod {
    return this.updatePeriod(id, { status: 'archived' }, session);
  }

  public deletePeriod(id: string, session: UserSession): void {
    const idx = this.periods.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error(`Period not found for ID ${id}`);
    const deleted = this.periods[idx];

    this.periods.splice(idx, 1);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_PERIOD_DELETED',
      'TimetablePeriod',
      deleted.id,
      deleted.name,
      null,
      deleted,
      `Deleted period ${deleted.name}`
    );
  }

  public reorderPeriods(periodIdsInOrder: string[], session: UserSession): TimetablePeriod[] {
    periodIdsInOrder.forEach((id, newSeq) => {
      const p = this.periods.find((item) => item.id === id);
      if (p) {
        p.sequence = newSeq + 1;
        p.updatedAt = new Date().toISOString();
      }
    });

    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_PERIOD_UPDATED',
      'TimetablePeriod',
      session.campusId || 'all_campus',
      'Reordered Periods',
      periodIdsInOrder,
      null,
      'Reordered periods sequence'
    );

    return this.periods;
  }

  // ==========================================
  // 3. BREAKS MANAGEMENT
  // ==========================================
  public getBreaks(
    organizationId: string,
    campusId: string,
    academicYearId?: string,
    includeArchived: boolean = false
  ): TimetableBreak[] {
    return this.breaks
      .filter(
        (b) =>
          b.organizationId === organizationId &&
          b.campusId === campusId &&
          (!academicYearId || b.academicYearId === academicYearId) &&
          (includeArchived || b.status !== 'archived')
      )
      .sort((a, b) => a.sequence - b.sequence);
  }

  public getBreakById(id: string): TimetableBreak | undefined {
    return this.breaks.find((b) => b.id === id);
  }

  public createBreak(
    payload: Omit<TimetableBreak, 'id' | 'createdAt' | 'updatedAt' | 'durationMinutes'>,
    session: UserSession
  ): TimetableBreak {
    const duration = this.calculateDurationMinutes(payload.startTime, payload.endTime);
    const newBreak: TimetableBreak = {
      ...payload,
      id: `brk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      durationMinutes: duration,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.breaks.push(newBreak);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_BREAK_CREATED',
      'TimetableBreak',
      newBreak.id,
      newBreak.name,
      newBreak,
      null,
      `Created break slot ${newBreak.name} (${newBreak.startTime} - ${newBreak.endTime})`
    );

    return newBreak;
  }

  public updateBreak(
    id: string,
    payload: Partial<TimetableBreak>,
    session: UserSession
  ): TimetableBreak {
    const idx = this.breaks.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error(`Break not found for ID ${id}`);

    const previous = { ...this.breaks[idx] };
    const startTime = payload.startTime || previous.startTime;
    const endTime = payload.endTime || previous.endTime;
    const durationMinutes = this.calculateDurationMinutes(startTime, endTime);

    const updated: TimetableBreak = {
      ...previous,
      ...payload,
      durationMinutes,
      updatedAt: new Date().toISOString(),
    };

    this.breaks[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_BREAK_UPDATED',
      'TimetableBreak',
      updated.id,
      updated.name,
      updated,
      previous,
      `Updated break ${updated.name}`
    );

    return updated;
  }

  public deleteBreak(id: string, session: UserSession): void {
    const idx = this.breaks.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error(`Break not found for ID ${id}`);
    const deleted = this.breaks[idx];

    this.breaks.splice(idx, 1);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_BREAK_DELETED',
      'TimetableBreak',
      deleted.id,
      deleted.name,
      null,
      deleted,
      `Deleted break slot ${deleted.name}`
    );
  }

  // ==========================================
  // 4. BELL SCHEDULE COMBINED TIMELINE GENERATOR
  // ==========================================
  public getCombinedBellSchedule(
    organizationId: string,
    campusId: string,
    academicYearId?: string,
    targetDay?: DayOfWeek
  ): BellScheduleItem[] {
    const periods = this.getPeriods(organizationId, campusId, academicYearId);
    const breaks = this.getBreaks(organizationId, campusId, academicYearId);

    const combined: BellScheduleItem[] = [];

    periods.forEach((p) => {
      if (!targetDay || p.daysOfWeek.includes(targetDay)) {
        combined.push({
          id: p.id,
          name: p.name,
          shortName: p.shortName,
          code: p.code,
          itemType: 'period',
          periodType: p.type,
          startTime: p.startTime,
          endTime: p.endTime,
          durationMinutes: p.durationMinutes,
          sequence: p.sequence,
          color: p.color,
          status: p.status,
          notes: p.description,
        });
      }
    });

    breaks.forEach((b) => {
      if (!targetDay || b.applicableDays.includes(targetDay)) {
        combined.push({
          id: b.id,
          name: b.name,
          shortName: b.shortName,
          code: b.code,
          itemType: 'break',
          periodType: 'break',
          startTime: b.startTime,
          endTime: b.endTime,
          durationMinutes: b.durationMinutes,
          sequence: b.sequence + 0.5, // intercalate
          color: '#f97316',
          status: b.status,
          notes: b.notes,
        });
      }
    });

    // Sort chronologically by startTime
    return combined.sort((a, b) => {
      const timeDiff = a.startTime.localeCompare(b.startTime);
      if (timeDiff !== 0) return timeDiff;
      return a.sequence - b.sequence;
    });
  }

  // ==========================================
  // 5. ROOMS, BUILDINGS & FLOORS MANAGEMENT
  // ==========================================
  public getRooms(
    organizationId: string,
    campusId?: string,
    filters?: {
      buildingId?: string;
      roomType?: RoomType;
      minCapacity?: number;
      feature?: RoomFeature;
      status?: string;
      searchQuery?: string;
    }
  ): RoomModel[] {
    return this.rooms.filter((rm) => {
      if (rm.organizationId !== organizationId) return false;
      if (campusId && rm.campusId !== campusId) return false;
      if (filters?.buildingId && rm.buildingId !== filters.buildingId) return false;
      if (filters?.roomType && rm.roomType !== filters.roomType) return false;
      if (filters?.minCapacity && rm.capacity < filters.minCapacity) return false;
      if (filters?.feature && !rm.features.includes(filters.feature)) return false;
      if (filters?.status && rm.status !== filters.status) return false;
      if (filters?.searchQuery) {
        const q = filters.searchQuery.toLowerCase();
        const matchesName = rm.name.toLowerCase().includes(q);
        const matchesCode = rm.code.toLowerCase().includes(q);
        const matchesBuilding = rm.building.toLowerCase().includes(q);
        const matchesNum = rm.roomNumber.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesBuilding && !matchesNum) return false;
      }
      return true;
    });
  }

  public getRoomById(id: string): RoomModel | undefined {
    return this.rooms.find((r) => r.id === id);
  }

  public createRoom(
    payload: Omit<RoomModel, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession
  ): RoomModel {
    const newRoom: RoomModel = {
      ...payload,
      id: `rm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.rooms.push(newRoom);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_ROOM_CREATED',
      'TimetableRoom',
      newRoom.id,
      newRoom.name,
      newRoom,
      null,
      `Created room ${newRoom.name} (${newRoom.building} - ${newRoom.roomNumber}, Cap: ${newRoom.capacity})`
    );

    return newRoom;
  }

  public updateRoom(
    id: string,
    payload: Partial<RoomModel>,
    session: UserSession
  ): RoomModel {
    const idx = this.rooms.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Room not found for ID ${id}`);

    const previous = { ...this.rooms[idx] };
    const updated: RoomModel = {
      ...previous,
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    this.rooms[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_ROOM_UPDATED',
      'TimetableRoom',
      updated.id,
      updated.name,
      updated,
      previous,
      `Updated room specifications for ${updated.name}`
    );

    return updated;
  }

  public archiveRoom(id: string, session: UserSession): RoomModel {
    return this.updateRoom(id, { status: 'maintenance' }, session);
  }

  public restoreRoom(id: string, session: UserSession): RoomModel {
    return this.updateRoom(id, { status: 'available' }, session);
  }

  public deleteRoom(id: string, session: UserSession): void {
    const idx = this.rooms.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Room not found for ID ${id}`);
    const deleted = this.rooms[idx];

    this.rooms.splice(idx, 1);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_ROOM_ARCHIVED',
      'TimetableRoom',
      deleted.id,
      deleted.name,
      null,
      deleted,
      `Deleted room ${deleted.name}`
    );
  }

  // Buildings & Floors
  public getBuildings(organizationId: string, campusId?: string): BuildingModel[] {
    return this.buildings.filter(
      (b) => b.organizationId === organizationId && (!campusId || b.campusId === campusId)
    );
  }

  public createBuilding(
    payload: Omit<BuildingModel, 'id'>,
    session: UserSession
  ): BuildingModel {
    const newBld: BuildingModel = {
      ...payload,
      id: `bld_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    this.buildings.push(newBld);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_ROOM_CREATED',
      'Building',
      newBld.id,
      newBld.name,
      newBld,
      null,
      `Added building structure ${newBld.name}`
    );

    return newBld;
  }

  public getFloors(organizationId: string, campusId?: string, buildingId?: string): FloorModel[] {
    return this.floors.filter(
      (f) =>
        f.organizationId === organizationId &&
        (!campusId || f.campusId === campusId) &&
        (!buildingId || f.buildingId === buildingId)
    );
  }

  public createFloor(
    payload: Omit<FloorModel, 'id'>,
    session: UserSession
  ): FloorModel {
    const newFlr: FloorModel = {
      ...payload,
      id: `flr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    this.floors.push(newFlr);
    this.saveToStorage();
    return newFlr;
  }

  // ==========================================
  // 6. SCHEDULING RULES MANAGEMENT
  // ==========================================
  public getRules(organizationId: string, campusId?: string): TimetableRuleModel[] {
    return this.rules.filter(
      (r) => r.organizationId === organizationId && (!campusId || !r.campusId || r.campusId === campusId)
    );
  }

  public updateRule(
    id: string,
    payload: Partial<TimetableRuleModel>,
    session: UserSession
  ): TimetableRuleModel {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Rule not found for ID ${id}`);

    const previous = { ...this.rules[idx] };
    const updated: TimetableRuleModel = {
      ...previous,
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    this.rules[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_RULE_UPDATED',
      'TimetableRule',
      updated.id,
      updated.name,
      updated,
      previous,
      `Modified scheduling rule: ${updated.name}`
    );

    return updated;
  }

  public toggleRuleSeverity(id: string, severity: 'error' | 'warning' | 'info', session: UserSession): TimetableRuleModel {
    return this.updateRule(id, { severity }, session);
  }

  // ==========================================
  // 7. TIMETABLE GLOBAL & CAMPUS SETTINGS
  // ==========================================
  public getSettings(organizationId: string, campusId: string): TimetableSettingsModel {
    const found = this.settings.find(
      (s) => s.organizationId === organizationId && s.campusId === campusId
    );
    if (found) return found;

    // Fallback default
    const fallback: TimetableSettingsModel = {
      id: `set_${campusId}`,
      organizationId,
      campusId,
      academicYearId: 'ay_2026_2027',
      defaultWorkingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      defaultSchoolStartTime: '08:00',
      defaultSchoolEndTime: '15:00',
      defaultPeriodDurationMinutes: 45,
      minimumPeriodDurationMinutes: 20,
      maximumPeriodDurationMinutes: 90,
      schedulingMode: 'standard',
      isRoomUsageRequired: true,
      enableTeacherConflictChecking: true,
      enableSectionConflictChecking: true,
      enableRoomConflictChecking: true,
      enableCapacityChecking: true,
      allowOverlappingPeriods: false,
      allowCrossCampusTeachers: true,
      maxConsecutiveTeachingPeriods: 3,
      maxDailyTeachingPeriodsPerTeacher: 6,
      bellChimeEnabled: true,
      updatedAt: new Date().toISOString(),
      updatedBy: 'system',
    };
    this.settings.push(fallback);
    this.saveToStorage();
    return fallback;
  }

  public updateSettings(
    organizationId: string,
    campusId: string,
    payload: Partial<TimetableSettingsModel>,
    session: UserSession
  ): TimetableSettingsModel {
    const current = this.getSettings(organizationId, campusId);
    const idx = this.settings.findIndex((s) => s.id === current.id);

    const updated: TimetableSettingsModel = {
      ...current,
      ...payload,
      updatedAt: new Date().toISOString(),
      updatedBy: session.userId,
    };

    if (idx !== -1) {
      this.settings[idx] = updated;
    } else {
      this.settings.push(updated);
    }
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_SETTINGS_UPDATED',
      'TimetableSettings',
      updated.id,
      `Timetable Settings (${campusId})`,
      updated,
      current,
      `Updated institutional timetable configuration parameters`
    );

    return updated;
  }

  // ==========================================
  // 8. BELL SCHEDULE TEMPLATES
  // ==========================================
  public getTemplates(
    organizationId: string,
    campusId: string,
    academicYearId?: string
  ): TimetableTemplate[] {
    return this.templates.filter(
      (t) =>
        t.organizationId === organizationId &&
        t.campusId === campusId &&
        (!academicYearId || t.academicYearId === academicYearId)
    );
  }

  public getTemplateById(id: string): TimetableTemplate | undefined {
    return this.templates.find((t) => t.id === id);
  }

  public createTemplate(
    payload: Omit<TimetableTemplate, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession
  ): TimetableTemplate {
    const newTmpl: TimetableTemplate = {
      ...payload,
      id: `tmpl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.templates.push(newTmpl);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_TEMPLATE_CREATED',
      'TimetableTemplate',
      newTmpl.id,
      newTmpl.name,
      newTmpl,
      null,
      `Created bell schedule template: ${newTmpl.name}`
    );

    return newTmpl;
  }

  public updateTemplate(
    id: string,
    payload: Partial<TimetableTemplate>,
    session: UserSession
  ): TimetableTemplate {
    const idx = this.templates.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error(`Template not found for ID ${id}`);

    const previous = { ...this.templates[idx] };
    const updated: TimetableTemplate = {
      ...previous,
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    this.templates[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_TEMPLATE_UPDATED',
      'TimetableTemplate',
      updated.id,
      updated.name,
      updated,
      previous,
      `Updated template ${updated.name}`
    );

    return updated;
  }

  public deleteTemplate(id: string, session: UserSession): void {
    const idx = this.templates.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error(`Template not found for ID ${id}`);
    const deleted = this.templates[idx];

    this.templates.splice(idx, 1);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_TEMPLATE_ARCHIVED',
      'TimetableTemplate',
      deleted.id,
      deleted.name,
      null,
      deleted,
      `Deleted template ${deleted.name}`
    );
  }

  // ==========================================
  // 9. TIMETABLE VERSIONS
  // ==========================================
  public getVersions(
    organizationId: string,
    campusId: string,
    academicYearId?: string
  ): TimetableVersionModel[] {
    return this.versions.filter(
      (v) =>
        v.organizationId === organizationId &&
        v.campusId === campusId &&
        (!academicYearId || v.academicYearId === academicYearId)
    );
  }

  public getVersionById(id: string): TimetableVersionModel | undefined {
    return this.versions.find((v) => v.id === id);
  }

  public createVersion(
    payload: Partial<TimetableVersionModel> & {
      organizationId: string;
      campusId: string;
      academicYearId: string;
      name: string;
    },
    session: UserSession
  ): TimetableVersionModel {
    const versionNum = payload.versionNumber || this.versions.length + 1;
    const newVer: TimetableVersionModel = {
      id: `ver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: payload.organizationId,
      campusId: payload.campusId,
      academicYearId: payload.academicYearId,
      name: payload.name,
      code: payload.code || `TT-${payload.academicYearId || '2026'}-V${versionNum}`,
      versionNumber: versionNum,
      status: payload.status || 'draft',
      effectiveFrom: payload.effectiveFrom || '2026-09-01',
      effectiveUntil: payload.effectiveUntil || payload.effectiveTo || '2027-01-31',
      effectiveTo: payload.effectiveTo || payload.effectiveUntil || '2027-01-31',
      academicTerm: payload.academicTerm || 'Term 1',
      description: payload.description || '',
      isLocked: payload.isLocked ?? false,
      totalPeriodsConfigured: payload.totalPeriodsConfigured || this.periods.length,
      totalRoomsAvailable: payload.totalRoomsAvailable || this.rooms.length,
      workingDaysCount: payload.workingDaysCount || this.workingDays.filter((w) => w.enabled).length,
      conflictCount: payload.conflictCount || this.conflicts.filter((c) => c.status === 'detected').length,
      hasBlockingErrors: payload.hasBlockingErrors || false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.versions.push(newVer);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_VERSION_CREATED',
      'TimetableVersion',
      newVer.id,
      newVer.name,
      newVer,
      null,
      `Created timetable version ${newVer.name} (v${newVer.versionNumber})`
    );

    return newVer;
  }

  public updateVersion(
    id: string,
    payload: Partial<TimetableVersionModel>,
    session: UserSession
  ): TimetableVersionModel {
    const idx = this.versions.findIndex((v) => v.id === id);
    if (idx === -1) throw new Error(`Version not found for ID ${id}`);

    const previous = { ...this.versions[idx] };
    const updated: TimetableVersionModel = {
      ...previous,
      ...payload,
      updatedAt: new Date().toISOString(),
    };

    this.versions[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_VERSION_UPDATED',
      'TimetableVersion',
      updated.id,
      updated.name,
      updated,
      previous,
      `Updated timetable version ${updated.name}`
    );

    return updated;
  }

  public publishVersion(id: string, session: UserSession): TimetableVersionModel {
    const version = this.getVersionById(id);
    if (!version) throw new Error(`Version not found for ID ${id}`);

    // If there are other active versions for the same campus and term, archive them
    this.versions.forEach((v) => {
      if (
        v.campusId === version.campusId &&
        v.academicYearId === version.academicYearId &&
        v.id !== id &&
        v.status === 'active'
      ) {
        v.status = 'archived';
        v.updatedAt = new Date().toISOString();
      }
    });

    return this.updateVersion(
      id,
      {
        status: 'active',
        publishedAt: new Date().toISOString(),
        publishedById: session.userId,
        publishedByName: session.fullName,
      },
      session
    );
  }

  public archiveVersion(id: string, session: UserSession): TimetableVersionModel {
    return this.updateVersion(id, { status: 'archived' }, session);
  }

  // ==========================================
  // 10. CONFLICT RESOLUTION CENTER
  // ==========================================
  public getConflicts(
    organizationId: string,
    campusId?: string,
    versionId?: string,
    statusFilter?: string
  ): TimetableConflictRecord[] {
    return this.conflicts.filter((c) => {
      if (c.organizationId !== organizationId) return false;
      if (campusId && c.campusId !== campusId) return false;
      if (versionId && c.versionId !== versionId) return false;
      if (statusFilter && statusFilter !== 'all' && c.status !== statusFilter) return false;
      return true;
    });
  }

  public resolveConflict(
    conflictId: string,
    resolutionNotes: string,
    session: UserSession
  ): TimetableConflictRecord {
    const idx = this.conflicts.findIndex((c) => c.id === conflictId);
    if (idx === -1) throw new Error(`Conflict record not found for ID ${conflictId}`);

    const previous = { ...this.conflicts[idx] };
    const updated: TimetableConflictRecord = {
      ...previous,
      status: 'resolved',
      resolvedAt: new Date().toISOString(),
      resolvedById: session.userId,
      resolvedByName: session.fullName,
      resolutionNotes,
    };

    this.conflicts[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_CONFLICT_RESOLVED',
      'TimetableConflict',
      updated.id,
      updated.conflictType,
      updated,
      previous,
      `Resolved timetable clash: ${updated.message}`
    );

    return updated;
  }

  public waiveConflict(
    conflictId: string,
    waiverReason: string,
    session: UserSession
  ): TimetableConflictRecord {
    const idx = this.conflicts.findIndex((c) => c.id === conflictId);
    if (idx === -1) throw new Error(`Conflict record not found for ID ${conflictId}`);

    const previous = { ...this.conflicts[idx] };
    const updated: TimetableConflictRecord = {
      ...previous,
      status: 'waived',
      resolvedAt: new Date().toISOString(),
      resolvedById: session.userId,
      resolvedByName: session.fullName,
      resolutionNotes: `Waiver Authorized: ${waiverReason}`,
    };

    this.conflicts[idx] = updated;
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_CONFLICT_WAIVED',
      'TimetableConflict',
      updated.id,
      updated.conflictType,
      updated,
      previous,
      `Waived timetable constraint warning: ${waiverReason}`
    );

    return updated;
  }

  public runConflictAudit(organizationId: string, campusId: string, session: UserSession): {
    totalAudited: number;
    conflictsFound: number;
    errorsCount: number;
    warningsCount: number;
    newConflicts: TimetableConflictRecord[];
  } {
    const rooms = this.getRooms(organizationId, campusId);
    const periods = this.getPeriods(organizationId, campusId);
    const workingDays = this.getWorkingDays(organizationId, campusId);

    const newIssues: TimetableConflictRecord[] = [];

    // Verify room capacities & equipment
    rooms.forEach((rm) => {
      if (rm.capacity <= 0) {
        newIssues.push({
          id: `cnf_gen_${Date.now()}_${rm.id}`,
          organizationId,
          campusId,
          academicYearId: 'ay_2026_2027',
          conflictType: 'INACTIVE_ROOM_USED',
          severity: 'error',
          entityType: 'room',
          entityId: rm.id,
          entityName: rm.name,
          message: `Room ${rm.name} has zero seating capacity configured.`,
          details: 'Physical room must seat at least 1 student to be eligible for class scheduling.',
          status: 'detected',
          detectedAt: new Date().toISOString(),
        });
      }
    });

    // Check periods timing overlaps
    for (let i = 0; i < periods.length - 1; i++) {
      const p1 = periods[i];
      const p2 = periods[i + 1];
      if (p1.endTime > p2.startTime) {
        newIssues.push({
          id: `cnf_ovl_${Date.now()}_${p1.id}`,
          organizationId,
          campusId,
          academicYearId: p1.academicYearId || 'ay_2026_2027',
          conflictType: 'SECTION_DOUBLE_BOOKING',
          severity: 'error',
          entityType: 'period',
          entityId: p1.id,
          entityName: `${p1.name} & ${p2.name}`,
          message: `Period overlap detected between ${p1.name} (${p1.endTime}) and ${p2.name} (${p2.startTime}).`,
          details: 'Sequential academic periods must not possess overlapping start/end timestamps.',
          status: 'detected',
          detectedAt: new Date().toISOString(),
        });
      }
    }

    // Check working days
    const activeWorkingDays = workingDays.filter((wd) => wd.enabled && wd.status === 'working');
    if (activeWorkingDays.length === 0) {
      newIssues.push({
        id: `cnf_wd_${Date.now()}`,
        organizationId,
        campusId,
        academicYearId: 'ay_2026_2027',
        conflictType: 'NON_WORKING_DAY_SCHEDULED',
        severity: 'error',
        entityType: 'rule',
        entityId: 'working_days_all',
        entityName: 'Campus Working Days Calendar',
        message: 'No active instructional working days are configured for this campus.',
        details: 'At least one working day (e.g. Monday-Friday) must be activated.',
        status: 'detected',
        detectedAt: new Date().toISOString(),
      });
    }

    // Append newly detected issues
    newIssues.forEach((issue) => {
      const exists = this.conflicts.some(
        (c) => c.entityId === issue.entityId && c.conflictType === issue.conflictType && c.status === 'detected'
      );
      if (!exists) {
        this.conflicts.unshift(issue);
      }
    });

    this.saveToStorage();

    const errorsCount = this.conflicts.filter((c) => c.status === 'detected' && c.severity === 'error').length;
    const warningsCount = this.conflicts.filter((c) => c.status === 'detected' && c.severity === 'warning').length;

    auditLogger.log(
      session,
      'TIMETABLE_CONFLICT_DETECTED',
      'TimetableConflict',
      campusId,
      'Automated Conflict Audit',
      { errorsCount, warningsCount, newCount: newIssues.length },
      null,
      `Ran comprehensive scheduling integrity audit (${newIssues.length} new items detected)`
    );

    return {
      totalAudited: rooms.length + periods.length + workingDays.length,
      conflictsFound: this.conflicts.filter((c) => c.status === 'detected').length,
      errorsCount,
      warningsCount,
      newConflicts: newIssues,
    };
  }

  // ==========================================
  // 11. TIMETABLE READINESS & METRICS
  // ==========================================
  public getTimetableReadinessScore(
    organizationId: string,
    campusId: string,
    academicYearId?: string
  ): TimetableReadinessScore {
    const workingDays = this.getWorkingDays(organizationId, campusId, academicYearId);
    const periods = this.getPeriods(organizationId, campusId, academicYearId);
    const breaks = this.getBreaks(organizationId, campusId, academicYearId);
    const rooms = this.getRooms(organizationId, campusId);
    const activeWorkingDays = workingDays.filter((w) => w.enabled && w.status === 'working');
    const conflicts = this.getConflicts(organizationId, campusId, undefined, 'detected');
    const unresolvedErrors = conflicts.filter((c) => c.severity === 'error').length;

    const workingDaysConfigured = activeWorkingDays.length >= 4;
    const periodsConfigured = periods.length >= 4;
    const breaksConfigured = breaks.length >= 1;
    const roomsConfigured = rooms.length >= 3;
    const rulesConfigured = this.rules.length >= 5;
    const zeroBlockingErrors = unresolvedErrors === 0;

    let score = 0;
    if (workingDaysConfigured) score += 20;
    if (periodsConfigured) score += 25;
    if (breaksConfigured) score += 15;
    if (roomsConfigured) score += 20;
    if (rulesConfigured) score += 10;
    if (zeroBlockingErrors) score += 10;

    const isReadyForAssignments =
      workingDaysConfigured &&
      periodsConfigured &&
      breaksConfigured &&
      roomsConfigured &&
      zeroBlockingErrors;

    const checklist = [
      {
        key: 'working_days',
        label: 'Working Days & Operating Hours',
        passed: workingDaysConfigured,
        details: `${activeWorkingDays.length} active instructional days configured`,
      },
      {
        key: 'periods',
        label: 'Bell Schedule Periods',
        passed: periodsConfigured,
        details: `${periods.length} academic periods defined with timing`,
      },
      {
        key: 'breaks',
        label: 'Recess & Lunch Breaks',
        passed: breaksConfigured,
        details: `${breaks.length} intermission break slots set`,
      },
      {
        key: 'rooms',
        label: 'Classrooms & Facilities Inventory',
        passed: roomsConfigured,
        details: `${rooms.length} rooms mapped with capacities and amenities`,
      },
      {
        key: 'rules',
        label: 'Scheduling Collision Rules',
        passed: rulesConfigured,
        details: `${this.rules.length} institutional rules active`,
      },
      {
        key: 'conflicts',
        label: 'Zero Blocking Clashes',
        passed: zeroBlockingErrors,
        details:
          unresolvedErrors === 0
            ? 'No critical scheduling conflicts detected'
            : `${unresolvedErrors} unresolved blocking error(s)`,
      },
    ];

    return {
      overallScore: score,
      isReadyForAssignments,
      workingDaysConfigured,
      periodsConfigured,
      breaksConfigured,
      roomsConfigured,
      rulesConfigured,
      zeroBlockingErrors,
      unresolvedErrorsCount: unresolvedErrors,
      checklist,
    };
  }

  public getTimetableMetrics(
    organizationId: string,
    campusId: string,
    academicYearId?: string
  ): TimetableMetrics {
    const workingDays = this.getWorkingDays(organizationId, campusId, academicYearId);
    const periods = this.getPeriods(organizationId, campusId, academicYearId);
    const breaks = this.getBreaks(organizationId, campusId, academicYearId);
    const rooms = this.getRooms(organizationId, campusId);
    const templates = this.getTemplates(organizationId, campusId, academicYearId);
    const versions = this.getVersions(organizationId, campusId, academicYearId);
    const conflicts = this.getConflicts(organizationId, campusId);

    const activeDays = workingDays.filter((w) => w.enabled && w.status === 'working');
    const activeRooms = rooms.filter((r) => r.status === 'available');
    const totalCap = rooms.reduce((acc, r) => acc + r.capacity, 0);

    const totalTeachingMinutesPerDay = periods
      .filter((p) => p.type === 'teaching')
      .reduce((acc, p) => acc + p.durationMinutes, 0);

    const totalWeeklySlots = activeDays.length * periods.length;

    const labsCount = rooms.filter((r) => r.roomType === 'laboratory' || r.roomType === 'computer_lab').length;
    const activeVersion = versions.find((v) => v.status === 'active');

    return {
      totalWorkingDays: activeDays.length,
      totalPeriods: periods.length,
      totalBreaks: breaks.length,
      totalRooms: rooms.length,
      availableRooms: activeRooms.length,
      totalSeatingCapacity: totalCap,
      totalTemplates: templates.length,
      activeVersionsCount: versions.filter((v) => v.status === 'active').length,
      unresolvedConflictsCount: conflicts.filter((c) => c.status === 'detected').length,
      blockingErrorsCount: conflicts.filter((c) => c.status === 'detected' && c.severity === 'error').length,
      warningsCount: conflicts.filter((c) => c.status === 'detected' && c.severity === 'warning').length,
      totalTeachingMinutesPerDay,
      totalWeeklyScheduleSlots: totalWeeklySlots,
      specializedLabsCount: labsCount,
      activeVersionName: activeVersion?.name || 'None Published',
    };
  }

  // ==========================================
  // 12. PHASE 10B: TIMETABLE SLOTS & ENGINE
  // ==========================================

  public getSlots(filter?: {
    organizationId?: string;
    campusId?: string;
    academicYearId?: string;
    timetableVersionId?: string;
    classId?: string;
    sectionId?: string;
    teacherId?: string;
    roomId?: string;
    dayOfWeek?: Weekday;
    periodId?: string;
    status?: string;
  }): TimetableSlotModel[] {
    return this.slots.filter((s) => {
      if (filter?.organizationId && s.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && s.campusId !== filter.campusId) return false;
      if (filter?.academicYearId && s.academicYearId !== filter.academicYearId) return false;
      if (filter?.timetableVersionId && s.timetableVersionId !== filter.timetableVersionId) return false;
      if (filter?.classId && s.classId !== filter.classId) return false;
      if (filter?.sectionId && s.sectionId !== filter.sectionId) return false;
      if (filter?.teacherId && s.teacherId !== filter.teacherId) return false;
      if (filter?.roomId && s.roomId !== filter.roomId) return false;
      if (filter?.dayOfWeek && s.dayOfWeek !== filter.dayOfWeek) return false;
      if (filter?.periodId && s.periodId !== filter.periodId) return false;
      if (filter?.status && s.status !== filter.status) return false;
      return true;
    });
  }

  public getSlotById(id: string): TimetableSlotModel | undefined {
    return this.slots.find((s) => s.id === id);
  }

  /**
   * Pre-check candidate slot for clashes and institutional constraint violations
   */
  public checkSlotConflicts(
    candidate: Partial<TimetableSlotModel>,
    excludeSlotId?: string
  ): TimetableConflictRecord[] {
    const issues: TimetableConflictRecord[] = [];
    if (!candidate.timetableVersionId || !candidate.dayOfWeek || !candidate.periodId) {
      return issues;
    }

    const versionId = candidate.timetableVersionId;
    const day = candidate.dayOfWeek;
    const periodId = candidate.periodId;
    const orgId = candidate.organizationId || 'org_the_great_garden';
    const campusId = candidate.campusId || 'campus_tgg_main';
    const ayId = candidate.academicYearId || 'ay_2026_2027';

    // 1. Inactive Working Day Check
    const workingDays = this.getWorkingDays(orgId, campusId, ayId);
    const dayConfig = workingDays.find((w) => w.dayOfWeek.toLowerCase() === day.toLowerCase());
    if (dayConfig && (!dayConfig.enabled || dayConfig.status !== 'working')) {
      issues.push({
        id: `cnf_slot_nw_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        organizationId: orgId,
        campusId,
        academicYearId: ayId,
        versionId,
        conflictType: 'NON_WORKING_DAY_SCHEDULED',
        severity: 'error',
        entityType: 'timetable_slot',
        entityId: excludeSlotId || 'new_slot',
        entityName: `${day} - Period ${periodId}`,
        context: {
          dayOfWeek: day as DayOfWeek,
          periodId,
        },
        message: `Instructional slot scheduled on non-working day (${day}).`,
        details: `Campus policy marks ${day} as a closed/recess day. Classes cannot be scheduled on non-working days.`,
        status: 'detected',
        detectedAt: new Date().toISOString(),
      });
    }

    // 2. Break Period Check (cannot schedule academic teaching in recess/break)
    const period = this.periods.find((p) => p.id === periodId);
    if (period && (period.type === 'break' || period.type === 'assembly')) {
      issues.push({
        id: `cnf_slot_brk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        organizationId: orgId,
        campusId,
        academicYearId: ayId,
        versionId,
        conflictType: 'BREAK_PERIOD_SCHEDULED',
        severity: 'error',
        entityType: 'period',
        entityId: period.id,
        entityName: period.name,
        context: {
          dayOfWeek: day as DayOfWeek,
          periodId,
        },
        message: `Cannot schedule instruction during break interval (${period.name}).`,
        details: `${period.name} (${period.startTime} - ${period.endTime}) is reserved for recess, meal, or transition.`,
        status: 'detected',
        detectedAt: new Date().toISOString(),
      });
    }

    // Other active slots in the same timetable version
    const otherSlots = this.slots.filter(
      (s) => s.timetableVersionId === versionId && s.id !== excludeSlotId
    );

    // 3. Teacher Double Booking Clash
    if (candidate.teacherId) {
      const teacherClash = otherSlots.find(
        (s) =>
          s.teacherId === candidate.teacherId &&
          s.dayOfWeek.toLowerCase() === day.toLowerCase() &&
          s.periodId === periodId
      );

      if (teacherClash) {
        issues.push({
          id: `cnf_tch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          organizationId: orgId,
          campusId,
          academicYearId: ayId,
          versionId,
          conflictType: 'TEACHER_DOUBLE_BOOKING',
          severity: 'error',
          entityType: 'teacher',
          entityId: candidate.teacherId,
          entityName: candidate.teacherName || teacherClash.teacherName || 'Faculty Member',
          context: {
            dayOfWeek: day as DayOfWeek,
            periodId,
          },
          message: `Faculty double-booking: ${candidate.teacherName || 'Teacher'} is already scheduled with ${teacherClash.className} ${teacherClash.sectionName} in ${teacherClash.roomName || 'Room'}.`,
          details: `Simultaneous teaching commitments on ${day} during ${period?.name || periodId}.`,
          status: 'detected',
          detectedAt: new Date().toISOString(),
        });
      }
    }

    // 4. Section Double Booking Clash
    if (candidate.sectionId) {
      const sectionClash = otherSlots.find(
        (s) =>
          s.sectionId === candidate.sectionId &&
          s.dayOfWeek.toLowerCase() === day.toLowerCase() &&
          s.periodId === periodId
      );

      if (sectionClash) {
        issues.push({
          id: `cnf_sec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          organizationId: orgId,
          campusId,
          academicYearId: ayId,
          versionId,
          conflictType: 'SECTION_DOUBLE_BOOKING',
          severity: 'error',
          entityType: 'section',
          entityId: candidate.sectionId,
          entityName: candidate.sectionName || sectionClash.sectionName || 'Section',
          context: {
            dayOfWeek: day as DayOfWeek,
            periodId,
          },
          message: `Section double-booking: ${candidate.sectionName || 'Section'} already has ${sectionClash.subjectName} scheduled with ${sectionClash.teacherName}.`,
          details: `A single section cannot attend two simultaneous lectures on ${day} during ${period?.name || periodId}.`,
          status: 'detected',
          detectedAt: new Date().toISOString(),
        });
      }
    }

    // 5. Room Double Booking Clash
    if (candidate.roomId) {
      const roomClash = otherSlots.find(
        (s) =>
          s.roomId === candidate.roomId &&
          s.dayOfWeek.toLowerCase() === day.toLowerCase() &&
          s.periodId === periodId
      );

      if (roomClash) {
        issues.push({
          id: `cnf_rm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          organizationId: orgId,
          campusId,
          academicYearId: ayId,
          versionId,
          conflictType: 'ROOM_DOUBLE_BOOKING',
          severity: 'error',
          entityType: 'room',
          entityId: candidate.roomId,
          entityName: candidate.roomName || roomClash.roomName || 'Physical Room',
          context: {
            dayOfWeek: day as DayOfWeek,
            periodId,
          },
          message: `Room occupancy collision: ${candidate.roomName || 'Room'} is already booked for ${roomClash.className} ${roomClash.sectionName} (${roomClash.subjectName}).`,
          details: `Facility collision detected on ${day} at period ${period?.name || periodId}.`,
          status: 'detected',
          detectedAt: new Date().toISOString(),
        });
      }
    }

    // 6. Room Capacity Violation
    if (candidate.roomId) {
      const room = this.rooms.find((r) => r.id === candidate.roomId);
      const studentCount = candidate.enrolledStudentsCount || 30;
      if (room && room.capacity > 0 && studentCount > room.capacity) {
        issues.push({
          id: `cnf_cap_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          organizationId: orgId,
          campusId,
          academicYearId: ayId,
          versionId,
          conflictType: 'ROOM_CAPACITY_EXCEEDED',
          severity: 'warning',
          entityType: 'room',
          entityId: candidate.roomId,
          entityName: room.name,
          context: {
            dayOfWeek: day as DayOfWeek,
            periodId,
          },
          message: `Class enrollment (${studentCount} students) exceeds room seating capacity (${room.capacity} seats).`,
          details: `Safety regulations recommend relocating ${candidate.className || 'class'} ${candidate.sectionName || ''} to a larger lecture hall.`,
          status: 'detected',
          detectedAt: new Date().toISOString(),
        });
      }

      // 7. Laboratory Requirement Mismatch
      if (candidate.isLabSession && room) {
        const isLab = room.roomType === 'laboratory' || room.roomType === 'computer_lab';
        if (!isLab) {
          issues.push({
            id: `cnf_lab_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            organizationId: orgId,
            campusId,
            academicYearId: ayId,
            versionId,
            conflictType: 'SUBJECT_ROOM_TYPE_MISMATCH',
            severity: 'warning',
            entityType: 'room',
            entityId: room.id,
            entityName: room.name,
            context: {
              dayOfWeek: day as DayOfWeek,
              periodId,
            },
            message: `Laboratory session assigned to non-lab room (${room.name}, type: ${room.roomType}).`,
            details: `Curriculum practical experiments require specialized laboratory equipment, ventilation, or chemical benches.`,
            status: 'detected',
            detectedAt: new Date().toISOString(),
          });
        }
      }
    }

    // 8. Teacher Daily Workload Check (Max daily periods)
    if (candidate.teacherId) {
      const settings = this.getSettings(orgId, campusId);
      const maxDaily = settings.maxDailyTeachingPeriodsPerTeacher || 6;
      const teacherDailySlots = otherSlots.filter(
        (s) =>
          s.teacherId === candidate.teacherId &&
          s.dayOfWeek.toLowerCase() === day.toLowerCase()
      );
      if (teacherDailySlots.length >= maxDaily) {
        issues.push({
          id: `cnf_max_daily_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          organizationId: orgId,
          campusId,
          academicYearId: ayId,
          versionId,
          conflictType: 'TEACHER_MAX_DAILY_EXCEEDED',
          severity: 'warning',
          entityType: 'teacher',
          entityId: candidate.teacherId,
          entityName: candidate.teacherName || 'Teacher',
          context: {
            dayOfWeek: day as DayOfWeek,
            periodId,
          },
          message: `Teacher ${candidate.teacherName || 'Faculty'} workload exceeds maximum daily periods (${maxDaily}).`,
          details: `Institutional workload policy caps faculty instructional assignments at ${maxDaily} periods per day.`,
          status: 'detected',
          detectedAt: new Date().toISOString(),
        });
      }

      // 9. Teacher Availability & Non-Working Day Restriction Check (Phase 10C)
      try {
        const storedProfiles = typeof localStorage !== 'undefined' ? localStorage.getItem('tgg_teacher_availability_profiles_v1') : null;
        if (storedProfiles) {
          const profiles = JSON.parse(storedProfiles);
          const profile = profiles.find((p: any) => p.teacherId === candidate.teacherId);
          if (profile) {
            // Check non-working day
            if (
              profile.workingDays &&
              Array.isArray(profile.workingDays) &&
              !profile.workingDays.some((w: string) => w.toLowerCase() === day.toLowerCase())
            ) {
              issues.push({
                id: `cnf_tch_nwd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                organizationId: orgId,
                campusId,
                academicYearId: ayId,
                versionId,
                conflictType: 'TEACHER_AVAILABILITY_CLASH',
                severity: 'error',
                entityType: 'teacher',
                entityId: candidate.teacherId,
                entityName: candidate.teacherName || profile.teacherName,
                context: {
                  dayOfWeek: day as DayOfWeek,
                  periodId,
                },
                message: `Teacher contracted non-working day: ${candidate.teacherName || profile.teacherName} is not on campus on ${day}.`,
                details: `Faculty availability profile restricts instruction to ${profile.workingDays.join(', ')}.`,
                status: 'detected',
                detectedAt: new Date().toISOString(),
              });
            }

            // Check unavailable periods
            if (profile.slots && Array.isArray(profile.slots)) {
              const unavail = profile.slots.find(
                (sp: any) =>
                  sp.dayOfWeek.toLowerCase() === day.toLowerCase() &&
                  sp.periodId === periodId &&
                  sp.preference === 'unavailable'
              );
              if (unavail) {
                issues.push({
                  id: `cnf_tch_unavail_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                  organizationId: orgId,
                  campusId,
                  academicYearId: ayId,
                  versionId,
                  conflictType: 'TEACHER_AVAILABILITY_CLASH',
                  severity: 'error',
                  entityType: 'teacher',
                  entityId: candidate.teacherId,
                  entityName: candidate.teacherName || profile.teacherName,
                  context: {
                    dayOfWeek: day as DayOfWeek,
                    periodId,
                  },
                  message: `Teacher unavailable during ${period?.name || periodId}: ${unavail.reason || 'Restricted in availability profile'}.`,
                  details: `${candidate.teacherName || profile.teacherName} has registered this period as UNAVAILABLE.`,
                  status: 'detected',
                  detectedAt: new Date().toISOString(),
                });
              }
            }
          }
        }
      } catch {
        // Continue if profile parsing fails
      }
    }

    return issues;
  }

  public createSlot(
    payload: CreateTimetableSlotPayload,
    session: UserSession
  ): { slot: TimetableSlotModel; conflicts: TimetableConflictRecord[] } {
    // 1. Resolve entity names and metadata if not provided
    const period = this.periods.find((p) => p.id === payload.periodId);
    const room = this.rooms.find((r) => r.id === payload.roomId);
    const classes = classSectionService.getClasses();
    const sections = classSectionService.getSections();
    const subjects = subjectService.getSubjects();
    const teacherRes = teacherService.getTeachers({ campusId: payload.campusId || 'all', page: 1, pageSize: 100 });
    const teachers = teacherRes.teachers;

    const targetClass = classes.find((c) => c.id === payload.classId);
    const targetSection = sections.find((s) => s.id === payload.sectionId);
    const targetSubject = subjects.find((sb) => sb.id === payload.subjectId);
    const targetTeacher = teachers.find((t) => t.id === payload.teacherId);

    const enrolledStudentsCount =
      payload.enrolledStudentsCount || targetSection?.enrolledCount || 30;

    const candidateSlot: Partial<TimetableSlotModel> = {
      ...payload,
      className: payload.className || targetClass?.name || 'Class',
      classCode: payload.classCode || targetClass?.code || '',
      sectionName: payload.sectionName || targetSection?.name || 'Section',
      sectionCode: payload.sectionCode || targetSection?.code || '',
      subjectName: payload.subjectName || targetSubject?.name || 'Subject',
      subjectCode: payload.subjectCode || targetSubject?.code || '',
      subjectColor: payload.subjectColor || payload.color || '#3b82f6',
      teacherName: payload.teacherName || (targetTeacher ? targetTeacher.fullName : 'Teacher'),
      teacherEmail: payload.teacherEmail || targetTeacher?.email || '',
      teacherAvatarUrl: payload.teacherAvatarUrl || targetTeacher?.avatarUrl,
      roomName: payload.roomName || room?.name || 'Room',
      roomNumber: payload.roomNumber || room?.roomNumber || '',
      periodName: payload.periodName || period?.name || 'Period',
      periodOrder: payload.periodOrder || period?.sequence || 1,
      startTime: payload.startTime || period?.startTime || '08:30',
      endTime: payload.endTime || period?.endTime || '09:20',
      durationMinutes: payload.durationMinutes || 45,
      effectiveFrom: payload.effectiveFrom || '2026-09-01',
      effectiveUntil: payload.effectiveUntil || '2027-06-30',
      enrolledStudentsCount,
    };

    // 2. Pre-check conflict collisions
    const conflicts = this.checkSlotConflicts(candidateSlot);

    // 3. Construct new slot model
    const newSlot: TimetableSlotModel = {
      id: `slt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId: payload.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      academicYearId: payload.academicYearId,
      termId: payload.termId || 'term_1_2026',
      timetableVersionId: payload.timetableVersionId,
      classId: payload.classId,
      className: candidateSlot.className!,
      classCode: candidateSlot.classCode,
      sectionId: payload.sectionId,
      sectionName: candidateSlot.sectionName!,
      sectionCode: candidateSlot.sectionCode,
      subjectId: payload.subjectId,
      subjectName: candidateSlot.subjectName!,
      subjectCode: candidateSlot.subjectCode!,
      subjectColor: candidateSlot.subjectColor,
      teacherId: payload.teacherId,
      teacherName: candidateSlot.teacherName!,
      teacherEmail: candidateSlot.teacherEmail,
      teacherAvatarUrl: candidateSlot.teacherAvatarUrl,
      roomId: payload.roomId,
      roomName: candidateSlot.roomName!,
      roomNumber: candidateSlot.roomNumber!,
      periodId: payload.periodId,
      periodName: candidateSlot.periodName,
      periodOrder: candidateSlot.periodOrder,
      periodSequence: candidateSlot.periodOrder,
      dayOfWeek: payload.dayOfWeek,
      startTime: candidateSlot.startTime,
      endTime: candidateSlot.endTime,
      durationMinutes: candidateSlot.durationMinutes,
      effectiveFrom: candidateSlot.effectiveFrom || '2026-09-01',
      effectiveUntil: candidateSlot.effectiveUntil || '2027-06-30',
      isLabSession: payload.isLabSession || false,
      isElective: payload.isElective || false,
      isCoTeaching: payload.isCoTeaching || false,
      notes: payload.notes || '',
      status: payload.status || 'draft',
      hasConflict: conflicts.length > 0,
      conflictSummary: conflicts.map((c) => c.message).join(' | '),
      enrolledStudentsCount,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session.userId,
    };

    this.slots.push(newSlot);

    // Save detected conflicts to institutional conflict center
    if (conflicts.length > 0) {
      this.conflicts.push(...conflicts);
    }

    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_SLOT_CREATED',
      'TimetableSlot',
      newSlot.id,
      `${newSlot.className} ${newSlot.sectionName} - ${newSlot.subjectName}`,
      newSlot,
      null,
      `Scheduled ${newSlot.subjectName} for ${newSlot.className} ${newSlot.sectionName} on ${newSlot.dayOfWeek} ${newSlot.periodName} with ${newSlot.teacherName} in ${newSlot.roomName}`
    );

    return { slot: newSlot, conflicts };
  }

  public updateSlot(
    id: string,
    payload: UpdateTimetableSlotPayload,
    session: UserSession
  ): { slot: TimetableSlotModel; conflicts: TimetableConflictRecord[] } {
    const idx = this.slots.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error(`Timetable slot not found for ID ${id}`);

    const previous = { ...this.slots[idx] };

    // Resolve changed entities
    const period = payload.periodId ? this.periods.find((p) => p.id === payload.periodId) : undefined;
    const room = payload.roomId ? this.rooms.find((r) => r.id === payload.roomId) : undefined;
    const teacherRes = payload.teacherId ? teacherService.getTeachers({ campusId: previous.campusId, page: 1, pageSize: 100 }) : null;
    const targetTeacher = payload.teacherId && teacherRes ? teacherRes.teachers.find((t) => t.id === payload.teacherId) : undefined;

    const merged: TimetableSlotModel = {
      ...previous,
      ...payload,
      periodName: period ? period.name : (payload.periodName || previous.periodName),
      startTime: period ? period.startTime : (payload.startTime || previous.startTime),
      endTime: period ? period.endTime : (payload.endTime || previous.endTime),
      durationMinutes: payload.durationMinutes || previous.durationMinutes,
      roomName: room ? room.name : (payload.roomName || previous.roomName),
      roomNumber: room ? room.roomNumber : (payload.roomNumber || previous.roomNumber),
      teacherName: targetTeacher ? targetTeacher.fullName : (payload.teacherName || previous.teacherName),
      teacherEmail: targetTeacher ? targetTeacher.email : (payload.teacherEmail || previous.teacherEmail),
      updatedAt: new Date().toISOString(),
    };

    const conflicts = this.checkSlotConflicts(merged, id);
    merged.hasConflict = conflicts.length > 0;
    merged.conflictSummary = conflicts.map((c) => c.message).join(' | ');

    this.slots[idx] = merged;

    if (conflicts.length > 0) {
      this.conflicts.push(...conflicts);
    }

    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_SLOT_UPDATED',
      'TimetableSlot',
      merged.id,
      `${merged.className} ${merged.sectionName} - ${merged.subjectName}`,
      merged,
      previous,
      `Updated slot for ${merged.subjectName} on ${merged.dayOfWeek} ${merged.periodName}`
    );

    return { slot: merged, conflicts };
  }

  public deleteSlot(id: string, session: UserSession): void {
    const idx = this.slots.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error(`Timetable slot not found for ID ${id}`);

    const deleted = this.slots[idx];
    this.slots.splice(idx, 1);
    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_SLOT_DELETED',
      'TimetableSlot',
      deleted.id,
      `${deleted.className} ${deleted.sectionName} - ${deleted.subjectName}`,
      null,
      deleted,
      `Removed timetable slot ${deleted.subjectName} from ${deleted.dayOfWeek} ${deleted.periodName}`
    );
  }

  public moveSlot(
    payload: MoveTimetableSlotPayload,
    session: UserSession
  ): { slot: TimetableSlotModel; conflicts: TimetableConflictRecord[] } {
    const slot = this.getSlotById(payload.slotId);
    if (!slot) throw new Error(`Timetable slot not found for ID ${payload.slotId}`);

    return this.updateSlot(
      payload.slotId,
      {
        dayOfWeek: payload.targetDayOfWeek,
        periodId: payload.targetPeriodId,
        roomId: payload.targetRoomId || slot.roomId,
      },
      session
    );
  }

  public duplicateSlot(
    payload: DuplicateTimetableSlotPayload,
    session: UserSession
  ): { slot: TimetableSlotModel; conflicts: TimetableConflictRecord[] } {
    const sourceSlot = this.getSlotById(payload.sourceSlotId);
    if (!sourceSlot) throw new Error(`Source slot not found for ID ${payload.sourceSlotId}`);

    return this.createSlot(
      {
        organizationId: sourceSlot.organizationId,
        campusId: sourceSlot.campusId,
        academicYearId: sourceSlot.academicYearId,
        termId: sourceSlot.termId,
        timetableVersionId: sourceSlot.timetableVersionId,
        classId: sourceSlot.classId,
        className: sourceSlot.className,
        classCode: sourceSlot.classCode,
        sectionId: sourceSlot.sectionId,
        sectionName: sourceSlot.sectionName,
        sectionCode: sourceSlot.sectionCode,
        subjectId: sourceSlot.subjectId,
        subjectName: sourceSlot.subjectName,
        subjectCode: sourceSlot.subjectCode,
        subjectColor: sourceSlot.subjectColor,
        teacherId: sourceSlot.teacherId,
        teacherName: sourceSlot.teacherName,
        teacherEmail: sourceSlot.teacherEmail,
        roomId: payload.targetRoomId || sourceSlot.roomId,
        roomName: sourceSlot.roomName,
        roomNumber: sourceSlot.roomNumber,
        periodId: payload.targetPeriodId,
        dayOfWeek: payload.targetDayOfWeek,
        isLabSession: sourceSlot.isLabSession,
        isElective: sourceSlot.isElective,
        isCoTeaching: sourceSlot.isCoTeaching,
        enrolledStudentsCount: sourceSlot.enrolledStudentsCount,
        notes: `Duplicated from ${sourceSlot.dayOfWeek} ${sourceSlot.periodName}`,
        status: 'draft',
      },
      session
    );
  }

  public copyDay(
    payload: CopyDayTimetablePayload,
    session: UserSession
  ): { copiedCount: number; conflicts: TimetableConflictRecord[] } {
    const sourceSlots = this.slots.filter(
      (s) =>
        s.timetableVersionId === payload.timetableVersionId &&
        s.classId === payload.classId &&
        s.sectionId === payload.sectionId &&
        s.dayOfWeek.toLowerCase() === payload.sourceDay.toLowerCase()
    );

    if (sourceSlots.length === 0) {
      throw new Error(`No slots found for ${payload.sourceDay} in this section timetable.`);
    }

    if (payload.overwriteExisting) {
      // Remove existing slots on targetDay
      this.slots = this.slots.filter(
        (s) =>
          !(
            s.timetableVersionId === payload.timetableVersionId &&
            s.classId === payload.classId &&
            s.sectionId === payload.sectionId &&
            s.dayOfWeek.toLowerCase() === payload.targetDay.toLowerCase()
          )
      );
    }

    let copiedCount = 0;
    const allConflicts: TimetableConflictRecord[] = [];

    sourceSlots.forEach((slot) => {
      const res = this.createSlot(
        {
          organizationId: slot.organizationId,
          campusId: slot.campusId,
          academicYearId: slot.academicYearId,
          termId: slot.termId,
          timetableVersionId: slot.timetableVersionId,
          classId: slot.classId,
          className: slot.className,
          classCode: slot.classCode,
          sectionId: slot.sectionId,
          sectionName: slot.sectionName,
          sectionCode: slot.sectionCode,
          subjectId: slot.subjectId,
          subjectName: slot.subjectName,
          subjectCode: slot.subjectCode,
          subjectColor: slot.subjectColor,
          teacherId: slot.teacherId,
          teacherName: slot.teacherName,
          teacherEmail: slot.teacherEmail,
          roomId: slot.roomId,
          roomName: slot.roomName,
          roomNumber: slot.roomNumber,
          periodId: slot.periodId,
          dayOfWeek: payload.targetDay,
          isLabSession: slot.isLabSession,
          isElective: slot.isElective,
          isCoTeaching: slot.isCoTeaching,
          enrolledStudentsCount: slot.enrolledStudentsCount,
          notes: `Copied from ${payload.sourceDay}`,
          status: 'draft',
        },
        session
      );
      copiedCount++;
      if (res.conflicts.length > 0) {
        allConflicts.push(...res.conflicts);
      }
    });

    auditLogger.log(
      session,
      'TIMETABLE_DAY_COPIED',
      'TimetableDay',
      `${payload.classId}_${payload.sectionId}_${payload.targetDay}`,
      `${payload.sourceDay} -> ${payload.targetDay}`,
      { sourceDay: payload.sourceDay, targetDay: payload.targetDay, copiedCount },
      null,
      `Copied ${copiedCount} schedule slots from ${payload.sourceDay} to ${payload.targetDay}`
    );

    return { copiedCount, conflicts: allConflicts };
  }

  public copySectionTimetable(
    payload: CopySectionTimetablePayload,
    session: UserSession
  ): { copiedCount: number; conflicts: TimetableConflictRecord[] } {
    const sourceSlots = this.slots.filter(
      (s) =>
        s.timetableVersionId === payload.timetableVersionId &&
        s.sectionId === payload.sourceSectionId
    );

    if (sourceSlots.length === 0) {
      throw new Error(`Source section has no scheduled timetable slots to replicate.`);
    }

    const sections = classSectionService.getSections();
    const targetSec = sections.find((s) => s.id === payload.targetSectionId);
    if (!targetSec) throw new Error(`Target section not found.`);

    if (payload.overwriteExisting) {
      this.slots = this.slots.filter(
        (s) =>
          !(
            s.timetableVersionId === payload.timetableVersionId &&
            s.sectionId === payload.targetSectionId
          )
      );
    }

    let copiedCount = 0;
    const allConflicts: TimetableConflictRecord[] = [];

    sourceSlots.forEach((slot) => {
      const res = this.createSlot(
        {
          organizationId: slot.organizationId,
          campusId: slot.campusId,
          academicYearId: slot.academicYearId,
          termId: slot.termId,
          timetableVersionId: slot.timetableVersionId,
          classId: targetSec.classId,
          className: targetSec.className || slot.className,
          sectionId: targetSec.id,
          sectionName: targetSec.name,
          sectionCode: targetSec.code,
          subjectId: slot.subjectId,
          subjectName: slot.subjectName,
          subjectCode: slot.subjectCode,
          subjectColor: slot.subjectColor,
          teacherId: slot.teacherId,
          teacherName: slot.teacherName,
          teacherEmail: slot.teacherEmail,
          roomId: slot.roomId,
          roomName: slot.roomName,
          roomNumber: slot.roomNumber,
          periodId: slot.periodId,
          dayOfWeek: slot.dayOfWeek,
          isLabSession: slot.isLabSession,
          isElective: slot.isElective,
          isCoTeaching: slot.isCoTeaching,
          enrolledStudentsCount: targetSec.enrolledCount || slot.enrolledStudentsCount,
          notes: `Replicated from section ${slot.sectionName}`,
          status: 'draft',
        },
        session
      );
      copiedCount++;
      if (res.conflicts.length > 0) {
        allConflicts.push(...res.conflicts);
      }
    });

    auditLogger.log(
      session,
      'TIMETABLE_SECTION_COPIED',
      'TimetableSection',
      payload.targetSectionId,
      targetSec.name,
      { sourceSectionId: payload.sourceSectionId, targetSectionId: payload.targetSectionId, copiedCount },
      null,
      `Cloned ${copiedCount} timetable slots from source section to ${targetSec.name}`
    );

    return { copiedCount, conflicts: allConflicts };
  }

  public bulkSchedule(
    payload: BulkScheduleSlotPayload,
    session: UserSession
  ): { scheduledSlots: TimetableSlotModel[]; conflicts: TimetableConflictRecord[] } {
    const scheduledSlots: TimetableSlotModel[] = [];
    const allConflicts: TimetableConflictRecord[] = [];

    payload.slotTargets.forEach((target) => {
      const res = this.createSlot(
        {
          organizationId: payload.organizationId,
          campusId: payload.campusId,
          academicYearId: payload.academicYearId,
          termId: payload.termId,
          timetableVersionId: payload.timetableVersionId,
          classId: payload.classId,
          sectionId: payload.sectionId,
          subjectId: payload.subjectId,
          teacherId: payload.teacherId,
          roomId: payload.roomId,
          periodId: target.periodId,
          dayOfWeek: target.dayOfWeek,
          isLabSession: payload.isLabSession,
          isElective: payload.isElective,
          status: 'draft',
        },
        session
      );
      scheduledSlots.push(res.slot);
      if (res.conflicts.length > 0) {
        allConflicts.push(...res.conflicts);
      }
    });

    return { scheduledSlots, conflicts: allConflicts };
  }

  // ==========================================
  // 13. SUBJECT COVERAGE & CURRICULUM SYNC
  // ==========================================

  public getSubjectCoverage(
    campusId: string,
    academicYearId: string,
    versionId: string,
    classId: string,
    sectionId: string
  ): SectionTimetableCompleteness {
    // 1. Get Teacher-Subject Assignments from Phase 7C
    const assignments = academicAssignmentService.getAssignments({
      campusId,
      academicYearId,
      classId,
      sectionId,
    });

    // 2. Get active scheduled slots for this section and version
    const sectionSlots = this.slots.filter(
      (s) =>
        s.timetableVersionId === versionId &&
        s.classId === classId &&
        s.sectionId === sectionId
    );

    const classes = classSectionService.getClasses();
    const sections = classSectionService.getSections();
    const currentClass = classes.find((c) => c.id === classId);
    const currentSection = sections.find((s) => s.id === sectionId);

    const subjectItems: SubjectCoverageItem[] = [];
    let totalTarget = 0;
    let totalScheduled = 0;

    assignments.forEach((asg) => {
      const scheduledCount = sectionSlots.filter((s) => s.subjectId === asg.subjectId).length;
      const target = asg.weeklyPeriods || 5;

      totalTarget += target;
      totalScheduled += scheduledCount;

      let status: 'complete' | 'under_scheduled' | 'over_scheduled' | 'not_scheduled' = 'not_scheduled';
      if (scheduledCount === 0) {
        status = 'not_scheduled';
      } else if (scheduledCount === target) {
        status = 'complete';
      } else if (scheduledCount < target) {
        status = 'under_scheduled';
      } else {
        status = 'over_scheduled';
      }

      subjectItems.push({
        subjectId: asg.subjectId,
        subjectName: asg.subjectName,
        subjectCode: asg.subjectCode,
        subjectColor: '#3b82f6',
        assignedTeacherId: asg.teacherId,
        assignedTeacherName: asg.teacherName,
        weeklyPeriodsRequired: target,
        weeklyPeriodsScheduled: scheduledCount,
        variance: scheduledCount - target,
        status,
      });
    });

    const completionPercentage =
      totalTarget > 0 ? Math.min(100, Math.round((totalScheduled / totalTarget) * 100)) : 0;

    return {
      classId,
      className: currentClass?.name || 'Class',
      sectionId,
      sectionName: currentSection?.name || 'Section',
      totalWeeklyPeriodsRequired: totalTarget,
      totalWeeklyPeriodsScheduled: totalScheduled,
      completionPercentage,
      isFullyScheduled: totalScheduled >= totalTarget && totalTarget > 0,
      subjectCoverage: subjectItems,
    };
  }

  // ==========================================
  // 14. TEACHER WORKLOAD & ROOM UTILIZATION
  // ==========================================

  public getTeacherWorkload(
    campusId: string,
    academicYearId: string,
    versionId: string
  ): TeacherTimetableWorkload[] {
    const teachersResponse = teacherService.getTeachers({ campusId: campusId || 'all', page: 1, pageSize: 100 });
    const teachers = teachersResponse.teachers;
    const versionSlots = this.slots.filter(
      (s) => s.campusId === campusId && s.timetableVersionId === versionId
    );

    const weekdays: Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

    return teachers.map((teacher) => {
      const teacherSlots = versionSlots.filter((s) => s.teacherId === teacher.id);
      const dayBreakdown: Record<Weekday, number> = {
        monday: 0,
        tuesday: 0,
        wednesday: 0,
        thursday: 0,
        friday: 0,
        saturday: 0,
        sunday: 0,
      };

      weekdays.forEach((day) => {
        dayBreakdown[day] = teacherSlots.filter((s) => s.dayOfWeek.toLowerCase() === day.toLowerCase()).length;
      });

      const totalPeriods = teacherSlots.length;
      const maxLimit = 24; // Standard institutional capacity
      const excess = Math.max(0, totalPeriods - maxLimit);

      // Distinct sections assigned
      const assignedSectionsMap = new Map<string, { sectionId: string; sectionName: string; className: string; subjectName: string; periods: number }>();
      teacherSlots.forEach((s) => {
        const key = `${s.sectionId}_${s.subjectId}`;
        const existing = assignedSectionsMap.get(key);
        if (existing) {
          existing.periods += 1;
        } else {
          assignedSectionsMap.set(key, {
            sectionId: s.sectionId,
            sectionName: s.sectionName,
            className: s.className,
            subjectName: s.subjectName,
            periods: 1,
          });
        }
      });

      return {
        teacherId: teacher.id,
        teacherName: teacher.fullName,
        teacherCode: teacher.employeeId,
        weeklyPeriodsAssigned: totalPeriods,
        maxWeeklyPeriodsLimit: maxLimit,
        dailyDistribution: dayBreakdown,
        assignedSections: Array.from(assignedSectionsMap.values()),
        status: excess > 0 ? 'exceeded' : totalPeriods >= maxLimit - 2 ? 'near_limit' : 'normal',
        excessPeriods: excess,
        consecutiveViolationsCount: 0,
      };
    });
  }

  public getRoomUsage(
    campusId: string,
    academicYearId: string,
    versionId: string
  ): RoomTimetableUsage[] {
    const rooms = this.getRooms('org_the_great_garden', campusId);
    const versionSlots = this.slots.filter(
      (s) => s.campusId === campusId && s.timetableVersionId === versionId
    );
    const totalWeeklySlots = 35; // 7 periods * 5 days

    return rooms.map((room) => {
      const roomSlots = versionSlots.filter((s) => s.roomId === room.id);
      const totalBooked = roomSlots.length;
      const utilization = Math.round((totalBooked / totalWeeklySlots) * 100);

      const conflicts = this.conflicts.filter(
        (c) => c.entityId === room.id && c.status === 'detected'
      );

      return {
        roomId: room.id,
        roomName: room.name,
        roomNumber: room.roomNumber,
        building: room.building,
        floor: room.floor,
        roomType: room.roomType,
        capacity: room.capacity,
        weeklyPeriodsBooked: totalBooked,
        totalWeeklyBookedPeriods: totalBooked,
        totalAvailablePeriods: totalWeeklySlots,
        utilizationPercentage: utilization,
        hasClash: conflicts.length > 0,
        conflictCount: conflicts.length,
      };
    });
  }

  // ==========================================
  // 15. VALIDATION REPORT & PUBLISHING GATES
  // ==========================================

  public validateTimetableVersion(versionId: string): TimetableValidationReport {
    const versionSlots = this.slots.filter((s) => s.timetableVersionId === versionId);
    const allErrors: TimetableConflictRecord[] = [];
    const allWarnings: TimetableConflictRecord[] = [];
    const allInfo: TimetableConflictRecord[] = [];

    // Scan all slots for conflicts
    versionSlots.forEach((slot) => {
      const clashes = this.checkSlotConflicts(slot, slot.id);
      clashes.forEach((c) => {
        if (c.severity === 'error') {
          if (!allErrors.some((e) => e.message === c.message && e.context?.dayOfWeek === c.context?.dayOfWeek && e.context?.periodId === c.context?.periodId)) {
            allErrors.push(c);
          }
        } else if (c.severity === 'warning') {
          if (!allWarnings.some((w) => w.message === c.message && w.context?.dayOfWeek === c.context?.dayOfWeek && w.context?.periodId === c.context?.periodId)) {
            allWarnings.push(c);
          }
        } else {
          allInfo.push(c);
        }
      });
    });

    const canPublish = allErrors.length === 0;

    return {
      versionId,
      canPublish,
      scannedAt: new Date().toISOString(),
      totalSlotsScanned: versionSlots.length,
      totalErrors: allErrors.length,
      totalWarnings: allWarnings.length,
      totalInfo: allInfo.length,
      errors: allErrors,
      warnings: allWarnings,
      info: allInfo,
    };
  }

  public compareVersions(
    baseVersionId: string,
    targetVersionId: string
  ): TimetableVersionDiff {
    const baseSlots = this.slots.filter((s) => s.timetableVersionId === baseVersionId);
    const targetSlots = this.slots.filter((s) => s.timetableVersionId === targetVersionId);

    const baseVer = this.getVersionById(baseVersionId);
    const targetVer = this.getVersionById(targetVersionId);

    const added: TimetableSlotModel[] = [];
    const removed: TimetableSlotModel[] = [];
    const modified: Array<{
      originalSlot: TimetableSlotModel;
      updatedSlot: TimetableSlotModel;
      changes: string[];
    }> = [];

    // Detect removed & modified
    baseSlots.forEach((base) => {
      const match = targetSlots.find(
        (t) =>
          t.sectionId === base.sectionId &&
          t.dayOfWeek === base.dayOfWeek &&
          t.periodId === base.periodId
      );

      if (!match) {
        removed.push(base);
      } else {
        const changes: string[] = [];
        if (match.subjectId !== base.subjectId) {
          changes.push(`Subject changed: ${base.subjectName} -> ${match.subjectName}`);
        }
        if (match.teacherId !== base.teacherId) {
          changes.push(`Teacher changed: ${base.teacherName} -> ${match.teacherName}`);
        }
        if (match.roomId !== base.roomId) {
          changes.push(`Room changed: ${base.roomName} -> ${match.roomName}`);
        }
        if (changes.length > 0) {
          modified.push({ originalSlot: base, updatedSlot: match, changes });
        }
      }
    });

    // Detect added
    targetSlots.forEach((target) => {
      const match = baseSlots.find(
        (b) =>
          b.sectionId === target.sectionId &&
          b.dayOfWeek === target.dayOfWeek &&
          b.periodId === target.periodId
      );
      if (!match) {
        added.push(target);
      }
    });

    const diffItems: TimetableSlotDiffItem[] = [
      ...added.map((s) => ({
        slotId: s.id,
        dayOfWeek: s.dayOfWeek,
        periodName: s.periodName || 'Period',
        className: s.className,
        sectionName: s.sectionName,
        subjectName: s.subjectName,
        type: 'added' as const,
        changeDescription: `Added ${s.subjectName} in ${s.className} ${s.sectionName}`,
      })),
      ...removed.map((s) => ({
        slotId: s.id,
        dayOfWeek: s.dayOfWeek,
        periodName: s.periodName || 'Period',
        className: s.className,
        sectionName: s.sectionName,
        subjectName: s.subjectName,
        type: 'removed' as const,
        changeDescription: `Removed ${s.subjectName} in ${s.className} ${s.sectionName}`,
      })),
      ...modified.map((m) => ({
        slotId: m.updatedSlot.id,
        dayOfWeek: m.updatedSlot.dayOfWeek,
        periodName: m.updatedSlot.periodName || 'Period',
        className: m.updatedSlot.className,
        sectionName: m.updatedSlot.sectionName,
        subjectName: m.updatedSlot.subjectName,
        type: 'modified' as const,
        changeDescription: m.changes.join('; '),
      })),
    ];

    return {
      baseVersionId,
      baseVersionName: baseVer?.name || 'Base Version',
      targetVersionId,
      targetVersionName: targetVer?.name || 'Target Version',
      addedSlots: added,
      removedSlots: removed,
      modifiedSlots: modified.map((m) => ({
        previous: m.originalSlot,
        updated: m.updatedSlot,
        diff: m.changes,
      })),
      totalChanges: added.length + removed.length + modified.length,
      addedCount: added.length,
      removedCount: removed.length,
      modifiedCount: modified.length,
      diffItems,
    };
  }

  public publishVersionWithGate(
    payload: PublishTimetableVersionPayload,
    session: UserSession
  ): {
    success: boolean;
    version?: TimetableVersionModel;
    validationReport: TimetableValidationReport;
  } {
    const report = this.validateTimetableVersion(payload.versionId);
    if (!report.canPublish) {
      return { success: false, validationReport: report };
    }

    const version = this.getVersionById(payload.versionId);
    if (!version) throw new Error(`Version not found.`);

    // Archive previously active versions
    this.versions.forEach((v) => {
      if (
        v.campusId === version.campusId &&
        v.academicYearId === version.academicYearId &&
        v.id !== payload.versionId &&
        v.status === 'active'
      ) {
        v.status = 'archived';
        v.updatedAt = new Date().toISOString();
      }
    });

    // Activate this version and set all its slots to active
    version.status = 'active';
    version.publishedAt = new Date().toISOString();
    version.publishedById = session.userId;
    version.publishedByName = session.fullName;
    version.effectiveFrom = payload.effectiveFrom || version.effectiveFrom;
    version.effectiveUntil = payload.effectiveUntil || version.effectiveUntil;
    version.updatedAt = new Date().toISOString();

    // Mark slots as active
    this.slots.forEach((s) => {
      if (s.timetableVersionId === payload.versionId) {
        s.status = 'active';
      }
    });

    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_VERSION_PUBLISHED',
      'TimetableVersion',
      version.id,
      version.name,
      version,
      null,
      `Published official timetable schedule: ${version.name} (Effective: ${version.effectiveFrom} to ${version.effectiveUntil})`
    );

    return { success: true, version, validationReport: report };
  }

  public rollbackVersion(
    payload: RollbackTimetableVersionPayload,
    session: UserSession
  ): TimetableVersionModel {
    const targetVersion = this.getVersionById(payload.targetVersionId);
    if (!targetVersion) throw new Error(`Target rollback version not found.`);

    // Deactivate current active version
    this.versions.forEach((v) => {
      if (
        v.campusId === targetVersion.campusId &&
        v.academicYearId === targetVersion.academicYearId &&
        v.status === 'active'
      ) {
        v.status = 'archived';
        v.updatedAt = new Date().toISOString();
      }
    });

    targetVersion.status = 'active';
    targetVersion.updatedAt = new Date().toISOString();

    // Activate slots of targetVersion
    this.slots.forEach((s) => {
      if (s.timetableVersionId === targetVersion.id) {
        s.status = 'active';
      }
    });

    this.saveToStorage();

    auditLogger.log(
      session,
      'TIMETABLE_VERSION_ROLLED_BACK',
      'TimetableVersion',
      targetVersion.id,
      targetVersion.name,
      targetVersion,
      null,
      `Rollback authorized: Reinstated ${targetVersion.name}. Reason: ${payload.reason}`
    );

    return targetVersion;
  }
}

export const timetableService = new TimetableService();

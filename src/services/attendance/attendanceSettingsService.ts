/**
 * The Great Garden School OS - Attendance Settings Service (Phase 8A)
 * Manages tenant-wide and campus-specific attendance calculation rules,
 * late thresholds, auto-locking intervals, and parent/student visibility.
 */

import { AttendanceSettings } from '../../types/attendance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_ATTENDANCE_SETTINGS } from '../../db/attendanceSeeds';

const STORAGE_KEY = 'tgg_attendance_settings_v1';

export class AttendanceSettingsService {
  private static instance: AttendanceSettingsService;
  private settingsMap: Record<string, AttendanceSettings> = {};
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AttendanceSettingsService {
    if (!AttendanceSettingsService.instance) {
      AttendanceSettingsService.instance = new AttendanceSettingsService();
    }
    return AttendanceSettingsService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.settingsMap = JSON.parse(stored);
      } else {
        this.settingsMap = {
          default: { ...SEED_ATTENDANCE_SETTINGS },
          campus_tgg_main: { ...SEED_ATTENDANCE_SETTINGS, id: 'att_settings_main', campusId: 'campus_tgg_main' },
          campus_tgg_junior: { ...SEED_ATTENDANCE_SETTINGS, id: 'att_settings_junior', campusId: 'campus_tgg_junior' },
        };
      }
    } catch {
      this.settingsMap = {
        default: { ...SEED_ATTENDANCE_SETTINGS },
      };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settingsMap));
    } catch (err) {
      console.warn('Failed to persist attendance settings:', err);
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

  public getSettings(campusId?: string, organizationId?: string): AttendanceSettings {
    if (campusId && this.settingsMap[campusId]) {
      return this.settingsMap[campusId];
    }
    if (organizationId && this.settingsMap[organizationId]) {
      return this.settingsMap[organizationId];
    }
    return this.settingsMap['default'] || { ...SEED_ATTENDANCE_SETTINGS };
  }

  public updateSettings(
    payload: Partial<AttendanceSettings>,
    campusId?: string,
    session?: UserSession | null
  ): AttendanceSettings {
    const key = campusId || 'default';
    const current = this.getSettings(campusId, session?.organizationId);
    const updated: AttendanceSettings = {
      ...current,
      ...payload,
      campusId: campusId !== 'all' ? campusId : undefined,
      organizationId: session?.organizationId || current.organizationId,
      updatedAt: new Date().toISOString(),
      updatedBy: session?.userId || 'usr_admin',
    };

    this.settingsMap[key] = updated;
    this.saveToStorage();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: campusId && campusId !== 'all' ? campusId : undefined,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ATTENDANCE_SETTINGS_UPDATED',
      entityType: 'AttendanceSettings',
      entityId: updated.id,
      entityName: `Attendance Settings (${campusId || 'Default'})`,
      changesSummary: 'Updated institutional attendance calculation rules and thresholds.',
      status: 'SUCCESS',
    });

    return updated;
  }
}

export const attendanceSettingsService = AttendanceSettingsService.getInstance();

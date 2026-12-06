/**
 * The Great Garden School OS - Institutional Academic Settings Service (Phase 7E)
 * Manages institutional settings for promotion, repeat, graduation, capacity, and historical locking.
 */

import { InstitutionalAcademicSettings } from '../../types/promotion';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_ACADEMIC_SETTINGS } from '../../db/promotionSeeds';

const STORAGE_KEY = 'tgg_academic_institutional_settings_v1';

export class AcademicSettingsService {
  private static instance: AcademicSettingsService;
  private settings: Record<string, InstitutionalAcademicSettings> = {};
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AcademicSettingsService {
    if (!AcademicSettingsService.instance) {
      AcademicSettingsService.instance = new AcademicSettingsService();
    }
    return AcademicSettingsService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.settings = JSON.parse(stored);
      } else {
        this.settings = {
          org_the_great_garden: { ...SEED_ACADEMIC_SETTINGS },
        };
      }
    } catch {
      this.settings = {
        org_the_great_garden: { ...SEED_ACADEMIC_SETTINGS },
      };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch (err) {
      console.warn('Failed to save academic settings to storage:', err);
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
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Settings listener error:', err);
      }
    });
  }

  public getSettings(organizationId: string = 'org_the_great_garden', campusId?: string): InstitutionalAcademicSettings {
    const key = organizationId;
    if (!this.settings[key]) {
      this.settings[key] = {
        ...SEED_ACADEMIC_SETTINGS,
        organizationId,
        campusId: campusId || 'all',
      };
      this.saveToStorage();
    }
    return { ...this.settings[key] };
  }

  public updateSettings(
    organizationId: string = 'org_the_great_garden',
    updates: Partial<InstitutionalAcademicSettings>,
    session?: UserSession | null
  ): { success: boolean; data?: InstitutionalAcademicSettings; error?: string } {
    const key = organizationId;
    const current = this.getSettings(organizationId);

    const updated: InstitutionalAcademicSettings = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedByUserName: session?.fullName || 'Administrator',
    };

    this.settings[key] = updated;
    this.saveToStorage();

    // Audit logging
    auditService.log({
      organizationId,
      campusId: session?.campusId || 'campus_downtown',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ACADEMIC_SETTINGS_UPDATED',
      entityType: 'AcademicSettings',
      entityId: `settings_${organizationId}`,
      entityName: 'Institutional Academic Settings',
      changesSummary: `Updated academic policy settings: Promotion Engine (${updated.enablePromotionEngine ? 'Enabled' : 'Disabled'}), Auto Lock (${updated.autoLockOnClosure ? 'Enabled' : 'Disabled'}), Capacity Enforcement (${updated.enforceSectionCapacity ? 'Enforced' : 'Soft'})`,
      status: 'SUCCESS',
    });

    return { success: true, data: updated };
  }
}

export const academicSettingsService = AcademicSettingsService.getInstance();

/**
 * The Great Garden School OS - Front Office Settings & Zones Service
 * Phase 19B: Institutional reception policies, access zones, badge expiry rules,
 * security approvals, and visitor limits.
 */

import { FrontOfficeSettings, AccessZone } from '../../types/frontOffice';
import { SEED_FRONT_OFFICE_SETTINGS, SEED_ACCESS_ZONES } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_SETTINGS = 'tgg_front_office_settings_v1';
const STORAGE_KEY_ZONES = 'tgg_front_office_zones_v1';

export class FrontOfficeSettingsService {
  private settings: FrontOfficeSettings | null = null;
  private zones: AccessZone[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (storedSettings) {
        this.settings = JSON.parse(storedSettings);
      } else {
        this.settings = { ...SEED_FRONT_OFFICE_SETTINGS };
        this.saveSettingsToStorage();
      }

      const storedZones = localStorage.getItem(STORAGE_KEY_ZONES);
      if (storedZones) {
        this.zones = JSON.parse(storedZones);
      } else {
        this.zones = [...SEED_ACCESS_ZONES];
        this.saveZonesToStorage();
      }
    } catch {
      this.settings = { ...SEED_FRONT_OFFICE_SETTINGS };
      this.zones = [...SEED_ACCESS_ZONES];
    }
  }

  private saveSettingsToStorage(): void {
    try {
      if (this.settings) {
        localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
      }
    } catch {
      // ignore
    }
  }

  private saveZonesToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ZONES, JSON.stringify(this.zones));
    } catch {
      // ignore
    }
  }

  public getSettings(organizationId: string): FrontOfficeSettings {
    if (!this.settings || this.settings.organizationId !== organizationId) {
      return {
        ...SEED_FRONT_OFFICE_SETTINGS,
        organizationId,
      };
    }
    return this.settings;
  }

  public updateSettings(
    updates: Partial<FrontOfficeSettings>,
    session: UserSession
  ): FrontOfficeSettings {
    const current = this.getSettings(session.organizationId);
    const updated: FrontOfficeSettings = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: session.fullName || session.userId,
    };

    this.settings = updated;
    this.saveSettingsToStorage();

    auditService.logAction(
      session,
      'manage',
      'front_office_settings',
      session.organizationId,
      'Updated institutional front office settings and policies',
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public getAccessZones(organizationId: string, campusId?: string): AccessZone[] {
    let result = this.zones.filter((z) => z.organizationId === organizationId);
    if (campusId && campusId !== 'ALL') {
      result = result.filter((z) => z.campusId === campusId);
    }
    return result;
  }

  public createAccessZone(
    data: {
      organizationId: string;
      campusId: string;
      code: string;
      name: string;
      description: string;
      securityLevel: 'PUBLIC' | 'ESCORT_REQUIRED' | 'STAFF_ONLY' | 'RESTRICTED';
      isControlled: boolean;
    },
    session: UserSession
  ): AccessZone {
    const newZone: AccessZone = {
      id: `zone_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      organizationId: data.organizationId,
      campusId: data.campusId,
      code: data.code,
      name: data.name,
      description: data.description,
      securityLevel: data.securityLevel,
      isControlled: data.isControlled,
    };

    this.zones.push(newZone);
    this.saveZonesToStorage();

    auditService.logAction(
      session,
      'create',
      'front_office_settings',
      newZone.id,
      `Created access zone ${newZone.name} (${newZone.code})`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newZone;
  }
}

export const frontOfficeSettingsService = new FrontOfficeSettingsService();

/**
 * The Great Garden School OS - Procurement Settings Service
 * Configurable institutional thresholds, numbering prefixes, segregation-of-duties rules,
 * over-receipt policies, and compliance alert windows.
 */

import { ProcurementSettings } from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_PROCUREMENT_SETTINGS } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  SETTINGS: 'tgg_procurement_settings_v1',
};

class ProcurementSettingsService {
  private settings: ProcurementSettings;

  constructor() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      this.settings = stored ? JSON.parse(stored) : { ...SEED_PROCUREMENT_SETTINGS };
    } catch {
      this.settings = { ...SEED_PROCUREMENT_SETTINGS };
    }
  }

  public getSettings(): ProcurementSettings {
    return { ...this.settings };
  }

  public updateSettings(
    newSettings: Partial<ProcurementSettings>,
    session?: UserSession | null
  ): ProcurementSettings {
    this.settings = {
      ...this.settings,
      ...newSettings,
    };

    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
    } catch {
      // Storage quota
    }

    auditService.log({
      action: 'PROCUREMENT_SETTINGS_UPDATED' as any,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'all_campuses',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Administrator',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PROCUREMENT_SETTINGS' as any,
      entityId: 'settings_global',
      entityName: 'Procurement Institutional Settings',
      changesSummary: `Updated procurement configuration and policy thresholds`,
      details: newSettings,
      status: 'SUCCESS',
    });

    return { ...this.settings };
  }
}

export const procurementSettingsService = new ProcurementSettingsService();

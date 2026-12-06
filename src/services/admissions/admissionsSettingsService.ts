/**
 * The Great Garden School OS - Admissions Settings Service
 * Configures numbering conventions, threshold policies, document checklists, and sources.
 */

import { AdmissionsSettings } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_ADMISSIONS_SETTINGS } from './admissionsSeedData';

const STORAGE_KEY_SETTINGS = 'tgg_admission_settings';

class AdmissionsSettingsService {
  private settings: AdmissionsSettings = { ...SEED_ADMISSIONS_SETTINGS };

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (stored) {
        this.settings = JSON.parse(stored);
      }
    } catch {
      this.settings = { ...SEED_ADMISSIONS_SETTINGS };
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Failed to persist admissions settings', e);
    }
  }

  public getSettings(_orgId: string = 'org_the_great_garden'): AdmissionsSettings {
    return { ...this.settings };
  }

  public updateSettings(
    updates: Partial<AdmissionsSettings>,
    session?: UserSession | null
  ): AdmissionsSettings {
    const oldState = { ...this.settings };
    this.settings = {
      ...this.settings,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: session?.fullName || 'Admissions Administrator',
    };

    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_SETTINGS_UPDATED' as any,
      'AdmissionsSettings' as any,
      this.settings.organizationId,
      'Admissions Policy Settings',
      this.settings,
      oldState,
      'Updated admissions configuration policies and thresholds'
    );

    return { ...this.settings };
  }
}

export const admissionsSettingsService = new AdmissionsSettingsService();

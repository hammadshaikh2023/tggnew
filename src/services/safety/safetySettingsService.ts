/**
 * The Great Garden School OS - Safety Settings Service
 * Phase 19C: Safety policy thresholds, required ICS roles,
 * drill frequencies, and emergency communication configurations.
 */

import { SafetySettings } from '../../types/safety';
import { SEED_SAFETY_SETTINGS } from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_SETTINGS = 'tgg_safety_settings_v1';

export class SafetySettingsService {
  private settings: SafetySettings = { ...SEED_SAFETY_SETTINGS };

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (stored) {
        this.settings = JSON.parse(stored);
      } else {
        this.settings = { ...SEED_SAFETY_SETTINGS };
        this.saveToStorage();
      }
    } catch {
      this.settings = { ...SEED_SAFETY_SETTINGS };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
  }

  public getSettings(organizationId?: string): SafetySettings {
    return { ...this.settings };
  }

  public updateSettings(updates: Partial<SafetySettings>, session: UserSession): SafetySettings {
    this.settings = {
      ...this.settings,
      ...updates,
    };
    this.saveToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      'settings',
      'Campus Safety settings and thresholds updated'
    );

    return { ...this.settings };
  }
}

export const safetySettingsService = new SafetySettingsService();

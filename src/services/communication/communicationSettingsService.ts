/**
 * The Great Garden School OS - Communication Settings Service
 * Phase 19A: Institutional policies, channel toggles, rate limits,
 * user preferences, and multilingual configurations.
 */

import {
  CommunicationSettings,
  CommunicationPreference,
} from '../../types/communication';
import { SEED_COMMUNICATION_SETTINGS } from '../../db/communicationSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const SETTINGS_KEY = 'tgg_communication_settings_v1';
const PREFERENCES_KEY = 'tgg_communication_preferences_v1';

export class CommunicationSettingsService {
  private settings: CommunicationSettings;
  private preferences: Record<string, CommunicationPreference> = {};

  constructor() {
    this.settings = { ...SEED_COMMUNICATION_SETTINGS };
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedSettings = localStorage.getItem(SETTINGS_KEY);
      if (storedSettings) {
        this.settings = JSON.parse(storedSettings);
      } else {
        this.settings = { ...SEED_COMMUNICATION_SETTINGS };
        this.saveSettings();
      }

      const storedPrefs = localStorage.getItem(PREFERENCES_KEY);
      if (storedPrefs) {
        this.preferences = JSON.parse(storedPrefs);
      }
    } catch {
      this.settings = { ...SEED_COMMUNICATION_SETTINGS };
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {}
  }

  private savePreferences(): void {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(this.preferences));
    } catch {}
  }

  public getSettings(organizationId: string): CommunicationSettings {
    if (this.settings.organizationId === organizationId) {
      return this.settings;
    }
    return { ...SEED_COMMUNICATION_SETTINGS, organizationId };
  }

  public updateSettings(
    organizationId: string,
    updates: Partial<CommunicationSettings>,
    currentUser: UserSession
  ): CommunicationSettings {
    this.settings = {
      ...this.settings,
      ...updates,
      organizationId,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser.fullName || currentUser.name || 'Admin',
    };

    this.saveSettings();

    auditService.log(
      currentUser,
      'UPDATE',
      'settings',
      organizationId,
      'Communication Settings',
      updates
    );

    return this.settings;
  }

  public getUserPreference(userId: string, organizationId: string): CommunicationPreference {
    if (this.preferences[userId]) {
      return this.preferences[userId];
    }
    return {
      userId,
      organizationId,
      emailEnabled: true,
      pushEnabled: true,
      smsEnabled: true,
      whatsappEnabled: false,
      digestEnabled: false,
      digestFrequency: 'DAILY',
      marketingOptIn: true,
      emergencyAlwaysAllowed: true,
      updatedAt: new Date().toISOString(),
    };
  }

  public updateUserPreference(
    userId: string,
    organizationId: string,
    updates: Partial<CommunicationPreference>
  ): CommunicationPreference {
    const current = this.getUserPreference(userId, organizationId);
    const updated: CommunicationPreference = {
      ...current,
      ...updates,
      userId,
      organizationId,
      emergencyAlwaysAllowed: true, // Non-negotiable policy
      updatedAt: new Date().toISOString(),
    };

    this.preferences[userId] = updated;
    this.savePreferences();
    return updated;
  }
}

export const communicationSettingsService = new CommunicationSettingsService();

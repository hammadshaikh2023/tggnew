/**
 * The Great Garden School OS - IT Settings Service
 * Phase 19D: Institutional SLA parameters, data retention,
 * notification thresholds, and IT service desk configurations.
 */

import { ITServiceDeskSettings, SLAPolicy } from '../../types/itServiceDesk';
import { SEED_IT_SETTINGS, SEED_SLA_POLICIES } from '../../db/itServiceDeskSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_SETTINGS = 'tgg_it_settings_v1';
const STORAGE_KEY_SLAS = 'tgg_it_sla_policies_v1';

export class ITSettingsService {
  private settings: ITServiceDeskSettings = { ...SEED_IT_SETTINGS };
  private slaPolicies: SLAPolicy[] = [...SEED_SLA_POLICIES];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (stored) {
        this.settings = JSON.parse(stored);
      } else {
        this.settings = { ...SEED_IT_SETTINGS };
        this.saveSettings();
      }

      const storedSlas = localStorage.getItem(STORAGE_KEY_SLAS);
      if (storedSlas) {
        this.slaPolicies = JSON.parse(storedSlas);
      } else {
        this.slaPolicies = [...SEED_SLA_POLICIES];
        this.saveSlas();
      }
    } catch {
      this.settings = { ...SEED_IT_SETTINGS };
      this.slaPolicies = [...SEED_SLA_POLICIES];
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
  }

  private saveSlas(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SLAS, JSON.stringify(this.slaPolicies));
    } catch {
      // ignore
    }
  }

  public getSettings(): ITServiceDeskSettings {
    return this.settings;
  }

  public getSlaPolicies(): SLAPolicy[] {
    return this.slaPolicies;
  }

  public updateSettings(
    newSettings: Partial<ITServiceDeskSettings>,
    session: UserSession
  ): ITServiceDeskSettings {
    this.settings = {
      ...this.settings,
      ...newSettings,
      updatedAt: new Date().toISOString(),
      updatedBy: session.fullName || 'Admin',
    };
    this.saveSettings();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      'settings',
      'IT Service Desk institutional settings updated'
    );

    return this.settings;
  }

  public updateSlaPolicy(
    policyId: string,
    updates: Partial<SLAPolicy>,
    session: UserSession
  ): SLAPolicy {
    const policy = this.slaPolicies.find((p) => p.id === policyId);
    if (!policy) throw new Error(`SLA Policy not found: ${policyId}`);

    Object.assign(policy, updates);
    this.saveSlas();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      policy.id,
      `SLA Policy ${policy.name} updated`
    );

    return policy;
  }
}

export const itSettingsService = new ITSettingsService();

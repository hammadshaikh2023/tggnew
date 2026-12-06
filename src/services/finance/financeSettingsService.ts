/**
 * The Great Garden School OS - Phase 12A
 * Finance Settings Service
 */

import { FinanceSettings } from '../../types/finance';
import { SEED_FINANCE_SETTINGS } from '../../db/financeSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const SETTINGS_STORAGE_KEY = 'tgg_finance_settings_v1';

export class FinanceSettingsService {
  private static instance: FinanceSettingsService;
  private settings: FinanceSettings;
  private listeners: (() => void)[] = [];

  private constructor() {
    this.settings = this.loadFromStorage();
  }

  public static getInstance(): FinanceSettingsService {
    if (!FinanceSettingsService.instance) {
      FinanceSettingsService.instance = new FinanceSettingsService();
    }
    return FinanceSettingsService.instance;
  }

  private loadFromStorage(): FinanceSettings {
    try {
      const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
    return { ...SEED_FINANCE_SETTINGS };
  }

  private persist(): void {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
      this.notify();
    } catch (error) {
      console.error('Failed to persist finance settings:', error);
    }
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getSettings(): FinanceSettings {
    return { ...this.settings };
  }

  public updateSettings(updates: Partial<FinanceSettings>, session?: UserSession | null): FinanceSettings {
    const prev = { ...this.settings };
    this.settings = {
      ...this.settings,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedById: session?.userId || 'system',
    };
    this.persist();

    auditService.log({
      action: 'FINANCE_SETTINGS_CHANGED',
      entityType: 'finance_settings',
      entityId: this.settings.organizationId,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: session?.campusId || 'all_campuses',
      details: {
        updatedFields: Object.keys(updates),
        previous: prev,
        current: this.settings,
      },
    });

    return { ...this.settings };
  }
}

export const financeSettingsService = FinanceSettingsService.getInstance();

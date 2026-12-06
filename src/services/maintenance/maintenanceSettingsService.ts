/**
 * The Great Garden School OS - Maintenance Master Settings Service
 * Phase 18C: Maintenance categories, technician teams, SLAs, and organization policies.
 */

import {
  MaintenanceCategory,
  MaintenanceTeam,
  MaintenanceSettings,
} from '../../types/maintenance';
import {
  SEED_MAINTENANCE_CATEGORIES,
  SEED_MAINTENANCE_TEAMS,
  SEED_MAINTENANCE_SETTINGS,
} from '../../db/maintenanceSeeds';

const STORAGE_KEY_CATEGORIES = 'tgg_maintenance_categories_v1';
const STORAGE_KEY_TEAMS = 'tgg_maintenance_teams_v1';
const STORAGE_KEY_SETTINGS = 'tgg_maintenance_settings_v1';

export class MaintenanceSettingsService {
  private categories: MaintenanceCategory[] = [];
  private teams: MaintenanceTeam[] = [];
  private settings: MaintenanceSettings = SEED_MAINTENANCE_SETTINGS;

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedCats = localStorage.getItem(STORAGE_KEY_CATEGORIES);
      this.categories = storedCats ? JSON.parse(storedCats) : [...SEED_MAINTENANCE_CATEGORIES];
    } catch {
      this.categories = [...SEED_MAINTENANCE_CATEGORIES];
    }

    try {
      const storedTeams = localStorage.getItem(STORAGE_KEY_TEAMS);
      this.teams = storedTeams ? JSON.parse(storedTeams) : [...SEED_MAINTENANCE_TEAMS];
    } catch {
      this.teams = [...SEED_MAINTENANCE_TEAMS];
    }

    try {
      const storedSet = localStorage.getItem(STORAGE_KEY_SETTINGS);
      this.settings = storedSet ? JSON.parse(storedSet) : { ...SEED_MAINTENANCE_SETTINGS };
    } catch {
      this.settings = { ...SEED_MAINTENANCE_SETTINGS };
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(this.categories));
      localStorage.setItem(STORAGE_KEY_TEAMS, JSON.stringify(this.teams));
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
    } catch {
      // Quota
    }
  }

  // ==========================================================================
  // CATEGORIES
  // ==========================================================================

  public getAllCategories(organizationId?: string): MaintenanceCategory[] {
    if (organizationId) {
      return this.categories.filter((c) => c.organizationId === organizationId);
    }
    return this.categories;
  }

  public getCategoryById(id: string): MaintenanceCategory | undefined {
    return this.categories.find((c) => c.id === id);
  }

  public addCategory(cat: Omit<MaintenanceCategory, 'id'>): MaintenanceCategory {
    const newCat: MaintenanceCategory = {
      ...cat,
      id: `mcat_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    };
    this.categories.push(newCat);
    this.saveState();
    return newCat;
  }

  // ==========================================================================
  // TEAMS
  // ==========================================================================

  public getAllTeams(params?: { organizationId?: string; campusId?: string }): MaintenanceTeam[] {
    let list = [...this.teams];
    if (params?.organizationId) {
      list = list.filter((t) => t.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      list = list.filter((t) => !t.campusId || t.campusId === params.campusId);
    }
    return list;
  }

  public getTeamById(id: string): MaintenanceTeam | undefined {
    return this.teams.find((t) => t.id === id);
  }

  // ==========================================================================
  // GLOBAL SETTINGS
  // ==========================================================================

  public getSettings(organizationId?: string): MaintenanceSettings {
    return this.settings;
  }

  public updateSettings(partial: Partial<MaintenanceSettings>): MaintenanceSettings {
    this.settings = { ...this.settings, ...partial };
    this.saveState();
    return this.settings;
  }
}

export const maintenanceSettingsService = new MaintenanceSettingsService();

/**
 * The Great Garden School OS - Phase 21B
 * Uniform Size Chart & Student Size Preferences Service
 */

import {
  UniformSizeChart,
  StudentSavedSizePreference,
  DEFAULT_ORG_ID,
} from '../../types/store';
import { SEED_SIZE_CHARTS } from './mockStoreData';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_CHARTS = 'tgg_school_store_size_charts_v1';
const STORAGE_KEY_PREFS = 'tgg_school_store_size_preferences_v1';

class StoreSizeChartService {
  private charts: UniformSizeChart[] = [];
  private preferences: StudentSavedSizePreference[] = [];

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedCharts = localStorage.getItem(STORAGE_KEY_CHARTS);
      if (storedCharts) {
        try {
          this.charts = JSON.parse(storedCharts);
        } catch (e) {
          console.warn('Failed to parse size charts', e);
          this.charts = [...SEED_SIZE_CHARTS];
        }
      } else {
        this.charts = [...SEED_SIZE_CHARTS];
      }

      const storedPrefs = localStorage.getItem(STORAGE_KEY_PREFS);
      if (storedPrefs) {
        try {
          this.preferences = JSON.parse(storedPrefs);
        } catch (e) {
          console.warn('Failed to parse size preferences', e);
          this.preferences = [];
        }
      }
    } else {
      this.charts = [...SEED_SIZE_CHARTS];
      this.preferences = [];
    }
  }

  private persistCharts(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY_CHARTS, JSON.stringify(this.charts));
      } catch (e) {
        console.error('Failed to persist size charts', e);
      }
    }
  }

  private persistPrefs(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(this.preferences));
      } catch (e) {
        console.error('Failed to persist size preferences', e);
      }
    }
  }

  public getSizeCharts(orgId: string = DEFAULT_ORG_ID): UniformSizeChart[] {
    return this.charts.filter((c) => c.organizationId === orgId);
  }

  public getSizeChartById(id: string, orgId: string = DEFAULT_ORG_ID): UniformSizeChart | undefined {
    return this.charts.find((c) => c.id === id && c.organizationId === orgId);
  }

  public createSizeChart(
    payload: Omit<UniformSizeChart, 'id' | 'version' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): UniformSizeChart {
    const orgId = session?.organizationId || payload.organizationId || DEFAULT_ORG_ID;
    const now = new Date().toISOString();

    const newChart: UniformSizeChart = {
      ...payload,
      id: `sz-chart-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      organizationId: orgId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.charts.push(newChart);
    this.persistCharts();

    if (session) {
      auditService.logAction(session, 'CREATE', 'size_chart', newChart.id, newChart.name, {
        name: newChart.name,
        unit: newChart.unit,
        version: 1,
      });
    }

    return newChart;
  }

  public updateSizeChart(
    id: string,
    updates: Partial<Omit<UniformSizeChart, 'id' | 'version' | 'createdAt'>>,
    session?: UserSession | null
  ): UniformSizeChart {
    const index = this.charts.findIndex((c) => c.id === id);
    if (index === -1) throw new Error(`Size chart ${id} not found.`);

    const current = this.charts[index];
    const newVersion = current.version + 1; // Explicit versioning on change
    const now = new Date().toISOString();

    this.charts[index] = {
      ...current,
      ...updates,
      version: newVersion,
      updatedAt: now,
    };

    this.persistCharts();

    if (session) {
      auditService.logAction(session, 'UPDATE', 'size_chart', id, this.charts[index].name, {
        previousVersion: current.version,
        newVersion,
        updates,
      });
    }

    return this.charts[index];
  }

  /**
   * Save optional sizing preferences for a parent's authorized child.
   */
  public saveStudentSizePreference(
    payload: {
      studentId: string;
      parentId: string;
      category: 'SHIRT' | 'TROUSERS' | 'SKIRT' | 'SHOES' | 'SPORTSWEAR' | 'OTHER';
      size: string;
    },
    session?: UserSession | null
  ): StudentSavedSizePreference {
    const orgId = session?.organizationId || DEFAULT_ORG_ID;
    const now = new Date().toISOString();

    const existingIndex = this.preferences.findIndex(
      (p) =>
        p.studentId === payload.studentId &&
        p.parentId === payload.parentId &&
        p.category === payload.category
    );

    if (existingIndex !== -1) {
      this.preferences[existingIndex] = {
        ...this.preferences[existingIndex],
        size: payload.size,
        updatedAt: now,
      };
      this.persistPrefs();
      return this.preferences[existingIndex];
    }

    const newPref: StudentSavedSizePreference = {
      id: `sz-pref-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      studentId: payload.studentId,
      parentId: payload.parentId,
      organizationId: orgId,
      category: payload.category,
      size: payload.size,
      updatedAt: now,
    };

    this.preferences.push(newPref);
    this.persistPrefs();
    return newPref;
  }

  public getStudentSizePreferences(studentId: string, parentId?: string): StudentSavedSizePreference[] {
    return this.preferences.filter((p) => {
      if (p.studentId !== studentId) return false;
      if (parentId && p.parentId !== parentId) return false;
      return true;
    });
  }

  public resetToSeeds(): void {
    this.charts = [...SEED_SIZE_CHARTS];
    this.persistCharts();
    this.preferences = [];
    this.persistPrefs();
  }
}

export const storeSizeChartService = new StoreSizeChartService();

/**
 * The Great Garden School OS - Grading Scheme Service (Phase 11A)
 * Manages Master Grading Scales, Grade Bands, Validation against overlaps, and Grade Resolution.
 */

import {
  GradingScheme,
  GradeBand,
  CreateGradingSchemePayload,
  UpdateGradingSchemePayload,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_GRADING_SCHEMES } from '../../db/examSeeds';

const STORAGE_KEY = 'tgg_grading_schemes_v1';

export class GradingSchemeService {
  private static instance: GradingSchemeService;
  private schemes: GradingScheme[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): GradingSchemeService {
    if (!GradingSchemeService.instance) {
      GradingSchemeService.instance = new GradingSchemeService();
    }
    return GradingSchemeService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.schemes = JSON.parse(stored);
      } else {
        this.schemes = [...SEED_GRADING_SCHEMES];
        this.persist();
      }
    } catch {
      this.schemes = [...SEED_GRADING_SCHEMES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.schemes));
    } catch (e) {
      console.error('Failed to persist grading schemes:', e);
    }
    this.notifyListeners();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('Listener notification error:', err);
      }
    });
  }

  /**
   * Validate grade bands for bounds and overlaps
   */
  public validateGradeBands(bands: Array<Omit<GradeBand, 'id'> & { id?: string }>): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!bands || bands.length === 0) {
      errors.push('At least one grade band is required.');
      return { isValid: false, errors, warnings };
    }

    // Check each band's internal sanity
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      if (!b.gradeCode?.trim()) {
        errors.push(`Band #${i + 1}: Grade code is required.`);
      }
      if (b.minPercentage < 0 || b.minPercentage > 100) {
        errors.push(`Band "${b.gradeCode || i + 1}": Min percentage must be between 0 and 100.`);
      }
      if (b.maxPercentage < 0 || b.maxPercentage > 100) {
        errors.push(`Band "${b.gradeCode || i + 1}": Max percentage must be between 0 and 100.`);
      }
      if (b.minPercentage > b.maxPercentage) {
        errors.push(`Band "${b.gradeCode || i + 1}": Min percentage (${b.minPercentage}) cannot exceed Max percentage (${b.maxPercentage}).`);
      }
    }

    // Check for overlaps between bands
    const sorted = [...bands].sort((a, b) => a.minPercentage - b.minPercentage);
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];

      // If current max is greater than next min (allowing exact boundary if discrete or float)
      if (current.maxPercentage > next.minPercentage) {
        errors.push(
          `Overlapping bands detected: "${current.gradeCode}" (${current.minPercentage}–${current.maxPercentage}%) overlaps with "${next.gradeCode}" (${next.minPercentage}–${next.maxPercentage}%).`
        );
      }
    }

    // Coverage check: check if 0% to 100% is covered
    const lowestMin = Math.min(...bands.map((b) => b.minPercentage));
    const highestMax = Math.max(...bands.map((b) => b.maxPercentage));
    if (lowestMin > 0) {
      warnings.push(`Lowest band begins at ${lowestMin}%. Scores below this may not have an assigned grade band.`);
    }
    if (highestMax < 100) {
      warnings.push(`Highest band tops at ${highestMax}%. Scores above this may not have an assigned grade band.`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  public getGradingSchemes(
    filters?: {
      organizationId?: string;
      campusId?: string;
      method?: string;
      status?: string;
      searchQuery?: string;
    },
    session?: UserSession | null
  ): GradingScheme[] {
    const orgId = filters?.organizationId || session?.organizationId || 'org_the_great_garden';

    return this.schemes.filter((s) => {
      if (s.organizationId !== orgId) return false;

      if (filters?.campusId && filters.campusId !== 'all') {
        if (s.campusId !== 'all' && s.campusId !== filters.campusId) {
          return false;
        }
      }

      if (filters?.method && filters.method !== 'all') {
        if (s.method !== filters.method) return false;
      }

      if (filters?.status && filters.status !== 'all') {
        if (s.status !== filters.status) return false;
      }

      if (filters?.searchQuery) {
        const q = filters.searchQuery.toLowerCase().trim();
        const matches =
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          (s.description && s.description.toLowerCase().includes(q)) ||
          s.method.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }

  public getGradingSchemeById(id: string): GradingScheme | undefined {
    return this.schemes.find((s) => s.id === id);
  }

  public getDefaultGradingScheme(organizationId?: string): GradingScheme | undefined {
    const orgId = organizationId || 'org_the_great_garden';
    return (
      this.schemes.find((s) => s.organizationId === orgId && s.isDefault && s.status === 'active') ||
      this.schemes.find((s) => s.status === 'active') ||
      this.schemes[0]
    );
  }

  public createGradingScheme(payload: CreateGradingSchemePayload, session: UserSession): GradingScheme {
    if (!payload.name?.trim()) throw new Error('Grading Scheme Name is required.');
    if (!payload.code?.trim()) throw new Error('Grading Scheme Code is required.');

    const validation = this.validateGradeBands(payload.bands);
    if (!validation.isValid) {
      throw new Error(`Invalid grade bands: ${validation.errors.join('; ')}`);
    }

    const orgId = session.organizationId || 'org_the_great_garden';
    const normalizedCode = payload.code.trim().toUpperCase();

    const existing = this.schemes.find(
      (s) => s.code.toUpperCase() === normalizedCode && s.organizationId === orgId
    );
    if (existing) {
      throw new Error(`A grading scheme with code "${normalizedCode}" already exists.`);
    }

    // If marked as default, clear default on other schemes in org
    if (payload.isDefault) {
      this.schemes.forEach((s) => {
        if (s.organizationId === orgId) s.isDefault = false;
      });
    }

    const newScheme: GradingScheme = {
      id: `scheme_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      organizationId: orgId,
      campusId: payload.campusId || 'all',
      academicYearId: payload.academicYearId,
      academicLevelId: payload.academicLevelId,
      name: payload.name.trim(),
      code: normalizedCode,
      description: payload.description?.trim(),
      method: payload.method || 'LETTER_GRADE',
      maxGpa: payload.maxGpa,
      isDefault: payload.isDefault ?? false,
      status: 'active',
      bands: payload.bands.map((b, idx) => ({
        ...b,
        id: `bnd_${Date.now()}_${idx}`,
        displayOrder: b.displayOrder ?? idx + 1,
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session.userId,
    };

    this.schemes.push(newScheme);
    this.persist();

    auditService.log(
      session,
      'GRADING_SCHEME_CREATED',
      'GradingScheme',
      newScheme.id,
      newScheme.name,
      newScheme,
      undefined,
      `Created grading scheme: ${newScheme.name} (${newScheme.code}) with ${newScheme.bands.length} bands`
    );

    return newScheme;
  }

  public updateGradingScheme(
    id: string,
    payload: UpdateGradingSchemePayload,
    session: UserSession
  ): GradingScheme {
    const index = this.schemes.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Grading scheme not found with ID: ${id}`);
    }

    const current = this.schemes[index];
    const previousState = { ...current };

    if (payload.code && payload.code.trim().toUpperCase() !== current.code) {
      const norm = payload.code.trim().toUpperCase();
      const duplicate = this.schemes.find(
        (s) => s.id !== id && s.code.toUpperCase() === norm && s.organizationId === current.organizationId
      );
      if (duplicate) {
        throw new Error(`Grading scheme code "${norm}" is already in use.`);
      }
      current.code = norm;
    }

    if (payload.bands) {
      const validation = this.validateGradeBands(payload.bands);
      if (!validation.isValid) {
        throw new Error(`Invalid grade bands: ${validation.errors.join('; ')}`);
      }
      current.bands = payload.bands.map((b, idx) => ({
        ...b,
        id: (b as any).id || `bnd_${Date.now()}_${idx}`,
        displayOrder: b.displayOrder ?? idx + 1,
      }));
    }

    if (payload.name) current.name = payload.name.trim();
    if (payload.description !== undefined) current.description = payload.description?.trim();
    if (payload.method) current.method = payload.method;
    if (payload.maxGpa !== undefined) current.maxGpa = payload.maxGpa;
    if (payload.status) current.status = payload.status;

    if (payload.isDefault !== undefined) {
      if (payload.isDefault) {
        this.schemes.forEach((s) => {
          if (s.organizationId === current.organizationId) s.isDefault = false;
        });
      }
      current.isDefault = payload.isDefault;
    }

    current.updatedAt = new Date().toISOString();
    current.updatedBy = session.userId;

    this.schemes[index] = current;
    this.persist();

    auditService.log(
      session,
      'GRADING_SCHEME_UPDATED',
      'GradingScheme',
      current.id,
      current.name,
      current,
      previousState,
      `Updated grading scheme: ${current.name} (${current.code})`
    );

    return current;
  }

  public deleteGradingScheme(id: string, session: UserSession): boolean {
    const target = this.schemes.find((s) => s.id === id);
    if (!target) throw new Error('Grading scheme not found.');

    if (target.isDefault) {
      throw new Error('Default grading scheme cannot be deleted.');
    }

    this.schemes = this.schemes.filter((s) => s.id !== id);
    this.persist();

    auditService.log(
      session,
      'GRADING_SCHEME_DELETED',
      'GradingScheme',
      target.id,
      target.name,
      undefined,
      target,
      `Deleted grading scheme: ${target.name} (${target.code})`
    );

    return true;
  }

  /**
   * Resolve a percentage score to a GradeBand
   */
  public resolveGradeForPercentage(schemeId: string, percentage: number): GradeBand | undefined {
    const scheme = this.getGradingSchemeById(schemeId);
    if (!scheme || !scheme.bands || scheme.bands.length === 0) return undefined;

    const clamped = Math.max(0, Math.min(100, percentage));
    return scheme.bands.find(
      (b) => clamped >= b.minPercentage && clamped <= b.maxPercentage
    );
  }

  public exportGradingSchemesToCSV(session: UserSession): string {
    const schemes = this.getGradingSchemes(undefined, session);
    const headers = [
      'Scheme ID',
      'Scheme Name',
      'Scheme Code',
      'Method',
      'Max GPA',
      'Is Default',
      'Grade Code',
      'Grade Name',
      'Min %',
      'Max %',
      'Grade Point',
      'Passing',
    ];

    const rows: string[][] = [];
    schemes.forEach((s) => {
      s.bands.forEach((b) => {
        rows.push([
          `"${s.id}"`,
          `"${s.name.replace(/"/g, '""')}"`,
          `"${s.code}"`,
          `"${s.method}"`,
          s.maxGpa !== undefined ? `${s.maxGpa}` : '',
          s.isDefault ? 'YES' : 'NO',
          `"${b.gradeCode}"`,
          `"${b.gradeName.replace(/"/g, '""')}"`,
          `${b.minPercentage}`,
          `${b.maxPercentage}`,
          `${b.gradePoint}`,
          b.isPassing ? 'YES' : 'NO',
        ]);
      });
    });

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }
}

export const gradingSchemeService = GradingSchemeService.getInstance();

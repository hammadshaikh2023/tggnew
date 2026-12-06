/**
 * The Great Garden School OS - Phase 12A
 * Fee Type and Category Service
 */

import { FeeCategory, FeeType } from '../../types/finance';
import { SEED_FEE_CATEGORIES, SEED_FEE_TYPES } from '../../db/financeSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEYS = {
  CATEGORIES: 'tgg_fee_categories_v1',
  FEE_TYPES: 'tgg_fee_types_v1',
};

export class FeeTypeService {
  private static instance: FeeTypeService;
  private categories: FeeCategory[] = [];
  private feeTypes: FeeType[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): FeeTypeService {
    if (!FeeTypeService.instance) {
      FeeTypeService.instance = new FeeTypeService();
    }
    return FeeTypeService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      this.categories = storedCats ? JSON.parse(storedCats) : [...SEED_FEE_CATEGORIES];

      const storedTypes = localStorage.getItem(STORAGE_KEYS.FEE_TYPES);
      this.feeTypes = storedTypes ? JSON.parse(storedTypes) : [...SEED_FEE_TYPES];
    } catch (e) {
      console.error('Failed to load fee types/categories:', e);
      this.categories = [...SEED_FEE_CATEGORIES];
      this.feeTypes = [...SEED_FEE_TYPES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(this.categories));
      localStorage.setItem(STORAGE_KEYS.FEE_TYPES, JSON.stringify(this.feeTypes));
      this.notify();
    } catch (error) {
      console.error('Failed to persist fee types/categories:', error);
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

  // ----------------------------------------------------
  // Categories
  // ----------------------------------------------------
  public getCategories(): FeeCategory[] {
    return [...this.categories].sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getCategoryById(id: string): FeeCategory | undefined {
    return this.categories.find((c) => c.id === id);
  }

  public createCategory(
    payload: Omit<FeeCategory, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): FeeCategory {
    const existing = this.categories.find(
      (c) => c.code.trim().toUpperCase() === payload.code.trim().toUpperCase()
    );
    if (existing) {
      throw new Error(`Category code '${payload.code}' already exists.`);
    }

    const newCategory: FeeCategory = {
      ...payload,
      id: `cat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      code: payload.code.trim().toUpperCase(),
      createdAt: new Date().toISOString(),
    };

    this.categories.push(newCategory);
    this.persist();

    return newCategory;
  }

  // ----------------------------------------------------
  // Fee Types
  // ----------------------------------------------------
  public getFeeTypes(filters?: {
    categoryId?: string;
    isMandatory?: boolean;
    isRecurring?: boolean;
    isActive?: boolean;
    search?: string;
  }): FeeType[] {
    let result = [...this.feeTypes];

    if (filters?.categoryId) {
      result = result.filter((ft) => ft.categoryId === filters.categoryId);
    }
    if (filters?.isMandatory !== undefined) {
      result = result.filter((ft) => ft.isMandatory === filters.isMandatory);
    }
    if (filters?.isRecurring !== undefined) {
      result = result.filter((ft) => ft.isRecurring === filters.isRecurring);
    }
    if (filters?.isActive !== undefined) {
      result = result.filter((ft) => ft.isActive === filters.isActive);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (ft) =>
          ft.name.toLowerCase().includes(q) ||
          ft.code.toLowerCase().includes(q) ||
          ft.categoryName.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getAll(): FeeType[] {
    return this.getFeeTypes();
  }

  public getFeeTypeById(id: string): FeeType | undefined {
    return this.feeTypes.find((ft) => ft.id === id);
  }

  public createFeeType(
    payload: Omit<FeeType, 'id' | 'createdAt' | 'updatedAt' | 'archivedAt'>,
    session?: UserSession | null
  ): FeeType {
    const cleanCode = payload.code.trim().toUpperCase();
    if (this.feeTypes.some((t) => t.code.trim().toUpperCase() === cleanCode)) {
      throw new Error(`Fee type with code '${cleanCode}' already exists.`);
    }

    const category = this.getCategoryById(payload.categoryId);
    const categoryName = category ? category.name : payload.categoryName || 'General';

    const newFeeType: FeeType = {
      ...payload,
      id: `ft_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      code: cleanCode,
      categoryName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.feeTypes.push(newFeeType);
    this.persist();

    auditService.log({
      action: 'FEE_TYPE_CREATED',
      entityType: 'fee_type',
      entityId: newFeeType.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: session?.campusId || 'all_campuses',
      details: {
        name: newFeeType.name,
        code: newFeeType.code,
        category: newFeeType.categoryName,
        isMandatory: newFeeType.isMandatory,
        frequency: newFeeType.defaultBillingFrequency,
      },
    });

    return newFeeType;
  }

  public updateFeeType(
    id: string,
    payload: Partial<Omit<FeeType, 'id' | 'createdAt' | 'updatedAt'>>,
    session?: UserSession | null
  ): FeeType {
    const index = this.feeTypes.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error(`Fee type with ID '${id}' not found.`);
    }

    const current = this.feeTypes[index];
    if (payload.code) {
      const cleanCode = payload.code.trim().toUpperCase();
      const duplicate = this.feeTypes.find(
        (t) => t.id !== id && t.code.trim().toUpperCase() === cleanCode
      );
      if (duplicate) {
        throw new Error(`Fee type with code '${cleanCode}' already exists on another entry.`);
      }
      payload.code = cleanCode;
    }

    let categoryName = current.categoryName;
    if (payload.categoryId) {
      const cat = this.getCategoryById(payload.categoryId);
      if (cat) categoryName = cat.name;
    }

    const updated: FeeType = {
      ...current,
      ...payload,
      categoryName: payload.categoryName || categoryName,
      updatedAt: new Date().toISOString(),
    };

    this.feeTypes[index] = updated;
    this.persist();

    auditService.log({
      action: 'FEE_TYPE_UPDATED',
      entityType: 'fee_type',
      entityId: updated.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: session?.campusId || 'all_campuses',
      details: {
        previous: current,
        updated,
      },
    });

    return updated;
  }

  public archiveFeeType(id: string, session?: UserSession | null): FeeType {
    const index = this.feeTypes.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error(`Fee type with ID '${id}' not found.`);
    }

    const updated: FeeType = {
      ...this.feeTypes[index],
      isActive: false,
      archivedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.feeTypes[index] = updated;
    this.persist();

    auditService.log({
      action: 'FEE_TYPE_ARCHIVED',
      entityType: 'fee_type',
      entityId: updated.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: session?.campusId || 'all_campuses',
      details: {
        code: updated.code,
        name: updated.name,
      },
    });

    return updated;
  }
}

export const feeTypeService = FeeTypeService.getInstance();

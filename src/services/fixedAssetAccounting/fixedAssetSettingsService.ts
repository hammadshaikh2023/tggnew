/**
 * The Great Garden School OS - Fixed Asset Master Settings Service
 * Phase 18D: Depreciation Books, Capital Asset Classes Configuration,
 * and Organizational Fixed Asset Policies.
 */

import {
  DepreciationBook,
  CapitalAssetClassConfig,
  FixedAssetPolicyConfig,
} from '../../types/fixedAssetAccounting';
import {
  SEED_DEPRECIATION_BOOKS,
  SEED_CAPITAL_ASSET_CLASSES,
  SEED_FIXED_ASSET_POLICY,
} from '../../db/fixedAssetAccountingSeeds';

const BOOKS_STORAGE_KEY = 'tgg_depreciation_books_v1';
const CLASSES_STORAGE_KEY = 'tgg_capital_asset_classes_v1';
const POLICY_STORAGE_KEY = 'tgg_fixed_asset_policy_v1';

export class FixedAssetSettingsService {
  private books: DepreciationBook[] = [];
  private assetClasses: CapitalAssetClassConfig[] = [];
  private policy: FixedAssetPolicyConfig = SEED_FIXED_ASSET_POLICY;

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const booksStored = localStorage.getItem(BOOKS_STORAGE_KEY);
      this.books = booksStored ? JSON.parse(booksStored) : [...SEED_DEPRECIATION_BOOKS];

      const classesStored = localStorage.getItem(CLASSES_STORAGE_KEY);
      this.assetClasses = classesStored ? JSON.parse(classesStored) : [...SEED_CAPITAL_ASSET_CLASSES];

      const polStored = localStorage.getItem(POLICY_STORAGE_KEY);
      this.policy = polStored ? JSON.parse(polStored) : { ...SEED_FIXED_ASSET_POLICY };
    } catch {
      this.books = [...SEED_DEPRECIATION_BOOKS];
      this.assetClasses = [...SEED_CAPITAL_ASSET_CLASSES];
      this.policy = { ...SEED_FIXED_ASSET_POLICY };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(this.books));
      localStorage.setItem(CLASSES_STORAGE_KEY, JSON.stringify(this.assetClasses));
      localStorage.setItem(POLICY_STORAGE_KEY, JSON.stringify(this.policy));
    } catch {
      // quota handling
    }
  }

  // ============================================================================
  // DEPRECIATION BOOKS
  // ============================================================================

  public getBooks(organizationId: string): DepreciationBook[] {
    return this.books.filter((b) => b.organizationId === organizationId);
  }

  public getPrimaryBook(organizationId: string): DepreciationBook {
    const found = this.books.find((b) => b.organizationId === organizationId && b.isPrimary);
    return found || this.books[0];
  }

  public updateBook(id: string, updates: Partial<DepreciationBook>): { success: boolean; book?: DepreciationBook } {
    const book = this.books.find((b) => b.id === id);
    if (!book) return { success: false };

    Object.assign(book, updates);
    this.saveToStorage();
    return { success: true, book };
  }

  // ============================================================================
  // CAPITAL ASSET CLASSES
  // ============================================================================

  public getAssetClasses(organizationId: string): CapitalAssetClassConfig[] {
    return this.assetClasses.filter((c) => c.organizationId === organizationId);
  }

  public getAssetClassById(id: string): CapitalAssetClassConfig | undefined {
    return this.assetClasses.find((c) => c.id === id);
  }

  public updateAssetClass(id: string, updates: Partial<CapitalAssetClassConfig>): { success: boolean; item?: CapitalAssetClassConfig } {
    const item = this.assetClasses.find((c) => c.id === id);
    if (!item) return { success: false };

    Object.assign(item, updates);
    this.saveToStorage();
    return { success: true, item };
  }

  public createAssetClass(classData: Omit<CapitalAssetClassConfig, 'id'>): CapitalAssetClassConfig {
    const newClass: CapitalAssetClassConfig = {
      ...classData,
      id: `cac_${Date.now()}`,
    };
    this.assetClasses.push(newClass);
    this.saveToStorage();
    return newClass;
  }

  // ============================================================================
  // POLICY CONFIG
  // ============================================================================

  public getPolicy(organizationId: string): FixedAssetPolicyConfig {
    return { ...this.policy, organizationId };
  }

  public updatePolicy(updates: Partial<FixedAssetPolicyConfig>): { success: boolean } {
    this.policy = { ...this.policy, ...updates };
    this.saveToStorage();
    return { success: true };
  }

  public resetToSeeds(): void {
    this.books = [...SEED_DEPRECIATION_BOOKS];
    this.assetClasses = [...SEED_CAPITAL_ASSET_CLASSES];
    this.policy = { ...SEED_FIXED_ASSET_POLICY };
    this.saveToStorage();
  }
}

export const fixedAssetSettingsService = new FixedAssetSettingsService();

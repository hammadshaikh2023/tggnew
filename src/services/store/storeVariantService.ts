/**
 * The Great Garden School OS - Phase 21B
 * School Store Product Variants & Canonical Inventory Linkage Service
 */

import {
  SchoolStoreProductVariant,
  VariantStatus,
  DEFAULT_ORG_ID,
} from '../../types/store';
import { SEED_STORE_VARIANTS } from './mockStoreData';
import { inventoryService } from '../operations/inventoryService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_school_store_variants_v1';

class StoreVariantService {
  private variants: SchoolStoreProductVariant[] = [];

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          this.variants = JSON.parse(stored);
          return;
        } catch (e) {
          console.warn('Failed to parse stored store variants, falling back to seed data', e);
        }
      }
    }
    this.variants = [...SEED_STORE_VARIANTS];
    this.persist();
  }

  private persist(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.variants));
      } catch (e) {
        console.error('Failed to persist store variants', e);
      }
    }
  }

  public getVariants(params?: {
    organizationId?: string;
    productId?: string;
    status?: VariantStatus;
    search?: string;
  }): SchoolStoreProductVariant[] {
    const orgId = params?.organizationId || DEFAULT_ORG_ID;

    return this.variants.filter((v) => {
      if (v.organizationId !== orgId) return false;
      if (params?.productId && v.productId !== params.productId) return false;
      if (params?.status && v.status !== params.status) return false;
      if (params?.search && params.search.trim()) {
        const q = params.search.toLowerCase();
        const matchesName = v.variantName.toLowerCase().includes(q);
        const matchesSku = v.sku.toLowerCase().includes(q);
        const matchesBarcode = v.barcode.toLowerCase().includes(q);
        if (!matchesName && !matchesSku && !matchesBarcode) return false;
      }
      return true;
    });
  }

  public getVariantById(id: string, orgId: string = DEFAULT_ORG_ID): SchoolStoreProductVariant | undefined {
    return this.variants.find((v) => v.id === id && v.organizationId === orgId);
  }

  public getVariantBySku(sku: string, orgId: string = DEFAULT_ORG_ID): SchoolStoreProductVariant | undefined {
    return this.variants.find(
      (v) => v.sku.toUpperCase() === sku.toUpperCase() && v.organizationId === orgId
    );
  }

  public getVariantByBarcode(barcode: string, orgId: string = DEFAULT_ORG_ID): SchoolStoreProductVariant | undefined {
    return this.variants.find(
      (v) => v.barcode === barcode && v.organizationId === orgId
    );
  }

  /**
   * Retrieves the canonical stock balance for a variant from authoritative InventoryService.
   * SchoolStore NEVER stores its own stock balance ledger.
   */
  public getCanonicalStock(variantId: string, orgId: string = DEFAULT_ORG_ID): {
    availableStock: number;
    stockStatus: string;
    inventoryItemName?: string;
    inventoryItemCode?: string;
  } {
    const variant = this.getVariantById(variantId, orgId);
    if (!variant || !variant.canonicalInventoryId) {
      return { availableStock: 0, stockStatus: 'UNKNOWN' };
    }

    const invItem = inventoryService.getItemById(variant.canonicalInventoryId);
    if (!invItem) {
      return { availableStock: 0, stockStatus: 'NOT_FOUND_IN_INVENTORY' };
    }

    return {
      availableStock: invItem.currentAvailableStock,
      stockStatus: invItem.stockStatus,
      inventoryItemName: invItem.itemName,
      inventoryItemCode: invItem.itemCode,
    };
  }

  /**
   * Creates a variant, strictly enforcing SKU and Barcode uniqueness within organization scope,
   * and ensuring canonical inventory linkage.
   */
  public createVariant(
    payload: Omit<SchoolStoreProductVariant, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): SchoolStoreProductVariant {
    const orgId = session?.organizationId || payload.organizationId || DEFAULT_ORG_ID;

    // Enforce SKU uniqueness
    const existingSku = this.getVariantBySku(payload.sku, orgId);
    if (existingSku) {
      throw new Error(`SKU "${payload.sku}" is already assigned to variant "${existingSku.variantName}".`);
    }

    // Enforce Barcode uniqueness
    const existingBarcode = this.getVariantByBarcode(payload.barcode, orgId);
    if (existingBarcode) {
      throw new Error(`Barcode "${payload.barcode}" is already assigned to variant "${existingBarcode.variantName}".`);
    }

    // Validate canonical inventory ID
    if (!payload.canonicalInventoryId || payload.canonicalInventoryId.trim().length === 0) {
      throw new Error('Every stocked variant must link to a canonical InventoryItem.');
    }

    const now = new Date().toISOString();
    const newVariant: SchoolStoreProductVariant = {
      ...payload,
      id: `var-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      organizationId: orgId,
      sku: payload.sku.toUpperCase().trim(),
      barcode: payload.barcode.trim(),
      createdAt: now,
      updatedAt: now,
    };

    this.variants.push(newVariant);
    this.persist();

    if (session) {
      auditService.logAction(session, 'CREATE', 'store_variant', newVariant.id, newVariant.variantName, {
        sku: newVariant.sku,
        barcode: newVariant.barcode,
        variantName: newVariant.variantName,
      });
    }

    return newVariant;
  }

  public updateVariant(
    id: string,
    updates: Partial<SchoolStoreProductVariant>,
    session?: UserSession | null
  ): SchoolStoreProductVariant {
    const index = this.variants.findIndex((v) => v.id === id);
    if (index === -1) throw new Error(`Variant ${id} not found.`);

    const current = this.variants[index];
    const orgId = current.organizationId;

    if (updates.sku && updates.sku.toUpperCase() !== current.sku.toUpperCase()) {
      const existingSku = this.getVariantBySku(updates.sku, orgId);
      if (existingSku && existingSku.id !== id) {
        throw new Error(`SKU "${updates.sku}" is already in use.`);
      }
    }

    if (updates.barcode && updates.barcode !== current.barcode) {
      const existingBarcode = this.getVariantByBarcode(updates.barcode, orgId);
      if (existingBarcode && existingBarcode.id !== id) {
        throw new Error(`Barcode "${updates.barcode}" is already in use.`);
      }
    }

    this.variants[index] = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.persist();

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_variant', id, this.variants[index].variantName, updates);
    }

    return this.variants[index];
  }

  public resetToSeeds(): void {
    this.variants = [...SEED_STORE_VARIANTS];
    this.persist();
  }
}

export const storeVariantService = new StoreVariantService();

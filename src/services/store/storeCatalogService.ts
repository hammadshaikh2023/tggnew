/**
 * The Great Garden School OS - Phase 21B
 * School Store Product Catalog Service
 */

import {
  SchoolStoreProduct,
  ProductType,
  PublicationState,
  ProductStatus,
  DEFAULT_ORG_ID,
} from '../../types/store';
import { SEED_STORE_PRODUCTS } from './mockStoreData';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_school_store_products_v1';

class StoreCatalogService {
  private products: SchoolStoreProduct[] = [];

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          this.products = JSON.parse(stored);
          return;
        } catch (e) {
          console.warn('Failed to parse stored store products, falling back to seed data', e);
        }
      }
    }
    this.products = [...SEED_STORE_PRODUCTS];
    this.persist();
  }

  private persist(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.products));
      } catch (e) {
        console.error('Failed to persist store products', e);
      }
    }
  }

  public generateProductNumber(): string {
    const year = new Date().getFullYear();
    const count = this.products.length + 1;
    return `TGG-STR-PRD-${year}-${String(count).padStart(6, '0')}`;
  }

  public getProducts(params?: {
    organizationId?: string;
    campusId?: string;
    productType?: ProductType;
    category?: string;
    publicationState?: PublicationState;
    status?: ProductStatus;
    search?: string;
    approvedForAdmissionsPack?: boolean;
    onlyPublished?: boolean;
  }): SchoolStoreProduct[] {
    const orgId = params?.organizationId || DEFAULT_ORG_ID;

    return this.products.filter((p) => {
      if (p.organizationId !== orgId) return false;
      if (params?.campusId && params.campusId !== 'all') {
        const appliesToCampus =
          p.campusApplicability.includes('all') ||
          p.campusApplicability.includes(params.campusId);
        if (!appliesToCampus) return false;
      }
      if (params?.productType && p.productType !== params.productType) return false;
      if (params?.category && p.category.toLowerCase() !== params.category.toLowerCase()) return false;
      if (params?.publicationState && p.publicationState !== params.publicationState) return false;
      if (params?.onlyPublished && p.publicationState !== 'PUBLISHED') return false;
      if (params?.status && p.status !== params.status) return false;
      if (params?.approvedForAdmissionsPack !== undefined && p.approvedForAdmissionsPack !== params.approvedForAdmissionsPack) return false;
      if (typeof params?.search === 'string' && params.search.trim()) {
        const q = params.search.trim().toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesCode = p.productCode.toLowerCase().includes(q);
        const matchesCat = p.category.toLowerCase().includes(q);
        const matchesDesc = p.description.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesCat && !matchesDesc) return false;
      }
      return true;
    });
  }

  public getProductById(id: string, orgId: string = DEFAULT_ORG_ID): SchoolStoreProduct | undefined {
    return this.products.find((p) => p.id === id && p.organizationId === orgId);
  }

  public getCategories(orgId: string = DEFAULT_ORG_ID): string[] {
    const cats = new Set<string>();
    this.products
      .filter((p) => p.organizationId === orgId)
      .forEach((p) => cats.add(p.category));
    return Array.from(cats);
  }

  public createProduct(
    payload: Omit<SchoolStoreProduct, 'id' | 'productNumber' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): SchoolStoreProduct {
    const orgId = session?.organizationId || payload.organizationId || DEFAULT_ORG_ID;
    const now = new Date().toISOString();

    const newProduct: SchoolStoreProduct = {
      ...payload,
      id: `prd-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      productNumber: this.generateProductNumber(),
      organizationId: orgId,
      createdAt: now,
      updatedAt: now,
    };

    this.products.push(newProduct);
    this.persist();

    if (session) {
      auditService.logAction(session, 'CREATE', 'store_product', newProduct.id, newProduct.name, {
        productNumber: newProduct.productNumber,
        name: newProduct.name,
        type: newProduct.productType,
      });
    }

    return newProduct;
  }

  public updateProduct(
    id: string,
    updates: Partial<SchoolStoreProduct>,
    session?: UserSession | null
  ): SchoolStoreProduct {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) throw new Error(`Product ${id} not found.`);

    this.products[index] = {
      ...this.products[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.persist();

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_product', id, this.products[index].name, updates);
    }

    return this.products[index];
  }

  public updatePublicationState(
    id: string,
    newState: PublicationState,
    session?: UserSession | null
  ): SchoolStoreProduct {
    const product = this.getProductById(id);
    if (!product) throw new Error(`Product ${id} not found.`);

    const now = new Date().toISOString();
    const updates: Partial<SchoolStoreProduct> = {
      publicationState: newState,
      updatedAt: now,
    };

    if (newState === 'PUBLISHED') {
      updates.publishedAt = now;
      if (session) updates.approvedBy = session.fullName;
    }

    return this.updateProduct(id, updates, session);
  }

  public resetToSeeds(): void {
    this.products = [...SEED_STORE_PRODUCTS];
    this.persist();
  }
}

export const storeCatalogService = new StoreCatalogService();

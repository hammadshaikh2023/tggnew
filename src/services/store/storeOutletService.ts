/**
 * The Great Garden School OS - Phase 21B
 * School Store Outlets Service
 */

import {
  SchoolStoreOutlet,
  OutletType,
  OutletStatus,
  CollectionWindow,
  DEFAULT_ORG_ID,
  DEFAULT_CAMPUS_ID,
} from '../../types/store';
import { SEED_STORE_OUTLETS } from './mockStoreData';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_school_store_outlets_v1';

class StoreOutletService {
  private outlets: SchoolStoreOutlet[] = [];

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          this.outlets = JSON.parse(stored);
          return;
        } catch (e) {
          console.warn('Failed to parse stored store outlets, falling back to seed data', e);
        }
      }
    }
    this.outlets = [...SEED_STORE_OUTLETS];
    this.persist();
  }

  private persist(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.outlets));
      } catch (e) {
        console.error('Failed to persist store outlets', e);
      }
    }
  }

  public generateOutletNumber(): string {
    const year = new Date().getFullYear();
    const count = this.outlets.length + 1;
    return `TGG-STR-OUT-${year}-${String(count).padStart(6, '0')}`;
  }

  public getOutlets(params?: {
    organizationId?: string;
    campusId?: string;
    status?: OutletStatus;
    type?: OutletType;
  }): SchoolStoreOutlet[] {
    const orgId = params?.organizationId || DEFAULT_ORG_ID;
    return this.outlets.filter((out) => {
      if (out.organizationId !== orgId) return false;
      if (params?.campusId && params.campusId !== 'all' && out.campusId !== params.campusId) return false;
      if (params?.status && out.status !== params.status) return false;
      if (params?.type && out.outletType !== params.type) return false;
      return true;
    });
  }

  public getOutletById(id: string, orgId: string = DEFAULT_ORG_ID): SchoolStoreOutlet | undefined {
    return this.outlets.find((out) => out.id === id && out.organizationId === orgId);
  }

  public createOutlet(
    payload: {
      campusId: string;
      outletCode: string;
      name: string;
      outletType: OutletType;
      locationReference: string;
      operatingHours: string;
      collectionWindows: CollectionWindow[];
      currency?: string;
      status?: OutletStatus;
    },
    session?: UserSession | null
  ): SchoolStoreOutlet {
    const orgId = session?.organizationId || DEFAULT_ORG_ID;
    const now = new Date().toISOString();

    const newOutlet: SchoolStoreOutlet = {
      id: `str-out-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      outletNumber: this.generateOutletNumber(),
      organizationId: orgId,
      campusId: payload.campusId || DEFAULT_CAMPUS_ID,
      outletCode: payload.outletCode.toUpperCase().trim(),
      name: payload.name.trim(),
      outletType: payload.outletType,
      locationReference: payload.locationReference.trim(),
      operatingHours: payload.operatingHours.trim(),
      collectionWindows: payload.collectionWindows || [],
      currency: payload.currency || 'USD',
      status: payload.status || 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.outlets.push(newOutlet);
    this.persist();

    if (session) {
      auditService.logAction(session, 'CREATE', 'store_outlet', newOutlet.id, newOutlet.name, {
        outletNumber: newOutlet.outletNumber,
        name: newOutlet.name,
      });
    }

    return newOutlet;
  }

  public updateOutlet(
    id: string,
    updates: Partial<SchoolStoreOutlet>,
    session?: UserSession | null
  ): SchoolStoreOutlet {
    const index = this.outlets.findIndex((o) => o.id === id);
    if (index === -1) throw new Error(`Outlet ${id} not found.`);

    this.outlets[index] = {
      ...this.outlets[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.persist();

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_outlet', id, this.outlets[index].name, updates);
    }

    return this.outlets[index];
  }

  public resetToSeeds(): void {
    this.outlets = [...SEED_STORE_OUTLETS];
    this.persist();
  }
}

export const storeOutletService = new StoreOutletService();

/**
 * The Great Garden School OS - Phase 21B
 * School Store Academic Supply Bundles Service
 */

import {
  SchoolStoreBundle,
  BundleType,
  PublicationState,
  DEFAULT_ORG_ID,
  DEFAULT_CAMPUS_ID,
} from '../../types/store';
import { SEED_STORE_BUNDLES } from './mockStoreData';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_school_store_bundles_v1';

class StoreBundleService {
  private bundles: SchoolStoreBundle[] = [];

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          this.bundles = JSON.parse(stored);
          return;
        } catch (e) {
          console.warn('Failed to parse stored bundles, falling back to seed data', e);
        }
      }
    }
    this.bundles = [...SEED_STORE_BUNDLES];
    this.persist();
  }

  private persist(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.bundles));
      } catch (e) {
        console.error('Failed to persist store bundles', e);
      }
    }
  }

  public generateBundleNumber(): string {
    const year = new Date().getFullYear();
    const count = this.bundles.length + 1;
    return `TGG-STR-BND-${year}-${String(count).padStart(6, '0')}`;
  }

  public getBundles(params?: {
    organizationId?: string;
    campusId?: string;
    gradeLevel?: string;
    bundleType?: BundleType;
    publicationState?: PublicationState;
    academicYearId?: string;
  }): SchoolStoreBundle[] {
    const orgId = params?.organizationId || DEFAULT_ORG_ID;

    return this.bundles.filter((b) => {
      if (b.organizationId !== orgId) return false;
      if (params?.campusId && params.campusId !== 'all' && b.campusId && b.campusId !== params.campusId) return false;
      if (params?.gradeLevel && params.gradeLevel !== 'all' && b.gradeLevel !== params.gradeLevel) return false;
      if (params?.bundleType && b.bundleType !== params.bundleType) return false;
      if (params?.publicationState && b.publicationState !== params.publicationState) return false;
      if (params?.academicYearId && b.academicYearId !== params.academicYearId) return false;
      return true;
    });
  }

  public getBundleById(id: string, orgId: string = DEFAULT_ORG_ID): SchoolStoreBundle | undefined {
    return this.bundles.find((b) => b.id === id && b.organizationId === orgId);
  }

  public createBundle(
    payload: Omit<SchoolStoreBundle, 'id' | 'bundleNumber' | 'version' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): SchoolStoreBundle {
    const orgId = session?.organizationId || payload.organizationId || DEFAULT_ORG_ID;
    const now = new Date().toISOString();

    const newBundle: SchoolStoreBundle = {
      ...payload,
      id: `bnd-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      bundleNumber: this.generateBundleNumber(),
      organizationId: orgId,
      campusId: payload.campusId || DEFAULT_CAMPUS_ID,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.bundles.push(newBundle);
    this.persist();

    if (session) {
      auditService.logAction(session, 'CREATE', 'store_bundle', newBundle.id, newBundle.name, {
        bundleNumber: newBundle.bundleNumber,
        name: newBundle.name,
        gradeLevel: newBundle.gradeLevel,
      });
    }

    return newBundle;
  }

  public updateBundle(
    id: string,
    updates: Partial<Omit<SchoolStoreBundle, 'id' | 'bundleNumber' | 'createdAt'>>,
    session?: UserSession | null
  ): SchoolStoreBundle {
    const index = this.bundles.findIndex((b) => b.id === id);
    if (index === -1) throw new Error(`Bundle ${id} not found.`);

    const current = this.bundles[index];
    // Bump version upon modification to preserve historical bundle audit trail
    const newVersion = current.version + 1;
    const now = new Date().toISOString();

    this.bundles[index] = {
      ...current,
      ...updates,
      version: newVersion,
      updatedAt: now,
    };

    this.persist();

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_bundle', id, this.bundles[index].name, {
        previousVersion: current.version,
        newVersion,
      });
    }

    return this.bundles[index];
  }

  public publishBundle(id: string, session?: UserSession | null): SchoolStoreBundle {
    const bundle = this.getBundleById(id);
    if (!bundle) throw new Error(`Bundle ${id} not found.`);

    return this.updateBundle(
      id,
      {
        publicationState: 'PUBLISHED',
        publishedAt: new Date().toISOString(),
      },
      session
    );
  }

  public resetToSeeds(): void {
    this.bundles = [...SEED_STORE_BUNDLES];
    this.persist();
  }
}

export const storeBundleService = new StoreBundleService();

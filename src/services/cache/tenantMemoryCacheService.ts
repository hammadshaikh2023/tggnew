/**
 * The Great Garden School OS - Tenant-Isolated Memory Cache Service
 * Phase 22D: Scalability, Cross-Tenant Isolation, LRU Eviction & Granular Invalidation
 */

import { UserSession } from '../../types/auth';
import { BoundedLRUCache } from '../../utils/performanceUtils';

export type CacheCategory =
  | 'EXECUTIVE_METRICS'
  | 'REPORT_METRICS'
  | 'SHORT_LIVED'
  | 'STUDENT_INDEX';

export const CATEGORY_TTLS: Record<CacheCategory, number> = {
  EXECUTIVE_METRICS: 60_000, // 1 minute
  REPORT_METRICS: 120_000,   // 2 minutes
  SHORT_LIVED: 15_000,       // 15 seconds
  STUDENT_INDEX: 300_000,    // 5 minutes
};

export interface TenantCacheStats {
  size: number;
  hits: number;
  misses: number;
  invalidations: number;
}

export class TenantMemoryCacheService {
  private static instance: TenantMemoryCacheService;
  private lruCache: BoundedLRUCache<string, any>;
  private hits: number = 0;
  private misses: number = 0;
  private invalidations: number = 0;

  private constructor() {
    this.lruCache = new BoundedLRUCache<string, any>(500, 60_000);
  }

  public static getInstance(): TenantMemoryCacheService {
    if (!TenantMemoryCacheService.instance) {
      TenantMemoryCacheService.instance = new TenantMemoryCacheService();
    }
    return TenantMemoryCacheService.instance;
  }

  /**
   * Generates a canonical, multi-tenant composite cache key.
   */
  public buildKey(
    orgId: string,
    partition: string,
    subKey: string,
    campusId: string = 'all',
    role: string = 'all'
  ): string {
    const cleanOrg = orgId.trim();
    const cleanCampus = campusId.trim();
    const cleanRole = role.trim();
    const cleanPartition = partition.trim();
    const cleanSubKey = subKey.trim();
    return `org:${cleanOrg}#campus:${cleanCampus}#role:${cleanRole}#part:${cleanPartition}#key:${cleanSubKey}`;
  }

  /**
   * Safe getter: verifies tenant context and returns cached value if valid.
   */
  public get<T>(
    session: UserSession | null | undefined,
    partition: string,
    subKey: string,
    campusOverride?: string
  ): T | undefined {
    if (!session || !session.organizationId) {
      this.misses++;
      return undefined;
    }

    const effectiveCampus = campusOverride || session.campusId || 'all';

    const key = this.buildKey(
      session.organizationId,
      partition,
      subKey,
      effectiveCampus,
      session.activeRole
    );

    const val = this.lruCache.get(key) as T | undefined;
    if (val !== undefined) {
      this.hits++;
      return val;
    }
    this.misses++;
    return undefined;
  }

  /**
   * Safe setter: stores data in tenant partition with explicit category TTL.
   */
  public set<T>(
    session: UserSession | null | undefined,
    partition: string,
    subKey: string,
    value: T,
    category: CacheCategory = 'EXECUTIVE_METRICS',
    campusOverride?: string
  ): void {
    if (!session || !session.organizationId) return;

    // Reject caching confidential security or health data
    if (
      partition.includes('safeguard') ||
      partition.includes('secret') ||
      partition.includes('token') ||
      partition.includes('medical')
    ) {
      console.warn(`[PERF/CACHE] Rejected attempt to cache restricted partition: ${partition}`);
      return;
    }

    const effectiveCampus = campusOverride || session.campusId || 'all';

    const key = this.buildKey(
      session.organizationId,
      partition,
      subKey,
      effectiveCampus,
      session.activeRole
    );

    const ttlMs = CATEGORY_TTLS[category] || 30_000;
    this.lruCache.set(key, value, ttlMs);
  }

  /**
   * Invalidate all entries for a specific organization.
   */
  public invalidateOrganization(orgId: string): number {
    const prefix = `org:${orgId.trim()}#`;
    const count = this.lruCache.deleteMatching((k) => k.startsWith(prefix));
    this.invalidations += count;
    return count;
  }

  /**
   * Invalidate entries for a specific campus within an organization.
   */
  public invalidateCampus(orgId: string, campusId: string): number {
    const orgPrefix = `org:${orgId.trim()}#`;
    const campusToken = `#campus:${campusId.trim()}#`;
    const count = this.lruCache.deleteMatching(
      (k) => k.startsWith(orgPrefix) && k.includes(campusToken)
    );
    this.invalidations += count;
    return count;
  }

  /**
   * Invalidate a specific functional partition for an organization.
   */
  public invalidatePartition(orgId: string, partition: string): number {
    const orgPrefix = `org:${orgId.trim()}#`;
    const partToken = `#part:${partition.trim()}#`;
    const count = this.lruCache.deleteMatching(
      (k) => k.startsWith(orgPrefix) && k.includes(partToken)
    );
    this.invalidations += count;
    return count;
  }

  /**
   * Flushes entire cache.
   */
  public clearAll(): void {
    this.lruCache.clear();
    this.invalidations++;
  }

  /**
   * Diagnostic statistics for performance monitoring.
   */
  public getStats(): TenantCacheStats {
    return {
      size: this.lruCache.size(),
      hits: this.hits,
      misses: this.misses,
      invalidations: this.invalidations,
    };
  }
}

export const tenantMemoryCacheService = TenantMemoryCacheService.getInstance();

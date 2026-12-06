/**
 * The Great Garden School OS - Fixed Asset Profile Service
 * Phase 18D: Multi-tenant Fixed Asset Accounting Profiles,
 * linked to Phase 18A canonical SchoolAsset source of truth.
 * Handles NBV calculations, cost component additions, and balance tracking.
 */

import {
  FixedAssetAccountingProfile,
  CapitalizedCostComponent,
  FixedAssetAccountingStatus,
} from '../../types/fixedAssetAccounting';
import { SEED_FIXED_ASSET_PROFILES } from '../../db/fixedAssetAccountingSeeds';

const STORAGE_KEY = 'tgg_fixed_asset_profiles_v1';

export class FixedAssetProfileService {
  private profiles: FixedAssetAccountingProfile[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.profiles = JSON.parse(stored);
      } else {
        this.profiles = [...SEED_FIXED_ASSET_PROFILES];
        this.saveToStorage();
      }
    } catch {
      this.profiles = [...SEED_FIXED_ASSET_PROFILES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profiles));
    } catch {
      // quota handling
    }
  }

  public getProfiles(
    organizationId: string,
    campusId?: string,
    statusFilter?: FixedAssetAccountingStatus,
    assetClassFilter?: string,
    searchQuery?: string
  ): FixedAssetAccountingProfile[] {
    let result = this.profiles.filter((p) => p.organizationId === organizationId);

    if (campusId && campusId !== 'all') {
      result = result.filter((p) => p.campusId === campusId);
    }

    if (statusFilter) {
      result = result.filter((p) => p.accountingStatus === statusFilter);
    }

    if (assetClassFilter && assetClassFilter !== 'all') {
      result = result.filter((p) => p.assetClassId === assetClassFilter);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.assetNumber.toLowerCase().includes(q) ||
          p.assetName.toLowerCase().includes(q) ||
          p.assetTag.toLowerCase().includes(q) ||
          p.assetClassName.toLowerCase().includes(q) ||
          p.assetAccountId.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getProfileById(id: string): FixedAssetAccountingProfile | undefined {
    return this.profiles.find((p) => p.id === id);
  }

  public getProfileByAssetId(assetId: string): FixedAssetAccountingProfile | undefined {
    return this.profiles.find((p) => p.assetId === assetId);
  }

  public createProfile(profile: Omit<FixedAssetAccountingProfile, 'id' | 'createdAt' | 'updatedAt'>): FixedAssetAccountingProfile {
    const id = `fap_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();

    const netBookValueMinor = Math.max(
      0,
      profile.totalCapitalizedCostMinor - profile.accumulatedDepreciationMinor - profile.impairmentAmountMinor
    );

    const newProfile: FixedAssetAccountingProfile = {
      ...profile,
      id,
      netBookValueMinor,
      currentBookValueMinor: netBookValueMinor,
      createdAt: now,
      updatedAt: now,
    };

    this.profiles.unshift(newProfile);
    this.saveToStorage();
    return newProfile;
  }

  public updateProfile(id: string, updates: Partial<FixedAssetAccountingProfile>): FixedAssetAccountingProfile | null {
    const index = this.profiles.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const existing = this.profiles[index];
    const totalCost = updates.totalCapitalizedCostMinor !== undefined ? updates.totalCapitalizedCostMinor : existing.totalCapitalizedCostMinor;
    const accDepr = updates.accumulatedDepreciationMinor !== undefined ? updates.accumulatedDepreciationMinor : existing.accumulatedDepreciationMinor;
    const impairment = updates.impairmentAmountMinor !== undefined ? updates.impairmentAmountMinor : existing.impairmentAmountMinor;

    const netBookValueMinor = Math.max(0, totalCost - accDepr - impairment);

    const updated: FixedAssetAccountingProfile = {
      ...existing,
      ...updates,
      netBookValueMinor,
      currentBookValueMinor: netBookValueMinor,
      updatedAt: new Date().toISOString(),
    };

    this.profiles[index] = updated;
    this.saveToStorage();
    return updated;
  }

  public addCostComponent(
    profileId: string,
    component: Omit<CapitalizedCostComponent, 'id'>
  ): FixedAssetAccountingProfile | null {
    const profile = this.getProfileById(profileId);
    if (!profile) return null;

    const newComp: CapitalizedCostComponent = {
      ...component,
      id: `cmp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    };

    const costComponents = [...profile.costComponents, newComp];
    let totalCost = profile.originalCostMinor;
    let additionalCost = 0;

    costComponents.forEach((c) => {
      if (c.isCapitalized && c.sourceType !== 'PURCHASE_ORDER') {
        additionalCost += c.amountMinor;
      }
    });

    totalCost += additionalCost;

    return this.updateProfile(profileId, {
      costComponents,
      capitalizedAdditionalCostMinor: additionalCost,
      totalCapitalizedCostMinor: totalCost,
    });
  }

  public updateDepreciationBalances(
    profileId: string,
    additionalDepreciationMinor: number,
    runId: string,
    runDate: string
  ): FixedAssetAccountingProfile | null {
    const profile = this.getProfileById(profileId);
    if (!profile) return null;

    const newAccDepr = profile.accumulatedDepreciationMinor + additionalDepreciationMinor;
    const newNBV = Math.max(0, profile.totalCapitalizedCostMinor - newAccDepr - profile.impairmentAmountMinor);
    const newRemainingLife = Math.max(0, profile.remainingLifeMonths - 1);
    const newStatus: FixedAssetAccountingStatus = newNBV <= (profile.residualValueMinor || 0) ? 'FULLY_DEPRECIATED' : profile.accountingStatus;

    return this.updateProfile(profileId, {
      accumulatedDepreciationMinor: newAccDepr,
      netBookValueMinor: newNBV,
      remainingLifeMonths: newRemainingLife,
      accountingStatus: newStatus,
      lastDepreciationRunId: runId,
      lastDepreciationDate: runDate,
    });
  }

  public reverseDepreciationBalance(
    profileId: string,
    reversedDepreciationMinor: number
  ): FixedAssetAccountingProfile | null {
    const profile = this.getProfileById(profileId);
    if (!profile) return null;

    const newAccDepr = Math.max(0, profile.accumulatedDepreciationMinor - reversedDepreciationMinor);
    const newNBV = Math.max(0, profile.totalCapitalizedCostMinor - newAccDepr - profile.impairmentAmountMinor);
    const newRemainingLife = profile.remainingLifeMonths + 1;

    return this.updateProfile(profileId, {
      accumulatedDepreciationMinor: newAccDepr,
      netBookValueMinor: newNBV,
      remainingLifeMonths: newRemainingLife,
      accountingStatus: profile.accountingStatus === 'FULLY_DEPRECIATED' ? 'IN_SERVICE' : profile.accountingStatus,
    });
  }

  public getSummaryMetrics(organizationId: string, campusId?: string) {
    const profiles = this.getProfiles(organizationId, campusId);

    const activeProfiles = profiles.filter(
      (p) => p.accountingStatus === 'IN_SERVICE' || p.accountingStatus === 'IMPAIRED' || p.accountingStatus === 'CAPITALIZED'
    );

    const totalCapitalizedCostMinor = activeProfiles.reduce((acc, p) => acc + p.totalCapitalizedCostMinor, 0);
    const totalAccumulatedDepreciationMinor = activeProfiles.reduce((acc, p) => acc + p.accumulatedDepreciationMinor, 0);
    const totalNetBookValueMinor = activeProfiles.reduce((acc, p) => acc + p.netBookValueMinor, 0);
    const totalImpairmentMinor = activeProfiles.reduce((acc, p) => acc + p.impairmentAmountMinor, 0);

    const fullyDepreciatedCount = profiles.filter((p) => p.accountingStatus === 'FULLY_DEPRECIATED').length;
    const disposedCount = profiles.filter((p) => p.accountingStatus === 'DISPOSED' || p.accountingStatus === 'WRITTEN_OFF').length;

    // Asset count by class
    const countByClass: Record<string, { count: number; name: string; nbvMinor: number }> = {};
    activeProfiles.forEach((p) => {
      if (!countByClass[p.assetClassId]) {
        countByClass[p.assetClassId] = { count: 0, name: p.assetClassName, nbvMinor: 0 };
      }
      countByClass[p.assetClassId].count += 1;
      countByClass[p.assetClassId].nbvMinor += p.netBookValueMinor;
    });

    return {
      totalAssetsCount: profiles.length,
      activeCapitalizedCount: activeProfiles.length,
      fullyDepreciatedCount,
      disposedCount,
      totalCapitalizedCostMinor,
      totalAccumulatedDepreciationMinor,
      totalNetBookValueMinor,
      totalImpairmentMinor,
      countByClass,
    };
  }

  public resetToSeeds(): void {
    this.profiles = [...SEED_FIXED_ASSET_PROFILES];
    this.saveToStorage();
  }
}

export const fixedAssetProfileService = new FixedAssetProfileService();

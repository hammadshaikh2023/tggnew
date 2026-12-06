/**
 * The Great Garden School OS - Asset Adjustments & Reclassifications Service
 * Phase 18D: Asset Reclassifications, Useful Life Adjustments,
 * and Impairment Reviews with balanced General Ledger journal postings.
 */

import {
  AssetReclassification,
  AssetImpairmentReview,
} from '../../types/fixedAssetAccounting';
import { SEED_RECLASSIFICATIONS, SEED_IMPAIRMENT_REVIEWS } from '../../db/fixedAssetAccountingSeeds';
import { fixedAssetProfileService } from './fixedAssetProfileService';
import { assetJournalService } from './assetJournalService';

const RECLASSIFICATIONS_STORAGE_KEY = 'tgg_asset_reclassifications_v1';
const IMPAIRMENTS_STORAGE_KEY = 'tgg_asset_impairments_v1';

export class AssetAdjustmentService {
  private reclassifications: AssetReclassification[] = [];
  private impairments: AssetImpairmentReview[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const recStored = localStorage.getItem(RECLASSIFICATIONS_STORAGE_KEY);
      if (recStored) {
        this.reclassifications = JSON.parse(recStored);
      } else {
        this.reclassifications = [...SEED_RECLASSIFICATIONS];
      }

      const impStored = localStorage.getItem(IMPAIRMENTS_STORAGE_KEY);
      if (impStored) {
        this.impairments = JSON.parse(impStored);
      } else {
        this.impairments = [...SEED_IMPAIRMENT_REVIEWS];
      }
    } catch {
      this.reclassifications = [...SEED_RECLASSIFICATIONS];
      this.impairments = [...SEED_IMPAIRMENT_REVIEWS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(RECLASSIFICATIONS_STORAGE_KEY, JSON.stringify(this.reclassifications));
      localStorage.setItem(IMPAIRMENTS_STORAGE_KEY, JSON.stringify(this.impairments));
    } catch {
      // quota handling
    }
  }

  // ============================================================================
  // RECLASSIFICATIONS
  // ============================================================================

  public getReclassifications(organizationId: string, campusId?: string): AssetReclassification[] {
    let result = this.reclassifications.filter((r) => r.organizationId === organizationId);
    if (campusId && campusId !== 'all') {
      result = result.filter((r) => r.campusId === campusId);
    }
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createReclassification(
    params: Omit<AssetReclassification, 'id' | 'reclassificationNumber' | 'createdAt' | 'updatedAt'>,
    authorName: string
  ): { success: boolean; record?: AssetReclassification; journalNumber?: string; error?: string } {
    const profile = fixedAssetProfileService.getProfileByAssetId(params.assetId);
    if (!profile) return { success: false, error: 'Linked Fixed Asset profile not found' };

    const year = new Date().getFullYear();
    const count = this.reclassifications.length + 1;
    const reclassificationNumber = `TGG-REC-${year}-${String(count).padStart(6, '0')}`;
    const id = `rec_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();
    const today = now.split('T')[0];

    // Generate balanced reclassification journal
    // DR New Asset Account, CR Old Asset Account
    // DR Old Accumulated Depr, CR New Accumulated Depr (if acc depr > 0)
    const oldAssetAccCode = params.previousAssetAccountId.split(' ')[0];
    const newAssetAccCode = params.newAssetAccountId.split(' ')[0];

    const journalLines = [
      {
        id: `rec_jrn_dr_${Date.now()}`,
        accountId: newAssetAccCode,
        accountName: params.newAssetAccountId,
        debitMinor: profile.totalCapitalizedCostMinor,
        creditMinor: 0,
        assetId: params.assetId,
        assetNumber: params.assetNumber,
        description: `Reclassify asset cost to ${params.newAssetClassName}`,
      },
      {
        id: `rec_jrn_cr_${Date.now()}`,
        accountId: oldAssetAccCode,
        accountName: params.previousAssetAccountId,
        debitMinor: 0,
        creditMinor: profile.totalCapitalizedCostMinor,
        assetId: params.assetId,
        assetNumber: params.assetNumber,
        description: `Clear previous cost from ${params.previousAssetClassName}`,
      },
    ];

    if (profile.accumulatedDepreciationMinor > 0) {
      journalLines.push(
        {
          id: `rec_jrn_accum_dr_${Date.now()}`,
          accountId: `${oldAssetAccCode.slice(0, 3)}9`,
          accountName: `Accumulated Depreciation (${params.previousAssetClassName})`,
          debitMinor: profile.accumulatedDepreciationMinor,
          creditMinor: 0,
          assetId: params.assetId,
          assetNumber: params.assetNumber,
          description: `Transfer accumulated depreciation from previous class`,
        },
        {
          id: `rec_jrn_accum_cr_${Date.now()}`,
          accountId: `${newAssetAccCode.slice(0, 3)}9`,
          accountName: `Accumulated Depreciation (${params.newAssetClassName})`,
          debitMinor: 0,
          creditMinor: profile.accumulatedDepreciationMinor,
          assetId: params.assetId,
          assetNumber: params.assetNumber,
          description: `Apply accumulated depreciation to new class`,
        }
      );
    }

    const journalResult = assetJournalService.createJournal({
      organizationId: params.organizationId,
      campusId: params.campusId,
      campusName: params.campusName,
      fiscalPeriodKey: today.slice(0, 7),
      journalDate: today,
      sourceType: 'RECLASSIFICATION',
      sourceEntityId: id,
      sourceEntityNumber: reclassificationNumber,
      description: `Asset Reclassification: ${params.assetName} to ${params.newAssetClassName}`,
      currency: 'USD',
      lines: journalLines,
      status: 'POSTED',
      createdByName: authorName,
      postedByName: authorName,
      postedAt: now,
    });

    if (!journalResult.journal) {
      return { success: false, error: journalResult.error };
    }

    // Update profile
    fixedAssetProfileService.updateProfile(profile.id, {
      assetClassId: params.newAssetClassId,
      assetClassName: params.newAssetClassName,
      assetAccountId: params.newAssetAccountId,
      costCenterId: params.newCostCenterId || profile.costCenterId,
    });

    const newRecord: AssetReclassification = {
      ...params,
      id,
      reclassificationNumber,
      status: 'POSTED',
      journalEntryId: journalResult.journal.id,
      journalEntryNumber: journalResult.journal.journalNumber,
      submittedBy: authorName,
      submittedAt: now,
      approvedBy: authorName,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    this.reclassifications.unshift(newRecord);
    this.saveToStorage();
    return {
      success: true,
      record: newRecord,
      journalNumber: journalResult.journal.journalNumber,
    };
  }

  // ============================================================================
  // IMPAIRMENTS
  // ============================================================================

  public getImpairments(organizationId: string, campusId?: string): AssetImpairmentReview[] {
    let result = this.impairments.filter((i) => i.organizationId === organizationId);
    if (campusId && campusId !== 'all') {
      result = result.filter((i) => i.campusId === campusId);
    }
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public recordImpairment(
    params: Omit<AssetImpairmentReview, 'id' | 'reviewNumber' | 'impairmentLossMinor' | 'status' | 'createdAt' | 'updatedAt'>,
    authorName: string
  ): { success: boolean; record?: AssetImpairmentReview; journalNumber?: string; error?: string } {
    const profile = fixedAssetProfileService.getProfileByAssetId(params.assetId);
    if (!profile) return { success: false, error: 'Linked Fixed Asset profile not found' };

    const carryingAmountMinor = profile.netBookValueMinor;
    const impairmentLossMinor = Math.max(0, carryingAmountMinor - params.recoverableAmountMinor);

    if (impairmentLossMinor <= 0) {
      return {
        success: false,
        error: `Recoverable amount ($${(params.recoverableAmountMinor / 100).toFixed(2)}) is greater than or equal to carrying value ($${(carryingAmountMinor / 100).toFixed(2)}). No impairment loss to recognize.`,
      };
    }

    const year = new Date().getFullYear();
    const count = this.impairments.length + 1;
    const reviewNumber = `TGG-IMP-${year}-${String(count).padStart(6, '0')}`;
    const id = `imp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();
    const today = now.split('T')[0];

    // Balanced GL Journal:
    // DR Impairment Loss Expense (6810), CR Accumulated Impairment Allowance (1589)
    const journalResult = assetJournalService.createJournal({
      organizationId: params.organizationId,
      campusId: params.campusId,
      campusName: params.campusName,
      fiscalPeriodKey: today.slice(0, 7),
      journalDate: today,
      sourceType: 'IMPAIRMENT',
      sourceEntityId: id,
      sourceEntityNumber: reviewNumber,
      description: `Asset Impairment: ${params.assetName} (Loss recognized: $${(impairmentLossMinor / 100).toFixed(2)})`,
      currency: 'USD',
      lines: [
        {
          id: `imp_jrn_dr_${Date.now()}`,
          accountId: '6810',
          accountName: '6810 - Asset Impairment Loss Expense',
          debitMinor: impairmentLossMinor,
          creditMinor: 0,
          assetId: params.assetId,
          assetNumber: params.assetNumber,
          description: `Recognize impairment loss: ${params.reason}`,
        },
        {
          id: `imp_jrn_cr_${Date.now()}`,
          accountId: '1589',
          accountName: '1589 - Accumulated Impairment Allowance',
          debitMinor: 0,
          creditMinor: impairmentLossMinor,
          assetId: params.assetId,
          assetNumber: params.assetNumber,
          description: `Accumulated impairment for ${params.assetNumber}`,
        },
      ],
      status: 'POSTED',
      createdByName: authorName,
      postedByName: authorName,
      postedAt: now,
    });

    if (!journalResult.journal) {
      return { success: false, error: journalResult.error };
    }

    // Update profile impairment
    const totalImpairment = (profile.impairmentAmountMinor || 0) + impairmentLossMinor;
    fixedAssetProfileService.updateProfile(profile.id, {
      accountingStatus: 'IMPAIRED',
      impairmentAmountMinor: totalImpairment,
      netBookValueMinor: Math.max(0, profile.totalCapitalizedCostMinor - profile.accumulatedDepreciationMinor - totalImpairment),
    });

    const newReview: AssetImpairmentReview = {
      ...params,
      id,
      reviewNumber,
      carryingAmountMinor,
      impairmentLossMinor,
      status: 'POSTED',
      approvedBy: authorName,
      approvedAt: now,
      journalEntryId: journalResult.journal.id,
      journalEntryNumber: journalResult.journal.journalNumber,
      createdAt: now,
      updatedAt: now,
    };

    this.impairments.unshift(newReview);
    this.saveToStorage();
    return {
      success: true,
      record: newReview,
      journalNumber: journalResult.journal.journalNumber,
    };
  }

  // ============================================================================
  // USEFUL LIFE / SALVAGE ADJUSTMENT
  // ============================================================================

  public recalibrateUsefulLife(
    profileId: string,
    newUsefulLifeMonths: number,
    newResidualValueMinor: number,
    reason: string
  ): { success: boolean; error?: string } {
    const profile = fixedAssetProfileService.getProfileById(profileId);
    if (!profile) return { success: false, error: 'Profile not found' };

    const remainingLife = Math.max(1, newUsefulLifeMonths - (profile.usefulLifeMonths - profile.remainingLifeMonths));

    fixedAssetProfileService.updateProfile(profileId, {
      usefulLifeMonths: newUsefulLifeMonths,
      remainingLifeMonths: remainingLife,
      residualValueMinor: newResidualValueMinor,
      notes: `${profile.notes || ''}\n[${new Date().toISOString().split('T')[0]}] Useful life recalibrated to ${newUsefulLifeMonths} mo: ${reason}`,
    });

    return { success: true };
  }

  public resetToSeeds(): void {
    this.reclassifications = [...SEED_RECLASSIFICATIONS];
    this.impairments = [...SEED_IMPAIRMENT_REVIEWS];
    this.saveToStorage();
  }
}

export const assetAdjustmentService = new AssetAdjustmentService();

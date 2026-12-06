/**
 * The Great Garden School OS - Asset Disposal Service
 * Phase 18D: Asset Disposals, Sales, Scraps, Donations, Write-Offs,
 * Net Book Value Derecognition, Gain/Loss Calculation, and Balanced Disposal Journals.
 */

import {
  AssetDisposal,
  DisposalType,
  DisposalStatus,
} from '../../types/fixedAssetAccounting';
import { SEED_ASSET_DISPOSALS } from '../../db/fixedAssetAccountingSeeds';
import { fixedAssetProfileService } from './fixedAssetProfileService';
import { assetJournalService } from './assetJournalService';

const STORAGE_KEY = 'tgg_asset_disposals_v1';

export class AssetDisposalService {
  private disposals: AssetDisposal[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.disposals = JSON.parse(stored);
      } else {
        this.disposals = [...SEED_ASSET_DISPOSALS];
        this.saveToStorage();
      }
    } catch {
      this.disposals = [...SEED_ASSET_DISPOSALS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.disposals));
    } catch {
      // quota handling
    }
  }

  public getDisposals(
    organizationId: string,
    campusId?: string,
    typeFilter?: DisposalType,
    statusFilter?: DisposalStatus,
    searchQuery?: string
  ): AssetDisposal[] {
    let result = this.disposals.filter((d) => d.organizationId === organizationId);

    if (campusId && campusId !== 'all') {
      result = result.filter((d) => d.campusId === campusId);
    }

    if (typeFilter) {
      result = result.filter((d) => d.disposalType === typeFilter);
    }

    if (statusFilter) {
      result = result.filter((d) => d.status === statusFilter);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (d) =>
          d.disposalNumber.toLowerCase().includes(q) ||
          d.assetNumber.toLowerCase().includes(q) ||
          d.assetName.toLowerCase().includes(q) ||
          (d.buyerOrRecipientName && d.buyerOrRecipientName.toLowerCase().includes(q))
      );
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getDisposalById(id: string): AssetDisposal | undefined {
    return this.disposals.find((d) => d.id === id);
  }

  public calculateDisposalMetrics(
    profileId: string,
    grossProceedsMinor: number,
    sellingCostsMinor: number
  ) {
    const profile = fixedAssetProfileService.getProfileById(profileId);
    if (!profile) return null;

    const originalCapitalizedCostMinor = profile.totalCapitalizedCostMinor;
    const accumulatedDepreciationMinor = profile.accumulatedDepreciationMinor;
    const impairmentToDateMinor = profile.impairmentAmountMinor || 0;
    const netBookValueMinor = Math.max(0, originalCapitalizedCostMinor - accumulatedDepreciationMinor - impairmentToDateMinor);

    const netProceedsMinor = grossProceedsMinor - sellingCostsMinor;
    const gainLossAmountMinor = netProceedsMinor - netBookValueMinor;
    const isGain = gainLossAmountMinor >= 0;

    return {
      originalCapitalizedCostMinor,
      accumulatedDepreciationMinor,
      impairmentToDateMinor,
      netBookValueMinor,
      grossProceedsMinor,
      sellingCostsMinor,
      netProceedsMinor,
      gainLossAmountMinor,
      isGain,
    };
  }

  public createDisposal(
    params: Omit<AssetDisposal, 'id' | 'disposalNumber' | 'createdAt' | 'updatedAt'>
  ): AssetDisposal {
    const year = new Date().getFullYear();
    const count = this.disposals.length + 1;
    const disposalNumber = `TGG-DSP-${year}-${String(count).padStart(6, '0')}`;
    const id = `dsp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();

    const newDisposal: AssetDisposal = {
      ...params,
      id,
      disposalNumber,
      createdAt: now,
      updatedAt: now,
    };

    this.disposals.unshift(newDisposal);
    this.saveToStorage();
    return newDisposal;
  }

  public approveAndPostDisposal(
    disposalId: string,
    approverName: string,
    notes?: string
  ): { success: boolean; journalNumber?: string; error?: string } {
    const disposal = this.disposals.find((d) => d.id === disposalId);
    if (!disposal) return { success: false, error: 'Disposal record not found' };

    if (disposal.status === 'DISPOSED') {
      return { success: false, error: 'Asset is already disposed' };
    }

    const profile = fixedAssetProfileService.getProfileByAssetId(disposal.assetId);
    if (!profile) return { success: false, error: 'Linked Fixed Asset profile not found' };

    const now = new Date().toISOString();
    const today = now.split('T')[0];

    // Build balanced double-entry disposal journal
    // Debits:
    //  - Cash/Bank (1010) if net proceeds > 0
    //  - Accumulated Depreciation (15x9)
    //  - Impairment Allowance (if any)
    //  - Loss on Disposal (8100) if net proceeds < NBV
    // Credits:
    //  - Fixed Asset Account (15xx) original cost
    //  - Gain on Disposal (8100) if net proceeds > NBV
    //  - Cash/AP if net proceeds < 0 (i.e. removal fee exceeded proceeds)

    const journalLines = [];
    const assetAccountId = profile.assetAccountId.split(' ')[0];
    const accumAccountId = profile.accumulatedDepreciationAccountId.split(' ')[0];

    if (disposal.netProceedsMinor > 0) {
      journalLines.push({
        id: `dsp_jrn_dr_cash_${Date.now()}`,
        accountId: '1010',
        accountName: '1010 - Cash & Operating Bank Account',
        debitMinor: disposal.netProceedsMinor,
        creditMinor: 0,
        assetId: disposal.assetId,
        assetNumber: disposal.assetNumber,
        description: `Net proceeds from disposal of ${disposal.assetName}`,
      });
    }

    if (disposal.accumulatedDepreciationMinor > 0) {
      journalLines.push({
        id: `dsp_jrn_dr_accum_${Date.now()}`,
        accountId: accumAccountId,
        accountName: profile.accumulatedDepreciationAccountId,
        debitMinor: disposal.accumulatedDepreciationMinor,
        creditMinor: 0,
        assetId: disposal.assetId,
        assetNumber: disposal.assetNumber,
        description: `Derecognize accumulated depreciation for ${disposal.assetNumber}`,
      });
    }

    if (disposal.impairmentToDateMinor > 0) {
      journalLines.push({
        id: `dsp_jrn_dr_imp_${Date.now()}`,
        accountId: '1589',
        accountName: '1589 - Accumulated Impairment Allowance',
        debitMinor: disposal.impairmentToDateMinor,
        creditMinor: 0,
        assetId: disposal.assetId,
        assetNumber: disposal.assetNumber,
        description: `Clear impairment allowance for ${disposal.assetNumber}`,
      });
    }

    if (!disposal.isGain && disposal.gainLossAmountMinor < 0) {
      journalLines.push({
        id: `dsp_jrn_dr_loss_${Date.now()}`,
        accountId: '8100',
        accountName: '8100 - Loss on Fixed Asset Disposal',
        debitMinor: Math.abs(disposal.gainLossAmountMinor),
        creditMinor: 0,
        assetId: disposal.assetId,
        assetNumber: disposal.assetNumber,
        description: `Recognize loss on disposal for ${disposal.assetName}`,
      });
    }

    journalLines.push({
      id: `dsp_jrn_cr_asset_${Date.now()}`,
      accountId: assetAccountId,
      accountName: profile.assetAccountId,
      debitMinor: 0,
      creditMinor: disposal.originalCapitalizedCostMinor,
      assetId: disposal.assetId,
      assetNumber: disposal.assetNumber,
      description: `Derecognize historical cost for ${disposal.assetNumber}`,
    });

    if (disposal.isGain && disposal.gainLossAmountMinor > 0) {
      journalLines.push({
        id: `dsp_jrn_cr_gain_${Date.now()}`,
        accountId: '8100',
        accountName: '8100 - Gain on Fixed Asset Disposal',
        debitMinor: 0,
        creditMinor: disposal.gainLossAmountMinor,
        assetId: disposal.assetId,
        assetNumber: disposal.assetNumber,
        description: `Recognize gain on disposal for ${disposal.assetName}`,
      });
    }

    // Handle case where removal costs exceeded gross proceeds (net proceeds negative)
    if (disposal.netProceedsMinor < 0) {
      journalLines.push({
        id: `dsp_jrn_cr_ap_${Date.now()}`,
        accountId: '2110',
        accountName: '2110 - Accounts Payable Clearing (Hauling/Disposal Fee)',
        debitMinor: 0,
        creditMinor: Math.abs(disposal.netProceedsMinor),
        assetId: disposal.assetId,
        assetNumber: disposal.assetNumber,
        description: `Removal costs payable for ${disposal.assetNumber}`,
      });
    }

    // 1. Post Balanced Journal
    const journalResult = assetJournalService.createJournal({
      organizationId: disposal.organizationId,
      campusId: disposal.campusId,
      campusName: disposal.campusName,
      fiscalPeriodKey: today.slice(0, 7),
      journalDate: today,
      sourceType: 'DISPOSAL',
      sourceEntityId: disposal.id,
      sourceEntityNumber: disposal.disposalNumber,
      description: `Asset Disposal (${disposal.disposalType}): ${disposal.assetName} (${disposal.assetNumber})`,
      currency: 'USD',
      lines: journalLines,
      status: 'POSTED',
      createdByName: approverName,
      postedByName: approverName,
      postedAt: now,
    });

    if (!journalResult.journal) {
      return { success: false, error: journalResult.error };
    }

    // 2. Update Profile status
    fixedAssetProfileService.updateProfile(profile.id, {
      accountingStatus: disposal.disposalType === 'WRITE_OFF' ? 'WRITTEN_OFF' : 'DISPOSED',
      netBookValueMinor: 0,
      currentBookValueMinor: 0,
    });

    // 3. Update Disposal Record
    disposal.status = 'DISPOSED';
    disposal.authorizedBy = approverName;
    disposal.approvedAt = now;
    disposal.approvalNotes = notes;
    disposal.journalEntryId = journalResult.journal.id;
    disposal.journalEntryNumber = journalResult.journal.journalNumber;
    disposal.updatedAt = now;

    this.saveToStorage();
    return {
      success: true,
      journalNumber: journalResult.journal.journalNumber,
    };
  }

  public resetToSeeds(): void {
    this.disposals = [...SEED_ASSET_DISPOSALS];
    this.saveToStorage();
  }
}

export const assetDisposalService = new AssetDisposalService();

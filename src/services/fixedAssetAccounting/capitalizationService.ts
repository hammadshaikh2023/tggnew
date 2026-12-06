/**
 * The Great Garden School OS - Asset Capitalization Service
 * Phase 18D: Asset Capitalization Records, Multi-Component Cost Aggregation,
 * Capitalization Threshold Verification, Approval Workflow, and Balanced Journal Generation.
 */

import {
  AssetCapitalizationRecord,
  CapitalizationStatus,
  CapitalizedCostComponent,
} from '../../types/fixedAssetAccounting';
import { SEED_CAPITALIZATION_RECORDS, SEED_CAPITAL_ASSET_CLASSES } from '../../db/fixedAssetAccountingSeeds';
import { fixedAssetProfileService } from './fixedAssetProfileService';
import { assetJournalService } from './assetJournalService';

const STORAGE_KEY = 'tgg_asset_capitalizations_v1';

export class CapitalizationService {
  private records: AssetCapitalizationRecord[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.records = JSON.parse(stored);
      } else {
        this.records = [...SEED_CAPITALIZATION_RECORDS];
        this.saveToStorage();
      }
    } catch {
      this.records = [...SEED_CAPITALIZATION_RECORDS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch {
      // quota handling
    }
  }

  public getRecords(
    organizationId: string,
    campusId?: string,
    statusFilter?: CapitalizationStatus,
    searchQuery?: string
  ): AssetCapitalizationRecord[] {
    let result = this.records.filter((r) => r.organizationId === organizationId);

    if (campusId && campusId !== 'all') {
      result = result.filter((r) => r.campusId === campusId);
    }

    if (statusFilter) {
      result = result.filter((r) => r.status === statusFilter);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.recordNumber.toLowerCase().includes(q) ||
          r.assetNumber.toLowerCase().includes(q) ||
          r.assetName.toLowerCase().includes(q) ||
          r.sourceReference.toLowerCase().includes(q) ||
          (r.vendorName && r.vendorName.toLowerCase().includes(q))
      );
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getRecordById(id: string): AssetCapitalizationRecord | undefined {
    return this.records.find((r) => r.id === id);
  }

  public checkThreshold(classId: string, totalAmountMinor: number): { isAbove: boolean; thresholdMinor: number } {
    const assetClass = SEED_CAPITAL_ASSET_CLASSES.find((c) => c.id === classId);
    const thresholdMinor = assetClass?.capitalizationThresholdMinor || 100000; // $1,000 default
    return {
      isAbove: totalAmountMinor >= thresholdMinor,
      thresholdMinor,
    };
  }

  public createRecord(
    params: Omit<AssetCapitalizationRecord, 'id' | 'recordNumber' | 'createdAt' | 'updatedAt'>
  ): AssetCapitalizationRecord {
    const year = new Date().getFullYear();
    const count = this.records.length + 1;
    const recordNumber = `TGG-CAP-${year}-${String(count).padStart(6, '0')}`;
    const id = `cap_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();

    const newRecord: AssetCapitalizationRecord = {
      ...params,
      id,
      recordNumber,
      createdAt: now,
      updatedAt: now,
    };

    this.records.unshift(newRecord);
    this.saveToStorage();
    return newRecord;
  }

  public submitForApproval(id: string, submitterName: string): { success: boolean; error?: string } {
    const record = this.records.find((r) => r.id === id);
    if (!record) return { success: false, error: 'Record not found' };

    record.status = 'SUBMITTED';
    record.submittedBy = submitterName;
    record.submittedAt = new Date().toISOString();
    record.updatedAt = new Date().toISOString();

    this.saveToStorage();
    return { success: true };
  }

  public approveAndCapitalize(
    id: string,
    approverName: string,
    notes?: string
  ): { success: boolean; profileId?: string; journalNumber?: string; error?: string } {
    const record = this.records.find((r) => r.id === id);
    if (!record) return { success: false, error: 'Capitalization record not found' };

    if (record.status === 'CAPITALIZED') {
      return { success: false, error: 'Asset is already capitalized' };
    }

    const now = new Date().toISOString();
    const today = now.split('T')[0];

    // 1. Create or activate FixedAssetAccountingProfile
    let existingProfile = fixedAssetProfileService.getProfileByAssetId(record.assetId);
    let profileId = existingProfile?.id;

    if (!existingProfile) {
      const created = fixedAssetProfileService.createProfile({
        organizationId: record.organizationId,
        campusId: record.campusId,
        campusName: record.campusName,
        assetId: record.assetId,
        assetNumber: record.assetNumber,
        assetName: record.assetName,
        assetTag: `AST-${record.assetNumber.split('-').pop() || '000000'}`,
        assetClassId: record.assetClassId,
        assetClassName: record.assetClassName,
        isComponent: false,
        accountingStatus: 'IN_SERVICE',
        capitalizationStatus: 'CAPITALIZED',
        acquisitionDate: record.proposedInServiceDate || today,
        inServiceDate: record.proposedInServiceDate || today,
        capitalizationDate: today,
        originalCostMinor: record.acquisitionCostMinor,
        capitalizedAdditionalCostMinor: record.additionalCapitalizedCostMinor,
        totalCapitalizedCostMinor: record.totalCapitalizedAmountMinor,
        residualValueMinor: record.residualValueMinor,
        usefulLifeMonths: record.usefulLifeMonths,
        remainingLifeMonths: record.usefulLifeMonths,
        depreciationMethod: record.depreciationMethod,
        depreciationFrequency: 'MONTHLY',
        depreciationConvention: 'FULL_MONTH',
        accumulatedDepreciationMinor: 0,
        currentBookValueMinor: record.totalCapitalizedAmountMinor,
        impairmentAmountMinor: 0,
        netBookValueMinor: record.totalCapitalizedAmountMinor,
        currency: 'USD',
        depreciationBookId: record.depreciationBookId,
        depreciationBookName: 'Statutory Financial Book',
        assetAccountId: record.assetAccountId,
        accumulatedDepreciationAccountId: record.assetAccountId.replace('15', '15') + ' (Accumulated)',
        depreciationExpenseAccountId: '6510 - General Asset Depreciation Expense',
        gainLossAccountId: '8100 - Gain/Loss on Fixed Asset Disposal',
        costComponents: record.costComponents,
        sourceType: record.sourceType === 'DIRECT_ACQUISITION' ? 'DIRECT_CAPITALIZATION' : record.sourceType,
        sourceReference: record.sourceReference,
        capitalizationRecordId: record.id,
        capitalizationRecordNumber: record.recordNumber,
        notes: notes || 'Capitalized via Capitalization Service workflow',
      });
      profileId = created.id;
    } else {
      fixedAssetProfileService.updateProfile(existingProfile.id, {
        accountingStatus: 'IN_SERVICE',
        capitalizationStatus: 'CAPITALIZED',
        capitalizationDate: today,
        totalCapitalizedCostMinor: record.totalCapitalizedAmountMinor,
        netBookValueMinor: record.totalCapitalizedAmountMinor - existingProfile.accumulatedDepreciationMinor,
        capitalizationRecordId: record.id,
        capitalizationRecordNumber: record.recordNumber,
      });
    }

    // 2. Generate Balanced Double-Entry Journal: DR Fixed Asset (15xx), CR Clearing Account (2110)
    const journalResult = assetJournalService.createJournal({
      organizationId: record.organizationId,
      campusId: record.campusId,
      campusName: record.campusName,
      fiscalPeriodKey: today.slice(0, 7), // e.g. "2026-09"
      journalDate: today,
      sourceType: 'CAPITALIZATION',
      sourceEntityId: record.id,
      sourceEntityNumber: record.recordNumber,
      description: `Capitalize Fixed Asset: ${record.assetName} (${record.assetNumber})`,
      currency: 'USD',
      lines: [
        {
          id: `cap_ln_${Date.now()}_1`,
          accountId: record.assetAccountId.split(' ')[0],
          accountName: record.assetAccountId,
          debitMinor: record.totalCapitalizedAmountMinor,
          creditMinor: 0,
          assetId: record.assetId,
          assetNumber: record.assetNumber,
          description: `Capitalize Asset: ${record.assetName}`,
        },
        {
          id: `cap_ln_${Date.now()}_2`,
          accountId: record.clearingAccountId.split(' ')[0],
          accountName: record.clearingAccountId,
          debitMinor: 0,
          creditMinor: record.totalCapitalizedAmountMinor,
          assetId: record.assetId,
          assetNumber: record.assetNumber,
          description: `Clear acquisition liability for ${record.assetNumber}`,
        },
      ],
      status: 'POSTED',
      createdByName: approverName,
      postedByName: approverName,
      postedAt: now,
    });

    if (!journalResult.journal) {
      return { success: false, error: journalResult.error };
    }

    // 3. Update record with approval and journal linkage
    record.status = 'CAPITALIZED';
    record.approvedBy = approverName;
    record.approvedAt = now;
    record.journalEntryId = journalResult.journal.id;
    record.journalEntryNumber = journalResult.journal.journalNumber;
    record.reviewNotes = notes;
    record.updatedAt = now;

    this.saveToStorage();
    return {
      success: true,
      profileId,
      journalNumber: journalResult.journal.journalNumber,
    };
  }

  public rejectCapitalization(id: string, reason: string, reviewerName: string): { success: boolean; error?: string } {
    const record = this.records.find((r) => r.id === id);
    if (!record) return { success: false, error: 'Record not found' };

    record.status = 'REJECTED';
    record.rejectionReason = reason;
    record.approvedBy = reviewerName;
    record.approvedAt = new Date().toISOString();
    record.updatedAt = new Date().toISOString();

    this.saveToStorage();
    return { success: true };
  }

  public resetToSeeds(): void {
    this.records = [...SEED_CAPITALIZATION_RECORDS];
    this.saveToStorage();
  }
}

export const capitalizationService = new CapitalizationService();

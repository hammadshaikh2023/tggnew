/**
 * The Great Garden School OS - Depreciation Engine Service
 * Phase 18D: Multi-Book Depreciation Engine, Straight-Line & Declining-Balance,
 * Depreciation Run Generator, Review & Approval Workflow, Auto-GL Posting,
 * and Run Reversal Engine.
 */

import {
  DepreciationRun,
  AssetDepreciationScheduleEntry,
  DepreciationReversal,
  DepreciationRunStatus,
} from '../../types/fixedAssetAccounting';
import { SEED_DEPRECIATION_RUNS, SEED_DEPRECIATION_BOOKS } from '../../db/fixedAssetAccountingSeeds';
import { fixedAssetProfileService } from './fixedAssetProfileService';
import { assetJournalService } from './assetJournalService';

const STORAGE_KEY = 'tgg_depreciation_runs_v1';
const REVERSALS_STORAGE_KEY = 'tgg_depreciation_reversals_v1';

export class DepreciationEngineService {
  private runs: DepreciationRun[] = [];
  private reversals: DepreciationReversal[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.runs = JSON.parse(stored);
      } else {
        this.runs = [...SEED_DEPRECIATION_RUNS];
        this.saveToStorage();
      }

      const revStored = localStorage.getItem(REVERSALS_STORAGE_KEY);
      if (revStored) {
        this.reversals = JSON.parse(revStored);
      }
    } catch {
      this.runs = [...SEED_DEPRECIATION_RUNS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.runs));
      localStorage.setItem(REVERSALS_STORAGE_KEY, JSON.stringify(this.reversals));
    } catch {
      // quota handling
    }
  }

  public getRuns(
    organizationId: string,
    campusId?: string,
    bookId?: string,
    statusFilter?: DepreciationRunStatus
  ): DepreciationRun[] {
    let result = this.runs.filter((r) => r.organizationId === organizationId);

    if (campusId && campusId !== 'all') {
      result = result.filter((r) => !r.campusId || r.campusId === campusId);
    }

    if (bookId && bookId !== 'all') {
      result = result.filter((r) => r.depreciationBookId === bookId);
    }

    if (statusFilter) {
      result = result.filter((r) => r.status === statusFilter);
    }

    return result.sort((a, b) => new Date(b.calculationDate).getTime() - new Date(a.calculationDate).getTime());
  }

  public getRunById(id: string): DepreciationRun | undefined {
    return this.runs.find((r) => r.id === id);
  }

  public calculateDepreciationForPeriod(
    organizationId: string,
    periodKey: string, // "2026-09"
    bookId: string,
    preparerName: string,
    campusId?: string
  ): { run: DepreciationRun | null; error?: string } {
    // 1. Prevent duplicate active/posted runs for same period and book
    const existingPosted = this.runs.find(
      (r) =>
        r.organizationId === organizationId &&
        r.periodKey === periodKey &&
        r.depreciationBookId === bookId &&
        (r.status === 'POSTED' || r.status === 'REVIEW' || r.status === 'APPROVED') &&
        (!campusId || campusId === 'all' || r.campusId === campusId)
    );

    if (existingPosted) {
      return {
        run: null,
        error: `A depreciation run (${existingPosted.runNumber}) already exists for period ${periodKey} with status ${existingPosted.status}. Please review or reverse it first.`,
      };
    }

    const book = SEED_DEPRECIATION_BOOKS.find((b) => b.id === bookId) || SEED_DEPRECIATION_BOOKS[0];
    const profiles = fixedAssetProfileService.getProfiles(organizationId, campusId);

    // Eligible profiles: IN_SERVICE or IMPAIRED, not fully depreciated
    const eligibleProfiles = profiles.filter((p) => {
      if (p.accountingStatus !== 'IN_SERVICE' && p.accountingStatus !== 'IMPAIRED') return false;
      const depreciableCeiling = p.totalCapitalizedCostMinor - (p.residualValueMinor || 0) - (p.impairmentAmountMinor || 0);
      return p.accumulatedDepreciationMinor < depreciableCeiling && p.netBookValueMinor > (p.residualValueMinor || 0);
    });

    if (eligibleProfiles.length === 0) {
      return {
        run: null,
        error: 'No active assets found requiring depreciation for this period and book.',
      };
    }

    const year = new Date().getFullYear();
    const count = this.runs.length + 1;
    const runNumber = `TGG-DEP-${year}-${String(count).padStart(6, '0')}`;
    const runId = `dep_run_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();
    const today = now.split('T')[0];

    const entries: AssetDepreciationScheduleEntry[] = [];
    let totalDeprMinor = 0;

    for (const profile of eligibleProfiles) {
      const openingNBV = profile.netBookValueMinor;
      const depreciableBase = Math.max(0, profile.totalCapitalizedCostMinor - (profile.residualValueMinor || 0));

      let monthlyDeprMinor = 0;
      if (profile.depreciationMethod === 'DECLINING_BALANCE' || book.defaultMethod === 'DECLINING_BALANCE') {
        // Double Declining Balance Monthly
        const annualRate = 2 / (profile.usefulLifeMonths / 12);
        const monthlyRate = annualRate / 12;
        monthlyDeprMinor = Math.round(openingNBV * monthlyRate);
      } else {
        // Straight-Line Monthly
        monthlyDeprMinor = Math.round(depreciableBase / Math.max(1, profile.usefulLifeMonths));
      }

      // Cap at remaining depreciable value above residual value
      const remainingAboveResidual = Math.max(0, openingNBV - (profile.residualValueMinor || 0));
      monthlyDeprMinor = Math.min(monthlyDeprMinor, remainingAboveResidual);

      if (monthlyDeprMinor <= 0) continue;

      const closingNBV = openingNBV - monthlyDeprMinor;
      const newAccumulated = profile.accumulatedDepreciationMinor + monthlyDeprMinor;

      entries.push({
        id: `ent_${Date.now()}_${profile.id}`,
        accountingProfileId: profile.id,
        assetId: profile.assetId,
        assetNumber: profile.assetNumber,
        assetName: profile.assetName,
        depreciationBookId: book.id,
        periodKey,
        periodName: `${periodKey} Depreciation`,
        fiscalYear: parseInt(periodKey.split('-')[0], 10),
        openingNBVMinor: openingNBV,
        depreciationAmountMinor: monthlyDeprMinor,
        accumulatedDepreciationMinor: newAccumulated,
        closingNBVMinor: closingNBV,
        depreciationRunId: runId,
        depreciationRunNumber: runNumber,
        status: 'CALCULATED',
      });

      totalDeprMinor += monthlyDeprMinor;
    }

    const newRun: DepreciationRun = {
      id: runId,
      runNumber,
      organizationId,
      campusId: campusId && campusId !== 'all' ? campusId : undefined,
      depreciationBookId: book.id,
      depreciationBookName: book.name,
      periodKey,
      periodName: `${periodKey} Depreciation Run`,
      fiscalYear: parseInt(periodKey.split('-')[0], 10),
      calculationDate: today,
      status: 'REVIEW',
      totalAssetsProcessed: entries.length,
      totalDepreciationMinor: totalDeprMinor,
      currency: 'USD',
      entries,
      exceptionsCount: 0,
      preparedBy: preparerName,
      preparedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    this.runs.unshift(newRun);
    this.saveToStorage();
    return { run: newRun };
  }

  public approveRun(runId: string, approverName: string): { success: boolean; error?: string } {
    const run = this.runs.find((r) => r.id === runId);
    if (!run) return { success: false, error: 'Run not found' };

    run.status = 'APPROVED';
    run.approvedBy = approverName;
    run.approvedAt = new Date().toISOString();
    run.updatedAt = new Date().toISOString();

    this.saveToStorage();
    return { success: true };
  }

  public postRunToGL(runId: string, posterName: string): { success: boolean; journalNumber?: string; error?: string } {
    const run = this.runs.find((r) => r.id === runId);
    if (!run) return { success: false, error: 'Run not found' };

    if (run.status === 'POSTED') {
      return { success: false, error: 'Depreciation run is already posted to the General Ledger' };
    }

    const now = new Date().toISOString();
    const today = now.split('T')[0];

    // 1. Group depreciation amounts by asset class GL accounts
    // Expense Account -> Debit, Accumulated Depr Account -> Credit
    const expenseGroups: Record<string, { accountId: string; accountName: string; amountMinor: number }> = {};
    const accumGroups: Record<string, { accountId: string; accountName: string; amountMinor: number }> = {};

    for (const entry of run.entries) {
      const profile = fixedAssetProfileService.getProfileById(entry.accountingProfileId);
      const expenseAcc = profile?.depreciationExpenseAccountId || '6510 - Depreciation Expense IT Hardware';
      const accumAcc = profile?.accumulatedDepreciationAccountId || '1519 - Accumulated Depreciation IT Hardware';

      const expKey = expenseAcc.split(' ')[0];
      if (!expenseGroups[expKey]) {
        expenseGroups[expKey] = { accountId: expKey, accountName: expenseAcc, amountMinor: 0 };
      }
      expenseGroups[expKey].amountMinor += entry.depreciationAmountMinor;

      const accKey = accumAcc.split(' ')[0];
      if (!accumGroups[accKey]) {
        accumGroups[accKey] = { accountId: accKey, accountName: accumAcc, amountMinor: 0 };
      }
      accumGroups[accKey].amountMinor += entry.depreciationAmountMinor;
    }

    const journalLines = [
      ...Object.values(expenseGroups).map((g, idx) => ({
        id: `jrn_dep_dr_${Date.now()}_${idx}`,
        accountId: g.accountId,
        accountName: g.accountName,
        debitMinor: g.amountMinor,
        creditMinor: 0,
        description: `Depreciation Expense: ${run.periodKey} Run (${g.accountName})`,
      })),
      ...Object.values(accumGroups).map((g, idx) => ({
        id: `jrn_dep_cr_${Date.now()}_${idx}`,
        accountId: g.accountId,
        accountName: g.accountName,
        debitMinor: 0,
        creditMinor: g.amountMinor,
        description: `Accumulated Depreciation: ${run.periodKey} Run (${g.accountName})`,
      })),
    ];

    // 2. Create and Post Balanced GL Journal
    const journalResult = assetJournalService.createJournal({
      organizationId: run.organizationId,
      campusId: run.campusId || 'campus_tgg_main',
      campusName: run.campusName || 'Main Campus',
      fiscalPeriodKey: run.periodKey,
      journalDate: today,
      sourceType: 'DEPRECIATION',
      sourceEntityId: run.id,
      sourceEntityNumber: run.runNumber,
      description: `${run.depreciationBookName}: Period ${run.periodKey} (${run.totalAssetsProcessed} Assets Processed)`,
      currency: run.currency,
      lines: journalLines,
      status: 'POSTED',
      createdByName: posterName,
      postedByName: posterName,
      postedAt: now,
    });

    if (!journalResult.journal) {
      return { success: false, error: journalResult.error };
    }

    // 3. Update all FixedAssetAccountingProfiles balances
    for (const entry of run.entries) {
      entry.status = 'POSTED';
      entry.postedAt = now;
      entry.journalEntryId = journalResult.journal.id;
      entry.journalEntryNumber = journalResult.journal.journalNumber;

      fixedAssetProfileService.updateDepreciationBalances(
        entry.accountingProfileId,
        entry.depreciationAmountMinor,
        run.id,
        today
      );
    }

    // 4. Update Run record
    run.status = 'POSTED';
    run.postedBy = posterName;
    run.postedAt = now;
    run.journalEntryId = journalResult.journal.id;
    run.journalEntryNumber = journalResult.journal.journalNumber;
    run.updatedAt = now;

    this.saveToStorage();
    return {
      success: true,
      journalNumber: journalResult.journal.journalNumber,
    };
  }

  public reverseRun(
    runId: string,
    reverserName: string,
    reason: string
  ): { success: boolean; reversalJournalNumber?: string; error?: string } {
    const run = this.runs.find((r) => r.id === runId);
    if (!run) return { success: false, error: 'Run not found' };

    if (run.status !== 'POSTED') {
      return { success: false, error: 'Only posted depreciation runs can be reversed' };
    }

    if (!run.journalEntryId) {
      return { success: false, error: 'Run does not have a linked GL journal to reverse' };
    }

    // 1. Reverse the GL Journal
    const journalReversal = assetJournalService.reverseJournal(run.journalEntryId, reason, reverserName);
    if (!journalReversal.reversalJournal) {
      return { success: false, error: journalReversal.error };
    }

    // 2. Restore asset profile balances
    for (const entry of run.entries) {
      entry.status = 'REVERSED';
      fixedAssetProfileService.reverseDepreciationBalance(
        entry.accountingProfileId,
        entry.depreciationAmountMinor
      );
    }

    // 3. Record Reversal audit log
    const reversalCount = this.reversals.length + 1;
    const reversalRecord: DepreciationReversal = {
      id: `rev_${Date.now()}`,
      reversalNumber: `TGG-REV-${new Date().getFullYear()}-${String(reversalCount).padStart(6, '0')}`,
      depreciationRunId: run.id,
      depreciationRunNumber: run.runNumber,
      reason,
      reversalJournalId: journalReversal.reversalJournal.id,
      reversalJournalNumber: journalReversal.reversalJournal.journalNumber,
      authorizedBy: reverserName,
      reversedAt: new Date().toISOString(),
    };
    this.reversals.unshift(reversalRecord);

    // 4. Update Run status
    run.status = 'REVERSED';
    run.reversedBy = reverserName;
    run.reversedAt = new Date().toISOString();
    run.reversalReason = reason;
    run.updatedAt = new Date().toISOString();

    this.saveToStorage();
    return {
      success: true,
      reversalJournalNumber: journalReversal.reversalJournal.journalNumber,
    };
  }

  public resetToSeeds(): void {
    this.runs = [...SEED_DEPRECIATION_RUNS];
    this.reversals = [];
    this.saveToStorage();
  }
}

export const depreciationEngineService = new DepreciationEngineService();

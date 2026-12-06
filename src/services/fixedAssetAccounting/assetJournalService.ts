/**
 * The Great Garden School OS - Asset Journal Service
 * Phase 18D: Multi-tenant General Ledger Balanced Double-Entry Engine.
 * Enforces total debits = total credits, source entity traceability,
 * posting and reversal workflows.
 */

import {
  AssetJournalEntry,
  AssetJournalLine,
  AssetJournalSourceType,
  AssetJournalStatus,
} from '../../types/fixedAssetAccounting';
import { SEED_ASSET_JOURNALS } from '../../db/fixedAssetAccountingSeeds';

const STORAGE_KEY = 'tgg_asset_journals_v1';

export class AssetJournalService {
  private journals: AssetJournalEntry[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.journals = JSON.parse(stored);
      } else {
        this.journals = [...SEED_ASSET_JOURNALS];
        this.saveToStorage();
      }
    } catch {
      this.journals = [...SEED_ASSET_JOURNALS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.journals));
    } catch {
      // quota handling
    }
  }

  public getJournals(
    organizationId: string,
    campusId?: string,
    sourceTypeFilter?: AssetJournalSourceType,
    statusFilter?: AssetJournalStatus,
    fiscalPeriodFilter?: string,
    searchQuery?: string
  ): AssetJournalEntry[] {
    let result = this.journals.filter((j) => j.organizationId === organizationId);

    if (campusId && campusId !== 'all') {
      result = result.filter((j) => j.campusId === campusId);
    }

    if (sourceTypeFilter) {
      result = result.filter((j) => j.sourceType === sourceTypeFilter);
    }

    if (statusFilter) {
      result = result.filter((j) => j.status === statusFilter);
    }

    if (fiscalPeriodFilter && fiscalPeriodFilter !== 'all') {
      result = result.filter((j) => j.fiscalPeriodKey === fiscalPeriodFilter);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (j) =>
          j.journalNumber.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.sourceEntityNumber.toLowerCase().includes(q) ||
          j.lines.some((l) => l.accountName.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))
      );
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getJournalById(id: string): AssetJournalEntry | undefined {
    return this.journals.find((j) => j.id === id);
  }

  public getJournalBySource(sourceEntityId: string): AssetJournalEntry | undefined {
    return this.journals.find((j) => j.sourceEntityId === sourceEntityId);
  }

  public createJournal(
    entry: Omit<AssetJournalEntry, 'id' | 'journalNumber' | 'totalDebitMinor' | 'totalCreditMinor' | 'isBalanced' | 'createdAt'>
  ): { journal: AssetJournalEntry | null; error?: string } {
    const totalDebitMinor = entry.lines.reduce((sum, l) => sum + (l.debitMinor || 0), 0);
    const totalCreditMinor = entry.lines.reduce((sum, l) => sum + (l.creditMinor || 0), 0);

    const isBalanced = totalDebitMinor === totalCreditMinor;
    if (!isBalanced) {
      return {
        journal: null,
        error: `Journal is unbalanced! Total debits ($${(totalDebitMinor / 100).toFixed(2)}) must equal total credits ($${(totalCreditMinor / 100).toFixed(2)}). Variance: $${(Math.abs(totalDebitMinor - totalCreditMinor) / 100).toFixed(2)}`,
      };
    }

    const year = new Date().getFullYear();
    const count = this.journals.length + 1;
    const journalNumber = `TGG-JRN-${year}-${String(count).padStart(6, '0')}`;
    const id = `jrn_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();

    const newJournal: AssetJournalEntry = {
      ...entry,
      id,
      journalNumber,
      totalDebitMinor,
      totalCreditMinor,
      isBalanced: true,
      createdAt: now,
    };

    this.journals.unshift(newJournal);
    this.saveToStorage();
    return { journal: newJournal };
  }

  public postJournal(id: string, postedByName: string): { success: boolean; error?: string } {
    const journal = this.journals.find((j) => j.id === id);
    if (!journal) return { success: false, error: 'Journal not found' };

    if (!journal.isBalanced) {
      return { success: false, error: 'Cannot post unbalanced journal' };
    }

    journal.status = 'POSTED';
    journal.postedByName = postedByName;
    journal.postedAt = new Date().toISOString();

    this.saveToStorage();
    return { success: true };
  }

  public reverseJournal(
    id: string,
    reversalReason: string,
    reversedByName: string
  ): { reversalJournal: AssetJournalEntry | null; error?: string } {
    const journal = this.journals.find((j) => j.id === id);
    if (!journal) return { reversalJournal: null, error: 'Original journal not found' };

    if (journal.status !== 'POSTED') {
      return { reversalJournal: null, error: 'Only posted journals can be reversed' };
    }

    // Create reversing lines (swap debit and credit)
    const reversedLines: AssetJournalLine[] = journal.lines.map((l, idx) => ({
      ...l,
      id: `rev_ln_${Date.now()}_${idx}`,
      debitMinor: l.creditMinor,
      creditMinor: l.debitMinor,
      description: `Reversal: ${l.description}`,
    }));

    const result = this.createJournal({
      organizationId: journal.organizationId,
      campusId: journal.campusId,
      campusName: journal.campusName,
      fiscalPeriodKey: journal.fiscalPeriodKey,
      journalDate: new Date().toISOString().split('T')[0],
      sourceType: journal.sourceType,
      sourceEntityId: journal.sourceEntityId,
      sourceEntityNumber: journal.sourceEntityNumber,
      description: `Reversal of ${journal.journalNumber}: ${reversalReason}`,
      currency: journal.currency,
      lines: reversedLines,
      status: 'POSTED',
      createdByName: reversedByName,
      postedByName: reversedByName,
      postedAt: new Date().toISOString(),
    });

    if (!result.journal) {
      return { reversalJournal: null, error: result.error };
    }

    // Mark original as REVERSED
    journal.status = 'REVERSED';
    journal.reversalJournalId = result.journal.id;
    journal.reversalReason = reversalReason;

    this.saveToStorage();
    return { reversalJournal: result.journal };
  }

  public getLedgerSummary(organizationId: string, campusId?: string) {
    const journals = this.getJournals(organizationId, campusId);
    const postedJournals = journals.filter((j) => j.status === 'POSTED');

    const totalPostedDebitMinor = postedJournals.reduce((sum, j) => sum + j.totalDebitMinor, 0);
    const totalPostedCreditMinor = postedJournals.reduce((sum, j) => sum + j.totalCreditMinor, 0);

    // Breakdown by GL account
    const accountBalances: Record<string, { accountId: string; accountName: string; totalDebitMinor: number; totalCreditMinor: number; netMinor: number }> = {};

    postedJournals.forEach((j) => {
      j.lines.forEach((l) => {
        if (!accountBalances[l.accountId]) {
          accountBalances[l.accountId] = {
            accountId: l.accountId,
            accountName: l.accountName,
            totalDebitMinor: 0,
            totalCreditMinor: 0,
            netMinor: 0,
          };
        }
        accountBalances[l.accountId].totalDebitMinor += l.debitMinor;
        accountBalances[l.accountId].totalCreditMinor += l.creditMinor;
        accountBalances[l.accountId].netMinor =
          accountBalances[l.accountId].totalDebitMinor - accountBalances[l.accountId].totalCreditMinor;
      });
    });

    return {
      totalJournalsCount: journals.length,
      postedJournalsCount: postedJournals.length,
      pendingDraftCount: journals.filter((j) => j.status === 'DRAFT' || j.status === 'VALIDATED').length,
      totalPostedDebitMinor,
      totalPostedCreditMinor,
      accountBalances: Object.values(accountBalances),
    };
  }

  public resetToSeeds(): void {
    this.journals = [...SEED_ASSET_JOURNALS];
    this.saveToStorage();
  }
}

export const assetJournalService = new AssetJournalService();

/**
 * The Great Garden School OS - Asset Reconciliation & Period-End Close Service
 * Phase 18D: Automated Sub-Ledger vs General Ledger Reconciliation Scanner,
 * Data Quality Audit Exceptions, and Period-End Close Checklist Workflow.
 */

import {
  ReconciliationException,
  PeriodEndChecklistItem,
} from '../../types/fixedAssetAccounting';
import {
  SEED_RECONCILIATION_EXCEPTIONS,
  SEED_PERIOD_END_CHECKLIST,
} from '../../db/fixedAssetAccountingSeeds';
import { SEED_SCHOOL_ASSETS } from '../../db/assetInventorySeeds';
import { fixedAssetProfileService } from './fixedAssetProfileService';
import { assetJournalService } from './assetJournalService';
import { depreciationEngineService } from './depreciationEngineService';

const EXCEPTIONS_STORAGE_KEY = 'tgg_reconciliation_exceptions_v1';
const CHECKLIST_STORAGE_KEY = 'tgg_period_end_checklist_v1';

export class AssetReconciliationService {
  private exceptions: ReconciliationException[] = [];
  private checklist: PeriodEndChecklistItem[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const excStored = localStorage.getItem(EXCEPTIONS_STORAGE_KEY);
      if (excStored) {
        this.exceptions = JSON.parse(excStored);
      } else {
        this.exceptions = [...SEED_RECONCILIATION_EXCEPTIONS];
        this.saveToStorage();
      }

      const chkStored = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (chkStored) {
        this.checklist = JSON.parse(chkStored);
      } else {
        this.checklist = [...SEED_PERIOD_END_CHECKLIST];
        this.saveToStorage();
      }
    } catch {
      this.exceptions = [...SEED_RECONCILIATION_EXCEPTIONS];
      this.checklist = [...SEED_PERIOD_END_CHECKLIST];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(EXCEPTIONS_STORAGE_KEY, JSON.stringify(this.exceptions));
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(this.checklist));
    } catch {
      // quota handling
    }
  }

  public getExceptions(statusFilter?: 'OPEN' | 'RESOLVED' | 'IGNORED'): ReconciliationException[] {
    if (statusFilter) {
      return this.exceptions.filter((e) => e.status === statusFilter);
    }
    return [...this.exceptions];
  }

  public getChecklist(): PeriodEndChecklistItem[] {
    return [...this.checklist].sort((a, b) => a.stepNumber - b.stepNumber);
  }

  public updateChecklistItem(
    stepNumber: number,
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FLAGGED',
    completedByName?: string,
    notes?: string
  ): { success: boolean } {
    const item = this.checklist.find((c) => c.stepNumber === stepNumber);
    if (!item) return { success: false };

    item.status = status;
    if (status === 'COMPLETED') {
      item.completedAt = new Date().toISOString();
      item.completedByName = completedByName || 'Finance Controller';
    }
    if (notes) {
      item.notes = notes;
    }

    this.saveToStorage();
    return { success: true };
  }

  public resolveException(id: string, resolverName: string): { success: boolean } {
    const exc = this.exceptions.find((e) => e.id === id);
    if (!exc) return { success: false };

    exc.status = 'RESOLVED';
    exc.resolvedAt = new Date().toISOString();
    exc.resolvedBy = resolverName;

    this.saveToStorage();
    return { success: true };
  }

  public runReconciliationScan(organizationId: string, campusId?: string): {
    scanCompletedAt: string;
    newExceptionsFound: number;
    openExceptionsCount: number;
    isBalanced: boolean;
  } {
    const now = new Date().toISOString();
    const newDetected: ReconciliationException[] = [];

    const profiles = fixedAssetProfileService.getProfiles(organizationId, campusId);
    const journals = assetJournalService.getJournals(organizationId, campusId);
    const runs = depreciationEngineService.getRuns(organizationId, campusId);

    // 1. Audit: Check for operational assets >= $1,000 without capitalized profile
    const operationalAssets = SEED_SCHOOL_ASSETS.filter(
      (a) => a.organizationId === organizationId && (!campusId || campusId === 'all' || a.campusId === campusId)
    );

    for (const opAsset of operationalAssets) {
      if ((opAsset.purchaseValueReference || 0) >= 1000) {
        const hasProfile = profiles.some((p) => p.assetId === opAsset.id && p.capitalizationStatus === 'CAPITALIZED');
        if (!hasProfile) {
          const exists = this.exceptions.some((e) => e.entityId === opAsset.id && e.status === 'OPEN');
          if (!exists) {
            newDetected.push({
              id: `exc_scan_${Date.now()}_${opAsset.id}`,
              exceptionType: 'OPERATIONAL_ASSET_MISSING_ACCOUNTING',
              severity: 'WARNING',
              title: `Operational Asset ${opAsset.name} ($${opAsset.purchaseValueReference.toFixed(2)}) Missing Capitalization`,
              description: `Physical asset ${opAsset.assetNumber} meets capitalization threshold but has no capitalized accounting profile.`,
              entityType: 'ASSET',
              entityId: opAsset.id,
              entityNumber: opAsset.assetNumber,
              suggestedAction: 'Create and submit Capitalization Record from operational asset register.',
              status: 'OPEN',
              detectedAt: now,
            });
          }
        }
      }
    }

    // 2. Audit: Check for negative net book values
    for (const p of profiles) {
      if (p.netBookValueMinor < 0) {
        const exists = this.exceptions.some((e) => e.entityId === p.id && e.status === 'OPEN');
        if (!exists) {
          newDetected.push({
            id: `exc_scan_${Date.now()}_${p.id}`,
            exceptionType: 'NEGATIVE_BOOK_VALUE',
            severity: 'CRITICAL',
            title: `Negative Net Book Value Detected on ${p.assetName}`,
            description: `Asset ${p.assetNumber} has carrying amount below zero ($${(p.netBookValueMinor / 100).toFixed(2)}).`,
            entityType: 'PROFILE',
            entityId: p.id,
            entityNumber: p.assetNumber,
            suggestedAction: 'Recalculate depreciation ceiling or reverse excessive depreciation run.',
            status: 'OPEN',
            detectedAt: now,
          });
        }
      }
    }

    // 3. Audit: Check for unposted depreciation runs in REVIEW status
    for (const run of runs) {
      if (run.status === 'REVIEW') {
        const exists = this.exceptions.some((e) => e.entityId === run.id && e.status === 'OPEN');
        if (!exists) {
          newDetected.push({
            id: `exc_scan_${Date.now()}_${run.id}`,
            exceptionType: 'UNPOSTED_DEPRECIATION',
            severity: 'WARNING',
            title: `Unposted Depreciation Run for Period ${run.periodKey}`,
            description: `Run ${run.runNumber} for $${(run.totalDepreciationMinor / 100).toFixed(2)} is pending GL posting.`,
            entityType: 'DEPRECIATION',
            entityId: run.id,
            entityNumber: run.runNumber,
            suggestedAction: 'Review entries and post depreciation run to General Ledger.',
            status: 'OPEN',
            detectedAt: now,
          });
        }
      }
    }

    // 4. Audit: Check for unbalanced journals
    for (const j of journals) {
      if (!j.isBalanced || j.totalDebitMinor !== j.totalCreditMinor) {
        const exists = this.exceptions.some((e) => e.entityId === j.id && e.status === 'OPEN');
        if (!exists) {
          newDetected.push({
            id: `exc_scan_${Date.now()}_${j.id}`,
            exceptionType: 'UNBALANCED_JOURNAL',
            severity: 'CRITICAL',
            title: `Unbalanced Journal Detected: ${j.journalNumber}`,
            description: `Debits ($${(j.totalDebitMinor / 100).toFixed(2)}) do not match Credits ($${(j.totalCreditMinor / 100).toFixed(2)}).`,
            entityType: 'JOURNAL',
            entityId: j.id,
            entityNumber: j.journalNumber,
            suggestedAction: 'Edit journal lines to ensure total debits equal total credits.',
            status: 'OPEN',
            detectedAt: now,
          });
        }
      }
    }

    if (newDetected.length > 0) {
      this.exceptions.unshift(...newDetected);
      this.saveToStorage();
    }

    const openExceptionsCount = this.exceptions.filter((e) => e.status === 'OPEN').length;
    const isBalanced = !this.exceptions.some((e) => e.status === 'OPEN' && e.severity === 'CRITICAL');

    return {
      scanCompletedAt: now,
      newExceptionsFound: newDetected.length,
      openExceptionsCount,
      isBalanced,
    };
  }

  public getHealthSummary(organizationId: string, campusId?: string) {
    const open = this.exceptions.filter((e) => e.status === 'OPEN');
    const critical = open.filter((e) => e.severity === 'CRITICAL');
    const warning = open.filter((e) => e.severity === 'WARNING');
    const completedSteps = this.checklist.filter((c) => c.status === 'COMPLETED').length;

    return {
      totalExceptions: this.exceptions.length,
      openExceptionsCount: open.length,
      criticalCount: critical.length,
      warningCount: warning.length,
      checklistProgress: {
        completed: completedSteps,
        total: this.checklist.length,
        percentage: Math.round((completedSteps / this.checklist.length) * 100),
      },
      isSubledgerTiedOut: critical.length === 0,
    };
  }

  public resetToSeeds(): void {
    this.exceptions = [...SEED_RECONCILIATION_EXCEPTIONS];
    this.checklist = [...SEED_PERIOD_END_CHECKLIST];
    this.saveToStorage();
  }
}

export const assetReconciliationService = new AssetReconciliationService();

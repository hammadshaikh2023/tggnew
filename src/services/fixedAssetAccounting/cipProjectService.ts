/**
 * The Great Garden School OS - Capital Work In Progress (CIP) Service
 * Phase 18D: CIP Project Tracking, Cost Accumulation, Budget vs Actual,
 * and Capitalization to Operating Fixed Asset with balanced CIP transfer journal.
 */

import {
  CapitalWorkInProgressProject,
  CIPCostItem,
  CIPProjectStatus,
} from '../../types/fixedAssetAccounting';
import { SEED_CIP_PROJECTS } from '../../db/fixedAssetAccountingSeeds';
import { fixedAssetProfileService } from './fixedAssetProfileService';
import { assetJournalService } from './assetJournalService';

const STORAGE_KEY = 'tgg_cip_projects_v1';

export class CIPProjectService {
  private projects: CapitalWorkInProgressProject[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.projects = JSON.parse(stored);
      } else {
        this.projects = [...SEED_CIP_PROJECTS];
        this.saveToStorage();
      }
    } catch {
      this.projects = [...SEED_CIP_PROJECTS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.projects));
    } catch {
      // quota handling
    }
  }

  public getProjects(
    organizationId: string,
    campusId?: string,
    statusFilter?: CIPProjectStatus,
    searchQuery?: string
  ): CapitalWorkInProgressProject[] {
    let result = this.projects.filter((p) => p.organizationId === organizationId);

    if (campusId && campusId !== 'all') {
      result = result.filter((p) => p.campusId === campusId);
    }

    if (statusFilter) {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.projectNumber.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.targetAssetClassName.toLowerCase().includes(q) ||
          p.projectManager.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getProjectById(id: string): CapitalWorkInProgressProject | undefined {
    return this.projects.find((p) => p.id === id);
  }

  public createProject(
    params: Omit<CapitalWorkInProgressProject, 'id' | 'projectNumber' | 'accumulatedCostsMinor' | 'costItems' | 'createdAt' | 'updatedAt'>
  ): CapitalWorkInProgressProject {
    const year = new Date().getFullYear();
    const count = this.projects.length + 1;
    const projectNumber = `TGG-CIP-${year}-${String(count).padStart(6, '0')}`;
    const id = `cip_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();

    const newProject: CapitalWorkInProgressProject = {
      ...params,
      id,
      projectNumber,
      accumulatedCostsMinor: 0,
      costItems: [],
      createdAt: now,
      updatedAt: now,
    };

    this.projects.unshift(newProject);
    this.saveToStorage();
    return newProject;
  }

  public addCostItem(
    projectId: string,
    item: Omit<CIPCostItem, 'id'>,
    loggerName: string
  ): { success: boolean; project?: CapitalWorkInProgressProject; error?: string } {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return { success: false, error: 'CIP Project not found' };

    if (project.status === 'CAPITALIZED' || project.status === 'CLOSED') {
      return { success: false, error: `Cannot add cost to project with status ${project.status}` };
    }

    const costId = `cip_cost_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const costItem: CIPCostItem = {
      ...item,
      id: costId,
    };

    project.costItems.push(costItem);
    project.accumulatedCostsMinor += costItem.amountMinor;
    project.updatedAt = new Date().toISOString();

    // Auto-record WIP accumulation journal entry: DR 1590 CIP WIP, CR 2110 AP Clearing
    assetJournalService.createJournal({
      organizationId: project.organizationId,
      campusId: project.campusId,
      campusName: project.campusName,
      fiscalPeriodKey: item.date.slice(0, 7),
      journalDate: item.date,
      sourceType: 'CIP_TRANSFER',
      sourceEntityId: project.id,
      sourceEntityNumber: project.projectNumber,
      description: `CIP Work-in-Progress Addition: ${project.name} (${costItem.description})`,
      currency: project.currency,
      lines: [
        {
          id: `jrn_cip_dr_${Date.now()}`,
          accountId: '1590',
          accountName: '1590 - Construction Work in Progress (CIP)',
          debitMinor: costItem.amountMinor,
          creditMinor: 0,
          description: `Accumulated CIP cost: ${costItem.description}`,
        },
        {
          id: `jrn_cip_cr_${Date.now()}`,
          accountId: '2110',
          accountName: '2110 - Accounts Payable Clearing',
          debitMinor: 0,
          creditMinor: costItem.amountMinor,
          description: `AP clearing accrual for ${costItem.sourceReference}`,
        },
      ],
      status: 'POSTED',
      createdByName: loggerName,
      postedByName: loggerName,
      postedAt: new Date().toISOString(),
    });

    this.saveToStorage();
    return { success: true, project };
  }

  public updateProjectStatus(projectId: string, status: CIPProjectStatus): { success: boolean; error?: string } {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return { success: false, error: 'CIP Project not found' };

    project.status = status;
    project.updatedAt = new Date().toISOString();
    this.saveToStorage();
    return { success: true };
  }

  public capitalizeCIPProject(
    projectId: string,
    assetName: string,
    assetAccountId: string,
    usefulLifeMonths: number,
    capitalizerName: string
  ): { success: boolean; profileId?: string; journalNumber?: string; error?: string } {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return { success: false, error: 'CIP Project not found' };

    if (project.accumulatedCostsMinor <= 0) {
      return { success: false, error: 'Cannot capitalize CIP project with zero accumulated costs' };
    }

    const now = new Date().toISOString();
    const today = now.split('T')[0];
    const generatedAssetNumber = `TGG-AST-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
    const generatedAssetId = `ast_cip_${Date.now()}`;

    // 1. Create FixedAssetAccountingProfile
    const profile = fixedAssetProfileService.createProfile({
      organizationId: project.organizationId,
      campusId: project.campusId,
      campusName: project.campusName,
      assetId: generatedAssetId,
      assetNumber: generatedAssetNumber,
      assetName,
      assetTag: `AST-${generatedAssetNumber.split('-').pop()}`,
      assetClassId: project.targetAssetClassId,
      assetClassName: project.targetAssetClassName,
      isComponent: false,
      accountingStatus: 'IN_SERVICE',
      capitalizationStatus: 'CAPITALIZED',
      acquisitionDate: today,
      inServiceDate: today,
      capitalizationDate: today,
      originalCostMinor: project.accumulatedCostsMinor,
      capitalizedAdditionalCostMinor: 0,
      totalCapitalizedCostMinor: project.accumulatedCostsMinor,
      residualValueMinor: Math.round(project.accumulatedCostsMinor * 0.1), // 10%
      usefulLifeMonths,
      remainingLifeMonths: usefulLifeMonths,
      depreciationMethod: 'STRAIGHT_LINE',
      depreciationFrequency: 'MONTHLY',
      depreciationConvention: 'FULL_MONTH',
      accumulatedDepreciationMinor: 0,
      currentBookValueMinor: project.accumulatedCostsMinor,
      impairmentAmountMinor: 0,
      netBookValueMinor: project.accumulatedCostsMinor,
      currency: project.currency,
      depreciationBookId: 'book_statutory',
      depreciationBookName: 'Statutory Financial Book',
      assetAccountId,
      accumulatedDepreciationAccountId: assetAccountId.replace('1500', '1509'),
      depreciationExpenseAccountId: '6500 - Depreciation Expense Buildings & Improvements',
      gainLossAccountId: '8100 - Gain/Loss on Fixed Asset Disposal',
      costComponents: project.costItems.map((c, i) => ({
        id: `cmp_cip_${i}`,
        name: c.description,
        amountMinor: c.amountMinor,
        sourceType: 'INTERNAL_WORK',
        sourceReference: c.sourceReference,
        isCapitalized: true,
        date: c.date,
      })),
      sourceType: 'CIP_PROJECT',
      sourceReference: project.projectNumber,
      notes: `Capitalized completion of CIP Project: ${project.name}`,
    });

    // 2. Generate Balanced Double-Entry CIP Transfer Journal:
    // DR Fixed Asset Account (1500), CR Construction in Progress (1590)
    const journalResult = assetJournalService.createJournal({
      organizationId: project.organizationId,
      campusId: project.campusId,
      campusName: project.campusName,
      fiscalPeriodKey: today.slice(0, 7),
      journalDate: today,
      sourceType: 'CIP_TRANSFER',
      sourceEntityId: project.id,
      sourceEntityNumber: project.projectNumber,
      description: `Capitalize CIP into Fixed Asset: ${assetName} (${project.projectNumber} -> ${generatedAssetNumber})`,
      currency: project.currency,
      lines: [
        {
          id: `jrn_cip_cap_dr_${Date.now()}`,
          accountId: assetAccountId.split(' ')[0],
          accountName: assetAccountId,
          debitMinor: project.accumulatedCostsMinor,
          creditMinor: 0,
          assetId: generatedAssetId,
          assetNumber: generatedAssetNumber,
          description: `Capitalized project cost for ${assetName}`,
        },
        {
          id: `jrn_cip_cap_cr_${Date.now()}`,
          accountId: '1590',
          accountName: '1590 - Construction Work in Progress (CIP)',
          debitMinor: 0,
          creditMinor: project.accumulatedCostsMinor,
          description: `Clear accumulated CIP WIP on project completion`,
        },
      ],
      status: 'POSTED',
      createdByName: capitalizerName,
      postedByName: capitalizerName,
      postedAt: now,
    });

    if (!journalResult.journal) {
      return { success: false, error: journalResult.error };
    }

    // 3. Mark project CAPITALIZED
    project.status = 'CAPITALIZED';
    project.actualCompletionDate = today;
    project.capitalizedAssetId = generatedAssetId;
    project.capitalizedAssetNumber = generatedAssetNumber;
    project.updatedAt = now;

    this.saveToStorage();
    return {
      success: true,
      profileId: profile.id,
      journalNumber: journalResult.journal.journalNumber,
    };
  }

  public resetToSeeds(): void {
    this.projects = [...SEED_CIP_PROJECTS];
    this.saveToStorage();
  }
}

export const cipProjectService = new CIPProjectService();

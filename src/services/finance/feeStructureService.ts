/**
 * The Great Garden School OS - Phase 12A
 * Fee Structure Service
 * Implements Fee Structures, Line Items, Versioning, Locking, Duplication,
 * and Multi-Campus/Academic Year scoping.
 */

import { FeeStructure, FeeStructureLineItem, FeeStructureStatus } from '../../types/finance';
import { SEED_FEE_STRUCTURES } from '../../db/financeSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { MoneyUtil } from '../../utils/money';

const STORAGE_KEY = 'tgg_fee_structures_v1';

export class FeeStructureService {
  private static instance: FeeStructureService;
  private structures: FeeStructure[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): FeeStructureService {
    if (!FeeStructureService.instance) {
      FeeStructureService.instance = new FeeStructureService();
    }
    return FeeStructureService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      this.structures = stored ? JSON.parse(stored) : [...SEED_FEE_STRUCTURES];
    } catch (e) {
      console.error('Failed to load fee structures:', e);
      this.structures = [...SEED_FEE_STRUCTURES];
    }
  }

  private persist(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.structures));
      }
      this.notify();
    } catch (error) {
      console.error('Failed to persist fee structures:', error);
    }
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  // ----------------------------------------------------
  // Querying & Filtering
  // ----------------------------------------------------
  public getStructures(filters?: {
    campusId?: string;
    academicYearId?: string;
    gradeId?: string;
    classId?: string;
    status?: FeeStructureStatus;
    search?: string;
  }): FeeStructure[] {
    let result = [...this.structures];

    if (filters?.campusId) {
      result = result.filter((s) => !s.campusId || s.campusId === filters.campusId);
    }
    if (filters?.academicYearId) {
      result = result.filter((s) => s.academicYearId === filters.academicYearId);
    }
    if (filters?.gradeId) {
      result = result.filter((s) => !s.gradeId || s.gradeId === filters.gradeId);
    }
    if (filters?.classId) {
      result = result.filter((s) => !s.classId || s.classId === filters.classId);
    }
    if (filters?.status) {
      result = result.filter((s) => s.status === filters.status);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          (s.campusName && s.campusName.toLowerCase().includes(q)) ||
          (s.gradeName && s.gradeName.toLowerCase().includes(q))
      );
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getStructureById(id: string): FeeStructure | undefined {
    return this.structures.find((s) => s.id === id);
  }

  // ----------------------------------------------------
  // Calculation Helpers
  // ----------------------------------------------------
  public calculateAnnualMandatoryTotal(structure: FeeStructure): number {
    let total = 0;
    for (const item of structure.lineItems) {
      if (!item.isMandatory) continue;

      if (item.frequency === 'monthly') {
        total += item.amountMinor * 12;
      } else if (item.frequency === 'termly') {
        total += item.amountMinor * 3; // Standard 3 academic terms
      } else if (item.frequency === 'semester') {
        total += item.amountMinor * 2;
      } else if (item.frequency === 'quarterly') {
        total += item.amountMinor * 4;
      } else {
        // annual or one_time
        total += item.amountMinor;
      }
    }
    return total;
  }

  // ----------------------------------------------------
  // Creation
  // ----------------------------------------------------
  public createStructure(
    payload: Omit<FeeStructure, 'id' | 'version' | 'versionHistory' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): FeeStructure {
    const cleanCode = payload.code.trim().toUpperCase();
    if (this.structures.some((s) => s.code.trim().toUpperCase() === cleanCode)) {
      throw new Error(`Fee structure with code '${cleanCode}' already exists.`);
    }

    if (!payload.lineItems || payload.lineItems.length === 0) {
      throw new Error('A fee structure must contain at least one fee line item.');
    }

    const newStructure: FeeStructure = {
      ...payload,
      id: `fs_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      code: cleanCode,
      version: 1,
      versionHistory: [
        {
          version: 1,
          createdAt: new Date().toISOString(),
          createdById: session?.userId || 'system',
          createdByName: session?.fullName || 'System User',
          reason: 'Initial creation',
          totalAnnualMandatoryMinor: 0,
          lineItemsCount: payload.lineItems.length,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    newStructure.versionHistory[0].totalAnnualMandatoryMinor =
      this.calculateAnnualMandatoryTotal(newStructure);

    this.structures.unshift(newStructure);
    this.persist();

    auditService.log({
      action: 'FEE_STRUCTURE_CREATED',
      entityType: 'fee_structure',
      entityId: newStructure.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: newStructure.campusId || session?.campusId || 'all_campuses',
      details: {
        name: newStructure.name,
        code: newStructure.code,
        campus: newStructure.campusName || 'All Campuses',
        academicYear: newStructure.academicYearName,
        lineItemsCount: newStructure.lineItems.length,
        status: newStructure.status,
      },
    });

    return newStructure;
  }

  // ----------------------------------------------------
  // Versioning & Updates (Historical Immutability)
  // ----------------------------------------------------
  /**
   * If a fee structure is DRAFT and not locked, it can be updated in place.
   * If it is ACTIVE or LOCKED, updating creates an explicit new VERSION to preserve financial auditability.
   */
  public updateOrVersionStructure(
    id: string,
    updates: Partial<FeeStructure>,
    reason: string = 'Administrative rate adjustment',
    session?: UserSession | null
  ): { structure: FeeStructure; wasVersioned: boolean } {
    const index = this.structures.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Fee structure '${id}' not found.`);
    }

    const current = this.structures[index];

    // If DRAFT and unlocked -> update in place
    if (current.status === 'DRAFT' && !current.isLocked) {
      const updated: FeeStructure = {
        ...current,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      this.structures[index] = updated;
      this.persist();

      auditService.log({
        action: 'FEE_STRUCTURE_UPDATED',
        entityType: 'fee_structure',
        entityId: updated.id,
        actorId: session?.userId || 'system',
        actorName: session?.fullName || 'System Admin',
        actorRole: session?.activeRole || 'super_admin',
        campusId: updated.campusId || 'all_campuses',
        details: { previous: current, updated },
      });

      return { structure: updated, wasVersioned: false };
    }

    // ACTIVE or LOCKED -> Create Version
    const newVersionNumber = current.version + 1;
    const newVersionEntry = {
      version: newVersionNumber,
      createdAt: new Date().toISOString(),
      createdById: session?.userId || 'system',
      createdByName: session?.fullName || 'System User',
      reason,
      totalAnnualMandatoryMinor: 0,
      lineItemsCount: (updates.lineItems || current.lineItems).length,
    };

    const newStructure: FeeStructure = {
      ...current,
      ...updates,
      id: `fs_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      code: `${current.code.replace(/-V\d+$/, '')}-V${newVersionNumber}`,
      version: newVersionNumber,
      previousVersionId: current.id,
      versionReason: reason,
      versionHistory: [newVersionEntry, ...current.versionHistory],
      isLocked: false,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    newVersionEntry.totalAnnualMandatoryMinor = this.calculateAnnualMandatoryTotal(newStructure);

    // Old version is locked and marked closed or superseded
    this.structures[index] = {
      ...current,
      status: 'CLOSED',
      isLocked: true,
      updatedAt: new Date().toISOString(),
    };

    this.structures.unshift(newStructure);
    this.persist();

    auditService.log({
      action: 'FEE_STRUCTURE_VERSIONED',
      entityType: 'fee_structure',
      entityId: newStructure.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: newStructure.campusId || 'all_campuses',
      details: {
        previousStructureId: current.id,
        newVersionNumber,
        reason,
        newStructureCode: newStructure.code,
      },
    });

    return { structure: newStructure, wasVersioned: true };
  }

  // ----------------------------------------------------
  // Lifecycle Transitions
  // ----------------------------------------------------
  public activateStructure(id: string, session?: UserSession | null): FeeStructure {
    const structure = this.getStructureById(id);
    if (!structure) throw new Error('Structure not found.');

    if (structure.lineItems.length === 0) {
      throw new Error('Cannot activate a fee structure with zero line items.');
    }

    const hasMandatory = structure.lineItems.some((l) => l.isMandatory);
    if (!hasMandatory) {
      throw new Error('A fee structure must have at least one mandatory line item before activation.');
    }

    structure.status = 'ACTIVE';
    structure.isLocked = true;
    structure.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      action: 'FEE_STRUCTURE_ACTIVATED',
      entityType: 'fee_structure',
      entityId: structure.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: structure.campusId || 'all_campuses',
      details: { code: structure.code, name: structure.name },
    });

    return structure;
  }

  public closeStructure(id: string, session?: UserSession | null): FeeStructure {
    const structure = this.getStructureById(id);
    if (!structure) throw new Error('Structure not found.');

    structure.status = 'CLOSED';
    structure.isLocked = true;
    structure.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      action: 'FEE_STRUCTURE_CLOSED',
      entityType: 'fee_structure',
      entityId: structure.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: structure.campusId || 'all_campuses',
      details: { code: structure.code, name: structure.name },
    });

    return structure;
  }

  public archiveStructure(id: string, session?: UserSession | null): FeeStructure {
    const structure = this.getStructureById(id);
    if (!structure) throw new Error('Structure not found.');

    structure.status = 'ARCHIVED';
    structure.isLocked = true;
    structure.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      action: 'FEE_STRUCTURE_ARCHIVED',
      entityType: 'fee_structure',
      entityId: structure.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: structure.campusId || 'all_campuses',
      details: { code: structure.code, name: structure.name },
    });

    return structure;
  }

  // ----------------------------------------------------
  // Duplication / Cloning
  // ----------------------------------------------------
  public duplicateStructure(
    id: string,
    targetAcademicYearId: string,
    targetAcademicYearName: string,
    targetCampusId?: string,
    targetCampusName?: string,
    session?: UserSession | null
  ): FeeStructure {
    const source = this.getStructureById(id);
    if (!source) throw new Error('Source fee structure not found.');

    const newCode = `${source.code}-COPY-${Math.floor(100 + Math.random() * 900)}`;

    const cloned: FeeStructure = {
      ...source,
      id: `fs_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${source.name} (Copy)`,
      code: newCode,
      academicYearId: targetAcademicYearId,
      academicYearName: targetAcademicYearName,
      campusId: targetCampusId !== undefined ? targetCampusId : source.campusId,
      campusName: targetCampusName !== undefined ? targetCampusName : source.campusName,
      status: 'DRAFT',
      version: 1,
      isLocked: false,
      previousVersionId: undefined,
      versionReason: `Duplicated from ${source.name} (${source.code})`,
      versionHistory: [
        {
          version: 1,
          createdAt: new Date().toISOString(),
          createdById: session?.userId || 'system',
          createdByName: session?.fullName || 'System User',
          reason: `Duplicated from ${source.code}`,
          totalAnnualMandatoryMinor: this.calculateAnnualMandatoryTotal(source),
          lineItemsCount: source.lineItems.length,
        },
      ],
      createdById: session?.userId || 'system',
      createdByName: session?.fullName || 'System User',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.structures.unshift(cloned);
    this.persist();

    auditService.log({
      action: 'FEE_STRUCTURE_CREATED',
      entityType: 'fee_structure',
      entityId: cloned.id,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'System Admin',
      actorRole: session?.activeRole || 'super_admin',
      campusId: cloned.campusId || 'all_campuses',
      details: {
        clonedFromId: source.id,
        newCode: cloned.code,
        newName: cloned.name,
      },
    });

    return cloned;
  }
}

export const feeStructureService = FeeStructureService.getInstance();

/**
 * The Great Garden School OS - Library Inventory Audit & Stocktake Service (Phase 14D)
 * Canonical business logic for stocktake audit sessions, snapshot freeze,
 * barcode scanning verification, duplicate scan handling, unexpected copy detection,
 * discrepancy lifecycle, recounts, adjustments, and immutable finalization.
 */

import {
  LibraryInventoryAudit,
  LibraryInventorySnapshotItem,
  LibraryInventoryVerification,
  LibraryInventoryDiscrepancy,
  LibraryInventoryRecount,
  LibraryInventoryAdjustment,
  LibraryInventoryAuditStatus,
  StocktakeVerificationMethod,
  DiscrepancyResolutionAction,
  OfflineStocktakeQueueItem,
} from '../../types/libraryAudit';
import { CopyCondition, CopyStatus } from '../../types/library';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { libraryService } from './libraryService';
import {
  SEED_LIBRARY_AUDITS,
  SEED_INVENTORY_SNAPSHOTS,
  SEED_INVENTORY_VERIFICATIONS,
  SEED_INVENTORY_DISCREPANCIES,
} from '../../db/libraryAuditSeeds';

const STORAGE_KEYS = {
  AUDITS: 'tgg_library_audits_v1',
  SNAPSHOTS: 'tgg_library_audit_snapshots_v1',
  VERIFICATIONS: 'tgg_library_audit_verifications_v1',
  DISCREPANCIES: 'tgg_library_audit_discrepancies_v1',
  ADJUSTMENTS: 'tgg_library_audit_adjustments_v1',
  OFFLINE_QUEUE: 'tgg_library_audit_offline_queue_v1',
};

export class LibraryAuditService {
  private static instance: LibraryAuditService;

  private audits: LibraryInventoryAudit[] = [];
  private snapshots: LibraryInventorySnapshotItem[] = [];
  private verifications: LibraryInventoryVerification[] = [];
  private discrepancies: LibraryInventoryDiscrepancy[] = [];
  private adjustments: LibraryInventoryAdjustment[] = [];
  private offlineQueue: OfflineStocktakeQueueItem[] = [];

  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): LibraryAuditService {
    if (!LibraryAuditService.instance) {
      LibraryAuditService.instance = new LibraryAuditService();
    }
    return LibraryAuditService.instance;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  private loadFromStorage() {
    try {
      const auditsData = localStorage.getItem(STORAGE_KEYS.AUDITS);
      this.audits = auditsData ? JSON.parse(auditsData) : [...SEED_LIBRARY_AUDITS];

      const snapData = localStorage.getItem(STORAGE_KEYS.SNAPSHOTS);
      this.snapshots = snapData ? JSON.parse(snapData) : [...SEED_INVENTORY_SNAPSHOTS];

      const verData = localStorage.getItem(STORAGE_KEYS.VERIFICATIONS);
      this.verifications = verData ? JSON.parse(verData) : [...SEED_INVENTORY_VERIFICATIONS];

      const discData = localStorage.getItem(STORAGE_KEYS.DISCREPANCIES);
      this.discrepancies = discData ? JSON.parse(discData) : [...SEED_INVENTORY_DISCREPANCIES];

      const adjData = localStorage.getItem(STORAGE_KEYS.ADJUSTMENTS);
      this.adjustments = adjData ? JSON.parse(adjData) : [];

      const offData = localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
      this.offlineQueue = offData ? JSON.parse(offData) : [];
    } catch (e) {
      console.error('Error loading library audit storage:', e);
      this.resetToDefaults();
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.AUDITS, JSON.stringify(this.audits));
      localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(this.snapshots));
      localStorage.setItem(STORAGE_KEYS.VERIFICATIONS, JSON.stringify(this.verifications));
      localStorage.setItem(STORAGE_KEYS.DISCREPANCIES, JSON.stringify(this.discrepancies));
      localStorage.setItem(STORAGE_KEYS.ADJUSTMENTS, JSON.stringify(this.adjustments));
      localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(this.offlineQueue));
      this.notify();
    } catch (e) {
      console.error('Error saving library audit storage:', e);
    }
  }

  public resetToDefaults() {
    this.audits = [...SEED_LIBRARY_AUDITS];
    this.snapshots = [...SEED_INVENTORY_SNAPSHOTS];
    this.verifications = [...SEED_INVENTORY_VERIFICATIONS];
    this.discrepancies = [...SEED_INVENTORY_DISCREPANCIES];
    this.adjustments = [];
    this.offlineQueue = [];
    this.saveToStorage();
  }

  // ==========================================
  // AUDIT QUERIES
  // ==========================================

  public getAudits(branchId?: string): LibraryInventoryAudit[] {
    if (!branchId || branchId === 'ALL') {
      return [...this.audits];
    }
    return this.audits.filter((a) => a.branchId === branchId);
  }

  public getAuditById(id: string): LibraryInventoryAudit | undefined {
    return this.audits.find((a) => a.id === id);
  }

  public getSnapshotItems(auditId: string): LibraryInventorySnapshotItem[] {
    return this.snapshots.filter((s) => s.auditId === auditId);
  }

  public getVerifications(auditId: string): LibraryInventoryVerification[] {
    return this.verifications.filter((v) => v.auditId === auditId);
  }

  public getDiscrepancies(auditId?: string): LibraryInventoryDiscrepancy[] {
    if (auditId) {
      return this.discrepancies.filter((d) => d.auditId === auditId);
    }
    return [...this.discrepancies];
  }

  public getAdjustments(auditId?: string): LibraryInventoryAdjustment[] {
    if (auditId) {
      return this.adjustments.filter((a) => a.auditId === auditId);
    }
    return [...this.adjustments];
  }

  public isCopyFrozen(copyId: string): boolean {
    const frozenAudits = this.audits.filter(
      (a) => (a.status === 'OPEN' || a.status === 'COUNTING') && a.freezeActive
    );
    if (frozenAudits.length === 0) return false;

    const frozenAuditIds = new Set(frozenAudits.map((a) => a.id));
    return this.snapshots.some(
      (s) => s.copyId === copyId && frozenAuditIds.has(s.auditId)
    );
  }

  // ==========================================
  // AUDIT LIFECYCLE MANAGEMENT
  // ==========================================

  public createAudit(
    params: {
      branchId: string;
      name: string;
      startDate: string;
      scope: LibraryInventoryAudit['scope'];
      freezeActive?: boolean;
      freezeNotes?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): LibraryInventoryAudit {
    const branch = libraryService.getBranchById(params.branchId);
    if (!branch) throw new Error('Selected campus branch not found');

    const year = new Date().getFullYear();
    const count = this.audits.length + 1;
    const auditNumber = `AUD-${year}-${String(count).padStart(4, '0')}`;

    const newAudit: LibraryInventoryAudit = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: branch.organizationId,
      campusId: branch.campusId,
      campusName: branch.campusName,
      branchId: branch.id,
      branchName: branch.name,
      auditNumber,
      name: params.name,
      startDate: params.startDate || new Date().toISOString().split('T')[0],
      scope: params.scope,
      status: 'DRAFT',
      freezeActive: params.freezeActive || false,
      freezeNotes: params.freezeNotes,
      expectedTotalCopies: 0,
      verifiedCopiesCount: 0,
      missingCopiesCount: 0,
      unexpectedCopiesCount: 0,
      wrongLocationCount: 0,
      wrongBranchCount: 0,
      conditionMismatchCount: 0,
      discrepancyCount: 0,
      resolvedDiscrepancyCount: 0,
      inventoryAccuracyRate: 0,
      createdById: session?.userId || 'usr_librarian',
      createdByName: session?.fullName || 'Librarian',
      notes: params.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.audits.unshift(newAudit);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_AUDIT_CREATED' as any,
        'LibraryAudit' as any,
        newAudit.id,
        newAudit.name,
        newAudit,
        undefined,
        `Created new stocktake audit ${newAudit.auditNumber} for ${branch.name}`
      );
    }

    return newAudit;
  }

  public openAudit(auditId: string, session?: UserSession | null): LibraryInventoryAudit {
    const audit = this.audits.find((a) => a.id === auditId);
    if (!audit) throw new Error('Audit not found');
    if (audit.status !== 'DRAFT') {
      throw new Error(`Cannot open audit in status ${audit.status}`);
    }

    // Freeze snapshot of expected copies based on authoritative records matching scope
    const allCopies = libraryService.getAllCopies();
    const allBooks = libraryService.getAllBooks();
    const booksMap = new Map(allBooks.map((b) => [b.id, b]));

    let matchingCopies = allCopies.filter((c) => c.branchId === audit.branchId);

    // Apply Scope filtering
    const { scopeType, section, rack, shelf, categoryId, selectedCopyIds } = audit.scope;

    if (scopeType === 'SECTION' && section) {
      matchingCopies = matchingCopies.filter((c) =>
        c.locationSummary?.toLowerCase().includes(section.toLowerCase())
      );
    } else if (scopeType === 'RACK' && rack) {
      matchingCopies = matchingCopies.filter((c) =>
        c.locationSummary?.toLowerCase().includes(rack.toLowerCase())
      );
    } else if (scopeType === 'SHELF' && shelf) {
      matchingCopies = matchingCopies.filter((c) =>
        c.locationSummary?.toLowerCase().includes(shelf.toLowerCase())
      );
    } else if (scopeType === 'CATEGORY' && categoryId) {
      matchingCopies = matchingCopies.filter((c) => {
        const book = booksMap.get(c.bookId);
        return book?.categoryId === categoryId;
      });
    } else if (scopeType === 'SELECTED_COPIES' && selectedCopyIds && selectedCopyIds.length > 0) {
      const idSet = new Set(selectedCopyIds);
      matchingCopies = matchingCopies.filter((c) => idSet.has(c.id));
    }

    // Create immutable snapshot items
    const snapshotItems: LibraryInventorySnapshotItem[] = matchingCopies.map((c) => {
      const book = booksMap.get(c.bookId);
      return {
        id: `snp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        auditId: audit.id,
        copyId: c.id,
        bookId: c.bookId,
        bookTitle: c.bookTitle,
        primaryAuthorName: book?.primaryAuthorName || 'Unknown Author',
        accessionNumber: c.accessionNumber,
        barcode: c.barcode,
        branchId: c.branchId,
        branchName: c.branchName,
        locationId: c.locationId,
        locationCode: c.locationCode,
        locationSummary: c.locationSummary,
        expectedCondition: c.condition,
        expectedStatus: c.status,
        verificationStatus: 'NOT_VERIFIED',
      };
    });

    this.snapshots = [...this.snapshots.filter((s) => s.auditId !== audit.id), ...snapshotItems];

    audit.status = 'COUNTING';
    audit.expectedTotalCopies = snapshotItems.length;
    audit.verifiedCopiesCount = 0;
    audit.missingCopiesCount = 0;
    audit.unexpectedCopiesCount = 0;
    audit.wrongLocationCount = 0;
    audit.wrongBranchCount = 0;
    audit.conditionMismatchCount = 0;
    audit.discrepancyCount = 0;
    audit.resolvedDiscrepancyCount = 0;
    audit.inventoryAccuracyRate = 0;
    audit.updatedAt = new Date().toISOString();

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_AUDIT_OPENED' as any,
        'LibraryAudit' as any,
        audit.id,
        audit.name,
        audit,
        undefined,
        `Opened stocktake audit ${audit.auditNumber} with ${snapshotItems.length} expected copies snapshot.`
      );
    }

    return audit;
  }

  // ==========================================
  // PHYSICAL COUNTING & VERIFICATION ENGINE
  // ==========================================

  public verifyScan(
    auditId: string,
    params: {
      barcodeOrAccession: string;
      method?: StocktakeVerificationMethod;
      observedCondition?: CopyCondition;
      actualLocationSummary?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): {
    success: boolean;
    verification: LibraryInventoryVerification;
    isDuplicate: boolean;
    isUnexpected: boolean;
    discrepancyCreated?: LibraryInventoryDiscrepancy;
    message: string;
  } {
    const audit = this.audits.find((a) => a.id === auditId);
    if (!audit) throw new Error('Audit not found');
    if (audit.status !== 'OPEN' && audit.status !== 'COUNTING') {
      throw new Error(`Audit is not currently active for verification (status: ${audit.status})`);
    }

    const query = params.barcodeOrAccession.trim();
    if (!query) throw new Error('Accession number or barcode is required');

    const allCopies = libraryService.getAllCopies();
    const copy = allCopies.find(
      (c) =>
        c.barcode.toLowerCase() === query.toLowerCase() ||
        c.accessionNumber.toLowerCase() === query.toLowerCase()
    );

    const auditSnapshots = this.snapshots.filter((s) => s.auditId === auditId);
    const snapshotItem = copy
      ? auditSnapshots.find((s) => s.copyId === copy.id)
      : undefined;

    const method = params.method || 'BARCODE_SCAN';
    const condition = params.observedCondition || (copy ? copy.condition : 'GOOD');
    const actorId = session?.userId || 'usr_librarian';
    const actorName = session?.fullName || 'Stocktake Auditor';

    // 1. Check for Duplicate Scan
    if (snapshotItem && snapshotItem.verificationStatus === 'VERIFIED') {
      const dupVerification: LibraryInventoryVerification = {
        id: `ver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        auditId: audit.id,
        copyId: copy!.id,
        accessionNumber: copy!.accessionNumber,
        barcode: copy!.barcode,
        bookTitle: copy!.bookTitle,
        method,
        actualBranchId: audit.branchId,
        actualBranchName: audit.branchName,
        actualLocationSummary: params.actualLocationSummary || copy!.locationSummary,
        observedCondition: condition,
        verifiedById: actorId,
        verifiedByName: actorName,
        verifiedAt: new Date().toISOString(),
        notes: params.notes ? `[Duplicate] ${params.notes}` : 'Duplicate scan recorded. Already verified.',
        isDuplicateScan: true,
      };

      this.verifications.unshift(dupVerification);
      this.saveToStorage();

      return {
        success: true,
        verification: dupVerification,
        isDuplicate: true,
        isUnexpected: false,
        message: `Copy ${copy!.accessionNumber} ("${copy!.bookTitle}") was already verified in this session.`,
      };
    }

    // 2. Handling Unexpected Copy (Not in snapshot scope or from another branch/category)
    if (!snapshotItem) {
      const copyId = copy ? copy.id : `cpy_unknown_${Date.now()}`;
      const accession = copy ? copy.accessionNumber : query;
      const barcode = copy ? copy.barcode : query;
      const title = copy ? copy.bookTitle : `Uncatalogued Book (${query})`;

      const unexpectedVerification: LibraryInventoryVerification = {
        id: `ver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        auditId: audit.id,
        copyId,
        accessionNumber: accession,
        barcode,
        bookTitle: title,
        method,
        actualBranchId: audit.branchId,
        actualBranchName: audit.branchName,
        actualLocationSummary: params.actualLocationSummary,
        observedCondition: condition,
        verifiedById: actorId,
        verifiedByName: actorName,
        verifiedAt: new Date().toISOString(),
        notes: params.notes || 'Unexpected item scanned outside audit scope.',
        isUnexpected: true,
      };

      this.verifications.unshift(unexpectedVerification);
      audit.unexpectedCopiesCount++;

      // Create Unexpected Discrepancy
      const disc: LibraryInventoryDiscrepancy = {
        id: `disc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        auditId: audit.id,
        auditNumber: audit.auditNumber,
        copyId: copy?.id,
        bookId: copy?.bookId,
        bookTitle: title,
        accessionNumber: accession,
        barcode,
        type: copy && copy.branchId !== audit.branchId ? 'WRONG_BRANCH' : 'UNEXPECTED_COPY',
        status: 'OPEN',
        severity: copy && copy.branchId !== audit.branchId ? 'HIGH' : 'MEDIUM',
        expectedValue: copy
          ? `Branch: ${copy.branchName} | Location: ${copy.locationSummary || 'Unassigned'}`
          : 'Not in catalog scope',
        observedValue: `Observed at ${audit.branchName} in scope ${audit.scope.scopeType}`,
        recountRequested: false,
        recountCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.discrepancies.unshift(disc);
      audit.discrepancyCount++;
      this.recalculateAccuracy(audit);
      this.saveToStorage();

      return {
        success: true,
        verification: unexpectedVerification,
        isDuplicate: false,
        isUnexpected: true,
        discrepancyCreated: disc,
        message: `Item ${accession} is UNEXPECTED in this audit scope. Flagged for review.`,
      };
    }

    // 3. Item is in snapshot. Verify condition and location
    let discrepancyCreated: LibraryInventoryDiscrepancy | undefined;

    // Check condition mismatch
    const isConditionMismatch = condition !== snapshotItem.expectedCondition;
    // Check location mismatch if specified
    const isLocationMismatch =
      params.actualLocationSummary &&
      snapshotItem.locationSummary &&
      params.actualLocationSummary.trim().toLowerCase() !==
        snapshotItem.locationSummary.trim().toLowerCase();

    if (isConditionMismatch) {
      snapshotItem.verificationStatus = 'CONDITION_MISMATCH';
      audit.conditionMismatchCount++;
      const disc: LibraryInventoryDiscrepancy = {
        id: `disc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        auditId: audit.id,
        auditNumber: audit.auditNumber,
        copyId: copy!.id,
        bookId: copy!.bookId,
        bookTitle: copy!.bookTitle,
        accessionNumber: copy!.accessionNumber,
        barcode: copy!.barcode,
        type: 'CONDITION_MISMATCH',
        status: 'OPEN',
        severity: condition === 'DAMAGED' ? 'HIGH' : 'MEDIUM',
        expectedValue: `Condition: ${snapshotItem.expectedCondition}`,
        observedValue: `Observed Condition: ${condition}`,
        recountRequested: false,
        recountCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.discrepancies.unshift(disc);
      discrepancyCreated = disc;
      audit.discrepancyCount++;
    } else if (isLocationMismatch) {
      snapshotItem.verificationStatus = 'WRONG_LOCATION';
      audit.wrongLocationCount++;
      const disc: LibraryInventoryDiscrepancy = {
        id: `disc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        auditId: audit.id,
        auditNumber: audit.auditNumber,
        copyId: copy!.id,
        bookId: copy!.bookId,
        bookTitle: copy!.bookTitle,
        accessionNumber: copy!.accessionNumber,
        barcode: copy!.barcode,
        type: 'WRONG_LOCATION',
        status: 'OPEN',
        severity: 'MEDIUM',
        expectedValue: snapshotItem.locationSummary || 'Unspecified',
        observedValue: params.actualLocationSummary!,
        recountRequested: false,
        recountCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.discrepancies.unshift(disc);
      discrepancyCreated = disc;
      audit.discrepancyCount++;
    } else {
      snapshotItem.verificationStatus = 'VERIFIED';
    }

    snapshotItem.observedCondition = condition;
    snapshotItem.actualLocationSummary = params.actualLocationSummary || snapshotItem.locationSummary;
    snapshotItem.verifiedAt = new Date().toISOString();
    snapshotItem.verifiedById = actorId;
    snapshotItem.verifiedByName = actorName;
    snapshotItem.notes = params.notes;

    audit.verifiedCopiesCount++;

    const verification: LibraryInventoryVerification = {
      id: `ver_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      auditId: audit.id,
      copyId: copy!.id,
      accessionNumber: copy!.accessionNumber,
      barcode: copy!.barcode,
      bookTitle: copy!.bookTitle,
      method,
      actualBranchId: audit.branchId,
      actualBranchName: audit.branchName,
      actualLocationSummary: params.actualLocationSummary || copy!.locationSummary,
      observedCondition: condition,
      verifiedById: actorId,
      verifiedByName: actorName,
      verifiedAt: new Date().toISOString(),
      notes: params.notes,
    };

    this.verifications.unshift(verification);
    this.recalculateAccuracy(audit);
    this.saveToStorage();

    const statusMsg = isConditionMismatch
      ? `Verified with Condition Mismatch (${condition})`
      : isLocationMismatch
      ? `Verified with Wrong Location`
      : `Verified Successfully (${condition})`;

    return {
      success: true,
      verification,
      isDuplicate: false,
      isUnexpected: false,
      discrepancyCreated,
      message: `${copy!.accessionNumber}: "${copy!.bookTitle}" - ${statusMsg}`,
    };
  }

  private recalculateAccuracy(audit: LibraryInventoryAudit) {
    if (audit.expectedTotalCopies <= 0) {
      audit.inventoryAccuracyRate = 0;
      return;
    }
    const cleanVerified = this.snapshots.filter(
      (s) => s.auditId === audit.id && s.verificationStatus === 'VERIFIED'
    ).length;
    audit.inventoryAccuracyRate = Math.round((cleanVerified / audit.expectedTotalCopies) * 1000) / 10;
  }

  // ==========================================
  // DISCREPANCY REVIEWS & RECOUNTS
  // ==========================================

  public requestRecount(
    discrepancyId: string,
    notes: string,
    assignedAuditorName?: string,
    session?: UserSession | null
  ): LibraryInventoryRecount {
    const disc = this.discrepancies.find((d) => d.id === discrepancyId);
    if (!disc) throw new Error('Discrepancy not found');

    const recount: LibraryInventoryRecount = {
      id: `rcn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      discrepancyId: disc.id,
      auditId: disc.auditId,
      attemptNumber: (disc.recountCount || 0) + 1,
      requestedById: session?.userId || 'usr_librarian',
      requestedByName: session?.fullName || 'Chief Librarian',
      requestedAt: new Date().toISOString(),
      assignedAuditorName: assignedAuditorName || 'Second Auditor',
      result: 'PENDING',
      notes,
    };

    if (!disc.recounts) disc.recounts = [];
    disc.recounts.push(recount);
    disc.recountRequested = true;
    disc.recountCount = (disc.recountCount || 0) + 1;
    disc.status = 'UNDER_REVIEW';
    disc.updatedAt = new Date().toISOString();

    this.saveToStorage();
    return recount;
  }

  public completeRecount(
    discrepancyId: string,
    recountId: string,
    result: 'CONFIRMED_DISCREPANCY' | 'FOUND_AND_VERIFIED' | 'FALSE_ALARM',
    notes: string,
    session?: UserSession | null
  ): void {
    const disc = this.discrepancies.find((d) => d.id === discrepancyId);
    if (!disc) throw new Error('Discrepancy not found');
    const recount = disc.recounts?.find((r) => r.id === recountId);
    if (!recount) throw new Error('Recount attempt not found');

    recount.result = result;
    recount.notes = `${recount.notes} | Resolution: ${notes}`;
    recount.completedById = session?.userId || 'usr_librarian';
    recount.completedByName = session?.fullName || 'Auditor';
    recount.completedAt = new Date().toISOString();

    if (result === 'FOUND_AND_VERIFIED') {
      disc.status = 'RESOLVED';
      disc.resolutionAction = 'RECOUNT';
      disc.resolutionNotes = `Recount confirmed copy found: ${notes}`;
      disc.resolvedById = recount.completedById;
      disc.resolvedByName = recount.completedByName;
      disc.resolvedAt = recount.completedAt;

      // Update snapshot if present
      const snap = this.snapshots.find(
        (s) => s.auditId === disc.auditId && s.copyId === disc.copyId
      );
      if (snap) {
        snap.verificationStatus = 'VERIFIED';
        snap.notes = `Verified on recount attempt #${recount.attemptNumber}`;
      }
    } else if (result === 'CONFIRMED_DISCREPANCY') {
      disc.status = 'CONFIRMED';
    }

    disc.updatedAt = new Date().toISOString();

    const audit = this.audits.find((a) => a.id === disc.auditId);
    if (audit) {
      audit.resolvedDiscrepancyCount = this.discrepancies.filter(
        (d) => d.auditId === audit.id && (d.status === 'RESOLVED' || d.status === 'WAIVED')
      ).length;
      this.recalculateAccuracy(audit);
    }

    this.saveToStorage();
  }

  public resolveDiscrepancy(
    discrepancyId: string,
    action: DiscrepancyResolutionAction,
    notes: string,
    session?: UserSession | null
  ): LibraryInventoryAdjustment {
    const disc = this.discrepancies.find((d) => d.id === discrepancyId);
    if (!disc) throw new Error('Discrepancy not found');

    const actorId = session?.userId || 'usr_librarian';
    const actorName = session?.fullName || 'Chief Librarian';

    let prevState: Record<string, any> = {};
    let nextState: Record<string, any> = {};
    let actionType: LibraryInventoryAdjustment['actionType'] = 'STATUS_CHANGE';

    // Apply change to copy in libraryService if copyId exists
    if (disc.copyId) {
      const copy = libraryService.getCopyById(disc.copyId);
      if (copy) {
        prevState = { ...copy };

        if (action === 'UPDATE_LOCATION' && disc.observedValue) {
          actionType = 'LOCATION_UPDATE';
          libraryService.updateCopy(
            copy.id,
            { locationSummary: disc.observedValue },
            session
          );
          nextState = { locationSummary: disc.observedValue };
        } else if (action === 'MARK_LOST') {
          actionType = 'STATUS_CHANGE';
          libraryService.updateCopy(copy.id, { status: 'LOST' }, session);
          nextState = { status: 'LOST' };
        } else if (action === 'UPDATE_CONDITION') {
          actionType = 'CONDITION_UPDATE';
          const condMatch = disc.observedValue.includes('DAMAGED')
            ? 'DAMAGED'
            : disc.observedValue.includes('FAIR')
            ? 'FAIR'
            : 'GOOD';
          libraryService.updateCopy(copy.id, { condition: condMatch as CopyCondition }, session);
          nextState = { condition: condMatch };
        } else if (action === 'WAIVE_WITH_REASON') {
          actionType = 'WAIVE';
          nextState = { waived: true, reason: notes };
        }
      }
    }

    const adjustment: LibraryInventoryAdjustment = {
      id: `adj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      auditId: disc.auditId,
      discrepancyId: disc.id,
      copyId: disc.copyId || 'unknown',
      accessionNumber: disc.accessionNumber || 'N/A',
      actionType,
      previousState: prevState,
      newState: nextState,
      authorizedById: actorId,
      authorizedByName: actorName,
      authorizedAt: new Date().toISOString(),
      reason: notes,
    };

    this.adjustments.unshift(adjustment);

    disc.status = action === 'WAIVE_WITH_REASON' ? 'WAIVED' : 'RESOLVED';
    disc.resolutionAction = action;
    disc.resolutionNotes = notes;
    disc.resolvedById = actorId;
    disc.resolvedByName = actorName;
    disc.resolvedAt = new Date().toISOString();
    disc.updatedAt = new Date().toISOString();

    const audit = this.audits.find((a) => a.id === disc.auditId);
    if (audit) {
      audit.resolvedDiscrepancyCount = this.discrepancies.filter(
        (d) => d.auditId === audit.id && (d.status === 'RESOLVED' || d.status === 'WAIVED')
      ).length;
      this.recalculateAccuracy(audit);
    }

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_DISCREPANCY_RESOLVED' as any,
        'LibraryDiscrepancy' as any,
        disc.id,
        disc.bookTitle || disc.accessionNumber,
        disc,
        undefined,
        `Resolved discrepancy ${disc.id} via ${action}: ${notes}`
      );
    }

    return adjustment;
  }

  // ==========================================
  // FINALIZATION & IMMUTABILITY
  // ==========================================

  public finalizeAudit(
    auditId: string,
    params?: { notes?: string; waiverJustification?: string },
    session?: UserSession | null
  ): LibraryInventoryAudit {
    const audit = this.audits.find((a) => a.id === auditId);
    if (!audit) throw new Error('Audit not found');

    if (audit.status === 'FINALIZED') {
      throw new Error('Audit is already finalized and locked.');
    }

    // Check blocking open discrepancies
    const openDiscs = this.discrepancies.filter(
      (d) => d.auditId === auditId && (d.status === 'OPEN' || d.status === 'UNDER_REVIEW')
    );

    if (openDiscs.length > 0 && !params?.waiverJustification) {
      throw new Error(
        `Cannot finalize: Audit has ${openDiscs.length} unresolved discrepancies. Please resolve them or provide an authorized administrative waiver justification.`
      );
    }

    // Mark all remaining unverified snapshot items as MISSING
    const auditSnaps = this.snapshots.filter((s) => s.auditId === auditId);
    let missingCount = 0;
    auditSnaps.forEach((s) => {
      if (s.verificationStatus === 'NOT_VERIFIED') {
        s.verificationStatus = 'MISSING';
        missingCount++;

        // Create missing discrepancy record if not already created
        const existingDisc = this.discrepancies.find(
          (d) => d.auditId === audit.id && d.copyId === s.copyId && d.type === 'MISSING_COPY'
        );
        if (!existingDisc) {
          this.discrepancies.push({
            id: `disc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            auditId: audit.id,
            auditNumber: audit.auditNumber,
            copyId: s.copyId,
            bookId: s.bookId,
            bookTitle: s.bookTitle,
            accessionNumber: s.accessionNumber,
            barcode: s.barcode,
            type: 'MISSING_COPY',
            status: params?.waiverJustification ? 'WAIVED' : 'OPEN',
            severity: 'CRITICAL',
            expectedValue: `Location: ${s.locationSummary || 'Unassigned'}`,
            observedValue: 'NOT FOUND during comprehensive physical count',
            recountRequested: false,
            recountCount: 0,
            resolutionNotes: params?.waiverJustification
              ? `Waived at finalization: ${params.waiverJustification}`
              : undefined,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          audit.discrepancyCount++;
        }
      }
    });

    audit.missingCopiesCount = missingCount;
    audit.status = 'FINALIZED';
    audit.freezeActive = false; // Release lock
    audit.endDate = new Date().toISOString().split('T')[0];
    audit.finalizedById = session?.userId || 'usr_librarian';
    audit.finalizedByName = session?.fullName || 'Chief Librarian';
    audit.finalizedAt = new Date().toISOString();
    if (params?.notes) {
      audit.notes = audit.notes ? `${audit.notes}\n${params.notes}` : params.notes;
    }

    this.recalculateAccuracy(audit);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_AUDIT_FINALIZED' as any,
        'LibraryAudit' as any,
        audit.id,
        audit.name,
        audit,
        undefined,
        `Finalized stocktake audit ${audit.auditNumber} with accuracy rate ${audit.inventoryAccuracyRate}% (${audit.verifiedCopiesCount}/${audit.expectedTotalCopies} verified, ${missingCount} missing).`
      );
    }

    return audit;
  }

  // ==========================================
  // OFFLINE STOCKTAKE QUEUE
  // ==========================================

  public enqueueOfflineVerification(
    item: Omit<OfflineStocktakeQueueItem, 'id' | 'status'>
  ): OfflineStocktakeQueueItem {
    const queueItem: OfflineStocktakeQueueItem = {
      ...item,
      id: `off_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      status: 'QUEUED',
    };
    this.offlineQueue.push(queueItem);
    this.saveToStorage();
    return queueItem;
  }

  public getOfflineQueue(auditId?: string): OfflineStocktakeQueueItem[] {
    if (auditId) {
      return this.offlineQueue.filter((q) => q.auditId === auditId);
    }
    return [...this.offlineQueue];
  }

  public syncOfflineQueue(
    session?: UserSession | null
  ): { syncedCount: number; errorsCount: number } {
    const queued = this.offlineQueue.filter((q) => q.status === 'QUEUED');
    let syncedCount = 0;
    let errorsCount = 0;

    for (const item of queued) {
      try {
        this.verifyScan(
          item.auditId,
          {
            barcodeOrAccession: item.barcodeOrAccession,
            method: 'BARCODE_SCAN',
            observedCondition: item.observedCondition,
            notes: `[Offline Synced from ${item.deviceId}]`,
          },
          session
        );
        item.status = 'SYNCED';
        syncedCount++;
      } catch (err: any) {
        item.status = 'FAILED';
        item.errorReason = err?.message || 'Sync failed';
        errorsCount++;
      }
    }

    this.saveToStorage();
    return { syncedCount, errorsCount };
  }
}

export const libraryAuditService = LibraryAuditService.getInstance();

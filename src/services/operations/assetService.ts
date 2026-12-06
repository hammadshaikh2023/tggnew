/**
 * The Great Garden School OS - School Asset Management Service
 * Multi-tenant, campus-isolated authoritative asset registry, equipment tracking,
 * assignments to canonical Employees and Students, transfers, verifications,
 * condition lifecycles, and central audit integrations.
 */

import {
  SchoolAsset,
  AssetCategory,
  AssetClass,
  AssetAssignment,
  AssetTransfer,
  AssetLocationHistory,
  AssetVerificationRecord,
  AssetStocktakeSession,
  AssetCondition,
  AssetLifecycleStatus,
} from '../../types/assetInventory';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_ASSET_CATEGORIES,
  SEED_ASSET_CLASSES,
  SEED_SCHOOL_ASSETS,
  SEED_ASSET_ASSIGNMENTS,
  SEED_ASSET_TRANSFERS,
  SEED_LOCATION_HISTORIES,
  SEED_ASSET_STOCKTAKES,
} from '../../db/assetInventorySeeds';

const STORAGE_KEYS = {
  ASSETS: 'tgg_school_assets_v1',
  CATEGORIES: 'tgg_asset_categories_v1',
  CLASSES: 'tgg_asset_classes_v1',
  ASSIGNMENTS: 'tgg_asset_assignments_v1',
  TRANSFERS: 'tgg_asset_transfers_v1',
  LOCATION_HISTORIES: 'tgg_asset_location_histories_v1',
  STOCKTAKES: 'tgg_asset_stocktakes_v1',
  VERIFICATIONS: 'tgg_asset_verifications_v1',
};

class AssetService {
  private assets: SchoolAsset[] = [];
  private categories: AssetCategory[] = [];
  private classes: AssetClass[] = [];
  private assignments: AssetAssignment[] = [];
  private transfers: AssetTransfer[] = [];
  private locationHistories: AssetLocationHistory[] = [];
  private stocktakes: AssetStocktakeSession[] = [];
  private verifications: AssetVerificationRecord[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedAssets = localStorage.getItem(STORAGE_KEYS.ASSETS);
      this.assets = storedAssets ? JSON.parse(storedAssets) : [...SEED_SCHOOL_ASSETS];

      const storedCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      this.categories = storedCats ? JSON.parse(storedCats) : [...SEED_ASSET_CATEGORIES];

      const storedClasses = localStorage.getItem(STORAGE_KEYS.CLASSES);
      this.classes = storedClasses ? JSON.parse(storedClasses) : [...SEED_ASSET_CLASSES];

      const storedAssignments = localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS);
      this.assignments = storedAssignments ? JSON.parse(storedAssignments) : [...SEED_ASSET_ASSIGNMENTS];

      const storedTransfers = localStorage.getItem(STORAGE_KEYS.TRANSFERS);
      this.transfers = storedTransfers ? JSON.parse(storedTransfers) : [...SEED_ASSET_TRANSFERS];

      const storedLh = localStorage.getItem(STORAGE_KEYS.LOCATION_HISTORIES);
      this.locationHistories = storedLh ? JSON.parse(storedLh) : [...SEED_LOCATION_HISTORIES];

      const storedSt = localStorage.getItem(STORAGE_KEYS.STOCKTAKES);
      this.stocktakes = storedSt ? JSON.parse(storedSt) : [...SEED_ASSET_STOCKTAKES];

      const storedVerif = localStorage.getItem(STORAGE_KEYS.VERIFICATIONS);
      this.verifications = storedVerif ? JSON.parse(storedVerif) : [];
    } catch {
      this.assets = [...SEED_SCHOOL_ASSETS];
      this.categories = [...SEED_ASSET_CATEGORIES];
      this.classes = [...SEED_ASSET_CLASSES];
      this.assignments = [...SEED_ASSET_ASSIGNMENTS];
      this.transfers = [...SEED_ASSET_TRANSFERS];
      this.locationHistories = [...SEED_LOCATION_HISTORIES];
      this.stocktakes = [...SEED_ASSET_STOCKTAKES];
      this.verifications = [];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.ASSETS, JSON.stringify(this.assets));
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(this.categories));
      localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(this.classes));
      localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(this.assignments));
      localStorage.setItem(STORAGE_KEYS.TRANSFERS, JSON.stringify(this.transfers));
      localStorage.setItem(STORAGE_KEYS.LOCATION_HISTORIES, JSON.stringify(this.locationHistories));
      localStorage.setItem(STORAGE_KEYS.STOCKTAKES, JSON.stringify(this.stocktakes));
      localStorage.setItem(STORAGE_KEYS.VERIFICATIONS, JSON.stringify(this.verifications));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  public getAllAssets(params?: {
    campusId?: string;
    categoryId?: string;
    status?: string;
    condition?: string;
    departmentId?: string;
    custodianId?: string;
    search?: string;
  }): SchoolAsset[] {
    let list = [...this.assets];

    if (params?.campusId) {
      list = list.filter((a) => a.campusId === params.campusId);
    }
    if (params?.categoryId) {
      list = list.filter((a) => a.categoryId === params.categoryId);
    }
    if (params?.status) {
      list = list.filter((a) => a.lifecycleStatus === params.status);
    }
    if (params?.condition) {
      list = list.filter((a) => a.currentCondition === params.condition);
    }
    if (params?.departmentId) {
      list = list.filter((a) => a.departmentId === params.departmentId);
    }
    if (params?.custodianId) {
      list = list.filter(
        (a) => a.custodianEmployeeId === params.custodianId || a.assignedStudentId === params.custodianId
      );
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.assetNumber.toLowerCase().includes(q) ||
          a.assetTag.toLowerCase().includes(q) ||
          (a.serialNumber && a.serialNumber.toLowerCase().includes(q)) ||
          (a.manufacturer && a.manufacturer.toLowerCase().includes(q)) ||
          (a.model && a.model.toLowerCase().includes(q)) ||
          (a.custodianEmployeeName && a.custodianEmployeeName.toLowerCase().includes(q)) ||
          (a.assignedStudentName && a.assignedStudentName.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getAssetById(id: string): SchoolAsset | undefined {
    return this.assets.find((a) => a.id === id);
  }

  public getAssetByNumber(assetNumber: string): SchoolAsset | undefined {
    return this.assets.find((a) => a.assetNumber.toLowerCase() === assetNumber.toLowerCase().trim());
  }

  public getAssetByTag(assetTag: string): SchoolAsset | undefined {
    return this.assets.find((a) => a.assetTag.toLowerCase() === assetTag.toLowerCase().trim());
  }

  public getAssetByBarcodeToken(token: string): SchoolAsset | undefined {
    return this.assets.find((a) => a.barcodeOpaqueToken === token || a.assetTag === token);
  }

  public getAllCategories(): AssetCategory[] {
    return [...this.categories];
  }

  public getCategoryById(id: string): AssetCategory | undefined {
    return this.categories.find((c) => c.id === id);
  }

  public getAllClasses(categoryId?: string): AssetClass[] {
    if (categoryId) {
      return this.classes.filter((c) => c.categoryId === categoryId);
    }
    return [...this.classes];
  }

  public getClassById(id: string): AssetClass | undefined {
    return this.classes.find((c) => c.id === id);
  }

  public getLocationHistories(assetId: string): AssetLocationHistory[] {
    return this.locationHistories.filter((h) => h.assetId === assetId);
  }

  public getAssignments(assetId?: string): AssetAssignment[] {
    if (assetId) {
      return this.assignments.filter((a) => a.assetId === assetId);
    }
    return [...this.assignments];
  }

  public getTransfers(assetId?: string): AssetTransfer[] {
    if (assetId) {
      return this.transfers.filter((t) => t.assetId === assetId);
    }
    return [...this.transfers];
  }

  public getVerifications(assetId?: string): AssetVerificationRecord[] {
    if (assetId) {
      return this.verifications.filter((v) => v.assetId === assetId);
    }
    return [...this.verifications];
  }

  public getStocktakes(campusId?: string): AssetStocktakeSession[] {
    if (campusId) {
      return this.stocktakes.filter((s) => s.campusId === campusId);
    }
    return [...this.stocktakes];
  }

  // ==========================================================================
  // MUTATION METHODS
  // ==========================================================================

  public createAsset(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      categoryId: string;
      assetClassId: string;
      name: string;
      description?: string;
      manufacturer?: string;
      model?: string;
      serialNumber?: string;
      acquisitionReference?: string;
      acquisitionDate?: string;
      purchaseValueReference?: number;
      currency?: string;
      warrantyStartDate?: string;
      warrantyEndDate?: string;
      warrantyProviderReference?: string;
      currentCondition?: AssetCondition;
      locationId: string;
      locationName: string;
      buildingName?: string;
      roomNumber?: string;
      departmentId: string;
      departmentName: string;
      customAttributes?: Record<string, string | number | boolean>;
      notes?: string;
    },
    session?: UserSession | null
  ): SchoolAsset {
    const category = this.categories.find((c) => c.id === payload.categoryId);
    const assetClass = this.classes.find((c) => c.id === payload.assetClassId);

    // Validate serial uniqueness if required by class
    if (assetClass?.serialRequired && payload.serialNumber) {
      const serialExists = this.assets.some(
        (a) => a.serialNumber && a.serialNumber.toLowerCase() === payload.serialNumber!.toLowerCase().trim()
      );
      if (serialExists) {
        throw new Error(`Serial number "${payload.serialNumber}" is already registered on another asset.`);
      }
    }

    const currentYear = new Date().getFullYear();
    const sequenceNumber = this.assets.length + 101;
    const paddedSeq = String(sequenceNumber).padStart(6, '0');
    const assetNumber = `TGG-AST-${currentYear}-${paddedSeq}`;
    const assetTag = `AST-${paddedSeq}`;
    const barcodeOpaqueToken = `AST:b64:${btoa(`ast_${Date.now()}_${paddedSeq}`)}`;

    // Warranty status determination
    let warrantyStatus: SchoolAsset['warrantyStatus'] = 'NOT_APPLICABLE';
    if (payload.warrantyEndDate) {
      const endMs = new Date(payload.warrantyEndDate).getTime();
      const nowMs = Date.now();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      if (endMs < nowMs) {
        warrantyStatus = 'EXPIRED';
      } else if (endMs - nowMs <= thirtyDaysMs) {
        warrantyStatus = 'EXPIRING';
      } else {
        warrantyStatus = 'ACTIVE';
      }
    }

    const newAsset: SchoolAsset = {
      id: `ast_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: payload.organizationId || session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      assetNumber,
      assetTag,
      barcodeOpaqueToken,
      categoryId: payload.categoryId,
      categoryName: category?.name || 'Equipment',
      assetClassId: payload.assetClassId,
      assetClassName: assetClass?.name || 'Standard Equipment',
      name: payload.name.trim(),
      description: payload.description,
      manufacturer: payload.manufacturer,
      model: payload.model,
      serialNumber: payload.serialNumber?.trim(),
      acquisitionReference: payload.acquisitionReference,
      acquisitionDate: payload.acquisitionDate || new Date().toISOString().split('T')[0],
      purchaseValueReference: payload.purchaseValueReference,
      currency: payload.currency || 'USD',
      warrantyStartDate: payload.warrantyStartDate,
      warrantyEndDate: payload.warrantyEndDate,
      warrantyProviderReference: payload.warrantyProviderReference,
      warrantyStatus,
      currentCondition: payload.currentCondition || 'NEW',
      lifecycleStatus: 'ACTIVE',
      locationId: payload.locationId,
      locationName: payload.locationName,
      buildingName: payload.buildingName,
      roomNumber: payload.roomNumber,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      customAttributes: payload.customAttributes,
      lastVerifiedDate: new Date().toISOString().split('T')[0],
      lastVerifiedBy: session?.fullName || 'Asset Registrar',
      verificationStatus: 'VERIFIED',
      notes: payload.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session?.fullName || 'Admin',
      updatedBy: session?.fullName || 'Admin',
    };

    this.assets.unshift(newAsset);
    this.saveState();

    auditService.log({
      action: 'ASSET_CREATED' as any,
      organizationId: newAsset.organizationId,
      campusId: newAsset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: newAsset.id,
      entityName: newAsset.name,
      changesSummary: `Registered asset ${newAsset.assetNumber} (${newAsset.name}) in ${newAsset.locationName}`,
      details: {
        assetNumber: newAsset.assetNumber,
        assetTag: newAsset.assetTag,
        serialNumber: newAsset.serialNumber,
        department: newAsset.departmentName,
      },
      status: 'SUCCESS',
    });

    return newAsset;
  }

  public updateAsset(
    id: string,
    updates: Partial<SchoolAsset>,
    session?: UserSession | null
  ): SchoolAsset {
    const asset = this.getAssetById(id);
    if (!asset) {
      throw new Error(`Asset "${id}" not found.`);
    }

    // If location changed, record location history
    if (updates.locationId && updates.locationId !== asset.locationId) {
      const history: AssetLocationHistory = {
        id: `lh_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        organizationId: asset.organizationId,
        assetId: asset.id,
        assetNumber: asset.assetNumber,
        previousLocationId: asset.locationId,
        previousLocationName: asset.locationName,
        newLocationId: updates.locationId,
        newLocationName: updates.locationName || updates.locationId,
        movedByUserId: session?.userId || 'admin',
        movedByUserName: session?.fullName || 'Asset Registrar',
        effectiveDate: new Date().toISOString().split('T')[0],
        reason: updates.notes || 'Location adjustment',
        timestamp: new Date().toISOString(),
      };
      this.locationHistories.unshift(history);
    }

    Object.assign(asset, updates, {
      updatedAt: new Date().toISOString(),
      updatedBy: session?.fullName || 'Admin',
    });

    this.saveState();

    auditService.log({
      action: 'ASSET_UPDATED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      changesSummary: `Updated asset details for ${asset.assetNumber}`,
      details: updates,
      status: 'SUCCESS',
    });

    return asset;
  }

  public updateAssetCondition(
    id: string,
    condition: AssetCondition,
    notes: string,
    session?: UserSession | null
  ): SchoolAsset {
    const asset = this.getAssetById(id);
    if (!asset) throw new Error(`Asset "${id}" not found.`);

    const prevCondition = asset.currentCondition;
    asset.currentCondition = condition;
    asset.updatedAt = new Date().toISOString();
    asset.updatedBy = session?.fullName || 'Admin';

    if (condition === 'DAMAGED' || condition === 'CRITICAL' || condition === 'UNUSABLE') {
      asset.lifecycleStatus = 'DAMAGED';
    }

    this.saveState();

    auditService.log({
      action: 'ASSET_CONDITION_CHANGED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      previousState: { condition: prevCondition },
      newState: { condition },
      changesSummary: `Condition changed from ${prevCondition} to ${condition} on ${asset.assetNumber}: ${notes}`,
      status: 'SUCCESS',
    });

    return asset;
  }

  public updateAssetStatus(
    id: string,
    status: AssetLifecycleStatus,
    reason: string,
    session?: UserSession | null
  ): SchoolAsset {
    const asset = this.getAssetById(id);
    if (!asset) throw new Error(`Asset "${id}" not found.`);

    const prevStatus = asset.lifecycleStatus;
    asset.lifecycleStatus = status;
    asset.updatedAt = new Date().toISOString();
    asset.updatedBy = session?.fullName || 'Admin';

    this.saveState();

    auditService.log({
      action: 'ASSET_STATUS_CHANGED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      previousState: { lifecycleStatus: prevStatus },
      newState: { lifecycleStatus: status },
      changesSummary: `Lifecycle status transitioned from ${prevStatus} to ${status} for ${asset.assetNumber}. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return asset;
  }

  public retireAsset(id: string, reason: string, session?: UserSession | null): SchoolAsset {
    return this.updateAssetStatus(id, 'RETIRED', reason, session);
  }

  public reportAssetLost(id: string, notes: string, session?: UserSession | null): SchoolAsset {
    return this.updateAssetStatus(id, 'LOST', notes, session);
  }

  public reportAssetDamaged(id: string, description: string, session?: UserSession | null): SchoolAsset {
    const asset = this.getAssetById(id);
    if (!asset) throw new Error(`Asset "${id}" not found.`);
    asset.currentCondition = 'DAMAGED';
    return this.updateAssetStatus(id, 'DAMAGED', description, session);
  }

  // ==========================================================================
  // ASSIGNMENT & RETURN WORKFLOWS
  // ==========================================================================

  public assignAsset(
    payload: {
      assetId: string;
      assigneeType: 'EMPLOYEE' | 'STUDENT' | 'DEPARTMENT';
      employeeId?: string;
      employeeName?: string;
      employeeCode?: string;
      studentId?: string;
      studentName?: string;
      studentRoll?: string;
      departmentId?: string;
      departmentName?: string;
      expectedReturnDate?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): AssetAssignment {
    const asset = this.getAssetById(payload.assetId);
    if (!asset) throw new Error(`Asset "${payload.assetId}" not found.`);

    if (asset.lifecycleStatus === 'IN_REPAIR' || asset.lifecycleStatus === 'LOST' || asset.lifecycleStatus === 'RETIRED') {
      throw new Error(`Cannot assign asset in status "${asset.lifecycleStatus}".`);
    }

    const assignment: AssetAssignment = {
      id: `asgn_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      assetId: asset.id,
      assetNumber: asset.assetNumber,
      assetName: asset.name,
      assigneeType: payload.assigneeType,
      employeeId: payload.employeeId,
      employeeName: payload.employeeName,
      employeeCode: payload.employeeCode,
      studentId: payload.studentId,
      studentName: payload.studentName,
      studentRoll: payload.studentRoll,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      assignedDate: new Date().toISOString().split('T')[0],
      expectedReturnDate: payload.expectedReturnDate,
      conditionAtAssignment: asset.currentCondition,
      assignedByUserId: session?.userId || 'admin',
      assignedByUserName: session?.fullName || 'Asset Registrar',
      status: 'ACTIVE',
      notes: payload.notes,
      createdAt: new Date().toISOString(),
    };

    // Update asset custodian details
    asset.lifecycleStatus = 'ASSIGNED';
    asset.custodianType = payload.assigneeType;
    asset.custodianEmployeeId = payload.employeeId;
    asset.custodianEmployeeName = payload.employeeName;
    asset.assignedStudentId = payload.studentId;
    asset.assignedStudentName = payload.studentName;
    asset.assignedAt = new Date().toISOString();
    asset.expectedReturnDate = payload.expectedReturnDate;

    this.assignments.unshift(assignment);
    this.saveState();

    const targetName = payload.employeeName || payload.studentName || payload.departmentName || 'Custodian';
    auditService.log({
      action: 'ASSET_ASSIGNED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      changesSummary: `Assigned asset ${asset.assetNumber} to ${payload.assigneeType} ${targetName}`,
      details: assignment,
      status: 'SUCCESS',
    });

    return assignment;
  }

  public returnAsset(
    assignmentId: string,
    payload: {
      conditionAtReturn: AssetCondition;
      missingAccessories?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): AssetAssignment {
    const assignment = this.assignments.find((a) => a.id === assignmentId);
    if (!assignment) throw new Error(`Assignment "${assignmentId}" not found.`);

    const asset = this.getAssetById(assignment.assetId);
    if (!asset) throw new Error(`Asset "${assignment.assetId}" not found.`);

    assignment.status = 'RETURNED';
    assignment.returnedDate = new Date().toISOString().split('T')[0];
    assignment.conditionAtReturn = payload.conditionAtReturn;
    assignment.returnedToUserId = session?.userId || 'admin';
    assignment.returnedToUserName = session?.fullName || 'Asset Registrar';
    assignment.missingAccessories = payload.missingAccessories;
    if (payload.notes) {
      assignment.notes = `${assignment.notes || ''} | Return: ${payload.notes}`;
    }

    // Reset asset custodian
    asset.currentCondition = payload.conditionAtReturn;
    asset.lifecycleStatus = 'IN_STORAGE';
    asset.custodianType = undefined;
    asset.custodianEmployeeId = undefined;
    asset.custodianEmployeeName = undefined;
    asset.assignedStudentId = undefined;
    asset.assignedStudentName = undefined;
    asset.assignedAt = undefined;
    asset.expectedReturnDate = undefined;
    asset.lastVerifiedDate = new Date().toISOString().split('T')[0];
    asset.lastVerifiedBy = session?.fullName || 'Asset Registrar';

    this.saveState();

    auditService.log({
      action: 'ASSET_RETURNED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      changesSummary: `Returned asset ${asset.assetNumber} in ${payload.conditionAtReturn} condition`,
      details: {
        assignmentId,
        conditionAtReturn: payload.conditionAtReturn,
        missingAccessories: payload.missingAccessories,
      },
      status: 'SUCCESS',
    });

    return assignment;
  }

  // ==========================================================================
  // ASSET TRANSFERS
  // ==========================================================================

  public requestTransfer(
    payload: {
      assetId: string;
      toCampusId: string;
      toCampusName: string;
      toLocationId: string;
      toLocationName: string;
      toDepartmentId: string;
      toDepartmentName: string;
      transferReason: string;
    },
    session?: UserSession | null
  ): AssetTransfer {
    const asset = this.getAssetById(payload.assetId);
    if (!asset) throw new Error(`Asset "${payload.assetId}" not found.`);

    const transfer: AssetTransfer = {
      id: `xfer_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: asset.organizationId,
      assetId: asset.id,
      assetNumber: asset.assetNumber,
      assetName: asset.name,
      fromCampusId: asset.campusId,
      fromCampusName: asset.campusName,
      toCampusId: payload.toCampusId,
      toCampusName: payload.toCampusName,
      fromLocationId: asset.locationId,
      fromLocationName: asset.locationName,
      toLocationId: payload.toLocationId,
      toLocationName: payload.toLocationName,
      fromDepartmentId: asset.departmentId,
      fromDepartmentName: asset.departmentName,
      toDepartmentId: payload.toDepartmentId,
      toDepartmentName: payload.toDepartmentName,
      transferReason: payload.transferReason,
      status: 'REQUESTED',
      requestedByUserId: session?.userId || 'admin',
      requestedByUserName: session?.fullName || 'Asset Registrar',
      requestedAt: new Date().toISOString(),
    };

    asset.lifecycleStatus = 'TRANSFER_PENDING';
    this.transfers.unshift(transfer);
    this.saveState();

    auditService.log({
      action: 'ASSET_TRANSFER_REQUESTED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      changesSummary: `Requested asset transfer for ${asset.assetNumber} from ${asset.campusName} to ${payload.toCampusName}`,
      details: transfer,
      status: 'SUCCESS',
    });

    return transfer;
  }

  public approveTransfer(transferId: string, session?: UserSession | null): AssetTransfer {
    const transfer = this.transfers.find((t) => t.id === transferId);
    if (!transfer) throw new Error(`Transfer "${transferId}" not found.`);

    transfer.status = 'IN_TRANSIT';
    transfer.approvedByUserId = session?.userId || 'admin';
    transfer.approvedByUserName = session?.fullName || 'Operations Lead';
    transfer.approvedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      action: 'ASSET_TRANSFER_APPROVED' as any,
      organizationId: transfer.organizationId,
      campusId: transfer.fromCampusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Operations Lead',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: transfer.assetId,
      entityName: transfer.assetName,
      changesSummary: `Approved transfer for ${transfer.assetNumber}. Now in transit.`,
      status: 'SUCCESS',
    });

    return transfer;
  }

  public completeTransfer(transferId: string, session?: UserSession | null): AssetTransfer {
    const transfer = this.transfers.find((t) => t.id === transferId);
    if (!transfer) throw new Error(`Transfer "${transferId}" not found.`);

    const asset = this.getAssetById(transfer.assetId);
    if (!asset) throw new Error(`Asset "${transfer.assetId}" not found.`);

    // Record location history
    const history: AssetLocationHistory = {
      id: `lh_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      organizationId: asset.organizationId,
      assetId: asset.id,
      assetNumber: asset.assetNumber,
      previousLocationId: asset.locationId,
      previousLocationName: asset.locationName,
      newLocationId: transfer.toLocationId,
      newLocationName: transfer.toLocationName,
      movedByUserId: session?.userId || 'admin',
      movedByUserName: session?.fullName || 'Receiving Officer',
      effectiveDate: new Date().toISOString().split('T')[0],
      reason: `Completed transfer ${transfer.id}`,
      timestamp: new Date().toISOString(),
    };
    this.locationHistories.unshift(history);

    // Apply updates to asset
    asset.campusId = transfer.toCampusId;
    asset.campusName = transfer.toCampusName;
    asset.locationId = transfer.toLocationId;
    asset.locationName = transfer.toLocationName;
    asset.departmentId = transfer.toDepartmentId;
    asset.departmentName = transfer.toDepartmentName;
    asset.lifecycleStatus = 'ACTIVE';

    transfer.status = 'COMPLETED';
    transfer.receivedByUserId = session?.userId || 'admin';
    transfer.receivedByUserName = session?.fullName || 'Receiving Officer';
    transfer.receivedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      action: 'ASSET_TRANSFER_COMPLETED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Receiving Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      changesSummary: `Completed asset transfer for ${asset.assetNumber} to ${transfer.toCampusName} (${transfer.toLocationName})`,
      status: 'SUCCESS',
    });

    return transfer;
  }

  // ==========================================================================
  // VERIFICATIONS & STOCKTAKES
  // ==========================================================================

  public verifyAsset(
    payload: {
      assetId: string;
      actualLocationId: string;
      actualLocationName: string;
      observedCondition: AssetCondition;
      actualCustodian?: string;
      serialNumberMatches: boolean;
      notes?: string;
    },
    session?: UserSession | null
  ): AssetVerificationRecord {
    const asset = this.getAssetById(payload.assetId);
    if (!asset) throw new Error(`Asset "${payload.assetId}" not found.`);

    let result: AssetVerificationRecord['result'] = 'VERIFIED';
    if (!payload.serialNumberMatches) {
      result = 'MISMATCH';
    } else if (payload.actualLocationId !== asset.locationId) {
      result = 'WRONG_LOCATION';
    } else if (payload.observedCondition !== asset.currentCondition) {
      result = 'CONDITION_MISMATCH';
    }

    const record: AssetVerificationRecord = {
      id: `verif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      assetId: asset.id,
      assetNumber: asset.assetNumber,
      assetName: asset.name,
      expectedLocationId: asset.locationId,
      actualLocationId: payload.actualLocationId,
      expectedCustodian: asset.custodianEmployeeName || asset.assignedStudentName,
      actualCustodian: payload.actualCustodian,
      expectedCondition: asset.currentCondition,
      observedCondition: payload.observedCondition,
      serialNumberVerified: payload.serialNumberMatches,
      result,
      verifiedByUserId: session?.userId || 'admin',
      verifiedByUserName: session?.fullName || 'Field Inspector',
      verifiedAt: new Date().toISOString(),
      notes: payload.notes,
    };

    // Update asset verification stamp
    asset.lastVerifiedDate = new Date().toISOString().split('T')[0];
    asset.lastVerifiedBy = session?.fullName || 'Field Inspector';
    asset.verificationStatus = result === 'VERIFIED' ? 'VERIFIED' : 'DISCREPANCY';
    asset.currentCondition = payload.observedCondition;

    this.verifications.unshift(record);
    this.saveState();

    auditService.log({
      action: 'ASSET_VERIFIED' as any,
      organizationId: asset.organizationId,
      campusId: asset.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Field Inspector',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: asset.id,
      entityName: asset.name,
      changesSummary: `Verified asset ${asset.assetNumber}: ${result}`,
      details: record,
      status: 'SUCCESS',
    });

    return record;
  }

  public createStocktakeSession(
    payload: {
      campusId: string;
      campusName?: string;
      title: string;
      targetLocationId?: string;
      targetLocationName?: string;
      targetDepartmentId?: string;
      targetDepartmentName?: string;
      targetCategoryId?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): AssetStocktakeSession {
    const sessionCode = `AST-ST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const expectedAssets = this.assets.filter(
      (a) =>
        a.campusId === payload.campusId &&
        (!payload.targetCategoryId || a.categoryId === payload.targetCategoryId) &&
        (!payload.targetLocationId || a.locationId === payload.targetLocationId)
    );

    const newSession: AssetStocktakeSession = {
      id: `st_ast_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      sessionCode,
      title: payload.title,
      targetLocationId: payload.targetLocationId,
      targetLocationName: payload.targetLocationName,
      targetDepartmentId: payload.targetDepartmentId,
      targetDepartmentName: payload.targetDepartmentName,
      targetCategoryId: payload.targetCategoryId,
      assignedCounters: [
        {
          userId: session?.userId || 'admin',
          userName: session?.fullName || 'Auditor',
          role: (session?.activeRole as any) || 'Admin',
        },
      ],
      status: 'OPEN',
      expectedAssetsCount: expectedAssets.length,
      verifiedAssetsCount: 0,
      missingAssetsCount: 0,
      discrepanciesCount: 0,
      startedAt: new Date().toISOString(),
      notes: payload.notes,
    };

    this.stocktakes.unshift(newSession);
    this.saveState();

    auditService.log({
      action: 'STOCKTAKE_STARTED' as any,
      organizationId: newSession.organizationId,
      campusId: newSession.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Auditor',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: newSession.id,
      entityName: newSession.title,
      changesSummary: `Started asset stocktake session ${newSession.sessionCode} with ${expectedAssets.length} expected assets`,
      status: 'SUCCESS',
    });

    return newSession;
  }

  public finalizeStocktakeSession(sessionId: string, session?: UserSession | null): AssetStocktakeSession {
    const stocktake = this.stocktakes.find((s) => s.id === sessionId);
    if (!stocktake) throw new Error(`Stocktake session "${sessionId}" not found.`);

    stocktake.status = 'FINALIZED';
    stocktake.finalizedAt = new Date().toISOString();
    stocktake.finalizedByUserId = session?.userId || 'admin';
    stocktake.finalizedByUserName = session?.fullName || 'Asset Auditor';

    this.saveState();

    auditService.log({
      action: 'STOCKTAKE_FINALIZED' as any,
      organizationId: stocktake.organizationId,
      campusId: stocktake.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Asset Auditor',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: stocktake.id,
      entityName: stocktake.title,
      changesSummary: `Finalized asset stocktake ${stocktake.sessionCode}. Verified: ${stocktake.verifiedAssetsCount}, Missing: ${stocktake.missingAssetsCount}`,
      status: 'SUCCESS',
    });

    return stocktake;
  }
}

export const assetService = new AssetService();

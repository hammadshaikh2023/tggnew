/**
 * The Great Garden School OS - School Inventory & Stock Balance Service
 * Multi-tenant, campus-isolated movement-ledger architecture, stock issues,
 * receipts, inter-store transfers, negative stock protection, and stocktakes.
 */

import {
  InventoryItem,
  InventoryCategory,
  InventoryLocation,
  InventoryMovement,
  InventoryStocktakeSession,
  InventoryStocktakeItemCount,
  InventoryMovementType,
  StockStatus,
} from '../../types/assetInventory';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_INVENTORY_CATEGORIES,
  SEED_INVENTORY_LOCATIONS,
  SEED_INVENTORY_ITEMS,
  SEED_INVENTORY_MOVEMENTS,
  SEED_INVENTORY_STOCKTAKES,
} from '../../db/assetInventorySeeds';

const STORAGE_KEYS = {
  ITEMS: 'tgg_inventory_items_v1',
  CATEGORIES: 'tgg_inventory_categories_v1',
  LOCATIONS: 'tgg_inventory_locations_v1',
  MOVEMENTS: 'tgg_inventory_movements_v1',
  STOCKTAKES: 'tgg_inventory_stocktakes_v1',
  ITEM_COUNTS: 'tgg_inventory_item_counts_v1',
};

class InventoryService {
  private items: InventoryItem[] = [];
  private categories: InventoryCategory[] = [];
  private locations: InventoryLocation[] = [];
  private movements: InventoryMovement[] = [];
  private stocktakes: InventoryStocktakeSession[] = [];
  private itemCounts: InventoryStocktakeItemCount[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedItems = localStorage.getItem(STORAGE_KEYS.ITEMS);
      this.items = storedItems ? JSON.parse(storedItems) : [...SEED_INVENTORY_ITEMS];

      const storedCats = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      this.categories = storedCats ? JSON.parse(storedCats) : [...SEED_INVENTORY_CATEGORIES];

      const storedLocs = localStorage.getItem(STORAGE_KEYS.LOCATIONS);
      this.locations = storedLocs ? JSON.parse(storedLocs) : [...SEED_INVENTORY_LOCATIONS];

      const storedMovs = localStorage.getItem(STORAGE_KEYS.MOVEMENTS);
      this.movements = storedMovs ? JSON.parse(storedMovs) : [...SEED_INVENTORY_MOVEMENTS];

      const storedSt = localStorage.getItem(STORAGE_KEYS.STOCKTAKES);
      this.stocktakes = storedSt ? JSON.parse(storedSt) : [...SEED_INVENTORY_STOCKTAKES];

      const storedCounts = localStorage.getItem(STORAGE_KEYS.ITEM_COUNTS);
      this.itemCounts = storedCounts ? JSON.parse(storedCounts) : [];
    } catch {
      this.items = [...SEED_INVENTORY_ITEMS];
      this.categories = [...SEED_INVENTORY_CATEGORIES];
      this.locations = [...SEED_INVENTORY_LOCATIONS];
      this.movements = [...SEED_INVENTORY_MOVEMENTS];
      this.stocktakes = [...SEED_INVENTORY_STOCKTAKES];
      this.itemCounts = [];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(this.items));
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(this.categories));
      localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(this.locations));
      localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(this.movements));
      localStorage.setItem(STORAGE_KEYS.STOCKTAKES, JSON.stringify(this.stocktakes));
      localStorage.setItem(STORAGE_KEYS.ITEM_COUNTS, JSON.stringify(this.itemCounts));
    } catch {
      // Quota exceeded or private browsing
    }
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  public getAllItems(params?: {
    campusId?: string;
    categoryId?: string;
    stockStatus?: string;
    search?: string;
  }): InventoryItem[] {
    let list = [...this.items];

    if (params?.campusId) {
      list = list.filter((i) => i.campusId === params.campusId);
    }
    if (params?.categoryId) {
      list = list.filter((i) => i.categoryId === params.categoryId);
    }
    if (params?.stockStatus) {
      list = list.filter((i) => i.stockStatus === params.stockStatus);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (i) =>
          i.itemName.toLowerCase().includes(q) ||
          i.itemCode.toLowerCase().includes(q) ||
          i.sku.toLowerCase().includes(q) ||
          (i.description && i.description.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getItemById(id: string): InventoryItem | undefined {
    return this.items.find((i) => i.id === id);
  }

  public getItemByCode(code: string): InventoryItem | undefined {
    return this.items.find((i) => i.itemCode.toLowerCase() === code.toLowerCase().trim());
  }

  public getAllCategories(): InventoryCategory[] {
    return [...this.categories];
  }

  public getAllLocations(campusId?: string): InventoryLocation[] {
    if (campusId) {
      return this.locations.filter((l) => l.campusId === campusId);
    }
    return [...this.locations];
  }

  public getMovements(itemId?: string): InventoryMovement[] {
    if (itemId) {
      return this.movements.filter((m) => m.itemId === itemId);
    }
    return [...this.movements];
  }

  public getStocktakes(campusId?: string): InventoryStocktakeSession[] {
    if (campusId) {
      return this.stocktakes.filter((s) => s.campusId === campusId);
    }
    return [...this.stocktakes];
  }

  public getItemCounts(sessionId?: string): InventoryStocktakeItemCount[] {
    if (sessionId) {
      return this.itemCounts.filter((c) => c.sessionId === sessionId);
    }
    return [...this.itemCounts];
  }

  // ==========================================================================
  // ITEM CREATION & UPDATES
  // ==========================================================================

  public createItem(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      itemName: string;
      sku: string;
      description?: string;
      categoryId: string;
      unitOfMeasure: InventoryItem['unitOfMeasure'];
      reorderLevel: number;
      minimumStock: number;
      maximumStock: number;
      initialStock?: number;
      allowNegativeStock?: boolean;
      unitCostReference?: number;
      currency?: string;
    },
    session?: UserSession | null
  ): InventoryItem {
    const category = this.categories.find((c) => c.id === payload.categoryId);
    const itemSequence = this.items.length + 101;
    const itemCode = `TGG-INV-${String(itemSequence).padStart(6, '0')}`;
    const barcodeOpaqueToken = `INV:b64:${btoa(`inv_${Date.now()}_${itemSequence}`)}`;

    const initialStock = payload.initialStock || 0;
    const stockStatus = this.determineStockStatus(initialStock, payload.minimumStock, payload.reorderLevel);

    const newItem: InventoryItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: payload.organizationId || session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      itemCode,
      sku: payload.sku.trim().toUpperCase(),
      barcodeOpaqueToken,
      itemName: payload.itemName.trim(),
      description: payload.description,
      categoryId: payload.categoryId,
      categoryName: category?.name || 'Supplies',
      unitOfMeasure: payload.unitOfMeasure,
      reorderLevel: payload.reorderLevel,
      minimumStock: payload.minimumStock,
      maximumStock: payload.maximumStock,
      currentAvailableStock: initialStock,
      stockStatus,
      allowNegativeStock: payload.allowNegativeStock ?? false,
      unitCostReference: payload.unitCostReference,
      currency: payload.currency || 'USD',
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.items.unshift(newItem);

    // If initial stock provided, log an initial receipt movement
    if (initialStock > 0) {
      const initialMovement: InventoryMovement = {
        id: `mov_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        organizationId: newItem.organizationId,
        campusId: newItem.campusId,
        itemId: newItem.id,
        itemCode: newItem.itemCode,
        itemName: newItem.itemName,
        movementType: 'RECEIPT',
        quantity: initialStock,
        balanceAfter: initialStock,
        unitOfMeasure: newItem.unitOfMeasure,
        reason: 'Initial Opening Stock Registration',
        actorUserId: session?.userId || 'admin',
        actorUserName: session?.fullName || 'Stock Registrar',
        timestamp: new Date().toISOString(),
      };
      this.movements.unshift(initialMovement);
    }

    this.saveState();

    auditService.log({
      action: 'INVENTORY_ITEM_CREATED' as any,
      organizationId: newItem.organizationId,
      campusId: newItem.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Stock Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'INVENTORY' as any,
      entityId: newItem.id,
      entityName: newItem.itemName,
      changesSummary: `Created inventory item ${newItem.itemCode} (${newItem.itemName}) with ${initialStock} ${newItem.unitOfMeasure}`,
      details: newItem,
      status: 'SUCCESS',
    });

    return newItem;
  }

  public updateItem(
    id: string,
    updates: Partial<InventoryItem>,
    session?: UserSession | null
  ): InventoryItem {
    const item = this.getItemById(id);
    if (!item) throw new Error(`Inventory item "${id}" not found.`);

    Object.assign(item, updates, {
      updatedAt: new Date().toISOString(),
    });

    // Recalculate status in case thresholds changed
    item.stockStatus = this.determineStockStatus(item.currentAvailableStock, item.minimumStock, item.reorderLevel);

    this.saveState();

    auditService.log({
      action: 'INVENTORY_ITEM_UPDATED' as any,
      organizationId: item.organizationId,
      campusId: item.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Stock Registrar',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'INVENTORY' as any,
      entityId: item.id,
      entityName: item.itemName,
      changesSummary: `Updated inventory item parameters for ${item.itemCode}`,
      details: updates,
      status: 'SUCCESS',
    });

    return item;
  }

  // ==========================================================================
  // MOVEMENT LEDGER & STOCK LEVEL LOGIC
  // ==========================================================================

  public recordMovement(
    payload: {
      itemId: string;
      movementType: InventoryMovementType;
      quantity: number;
      sourceLocationId?: string;
      sourceLocationName?: string;
      destinationLocationId?: string;
      destinationLocationName?: string;
      recipientDepartmentId?: string;
      recipientDepartmentName?: string;
      recipientEmployeeId?: string;
      recipientEmployeeName?: string;
      reason: string;
      referenceDocNumber?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): InventoryMovement {
    const item = this.getItemById(payload.itemId);
    if (!item) throw new Error(`Inventory item "${payload.itemId}" not found.`);

    if (payload.quantity === 0) {
      throw new Error(`Quantity cannot be zero.`);
    }

    if (payload.movementType !== 'COUNT_CORRECTION' && payload.quantity < 0) {
      throw new Error(`Quantity must be greater than zero.`);
    }

    let delta = 0;
    switch (payload.movementType) {
      case 'RECEIPT':
      case 'TRANSFER_IN':
      case 'ADJUSTMENT_IN':
      case 'RETURN':
        delta = payload.quantity;
        break;
      case 'ISSUE':
      case 'TRANSFER_OUT':
      case 'ADJUSTMENT_OUT':
      case 'DAMAGE':
      case 'LOSS':
        delta = -payload.quantity;
        break;
      case 'COUNT_CORRECTION':
        delta = payload.quantity;
        break;
    }

    const projectedBalance = item.currentAvailableStock + delta;

    // Negative stock check
    if (projectedBalance < 0 && !item.allowNegativeStock) {
      throw new Error(
        `Insufficient stock for item "${item.itemName}". Available: ${item.currentAvailableStock} ${item.unitOfMeasure}, Requested: ${Math.abs(payload.quantity)} ${item.unitOfMeasure}. Negative stock is prohibited.`
      );
    }

    item.currentAvailableStock = projectedBalance;
    item.stockStatus = this.determineStockStatus(projectedBalance, item.minimumStock, item.reorderLevel);
    item.updatedAt = new Date().toISOString();

    const movement: InventoryMovement = {
      id: `mov_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId: item.organizationId,
      campusId: item.campusId,
      itemId: item.id,
      itemCode: item.itemCode,
      itemName: item.itemName,
      movementType: payload.movementType,
      quantity: Math.abs(payload.quantity),
      balanceAfter: projectedBalance,
      unitOfMeasure: item.unitOfMeasure,
      sourceLocationId: payload.sourceLocationId,
      sourceLocationName: payload.sourceLocationName,
      destinationLocationId: payload.destinationLocationId,
      destinationLocationName: payload.destinationLocationName,
      recipientDepartmentId: payload.recipientDepartmentId,
      recipientDepartmentName: payload.recipientDepartmentName,
      recipientEmployeeId: payload.recipientEmployeeId,
      recipientEmployeeName: payload.recipientEmployeeName,
      reason: payload.reason,
      referenceDocNumber: payload.referenceDocNumber,
      actorUserId: session?.userId || 'admin',
      actorUserName: session?.fullName || 'Stock Officer',
      timestamp: new Date().toISOString(),
      notes: payload.notes,
    };

    this.movements.unshift(movement);
    this.saveState();

    auditService.log({
      action: 'INVENTORY_MOVEMENT_RECORDED' as any,
      organizationId: item.organizationId,
      campusId: item.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Stock Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'INVENTORY' as any,
      entityId: item.id,
      entityName: item.itemName,
      changesSummary: `${payload.movementType} of ${payload.quantity} ${item.unitOfMeasure} on ${item.itemCode}. New Balance: ${projectedBalance}`,
      details: movement,
      status: 'SUCCESS',
    });

    return movement;
  }

  public issueStock(
    itemId: string,
    quantity: number,
    payload: {
      recipientDepartmentId?: string;
      recipientDepartmentName?: string;
      recipientEmployeeId?: string;
      recipientEmployeeName?: string;
      sourceLocationId?: string;
      sourceLocationName?: string;
      reason: string;
      referenceDocNumber?: string;
    },
    session?: UserSession | null
  ): InventoryMovement {
    return this.recordMovement(
      {
        itemId,
        movementType: 'ISSUE',
        quantity,
        sourceLocationId: payload.sourceLocationId,
        sourceLocationName: payload.sourceLocationName,
        recipientDepartmentId: payload.recipientDepartmentId,
        recipientDepartmentName: payload.recipientDepartmentName,
        recipientEmployeeId: payload.recipientEmployeeId,
        recipientEmployeeName: payload.recipientEmployeeName,
        reason: payload.reason,
        referenceDocNumber: payload.referenceDocNumber,
      },
      session
    );
  }

  public receiveStock(
    itemId: string,
    quantity: number,
    payload: {
      destinationLocationId?: string;
      destinationLocationName?: string;
      reason: string;
      referenceDocNumber?: string;
    },
    session?: UserSession | null
  ): InventoryMovement {
    return this.recordMovement(
      {
        itemId,
        movementType: 'RECEIPT',
        quantity,
        destinationLocationId: payload.destinationLocationId,
        destinationLocationName: payload.destinationLocationName,
        reason: payload.reason,
        referenceDocNumber: payload.referenceDocNumber,
      },
      session
    );
  }

  public transferStock(
    itemId: string,
    quantity: number,
    payload: {
      sourceLocationId: string;
      sourceLocationName?: string;
      destinationLocationId: string;
      destinationLocationName?: string;
      reason: string;
      referenceDocNumber?: string;
    },
    session?: UserSession | null
  ): { outMovement: InventoryMovement; inMovement: InventoryMovement } {
    const item = this.getItemById(itemId);
    if (!item) throw new Error(`Inventory item "${itemId}" not found.`);

    // Record TRANSFER_OUT
    const outMovement = this.recordMovement(
      {
        itemId,
        movementType: 'TRANSFER_OUT',
        quantity,
        sourceLocationId: payload.sourceLocationId,
        sourceLocationName: payload.sourceLocationName,
        destinationLocationId: payload.destinationLocationId,
        destinationLocationName: payload.destinationLocationName,
        reason: `Transfer to ${payload.destinationLocationName || payload.destinationLocationId}: ${payload.reason}`,
        referenceDocNumber: payload.referenceDocNumber,
      },
      session
    );

    // Record TRANSFER_IN
    const inMovement = this.recordMovement(
      {
        itemId,
        movementType: 'TRANSFER_IN',
        quantity,
        sourceLocationId: payload.sourceLocationId,
        sourceLocationName: payload.sourceLocationName,
        destinationLocationId: payload.destinationLocationId,
        destinationLocationName: payload.destinationLocationName,
        reason: `Transfer received from ${payload.sourceLocationName || payload.sourceLocationId}: ${payload.reason}`,
        referenceDocNumber: payload.referenceDocNumber,
      },
      session
    );

    return { outMovement, inMovement };
  }

  public adjustStock(
    itemId: string,
    deltaQuantity: number,
    reason: string,
    session?: UserSession | null
  ): InventoryMovement {
    if (deltaQuantity === 0) {
      throw new Error(`Adjustment quantity cannot be zero.`);
    }

    const movementType: InventoryMovementType = deltaQuantity > 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT';
    return this.recordMovement(
      {
        itemId,
        movementType,
        quantity: Math.abs(deltaQuantity),
        reason,
      },
      session
    );
  }

  // ==========================================================================
  // INVENTORY STOCKTAKES
  // ==========================================================================

  public createStocktakeSession(
    payload: {
      campusId: string;
      campusName?: string;
      title: string;
      locationId: string;
      locationName: string;
      targetCategoryId?: string;
      targetCategoryName?: string;
      isBlindCount?: boolean;
      notes?: string;
    },
    session?: UserSession | null
  ): InventoryStocktakeSession {
    const sessionCode = `INV-ST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const itemsInScope = this.items.filter(
      (i) =>
        i.campusId === payload.campusId &&
        (!payload.targetCategoryId || i.categoryId === payload.targetCategoryId)
    );

    const stocktake: InventoryStocktakeSession = {
      id: `st_inv_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      sessionCode,
      title: payload.title,
      locationId: payload.locationId,
      locationName: payload.locationName,
      targetCategoryId: payload.targetCategoryId,
      targetCategoryName: payload.targetCategoryName,
      assignedCounters: [
        {
          userId: session?.userId || 'admin',
          userName: session?.fullName || 'Stock Officer',
        },
      ],
      isBlindCount: payload.isBlindCount ?? false,
      status: 'OPEN',
      itemsExpectedCount: itemsInScope.length,
      itemsCountedCount: 0,
      totalVarianceQuantity: 0,
      startedAt: new Date().toISOString(),
      notes: payload.notes,
    };

    this.stocktakes.unshift(stocktake);
    this.saveState();

    auditService.log({
      action: 'STOCKTAKE_STARTED' as any,
      organizationId: stocktake.organizationId,
      campusId: stocktake.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Stock Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'INVENTORY' as any,
      entityId: stocktake.id,
      entityName: stocktake.title,
      changesSummary: `Started inventory stocktake session ${stocktake.sessionCode}`,
      status: 'SUCCESS',
    });

    return stocktake;
  }

  public recordItemCount(
    sessionId: string,
    itemId: string,
    countedQuantity: number,
    session?: UserSession | null
  ): InventoryStocktakeItemCount {
    const stocktake = this.stocktakes.find((s) => s.id === sessionId);
    if (!stocktake) throw new Error(`Stocktake "${sessionId}" not found.`);

    const item = this.getItemById(itemId);
    if (!item) throw new Error(`Item "${itemId}" not found.`);

    const expectedQuantity = item.currentAvailableStock;
    const variance = countedQuantity - expectedQuantity;

    let varianceCategory: InventoryStocktakeItemCount['varianceCategory'] = 'NONE';
    if (variance < 0) varianceCategory = 'SHORT';
    else if (variance > 0) varianceCategory = 'OVER';

    const countRecord: InventoryStocktakeItemCount = {
      id: `cnt_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      sessionId,
      itemId: item.id,
      itemCode: item.itemCode,
      itemName: item.itemName,
      unitOfMeasure: item.unitOfMeasure,
      expectedQuantity,
      countedQuantity,
      variance,
      varianceCategory,
      reconciliationStatus: variance === 0 ? 'ACCEPTED' : 'PENDING',
      countedByUserId: session?.userId || 'admin',
      countedByUserName: session?.fullName || 'Counter',
      countedAt: new Date().toISOString(),
    };

    this.itemCounts.unshift(countRecord);
    stocktake.itemsCountedCount += 1;
    stocktake.totalVarianceQuantity += variance;

    this.saveState();
    return countRecord;
  }

  public reconcileStocktakeCount(
    countId: string,
    action: 'ACCEPTED' | 'ADJUSTED',
    remarks?: string,
    session?: UserSession | null
  ): InventoryStocktakeItemCount {
    const countRecord = this.itemCounts.find((c) => c.id === countId);
    if (!countRecord) throw new Error(`Count record "${countId}" not found.`);

    countRecord.reconciliationStatus = action;
    if (remarks) {
      countRecord.notes = remarks;
    }

    // If adjusted, create a COUNT_CORRECTION movement
    if (action === 'ADJUSTED' && countRecord.variance !== 0) {
      const movement = this.recordMovement(
        {
          itemId: countRecord.itemId,
          movementType: 'COUNT_CORRECTION',
          quantity: countRecord.variance,
          reason: `Stocktake Reconciliation (${countRecord.sessionId}): ${remarks || 'Physical variance adjustment'}`,
        },
        session
      );
      countRecord.reconciliationMovementId = movement.id;
    }

    this.saveState();
    return countRecord;
  }

  public finalizeStocktakeSession(
    sessionId: string,
    session?: UserSession | null
  ): InventoryStocktakeSession {
    const stocktake = this.stocktakes.find((s) => s.id === sessionId);
    if (!stocktake) throw new Error(`Stocktake "${sessionId}" not found.`);

    stocktake.status = 'FINALIZED';
    stocktake.finalizedAt = new Date().toISOString();
    stocktake.finalizedByUserId = session?.userId || 'admin';
    stocktake.finalizedByUserName = session?.fullName || 'Stock Officer';

    this.saveState();

    auditService.log({
      action: 'STOCKTAKE_FINALIZED' as any,
      organizationId: stocktake.organizationId,
      campusId: stocktake.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Stock Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'INVENTORY' as any,
      entityId: stocktake.id,
      entityName: stocktake.title,
      changesSummary: `Finalized inventory stocktake ${stocktake.sessionCode}. Counted: ${stocktake.itemsCountedCount}, Variance: ${stocktake.totalVarianceQuantity}`,
      status: 'SUCCESS',
    });

    return stocktake;
  }

  // ==========================================================================
  // HELPERS
  // ==========================================================================

  private determineStockStatus(balance: number, minStock: number, reorderLevel: number): StockStatus {
    if (balance <= 0) return 'OUT_OF_STOCK';
    if (balance <= minStock) return 'CRITICAL';
    if (balance <= reorderLevel) return 'LOW';
    return 'NORMAL';
  }
}

export const inventoryService = new InventoryService();

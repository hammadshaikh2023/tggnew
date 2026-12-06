/**
 * The Great Garden School OS - Canteen Food Inventory & FEFO Service
 * 
 * ARCHITECTURE INTEGRATION (PHASE 21A-F BOUNDARY B):
 * - Canonical Inventory Authority: The school's canonical stock balances,
 *   movements, and item balances are owned exclusively by InventoryService
 *   (src/services/operations/inventoryService.ts).
 * - Canteen subsystem does NOT maintain a separate, conflicting inventory ledger.
 * - Food inventory items link directly to canonical InventoryItem records via canonicalInventoryId.
 * - Batch arrivals and consumption register canonical movements (RECEIPT, ISSUE)
 *   in InventoryService to ensure authoritative stock levels remain accurate.
 * - Batch expiry and FEFO tracking utilize institution-configured safety thresholds.
 */

import {
  FoodInventoryItem,
  FoodInventoryBatch,
} from '../../types/canteen';
import {
  MOCK_FOOD_INVENTORY,
  MOCK_INVENTORY_BATCHES,
  DEFAULT_ORG_ID,
} from './mockCanteenData';
import { inventoryService } from '../operations/inventoryService';
import { canteenSafetyService } from './canteenSafetyService';

class CanteenInventoryService {
  private items: FoodInventoryItem[] = [...MOCK_FOOD_INVENTORY];
  private batches: FoodInventoryBatch[] = [...MOCK_INVENTORY_BATCHES];

  public getItems(orgId: string = DEFAULT_ORG_ID): FoodInventoryItem[] {
    return this.items
      .filter((i) => i.organizationId === orgId)
      .map((item) => {
        // Synchronize current stock with canonical inventory service if mapped
        if (item.canonicalInventoryId) {
          const canonicalItem = inventoryService.getItemById(item.canonicalInventoryId);
          if (canonicalItem) {
            return {
              ...item,
              currentStock: canonicalItem.currentAvailableStock,
            };
          }
        }
        return item;
      });
  }

  public getItemById(id: string, orgId: string = DEFAULT_ORG_ID): FoodInventoryItem | undefined {
    const item = this.items.find((i) => i.id === id && i.organizationId === orgId);
    if (!item) return undefined;
    if (item.canonicalInventoryId) {
      const canonicalItem = inventoryService.getItemById(item.canonicalInventoryId);
      if (canonicalItem) {
        return {
          ...item,
          currentStock: canonicalItem.currentAvailableStock,
        };
      }
    }
    return item;
  }

  public getBatches(
    foodItemId?: string,
    orgId: string = DEFAULT_ORG_ID
  ): FoodInventoryBatch[] {
    return this.batches
      .filter((b) => {
        if (b.organizationId !== orgId) return false;
        if (foodItemId && b.foodInventoryItemId !== foodItemId) return false;
        return true;
      })
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()); // FEFO order
  }

  public getLowStockAlerts(orgId: string = DEFAULT_ORG_ID): FoodInventoryItem[] {
    return this.getItems(orgId).filter((i) => i.currentStock <= i.reorderPoint);
  }

  /**
   * Identifies nearing expiry batches based on institutional food safety thresholds.
   */
  public getExpiringBatches(
    daysThreshold?: number,
    orgId: string = DEFAULT_ORG_ID
  ): FoodInventoryBatch[] {
    const thresholds = canteenSafetyService.getThresholds(orgId);
    const horizonDays = daysThreshold !== undefined ? daysThreshold : thresholds.batchExpiryWarningDays;

    const now = new Date();
    const thresholdDate = new Date(now.getTime() + horizonDays * 24 * 60 * 60 * 1000);

    return this.batches
      .filter((b) => {
        if (b.organizationId !== orgId) return false;
        if (b.status === 'DEPLETED' || b.status === 'DISPOSED') return false;
        const expiry = new Date(b.expiryDate);
        return b.isNearingExpiry || expiry <= thresholdDate;
      })
      .map((b) => {
        b.isNearingExpiry = true;
        return b;
      })
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
  }

  /**
   * Receives a food batch and records canonical stock movement in InventoryService
   */
  public createBatch(
    data: Omit<FoodInventoryBatch, 'id' | 'batchNumber' | 'status' | 'isNearingExpiry' | 'createdAt' | 'updatedAt' | 'organizationId'> & {
      organizationId?: string;
    },
    orgId: string = DEFAULT_ORG_ID
  ): FoodInventoryBatch {
    const year = new Date().getFullYear();
    const count = this.batches.length + 1;
    const batchNumber = `TGG-CAN-BCH-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const thresholds = canteenSafetyService.getThresholds(orgId);
    const expiryTime = new Date(data.expiryDate).getTime();
    const warningWindowMs = thresholds.batchExpiryWarningDays * 24 * 60 * 60 * 1000;
    const isNearingExpiry = expiryTime <= Date.now() + warningWindowMs;

    const newBatch: FoodInventoryBatch = {
      ...data,
      id: `bch-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      batchNumber,
      organizationId: orgId,
      status: 'IN_USE',
      isNearingExpiry,
      createdAt: now,
      updatedAt: now,
    };

    this.batches.push(newBatch);

    // Record receipt in canonical inventory ledger if mapped
    const item = this.items.find((i) => i.id === data.foodInventoryItemId && i.organizationId === orgId);
    if (item) {
      if (item.canonicalInventoryId) {
        try {
          const canonical = inventoryService.getItemById(item.canonicalInventoryId);
          if (canonical) {
            inventoryService.recordMovement({
              itemId: canonical.id,
              movementType: 'RECEIPT',
              quantity: data.quantityReceived,
              reason: `Canteen Food Batch Inward ${batchNumber} (${data.itemName})`,
              referenceDocNumber: batchNumber,
              notes: `Supplier: ${data.supplierName || 'Canteen Direct'}, Expiry: ${data.expiryDate}`,
            });
            item.currentStock = canonical.currentAvailableStock;
          } else {
            item.currentStock += data.quantityReceived;
          }
        } catch {
          item.currentStock += data.quantityReceived;
        }
      } else {
        item.currentStock += data.quantityReceived;
      }
      item.updatedAt = now;
    }

    return newBatch;
  }

  /**
   * Consumes from FEFO batch and updates canonical inventory movement ledger
   */
  public consumeFromBatch(
    batchId: string,
    quantity: number,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; batch?: FoodInventoryBatch; error?: string } {
    const batch = this.batches.find((b) => b.id === batchId && b.organizationId === orgId);
    if (!batch) return { success: false, error: 'Batch not found' };

    if (quantity > batch.quantityRemaining) {
      return {
        success: false,
        error: `Insufficient batch quantity. Remaining: ${batch.quantityRemaining} ${batch.unitOfMeasure}. Requested: ${quantity}.`,
      };
    }

    batch.quantityRemaining -= quantity;
    if (batch.quantityRemaining === 0) {
      batch.status = 'DEPLETED';
    }
    const now = new Date().toISOString();
    batch.updatedAt = now;

    // Update canonical inventory ledger
    const item = this.items.find((i) => i.id === batch.foodInventoryItemId && i.organizationId === orgId);
    if (item) {
      if (item.canonicalInventoryId) {
        try {
          const canonical = inventoryService.getItemById(item.canonicalInventoryId);
          if (canonical) {
            inventoryService.recordMovement({
              itemId: canonical.id,
              movementType: 'ISSUE',
              quantity,
              reason: `Canteen Kitchen Consumption Batch ${batch.batchNumber}`,
              referenceDocNumber: batch.batchNumber,
              notes: `Preparation consumption from batch ${batch.batchNumber}`,
            });
            item.currentStock = canonical.currentAvailableStock;
          } else {
            item.currentStock = Math.max(0, item.currentStock - quantity);
          }
        } catch {
          item.currentStock = Math.max(0, item.currentStock - quantity);
        }
      } else {
        item.currentStock = Math.max(0, item.currentStock - quantity);
      }
      item.updatedAt = now;
    }

    return { success: true, batch };
  }

  public resetToDefault(): void {
    this.items = [...MOCK_FOOD_INVENTORY];
    this.batches = [...MOCK_INVENTORY_BATCHES];
  }
}

export const canteenInventoryService = new CanteenInventoryService();

import {
  FoodWastageRecord,
  WastageReason,
} from '../../types/canteen';
import { MOCK_WASTAGE_RECORDS, DEFAULT_ORG_ID } from './mockCanteenData';
import { inventoryService } from '../operations/inventoryService';
import { canteenInventoryService } from './canteenInventoryService';

class CanteenWastageService {
  private records: FoodWastageRecord[] = [...MOCK_WASTAGE_RECORDS];

  public getRecords(orgId: string = DEFAULT_ORG_ID): FoodWastageRecord[] {
    return this.records.filter((r) => r.organizationId === orgId);
  }

  public getRecordById(id: string, orgId: string = DEFAULT_ORG_ID): FoodWastageRecord | undefined {
    return this.records.find((r) => r.id === id && r.organizationId === orgId);
  }

  public createRecord(
    data: Omit<FoodWastageRecord, 'id' | 'recordNumber' | 'organizationId' | 'status' | 'createdAt' | 'updatedAt'> & {
      organizationId?: string;
    },
    orgId: string = DEFAULT_ORG_ID
  ): FoodWastageRecord {
    const year = new Date().getFullYear();
    const count = this.records.length + 1;
    const recordNumber = `TGG-CAN-WST-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newRecord: FoodWastageRecord = {
      ...data,
      id: `wst-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      recordNumber,
      organizationId: data.organizationId || orgId,
      status: 'VERIFIED',
      createdAt: now,
      updatedAt: now,
    };

    this.records.push(newRecord);

    // Record canonical LOSS movement if linked to canonical inventory
    if (data.foodInventoryItemId) {
      try {
        const item = canteenInventoryService.getItemById(data.foodInventoryItemId, orgId);
        if (item?.canonicalInventoryId) {
          const canonical = inventoryService.getItemById(item.canonicalInventoryId);
          if (canonical) {
            inventoryService.recordMovement({
              itemId: canonical.id,
              movementType: 'LOSS',
              quantity: data.quantityWasted,
              reason: `Canteen Food Wastage: ${data.reason} (${recordNumber})`,
              referenceDocNumber: recordNumber,
              notes: data.rootCauseNotes,
            });
          }
        }
      } catch {
        // Non-blocking
      }
    }

    return newRecord;
  }

  public getTotalCostLoss(orgId: string = DEFAULT_ORG_ID): number {
    return this.records
      .filter((r) => r.organizationId === orgId)
      .reduce((sum, r) => sum + r.estimatedCostLoss, 0);
  }

  public getWastageBreakdown(orgId: string = DEFAULT_ORG_ID): Record<WastageReason, number> {
    const breakdown: Record<WastageReason, number> = {
      SPOILED_OR_EXPIRED: 0,
      PREPARATION_TRIM_EXCESS: 0,
      COOKING_OVERDONE: 0,
      OVERPRODUCTION_UNSERVED: 0,
      PLATE_SCRAP_STUDENT: 0,
      EQUIPMENT_FAILURE: 0,
      CONTAMINATION_RISK: 0,
    };

    this.records
      .filter((r) => r.organizationId === orgId)
      .forEach((r) => {
        breakdown[r.reason] = (breakdown[r.reason] || 0) + r.estimatedCostLoss;
      });

    return breakdown;
  }

  public resetToDefault(): void {
    this.records = [...MOCK_WASTAGE_RECORDS];
  }
}

export const canteenWastageService = new CanteenWastageService();

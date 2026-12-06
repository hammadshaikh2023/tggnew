import {
  KitchenProductionBatch,
  KitchenBatchStatus,
} from '../../types/canteen';
import { MOCK_KITCHEN_BATCHES, DEFAULT_ORG_ID } from './mockCanteenData';

class CanteenKitchenService {
  private batches: KitchenProductionBatch[] = [...MOCK_KITCHEN_BATCHES];

  public getBatches(
    orgId: string = DEFAULT_ORG_ID,
    filters?: {
      outletId?: string;
      status?: KitchenBatchStatus;
    }
  ): KitchenProductionBatch[] {
    return this.batches.filter((b) => {
      if (b.organizationId !== orgId) return false;
      if (filters?.outletId && b.outletId !== filters.outletId) return false;
      if (filters?.status && b.status !== filters.status) return false;
      return true;
    });
  }

  public getBatchById(id: string, orgId: string = DEFAULT_ORG_ID): KitchenProductionBatch | undefined {
    return this.batches.find((b) => b.id === id && b.organizationId === orgId);
  }

  public createBatch(
    data: Omit<KitchenProductionBatch, 'id' | 'batchNumber' | 'organizationId' | 'preparedPortions' | 'servedPortions' | 'wastedPortions' | 'createdAt' | 'updatedAt'> & {
      organizationId?: string;
    },
    orgId: string = DEFAULT_ORG_ID
  ): KitchenProductionBatch {
    const year = new Date().getFullYear();
    const count = this.batches.length + 1;
    const batchNumber = `TGG-CAN-KTC-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newBatch: KitchenProductionBatch = {
      ...data,
      id: `ktc-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      batchNumber,
      organizationId: data.organizationId || orgId,
      preparedPortions: 0,
      servedPortions: 0,
      wastedPortions: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.batches.push(newBatch);
    return newBatch;
  }

  public updateBatchStatus(
    batchId: string,
    status: KitchenBatchStatus,
    preparedPortions?: number,
    holdingTempC?: number,
    orgId: string = DEFAULT_ORG_ID
  ): KitchenProductionBatch | undefined {
    const batch = this.getBatchById(batchId, orgId);
    if (!batch) return undefined;

    batch.status = status;
    const now = new Date().toISOString();

    if (status === 'PREPPING' && !batch.actualStartTime) {
      batch.actualStartTime = now;
    }
    if (status === 'HOT_HOLDING' || status === 'COMPLETED') {
      batch.completionTime = now;
    }
    if (preparedPortions !== undefined) {
      batch.preparedPortions = preparedPortions;
    }
    if (holdingTempC !== undefined) {
      batch.holdingTemperatureC = holdingTempC;
    }
    batch.updatedAt = now;
    return batch;
  }

  public recordBatchPortionsServed(
    batchId: string,
    portionsCount: number,
    orgId: string = DEFAULT_ORG_ID
  ): KitchenProductionBatch | undefined {
    const batch = this.getBatchById(batchId, orgId);
    if (!batch) return undefined;
    batch.servedPortions += portionsCount;
    batch.updatedAt = new Date().toISOString();
    return batch;
  }

  public resetToDefault(): void {
    this.batches = [...MOCK_KITCHEN_BATCHES];
  }
}

export const canteenKitchenService = new CanteenKitchenService();

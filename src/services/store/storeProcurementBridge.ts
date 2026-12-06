/**
 * The Great Garden School OS - Phase 21B
 * School Store Procurement Bridge
 * Identifies retail stock shortages and routes requisitions through canonical ProcurementService.
 */

import { DEFAULT_ORG_ID, DEFAULT_CAMPUS_ID } from '../../types/store';
import { storeVariantService } from './storeVariantService';
import { storeCatalogService } from './storeCatalogService';
import { requisitionService } from '../procurement/requisitionService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

export interface StoreStockShortageItem {
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  sku: string;
  canonicalInventoryId: string;
  currentAvailableStock: number;
  reorderPoint: number;
  shortageQuantity: number;
  estimatedUnitCost: number;
}

class StoreProcurementBridge {
  /**
   * Scans all store variants against canonical inventory levels to identify shortages.
   */
  public getShortages(orgId: string = DEFAULT_ORG_ID): StoreStockShortageItem[] {
    const variants = storeVariantService.getVariants({ organizationId: orgId });
    const shortages: StoreStockShortageItem[] = [];

    for (const v of variants) {
      const stockInfo = storeVariantService.getCanonicalStock(v.id, orgId);
      const reorderLevel = v.reorderPoint || 10;

      if (stockInfo.availableStock <= reorderLevel) {
        const product = storeCatalogService.getProductById(v.productId, orgId);
        const shortageQty = Math.max(reorderLevel * 2 - stockInfo.availableStock, 15);

        shortages.push({
          variantId: v.id,
          productId: v.productId,
          productName: product?.name || 'Store Product',
          variantName: v.variantName,
          sku: v.sku,
          canonicalInventoryId: v.canonicalInventoryId,
          currentAvailableStock: stockInfo.availableStock,
          reorderPoint: reorderLevel,
          shortageQuantity: shortageQty,
          estimatedUnitCost: Math.round((v.standardPriceMinor * 0.6) / 100), // ~60% wholesale cost reference
        });
      }
    }

    return shortages;
  }

  /**
   * Creates a formal Purchase Requisition in canonical ProcurementService for store replenishment.
   */
  public createReplenishmentRequisition(
    shortageItems: StoreStockShortageItem[],
    campusId: string = DEFAULT_CAMPUS_ID,
    session?: UserSession | null
  ): {
    success: boolean;
    requisitionId?: string;
    requisitionNumber?: string;
    message: string;
  } {
    if (!shortageItems || shortageItems.length === 0) {
      return { success: false, message: 'No items provided for replenishment requisition.' };
    }

    const orgId = session?.organizationId || DEFAULT_ORG_ID;

    try {
      const reqLines = shortageItems.map((item) => ({
        itemType: 'INVENTORY' as const,
        inventoryItemId: item.canonicalInventoryId,
        inventoryItemCode: item.sku,
        description: `${item.productName} (${item.variantName}) - School Store Replenishment`,
        quantity: item.shortageQuantity,
        unitOfMeasure: 'PCS',
        estimatedUnitCost: item.estimatedUnitCost,
      }));

      const newRequisition = requisitionService.createRequisition(
        {
          organizationId: orgId,
          campusId,
          departmentId: 'dept_school_store',
          departmentName: 'School Store & Uniform Shop',
          priority: 'HIGH',
          requiredDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
          purpose: 'Automated School Store replenishment for low-stock uniform and academic supplies.',
          lines: reqLines,
          notes: 'Generated via School Store Procurement Bridge.',
        },
        session
      );

      if (session) {
        auditService.logAction(session, 'CREATE', 'procurement_requisition', newRequisition.id, newRequisition.requisitionNumber, {
          requisitionNumber: newRequisition.requisitionNumber,
          itemCount: reqLines.length,
          generatedBy: 'store_procurement_bridge',
        });
      }

      return {
        success: true,
        requisitionId: newRequisition.id,
        requisitionNumber: newRequisition.requisitionNumber,
        message: `Replenishment requisition ${newRequisition.requisitionNumber} created in canonical Procurement system.`,
      };
    } catch (e: any) {
      return {
        success: false,
        message: `Failed to create procurement requisition: ${e.message}`,
      };
    }
  }
}

export const storeProcurementBridge = new StoreProcurementBridge();

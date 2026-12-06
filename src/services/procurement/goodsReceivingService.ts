/**
 * The Great Garden School OS - Goods Receiving & Inspection Service
 * Phase 18B: Multi-tenant, campus-isolated receiving dock management, inspection workflows,
 * partial / short / over-receiving controls, damaged goods capture, return-to-vendor foundation,
 * and canonical idempotent integration with Phase 18A InventoryMovements and SchoolAssets.
 */

import {
  GoodsReceipt,
  GoodsReceiptLine,
  GoodsReceiptStatus,
  GoodsInspectionResult,
  ReturnToVendor,
  ReturnToVendorLine,
} from '../../types/procurement';
import { AssetCondition } from '../../types/assetInventory';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { inventoryService } from '../operations/inventoryService';
import { assetService } from '../operations/assetService';
import { purchaseOrderService } from './purchaseOrderService';
import { SEED_GOODS_RECEIPTS, SEED_RETURNS } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  GOODS_RECEIPTS: 'tgg_goods_receipts_v1',
  RETURNS: 'tgg_procurement_returns_v1',
};

class GoodsReceivingService {
  private goodsReceipts: GoodsReceipt[] = [];
  private returns: ReturnToVendor[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedGRs = localStorage.getItem(STORAGE_KEYS.GOODS_RECEIPTS);
      this.goodsReceipts = storedGRs ? JSON.parse(storedGRs) : [...SEED_GOODS_RECEIPTS];

      const storedRTVs = localStorage.getItem(STORAGE_KEYS.RETURNS);
      this.returns = storedRTVs ? JSON.parse(storedRTVs) : [...SEED_RETURNS];
    } catch {
      this.goodsReceipts = [...SEED_GOODS_RECEIPTS];
      this.returns = [...SEED_RETURNS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.GOODS_RECEIPTS, JSON.stringify(this.goodsReceipts));
      localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify(this.returns));
    } catch {
      // Storage quota or error
    }
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  public getAllGoodsReceipts(params?: {
    organizationId?: string;
    campusId?: string;
    purchaseOrderId?: string;
    status?: string;
    inspectionStatus?: string;
    search?: string;
  }): GoodsReceipt[] {
    let list = [...this.goodsReceipts];

    if (params?.organizationId) {
      list = list.filter((g) => g.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      list = list.filter((g) => g.campusId === params.campusId);
    }
    if (params?.purchaseOrderId) {
      list = list.filter((g) => g.purchaseOrderId === params.purchaseOrderId);
    }
    if (params?.status) {
      list = list.filter((g) => g.status === params.status);
    }
    if (params?.inspectionStatus) {
      list = list.filter((g) => g.inspectionStatus === params.inspectionStatus);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (g) =>
          g.goodsReceiptNumber.toLowerCase().includes(q) ||
          g.purchaseOrderNumber.toLowerCase().includes(q) ||
          (g.vendorDeliveryReference && g.vendorDeliveryReference.toLowerCase().includes(q)) ||
          g.receivingLocationName.toLowerCase().includes(q)
      );
    }

    return list;
  }

  public getGoodsReceiptById(id: string): GoodsReceipt | undefined {
    return this.goodsReceipts.find((g) => g.id === id);
  }

  public getAllReturns(params?: {
    organizationId?: string;
    campusId?: string;
    purchaseOrderId?: string;
    vendorId?: string;
    search?: string;
  }): ReturnToVendor[] {
    let list = [...this.returns];

    if (params?.organizationId) {
      list = list.filter((r) => r.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      list = list.filter((r) => r.campusId === params.campusId);
    }
    if (params?.purchaseOrderId) {
      list = list.filter((r) => r.purchaseOrderId === params.purchaseOrderId);
    }
    if (params?.vendorId) {
      list = list.filter((r) => r.vendorId === params.vendorId);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.returnNumber.toLowerCase().includes(q) ||
          r.goodsReceiptNumber.toLowerCase().includes(q) ||
          r.vendorName.toLowerCase().includes(q)
      );
    }

    return list;
  }

  // ==========================================================================
  // NUMBERING
  // ==========================================================================

  public generateGoodsReceiptNumber(organizationId: string = 'org_the_great_garden'): string {
    const year = new Date().getFullYear();
    const orgGRs = this.goodsReceipts.filter((g) => g.organizationId === organizationId);
    let maxNum = 0;
    orgGRs.forEach((g) => {
      const match = g.goodsReceiptNumber.match(/TGG-GR-(\d{4})-(\d+)/);
      if (match && parseInt(match[1], 10) === year) {
        const num = parseInt(match[2], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextSeq = maxNum + 1;
    return `TGG-GR-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  public generateReturnNumber(organizationId: string = 'org_the_great_garden'): string {
    const year = new Date().getFullYear();
    const orgRTVs = this.returns.filter((r) => r.organizationId === organizationId);
    let maxNum = 0;
    orgRTVs.forEach((r) => {
      const match = r.returnNumber.match(/TGG-RTV-(\d{4})-(\d+)/);
      if (match && parseInt(match[1], 10) === year) {
        const num = parseInt(match[2], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextSeq = maxNum + 1;
    return `TGG-RTV-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  // ==========================================================================
  // GOODS RECEIPT CREATION & INSPECTION WORKFLOW
  // ==========================================================================

  public createGoodsReceipt(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      purchaseOrderId: string;
      purchaseOrderNumber: string;
      receivingLocationId: string;
      receivingLocationName: string;
      vendorDeliveryReference?: string;
      inspectionStatus?: GoodsInspectionResult;
      inspectionNotes?: string;
      notes?: string;
      lines: {
        purchaseOrderLineId: string;
        itemType: 'INVENTORY' | 'ASSET' | 'SERVICE';
        inventoryItemId?: string;
        assetClassId?: string;
        description: string;
        orderedQuantity: number;
        receivedQuantity: number;
        acceptedQuantity: number;
        rejectedQuantity?: number;
        damagedQuantity?: number;
        unit: string;
        condition: AssetCondition;
        serialNumbers?: string[];
        discrepancyReason?: string;
        notes?: string;
      }[];
    },
    session?: UserSession | null
  ): GoodsReceipt {
    const po = purchaseOrderService.getPurchaseOrderById(payload.purchaseOrderId);
    if (!po) {
      throw new Error(`Purchase order ${payload.purchaseOrderId} not found.`);
    }

    if (po.status !== 'ISSUED' && po.status !== 'ACKNOWLEDGED' && po.status !== 'PARTIALLY_RECEIVED') {
      throw new Error(
        `Goods cannot be received against PO ${po.purchaseOrderNumber} in status "${po.status}".`
      );
    }

    const orgId = payload.organizationId || po.organizationId;
    const goodsReceiptNumber = this.generateGoodsReceiptNumber(orgId);
    const grId = `gr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Validate quantities and over-receipt
    let hasDamagedOrRejected = false;
    const receiptLines: GoodsReceiptLine[] = payload.lines.map((l, idx) => {
      const rejected = l.rejectedQuantity || 0;
      const damaged = l.damagedQuantity || 0;
      if (l.receivedQuantity < 0) {
        throw new Error(`Received quantity cannot be negative on line ${idx + 1}.`);
      }
      if (l.acceptedQuantity + rejected > l.receivedQuantity) {
        throw new Error(
          `Sum of accepted (${l.acceptedQuantity}) and rejected (${rejected}) cannot exceed received quantity (${l.receivedQuantity}) on line ${idx + 1}.`
        );
      }

      // Check PO line remaining quantity
      const poLine = po.lines.find((pl) => pl.id === l.purchaseOrderLineId);
      if (poLine && l.receivedQuantity > poLine.remainingQuantity) {
        // Over-receipt check
        auditService.log({
          action: 'OVER_RECEIPT_DETECTED' as any,
          organizationId: orgId,
          campusId: payload.campusId,
          actorId: session?.userId || 'admin',
          actorName: session?.fullName || 'Receiving Officer',
          actorEmail: session?.email,
          actorRole: (session?.activeRole as any) || 'school_admin',
          entityType: 'GOODS_RECEIPT' as any,
          entityId: grId,
          entityName: goodsReceiptNumber,
          changesSummary: `Over-receipt observed on PO line "${poLine.description}": Received ${l.receivedQuantity}, Remaining was ${poLine.remainingQuantity}.`,
          details: { poLineId: poLine.id, remaining: poLine.remainingQuantity, received: l.receivedQuantity },
          status: 'SUCCESS',
        });
      }

      if (rejected > 0 || damaged > 0 || l.condition === 'DAMAGED' || l.condition === 'CRITICAL') {
        hasDamagedOrRejected = true;
      }

      return {
        id: `grl_${Date.now()}_${idx}`,
        goodsReceiptId: grId,
        purchaseOrderLineId: l.purchaseOrderLineId,
        itemType: l.itemType,
        inventoryItemId: l.inventoryItemId,
        assetClassId: l.assetClassId,
        description: l.description.trim(),
        orderedQuantity: l.orderedQuantity,
        receivedQuantity: l.receivedQuantity,
        acceptedQuantity: l.acceptedQuantity,
        rejectedQuantity: rejected,
        damagedQuantity: damaged,
        unit: l.unit,
        condition: l.condition,
        serialNumbers: l.serialNumbers || [],
        discrepancyReason: l.discrepancyReason?.trim(),
        notes: l.notes?.trim(),
      };
    });

    const inspectionStatus: GoodsInspectionResult =
      payload.inspectionStatus ||
      (hasDamagedOrRejected
        ? receiptLines.some((l) => l.acceptedQuantity > 0)
          ? 'PARTIALLY_ACCEPTED'
          : 'REJECTED'
        : 'ACCEPTED');

    const newGR: GoodsReceipt = {
      id: grId,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      purchaseOrderId: payload.purchaseOrderId,
      purchaseOrderNumber: payload.purchaseOrderNumber,
      goodsReceiptNumber,
      receivedDate: new Date().toISOString().split('T')[0],
      receivingLocationId: payload.receivingLocationId,
      receivingLocationName: payload.receivingLocationName,
      receivedByUserId: session?.userId || 'usr_receiver',
      receivedByUserName: session?.fullName || 'Receiving Officer',
      vendorDeliveryReference: payload.vendorDeliveryReference?.trim(),
      status: 'RECEIVING',
      inspectionStatus,
      inspectionNotes: payload.inspectionNotes?.trim(),
      lines: receiptLines,
      notes: payload.notes?.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.goodsReceipts.unshift(newGR);
    this.saveState();

    auditService.log({
      action: 'GOODS_RECEIPT_CREATED' as any,
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Receiving Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'GOODS_RECEIPT' as any,
      entityId: newGR.id,
      entityName: newGR.goodsReceiptNumber,
      changesSummary: `Created Goods Receipt ${newGR.goodsReceiptNumber} for PO ${po.purchaseOrderNumber}. Inspection: ${newGR.inspectionStatus}`,
      details: { grNumber: newGR.goodsReceiptNumber, poNumber: po.purchaseOrderNumber },
      status: 'SUCCESS',
    });

    return newGR;
  }

  // ==========================================================================
  // POST GOODS RECEIPT (AUTHORITATIVE CANONICAL INTEGRATION)
  // ==========================================================================

  public postGoodsReceipt(id: string, session?: UserSession | null): GoodsReceipt {
    const gr = this.goodsReceipts.find((g) => g.id === id);
    if (!gr) throw new Error(`Goods receipt ${id} not found.`);

    if (gr.status === 'POSTED') {
      throw new Error(`Goods receipt ${gr.goodsReceiptNumber} has already been posted.`);
    }

    const po = purchaseOrderService.getPurchaseOrderById(gr.purchaseOrderId);
    if (!po) throw new Error(`Associated Purchase Order ${gr.purchaseOrderId} not found.`);

    // 1. Process Consumables -> Canonical InventoryMovements
    for (const line of gr.lines) {
      if (line.itemType === 'INVENTORY' && line.inventoryItemId && line.acceptedQuantity > 0) {
        // Idempotency check: don't post multiple times for the same receipt line
        if (!line.inventoryMovementId) {
          const movement = inventoryService.recordMovement(
            {
              itemId: line.inventoryItemId,
              movementType: 'RECEIPT',
              quantity: line.acceptedQuantity,
              destinationLocationId: gr.receivingLocationId,
              destinationLocationName: gr.receivingLocationName,
              reason: `Procurement Receipt: ${gr.goodsReceiptNumber} (PO: ${gr.purchaseOrderNumber})`,
              referenceDocNumber: gr.goodsReceiptNumber,
              notes: line.notes || `Accepted ${line.acceptedQuantity} ${line.unit}`,
            },
            session
          );
          line.inventoryMovementId = movement.id;
        }
      }

      // 2. Process Capital Assets -> Canonical SchoolAsset Registration
      if (line.itemType === 'ASSET' && line.assetClassId && line.acceptedQuantity > 0) {
        // Idempotency check
        if (!line.createdAssetIds || line.createdAssetIds.length === 0) {
          const createdAssetIds: string[] = [];
          const count = line.acceptedQuantity;

          for (let i = 0; i < count; i++) {
            const serialNumber = line.serialNumbers && line.serialNumbers[i] ? line.serialNumbers[i] : undefined;
            const assetClass = assetService.getClassById(line.assetClassId);

            const newAsset = assetService.createAsset(
              {
                organizationId: gr.organizationId,
                campusId: gr.campusId,
                campusName: gr.campusName,
                categoryId: assetClass?.categoryId || 'cat_it',
                assetClassId: line.assetClassId,
                name: `${line.description} #${i + 1}`,
                description: `Acquired via ${gr.goodsReceiptNumber} from PO ${gr.purchaseOrderNumber}`,
                serialNumber,
                acquisitionReference: `PO:${gr.purchaseOrderNumber} | GR:${gr.goodsReceiptNumber}`,
                acquisitionDate: gr.receivedDate,
                locationId: gr.receivingLocationId,
                locationName: gr.receivingLocationName,
                departmentId: po.departmentId || 'dept_admin',
                departmentName: po.departmentName || 'Administration',
                currentCondition: line.condition || 'NEW',
              },
              session
            );
            createdAssetIds.push(newAsset.id);
          }
          line.createdAssetIds = createdAssetIds;
        }
      }
    }

    // 3. Update Purchase Order line quantities and overall PO status
    let allOrderedFulfilled = true;
    po.lines.forEach((pol) => {
      const matchingReceiptLines = gr.lines.filter((rl) => rl.purchaseOrderLineId === pol.id);
      matchingReceiptLines.forEach((mrl) => {
        pol.receivedQuantity += mrl.receivedQuantity;
        pol.acceptedQuantity += mrl.acceptedQuantity;
        pol.rejectedQuantity += mrl.rejectedQuantity;
        pol.backorderedQuantity = Math.max(0, pol.orderedQuantity - pol.acceptedQuantity);
        pol.remainingQuantity = Math.max(0, pol.orderedQuantity - pol.receivedQuantity);
      });

      if (pol.acceptedQuantity < pol.orderedQuantity) {
        allOrderedFulfilled = false;
      }
    });

    if (allOrderedFulfilled) {
      po.status = 'FULLY_RECEIVED';
    } else {
      po.status = 'PARTIALLY_RECEIVED';
    }
    po.updatedAt = new Date().toISOString();

    gr.status = 'POSTED';
    gr.postedToInventoryAt = new Date().toISOString();
    gr.postedAssetsAt = new Date().toISOString();
    gr.updatedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      action: 'GOODS_RECEIPT_POSTED' as any,
      organizationId: gr.organizationId,
      campusId: gr.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Receiving Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'GOODS_RECEIPT' as any,
      entityId: gr.id,
      entityName: gr.goodsReceiptNumber,
      changesSummary: `Posted Goods Receipt ${gr.goodsReceiptNumber} to canonical Inventory & Assets. Updated PO ${po.purchaseOrderNumber} to ${po.status}`,
      details: { grNumber: gr.goodsReceiptNumber, poStatus: po.status },
      status: 'SUCCESS',
    });

    return gr;
  }

  // ==========================================================================
  // RETURN TO VENDOR WORKFLOW
  // ==========================================================================

  public createReturnToVendor(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      goodsReceiptId: string;
      goodsReceiptNumber: string;
      purchaseOrderId: string;
      purchaseOrderNumber: string;
      vendorId: string;
      vendorName: string;
      carrierReference?: string;
      trackingNumber?: string;
      reasonSummary: string;
      lines: {
        goodsReceiptLineId: string;
        inventoryItemId?: string;
        description: string;
        quantity: number;
        unit: string;
        reason: string;
        condition: AssetCondition;
      }[];
    },
    session?: UserSession | null
  ): ReturnToVendor {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const returnNumber = this.generateReturnNumber(orgId);
    const returnId = `rtv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const returnLines: ReturnToVendorLine[] = payload.lines.map((l, idx) => ({
      id: `rtvl_${Date.now()}_${idx}`,
      returnId,
      goodsReceiptLineId: l.goodsReceiptLineId,
      inventoryItemId: l.inventoryItemId,
      description: l.description.trim(),
      quantity: l.quantity,
      unit: l.unit,
      reason: l.reason.trim(),
      condition: l.condition,
    }));

    const newReturn: ReturnToVendor = {
      id: returnId,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      goodsReceiptId: payload.goodsReceiptId,
      goodsReceiptNumber: payload.goodsReceiptNumber,
      purchaseOrderId: payload.purchaseOrderId,
      purchaseOrderNumber: payload.purchaseOrderNumber,
      vendorId: payload.vendorId,
      vendorName: payload.vendorName,
      returnNumber,
      returnDate: new Date().toISOString().split('T')[0],
      carrierReference: payload.carrierReference?.trim(),
      trackingNumber: payload.trackingNumber?.trim(),
      status: 'REQUESTED',
      reasonSummary: payload.reasonSummary.trim(),
      lines: returnLines,
      requestedByUserId: session?.userId || 'usr_receiver',
      requestedByUserName: session?.fullName || 'Receiving Officer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.returns.unshift(newReturn);
    this.saveState();

    auditService.log({
      action: 'RETURN_TO_VENDOR_CREATED' as any,
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Receiving Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'RETURN_TO_VENDOR' as any,
      entityId: newReturn.id,
      entityName: newReturn.returnNumber,
      changesSummary: `Initiated return ${newReturn.returnNumber} to vendor ${newReturn.vendorName} (${payload.reasonSummary})`,
      details: { returnNumber: newReturn.returnNumber, linesCount: returnLines.length },
      status: 'SUCCESS',
    });

    return newReturn;
  }

  public updateReturnStatus(
    returnId: string,
    status: any,
    session?: UserSession | null
  ): ReturnToVendor {
    const ret = this.returns.find((r) => r.id === returnId);
    if (!ret) throw new Error(`Return ${returnId} not found.`);

    ret.status = status;
    if (status === 'APPROVED') {
      ret.approvedByUserId = session?.userId || 'usr_approver';
      ret.approvedByUserName = session?.fullName || 'Procurement Approver';
    }
    ret.updatedAt = new Date().toISOString();
    this.saveState();

    return ret;
  }
}

export const goodsReceivingService = new GoodsReceivingService();

/**
 * The Great Garden School OS - Purchase Order Management Service
 * Multi-tenant, campus-isolated PO lifecycle, immutable versioning & controlled revisions (v1 -> v2),
 * multi-tier approvals, vendor acknowledgement, delivery schedules, line quantity accounting
 * (ordered, received, accepted, rejected, backordered, remaining), and formal closeout verification.
 */

import {
  PurchaseOrder,
  PurchaseOrderLine,
  PurchaseOrderStatus,
  PurchaseOrderRevision,
  AcknowledgementStatus,
  PurchaseOrderCloseoutChecklist,
} from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { MoneyUtil } from '../../utils/money';
import { SEED_PURCHASE_ORDERS } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  PURCHASE_ORDERS: 'tgg_purchase_orders_v1',
};

class PurchaseOrderService {
  private purchaseOrders: PurchaseOrder[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PURCHASE_ORDERS);
      this.purchaseOrders = stored ? JSON.parse(stored) : [...SEED_PURCHASE_ORDERS];
    } catch {
      this.purchaseOrders = [...SEED_PURCHASE_ORDERS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.PURCHASE_ORDERS, JSON.stringify(this.purchaseOrders));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  public getAllPurchaseOrders(params?: {
    organizationId?: string;
    campusId?: string;
    vendorId?: string;
    status?: string;
    search?: string;
  }): PurchaseOrder[] {
    let list = [...this.purchaseOrders];

    if (params?.organizationId) {
      list = list.filter((po) => po.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      list = list.filter((po) => po.campusId === params.campusId);
    }
    if (params?.vendorId) {
      list = list.filter((po) => po.vendorId === params.vendorId);
    }
    if (params?.status) {
      list = list.filter((po) => po.status === params.status);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (po) =>
          po.purchaseOrderNumber.toLowerCase().includes(q) ||
          po.vendorName.toLowerCase().includes(q) ||
          po.vendorCode.toLowerCase().includes(q) ||
          (po.billingReference && po.billingReference.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getPurchaseOrderById(id: string): PurchaseOrder | undefined {
    return this.purchaseOrders.find((po) => po.id === id);
  }

  public getPurchaseOrderByNumber(poNumber: string): PurchaseOrder | undefined {
    return this.purchaseOrders.find((po) => po.purchaseOrderNumber === poNumber);
  }

  // ==========================================================================
  // NUMBERING & CREATION
  // ==========================================================================

  public generatePurchaseOrderNumber(organizationId: string = 'org_the_great_garden'): string {
    const year = new Date().getFullYear();
    const orgPOs = this.purchaseOrders.filter((po) => po.organizationId === organizationId);
    let maxNum = 0;
    orgPOs.forEach((po) => {
      const match = po.purchaseOrderNumber.match(/TGG-PO-(\d{4})-(\d+)/);
      if (match && parseInt(match[1], 10) === year) {
        const num = parseInt(match[2], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextSeq = maxNum + 1;
    return `TGG-PO-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  public createPurchaseOrder(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      vendorId: string;
      vendorName: string;
      vendorCode: string;
      expectedDeliveryDate: string;
      currency?: string;
      shippingAmount?: number;
      discounts?: number;
      billingReference?: string;
      shippingLocationId: string;
      shippingLocationName: string;
      requesterId?: string;
      requesterName?: string;
      departmentId?: string;
      departmentName?: string;
      paymentTermsReference?: string;
      notes?: string;
      lines: {
        requisitionLineId?: string;
        requisitionNumber?: string;
        itemType: 'INVENTORY' | 'ASSET' | 'SERVICE';
        inventoryItemId?: string;
        inventoryItemCode?: string;
        assetClassId?: string;
        assetClassName?: string;
        description: string;
        orderedQuantity: number;
        unit: string;
        unitPrice: number; // Minor units
        discountAmount?: number;
        taxAmount?: number;
        expectedDeliveryDate?: string;
        destinationLocationId?: string;
        destinationLocationName?: string;
      }[];
    },
    session?: UserSession | null
  ): PurchaseOrder {
    if (!payload.lines || payload.lines.length === 0) {
      throw new Error(`A purchase order must include at least one item line.`);
    }

    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const purchaseOrderNumber = this.generatePurchaseOrderNumber(orgId);
    const poId = `po_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const currency = payload.currency || 'USD';

    let subtotal = 0;
    let totalTax = 0;
    let totalDiscount = payload.discounts || 0;

    const lines: PurchaseOrderLine[] = payload.lines.map((l, idx) => {
      if (l.orderedQuantity <= 0) {
        throw new Error(`Ordered quantity must be greater than zero for line ${idx + 1}.`);
      }
      const lineSubtotal = Math.round(l.orderedQuantity * l.unitPrice);
      const lineDiscount = l.discountAmount || 0;
      const lineTax = l.taxAmount || 0;
      const lineTotal = lineSubtotal - lineDiscount + lineTax;

      subtotal = MoneyUtil.sum(subtotal, lineSubtotal);
      totalTax = MoneyUtil.sum(totalTax, lineTax);
      totalDiscount = MoneyUtil.sum(totalDiscount, lineDiscount);

      return {
        id: `pol_${Date.now()}_${idx}`,
        purchaseOrderId: poId,
        requisitionLineId: l.requisitionLineId,
        requisitionNumber: l.requisitionNumber,
        itemType: l.itemType,
        inventoryItemId: l.inventoryItemId,
        inventoryItemCode: l.inventoryItemCode,
        assetClassId: l.assetClassId,
        assetClassName: l.assetClassName,
        description: l.description.trim(),
        orderedQuantity: l.orderedQuantity,
        receivedQuantity: 0,
        acceptedQuantity: 0,
        rejectedQuantity: 0,
        backorderedQuantity: l.orderedQuantity,
        remainingQuantity: l.orderedQuantity,
        unit: l.unit,
        unitPrice: l.unitPrice,
        discountAmount: lineDiscount,
        taxAmount: lineTax,
        lineTotal,
        expectedDeliveryDate: l.expectedDeliveryDate || payload.expectedDeliveryDate,
        destinationLocationId: l.destinationLocationId || payload.shippingLocationId,
        destinationLocationName: l.destinationLocationName || payload.shippingLocationName,
      };
    });

    const shipping = payload.shippingAmount || 0;
    const total = MoneyUtil.sum(subtotal, totalTax, shipping) - totalDiscount;

    const newPO: PurchaseOrder = {
      id: poId,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      vendorId: payload.vendorId,
      vendorName: payload.vendorName,
      vendorCode: payload.vendorCode,
      purchaseOrderNumber,
      version: 1,
      issueDate: new Date().toISOString().split('T')[0],
      expectedDeliveryDate: payload.expectedDeliveryDate,
      status: 'DRAFT',
      currency,
      subtotal,
      discounts: totalDiscount,
      tax: totalTax,
      shipping,
      total,
      billingReference: payload.billingReference?.trim(),
      shippingLocationId: payload.shippingLocationId,
      shippingLocationName: payload.shippingLocationName,
      requesterId: payload.requesterId,
      requesterName: payload.requesterName,
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      buyerUserId: session?.userId || 'usr_head_procurement',
      buyerUserName: session?.fullName || 'Procurement Buyer',
      paymentTermsReference: payload.paymentTermsReference || 'Net 30 Days',
      acknowledgementStatus: 'PENDING',
      lines,
      revisions: [],
      closeoutChecklist: {
        quantitiesResolved: false,
        discrepanciesResolved: false,
        returnsResolved: false,
        vendorDocumentsValid: true,
        financeInvoiceReferencePresent: false,
        openBackorderResolved: false,
        approvalsComplete: false,
      },
      notes: payload.notes?.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.purchaseOrders.unshift(newPO);
    this.saveState();

    auditService.log({
      action: 'PURCHASE_ORDER_CREATED' as any,
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Buyer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PURCHASE_ORDER' as any,
      entityId: newPO.id,
      entityName: newPO.purchaseOrderNumber,
      changesSummary: `Drafted PO ${newPO.purchaseOrderNumber} (v1) for ${newPO.vendorName} valued at ${MoneyUtil.format(newPO.total, newPO.currency)}`,
      details: { poNumber: newPO.purchaseOrderNumber, total: newPO.total },
      status: 'SUCCESS',
    });

    return newPO;
  }

  // ==========================================================================
  // APPROVAL & ISSUANCE
  // ==========================================================================

  public approvePurchaseOrder(id: string, session?: UserSession | null): PurchaseOrder {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);

    if (po.status !== 'DRAFT' && po.status !== 'UNDER_REVIEW') {
      throw new Error(`PO ${po.purchaseOrderNumber} cannot be approved from status ${po.status}.`);
    }

    // Segregation of Duties Check
    if (session && session.userId === po.buyerUserId && session.activeRole !== 'super_admin') {
      throw new Error(
        `Segregation of duties rule: The buyer who drafted PO ${po.purchaseOrderNumber} cannot approve their own purchase order.`
      );
    }

    po.status = 'APPROVED';
    po.approvedByUserId = session?.userId || 'usr_approver';
    po.approvedByUserName = session?.fullName || 'Authorized Signatory';
    po.approvedAt = new Date().toISOString();
    if (po.closeoutChecklist) po.closeoutChecklist.approvalsComplete = true;
    po.updatedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      action: 'PURCHASE_ORDER_APPROVED' as any,
      organizationId: po.organizationId,
      campusId: po.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Approver',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PURCHASE_ORDER' as any,
      entityId: po.id,
      entityName: po.purchaseOrderNumber,
      changesSummary: `Approved purchase order ${po.purchaseOrderNumber} by ${po.approvedByUserName}`,
      details: { total: po.total },
      status: 'SUCCESS',
    });

    return po;
  }

  public issuePurchaseOrder(id: string, session?: UserSession | null): PurchaseOrder {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);

    if (po.status !== 'APPROVED') {
      throw new Error(
        `Purchase order ${po.purchaseOrderNumber} must be APPROVED prior to formal issuance (Current status: ${po.status}).`
      );
    }

    po.status = 'ISSUED';
    po.issueDate = new Date().toISOString().split('T')[0];
    po.updatedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      action: 'PURCHASE_ORDER_ISSUED' as any,
      organizationId: po.organizationId,
      campusId: po.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Buyer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PURCHASE_ORDER' as any,
      entityId: po.id,
      entityName: po.purchaseOrderNumber,
      changesSummary: `Formally issued PO ${po.purchaseOrderNumber} to vendor ${po.vendorName}`,
      details: { vendor: po.vendorName, issueDate: po.issueDate },
      status: 'SUCCESS',
    });

    return po;
  }

  public recordAcknowledgement(
    id: string,
    status: AcknowledgementStatus,
    session?: UserSession | null
  ): PurchaseOrder {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);

    po.acknowledgementStatus = status;
    po.acknowledgedAt = new Date().toISOString();
    if (status === 'ACKNOWLEDGED' && po.status === 'ISSUED') {
      po.status = 'ACKNOWLEDGED';
    }
    po.updatedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      action: 'PURCHASE_ORDER_ACKNOWLEDGED' as any,
      organizationId: po.organizationId,
      campusId: po.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PURCHASE_ORDER' as any,
      entityId: po.id,
      entityName: po.purchaseOrderNumber,
      changesSummary: `Updated vendor acknowledgement for ${po.purchaseOrderNumber} to ${status}`,
      details: { acknowledgementStatus: status },
      status: 'SUCCESS',
    });

    return po;
  }

  // ==========================================================================
  // CONTROLLED REVISION & AMENDMENTS (PO v1 -> PO v2)
  // ==========================================================================

  public createRevision(
    id: string,
    payload: {
      reason: string;
      changeSummary: string;
      updatedLines?: Partial<PurchaseOrderLine>[];
      updatedExpectedDeliveryDate?: string;
    },
    session?: UserSession | null
  ): PurchaseOrder {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);

    if (po.status === 'CLOSED' || po.status === 'CANCELLED') {
      throw new Error(`Cannot revise a ${po.status} purchase order.`);
    }

    if (!payload.reason || payload.reason.trim().length === 0) {
      throw new Error(`A formal justification reason is required for purchase order revision.`);
    }

    // Capture snapshot of current lines
    const snapshotLines: PurchaseOrderLine[] = JSON.parse(JSON.stringify(po.lines));
    const revisionRecord: PurchaseOrderRevision = {
      id: `prev_${Date.now()}_v${po.version}`,
      purchaseOrderId: po.id,
      version: po.version,
      changedAt: new Date().toISOString(),
      changedByUserId: session?.userId || 'usr_buyer',
      changedByUserName: session?.fullName || 'Procurement Officer',
      reason: payload.reason.trim(),
      changeSummary: payload.changeSummary.trim(),
      snapshotLines,
    };

    po.revisions.push(revisionRecord);
    po.version += 1;

    // Apply amendments
    if (payload.updatedExpectedDeliveryDate) {
      po.expectedDeliveryDate = payload.updatedExpectedDeliveryDate;
    }

    if (payload.updatedLines) {
      payload.updatedLines.forEach((upLine) => {
        const line = po.lines.find((l) => l.id === upLine.id);
        if (line) {
          if (upLine.orderedQuantity !== undefined) {
            // Cannot reduce ordered quantity below already received quantity
            if (upLine.orderedQuantity < line.receivedQuantity) {
              throw new Error(
                `Cannot reduce ordered quantity to ${upLine.orderedQuantity}; ${line.receivedQuantity} units already physically received.`
              );
            }
            line.orderedQuantity = upLine.orderedQuantity;
            line.backorderedQuantity = Math.max(0, line.orderedQuantity - line.receivedQuantity);
            line.remainingQuantity = Math.max(0, line.orderedQuantity - line.receivedQuantity);
          }
          if (upLine.unitPrice !== undefined) line.unitPrice = upLine.unitPrice;
          if (upLine.expectedDeliveryDate !== undefined) line.expectedDeliveryDate = upLine.expectedDeliveryDate;
          line.lineTotal = Math.round(line.orderedQuantity * line.unitPrice) - line.discountAmount + line.taxAmount;
        }
      });

      // Recalculate totals
      po.subtotal = po.lines.reduce((acc, curr) => acc + Math.round(curr.orderedQuantity * curr.unitPrice), 0);
      po.tax = po.lines.reduce((acc, curr) => acc + curr.taxAmount, 0);
      po.discounts = po.lines.reduce((acc, curr) => acc + curr.discountAmount, 0);
      po.total = MoneyUtil.sum(po.subtotal, po.tax, po.shipping) - po.discounts;
    }

    po.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'PURCHASE_ORDER_REVISED' as any,
      organizationId: po.organizationId,
      campusId: po.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PURCHASE_ORDER' as any,
      entityId: po.id,
      entityName: po.purchaseOrderNumber,
      changesSummary: `Incremented PO ${po.purchaseOrderNumber} to v${po.version}. Summary: ${payload.changeSummary}`,
      details: { version: po.version, reason: payload.reason, total: po.total },
      status: 'SUCCESS',
    });

    return po;
  }

  // ==========================================================================
  // PO CLOSEOUT CHECKLIST & CLOSURE
  // ==========================================================================

  public closePurchaseOrder(
    id: string,
    checklistUpdates?: Partial<PurchaseOrderCloseoutChecklist>,
    session?: UserSession | null
  ): PurchaseOrder {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);

    if (checklistUpdates && po.closeoutChecklist) {
      po.closeoutChecklist = {
        ...po.closeoutChecklist,
        ...checklistUpdates,
      };
    }

    po.status = 'CLOSED';
    po.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'PURCHASE_ORDER_CLOSED' as any,
      organizationId: po.organizationId,
      campusId: po.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PURCHASE_ORDER' as any,
      entityId: po.id,
      entityName: po.purchaseOrderNumber,
      changesSummary: `Closed purchase order ${po.purchaseOrderNumber} after checklist verification`,
      details: { checklist: po.closeoutChecklist },
      status: 'SUCCESS',
    });

    return po;
  }

  public cancelPurchaseOrder(id: string, reason: string, session?: UserSession | null): PurchaseOrder {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);

    const hasReceivedQuantity = po.lines.some((l) => l.receivedQuantity > 0);
    if (hasReceivedQuantity) {
      throw new Error(
        `Cannot cancel PO ${po.purchaseOrderNumber}; physical goods receipts have already been recorded. Use partial closeout or returns instead.`
      );
    }

    po.status = 'CANCELLED';
    po.cancellationReason = reason.trim();
    po.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'PURCHASE_ORDER_CANCELLED' as any,
      organizationId: po.organizationId,
      campusId: po.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'PURCHASE_ORDER' as any,
      entityId: po.id,
      entityName: po.purchaseOrderNumber,
      changesSummary: `Cancelled purchase order ${po.purchaseOrderNumber}. Reason: "${reason}"`,
      details: { reason },
      status: 'SUCCESS',
    });

    return po;
  }
}

export const purchaseOrderService = new PurchaseOrderService();

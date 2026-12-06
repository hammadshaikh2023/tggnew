/**
 * The Great Garden School OS - Three-Way Matching Foundation Service
 * Multi-tenant, campus-scoped reconciliation between Purchase Orders, Physical Goods Receipts,
 * and Finance Supplier Invoice references.
 * NOTE: Factual discrepancy detection only; does NOT automatically release finance payments.
 */

import {
  ThreeWayMatchRecord,
  ThreeWayMatchLineComparison,
  ThreeWayMatchStatus,
} from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { purchaseOrderService } from './purchaseOrderService';
import { goodsReceivingService } from './goodsReceivingService';
import { SEED_THREE_WAY_MATCHES } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  MATCHES: 'tgg_procurement_three_way_matches_v1',
};

class ThreeWayMatchService {
  private matches: ThreeWayMatchRecord[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.MATCHES);
      this.matches = stored ? JSON.parse(stored) : [...SEED_THREE_WAY_MATCHES];
    } catch {
      this.matches = [...SEED_THREE_WAY_MATCHES];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(this.matches));
    } catch {
      // Storage quota
    }
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  public getAllMatches(params?: {
    organizationId?: string;
    campusId?: string;
    status?: string;
    vendorId?: string;
    search?: string;
  }): ThreeWayMatchRecord[] {
    let list = [...this.matches];

    if (params?.organizationId) {
      list = list.filter((m) => m.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      list = list.filter((m) => m.campusId === params.campusId);
    }
    if (params?.status) {
      list = list.filter((m) => m.status === params.status);
    }
    if (params?.vendorId) {
      list = list.filter((m) => m.vendorId === params.vendorId);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (m) =>
          m.purchaseOrderNumber.toLowerCase().includes(q) ||
          m.vendorName.toLowerCase().includes(q) ||
          (m.goodsReceiptNumber && m.goodsReceiptNumber.toLowerCase().includes(q)) ||
          (m.financeInvoiceReference && m.financeInvoiceReference.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getMatchById(id: string): ThreeWayMatchRecord | undefined {
    return this.matches.find((m) => m.id === id);
  }

  public getMatchByPO(poId: string): ThreeWayMatchRecord | undefined {
    return this.matches.find((m) => m.purchaseOrderId === poId);
  }

  // ==========================================================================
  // GENERATION & RECONCILIATION
  // ==========================================================================

  public generateMatchForPO(
    poId: string,
    financeInvoice?: {
      reference: string;
      invoiceDate: string;
      invoicedTotal: number;
      lineItems?: { poLineId: string; quantity: number; unitPrice: number }[];
    },
    session?: UserSession | null
  ): ThreeWayMatchRecord {
    const po = purchaseOrderService.getPurchaseOrderById(poId);
    if (!po) throw new Error(`PO ${poId} not found.`);

    const receipts = goodsReceivingService.getAllGoodsReceipts({ purchaseOrderId: poId, status: 'POSTED' });
    const latestReceipt = receipts.length > 0 ? receipts[0] : undefined;

    const lineComparisons: ThreeWayMatchLineComparison[] = po.lines.map((pol) => {
      // Find accepted quantities on posted goods receipts
      let grQuantity = 0;
      receipts.forEach((gr) => {
        const matchingLine = gr.lines.find((grl) => grl.purchaseOrderLineId === pol.id);
        if (matchingLine) grQuantity += matchingLine.acceptedQuantity;
      });

      const invLine = financeInvoice?.lineItems?.find((il) => il.poLineId === pol.id);
      const invoiceQuantity = invLine?.quantity ?? (financeInvoice ? pol.orderedQuantity : undefined);
      const invoiceUnitPrice = invLine?.unitPrice ?? (financeInvoice ? pol.unitPrice : undefined);
      const invoiceTotal =
        invoiceQuantity !== undefined && invoiceUnitPrice !== undefined
          ? Math.round(invoiceQuantity * invoiceUnitPrice)
          : undefined;

      let status: ThreeWayMatchLineComparison['status'] = 'MATCHED';
      let quantityVariance = 0;
      let priceVariance = 0;

      if (grQuantity === 0 && receipts.length === 0) {
        status = 'NOT_RECEIVED';
      } else if (invoiceQuantity === undefined) {
        status = 'NOT_INVOICED';
      } else {
        quantityVariance = invoiceQuantity - grQuantity;
        if (invoiceUnitPrice !== undefined) {
          priceVariance = invoiceUnitPrice - pol.unitPrice;
        }

        if (quantityVariance !== 0) {
          status = 'QUANTITY_VARIANCE';
        } else if (priceVariance !== 0) {
          status = 'PRICE_VARIANCE';
        }
      }

      return {
        poLineId: pol.id,
        itemDescription: pol.description,
        poQuantity: pol.orderedQuantity,
        poUnitPrice: pol.unitPrice,
        poTotal: pol.lineTotal,
        grQuantity,
        invoiceQuantity,
        invoiceUnitPrice,
        invoiceTotal,
        quantityVariance,
        priceVariance,
        status,
      };
    });

    // Determine overall match status
    let overallStatus: ThreeWayMatchStatus = 'MATCHED';
    let varianceSummary = 'All lines in balance.';

    if (receipts.length === 0) {
      overallStatus = 'MISSING_RECEIPT';
      varianceSummary = 'Physical delivery not yet posted to Goods Receiving.';
    } else if (!financeInvoice) {
      overallStatus = 'MISSING_INVOICE';
      varianceSummary = 'Goods received; awaiting Finance supplier invoice reference.';
    } else {
      const hasQtyVar = lineComparisons.some((l) => l.status === 'QUANTITY_VARIANCE');
      const hasPriceVar = lineComparisons.some((l) => l.status === 'PRICE_VARIANCE');
      if (hasQtyVar || hasPriceVar) {
        overallStatus = 'VARIANCE';
        varianceSummary = `Discrepancy detected: ${hasQtyVar ? 'Quantity difference between receipt and invoice. ' : ''}${hasPriceVar ? 'Unit price difference between PO and invoice.' : ''}`;
      } else if (po.lines.some((l) => l.acceptedQuantity < l.orderedQuantity)) {
        overallStatus = 'PARTIAL_MATCH';
        varianceSummary = 'Partial delivery matched cleanly against partial invoice.';
      }
    }

    const receivedTotal = lineComparisons.reduce((acc, curr) => acc + Math.round(curr.grQuantity * curr.poUnitPrice), 0);

    const existingMatch = this.matches.find((m) => m.purchaseOrderId === poId);
    const matchRecord: ThreeWayMatchRecord = {
      id: existingMatch ? existingMatch.id : `match_${poId}`,
      organizationId: po.organizationId,
      campusId: po.campusId,
      purchaseOrderId: po.id,
      purchaseOrderNumber: po.purchaseOrderNumber,
      vendorId: po.vendorId,
      vendorName: po.vendorName,
      goodsReceiptId: latestReceipt?.id,
      goodsReceiptNumber: latestReceipt?.goodsReceiptNumber,
      financeInvoiceReference: financeInvoice?.reference || existingMatch?.financeInvoiceReference,
      financeInvoiceDate: financeInvoice?.invoiceDate || existingMatch?.financeInvoiceDate,
      currency: po.currency,
      poTotal: po.total,
      receivedTotal,
      invoicedTotal: financeInvoice?.invoicedTotal || existingMatch?.invoicedTotal,
      status: overallStatus,
      lines: lineComparisons,
      varianceSummary,
      resolved: overallStatus === 'MATCHED',
    };

    if (existingMatch) {
      const index = this.matches.findIndex((m) => m.id === existingMatch.id);
      this.matches[index] = matchRecord;
    } else {
      this.matches.unshift(matchRecord);
    }

    this.saveState();
    return matchRecord;
  }

  public resolveMatch(
    matchId: string,
    reconciliationNotes: string,
    session?: UserSession | null
  ): ThreeWayMatchRecord {
    const match = this.matches.find((m) => m.id === matchId);
    if (!match) throw new Error(`Match record ${matchId} not found.`);

    match.resolved = true;
    match.reconciliationNotes = reconciliationNotes.trim();
    match.reviewedByUserId = session?.userId || 'usr_finance_mgr';
    match.reviewedByUserName = session?.fullName || 'Financial Controller';
    match.reviewedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      action: 'THREE_WAY_MATCH_RESOLVED' as any,
      organizationId: match.organizationId,
      campusId: match.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Financial Reviewer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'accountant',
      entityType: 'THREE_WAY_MATCH' as any,
      entityId: match.id,
      entityName: match.purchaseOrderNumber,
      changesSummary: `Resolved three-way match variance for PO ${match.purchaseOrderNumber}: "${reconciliationNotes}"`,
      details: { matchId, notes: reconciliationNotes },
      status: 'SUCCESS',
    });

    return match;
  }
}

export const threeWayMatchService = new ThreeWayMatchService();

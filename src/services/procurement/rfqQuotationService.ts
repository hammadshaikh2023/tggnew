/**
 * The Great Garden School OS - Request for Quotation (RFQ) & Quotation Service
 * Sourcing lifecycle, vendor invitations, quotation capture, factual multi-vendor
 * quotation comparison matrix (without automated bias or opaque scoring), and audited
 * quotation selection.
 */

import {
  RequestForQuotation,
  RFQVendorInvitation,
  RFQStatus,
  VendorQuotation,
  VendorQuotationLine,
  QuotationStatus,
} from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { MoneyUtil } from '../../utils/money';
import { SEED_RFQS, SEED_QUOTATIONS } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  RFQS: 'tgg_procurement_rfqs_v1',
  QUOTATIONS: 'tgg_procurement_quotations_v1',
};

class RFQQuotationService {
  private rfqs: RequestForQuotation[] = [];
  private quotations: VendorQuotation[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedRfqs = localStorage.getItem(STORAGE_KEYS.RFQS);
      this.rfqs = storedRfqs ? JSON.parse(storedRfqs) : [...SEED_RFQS];

      const storedQuotes = localStorage.getItem(STORAGE_KEYS.QUOTATIONS);
      this.quotations = storedQuotes ? JSON.parse(storedQuotes) : [...SEED_QUOTATIONS];
    } catch {
      this.rfqs = [...SEED_RFQS];
      this.quotations = [...SEED_QUOTATIONS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.RFQS, JSON.stringify(this.rfqs));
      localStorage.setItem(STORAGE_KEYS.QUOTATIONS, JSON.stringify(this.quotations));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  // ==========================================================================
  // RFQ METHODS
  // ==========================================================================

  public getAllRFQs(params?: {
    organizationId?: string;
    campusId?: string;
    requisitionId?: string;
    status?: string;
    search?: string;
  }): RequestForQuotation[] {
    let list = [...this.rfqs];

    if (params?.organizationId) {
      list = list.filter((r) => r.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      list = list.filter((r) => r.campusId === params.campusId);
    }
    if (params?.requisitionId) {
      list = list.filter((r) => r.requisitionId === params.requisitionId);
    }
    if (params?.status) {
      list = list.filter((r) => r.status === params.status);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.rfqNumber.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.requisitionNumber.toLowerCase().includes(q)
      );
    }

    return list;
  }

  public getRFQById(id: string): RequestForQuotation | undefined {
    return this.rfqs.find((r) => r.id === id);
  }

  public generateRFQNumber(organizationId: string = 'org_the_great_garden'): string {
    const year = new Date().getFullYear();
    const orgRfqs = this.rfqs.filter((r) => r.organizationId === organizationId);
    let maxNum = 0;
    orgRfqs.forEach((r) => {
      const match = r.rfqNumber.match(/TGG-RFQ-(\d{4})-(\d+)/);
      if (match && parseInt(match[1], 10) === year) {
        const num = parseInt(match[2], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextSeq = maxNum + 1;
    return `TGG-RFQ-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  public createRFQ(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      requisitionId: string;
      requisitionNumber: string;
      title: string;
      responseDeadline: string;
      notes?: string;
      invitedVendors: { vendorId: string; vendorName: string; vendorEmail: string }[];
    },
    session?: UserSession | null
  ): RequestForQuotation {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const rfqNumber = this.generateRFQNumber(orgId);
    const rfqId = `rfq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const invitedVendors: RFQVendorInvitation[] = payload.invitedVendors.map((v, idx) => ({
      id: `rfqi_${Date.now()}_${idx}`,
      rfqId,
      vendorId: v.vendorId,
      vendorName: v.vendorName,
      vendorEmail: v.vendorEmail,
      invitedAt: new Date().toISOString(),
      responseStatus: 'INVITED',
    }));

    const newRFQ: RequestForQuotation = {
      id: rfqId,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      rfqNumber,
      requisitionId: payload.requisitionId,
      requisitionNumber: payload.requisitionNumber,
      title: payload.title.trim(),
      issueDate: new Date().toISOString().split('T')[0],
      responseDeadline: payload.responseDeadline,
      status: 'ISSUED',
      notes: payload.notes?.trim(),
      invitedVendors,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.rfqs.unshift(newRFQ);
    this.saveState();

    auditService.log({
      action: 'RFQ_ISSUED' as any,
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'RFQ' as any,
      entityId: newRFQ.id,
      entityName: newRFQ.rfqNumber,
      changesSummary: `Issued RFQ ${newRFQ.rfqNumber} ("${newRFQ.title}") to ${invitedVendors.length} vendors for requisition ${newRFQ.requisitionNumber}`,
      details: { invitedCount: invitedVendors.length, deadline: newRFQ.responseDeadline },
      status: 'SUCCESS',
    });

    return newRFQ;
  }

  // ==========================================================================
  // QUOTATION METHODS
  // ==========================================================================

  public getAllQuotations(params?: {
    organizationId?: string;
    rfqId?: string;
    vendorId?: string;
    requisitionId?: string;
    status?: string;
    search?: string;
  }): VendorQuotation[] {
    let list = [...this.quotations];

    if (params?.organizationId) {
      list = list.filter((q) => q.organizationId === params.organizationId);
    }
    if (params?.rfqId) {
      list = list.filter((q) => q.rfqId === params.rfqId);
    }
    if (params?.vendorId) {
      list = list.filter((q) => q.vendorId === params.vendorId);
    }
    if (params?.requisitionId) {
      list = list.filter((q) => q.requisitionId === params.requisitionId);
    }
    if (params?.status) {
      list = list.filter((q) => q.status === params.status);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (quot) =>
          quot.quotationNumber.toLowerCase().includes(q) ||
          quot.vendorName.toLowerCase().includes(q) ||
          (quot.rfqNumber && quot.rfqNumber.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getQuotationById(id: string): VendorQuotation | undefined {
    return this.quotations.find((q) => q.id === id);
  }

  public recordQuotation(
    payload: {
      organizationId?: string;
      campusId: string;
      rfqId?: string;
      rfqNumber?: string;
      requisitionId?: string;
      requisitionNumber?: string;
      vendorId: string;
      vendorName: string;
      vendorCode: string;
      quotationNumber: string;
      quotationDate: string;
      validityDate: string;
      currency?: string;
      shippingAmount?: number;
      otherCharges?: number;
      deliveryEstimateDays: number;
      paymentTermsReference?: string;
      attachedDocumentRef?: string;
      lines: {
        requisitionLineId?: string;
        itemReference?: string;
        description: string;
        quantity: number;
        unit: string;
        unitPrice: number; // Minor units
        discountAmount?: number;
        taxAmount?: number;
        leadTimeDays: number;
        warrantyMonths?: number;
        notes?: string;
      }[];
    },
    session?: UserSession | null
  ): VendorQuotation {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const quoteId = `quot_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const currency = payload.currency || 'USD';

    let subtotal = 0;
    let totalTax = 0;

    const lines: VendorQuotationLine[] = payload.lines.map((l, idx) => {
      const discount = l.discountAmount || 0;
      const tax = l.taxAmount || 0;
      const basePrice = Math.round(l.quantity * l.unitPrice);
      const lineTotal = MoneyUtil.sum(basePrice, tax) - discount;

      subtotal = MoneyUtil.sum(subtotal, basePrice);
      totalTax = MoneyUtil.sum(totalTax, tax);

      return {
        id: `qtl_${Date.now()}_${idx}`,
        quotationId: quoteId,
        requisitionLineId: l.requisitionLineId,
        itemReference: l.itemReference,
        description: l.description.trim(),
        quantity: l.quantity,
        unit: l.unit,
        unitPrice: l.unitPrice,
        discountAmount: discount,
        taxAmount: tax,
        total: lineTotal,
        leadTimeDays: l.leadTimeDays,
        warrantyMonths: l.warrantyMonths,
        notes: l.notes?.trim(),
      };
    });

    const shipping = payload.shippingAmount || 0;
    const other = payload.otherCharges || 0;
    const grandTotal = MoneyUtil.sum(subtotal, totalTax, shipping, other);

    const newQuotation: VendorQuotation = {
      id: quoteId,
      organizationId: orgId,
      campusId: payload.campusId,
      rfqId: payload.rfqId,
      rfqNumber: payload.rfqNumber,
      requisitionId: payload.requisitionId,
      requisitionNumber: payload.requisitionNumber,
      vendorId: payload.vendorId,
      vendorName: payload.vendorName,
      vendorCode: payload.vendorCode,
      quotationNumber: payload.quotationNumber.trim(),
      quotationDate: payload.quotationDate,
      validityDate: payload.validityDate,
      currency,
      subtotal,
      taxAmount: totalTax,
      shippingAmount: shipping,
      otherCharges: other,
      grandTotal,
      deliveryEstimateDays: payload.deliveryEstimateDays,
      paymentTermsReference: payload.paymentTermsReference || 'Net 30 Days',
      attachedDocumentRef: payload.attachedDocumentRef,
      status: 'SUBMITTED',
      lines,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.quotations.unshift(newQuotation);

    // If attached to RFQ, update vendor invitation status
    if (payload.rfqId) {
      const rfq = this.rfqs.find((r) => r.id === payload.rfqId);
      if (rfq) {
        const inv = rfq.invitedVendors.find((v) => v.vendorId === payload.vendorId);
        if (inv) {
          inv.responseStatus = 'SUBMITTED';
          inv.responseDate = new Date().toISOString();
          inv.quotationId = newQuotation.id;
        }
        rfq.status = 'RESPONSES_RECEIVED';
        rfq.updatedAt = new Date().toISOString();
      }
    }

    this.saveState();

    auditService.log({
      action: 'QUOTATION_RECEIVED' as any,
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'QUOTATION' as any,
      entityId: newQuotation.id,
      entityName: newQuotation.quotationNumber,
      changesSummary: `Captured quotation ${newQuotation.quotationNumber} from ${newQuotation.vendorName} for ${MoneyUtil.format(newQuotation.grandTotal, newQuotation.currency)}`,
      details: { grandTotal, vendorCode: newQuotation.vendorCode },
      status: 'SUCCESS',
    });

    return newQuotation;
  }

  // ==========================================================================
  // FACTUAL QUOTATION SELECTION (AUDITED DECISION)
  // ==========================================================================

  public selectQuotation(
    quotationId: string,
    selectionReason: string,
    session?: UserSession | null
  ): VendorQuotation {
    const quote = this.quotations.find((q) => q.id === quotationId);
    if (!quote) throw new Error(`Quotation ${quotationId} not found.`);

    if (!selectionReason || selectionReason.trim().length === 0) {
      throw new Error(
        `Authorized procurement selection requires an explicit selection justification reason.`
      );
    }

    quote.status = 'SELECTED';
    quote.selectionReason = selectionReason.trim();
    quote.selectedByUserId = session?.userId || 'usr_head_procurement';
    quote.selectedByUserName = session?.fullName || 'Procurement Officer';
    quote.selectedAt = new Date().toISOString();
    quote.updatedAt = new Date().toISOString();

    // Mark other quotations for the same RFQ as REJECTED with factual record
    if (quote.rfqId) {
      this.quotations
        .filter((q) => q.rfqId === quote.rfqId && q.id !== quote.id)
        .forEach((otherQuote) => {
          otherQuote.status = 'REJECTED';
          otherQuote.selectionReason = `Alternative quotation ${quote.quotationNumber} (${quote.vendorName}) selected on ${new Date().toISOString().split('T')[0]}.`;
          otherQuote.updatedAt = new Date().toISOString();
        });

      // Update RFQ status to CLOSED
      const rfq = this.rfqs.find((r) => r.id === quote.rfqId);
      if (rfq) {
        rfq.status = 'CLOSED';
        rfq.updatedAt = new Date().toISOString();
      }
    }

    this.saveState();

    auditService.log({
      action: 'QUOTATION_SELECTED' as any,
      organizationId: quote.organizationId,
      campusId: quote.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'QUOTATION' as any,
      entityId: quote.id,
      entityName: quote.quotationNumber,
      changesSummary: `Selected quotation ${quote.quotationNumber} from ${quote.vendorName} based on: "${selectionReason}"`,
      details: { quotationId, selectionReason },
      status: 'SUCCESS',
    });

    return quote;
  }
}

export const rfqQuotationService = new RFQQuotationService();

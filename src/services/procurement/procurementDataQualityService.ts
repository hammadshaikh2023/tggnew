/**
 * The Great Garden School OS - Procurement Data Quality & Correction Service
 * Multi-tenant automated audit engine scanning vendors, requisitions, RFQs, quotations,
 * POs, goods receipts, and financial reconciliation references for discrepancies.
 * Preserves historical data integrity via controlled correction requests.
 */

import {
  ProcurementDataQualityIssue,
  ProcurementCorrectionRequest,
} from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { vendorService } from './vendorService';
import { requisitionService } from './requisitionService';
import { purchaseOrderService } from './purchaseOrderService';
import { goodsReceivingService } from './goodsReceivingService';
import { threeWayMatchService } from './threeWayMatchService';
import { SEED_DATA_QUALITY_ISSUES } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  ISSUES: 'tgg_procurement_dq_issues_v1',
  CORRECTIONS: 'tgg_procurement_corrections_v1',
};

class ProcurementDataQualityService {
  private issues: ProcurementDataQualityIssue[] = [];
  private corrections: ProcurementCorrectionRequest[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ISSUES);
      this.issues = stored ? JSON.parse(stored) : [...SEED_DATA_QUALITY_ISSUES];

      const storedCorr = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      this.corrections = storedCorr ? JSON.parse(storedCorr) : [];
    } catch {
      this.issues = [...SEED_DATA_QUALITY_ISSUES];
      this.corrections = [];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.ISSUES, JSON.stringify(this.issues));
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(this.corrections));
    } catch {
      // Storage quota
    }
  }

  public getIssues(): ProcurementDataQualityIssue[] {
    return [...this.issues];
  }

  public runAudit(session?: UserSession | null): ProcurementDataQualityIssue[] {
    const discovered: ProcurementDataQualityIssue[] = [];
    const vendors = vendorService.getAllVendors();
    const requisitions = requisitionService.getAllRequisitions();
    const pos = purchaseOrderService.getAllPurchaseOrders();
    const grs = goodsReceivingService.getAllGoodsReceipts();
    const matches = threeWayMatchService.getAllMatches();

    // 1. Vendors checks
    vendors.forEach((v) => {
      if (v.isDuplicateFlagged) {
        discovered.push({
          id: `dq_vnd_dup_${v.id}`,
          domain: 'VENDOR',
          issueType: 'DUPLICATE_VENDOR',
          severity: 'WARNING',
          recordId: v.id,
          recordIdentifier: v.vendorCode,
          description: `Duplicate tax or business identity detected for ${v.legalName}.`,
          suggestedAction: 'Review and merge candidate in Vendor Duplicate Review.',
          detectedAt: new Date().toISOString(),
          status: 'OPEN',
        });
      }

      // Expired qualifications
      const today = new Date().toISOString().split('T')[0];
      v.qualifications.forEach((q) => {
        if (q.expiryDate && q.expiryDate < today && q.status === 'QUALIFIED') {
          discovered.push({
            id: `dq_vqlf_${q.id}`,
            domain: 'VENDOR',
            issueType: 'EXPIRED_QUALIFICATION',
            severity: 'WARNING',
            recordId: v.id,
            recordIdentifier: v.vendorCode,
            description: `Qualification ${q.qualificationType} expired on ${q.expiryDate} for vendor ${v.legalName}.`,
            suggestedAction: 'Request renewed compliance documentation before issuing future POs.',
            detectedAt: new Date().toISOString(),
            status: 'OPEN',
          });
        }
      });
    });

    // 2. Requisition checks
    requisitions.forEach((r) => {
      if (!r.budgetCode && r.estimatedTotal > 100000) {
        discovered.push({
          id: `dq_req_bg_${r.id}`,
          domain: 'REQUISITION',
          issueType: 'MISSING_BUDGET_REF',
          severity: 'WARNING',
          recordId: r.id,
          recordIdentifier: r.requisitionNumber,
          description: `High-value requisition ${r.requisitionNumber} does not specify a budget reference code.`,
          suggestedAction: 'Link to finance budget code before departmental approval.',
          detectedAt: new Date().toISOString(),
          status: 'OPEN',
        });
      }
    });

    // 3. Purchase Order checks
    pos.forEach((po) => {
      const vendor = vendors.find((v) => v.id === po.vendorId);
      if (vendor && (vendor.status === 'BLOCKED' || vendor.status === 'SUSPENDED') && po.status !== 'CLOSED' && po.status !== 'CANCELLED') {
        discovered.push({
          id: `dq_po_vnd_${po.id}`,
          domain: 'PO',
          issueType: 'INACTIVE_VENDOR_ON_PO',
          severity: 'ERROR',
          recordId: po.id,
          recordIdentifier: po.purchaseOrderNumber,
          description: `Purchase Order ${po.purchaseOrderNumber} is active with suspended/blocked vendor ${po.vendorName}.`,
          suggestedAction: 'Hold delivery and review vendor commercial status.',
          detectedAt: new Date().toISOString(),
          status: 'OPEN',
        });
      }
    });

    // 4. Goods Receipt checks
    grs.forEach((gr) => {
      if (gr.status === 'ACCEPTED' && !gr.postedToInventoryAt && !gr.postedAssetsAt) {
        discovered.push({
          id: `dq_gr_post_${gr.id}`,
          domain: 'GOODS_RECEIPT',
          issueType: 'UNPOSTED_RECEIPT_STOCK',
          severity: 'WARNING',
          recordId: gr.id,
          recordIdentifier: gr.goodsReceiptNumber,
          description: `Goods receipt ${gr.goodsReceiptNumber} is accepted but not yet posted to Inventory or Asset master.`,
          suggestedAction: 'Finalize receipt posting to update operational stock balances.',
          detectedAt: new Date().toISOString(),
          status: 'OPEN',
        });
      }
    });

    // 5. Three-way match checks
    matches.forEach((m) => {
      if (m.status === 'VARIANCE' && !m.resolved) {
        discovered.push({
          id: `dq_mat_${m.id}`,
          domain: 'FINANCE',
          issueType: 'MATCH_VARIANCE_UNRESOLVED',
          severity: 'ERROR',
          recordId: m.id,
          recordIdentifier: m.purchaseOrderNumber,
          description: `Unresolved quantity or price variance on PO ${m.purchaseOrderNumber}.`,
          suggestedAction: 'Review Three-Way Match Dashboard and obtain credit note from supplier.',
          detectedAt: new Date().toISOString(),
          status: 'OPEN',
        });
      }
    });

    this.issues = discovered;
    this.saveState();
    return this.issues;
  }

  // ==========================================================================
  // CONTROLLED CORRECTION REQUESTS
  // ==========================================================================

  public getAllCorrections(): ProcurementCorrectionRequest[] {
    return [...this.corrections];
  }

  public requestCorrection(
    payload: {
      organizationId?: string;
      campusId: string;
      entityType: 'REQUISITION' | 'VENDOR' | 'QUOTATION' | 'PO' | 'GOODS_RECEIPT';
      entityId: string;
      entityIdentifier: string;
      correctionField: string;
      originalValue: any;
      requestedValue: any;
      reason: string;
    },
    session?: UserSession | null
  ): ProcurementCorrectionRequest {
    const correction: ProcurementCorrectionRequest = {
      id: `corr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: payload.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      entityType: payload.entityType,
      entityId: payload.entityId,
      entityIdentifier: payload.entityIdentifier,
      correctionField: payload.correctionField,
      originalValue: payload.originalValue,
      requestedValue: payload.requestedValue,
      reason: payload.reason.trim(),
      status: 'REQUESTED',
      requestedByUserId: session?.userId || 'usr_officer',
      requestedByUserName: session?.fullName || 'Procurement Staff',
      requestedAt: new Date().toISOString(),
    };

    this.corrections.unshift(correction);
    this.saveState();

    auditService.log({
      action: 'CORRECTION_REQUESTED' as any,
      organizationId: correction.organizationId,
      campusId: correction.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Staff',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'CORRECTION' as any,
      entityId: correction.id,
      entityName: correction.entityIdentifier,
      changesSummary: `Requested data correction for ${correction.entityType} (${correction.entityIdentifier}) field "${correction.correctionField}"`,
      details: correction,
      status: 'SUCCESS',
    });

    return correction;
  }

  public reviewCorrection(
    id: string,
    decision: 'APPROVED' | 'REJECTED',
    session?: UserSession | null
  ): ProcurementCorrectionRequest {
    const corr = this.corrections.find((c) => c.id === id);
    if (!corr) throw new Error(`Correction ${id} not found.`);

    corr.status = decision === 'APPROVED' ? 'CORRECTED' : 'REJECTED';
    corr.reviewedByUserId = session?.userId || 'usr_head_procurement';
    corr.reviewedByUserName = session?.fullName || 'Procurement Director';
    corr.reviewedAt = new Date().toISOString();

    this.saveState();
    return corr;
  }
}

export const procurementDataQualityService = new ProcurementDataQualityService();

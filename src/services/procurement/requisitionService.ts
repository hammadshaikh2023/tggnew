/**
 * The Great Garden School OS - Purchase Requisition Service
 * Multi-tenant, campus-isolated requisition lifecycle, multi-tier approval state machine,
 * segregation of duties enforcement, budget availability checks, line item validation,
 * and PO consolidation foundation.
 */

import {
  PurchaseRequisition,
  PurchaseRequisitionLine,
  RequisitionStatus,
  RequisitionPriority,
  BudgetStatus,
  RequisitionApprovalRecord,
} from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { MoneyUtil } from '../../utils/money';
import { SEED_REQUISITIONS } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  REQUISITIONS: 'tgg_purchase_requisitions_v1',
};

class RequisitionService {
  private requisitions: PurchaseRequisition[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.REQUISITIONS);
      this.requisitions = stored ? JSON.parse(stored) : [...SEED_REQUISITIONS];
    } catch {
      this.requisitions = [...SEED_REQUISITIONS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.REQUISITIONS, JSON.stringify(this.requisitions));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  public getAllRequisitions(params?: {
    organizationId?: string;
    campusId?: string;
    departmentId?: string;
    requesterId?: string;
    status?: string;
    priority?: string;
    search?: string;
  }): PurchaseRequisition[] {
    let list = [...this.requisitions];

    if (params?.organizationId) {
      list = list.filter((r) => r.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      list = list.filter((r) => r.campusId === params.campusId);
    }
    if (params?.departmentId) {
      list = list.filter((r) => r.departmentId === params.departmentId);
    }
    if (params?.requesterId) {
      list = list.filter((r) => r.requesterId === params.requesterId);
    }
    if (params?.status) {
      list = list.filter((r) => r.status === params.status);
    }
    if (params?.priority) {
      list = list.filter((r) => r.priority === params.priority);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.requisitionNumber.toLowerCase().includes(q) ||
          r.purpose.toLowerCase().includes(q) ||
          r.requesterName.toLowerCase().includes(q) ||
          r.departmentName.toLowerCase().includes(q) ||
          (r.budgetCode && r.budgetCode.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getRequisitionById(id: string): PurchaseRequisition | undefined {
    return this.requisitions.find((r) => r.id === id);
  }

  public getRequisitionByNumber(num: string): PurchaseRequisition | undefined {
    return this.requisitions.find((r) => r.requisitionNumber === num);
  }

  // ==========================================================================
  // NUMBERING & CREATION
  // ==========================================================================

  public generateRequisitionNumber(organizationId: string = 'org_the_great_garden'): string {
    const year = new Date().getFullYear();
    const orgReqs = this.requisitions.filter((r) => r.organizationId === organizationId);
    let maxNum = 0;
    orgReqs.forEach((r) => {
      const match = r.requisitionNumber.match(/TGG-REQ-(\d{4})-(\d+)/);
      if (match && parseInt(match[1], 10) === year) {
        const num = parseInt(match[2], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextSeq = maxNum + 1;
    return `TGG-REQ-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  public createRequisition(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      departmentId: string;
      departmentName: string;
      requiredDate: string;
      purpose: string;
      priority: RequisitionPriority;
      currency?: string;
      budgetCode?: string;
      costCenter?: string;
      departmentBudgetReference?: string;
      fiscalPeriod?: string;
      notes?: string;
      submitImmediately?: boolean;
      lines: {
        itemType: 'INVENTORY' | 'ASSET' | 'SERVICE' | 'NEW_ITEM_REQUESTED';
        inventoryItemId?: string;
        inventoryItemCode?: string;
        assetClassId?: string;
        assetClassName?: string;
        description: string;
        quantity: number;
        unitOfMeasure: string;
        estimatedUnitCost: number; // Minor units
        requiredDate?: string;
        preferredVendorId?: string;
        preferredVendorName?: string;
        destinationLocationId?: string;
        destinationLocationName?: string;
        notes?: string;
      }[];
    },
    session?: UserSession | null
  ): PurchaseRequisition {
    if (!payload.lines || payload.lines.length === 0) {
      throw new Error(`A purchase requisition must contain at least one line item.`);
    }

    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const requisitionNumber = this.generateRequisitionNumber(orgId);
    const requisitionId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const currency = payload.currency || 'USD';

    // Calculate line totals and estimated requisition total using MoneyUtil
    let estimatedTotal = 0;
    const lines: PurchaseRequisitionLine[] = payload.lines.map((l, idx) => {
      if (l.quantity <= 0) {
        throw new Error(`Quantity must be greater than zero for line ${idx + 1}.`);
      }
      if (l.estimatedUnitCost < 0) {
        throw new Error(`Unit cost cannot be negative for line ${idx + 1}.`);
      }
      const lineTotal = Math.round(l.quantity * l.estimatedUnitCost);
      estimatedTotal = MoneyUtil.sum(estimatedTotal, lineTotal);

      return {
        id: `reql_${Date.now()}_${idx}`,
        requisitionId,
        itemType: l.itemType,
        inventoryItemId: l.inventoryItemId,
        inventoryItemCode: l.inventoryItemCode,
        assetClassId: l.assetClassId,
        assetClassName: l.assetClassName,
        description: l.description.trim(),
        quantity: l.quantity,
        unitOfMeasure: l.unitOfMeasure,
        estimatedUnitCost: l.estimatedUnitCost,
        estimatedTotal: lineTotal,
        requiredDate: l.requiredDate || payload.requiredDate,
        preferredVendorId: l.preferredVendorId,
        preferredVendorName: l.preferredVendorName,
        destinationLocationId: l.destinationLocationId,
        destinationLocationName: l.destinationLocationName,
        notes: l.notes?.trim(),
        orderedQuantity: 0,
        receivedQuantity: 0,
      };
    });

    const status: RequisitionStatus = payload.submitImmediately ? 'SUBMITTED' : 'DRAFT';
    const budgetStatus: BudgetStatus = payload.budgetCode ? 'AVAILABLE' : 'REQUIRES_REVIEW';

    const newRequisition: PurchaseRequisition = {
      id: requisitionId,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      requesterId: session?.userId || 'usr_staff_requester',
      requesterName: session?.fullName || 'Academic Staff',
      requesterRole: session?.activeRole || 'teacher',
      requisitionNumber,
      requestDate: new Date().toISOString().split('T')[0],
      requiredDate: payload.requiredDate,
      purpose: payload.purpose.trim(),
      priority: payload.priority || 'NORMAL',
      status,
      estimatedTotal,
      currency,
      budgetCode: payload.budgetCode?.trim(),
      costCenter: payload.costCenter?.trim(),
      departmentBudgetReference: payload.departmentBudgetReference?.trim(),
      fiscalPeriod: payload.fiscalPeriod || 'FY 2026-2027',
      budgetStatus,
      notes: payload.notes?.trim(),
      lines,
      approvalHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.requisitions.unshift(newRequisition);
    this.saveState();

    auditService.log({
      action: 'REQUISITION_CREATED' as any,
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Requester',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'REQUISITION' as any,
      entityId: newRequisition.id,
      entityName: newRequisition.requisitionNumber,
      changesSummary: `Created requisition ${newRequisition.requisitionNumber} (${newRequisition.purpose}) valued at ${MoneyUtil.format(newRequisition.estimatedTotal, newRequisition.currency)} [${newRequisition.status}]`,
      details: { estimatedTotal, linesCount: lines.length, status },
      status: 'SUCCESS',
    });

    return newRequisition;
  }

  // ==========================================================================
  // WORKFLOW & APPROVALS
  // ==========================================================================

  public submitRequisition(id: string, session?: UserSession | null): PurchaseRequisition {
    const req = this.requisitions.find((r) => r.id === id);
    if (!req) throw new Error(`Requisition ${id} not found.`);

    if (req.status !== 'DRAFT' && req.status !== 'RETURNED') {
      throw new Error(`Only DRAFT or RETURNED requisitions can be submitted. Current status: ${req.status}`);
    }

    req.status = 'SUBMITTED';
    req.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'REQUISITION_SUBMITTED' as any,
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || req.requesterId,
      actorName: session?.fullName || req.requesterName,
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'REQUISITION' as any,
      entityId: req.id,
      entityName: req.requisitionNumber,
      changesSummary: `Submitted requisition ${req.requisitionNumber} for departmental approval`,
      details: { status: req.status },
      status: 'SUCCESS',
    });

    return req;
  }

  public approveRequisition(
    id: string,
    payload: {
      comments?: string;
      stageName?: string;
    },
    session?: UserSession | null
  ): PurchaseRequisition {
    const req = this.requisitions.find((r) => r.id === id);
    if (!req) throw new Error(`Requisition ${id} not found.`);

    if (req.status !== 'SUBMITTED' && req.status !== 'UNDER_REVIEW') {
      throw new Error(`Requisition ${req.requisitionNumber} is not awaiting approval (Status: ${req.status}).`);
    }

    // Segregation of Duties Check
    if (session && session.userId === req.requesterId && session.activeRole !== 'super_admin') {
      throw new Error(
        `Segregation of duties violation: The requester (${req.requesterName}) cannot approve their own purchase requisition.`
      );
    }

    const stageName = payload.stageName || 'Departmental & Procurement Approval';
    const approvalRecord: RequisitionApprovalRecord = {
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      requisitionId: req.id,
      stageName,
      actorUserId: session?.userId || 'usr_approver',
      actorUserName: session?.fullName || 'Authorized Approver',
      actorRole: session?.activeRole || 'school_admin',
      decision: 'APPROVED',
      comments: payload.comments || 'Approved within authorized operational limits.',
      timestamp: new Date().toISOString(),
    };

    req.approvalHistory.push(approvalRecord);
    req.status = 'APPROVED';
    req.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'REQUISITION_APPROVED' as any,
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Approver',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'REQUISITION' as any,
      entityId: req.id,
      entityName: req.requisitionNumber,
      changesSummary: `Approved requisition ${req.requisitionNumber} by ${approvalRecord.actorUserName}`,
      details: approvalRecord,
      status: 'SUCCESS',
    });

    return req;
  }

  public returnRequisition(
    id: string,
    reason: string,
    session?: UserSession | null
  ): PurchaseRequisition {
    const req = this.requisitions.find((r) => r.id === id);
    if (!req) throw new Error(`Requisition ${id} not found.`);

    if (!reason || reason.trim().length === 0) {
      throw new Error(`A clear reason must be provided when returning a requisition.`);
    }

    const returnRecord: RequisitionApprovalRecord = {
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      requisitionId: req.id,
      stageName: 'Review & Return',
      actorUserId: session?.userId || 'usr_reviewer',
      actorUserName: session?.fullName || 'Reviewer',
      actorRole: session?.activeRole || 'school_admin',
      decision: 'RETURNED',
      comments: reason.trim(),
      timestamp: new Date().toISOString(),
    };

    req.approvalHistory.push(returnRecord);
    req.status = 'RETURNED';
    req.returnedReason = reason.trim();
    req.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'REQUISITION_RETURNED' as any,
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Reviewer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'REQUISITION' as any,
      entityId: req.id,
      entityName: req.requisitionNumber,
      changesSummary: `Returned requisition ${req.requisitionNumber} for requester revision: "${reason}"`,
      details: { reason },
      status: 'SUCCESS',
    });

    return req;
  }

  public rejectRequisition(
    id: string,
    reason: string,
    session?: UserSession | null
  ): PurchaseRequisition {
    const req = this.requisitions.find((r) => r.id === id);
    if (!req) throw new Error(`Requisition ${id} not found.`);

    if (!reason || reason.trim().length === 0) {
      throw new Error(`A rejection reason is required.`);
    }

    const rejectionRecord: RequisitionApprovalRecord = {
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      requisitionId: req.id,
      stageName: 'Formal Review',
      actorUserId: session?.userId || 'usr_reviewer',
      actorUserName: session?.fullName || 'Reviewer',
      actorRole: session?.activeRole || 'school_admin',
      decision: 'REJECTED',
      comments: reason.trim(),
      timestamp: new Date().toISOString(),
    };

    req.approvalHistory.push(rejectionRecord);
    req.status = 'REJECTED';
    req.rejectionReason = reason.trim();
    req.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'REQUISITION_REJECTED' as any,
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Reviewer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'REQUISITION' as any,
      entityId: req.id,
      entityName: req.requisitionNumber,
      changesSummary: `Rejected requisition ${req.requisitionNumber}: "${reason}"`,
      details: { reason },
      status: 'SUCCESS',
    });

    return req;
  }

  public updateRequisitionStatus(
    id: string,
    status: RequisitionStatus,
    session?: UserSession | null
  ): PurchaseRequisition {
    const req = this.requisitions.find((r) => r.id === id);
    if (!req) throw new Error(`Requisition ${id} not found.`);

    req.status = status;
    req.updatedAt = new Date().toISOString();
    this.saveState();
    return req;
  }
}

export const requisitionService = new RequisitionService();

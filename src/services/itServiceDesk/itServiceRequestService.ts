/**
 * The Great Garden School OS - IT Service Request Service
 * Phase 19D: Service Catalog fulfillment, request lifecycle,
 * departmental approvals, procurement requisition bridging, and asset allocations.
 */

import {
  ITServiceCatalogItem,
  ITServiceRequest,
  ITServiceRequestStatus,
  ITTicketUrgency,
} from '../../types/itServiceDesk';
import {
  SEED_SERVICE_CATALOG,
  SEED_SERVICE_REQUESTS,
} from '../../db/itServiceDeskSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_REQUESTS = 'tgg_it_service_requests_v1';
const STORAGE_KEY_CATALOG = 'tgg_it_service_catalog_v1';

export class ITServiceRequestService {
  private requests: ITServiceRequest[] = [];
  private catalog: ITServiceCatalogItem[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedReqs = localStorage.getItem(STORAGE_KEY_REQUESTS);
      if (storedReqs) {
        this.requests = JSON.parse(storedReqs);
      } else {
        this.requests = [...SEED_SERVICE_REQUESTS];
        this.saveRequestsToStorage();
      }

      const storedCatalog = localStorage.getItem(STORAGE_KEY_CATALOG);
      if (storedCatalog) {
        this.catalog = JSON.parse(storedCatalog);
      } else {
        this.catalog = [...SEED_SERVICE_CATALOG];
        this.saveCatalogToStorage();
      }
    } catch {
      this.requests = [...SEED_SERVICE_REQUESTS];
      this.catalog = [...SEED_SERVICE_CATALOG];
    }
  }

  private saveRequestsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_REQUESTS, JSON.stringify(this.requests));
    } catch {
      // ignore
    }
  }

  private saveCatalogToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CATALOG, JSON.stringify(this.catalog));
    } catch {
      // ignore
    }
  }

  public getCatalogItems(): ITServiceCatalogItem[] {
    return this.catalog.filter((c) => c.status === 'ACTIVE');
  }

  public getCatalogItemById(id: string): ITServiceCatalogItem | undefined {
    return this.catalog.find((c) => c.id === id);
  }

  public getRequests(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: ITServiceRequestStatus;
      requesterId?: string;
      category?: string;
      search?: string;
    }
  ): ITServiceRequest[] {
    return this.requests.filter((r) => {
      if (organizationId && r.organizationId !== organizationId) return false;
      if (filters?.campusId && r.campusId !== filters.campusId) return false;
      if (filters?.status && r.status !== filters.status) return false;
      if (filters?.requesterId && r.requesterId !== filters.requesterId) return false;
      if (filters?.category && r.category !== filters.category) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          r.requestNumber.toLowerCase().includes(query) ||
          r.serviceTitle.toLowerCase().includes(query) ||
          r.requesterName.toLowerCase().includes(query) ||
          r.businessJustification.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }

  public getRequestById(id: string): ITServiceRequest | undefined {
    return this.requests.find((r) => r.id === id || r.requestNumber === id);
  }

  public submitServiceRequest(
    payload: {
      catalogItemId: string;
      campusId?: string;
      urgency: ITTicketUrgency;
      customFieldValues: Record<string, string | number>;
      businessJustification: string;
      targetCompletionDate?: string;
    },
    session: UserSession
  ): ITServiceRequest {
    const catalogItem = this.catalog.find((c) => c.id === payload.catalogItemId);
    if (!catalogItem) throw new Error(`Catalog item not found: ${payload.catalogItemId}`);

    const year = new Date().getFullYear();
    const count = this.requests.length + 1;
    const requestNumber = `TGG-ISR-${year}-${String(count).padStart(6, '0')}`;
    const id = `req-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newRequest: ITServiceRequest = {
      id,
      requestNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      catalogItemId: catalogItem.id,
      serviceTitle: catalogItem.title,
      category: catalogItem.category,
      requesterId: session.userId || 'usr-default',
      requesterName: session.fullName || 'Requester',
      requesterRole: session.activeRole || 'teacher',
      department: 'Faculty Department',
      status: catalogItem.approvalRequired ? 'SUBMITTED' : 'APPROVED',
      urgency: payload.urgency,
      customFieldValues: payload.customFieldValues,
      businessJustification: payload.businessJustification.trim(),
      assignedTeam: catalogItem.ownerTeam,
      targetCompletionDate: payload.targetCompletionDate,
      createdAt: now,
      updatedAt: now,
    };

    if (!catalogItem.approvalRequired) {
      newRequest.approverName = 'Auto-Approved (Policy)';
      newRequest.approvedAt = now;
      newRequest.status = 'FULFILMENT';
    }

    this.requests.unshift(newRequest);
    this.saveRequestsToStorage();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newRequest.id,
      `IT Service Request submitted: ${requestNumber} (${catalogItem.title})`
    );

    return newRequest;
  }

  public approveRequest(requestId: string, session: UserSession): ITServiceRequest {
    const request = this.requests.find((r) => r.id === requestId);
    if (!request) throw new Error(`Request not found: ${requestId}`);

    const now = new Date().toISOString();
    request.status = 'APPROVED';
    request.approverId = session.userId || 'usr-approver';
    request.approverName = session.fullName || 'Authorized Approver';
    request.approvedAt = now;
    request.updatedAt = now;

    this.saveRequestsToStorage();

    auditService.logAction(
      session,
      'approve',
      'it_service_desk',
      request.id,
      `Service Request ${request.requestNumber} approved by ${request.approverName}`
    );

    return request;
  }

  public rejectRequest(requestId: string, reason: string, session: UserSession): ITServiceRequest {
    const request = this.requests.find((r) => r.id === requestId);
    if (!request) throw new Error(`Request not found: ${requestId}`);

    const now = new Date().toISOString();
    request.status = 'REJECTED';
    request.rejectionReason = reason;
    request.approverId = session.userId;
    request.approverName = session.fullName;
    request.updatedAt = now;

    this.saveRequestsToStorage();

    auditService.logAction(
      session,
      'reject',
      'it_service_desk',
      request.id,
      `Service Request ${request.requestNumber} rejected: ${reason}`
    );

    return request;
  }

  public completeRequest(
    requestId: string,
    payload: {
      allocatedAssetId?: string;
      notes?: string;
    },
    session: UserSession
  ): ITServiceRequest {
    const request = this.requests.find((r) => r.id === requestId);
    if (!request) throw new Error(`Request not found: ${requestId}`);

    const now = new Date().toISOString();
    request.status = 'COMPLETED';
    request.completedAt = now;
    if (payload.allocatedAssetId) {
      request.schoolAssetId = payload.allocatedAssetId;
    }
    if (payload.notes) {
      request.notes = payload.notes;
    }
    request.updatedAt = now;

    this.saveRequestsToStorage();

    auditService.logAction(
      session,
      'complete',
      'it_service_desk',
      request.id,
      `Service Request ${request.requestNumber} marked COMPLETED`
    );

    return request;
  }
}

export const itServiceRequestService = new ITServiceRequestService();

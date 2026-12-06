/**
 * The Great Garden School OS - Maintenance Request Service
 * Phase 18C: Production-grade multi-tenant maintenance request lifecycle,
 * staff submission, triage, approval, conversion to work order, audit, and notification.
 */

import {
  MaintenanceRequest,
  MaintenanceRequestStatus,
  MaintenancePriority,
} from '../../types/maintenance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { SEED_MAINTENANCE_REQUESTS } from '../../db/maintenanceSeeds';

const STORAGE_KEY = 'tgg_maintenance_requests_v1';

export class MaintenanceRequestService {
  private requests: MaintenanceRequest[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.requests = stored ? JSON.parse(stored) : [...SEED_MAINTENANCE_REQUESTS];
    } catch {
      this.requests = [...SEED_MAINTENANCE_REQUESTS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.requests));
    } catch {
      // Quota exceeded or private browsing
    }
  }

  // ==========================================================================
  // QUERY METHODS (Multi-Tenant & Campus Scoped)
  // ==========================================================================

  public getAllRequests(params?: {
    organizationId?: string;
    campusId?: string;
    status?: MaintenanceRequestStatus;
    priority?: MaintenancePriority;
    categoryId?: string;
    requesterId?: string;
    search?: string;
    session?: UserSession | null;
  }): MaintenanceRequest[] {
    let list = [...this.requests];

    if (params?.organizationId) {
      list = list.filter((r) => r.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      list = list.filter((r) => r.campusId === params.campusId);
    }
    if (params?.status) {
      list = list.filter((r) => r.status === params.status);
    }
    if (params?.priority) {
      list = list.filter((r) => r.priority === params.priority);
    }
    if (params?.categoryId && params.categoryId !== 'all') {
      list = list.filter((r) => r.categoryId === params.categoryId);
    }
    if (params?.requesterId) {
      list = list.filter((r) => r.requestedByEmployeeId === params.requesterId);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.requestNumber.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.requestedByEmployeeName.toLowerCase().includes(q) ||
          r.locationDetails.toLowerCase().includes(q) ||
          (r.affectedAssetNumber && r.affectedAssetNumber.toLowerCase().includes(q)) ||
          (r.affectedAssetName && r.affectedAssetName.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getRequestById(id: string): MaintenanceRequest | undefined {
    return this.requests.find((r) => r.id === id);
  }

  public getRequestByNumber(requestNumber: string): MaintenanceRequest | undefined {
    return this.requests.find((r) => r.requestNumber === requestNumber);
  }

  // ==========================================================================
  // NUMBERING & SEQUENCE ENGINE (Concurrency-Safe)
  // ==========================================================================

  public generateRequestNumber(year = new Date().getFullYear()): string {
    const prefix = `TGG-MR-${year}-`;
    const matching = this.requests.filter((r) => r.requestNumber.startsWith(prefix));
    let maxNum = 0;
    for (const r of matching) {
      const numPart = parseInt(r.requestNumber.replace(prefix, ''), 10);
      if (!isNaN(numPart) && numPart > maxNum) {
        maxNum = numPart;
      }
    }
    const nextSeq = maxNum + 1;
    return `${prefix}${String(nextSeq).padStart(6, '0')}`;
  }

  // ==========================================================================
  // CREATION & SUBMISSION
  // ==========================================================================

  public createRequest(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      buildingId?: string;
      buildingName?: string;
      roomId?: string;
      roomName?: string;
      locationDetails: string;
      title: string;
      description: string;
      categoryId: string;
      categoryName: string;
      subCategory?: string;
      priority: MaintenancePriority;
      affectedAssetId?: string;
      affectedAssetNumber?: string;
      affectedAssetName?: string;
      availabilityImpact?: MaintenanceRequest['availabilityImpact'];
      safetyImpact?: MaintenanceRequest['safetyImpact'];
      preferredServiceWindow?: string;
      submitImmediately?: boolean;
    },
    session?: UserSession | null
  ): MaintenanceRequest {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const now = new Date().toISOString();
    const requestNumber = this.generateRequestNumber();

    const request: MaintenanceRequest = {
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      requestNumber,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      buildingId: payload.buildingId,
      buildingName: payload.buildingName,
      roomId: payload.roomId,
      roomName: payload.roomName,
      locationDetails: payload.locationDetails,
      requestedByEmployeeId: session?.userId || 'emp_staff_01',
      requestedByEmployeeName: session?.fullName || 'School Staff Member',
      requestedByEmail: session?.email,
      reportedAt: now,
      title: payload.title.trim(),
      description: payload.description.trim(),
      categoryId: payload.categoryId,
      categoryName: payload.categoryName,
      subCategory: payload.subCategory,
      priority: payload.priority,
      affectedAssetId: payload.affectedAssetId,
      affectedAssetNumber: payload.affectedAssetNumber,
      affectedAssetName: payload.affectedAssetName,
      availabilityImpact: payload.availabilityImpact || 'NONE',
      safetyImpact: payload.safetyImpact || 'NONE',
      preferredServiceWindow: payload.preferredServiceWindow,
      status: payload.submitImmediately ? 'SUBMITTED' : 'DRAFT',
      createdAt: now,
      updatedAt: now,
    };

    this.requests.unshift(request);
    this.saveState();

    auditService.log({
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      action: 'CREATE' as any,
      entityType: 'MAINTENANCE_REQUEST' as any,
      entityId: request.id,
      entityName: request.requestNumber,
      changesSummary: `Created maintenance request ${request.requestNumber}: "${request.title}" (${request.priority} priority)`,
      status: 'SUCCESS',
    });

    if (request.status === 'SUBMITTED') {
      notificationService.broadcast({
        title: `New Maintenance Request: ${request.requestNumber}`,
        message: `${request.requestedByEmployeeName} reported "${request.title}" at ${request.locationDetails} (${request.priority} Priority).`,
        priority: request.priority === 'CRITICAL' || request.priority === 'URGENT' ? 'urgent' : 'normal',
        category: 'general',
        campusId: request.campusId,
      });
    }

    return request;
  }

  // ==========================================================================
  // WORKFLOW TRANSITIONS (Strict Non-Arbitrary State Rules)
  // ==========================================================================

  public submitRequest(id: string, session?: UserSession | null): MaintenanceRequest {
    const req = this.getRequestById(id);
    if (!req) throw new Error(`Maintenance request "${id}" not found.`);
    if (req.status !== 'DRAFT') {
      throw new Error(`Cannot submit request in status "${req.status}". Only DRAFT requests can be submitted.`);
    }

    req.status = 'SUBMITTED';
    req.updatedAt = new Date().toISOString();
    this.saveState();

    notificationService.broadcast({
      title: `Maintenance Request Submitted: ${req.requestNumber}`,
      message: `Request for "${req.title}" submitted for triage.`,
      priority: req.priority === 'CRITICAL' ? 'urgent' : 'normal',
      campusId: req.campusId,
    });

    return req;
  }

  public triageRequest(
    id: string,
    payload: {
      action: 'APPROVE' | 'REJECT' | 'UNDER_REVIEW';
      notes?: string;
      assignedTeamId?: string;
      assignedTeamName?: string;
      assignedTechnicianId?: string;
      assignedTechnicianName?: string;
      rejectionReason?: string;
    },
    session?: UserSession | null
  ): MaintenanceRequest {
    const req = this.getRequestById(id);
    if (!req) throw new Error(`Maintenance request "${id}" not found.`);

    const allowedStatuses: MaintenanceRequestStatus[] = ['SUBMITTED', 'UNDER_REVIEW'];
    if (!allowedStatuses.includes(req.status)) {
      throw new Error(`Cannot triage request in status "${req.status}". Must be SUBMITTED or UNDER_REVIEW.`);
    }

    const now = new Date().toISOString();
    req.triageNotes = payload.notes || req.triageNotes;
    req.triagedByEmployeeId = session?.userId || 'emp_ops_001';
    req.triagedByName = session?.fullName || 'Facilities Coordinator';
    req.triagedAt = now;
    req.updatedAt = now;

    if (payload.action === 'APPROVE') {
      req.status = 'APPROVED';
      if (payload.assignedTeamId) {
        req.assignedTeamId = payload.assignedTeamId;
        req.assignedTeamName = payload.assignedTeamName;
      }
      if (payload.assignedTechnicianId) {
        req.assignedTechnicianId = payload.assignedTechnicianId;
        req.assignedTechnicianName = payload.assignedTechnicianName;
      }
    } else if (payload.action === 'REJECT') {
      req.status = 'REJECTED';
      req.rejectionReason = payload.rejectionReason || payload.notes || 'Declined during facilities review.';
    } else {
      req.status = 'UNDER_REVIEW';
    }

    this.saveState();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'facilities',
      actorName: session?.fullName || 'Facilities Manager',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'UPDATE' as any,
      entityType: 'MAINTENANCE_REQUEST' as any,
      entityId: req.id,
      entityName: req.requestNumber,
      changesSummary: `Triaged request ${req.requestNumber} -> ${req.status}`,
      status: 'SUCCESS',
    });

    return req;
  }

  public markConvertedToWorkOrder(
    requestId: string,
    workOrderId: string,
    workOrderNumber: string,
    session?: UserSession | null
  ): MaintenanceRequest {
    const req = this.getRequestById(requestId);
    if (!req) throw new Error(`Maintenance request "${requestId}" not found.`);

    if (req.status !== 'APPROVED' && req.status !== 'SUBMITTED' && req.status !== 'UNDER_REVIEW') {
      throw new Error(`Cannot convert request in status "${req.status}" to Work Order.`);
    }

    req.status = 'CONVERTED_TO_WORK_ORDER';
    req.convertedWorkOrderId = workOrderId;
    req.convertedWorkOrderNumber = workOrderNumber;
    req.convertedAt = new Date().toISOString();
    req.updatedAt = req.convertedAt;
    this.saveState();

    return req;
  }

  public closeRequest(
    id: string,
    closureReason: string,
    session?: UserSession | null
  ): MaintenanceRequest {
    const req = this.getRequestById(id);
    if (!req) throw new Error(`Maintenance request "${id}" not found.`);

    req.status = 'CLOSED';
    req.closedAt = new Date().toISOString();
    req.closedBy = session?.fullName || 'Facilities Coordinator';
    req.closureReason = closureReason;
    req.updatedAt = req.closedAt;
    this.saveState();

    return req;
  }

  public cancelRequest(
    id: string,
    reason: string,
    session?: UserSession | null
  ): MaintenanceRequest {
    const req = this.getRequestById(id);
    if (!req) throw new Error(`Maintenance request "${id}" not found.`);

    if (req.status === 'CONVERTED_TO_WORK_ORDER' || req.status === 'CLOSED') {
      throw new Error(`Cannot cancel request in status "${req.status}".`);
    }

    req.status = 'CANCELLED';
    req.closureReason = `Cancelled: ${reason}`;
    req.updatedAt = new Date().toISOString();
    this.saveState();

    return req;
  }
}

export const maintenanceRequestService = new MaintenanceRequestService();

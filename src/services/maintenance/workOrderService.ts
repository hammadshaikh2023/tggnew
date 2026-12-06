/**
 * The Great Garden School OS - Work Order Service
 * Phase 18C: Production-grade multi-tenant work order lifecycle engine,
 * labor logs, spare parts reservation/consumption (inventory reference),
 * downtime tracking, external vendor visits, SLA status, verification, and audit trail.
 */

import {
  MaintenanceWorkOrder,
  WorkOrderStatus,
  WorkOrderSourceType,
  MaintenancePriority,
  SlaStatus,
  WorkOrderPartRequirement,
  WorkOrderLaborLog,
} from '../../types/maintenance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { SEED_MAINTENANCE_WORK_ORDERS } from '../../db/maintenanceSeeds';
import { maintenanceRequestService } from './maintenanceRequestService';

const STORAGE_KEY = 'tgg_maintenance_work_orders_v1';

export class WorkOrderService {
  private workOrders: MaintenanceWorkOrder[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.workOrders = stored ? JSON.parse(stored) : [...SEED_MAINTENANCE_WORK_ORDERS];
    } catch {
      this.workOrders = [...SEED_MAINTENANCE_WORK_ORDERS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.workOrders));
    } catch {
      // Quota exceeded or private browsing
    }
  }

  // ==========================================================================
  // QUERY METHODS (Multi-Tenant & Campus Scoped)
  // ==========================================================================

  public getAllWorkOrders(params?: {
    organizationId?: string;
    campusId?: string;
    status?: WorkOrderStatus;
    priority?: MaintenancePriority;
    categoryId?: string;
    assignedTechnicianId?: string;
    assignedTeamId?: string;
    vendorId?: string;
    sourceType?: WorkOrderSourceType;
    search?: string;
    session?: UserSession | null;
  }): MaintenanceWorkOrder[] {
    let list = [...this.workOrders];

    if (params?.organizationId) {
      list = list.filter((w) => w.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      list = list.filter((w) => w.campusId === params.campusId);
    }
    if (params?.status) {
      list = list.filter((w) => w.status === params.status);
    }
    if (params?.priority) {
      list = list.filter((w) => w.priority === params.priority);
    }
    if (params?.categoryId) {
      list = list.filter((w) => w.categoryId === params.categoryId);
    }
    if (params?.assignedTechnicianId) {
      list = list.filter((w) => w.assignedTechnicianId === params.assignedTechnicianId);
    }
    if (params?.assignedTeamId) {
      list = list.filter((w) => w.assignedTeamId === params.assignedTeamId);
    }
    if (params?.vendorId) {
      list = list.filter((w) => w.vendorId === params.vendorId);
    }
    if (params?.sourceType) {
      list = list.filter((w) => w.sourceType === params.sourceType);
    }
    if (params?.search) {
      const query = params.search.toLowerCase().trim();
      list = list.filter(
        (w) =>
          w.workOrderNumber.toLowerCase().includes(query) ||
          w.title.toLowerCase().includes(query) ||
          w.description.toLowerCase().includes(query) ||
          w.locationDetails.toLowerCase().includes(query) ||
          (w.assetName && w.assetName.toLowerCase().includes(query)) ||
          (w.assetNumber && w.assetNumber.toLowerCase().includes(query)) ||
          (w.assignedTechnicianName && w.assignedTechnicianName.toLowerCase().includes(query)) ||
          (w.vendorName && w.vendorName.toLowerCase().includes(query))
      );
    }

    // Dynamic SLA evaluation for open items
    return list.map((wo) => this.recalculateSla(wo));
  }

  public getWorkOrderById(id: string): MaintenanceWorkOrder | undefined {
    const found = this.workOrders.find((w) => w.id === id || w.workOrderNumber === id);
    return found ? this.recalculateSla(found) : undefined;
  }

  // ==========================================================================
  // NUMBERING GENERATOR (Concurrency-safe format: TGG-WO-YYYY-NNNNNN)
  // ==========================================================================

  public generateWorkOrderNumber(): string {
    const year = new Date().getFullYear();
    const existingForYear = this.workOrders.filter((w) =>
      w.workOrderNumber.startsWith(`TGG-WO-${year}`)
    );
    const nextSeq = existingForYear.length + 1;
    return `TGG-WO-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  // ==========================================================================
  // SLA EVALUATION HELPER
  // ==========================================================================

  private recalculateSla(wo: MaintenanceWorkOrder): MaintenanceWorkOrder {
    if (wo.status === 'COMPLETED' || wo.status === 'VERIFIED' || wo.status === 'CLOSED') {
      if (wo.completedAt && wo.dueDate) {
        wo.slaStatus = new Date(wo.completedAt) <= new Date(wo.dueDate) ? 'MET' : 'BREACHED';
      }
      return wo;
    }

    if (wo.status === 'CANCELLED') {
      return wo;
    }

    if (!wo.dueDate) {
      wo.slaStatus = 'ON_TRACK';
      return wo;
    }

    const now = new Date().getTime();
    const due = new Date(wo.dueDate).getTime();
    const hoursLeft = (due - now) / (1000 * 60 * 60);

    if (hoursLeft < 0) {
      wo.slaStatus = 'OVERDUE';
    } else if (hoursLeft <= 4) {
      wo.slaStatus = 'DUE_SOON';
    } else {
      wo.slaStatus = 'ON_TRACK';
    }

    return wo;
  }

  // ==========================================================================
  // CREATE WORK ORDER (From Request, PM, Inspection, or Direct)
  // ==========================================================================

  public createWorkOrder(
    payload: {
      sourceType: WorkOrderSourceType;
      sourceReferenceId?: string;
      sourceReferenceNumber?: string;
      organizationId?: string;
      campusId: string;
      campusName?: string;
      buildingId?: string;
      buildingName?: string;
      roomId?: string;
      roomName?: string;
      locationDetails: string;
      assetId?: string;
      assetNumber?: string;
      assetName?: string;
      assetClass?: string;
      title: string;
      description: string;
      categoryId: string;
      categoryName: string;
      priority: MaintenancePriority;
      scheduledDate?: string;
      dueDate?: string;
      slaTargetHours?: number;
      assignedTeamId?: string;
      assignedTeamName?: string;
      assignedTechnicianId?: string;
      assignedTechnicianName?: string;
      vendorId?: string;
      vendorName?: string;
      serviceContractId?: string;
      serviceContractNumber?: string;
      warrantyActive?: boolean;
      safetyInstructions?: string;
      requiredTools?: string[];
      estimatedLaborHours?: number;
      estimatedLaborCost?: number;
      estimatedPartsCost?: number;
      estimatedVendorCost?: number;
      initialParts?: {
        inventoryItemId: string;
        itemCode: string;
        itemName: string;
        unitOfMeasure: string;
        quantityRequired: number;
        unitCostReference: number;
      }[];
    },
    session?: UserSession | null
  ): MaintenanceWorkOrder {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const now = new Date().toISOString();
    const workOrderNumber = this.generateWorkOrderNumber();

    const targetHours = payload.slaTargetHours || (
      payload.priority === 'CRITICAL' ? 4 :
      payload.priority === 'URGENT' ? 12 :
      payload.priority === 'HIGH' ? 24 : 48
    );

    const dueDate = payload.dueDate || new Date(Date.now() + targetHours * 3600 * 1000).toISOString();

    const parts: WorkOrderPartRequirement[] = (payload.initialParts || []).map((p, idx) => ({
      id: `wop_${Date.now()}_${idx}`,
      inventoryItemId: p.inventoryItemId,
      itemCode: p.itemCode,
      itemName: p.itemName,
      unitOfMeasure: p.unitOfMeasure,
      quantityRequired: p.quantityRequired,
      quantityReserved: p.quantityRequired,
      quantityIssued: 0,
      quantityConsumed: 0,
      quantityReturned: 0,
      unitCostReference: p.unitCostReference,
      totalCostReference: p.quantityRequired * p.unitCostReference,
      status: 'RESERVED',
    }));

    const estLabor = payload.estimatedLaborCost || (payload.estimatedLaborHours || 2) * 5000;
    const estParts = payload.estimatedPartsCost || parts.reduce((acc, p) => acc + p.totalCostReference, 0);
    const estVendor = payload.estimatedVendorCost || 0;

    const wo: MaintenanceWorkOrder = {
      id: `wo_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      workOrderNumber,
      sourceType: payload.sourceType,
      sourceReferenceId: payload.sourceReferenceId,
      sourceReferenceNumber: payload.sourceReferenceNumber,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      buildingId: payload.buildingId,
      buildingName: payload.buildingName,
      roomId: payload.roomId,
      roomName: payload.roomName,
      locationDetails: payload.locationDetails,
      assetId: payload.assetId,
      assetNumber: payload.assetNumber,
      assetName: payload.assetName,
      assetClass: payload.assetClass,
      title: payload.title.trim(),
      description: payload.description.trim(),
      categoryId: payload.categoryId,
      categoryName: payload.categoryName,
      priority: payload.priority,
      status: (payload.assignedTechnicianId || payload.assignedTechnicianName) ? 'ASSIGNED' : 'OPEN',
      requestedDate: now,
      scheduledDate: payload.scheduledDate || now.split('T')[0],
      dueDate,
      slaTargetHours: targetHours,
      slaStatus: 'ON_TRACK',
      assignedTeamId: payload.assignedTeamId,
      assignedTeamName: payload.assignedTeamName,
      assignedTechnicianId: payload.assignedTechnicianId,
      assignedTechnicianName: payload.assignedTechnicianName,
      assignedAt: (payload.assignedTechnicianId || payload.assignedTechnicianName) ? now : undefined,
      vendorId: payload.vendorId,
      vendorName: payload.vendorName,
      serviceContractId: payload.serviceContractId,
      serviceContractNumber: payload.serviceContractNumber,
      warrantyActive: !!payload.warrantyActive,
      safetyInstructions: payload.safetyInstructions,
      requiredTools: payload.requiredTools || [],
      materialShortageFlag: false,
      checklistCompleted: false,
      requiredParts: parts,
      laborLogs: [],
      estimatedLaborHours: payload.estimatedLaborHours || 2,
      actualDurationMinutes: 0,
      downtimeMinutes: 0,
      costReferences: {
        estimatedLaborCost: estLabor,
        estimatedPartsCost: estParts,
        estimatedVendorCost: estVendor,
        estimatedTotal: estLabor + estParts + estVendor,
        actualLaborCost: 0,
        actualPartsCost: 0,
        actualVendorCost: 0,
        actualTotal: 0,
        currency: 'USD',
        variance: 0,
      },
      verificationStatus: 'PENDING',
      createdBy: session?.fullName || 'Facilities Staff',
      createdAt: now,
      updatedAt: now,
    };

    this.workOrders.unshift(wo);
    this.saveState();

    // If converted from maintenance request, mark the request converted
    if (payload.sourceType === 'MAINTENANCE_REQUEST' && payload.sourceReferenceId) {
      try {
        maintenanceRequestService.markConvertedToWorkOrder(
          payload.sourceReferenceId,
          wo.id,
          wo.workOrderNumber,
          session
        );
      } catch (err) {
        console.warn('Could not update source request status:', err);
      }
    }

    auditService.log({
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'facilities',
      actorName: session?.fullName || 'Facilities Coordinator',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'maintenance_staff',
      action: 'CREATE' as any,
      entityType: 'MAINTENANCE_WORK_ORDER' as any,
      entityId: wo.id,
      entityName: wo.workOrderNumber,
      changesSummary: `Created work order ${wo.workOrderNumber}: "${wo.title}" (${wo.priority} priority, source: ${wo.sourceType})`,
      status: 'SUCCESS',
    });

    notificationService.broadcast({
      title: `Work Order Dispatched: ${wo.workOrderNumber}`,
      message: `${wo.title} (${wo.priority} Priority) created for ${wo.locationDetails}.`,
      priority: wo.priority === 'CRITICAL' ? 'urgent' : 'normal',
      campusId: wo.campusId,
    });

    return wo;
  }

  // ==========================================================================
  // STATUS TRANSITIONS (Strict Operational Lifecycle)
  // ==========================================================================

  public assignWorkOrder(
    id: string,
    payload: {
      technicianId: string;
      technicianName: string;
      teamId?: string;
      teamName?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    wo.assignedTechnicianId = payload.technicianId;
    wo.assignedTechnicianName = payload.technicianName;
    if (payload.teamId) {
      wo.assignedTeamId = payload.teamId;
      wo.assignedTeamName = payload.teamName;
    }
    wo.assignedAt = new Date().toISOString();
    if (wo.status === 'OPEN' || wo.status === 'DRAFT') {
      wo.status = 'ASSIGNED';
    }
    wo.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      organizationId: wo.organizationId,
      campusId: wo.campusId,
      actorId: session?.userId || 'facilities',
      actorName: session?.fullName || 'Facilities Staff',
      actorRole: (session?.activeRole as any) || 'maintenance_staff',
      action: 'UPDATE' as any,
      entityType: 'MAINTENANCE_WORK_ORDER' as any,
      entityId: wo.id,
      entityName: wo.workOrderNumber,
      changesSummary: `Assigned WO ${wo.workOrderNumber} to ${payload.technicianName}`,
      status: 'SUCCESS',
    });

    return wo;
  }

  public startWorkOrder(
    id: string,
    startDowntime: boolean = false,
    session?: UserSession | null
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    if (wo.status !== 'ASSIGNED' && wo.status !== 'OPEN' && wo.status !== 'ON_HOLD') {
      throw new Error(`Cannot start work order in status "${wo.status}". Must be OPEN, ASSIGNED, or ON_HOLD.`);
    }

    const now = new Date().toISOString();
    wo.status = 'IN_PROGRESS';
    if (!wo.startedAt) {
      wo.startedAt = now;
    }

    if (startDowntime && !wo.downtimeStart) {
      wo.downtimeStart = now;
    }

    wo.updatedAt = now;
    this.saveState();

    return wo;
  }

  public pauseWorkOrder(
    id: string,
    reason: string,
    materialShortage: boolean = false,
    session?: UserSession | null
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    if (wo.status !== 'IN_PROGRESS') {
      throw new Error(`Cannot pause work order in status "${wo.status}". Must be IN_PROGRESS.`);
    }

    wo.status = 'ON_HOLD';
    wo.internalNotes = (wo.internalNotes ? wo.internalNotes + '\n' : '') + `[Paused ${new Date().toLocaleDateString()}]: ${reason}`;
    wo.materialShortageFlag = materialShortage;
    wo.updatedAt = new Date().toISOString();
    this.saveState();

    return wo;
  }

  public completeWorkOrder(
    id: string,
    payload: {
      completionSummary: string;
      rootFactualCause?: string;
      resolutionNotes?: string;
      actualDurationMinutes?: number;
      endDowntime?: boolean;
      completionEvidenceUrl?: string;
      attachments?: { id: string; title: string; fileUrl: string; uploadedAt: string }[];
    },
    session?: UserSession | null
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    if (wo.status !== 'IN_PROGRESS' && wo.status !== 'ON_HOLD') {
      throw new Error(`Cannot complete work order in status "${wo.status}". Must be IN_PROGRESS.`);
    }

    const now = new Date().toISOString();
    wo.status = 'COMPLETED';
    wo.completedAt = now;
    wo.completionSummary = payload.completionSummary;
    wo.rootFactualCause = payload.rootFactualCause;
    wo.resolutionNotes = payload.resolutionNotes;
    wo.completionEvidenceUrl = payload.completionEvidenceUrl;
    if (payload.attachments) {
      wo.attachments = [...(wo.attachments || []), ...payload.attachments];
    }

    if (payload.actualDurationMinutes) {
      wo.actualDurationMinutes = payload.actualDurationMinutes;
    }

    // Close downtime if active
    if (wo.downtimeStart && (payload.endDowntime || !wo.downtimeEnd)) {
      wo.downtimeEnd = now;
      const startMs = new Date(wo.downtimeStart).getTime();
      const endMs = new Date(now).getTime();
      wo.downtimeMinutes = Math.max(0, Math.round((endMs - startMs) / 60000));
    }

    // Recalculate SLA
    this.recalculateSla(wo);
    this.recalculateCosts(wo);

    wo.updatedAt = now;
    this.saveState();

    auditService.log({
      organizationId: wo.organizationId,
      campusId: wo.campusId,
      actorId: session?.userId || 'technician',
      actorName: session?.fullName || 'Technician',
      actorRole: (session?.activeRole as any) || 'maintenance_staff',
      action: 'UPDATE' as any,
      entityType: 'MAINTENANCE_WORK_ORDER' as any,
      entityId: wo.id,
      entityName: wo.workOrderNumber,
      changesSummary: `Completed work order ${wo.workOrderNumber}: "${payload.completionSummary}"`,
      status: 'SUCCESS',
    });

    return wo;
  }

  public verifyWorkOrder(
    id: string,
    action: 'VERIFY' | 'REJECT',
    notes: string,
    session?: UserSession | null
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    if (wo.status !== 'COMPLETED') {
      throw new Error(`Cannot verify work order in status "${wo.status}". Must be COMPLETED.`);
    }

    const now = new Date().toISOString();
    if (action === 'VERIFY') {
      wo.status = 'VERIFIED';
      wo.verificationStatus = 'VERIFIED';
      wo.verificationNotes = notes;
      wo.verifiedByEmployeeId = session?.userId || 'supervisor';
      wo.verifiedByName = session?.fullName || 'Facilities Supervisor';
      wo.verifiedAt = now;
    } else {
      wo.status = 'IN_PROGRESS'; // Re-assigned for correction
      wo.verificationStatus = 'REJECTED';
      wo.verificationNotes = `Verification Rejected: ${notes}`;
    }

    wo.updatedAt = now;
    this.saveState();

    return wo;
  }

  public closeWorkOrder(id: string, session?: UserSession | null): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    if (wo.status !== 'VERIFIED' && wo.status !== 'COMPLETED') {
      throw new Error(`Cannot close work order in status "${wo.status}". Must be VERIFIED or COMPLETED.`);
    }

    const now = new Date().toISOString();
    wo.status = 'CLOSED';
    wo.closedAt = now;
    wo.updatedAt = now;
    this.saveState();

    // If there was a linked request, close it
    if (wo.sourceType === 'MAINTENANCE_REQUEST' && wo.sourceReferenceId) {
      try {
        maintenanceRequestService.closeRequest(
          wo.sourceReferenceId,
          `Resolved via Work Order ${wo.workOrderNumber}`,
          session
        );
      } catch (err) {
        console.warn('Could not auto-close source request:', err);
      }
    }

    return wo;
  }

  public reopenWorkOrder(id: string, reason: string, session?: UserSession | null): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    wo.status = 'REOPENED';
    wo.reopenedAt = new Date().toISOString();
    wo.reopenReason = reason;
    wo.verificationStatus = 'PENDING';
    wo.updatedAt = wo.reopenedAt;
    this.saveState();

    return wo;
  }

  // ==========================================================================
  // SPARE PARTS MANAGEMENT (Inventory Reference & Ledger Link)
  // ==========================================================================

  public addPartRequirement(
    id: string,
    part: {
      inventoryItemId: string;
      itemCode: string;
      itemName: string;
      unitOfMeasure: string;
      quantityRequired: number;
      unitCostReference: number;
    }
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    const newPart: WorkOrderPartRequirement = {
      id: `wop_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      inventoryItemId: part.inventoryItemId,
      itemCode: part.itemCode,
      itemName: part.itemName,
      unitOfMeasure: part.unitOfMeasure,
      quantityRequired: part.quantityRequired,
      quantityReserved: part.quantityRequired,
      quantityIssued: 0,
      quantityConsumed: 0,
      quantityReturned: 0,
      unitCostReference: part.unitCostReference,
      totalCostReference: part.quantityRequired * part.unitCostReference,
      status: 'RESERVED',
    };

    wo.requiredParts.push(newPart);
    this.recalculateCosts(wo);
    wo.updatedAt = new Date().toISOString();
    this.saveState();

    return wo;
  }

  public recordPartConsumption(
    id: string,
    partRequirementId: string,
    quantityConsumed: number,
    quantityReturned: number = 0
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    const p = wo.requiredParts.find((part) => part.id === partRequirementId);
    if (!p) throw new Error(`Part requirement "${partRequirementId}" not found in Work Order.`);

    p.quantityIssued = quantityConsumed + quantityReturned;
    p.quantityConsumed = quantityConsumed;
    p.quantityReturned = quantityReturned;
    p.totalCostReference = p.quantityConsumed * p.unitCostReference;
    p.status = p.quantityConsumed >= p.quantityRequired ? 'CONSUMED' : 'PARTIALLY_ISSUED';

    this.recalculateCosts(wo);
    wo.updatedAt = new Date().toISOString();
    this.saveState();

    return wo;
  }

  // ==========================================================================
  // LABOR LOGS
  // ==========================================================================

  public addLaborLog(
    id: string,
    log: {
      technicianEmployeeId: string;
      technicianName: string;
      activityDescription: string;
      durationMinutes: number;
      hourlyRateReference?: number;
      isInternalStaff: boolean;
      notes?: string;
    }
  ): MaintenanceWorkOrder {
    const wo = this.getWorkOrderById(id);
    if (!wo) throw new Error(`Work order "${id}" not found.`);

    const rate = log.hourlyRateReference || 4500; // $45/hr in cents
    const laborCost = Math.round((log.durationMinutes / 60) * rate);

    const newLog: WorkOrderLaborLog = {
      id: `woll_${Date.now()}`,
      technicianEmployeeId: log.technicianEmployeeId,
      technicianName: log.technicianName,
      loggedAt: new Date().toISOString(),
      activityDescription: log.activityDescription,
      durationMinutes: log.durationMinutes,
      hourlyRateReference: rate,
      laborCostReference: laborCost,
      isInternalStaff: log.isInternalStaff,
      notes: log.notes,
    };

    wo.laborLogs.push(newLog);
    wo.actualDurationMinutes = wo.laborLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
    this.recalculateCosts(wo);
    wo.updatedAt = new Date().toISOString();
    this.saveState();

    return wo;
  }

  // ==========================================================================
  // COST RECALCULATION HELPER (NO Accounting Journals)
  // ==========================================================================

  private recalculateCosts(wo: MaintenanceWorkOrder) {
    const actualLabor = wo.laborLogs.reduce((acc, l) => acc + (l.laborCostReference || 0), 0);
    const actualParts = wo.requiredParts.reduce(
      (acc, p) => acc + (p.quantityConsumed * p.unitCostReference),
      0
    );
    const actualVendor = wo.costReferences.actualVendorCost || 0;
    const actualTotal = actualLabor + actualParts + actualVendor;

    wo.costReferences.actualLaborCost = actualLabor;
    wo.costReferences.actualPartsCost = actualParts;
    wo.costReferences.actualTotal = actualTotal;
    wo.costReferences.variance = actualTotal - wo.costReferences.estimatedTotal;
  }
}

export const workOrderService = new WorkOrderService();

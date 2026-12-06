/**
 * The Great Garden School OS - Facilities Inspection & Checklist Service
 * Phase 18C: Multi-tenant safety inspections, pre/post-maintenance sign-offs,
 * checklist templates, deficiency tracking, and corrective work order generation.
 */

import {
  MaintenanceInspection,
  MaintenanceChecklist,
  InspectionStatus,
  InspectionType,
  InspectionItemResponse,
} from '../../types/maintenance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import {
  SEED_MAINTENANCE_INSPECTIONS,
  SEED_MAINTENANCE_CHECKLISTS,
} from '../../db/maintenanceSeeds';
import { workOrderService } from './workOrderService';

const STORAGE_KEY_INSPECTIONS = 'tgg_maintenance_inspections_v1';
const STORAGE_KEY_CHECKLISTS = 'tgg_maintenance_checklists_v1';

export class InspectionService {
  private inspections: MaintenanceInspection[] = [];
  private checklists: MaintenanceChecklist[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedInsp = localStorage.getItem(STORAGE_KEY_INSPECTIONS);
      this.inspections = storedInsp ? JSON.parse(storedInsp) : [...SEED_MAINTENANCE_INSPECTIONS];
    } catch {
      this.inspections = [...SEED_MAINTENANCE_INSPECTIONS];
    }

    try {
      const storedCheck = localStorage.getItem(STORAGE_KEY_CHECKLISTS);
      this.checklists = storedCheck ? JSON.parse(storedCheck) : [...SEED_MAINTENANCE_CHECKLISTS];
    } catch {
      this.checklists = [...SEED_MAINTENANCE_CHECKLISTS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_INSPECTIONS, JSON.stringify(this.inspections));
      localStorage.setItem(STORAGE_KEY_CHECKLISTS, JSON.stringify(this.checklists));
    } catch {
      // Quota exceeded
    }
  }

  // ==========================================================================
  // CHECKLIST TEMPLATES
  // ==========================================================================

  public getAllChecklists(organizationId?: string): MaintenanceChecklist[] {
    if (organizationId) {
      return this.checklists.filter((c) => c.organizationId === organizationId && c.active);
    }
    return this.checklists;
  }

  public getChecklistById(id: string): MaintenanceChecklist | undefined {
    return this.checklists.find((c) => c.id === id);
  }

  // ==========================================================================
  // INSPECTIONS QUERY
  // ==========================================================================

  public getAllInspections(params?: {
    organizationId?: string;
    campusId?: string;
    inspectionType?: InspectionType;
    status?: InspectionStatus;
    overallStatus?: 'PASS' | 'PASS_WITH_REMARKS' | 'FAIL';
    assetId?: string;
    search?: string;
  }): MaintenanceInspection[] {
    let list = [...this.inspections];

    if (params?.organizationId) {
      list = list.filter((i) => i.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      list = list.filter((i) => i.campusId === params.campusId);
    }
    if (params?.inspectionType) {
      list = list.filter((i) => i.inspectionType === params.inspectionType);
    }
    if (params?.status) {
      list = list.filter((i) => i.status === params.status);
    }
    if (params?.overallStatus) {
      list = list.filter((i) => i.overallStatus === params.overallStatus);
    }
    if (params?.assetId) {
      list = list.filter((i) => i.assetId === params.assetId);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (i) =>
          i.inspectionNumber.toLowerCase().includes(q) ||
          i.checklistName.toLowerCase().includes(q) ||
          i.locationDetails.toLowerCase().includes(q) ||
          i.inspectorName.toLowerCase().includes(q) ||
          (i.assetName && i.assetName.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getInspectionById(id: string): MaintenanceInspection | undefined {
    return this.inspections.find((i) => i.id === id || i.inspectionNumber === id);
  }

  public generateInspectionNumber(): string {
    const year = new Date().getFullYear();
    const existingForYear = this.inspections.filter((i) =>
      i.inspectionNumber.startsWith(`TGG-INSP-${year}`)
    );
    const nextSeq = existingForYear.length + 1;
    return `TGG-INSP-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  // ==========================================================================
  // CREATE / SUBMIT INSPECTION
  // ==========================================================================

  public createInspection(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      inspectionType: InspectionType;
      workOrderId?: string;
      workOrderNumber?: string;
      assetId?: string;
      assetNumber?: string;
      assetName?: string;
      locationDetails: string;
      buildingName?: string;
      roomName?: string;
      inspectorEmployeeId?: string;
      inspectorName?: string;
      inspectionDate?: string;
      checklistId: string;
      checklistName?: string;
      responses: InspectionItemResponse[];
      summaryObservations: string;
      followUpWorkOrderRequired?: boolean;
    },
    session?: UserSession | null
  ): MaintenanceInspection {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const now = new Date().toISOString();
    const inspectionNumber = this.generateInspectionNumber();

    const checklist = this.getChecklistById(payload.checklistId);
    const checklistName = payload.checklistName || checklist?.name || 'Standard Inspection Checklist';

    // Calculate deficiencies
    const deficiencies = payload.responses.filter((r) => r.isDeficiency || r.result === 'FAIL');
    const defCount = deficiencies.length;

    let overallStatus: 'PASS' | 'PASS_WITH_REMARKS' | 'FAIL' = 'PASS';
    if (defCount > 0) {
      overallStatus = defCount >= 2 ? 'FAIL' : 'PASS_WITH_REMARKS';
    }

    const inspection: MaintenanceInspection = {
      id: `insp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      inspectionNumber,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      inspectionType: payload.inspectionType,
      workOrderId: payload.workOrderId,
      workOrderNumber: payload.workOrderNumber,
      assetId: payload.assetId,
      assetNumber: payload.assetNumber,
      assetName: payload.assetName,
      locationDetails: payload.locationDetails,
      buildingName: payload.buildingName,
      roomName: payload.roomName,
      inspectorEmployeeId: payload.inspectorEmployeeId || session?.userId || 'emp_insp_01',
      inspectorName: payload.inspectorName || session?.fullName || 'Safety Officer',
      inspectionDate: payload.inspectionDate || now.split('T')[0],
      checklistId: payload.checklistId,
      checklistName,
      responses: payload.responses,
      overallStatus,
      summaryObservations: payload.summaryObservations,
      deficienciesCount: defCount,
      followUpWorkOrderRequired: !!payload.followUpWorkOrderRequired || overallStatus === 'FAIL',
      status: 'SUBMITTED',
      createdAt: now,
      updatedAt: now,
    };

    // If follow-up work order is required and overall is FAIL, generate corrective work order
    if (inspection.followUpWorkOrderRequired) {
      try {
        const wo = workOrderService.createWorkOrder(
          {
            sourceType: 'INSPECTION_DEFICIENCY',
            sourceReferenceId: inspection.id,
            sourceReferenceNumber: inspection.inspectionNumber,
            organizationId: inspection.organizationId,
            campusId: inspection.campusId,
            campusName: inspection.campusName,
            locationDetails: inspection.locationDetails,
            assetId: inspection.assetId,
            assetNumber: inspection.assetNumber,
            assetName: inspection.assetName,
            title: `[Deficiency] Inspection Remediation: ${inspection.checklistName}`,
            description: `Deficiencies detected during ${inspection.inspectionType} inspection ${inspection.inspectionNumber}:\n\n${deficiencies.map((d) => `• ${d.label}: ${d.comments || d.result}`).join('\n')}\n\nInspector notes: ${inspection.summaryObservations}`,
            categoryId: 'mcat_inspection_remediation',
            categoryName: 'Safety Remediation',
            priority: overallStatus === 'FAIL' ? 'HIGH' : 'NORMAL',
          },
          session
        );

        inspection.followUpWorkOrderId = wo.id;
        inspection.followUpWorkOrderNumber = wo.workOrderNumber;
      } catch (err) {
        console.warn('Could not auto-generate remediation work order:', err);
      }
    }

    this.inspections.unshift(inspection);
    this.saveState();

    auditService.log({
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'inspector',
      actorName: session?.fullName || 'Inspector',
      actorRole: (session?.activeRole as any) || 'maintenance_staff',
      action: 'CREATE' as any,
      entityType: 'MAINTENANCE_INSPECTION' as any,
      entityId: inspection.id,
      entityName: inspection.inspectionNumber,
      changesSummary: `Completed inspection ${inspection.inspectionNumber} -> ${overallStatus} (${defCount} deficiencies)`,
      status: 'SUCCESS',
    });

    return inspection;
  }

  // ==========================================================================
  // SUPERVISOR REVIEW & CLOSE
  // ==========================================================================

  public reviewInspection(
    id: string,
    notes: string,
    session?: UserSession | null
  ): MaintenanceInspection {
    const insp = this.getInspectionById(id);
    if (!insp) throw new Error(`Inspection "${id}" not found.`);

    const now = new Date().toISOString();
    insp.status = 'REVIEWED';
    insp.reviewedByEmployeeId = session?.userId || 'emp_sup_01';
    insp.reviewedByName = session?.fullName || 'Facilities Director';
    insp.reviewedAt = now;
    insp.reviewNotes = notes;
    insp.updatedAt = now;

    this.saveState();
    return insp;
  }
}

export const inspectionService = new InspectionService();

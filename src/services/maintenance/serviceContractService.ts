/**
 * The Great Garden School OS - Maintenance Service Contract & Vendor Visit Service
 * Phase 18C: Multi-tenant maintenance service contracts, warranties,
 * vendor scheduled visits, scope compliance, and customer sign-off.
 */

import {
  MaintenanceServiceContract,
  ServiceVisit,
  ServiceContractStatus,
} from '../../types/maintenance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_MAINTENANCE_CONTRACTS,
  SEED_SERVICE_VISITS,
} from '../../db/maintenanceSeeds';

const STORAGE_KEY_CONTRACTS = 'tgg_maintenance_contracts_v1';
const STORAGE_KEY_VISITS = 'tgg_service_visits_v1';

export class ServiceContractService {
  private contracts: MaintenanceServiceContract[] = [];
  private visits: ServiceVisit[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedC = localStorage.getItem(STORAGE_KEY_CONTRACTS);
      this.contracts = storedC ? JSON.parse(storedC) : [...SEED_MAINTENANCE_CONTRACTS];
    } catch {
      this.contracts = [...SEED_MAINTENANCE_CONTRACTS];
    }

    try {
      const storedV = localStorage.getItem(STORAGE_KEY_VISITS);
      this.visits = storedV ? JSON.parse(storedV) : [...SEED_SERVICE_VISITS];
    } catch {
      this.visits = [...SEED_SERVICE_VISITS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_CONTRACTS, JSON.stringify(this.contracts));
      localStorage.setItem(STORAGE_KEY_VISITS, JSON.stringify(this.visits));
    } catch {
      // Quota exceeded
    }
  }

  // ==========================================================================
  // SERVICE CONTRACTS QUERY & CREATION
  // ==========================================================================

  public getAllContracts(params?: {
    organizationId?: string;
    campusId?: string;
    vendorId?: string;
    status?: ServiceContractStatus;
    search?: string;
  }): MaintenanceServiceContract[] {
    let list = [...this.contracts];

    if (params?.organizationId) {
      list = list.filter((c) => c.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      list = list.filter((c) => c.campusId === params.campusId);
    }
    if (params?.vendorId) {
      list = list.filter((c) => c.vendorId === params.vendorId);
    }
    if (params?.status) {
      list = list.filter((c) => c.status === params.status);
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.contractNumber.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.vendorName.toLowerCase().includes(q) ||
          c.scopeOfWork.toLowerCase().includes(q)
      );
    }

    return list;
  }

  public getContractById(id: string): MaintenanceServiceContract | undefined {
    return this.contracts.find((c) => c.id === id || c.contractNumber === id);
  }

  public generateContractNumber(): string {
    const year = new Date().getFullYear();
    const existingForYear = this.contracts.filter((c) =>
      c.contractNumber.startsWith(`TGG-SC-${year}`)
    );
    const nextSeq = existingForYear.length + 1;
    return `TGG-SC-${year}-${String(nextSeq).padStart(6, '0')}`;
  }

  public createContract(
    payload: {
      organizationId?: string;
      campusId: string;
      campusName?: string;
      vendorId: string;
      vendorName: string;
      title: string;
      scopeOfWork: string;
      category: string;
      startDate: string;
      endDate: string;
      coverageDescription: string;
      serviceFrequency: string;
      includedVisitsCount: number;
      contractValueReference?: number;
      renewalReminderDays?: number;
      notes?: string;
    },
    session?: UserSession | null
  ): MaintenanceServiceContract {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const now = new Date().toISOString();
    const contractNumber = this.generateContractNumber();

    const contract: MaintenanceServiceContract = {
      id: `sc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      contractNumber,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      vendorId: payload.vendorId,
      vendorName: payload.vendorName,
      title: payload.title.trim(),
      scopeOfWork: payload.scopeOfWork.trim(),
      category: payload.category,
      startDate: payload.startDate,
      endDate: payload.endDate,
      coverageDescription: payload.coverageDescription,
      serviceFrequency: payload.serviceFrequency,
      includedVisitsCount: payload.includedVisitsCount,
      completedVisitsCount: 0,
      contractValueReference: payload.contractValueReference || 0,
      currency: 'USD',
      renewalReminderDays: payload.renewalReminderDays || 30,
      renewalNoticeSent: false,
      status: 'ACTIVE',
      notes: payload.notes,
      createdAt: now,
      updatedAt: now,
    };

    this.contracts.unshift(contract);
    this.saveState();

    auditService.log({
      organizationId: orgId,
      campusId: payload.campusId,
      actorId: session?.userId || 'facilities',
      actorName: session?.fullName || 'Facilities Staff',
      actorRole: (session?.activeRole as any) || 'maintenance_staff',
      action: 'CREATE' as any,
      entityType: 'MAINTENANCE_SERVICE_CONTRACT' as any,
      entityId: contract.id,
      entityName: contract.contractNumber,
      changesSummary: `Registered service contract ${contract.contractNumber}: "${contract.title}" with ${contract.vendorName}`,
      status: 'SUCCESS',
    });

    return contract;
  }

  // ==========================================================================
  // SERVICE VISITS
  // ==========================================================================

  public getAllVisits(params?: {
    organizationId?: string;
    campusId?: string;
    contractId?: string;
    vendorId?: string;
    status?: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  }): ServiceVisit[] {
    let list = [...this.visits];

    if (params?.organizationId) {
      list = list.filter((v) => v.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      list = list.filter((v) => v.campusId === params.campusId);
    }
    if (params?.contractId) {
      list = list.filter((v) => v.contractId === params.contractId);
    }
    if (params?.vendorId) {
      list = list.filter((v) => v.vendorId === params.vendorId);
    }
    if (params?.status) {
      list = list.filter((v) => v.status === params.status);
    }

    return list;
  }

  public generateVisitNumber(): string {
    const year = new Date().getFullYear();
    const existing = this.visits.filter((v) => v.visitNumber.startsWith(`TGG-SV-${year}`));
    return `TGG-SV-${year}-${String(existing.length + 1).padStart(6, '0')}`;
  }

  public scheduleServiceVisit(
    payload: {
      contractId: string;
      contractNumber: string;
      vendorId: string;
      vendorName: string;
      organizationId?: string;
      campusId: string;
      campusName?: string;
      scheduledDate: string;
      scopeSummary: string;
      vendorTechnicianName?: string;
      vendorTechnicianPhone?: string;
      linkedWorkOrderId?: string;
      linkedWorkOrderNumber?: string;
    },
    session?: UserSession | null
  ): ServiceVisit {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const now = new Date().toISOString();
    const visitNumber = this.generateVisitNumber();

    const visit: ServiceVisit = {
      id: `sv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      visitNumber,
      contractId: payload.contractId,
      contractNumber: payload.contractNumber,
      vendorId: payload.vendorId,
      vendorName: payload.vendorName,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: payload.campusName || 'Main Campus',
      scheduledDate: payload.scheduledDate,
      scopeSummary: payload.scopeSummary,
      vendorTechnicianName: payload.vendorTechnicianName,
      vendorTechnicianPhone: payload.vendorTechnicianPhone,
      linkedWorkOrderId: payload.linkedWorkOrderId,
      linkedWorkOrderNumber: payload.linkedWorkOrderNumber,
      status: 'SCHEDULED',
      createdAt: now,
      updatedAt: now,
    };

    this.visits.unshift(visit);
    this.saveState();

    return visit;
  }

  public completeServiceVisit(
    id: string,
    payload: {
      actualDate?: string;
      findings: string;
      actionsTaken: string;
      partsReplacedNotes?: string;
      clientConfirmedByName?: string;
    }
  ): ServiceVisit {
    const visit = this.visits.find((v) => v.id === id);
    if (!visit) throw new Error(`Service visit "${id}" not found.`);

    const now = new Date().toISOString();
    visit.status = 'COMPLETED';
    visit.actualDate = payload.actualDate || now.split('T')[0];
    visit.findings = payload.findings;
    visit.actionsTaken = payload.actionsTaken;
    visit.partsReplacedNotes = payload.partsReplacedNotes;
    visit.clientConfirmedByName = payload.clientConfirmedByName || 'Facilities Supervisor';
    visit.clientConfirmedAt = now;
    visit.updatedAt = now;

    // Increment completed visits count on parent contract
    const contract = this.getContractById(visit.contractId);
    if (contract) {
      contract.completedVisitsCount = (contract.completedVisitsCount || 0) + 1;
      contract.updatedAt = now;
    }

    this.saveState();
    return visit;
  }
}

export const serviceContractService = new ServiceContractService();

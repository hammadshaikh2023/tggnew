/**
 * The Great Garden School OS - Delivery & Logistics Reception Service
 * Phase 19B: Vendor delivery receiving, loading bay tracking, inspection workflows,
 * and cross-referencing with Phase 18B Procurement Purchase Orders.
 */

import { DeliveryVisit, DeliveryStatus } from '../../types/frontOffice';
import { SEED_DELIVERIES } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { gateService } from './gateService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_front_office_deliveries_v1';

export class DeliveryReceptionService {
  private deliveries: DeliveryVisit[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.deliveries = JSON.parse(stored);
      } else {
        this.deliveries = [...SEED_DELIVERIES];
        this.saveToStorage();
      }
    } catch {
      this.deliveries = [...SEED_DELIVERIES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.deliveries));
    } catch {
      // ignore
    }
  }

  public generateDeliveryNumber(organizationId: string): string {
    const year = new Date().getFullYear();
    const count = this.deliveries.filter((d) => d.organizationId === organizationId).length + 1;
    return `TGG-DEL-${year}-${String(count).padStart(6, '0')}`;
  }

  public getDeliveries(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: DeliveryStatus;
      date?: string;
      searchQuery?: string;
    }
  ): DeliveryVisit[] {
    let result = this.deliveries.filter((d) => d.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((d) => d.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((d) => d.status === filters.status);
      }
      if (filters.date) {
        result = result.filter((d) => d.arrivalTime.startsWith(filters.date!));
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (d) =>
            d.deliveryNumber.toLowerCase().includes(query) ||
            d.supplierOrVendor.toLowerCase().includes(query) ||
            (d.courierCompany && d.courierCompany.toLowerCase().includes(query)) ||
            (d.trackingNumber && d.trackingNumber.toLowerCase().includes(query)) ||
            (d.poReferenceNumber && d.poReferenceNumber.toLowerCase().includes(query)) ||
            d.receivingBay.toLowerCase().includes(query)
        );
      }
    }

    return result.sort((a, b) => b.arrivalTime.localeCompare(a.arrivalTime));
  }

  public getDeliveryById(organizationId: string, id: string): DeliveryVisit | undefined {
    return this.deliveries.find((d) => d.id === id && d.organizationId === organizationId);
  }

  public recordArrival(
    data: {
      organizationId: string;
      campusId: string;
      campusName: string;
      supplierOrVendor: string;
      courierCompany?: string;
      trackingNumber?: string;
      poReferenceNumber?: string;
      goodsCategory: string;
      receivingBay: string;
      packageCount: number;
      notes?: string;
    },
    session: UserSession
  ): DeliveryVisit {
    const now = new Date().toISOString();
    const deliveryNumber = this.generateDeliveryNumber(data.organizationId);

    const newDelivery: DeliveryVisit = {
      id: `del_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      deliveryNumber,
      organizationId: data.organizationId,
      campusId: data.campusId,
      campusName: data.campusName,
      supplierOrVendor: data.supplierOrVendor,
      courierCompany: data.courierCompany,
      trackingNumber: data.trackingNumber,
      poReferenceNumber: data.poReferenceNumber,
      goodsCategory: data.goodsCategory,
      receivingBay: data.receivingBay,
      arrivalTime: now,
      receiverEmployeeId: session.userId,
      receiverEmployeeName: session.fullName || 'Receiving Staff',
      packageCount: data.packageCount,
      notes: data.notes,
      status: 'ARRIVED',
      createdAt: now,
      updatedAt: now,
    };

    this.deliveries.unshift(newDelivery);
    this.saveToStorage();

    // Log gate entry
    gateService.logGateActivity(
      {
        organizationId: data.organizationId,
        campusId: data.campusId,
        gateId: 'gate_service_04',
        gateName: 'Gate 4 — Delivery, Logistics & Service Bay',
        officerId: session.userId,
        officerName: session.fullName || 'Security Officer',
        entityType: 'DELIVERY',
        entityId: newDelivery.id,
        entityName: newDelivery.supplierOrVendor,
        direction: 'ENTRY',
        referenceNumber: newDelivery.deliveryNumber,
        notes: `Arrived at ${newDelivery.receivingBay} with ${newDelivery.packageCount} packages`,
      },
      session
    );

    auditService.logAction(
      session,
      'create',
      'front_office',
      newDelivery.id,
      `Recorded delivery arrival ${newDelivery.deliveryNumber} from ${newDelivery.supplierOrVendor}`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newDelivery;
  }

  public startInspection(id: string, session: UserSession): DeliveryVisit | null {
    const index = this.deliveries.findIndex((d) => d.id === id && d.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.deliveries[index];
    const updated: DeliveryVisit = {
      ...existing,
      status: 'INSPECTION',
      updatedAt: new Date().toISOString(),
    };

    this.deliveries[index] = updated;
    this.saveToStorage();

    return updated;
  }

  public acceptDelivery(id: string, notes: string | undefined, session: UserSession): DeliveryVisit | null {
    const index = this.deliveries.findIndex((d) => d.id === id && d.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.deliveries[index];
    const updated: DeliveryVisit = {
      ...existing,
      status: 'ACCEPTED',
      notes: notes ? (existing.notes ? `${existing.notes} | Accepted: ${notes}` : notes) : existing.notes,
      updatedAt: new Date().toISOString(),
    };

    this.deliveries[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'front_office',
      id,
      `Accepted delivery ${updated.deliveryNumber} from ${updated.supplierOrVendor}`,
      { organizationId: session.organizationId, campusId: updated.campusId }
    );

    return updated;
  }

  public rejectDelivery(id: string, reason: string, session: UserSession): DeliveryVisit | null {
    const index = this.deliveries.findIndex((d) => d.id === id && d.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.deliveries[index];
    const updated: DeliveryVisit = {
      ...existing,
      status: 'REJECTED',
      notes: existing.notes ? `${existing.notes} | REJECTED: ${reason}` : `REJECTED: ${reason}`,
      updatedAt: new Date().toISOString(),
    };

    this.deliveries[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'front_office',
      id,
      `Rejected delivery ${updated.deliveryNumber} from ${updated.supplierOrVendor}: ${reason}`,
      { organizationId: session.organizationId, campusId: updated.campusId }
    );

    return updated;
  }

  public markDeparted(id: string, session: UserSession): DeliveryVisit | null {
    const index = this.deliveries.findIndex((d) => d.id === id && d.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.deliveries[index];
    const now = new Date().toISOString();
    const updated: DeliveryVisit = {
      ...existing,
      status: 'DEPARTED',
      exitTime: now,
      updatedAt: now,
    };

    this.deliveries[index] = updated;
    this.saveToStorage();

    // Log gate exit
    gateService.logGateActivity(
      {
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        gateId: 'gate_service_04',
        gateName: 'Gate 4 — Delivery, Logistics & Service Bay',
        officerId: session.userId,
        officerName: session.fullName || 'Security Officer',
        entityType: 'DELIVERY',
        entityId: existing.id,
        entityName: existing.supplierOrVendor,
        direction: 'EXIT',
        referenceNumber: existing.deliveryNumber,
        notes: `Delivery vehicle departed campus.`,
      },
      session
    );

    return updated;
  }
}

export const deliveryReceptionService = new DeliveryReceptionService();

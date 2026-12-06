/**
 * The Great Garden School OS - Admission Cycle & Offering Service
 * Manages admission cycles, offering capacities, academic links, and controlled state transitions.
 */

import {
  AdmissionCycle,
  AdmissionCycleStatus,
  AdmissionOffering,
  AdmissionOfferingStatus,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import {
  SEED_ADMISSION_CYCLES,
  SEED_ADMISSION_OFFERINGS,
} from './admissionsSeedData';

const STORAGE_KEY_CYCLES = 'tgg_admission_cycles';
const STORAGE_KEY_OFFERINGS = 'tgg_admission_offerings';

class AdmissionCycleService {
  private cycles: AdmissionCycle[] = [];
  private offerings: AdmissionOffering[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const storedCycles = localStorage.getItem(STORAGE_KEY_CYCLES);
      this.cycles = storedCycles ? JSON.parse(storedCycles) : [...SEED_ADMISSION_CYCLES];

      const storedOfferings = localStorage.getItem(STORAGE_KEY_OFFERINGS);
      this.offerings = storedOfferings ? JSON.parse(storedOfferings) : [...SEED_ADMISSION_OFFERINGS];
    } catch {
      this.cycles = [...SEED_ADMISSION_CYCLES];
      this.offerings = [...SEED_ADMISSION_OFFERINGS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CYCLES, JSON.stringify(this.cycles));
      localStorage.setItem(STORAGE_KEY_OFFERINGS, JSON.stringify(this.offerings));
    } catch (e) {
      console.warn('Failed to persist admission cycles/offerings to localStorage', e);
    }
  }

  // ==========================================================================
  // ADMISSION CYCLES
  // ==========================================================================

  public getCycles(params?: {
    organizationId?: string;
    campusId?: string;
    status?: AdmissionCycleStatus;
  }): AdmissionCycle[] {
    let result = [...this.cycles];

    if (params?.organizationId) {
      result = result.filter((c) => c.organizationId === params.organizationId);
    }

    if (params?.campusId) {
      result = result.filter((c) => {
        if (c.campusScope === 'all') return true;
        return c.campusIds?.includes(params.campusId!);
      });
    }

    if (params?.status) {
      result = result.filter((c) => c.status === params.status);
    }

    return result;
  }

  public getCycleById(id: string): AdmissionCycle | undefined {
    return this.cycles.find((c) => c.id === id);
  }

  public getActiveCycle(campusId?: string): AdmissionCycle | undefined {
    return this.cycles.find((c) => {
      if (c.status !== 'OPEN' || !c.active) return false;
      if (!campusId || c.campusScope === 'all') return true;
      return c.campusIds?.includes(campusId);
    });
  }

  public createCycle(
    payload: Omit<AdmissionCycle, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): AdmissionCycle {
    const now = new Date().toISOString();
    const newCycle: AdmissionCycle = {
      ...payload,
      id: `cycle_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    this.cycles.unshift(newCycle);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_CYCLE_CREATED' as any,
      'AdmissionCycle' as any,
      newCycle.id,
      newCycle.name,
      newCycle,
      null,
      `Created admission cycle ${newCycle.name} (${newCycle.code})`
    );

    return newCycle;
  }

  public updateCycleStatus(
    id: string,
    newStatus: AdmissionCycleStatus,
    session?: UserSession | null
  ): AdmissionCycle {
    const cycle = this.cycles.find((c) => c.id === id);
    if (!cycle) throw new Error(`Admission cycle ${id} not found.`);

    const oldStatus = cycle.status;

    // Validate controlled state transitions:
    // DRAFT -> CONFIGURED -> OPEN -> CLOSED -> ARCHIVED
    const allowedTransitions: Record<AdmissionCycleStatus, AdmissionCycleStatus[]> = {
      DRAFT: ['CONFIGURED', 'ARCHIVED'],
      CONFIGURED: ['OPEN', 'DRAFT', 'ARCHIVED'],
      OPEN: ['CLOSED'],
      CLOSED: ['ARCHIVED', 'OPEN'], // Can reopen closed cycle if institutional override occurs
      ARCHIVED: [],
    };

    if (!allowedTransitions[oldStatus].includes(newStatus)) {
      throw new Error(
        `Invalid cycle state transition from ${oldStatus} to ${newStatus}. Allowed next states: ${allowedTransitions[oldStatus].join(', ') || 'None'}`
      );
    }

    cycle.status = newStatus;
    cycle.active = newStatus === 'OPEN';
    cycle.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_CYCLE_STATUS_CHANGED' as any,
      'AdmissionCycle' as any,
      cycle.id,
      cycle.name,
      { status: newStatus, active: cycle.active },
      { status: oldStatus },
      `Transitioned admission cycle ${cycle.code} from ${oldStatus} to ${newStatus}`
    );

    return cycle;
  }

  // ==========================================================================
  // ADMISSION OFFERINGS
  // ==========================================================================

  public getOfferings(params?: {
    organizationId?: string;
    campusId?: string;
    admissionCycleId?: string;
    status?: AdmissionOfferingStatus;
  }): AdmissionOffering[] {
    let result = [...this.offerings];

    if (params?.organizationId) {
      result = result.filter((o) => o.organizationId === params.organizationId);
    }

    if (params?.campusId) {
      result = result.filter((o) => o.campusId === params.campusId);
    }

    if (params?.admissionCycleId) {
      result = result.filter((o) => o.admissionCycleId === params.admissionCycleId);
    }

    if (params?.status) {
      result = result.filter((o) => o.applicationStatus === params.status);
    }

    return result;
  }

  public getOfferingById(id: string): AdmissionOffering | undefined {
    return this.offerings.find((o) => o.id === id);
  }

  public createOffering(
    payload: Omit<AdmissionOffering, 'id' | 'applicationCount' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): AdmissionOffering {
    const now = new Date().toISOString();
    const newOffering: AdmissionOffering = {
      ...payload,
      id: `offering_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      applicationCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.offerings.unshift(newOffering);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_OFFERING_CREATED' as any,
      'AdmissionOffering' as any,
      newOffering.id,
      newOffering.displayName,
      newOffering,
      null,
      `Created admission offering ${newOffering.displayName} with capacity ${newOffering.applicationCapacity}`
    );

    return newOffering;
  }

  public incrementOfferingApplicationCount(offeringId: string): void {
    const offering = this.offerings.find((o) => o.id === offeringId);
    if (!offering) return;

    offering.applicationCount += 1;

    // Recalculate capacity status
    if (offering.applicationCount >= offering.applicationCapacity) {
      offering.applicationStatus = 'FULL';
    } else if (offering.applicationCount >= offering.applicationCapacity * 0.8) {
      offering.applicationStatus = 'NEAR_CAPACITY';
    }
    offering.updatedAt = new Date().toISOString();
    this.persist();
  }

  public updateOfferingCapacity(
    id: string,
    newCapacity: number,
    session?: UserSession | null
  ): AdmissionOffering {
    const offering = this.offerings.find((o) => o.id === id);
    if (!offering) throw new Error(`Offering ${id} not found.`);

    const oldCap = offering.applicationCapacity;
    offering.applicationCapacity = newCapacity;

    if (offering.applicationCount >= newCapacity) {
      offering.applicationStatus = 'FULL';
    } else if (offering.applicationCount >= newCapacity * 0.8) {
      offering.applicationStatus = 'NEAR_CAPACITY';
    } else if (offering.applicationStatus === 'FULL' || offering.applicationStatus === 'NEAR_CAPACITY') {
      offering.applicationStatus = 'OPEN';
    }

    offering.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Admin'),
      'ADMISSION_OFFERING_CAPACITY_UPDATED' as any,
      'AdmissionOffering' as any,
      offering.id,
      offering.displayName,
      { capacity: newCapacity, status: offering.applicationStatus },
      { capacity: oldCap },
      `Adjusted capacity for ${offering.displayName} from ${oldCap} to ${newCapacity}`
    );

    return offering;
  }
}

export const admissionCycleService = new AdmissionCycleService();

/**
 * The Great Garden School OS - Multi-Campus SaaS Service
 */

import { Campus } from '../../types/tenant';
import { SEED_SAAS_CAMPUSES } from '../../db/saas-seeds';
import { schoolService } from './schoolService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

class CampusService {
  private campuses: Campus[] = [...SEED_SAAS_CAMPUSES];
  private listeners: Array<(campuses: Campus[]) => void> = [];

  public getAll(): Campus[] {
    return this.campuses;
  }

  public getBySchool(schoolId: string): Campus[] {
    return this.campuses.filter((c) => c.organizationId === schoolId);
  }

  public getById(campusId: string): Campus | undefined {
    return this.campuses.find((c) => c.id === campusId);
  }

  public create(payload: {
    organizationId: string;
    code: string;
    name: string;
    shortName: string;
    isMainCampus?: boolean;
    address: string;
    city: string;
    state: string;
    country: string;
    phone: string;
    email: string;
    principalName: string;
    capacity: number;
    currentEnrollment?: number;
  }, actor?: UserSession | null): Campus {
    const newCampus: Campus = {
      id: `campus_${payload.code.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`,
      organizationId: payload.organizationId,
      code: payload.code.toUpperCase(),
      name: payload.name,
      shortName: payload.shortName,
      isMainCampus: payload.isMainCampus ?? false,
      address: payload.address,
      city: payload.city,
      state: payload.state,
      country: payload.country,
      phone: payload.phone,
      email: payload.email,
      principalName: payload.principalName,
      activeAcademicYearId: 'ay_2026_2027',
      status: 'active',
      capacity: payload.capacity,
      currentEnrollment: payload.currentEnrollment || 0,
    };

    this.campuses = [newCampus, ...this.campuses];

    // Update school's campus count
    const schoolCampuses = this.getBySchool(payload.organizationId);
    schoolService.update(payload.organizationId, {
      campusCount: schoolCampuses.length,
    });

    this.notify();

    if (actor) {
      auditService.log({
        organizationId: payload.organizationId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'CAMPUS_CREATED' as any,
        entityType: 'Campus',
        entityId: newCampus.id,
        entityName: newCampus.name,
        previousState: null,
        newState: newCampus,
        changesSummary: `New campus ${newCampus.name} (${newCampus.code}) registered for school ${payload.organizationId}.`,
        status: 'SUCCESS',
      });
    }

    return newCampus;
  }

  public update(id: string, updates: Partial<Campus>, actor?: UserSession | null): Campus | null {
    const idx = this.campuses.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const previous = this.campuses[idx];
    const updated: Campus = {
      ...previous,
      ...updates,
    };

    this.campuses[idx] = updated;
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: updated.organizationId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'CAMPUS_UPDATED' as any,
        entityType: 'Campus',
        entityId: updated.id,
        entityName: updated.name,
        previousState: previous,
        newState: updated,
        changesSummary: `Updated campus ${updated.name} details.`,
        status: 'SUCCESS',
      });
    }

    return updated;
  }

  public subscribe(listener: (campuses: Campus[]) => void): () => void {
    this.listeners.push(listener);
    listener(this.campuses);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l(this.campuses));
  }
}

export const campusService = new CampusService();

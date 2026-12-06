/**
 * The Great Garden School OS - SaaS Multi-Tenant School Management Service
 * Full CRUD & Lifecycle: Create, View, Edit, Activate, Suspend, Archive, Restore.
 */

import { SchoolRecord, SchoolStatus, SubscriptionTier } from '../../types/saas';
import { SEED_SCHOOLS, SEED_PLANS } from '../../db/saas-seeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

class SchoolService {
  private schools: SchoolRecord[] = [...SEED_SCHOOLS];
  private listeners: Array<(schools: SchoolRecord[]) => void> = [];

  public getAll(): SchoolRecord[] {
    return this.schools;
  }

  public getById(id: string): SchoolRecord | undefined {
    return this.schools.find((s) => s.id === id);
  }

  public getByStatus(status: SchoolStatus): SchoolRecord[] {
    return this.schools.filter((s) => s.status === status);
  }

  public getMetrics() {
    const total = this.schools.length;
    const active = this.schools.filter((s) => s.status === 'active').length;
    const trial = this.schools.filter((s) => s.status === 'trial').length;
    const pending = this.schools.filter((s) => s.status === 'pending').length;
    const suspended = this.schools.filter((s) => s.status === 'suspended').length;
    const expired = this.schools.filter((s) => s.status === 'expired').length;
    const archived = this.schools.filter((s) => s.status === 'archived').length;

    const totalStudents = this.schools.reduce((acc, s) => acc + s.totalStudents, 0);
    const totalTeachers = this.schools.reduce((acc, s) => acc + s.totalTeachers, 0);
    const totalStaff = this.schools.reduce((acc, s) => acc + s.totalStaff, 0);
    const totalCampuses = this.schools.reduce((acc, s) => acc + s.campusCount, 0);
    const totalStorageGb = this.schools.reduce((acc, s) => acc + s.storageUsedGb, 0);

    return {
      total,
      active,
      trial,
      pending,
      suspended,
      expired,
      archived,
      totalStudents,
      totalTeachers,
      totalStaff,
      totalUsers: totalStudents + totalTeachers + totalStaff,
      totalCampuses,
      totalStorageGb: Math.round(totalStorageGb * 10) / 10,
    };
  }

  public create(payload: {
    name: string;
    legalName: string;
    code: string;
    contactPerson: string;
    email: string;
    phone: string;
    country: string;
    city: string;
    address: string;
    timezone: string;
    currency: string;
    academicYear: string;
    subscriptionTier: SubscriptionTier;
    primaryColor?: string;
    accentColor?: string;
    domain?: string;
    logoUrl?: string;
  }, actor?: UserSession | null): SchoolRecord {
    const plan = SEED_PLANS.find((p) => p.tier === payload.subscriptionTier) || SEED_PLANS[0];
    const newId = `org_${payload.code.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;

    const newSchool: SchoolRecord = {
      id: newId,
      code: payload.code.toUpperCase(),
      name: payload.name,
      legalName: payload.legalName || payload.name,
      logoUrl: payload.logoUrl || '/assets/tgg-crest.svg',
      contactPerson: payload.contactPerson,
      email: payload.email,
      phone: payload.phone,
      country: payload.country,
      city: payload.city,
      address: payload.address,
      timezone: payload.timezone || 'UTC',
      currency: payload.currency || 'USD',
      academicYear: payload.academicYear || '2026-2027',
      branding: {
        primaryColor: payload.primaryColor || '#059669',
        accentColor: payload.accentColor || '#10b981',
        domain: payload.domain,
      },
      subscriptionPlanId: plan.id,
      subscriptionPlanName: plan.name,
      subscriptionTier: payload.subscriptionTier,
      subscriptionStatus: 'active',
      status: 'active',
      campusCount: 1,
      totalStudents: 0,
      totalTeachers: 0,
      totalStaff: 0,
      storageUsedGb: 0.1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.schools = [newSchool, ...this.schools];
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: newSchool.id,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'TENANT_ONBOARDED',
        entityType: 'School',
        entityId: newSchool.id,
        entityName: newSchool.name,
        previousState: null,
        newState: newSchool,
        changesSummary: `New school tenant ${newSchool.name} (${newSchool.code}) created on ${plan.name} plan.`,
        status: 'SUCCESS',
      });
    }

    return newSchool;
  }

  public update(id: string, updates: Partial<SchoolRecord>, actor?: UserSession | null): SchoolRecord | null {
    const existingIndex = this.schools.findIndex((s) => s.id === id);
    if (existingIndex === -1) return null;

    const previous = this.schools[existingIndex];
    const updated: SchoolRecord = {
      ...previous,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.schools[existingIndex] = updated;
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: updated.id,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'TENANT_UPDATED',
        entityType: 'School',
        entityId: updated.id,
        entityName: updated.name,
        previousState: previous,
        newState: updated,
        changesSummary: `Updated profile details for school tenant ${updated.name}.`,
        status: 'SUCCESS',
      });
    }

    return updated;
  }

  public setStatus(id: string, status: SchoolStatus, reason?: string, actor?: UserSession | null): SchoolRecord | null {
    const existing = this.getById(id);
    if (!existing) return null;

    const previousStatus = existing.status;
    const updated = this.update(id, { status }, actor);

    if (actor && updated) {
      auditService.log({
        organizationId: updated.id,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: `TENANT_${status.toUpperCase()}` as any,
        entityType: 'School',
        entityId: updated.id,
        entityName: updated.name,
        previousState: { status: previousStatus },
        newState: { status },
        changesSummary: `School tenant ${updated.name} status transitioned from ${previousStatus} to ${status}. ${reason ? `Reason: ${reason}` : ''}`,
        status: 'SUCCESS',
      });
    }

    return updated;
  }

  public subscribe(listener: (schools: SchoolRecord[]) => void): () => void {
    this.listeners.push(listener);
    listener(this.schools);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l(this.schools));
  }
}

export const schoolService = new SchoolService();

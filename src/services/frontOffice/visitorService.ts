/**
 * The Great Garden School OS - Visitor Service
 * Phase 19B: Visitor Master, directory, identification verification,
 * identity linking, and visitor profile lifecycle.
 */

import { VisitorProfile, VisitorType, IdVerificationStatus } from '../../types/frontOffice';
import { SEED_VISITOR_PROFILES } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_front_office_visitors_v1';

export class VisitorService {
  private visitors: VisitorProfile[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.visitors = JSON.parse(stored);
      } else {
        this.visitors = [...SEED_VISITOR_PROFILES];
        this.saveToStorage();
      }
    } catch {
      this.visitors = [...SEED_VISITOR_PROFILES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.visitors));
    } catch {
      // ignore quota
    }
  }

  public generateVisitorNumber(organizationId: string): string {
    const year = new Date().getFullYear();
    const count = this.visitors.filter((v) => v.organizationId === organizationId).length + 1;
    return `TGG-VST-${year}-${String(count).padStart(6, '0')}`;
  }

  public getVisitors(
    organizationId: string,
    filters?: {
      visitorType?: VisitorType;
      status?: 'ACTIVE' | 'FLAGGED' | 'INACTIVE';
      idVerificationStatus?: IdVerificationStatus;
      searchQuery?: string;
    }
  ): VisitorProfile[] {
    let result = this.visitors.filter((v) => v.organizationId === organizationId);

    if (filters) {
      if (filters.visitorType) {
        result = result.filter((v) => v.visitorType === filters.visitorType);
      }
      if (filters.status) {
        result = result.filter((v) => v.status === filters.status);
      }
      if (filters.idVerificationStatus) {
        result = result.filter((v) => v.idVerificationStatus === filters.idVerificationStatus);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (v) =>
            v.fullName.toLowerCase().includes(query) ||
            v.visitorNumber.toLowerCase().includes(query) ||
            v.phone.includes(query) ||
            (v.email && v.email.toLowerCase().includes(query)) ||
            (v.organizationOrCompany && v.organizationOrCompany.toLowerCase().includes(query)) ||
            (v.identificationRef && v.identificationRef.toLowerCase().includes(query))
        );
      }
    }

    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public getVisitorById(organizationId: string, id: string): VisitorProfile | undefined {
    return this.visitors.find((v) => v.id === id && v.organizationId === organizationId);
  }

  public createVisitor(
    data: {
      organizationId: string;
      visitorType: VisitorType;
      fullName: string;
      organizationOrCompany?: string;
      designation?: string;
      phone: string;
      email?: string;
      identificationRef?: string;
      idVerificationStatus: IdVerificationStatus;
      photoUrl?: string;
      notes?: string;
      parentProfileId?: string;
      guardianId?: string;
      employeeId?: string;
      studentId?: string;
      vendorId?: string;
    },
    session: UserSession
  ): VisitorProfile {
    const now = new Date().toISOString();
    const visitorNumber = this.generateVisitorNumber(data.organizationId);

    const newVisitor: VisitorProfile = {
      id: `vst_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      visitorNumber,
      organizationId: data.organizationId,
      visitorType: data.visitorType,
      fullName: data.fullName,
      organizationOrCompany: data.organizationOrCompany,
      designation: data.designation,
      phone: data.phone,
      email: data.email,
      identificationRef: data.identificationRef,
      idVerificationStatus: data.idVerificationStatus,
      photoUrl: data.photoUrl,
      notes: data.notes,
      status: 'ACTIVE',
      parentProfileId: data.parentProfileId,
      guardianId: data.guardianId,
      employeeId: data.employeeId,
      studentId: data.studentId,
      vendorId: data.vendorId,
      totalVisitsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.visitors.unshift(newVisitor);
    this.saveToStorage();

    auditService.logAction(
      session,
      'create',
      'visitors',
      newVisitor.id,
      `Registered visitor ${newVisitor.fullName} (${newVisitor.visitorNumber}) [${newVisitor.visitorType}]`,
      { organizationId: data.organizationId }
    );

    return newVisitor;
  }

  public updateVisitor(
    id: string,
    updates: Partial<Omit<VisitorProfile, 'id' | 'visitorNumber' | 'organizationId' | 'createdAt'>>,
    session: UserSession
  ): VisitorProfile | null {
    const index = this.visitors.findIndex((v) => v.id === id && v.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.visitors[index];
    const updated: VisitorProfile = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.visitors[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'edit',
      'visitors',
      id,
      `Updated visitor profile ${updated.fullName} (${updated.visitorNumber})`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public flagVisitor(id: string, reason: string, session: UserSession): VisitorProfile | null {
    const index = this.visitors.findIndex((v) => v.id === id && v.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.visitors[index];
    const updated: VisitorProfile = {
      ...existing,
      status: 'FLAGGED',
      notes: existing.notes ? `${existing.notes} | FLAGGED: ${reason}` : `FLAGGED: ${reason}`,
      updatedAt: new Date().toISOString(),
    };

    this.visitors[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'visitors',
      id,
      `Flagged visitor ${updated.fullName} (${updated.visitorNumber}): ${reason}`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public unflagVisitor(id: string, session: UserSession): VisitorProfile | null {
    const index = this.visitors.findIndex((v) => v.id === id && v.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.visitors[index];
    const updated: VisitorProfile = {
      ...existing,
      status: 'ACTIVE',
      updatedAt: new Date().toISOString(),
    };

    this.visitors[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'visitors',
      id,
      `Unflagged visitor ${updated.fullName} (${updated.visitorNumber}) back to ACTIVE`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public incrementVisitCount(organizationId: string, id: string): void {
    const index = this.visitors.findIndex((v) => v.id === id && v.organizationId === organizationId);
    if (index !== -1) {
      const existing = this.visitors[index];
      this.visitors[index] = {
        ...existing,
        totalVisitsCount: existing.totalVisitsCount + 1,
        lastVisitDate: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.saveToStorage();
    }
  }
}

export const visitorService = new VisitorService();

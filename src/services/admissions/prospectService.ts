/**
 * The Great Garden School OS - Prospect & Lead Intake Service
 * Manages early inquiries, tour bookings, communication touchpoints, and controlled conversion.
 */

import { Prospect, ProspectStatus } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_PROSPECTS } from './admissionsSeedData';

const STORAGE_KEY_PROSPECTS = 'tgg_admission_prospects';

class ProspectService {
  private prospects: Prospect[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY_PROSPECTS) : null;
      this.prospects = stored ? JSON.parse(stored) : [...SEED_PROSPECTS];
    } catch {
      this.prospects = [...SEED_PROSPECTS];
    }
  }

  private persist(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_PROSPECTS, JSON.stringify(this.prospects));
      }
    } catch (e) {
      console.warn('Failed to persist prospects', e);
    }
  }

  public getProspects(params?: {
    organizationId?: string;
    campusId?: string;
    admissionCycleId?: string;
    status?: ProspectStatus;
    searchQuery?: string;
  }): Prospect[] {
    let result = [...this.prospects];

    if (params?.organizationId) {
      result = result.filter((p) => p.organizationId === params.organizationId);
    }

    if (params?.campusId) {
      result = result.filter((p) => p.campusId === params.campusId);
    }

    if (params?.admissionCycleId) {
      result = result.filter((p) => p.admissionCycleId === params.admissionCycleId);
    }

    if (params?.status) {
      result = result.filter((p) => p.status === params.status);
    }

    if (params?.searchQuery) {
      const q = params.searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.childFirstName.toLowerCase().includes(q) ||
          p.childLastName.toLowerCase().includes(q) ||
          p.parentName.toLowerCase().includes(q) ||
          p.parentEmail.toLowerCase().includes(q) ||
          p.parentPhone.includes(q)
      );
    }

    return result;
  }

  public getProspectById(id: string): Prospect | undefined {
    return this.prospects.find((p) => p.id === id);
  }

  public createProspect(
    payload: Omit<Prospect, 'id' | 'createdAt' | 'updatedAt' | 'status'> & { status?: ProspectStatus },
    session?: UserSession | null
  ): Prospect {
    const now = new Date().toISOString();
    const newProspect: Prospect = {
      ...payload,
      status: payload.status || 'NEW',
      id: `prospect_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    this.prospects.unshift(newProspect);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Desk'),
      'ADMISSION_PROSPECT_CREATED' as any,
      'Prospect' as any,
      newProspect.id,
      `${newProspect.childFirstName} ${newProspect.childLastName} (Parent: ${newProspect.parentName})`,
      newProspect,
      null,
      `Logged new inquiry from ${newProspect.parentName} for ${newProspect.childFirstName} via ${newProspect.source}`
    );

    return newProspect;
  }

  public updateProspectStatus(
    id: string,
    status: ProspectStatus,
    session?: UserSession | null
  ): Prospect {
    const prospect = this.prospects.find((p) => p.id === id);
    if (!prospect) throw new Error(`Prospect ${id} not found.`);

    const oldStatus = prospect.status;
    prospect.status = status;
    prospect.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Desk'),
      'ADMISSION_PROSPECT_UPDATED' as any,
      'Prospect' as any,
      prospect.id,
      `${prospect.childFirstName} ${prospect.childLastName}`,
      { status },
      { status: oldStatus },
      `Updated prospect status to ${status}`
    );

    return prospect;
  }

  public markProspectConverted(
    id: string,
    applicantId: string,
    applicationId: string,
    session?: UserSession | null
  ): Prospect {
    const prospect = this.prospects.find((p) => p.id === id);
    if (!prospect) throw new Error(`Prospect ${id} not found.`);

    prospect.status = 'CONVERTED';
    prospect.convertedApplicantId = applicantId;
    prospect.convertedApplicationId = applicationId;
    prospect.convertedAt = new Date().toISOString();
    prospect.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Desk'),
      'ADMISSION_PROSPECT_CONVERTED' as any,
      'Prospect' as any,
      prospect.id,
      `${prospect.childFirstName} ${prospect.childLastName}`,
      { status: 'CONVERTED', applicantId, applicationId },
      null,
      `Converted prospect to Applicant ${applicantId} and Application ${applicationId}`
    );

    return prospect;
  }
}

export const prospectService = new ProspectService();

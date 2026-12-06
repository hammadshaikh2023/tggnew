/**
 * The Great Garden School OS - Admissions Campaign Management Service
 * Phase 16D: Lightweight admissions campaigns, budget tracking, and cycle/campus attribution.
 */

import { AdmissionCampaign, CampaignStatus } from '../../types/admissionsIntelligence';
import { INITIAL_CAMPAIGNS } from './admissionsPhase16dSeedData';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEY = 'tgg_admission_campaigns_v16d';

class AdmissionCampaignService {
  private campaigns: AdmissionCampaign[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.campaigns = JSON.parse(stored);
      } else {
        this.campaigns = [...INITIAL_CAMPAIGNS];
        this.persist();
      }
    } catch {
      this.campaigns = [...INITIAL_CAMPAIGNS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.campaigns));
    } catch (err) {
      console.warn('Failed to persist admission campaigns to localStorage:', err);
    }
  }

  public getCampaigns(filters?: {
    organizationId?: string;
    campusId?: string;
    admissionCycleId?: string;
    status?: CampaignStatus;
    searchQuery?: string;
  }): AdmissionCampaign[] {
    let result = [...this.campaigns];

    if (filters?.organizationId) {
      result = result.filter((c) => c.organizationId === filters.organizationId);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      result = result.filter((c) => c.campusId === filters.campusId);
    }
    if (filters?.admissionCycleId && filters.admissionCycleId !== 'all') {
      result = result.filter((c) => c.admissionCycleId === filters.admissionCycleId);
    }
    if (filters?.status) {
      result = result.filter((c) => c.status === filters.status);
    }
    if (filters?.searchQuery) {
      const q = filters.searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.medium.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getCampaignById(id: string): AdmissionCampaign | undefined {
    return this.campaigns.find((c) => c.id === id);
  }

  public createCampaign(
    payload: Omit<AdmissionCampaign, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): AdmissionCampaign {
    const newCampaign: AdmissionCampaign = {
      ...payload,
      id: `cmp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.campaigns.unshift(newCampaign);
    this.persist();

    auditService.log({
      organizationId: newCampaign.organizationId,
      campusId: newCampaign.campusId,
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'ADMISSIONS_CAMPAIGN_CREATED',
      entityType: 'AdmissionCampaign',
      entityId: newCampaign.id,
      entityName: newCampaign.name,
      changesSummary: `Created admissions campaign "${newCampaign.name}" (${newCampaign.code}) for cycle ${newCampaign.admissionCycleName}`,
      status: 'SUCCESS',
    });

    return newCampaign;
  }

  public updateCampaign(
    id: string,
    updates: Partial<Omit<AdmissionCampaign, 'id' | 'createdAt'>>,
    session: UserSession | null
  ): AdmissionCampaign {
    const index = this.campaigns.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Admissions campaign not found');

    const current = this.campaigns[index];
    const updated: AdmissionCampaign = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.campaigns[index] = updated;
    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admissions',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'ADMISSIONS_CAMPAIGN_UPDATED',
      entityType: 'AdmissionCampaign',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated admissions campaign "${updated.name}" (${updated.code})`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public updateStatus(id: string, status: CampaignStatus, session: UserSession | null): AdmissionCampaign {
    return this.updateCampaign(id, { status }, session);
  }
}

export const admissionCampaignService = new AdmissionCampaignService();

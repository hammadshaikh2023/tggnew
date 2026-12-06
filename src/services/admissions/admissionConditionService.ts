/**
 * The Great Garden School OS - Phase 16C Admission Offer Conditions Service
 * Tracks formal offer conditions (academic records, deposits, health clearance)
 * with verification and audited waiver workflows.
 */

import { AdmissionConditionItem, AdmissionConditionStatus } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEY = 'tgg_admission_conditions_v1';

const INITIAL_CONDITIONS: AdmissionConditionItem[] = [
  {
    id: 'cnd_001_ofr41',
    offerId: 'ofr_seed_001',
    applicationId: 'app_seed_001',
    type: 'PREVIOUS_TRANSCRIPT',
    description: 'Official sealed academic transcript from previous school (Grade 8)',
    isRequired: true,
    status: 'VERIFIED',
    completedAt: '2026-08-20T10:00:00Z',
    verifiedByUserId: 'usr_staff_01',
    verifiedByUserName: 'Admissions Officer Jane',
    evidenceRef: 'DOC-TR-2026-0041',
  },
  {
    id: 'cnd_002_ofr41',
    offerId: 'ofr_seed_001',
    applicationId: 'app_seed_001',
    type: 'MEDICAL_RECORD',
    description: 'Immunization history and medical clearance declaration',
    isRequired: true,
    status: 'VERIFIED',
    completedAt: '2026-08-21T14:30:00Z',
    verifiedByUserId: 'usr_nurse_01',
    verifiedByUserName: 'Health Center Officer',
    evidenceRef: 'MED-DECL-991',
  },
  {
    id: 'cnd_003_ofr41',
    offerId: 'ofr_seed_001',
    applicationId: 'app_seed_001',
    type: 'ENROLLMENT_FORM',
    description: 'Signed institutional policy, code of conduct & parent contract',
    isRequired: true,
    status: 'VERIFIED',
    completedAt: '2026-08-22T09:15:00Z',
    verifiedByUserId: 'usr_staff_01',
    verifiedByUserName: 'Admissions Officer Jane',
  },
];

export class AdmissionConditionService {
  private static instance: AdmissionConditionService;
  private conditions: AdmissionConditionItem[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AdmissionConditionService {
    if (!AdmissionConditionService.instance) {
      AdmissionConditionService.instance = new AdmissionConditionService();
    }
    return AdmissionConditionService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.conditions = stored ? JSON.parse(stored) : [...INITIAL_CONDITIONS];
    } catch {
      this.conditions = [...INITIAL_CONDITIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.conditions));
    } catch (err) {
      console.warn('Failed to save admission conditions:', err);
    }
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getConditionsForOffer(offerId: string): AdmissionConditionItem[] {
    return this.conditions.filter((c) => c.offerId === offerId);
  }

  public getConditionsForApplication(applicationId: string): AdmissionConditionItem[] {
    return this.conditions.filter((c) => c.applicationId === applicationId);
  }

  public areAllConditionsSatisfied(offerId: string): { satisfied: boolean; pendingCount: number; blockingConditions: string[] } {
    const list = this.getConditionsForOffer(offerId);
    if (list.length === 0) {
      return { satisfied: true, pendingCount: 0, blockingConditions: [] };
    }

    const pending = list.filter((c) => c.isRequired && c.status !== 'VERIFIED' && c.status !== 'WAIVED');
    return {
      satisfied: pending.length === 0,
      pendingCount: pending.length,
      blockingConditions: pending.map((c) => c.description),
    };
  }

  public addCondition(
    condition: Omit<AdmissionConditionItem, 'id'>,
    session?: UserSession | null
  ): AdmissionConditionItem {
    const newCondition: AdmissionConditionItem = {
      ...condition,
      id: `cnd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };

    this.conditions.push(newCondition);
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_staff_01',
      actorName: session?.fullName || 'Admissions Officer',
      actorEmail: session?.email || 'admissions@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'admissions_officer',
      action: 'ADMISSIONS_CONDITION_CREATED',
      entityType: 'AdmissionCondition',
      entityId: newCondition.id,
      entityName: newCondition.description,
      changesSummary: `Added condition: ${newCondition.description} for Offer ${newCondition.offerId}`,
      status: 'SUCCESS',
    });

    return newCondition;
  }

  public verifyCondition(
    conditionId: string,
    evidenceRef?: string,
    session?: UserSession | null
  ): AdmissionConditionItem {
    const idx = this.conditions.findIndex((c) => c.id === conditionId);
    if (idx === -1) {
      throw new Error(`Condition not found: ${conditionId}`);
    }

    const updated: AdmissionConditionItem = {
      ...this.conditions[idx],
      status: 'VERIFIED',
      completedAt: new Date().toISOString(),
      verifiedByUserId: session?.userId || 'usr_admin',
      verifiedByUserName: session?.fullName || 'Staff Verifier',
      evidenceRef: evidenceRef || this.conditions[idx].evidenceRef,
    };

    this.conditions[idx] = updated;
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Staff Verifier',
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'admissions_officer',
      action: 'ADMISSIONS_CONDITION_VERIFIED',
      entityType: 'AdmissionCondition',
      entityId: updated.id,
      entityName: updated.description,
      changesSummary: `Verified condition: ${updated.description}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public waiveCondition(
    conditionId: string,
    reason: string,
    session?: UserSession | null
  ): AdmissionConditionItem {
    const idx = this.conditions.findIndex((c) => c.id === conditionId);
    if (idx === -1) {
      throw new Error(`Condition not found: ${conditionId}`);
    }

    if (!reason?.trim()) {
      throw new Error('A valid justification reason is required to waive an offer condition.');
    }

    const updated: AdmissionConditionItem = {
      ...this.conditions[idx],
      status: 'WAIVED',
      waivedReason: reason.trim(),
      waivedByUserId: session?.userId || 'usr_admin',
      waivedByUserName: session?.fullName || 'Admissions Director',
      waivedAt: new Date().toISOString(),
    };

    this.conditions[idx] = updated;
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Admissions Director',
      actorEmail: session?.email || 'director@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ADMISSIONS_CONDITION_WAIVED',
      entityType: 'AdmissionCondition',
      entityId: updated.id,
      entityName: updated.description,
      changesSummary: `Waived condition '${updated.description}'. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public initializeDefaultConditionsForOffer(
    offerId: string,
    applicationId: string,
    offerConditions: string[]
  ): AdmissionConditionItem[] {
    const existing = this.getConditionsForOffer(offerId);
    if (existing.length > 0) return existing;

    const created: AdmissionConditionItem[] = [];

    const defaultItems = offerConditions && offerConditions.length > 0
      ? offerConditions
      : [
          'Proof of Prior School Grade Progression & Official Transcript',
          'Medical Clearance & Immunization Record',
          'Signed Student Code of Conduct Agreement',
          'Admission Fee Deposit Receipt',
        ];

    defaultItems.forEach((desc, idx) => {
      let type: AdmissionConditionItem['type'] = 'ADMINISTRATIVE';
      if (desc.toLowerCase().includes('transcript') || desc.toLowerCase().includes('grade')) {
        type = 'PREVIOUS_TRANSCRIPT';
      } else if (desc.toLowerCase().includes('medical') || desc.toLowerCase().includes('immuniz')) {
        type = 'MEDICAL_RECORD';
      } else if (desc.toLowerCase().includes('fee') || desc.toLowerCase().includes('deposit')) {
        type = 'FEE_DEPOSIT';
      } else if (desc.toLowerCase().includes('agreement') || desc.toLowerCase().includes('form')) {
        type = 'ENROLLMENT_FORM';
      }

      const item: AdmissionConditionItem = {
        id: `cnd_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 4)}`,
        offerId,
        applicationId,
        type,
        description: desc,
        isRequired: true,
        status: 'PENDING',
      };
      this.conditions.push(item);
      created.push(item);
    });

    this.persist();
    return created;
  }
}

export const admissionConditionService = AdmissionConditionService.getInstance();

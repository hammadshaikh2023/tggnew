/**
 * The Great Garden School OS - Phase 16C Guardian Identity Resolution Service
 * Matches applicant guardians against authoritative parent records in parentService,
 * consolidating households and avoiding duplicate guardian accounts.
 */

import {
  Applicant,
  GuardianMatchCandidate,
  GuardianIdentityResolutionResult,
  GuardianResolutionAction,
  StudentMatchConfidence,
} from '../../types/admissions';
import { parentService } from '../parents/parentService';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const GUARDIAN_RESOLUTIONS_KEY = 'tgg_guardian_identity_resolutions_v1';

export class GuardianIdentityResolutionService {
  private static instance: GuardianIdentityResolutionService;
  // Keyed by `${applicationId}_guardian_${index}`
  private resolutions: Record<string, GuardianIdentityResolutionResult> = {};
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): GuardianIdentityResolutionService {
    if (!GuardianIdentityResolutionService.instance) {
      GuardianIdentityResolutionService.instance = new GuardianIdentityResolutionService();
    }
    return GuardianIdentityResolutionService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(GUARDIAN_RESOLUTIONS_KEY);
      this.resolutions = stored ? JSON.parse(stored) : {
        appl_001_guardian_0: {
          applicantId: 'app_001',
          guardianIndex: 0,
          action: 'CREATE_NEW',
          confidence: 'NO_MATCH',
          resolutionNotes: 'New guardian profile verified against school household records.',
          resolvedByUserId: 'usr_staff_01',
          resolvedByUserName: 'Admissions Officer Jane',
          resolvedAt: '2026-09-12T14:05:00Z',
        },
      };
    } catch {
      this.resolutions = {
        appl_001_guardian_0: {
          applicantId: 'app_001',
          guardianIndex: 0,
          action: 'CREATE_NEW',
          confidence: 'NO_MATCH',
          resolutionNotes: 'New guardian profile verified against school household records.',
          resolvedByUserId: 'usr_staff_01',
          resolvedByUserName: 'Admissions Officer Jane',
          resolvedAt: '2026-09-12T14:05:00Z',
        },
      };
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(GUARDIAN_RESOLUTIONS_KEY, JSON.stringify(this.resolutions));
    } catch (err) {
      console.warn('Failed to persist guardian identity resolutions:', err);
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

  /**
   * Search authoritative parents for candidates matching an applicant's guardian details.
   */
  public findPotentialGuardianMatches(
    guardianName: string,
    guardianEmail?: string,
    guardianPhone?: string,
    nationalId?: string
  ): GuardianMatchCandidate[] {
    const parentResponse = parentService.getParents({ page: 1, pageSize: 1000 });
    const allParents = parentResponse.data || [];
    const candidates: GuardianMatchCandidate[] = [];

    const normName = (guardianName || '').toLowerCase().trim();
    const normEmail = (guardianEmail || '').toLowerCase().trim();
    const normPhone = (guardianPhone || '').replace(/\D/g, '');
    const normNatId = (nationalId || '').toLowerCase().trim();

    allParents.forEach((parent) => {
      let score = 0;
      const matchedFields: string[] = [];

      const pName = (parent.fullName || `${parent.firstName} ${parent.lastName}`).toLowerCase().trim();
      const pEmail = (parent.email || '').toLowerCase().trim();
      const pPhone = (parent.phone || '').replace(/\D/g, '');
      const pAltPhone = (parent.alternatePhone || '').replace(/\D/g, '');
      const pNatId = (parent.nationalId || '').toLowerCase().trim();

      // National ID Match
      if (normNatId && pNatId && normNatId === pNatId) {
        score += 50;
        matchedFields.push('National ID');
      }

      // Email Match
      if (normEmail && pEmail && normEmail === pEmail) {
        score += 45;
        matchedFields.push('Email Address');
      }

      // Phone Match
      if (normPhone && pPhone && (normPhone === pPhone || normPhone.slice(-7) === pPhone.slice(-7))) {
        score += 40;
        matchedFields.push('Primary Phone');
      } else if (normPhone && pAltPhone && (normPhone === pAltPhone || normPhone.slice(-7) === pAltPhone.slice(-7))) {
        score += 30;
        matchedFields.push('Alternate Phone');
      }

      // Name Match
      if (normName && pName && normName === pName) {
        score += 25;
        matchedFields.push('Full Name');
      } else if (normName && pName && (normName.includes(parent.lastName.toLowerCase()) || parent.lastName.toLowerCase().includes(normName))) {
        score += 10;
        matchedFields.push('Last Name');
      }

      if (score >= 30) {
        let confidence: StudentMatchConfidence = 'POSSIBLE_MATCH';
        if (score >= 80) confidence = 'EXACT_MATCH';
        else if (score >= 55) confidence = 'LIKELY_MATCH';

        const childrenNames = parent.relationships?.map((r) => r.student?.fullName || r.studentId) || [];

        candidates.push({
          guardianId: parent.id,
          fullName: parent.fullName,
          relationship: parent.primaryRelationship,
          email: parent.email,
          phone: parent.phone,
          nationalId: parent.nationalId,
          matchedFields,
          existingChildCount: parent.relationships?.length || 0,
          existingChildrenNames: childrenNames,
          confidence,
          score: Math.min(100, score),
        });
      }
    });

    return candidates.sort((a, b) => b.score - a.score);
  }

  public getResolution(applicationId: string, guardianIndex: number = 0): GuardianIdentityResolutionResult | undefined {
    return this.resolutions[`${applicationId}_guardian_${guardianIndex}`];
  }

  public recordResolution(
    applicationId: string,
    applicantId: string,
    guardianIndex: number,
    action: GuardianResolutionAction,
    matchedGuardianId?: string,
    resolutionNotes?: string,
    session?: UserSession | null
  ): GuardianIdentityResolutionResult {
    let matchedGuardianName: string | undefined;
    let confidence: StudentMatchConfidence = 'NO_MATCH';

    if (matchedGuardianId) {
      const parent = parentService.getParentById(matchedGuardianId);
      if (parent) {
        matchedGuardianName = parent.fullName;
        confidence = 'EXACT_MATCH';
      }
    }

    const result: GuardianIdentityResolutionResult = {
      applicantId,
      guardianIndex,
      action,
      matchedGuardianId,
      matchedGuardianName,
      confidence,
      resolutionNotes,
      resolvedByUserId: session?.userId || 'usr_admin',
      resolvedByUserName: session?.fullName || 'Admissions Administrator',
      resolvedAt: new Date().toISOString(),
    };

    this.resolutions[`${applicationId}_guardian_${guardianIndex}`] = result;
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'admissions_officer',
      action: 'GUARDIAN_IDENTITY_RESOLVED',
      entityType: 'AdmissionApplication',
      entityId: applicationId,
      entityName: `Applicant ID: ${applicantId} Guardian #${guardianIndex + 1}`,
      changesSummary: `Resolved guardian identity: ${action} ${matchedGuardianName ? `(Linked to: ${matchedGuardianName})` : '(New Guardian Confirmed)'}`,
      status: 'SUCCESS',
    });

    return result;
  }
}

export const guardianIdentityResolutionService = GuardianIdentityResolutionService.getInstance();

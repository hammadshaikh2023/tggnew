/**
 * The Great Garden School OS - Admissions Duplicate Detection Engine
 * Deterministic, rule-driven duplicate detection across applicants and households.
 * Categorizes matches into EXACT, LIKELY, POSSIBLE, or NO_MATCH without destructive auto-merges.
 */

import {
  Applicant,
  DuplicateCheckResult,
  DuplicateMatchConfidence,
  DuplicateMatchDetail,
  DuplicateResolution,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY_RESOLUTIONS = 'tgg_admission_duplicate_resolutions';

class AdmissionDuplicateService {
  private resolutions: DuplicateResolution[] = [];

  constructor() {
    this.loadResolutions();
  }

  private loadResolutions(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_RESOLUTIONS);
      this.resolutions = stored ? JSON.parse(stored) : [];
    } catch {
      this.resolutions = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_RESOLUTIONS, JSON.stringify(this.resolutions));
    } catch (e) {
      console.warn('Failed to persist duplicate resolutions', e);
    }
  }

  /**
   * Evaluates candidate applicant parameters against all existing applicants.
   */
  public evaluateCandidate(
    candidate: {
      applicantId?: string;
      firstName: string;
      lastName: string;
      dateOfBirth?: string;
      guardianPhone?: string;
      guardianEmail?: string;
      previousSchool?: string;
    },
    allApplicants: Applicant[]
  ): DuplicateCheckResult {
    const candidateFullName = `${candidate.firstName} ${candidate.lastName}`.trim().toLowerCase();
    const candidateDob = candidate.dateOfBirth?.trim();
    const candidatePhone = this.normalizePhone(candidate.guardianPhone);
    const candidateEmail = candidate.guardianEmail?.trim().toLowerCase();

    const matches: DuplicateMatchDetail[] = [];

    for (const app of allApplicants) {
      if (candidate.applicantId && app.id === candidate.applicantId) {
        continue;
      }

      const matchReasons: string[] = [];
      const appFullName = app.fullName.trim().toLowerCase();
      const nameScore = this.calculateNameSimilarity(candidateFullName, appFullName);
      const dobMatched = Boolean(candidateDob && app.dateOfBirth === candidateDob);

      let phoneMatched = false;
      let emailMatched = false;
      let guardianPhoneMatch: string | undefined;
      let guardianEmailMatch: string | undefined;

      for (const g of app.guardians) {
        if (candidatePhone && this.normalizePhone(g.phone) === candidatePhone) {
          phoneMatched = true;
          guardianPhoneMatch = g.phone;
        }
        if (candidateEmail && g.email.trim().toLowerCase() === candidateEmail) {
          emailMatched = true;
          guardianEmailMatch = g.email;
        }
      }

      if (dobMatched) matchReasons.push(`Identical Date of Birth (${candidateDob})`);
      if (phoneMatched) matchReasons.push(`Guardian Phone Match (${guardianPhoneMatch})`);
      if (emailMatched) matchReasons.push(`Guardian Email Match (${guardianEmailMatch})`);
      if (nameScore >= 95) matchReasons.push(`Identical/Exact Name Match (${Math.round(nameScore)}%)`);
      else if (nameScore >= 75) matchReasons.push(`High Name Similarity (${Math.round(nameScore)}%)`);

      if (candidate.previousSchool && app.previousSchool && candidate.previousSchool.toLowerCase() === app.previousSchool.toLowerCase()) {
        matchReasons.push(`Same Previous School (${app.previousSchool})`);
      }

      let confidence: DuplicateMatchConfidence = 'NO_MATCH';

      if ((nameScore >= 90 && dobMatched) || (nameScore >= 90 && phoneMatched)) {
        confidence = 'EXACT_MATCH';
      } else if (nameScore >= 75 && (dobMatched || phoneMatched || emailMatched)) {
        confidence = 'LIKELY_MATCH';
      } else if (phoneMatched || emailMatched || nameScore >= 80) {
        confidence = 'POSSIBLE_MATCH';
      }

      if (confidence !== 'NO_MATCH') {
        matches.push({
          matchedApplicantId: app.id,
          matchedApplicantNumber: app.applicantNumber,
          matchedApplicantName: app.fullName,
          matchedDateOfBirth: app.dateOfBirth,
          matchedCampusName: app.campusName,
          matchedCycleName: app.admissionCycleId,
          guardianPhoneMatch,
          guardianEmailMatch,
          nameScore,
          dobMatched,
          phoneMatched,
          emailMatched,
          confidence,
          matchReasons,
        });
      }
    }

    // Sort highest confidence first
    const confidenceOrder: Record<DuplicateMatchConfidence, number> = {
      EXACT_MATCH: 3,
      LIKELY_MATCH: 2,
      POSSIBLE_MATCH: 1,
      NO_MATCH: 0,
    };

    matches.sort((a, b) => confidenceOrder[b.confidence] - confidenceOrder[a.confidence]);

    const highestConfidence = matches.length > 0 ? matches[0].confidence : 'NO_MATCH';

    return {
      candidateApplicantId: candidate.applicantId,
      candidateName: `${candidate.firstName} ${candidate.lastName}`.trim(),
      confidence: highestConfidence,
      matches,
      evaluatedAt: new Date().toISOString(),
    };
  }

  /**
   * Records a formal staff duplicate resolution.
   */
  public recordResolution(
    resolution: Omit<DuplicateResolution, 'id' | 'resolvedAt'>,
    session?: UserSession | null
  ): DuplicateResolution {
    const newRes: DuplicateResolution = {
      ...resolution,
      id: `dupres_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      resolvedAt: new Date().toISOString(),
    };

    this.resolutions.unshift(newRes);
    this.persist();

    auditService.log(
      getAuditSession(session, resolution.resolvedByUserName, resolution.resolvedByUserId),
      'ADMISSION_DUPLICATE_RESOLVED' as any,
      'Applicant' as any,
      resolution.applicantId,
      `Duplicate Resolution: ${resolution.action}`,
      newRes,
      null,
      `Resolved duplicate check: ${resolution.action} - ${resolution.resolutionNotes}`
    );

    return newRes;
  }

  public getResolutionsForApplicant(applicantId: string): DuplicateResolution[] {
    return this.resolutions.filter((r) => r.applicantId === applicantId);
  }

  // --- Helper normalization & string similarity ---
  private normalizePhone(phone?: string): string {
    if (!phone) return '';
    return phone.replace(/\D/g, '').slice(-10); // Last 10 digits
  }

  private calculateNameSimilarity(s1: string, s2: string): number {
    if (s1 === s2) return 100;
    if (!s1 || !s2) return 0;

    const longer = s1.length > s2.length ? s1 : s2;
    const shorter = s1.length > s2.length ? s2 : s1;
    if (longer.length === 0) return 100;

    const editDistance = this.levenshtein(longer, shorter);
    return ((longer.length - editDistance) / longer.length) * 100;
  }

  private levenshtein(a: string, b: string): number {
    const matrix: number[][] = [];
    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1 // deletion
          );
        }
      }
    }
    return matrix[b.length][a.length];
  }
}

export const admissionDuplicateService = new AdmissionDuplicateService();

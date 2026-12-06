/**
 * The Great Garden School OS - Applicant Domain Service
 * Manages applicant profiles, households, guardians, and priority tagging.
 */

import {
  Applicant,
  ApplicantFilterParams,
  ApplicantGuardian,
  ApplicantLifecycleStatus,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { admissionsNumberingService } from './admissionsNumberingService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_APPLICANTS } from './admissionsSeedData';

const STORAGE_KEY_APPLICANTS = 'tgg_admission_applicants';

class ApplicantService {
  private applicants: Applicant[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_APPLICANTS);
      this.applicants = stored ? JSON.parse(stored) : [...SEED_APPLICANTS];
    } catch {
      this.applicants = [...SEED_APPLICANTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_APPLICANTS, JSON.stringify(this.applicants));
    } catch (e) {
      console.warn('Failed to persist applicants', e);
    }
  }

  public getApplicants(params?: ApplicantFilterParams): Applicant[] {
    let result = [...this.applicants];

    if (params?.organizationId) {
      result = result.filter((a) => a.organizationId === params.organizationId);
    }

    if (params?.campusId) {
      result = result.filter((a) => a.campusId === params.campusId);
    }

    if (params?.admissionCycleId) {
      result = result.filter((a) => a.admissionCycleId === params.admissionCycleId);
    }

    if (params?.status) {
      result = result.filter((a) => a.status === params.status);
    }

    if (params?.priorityCategory) {
      result = result.filter((a) => a.priorityCategory === params.priorityCategory);
    }

    if (params?.searchQuery) {
      const q = params.searchQuery.toLowerCase();
      result = result.filter(
        (a) =>
          a.fullName.toLowerCase().includes(q) ||
          a.applicantNumber.toLowerCase().includes(q) ||
          a.guardians.some(
            (g) =>
              g.fullName.toLowerCase().includes(q) ||
              g.phone.includes(q) ||
              g.email.toLowerCase().includes(q)
          )
      );
    }

    return result;
  }

  public getApplicantById(id: string): Applicant | undefined {
    return this.applicants.find((a) => a.id === id);
  }

  public getApplicantByNumber(applicantNumber: string): Applicant | undefined {
    return this.applicants.find((a) => a.applicantNumber === applicantNumber);
  }

  public createApplicant(
    payload: Omit<Applicant, 'id' | 'applicantNumber' | 'createdAt' | 'updatedAt' | 'fullName'>,
    session?: UserSession | null
  ): Applicant {
    const year = new Date().getFullYear().toString();
    const applicantNumber = admissionsNumberingService.generateApplicantNumber(
      payload.organizationId,
      year
    );

    const now = new Date().toISOString();
    const fullName = `${payload.firstName} ${payload.middleName ? payload.middleName + ' ' : ''}${payload.lastName}`.trim();

    const newApplicant: Applicant = {
      ...payload,
      id: `app_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      applicantNumber,
      fullName,
      activeApplicationCount: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.applicants.unshift(newApplicant);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Intake'),
      'ADMISSION_APPLICANT_CREATED' as any,
      'Applicant' as any,
      newApplicant.id,
      newApplicant.fullName,
      newApplicant,
      null,
      `Created applicant record for ${newApplicant.fullName} (${newApplicant.applicantNumber})`
    );

    return newApplicant;
  }

  public updateApplicant(
    id: string,
    updates: Partial<Applicant>,
    session?: UserSession | null
  ): Applicant {
    const applicant = this.applicants.find((a) => a.id === id);
    if (!applicant) throw new Error(`Applicant ${id} not found.`);

    const oldState = { ...applicant };

    if (updates.firstName || updates.lastName || updates.middleName) {
      const f = updates.firstName ?? applicant.firstName;
      const m = updates.middleName ?? applicant.middleName;
      const l = updates.lastName ?? applicant.lastName;
      updates.fullName = `${f} ${m ? m + ' ' : ''}${l}`.trim();
    }

    Object.assign(applicant, updates);
    applicant.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Officer'),
      'ADMISSION_APPLICANT_UPDATED' as any,
      'Applicant' as any,
      applicant.id,
      applicant.fullName,
      applicant,
      oldState,
      `Updated applicant record for ${applicant.fullName}`
    );

    return applicant;
  }

  public updateApplicantStatus(
    id: string,
    status: ApplicantLifecycleStatus,
    session?: UserSession | null
  ): Applicant {
    const applicant = this.applicants.find((a) => a.id === id);
    if (!applicant) throw new Error(`Applicant ${id} not found.`);

    const oldStatus = applicant.status;
    applicant.status = status;
    applicant.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Officer'),
      'ADMISSION_APPLICANT_STATUS_CHANGED' as any,
      'Applicant' as any,
      applicant.id,
      applicant.fullName,
      { status },
      { status: oldStatus },
      `Changed applicant status from ${oldStatus} to ${status}`
    );

    return applicant;
  }

  public addGuardian(
    applicantId: string,
    guardian: Omit<ApplicantGuardian, 'id' | 'applicantId'>,
    session?: UserSession | null
  ): ApplicantGuardian {
    const applicant = this.applicants.find((a) => a.id === applicantId);
    if (!applicant) throw new Error(`Applicant ${applicantId} not found.`);

    const newGuardian: ApplicantGuardian = {
      ...guardian,
      id: `grd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      applicantId,
    };

    if (newGuardian.isPrimary) {
      applicant.guardians.forEach((g) => (g.isPrimary = false));
      applicant.primaryGuardianId = newGuardian.id;
    }

    applicant.guardians.push(newGuardian);
    applicant.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Officer'),
      'ADMISSION_GUARDIAN_ADDED' as any,
      'Applicant' as any,
      applicant.id,
      applicant.fullName,
      newGuardian,
      null,
      `Added guardian ${newGuardian.fullName} (${newGuardian.relationship}) for applicant ${applicant.fullName}`
    );

    return newGuardian;
  }
}

export const applicantService = new ApplicantService();

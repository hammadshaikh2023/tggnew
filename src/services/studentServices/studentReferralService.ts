/**
 * The Great Garden School OS - Student Service Referral Service
 * Handles teacher and staff referrals into Student Services, workflow lifecycle, and case creation.
 */

import {
  StudentServiceReferral,
  ReferralStatus,
  ReferralUrgency,
  ReferralDestination,
} from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentServiceCaseService } from './studentServiceCaseService';
import { SEED_STUDENT_SERVICE_REFERRALS } from './studentServicesSeedData';

const REFERRALS_STORAGE_KEY = 'tgg_student_referrals_v1';

export class StudentReferralService {
  private static instance: StudentReferralService;
  private referrals: StudentServiceReferral[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentReferralService {
    if (!StudentReferralService.instance) {
      StudentReferralService.instance = new StudentReferralService();
    }
    return StudentReferralService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(REFERRALS_STORAGE_KEY);
      this.referrals = stored ? JSON.parse(stored) : [...SEED_STUDENT_SERVICE_REFERRALS];
    } catch {
      this.referrals = [...SEED_STUDENT_SERVICE_REFERRALS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(REFERRALS_STORAGE_KEY, JSON.stringify(this.referrals));
    } catch (err) {
      console.warn('Failed to persist student referrals:', err);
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

  public generateReferralNumber(year = new Date().getFullYear()): string {
    const prefix = `TGG-REF-${year}-`;
    const yearReferrals = this.referrals.filter((r) => r.referralNumber.startsWith(prefix));
    let maxSeq = 30;
    yearReferrals.forEach((r) => {
      const seq = parseInt(r.referralNumber.replace(prefix, ''), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    });
    return `${prefix}${(maxSeq + 1).toString().padStart(4, '0')}`;
  }

  public getReferrals(filter?: {
    organizationId?: string;
    campusId?: string;
    studentId?: string;
    status?: ReferralStatus;
    urgency?: ReferralUrgency;
    destinationDepartment?: ReferralDestination;
    referredByUserId?: string;
  }): StudentServiceReferral[] {
    let result = [...this.referrals];

    if (filter?.organizationId) {
      result = result.filter((r) => r.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((r) => r.campusId === filter.campusId);
    }
    if (filter?.studentId) {
      result = result.filter((r) => r.studentId === filter.studentId);
    }
    if (filter?.status) {
      result = result.filter((r) => r.status === filter.status);
    }
    if (filter?.urgency) {
      result = result.filter((r) => r.urgency === filter.urgency);
    }
    if (filter?.destinationDepartment) {
      result = result.filter((r) => r.destinationDepartment === filter.destinationDepartment);
    }
    if (filter?.referredByUserId) {
      result = result.filter((r) => r.referredByUserId === filter.referredByUserId);
    }

    return result.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }

  public getReferralById(id: string): StudentServiceReferral | undefined {
    return this.referrals.find((r) => r.id === id);
  }

  public submitReferral(
    payload: Omit<StudentServiceReferral, 'id' | 'referralNumber' | 'status' | 'submittedAt' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentServiceReferral {
    const referralNumber = this.generateReferralNumber();
    const now = new Date().toISOString();

    const referral: StudentServiceReferral = {
      ...payload,
      id: `ref_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      referralNumber,
      status: 'SUBMITTED',
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    this.referrals.unshift(referral);
    this.persist();

    auditService.log({
      organizationId: referral.organizationId,
      campusId: referral.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: referral.id,
      entityName: `${referral.referralNumber} (${referral.studentName})`,
      changesSummary: `Submitted referral #${referral.referralNumber} for ${referral.studentName} to ${referral.destinationDepartment}`,
      status: 'SUCCESS',
    });

    return referral;
  }

  public updateReferralStatus(
    id: string,
    status: ReferralStatus,
    notes?: string,
    declinedReason?: string,
    session?: UserSession | null
  ): StudentServiceReferral {
    const referral = this.getReferralById(id);
    if (!referral) throw new Error('Referral not found');

    const prev = referral.status;
    referral.status = status;
    referral.updatedAt = new Date().toISOString();
    referral.reviewedAt = new Date().toISOString();
    referral.reviewedByUserId = session?.userId;
    referral.reviewedByUserName = session?.fullName;

    if (notes) referral.notes = notes;
    if (declinedReason) referral.declinedReason = declinedReason;

    // Automatically convert to active case if accepted and no case linked
    if (status === 'ACCEPTED' && !referral.caseId) {
      const createdCase = studentServiceCaseService.createCase(
        {
          organizationId: referral.organizationId,
          campusId: referral.campusId,
          campusName: referral.campusName,
          studentId: referral.studentId,
          studentName: referral.studentName,
          admissionNumber: referral.admissionNumber,
          academicYearId: 'ay_2026_27',
          academicYearName: '2026-2027',
          gradeLevel: referral.gradeLevel,
          className: referral.className,
          sectionName: referral.sectionName,
          caseType: referral.destinationDepartment === 'DISCIPLINE_COORDINATOR' ? 'DISCIPLINE' : 'WELFARE',
          category: referral.reason,
          severity: referral.urgency === 'IMMEDIATE_SAFETY' || referral.urgency === 'URGENT' ? 'HIGH' : 'MODERATE',
          status: 'OPEN',
          openedAt: new Date().toISOString(),
          reportingSource: 'TEACHER',
          reportingStaffName: referral.referredByUserName,
          confidentialityLevel: 'RESTRICTED',
          summary: referral.specificConcerns,
          reopeningEligibility: true,
        },
        session || null
      );
      referral.caseId = createdCase.id;
    }

    this.persist();

    auditService.log({
      organizationId: referral.organizationId,
      campusId: referral.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: referral.id,
      entityName: referral.referralNumber,
      changesSummary: `Updated referral #${referral.referralNumber} status from ${prev} to ${status}`,
      status: 'SUCCESS',
    });

    return referral;
  }
}

export const studentReferralService = StudentReferralService.getInstance();

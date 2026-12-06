/**
 * The Great Garden School OS - Student Lifecycle Transition & Alumni Service (Phase 17C)
 * Multi-tenant, campus-isolated service coordinating:
 * - Active Student -> Transfer / Withdrawal Request -> Multi-Dept Clearance -> Finalization -> Alumni Foundation
 * - Internal campus relocations & Inter-school transfers
 * - Official withdrawal review, approval, clearance gating & student archiving
 * - Transfer Certificate (TC) auto-issuance on completed departure
 * - Canonical Alumni registry linkage and post-graduation tracking
 * - High-integrity metrics and data quality diagnostics
 */

import {
  StudentTransferRequest,
  StudentWithdrawalRequest,
  AlumniProfile,
  TransferRequestStatus,
  WithdrawalStatus,
  Phase17cDashboardMetrics,
} from '../../types/studentOfficialRecords';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from './studentService';
import { studentCertificateService } from './studentCertificateService';
import { studentClearanceService } from './studentClearanceService';
import { studentOfficialDocumentService } from './studentOfficialDocumentService';
import { studentIdCardService } from './studentIdCardService';
import {
  SEED_TRANSFER_REQUESTS,
  SEED_WITHDRAWAL_REQUESTS,
  SEED_ALUMNI_PROFILES,
} from '../../db/officialRecordsSeeds';

const STORAGE_KEYS = {
  TRANSFERS: 'tgg_student_transfer_requests_v1',
  WITHDRAWALS: 'tgg_student_withdrawal_requests_v1',
  ALUMNI: 'tgg_alumni_profiles_v1',
};

export class StudentLifecycleTransitionService {
  private static instance: StudentLifecycleTransitionService;
  private transfers: StudentTransferRequest[] = [];
  private withdrawals: StudentWithdrawalRequest[] = [];
  private alumni: AlumniProfile[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadState();
  }

  public static getInstance(): StudentLifecycleTransitionService {
    if (!StudentLifecycleTransitionService.instance) {
      StudentLifecycleTransitionService.instance = new StudentLifecycleTransitionService();
    }
    return StudentLifecycleTransitionService.instance;
  }

  private loadState(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const storedTransfers = localStorage.getItem(STORAGE_KEYS.TRANSFERS);
        this.transfers = storedTransfers ? JSON.parse(storedTransfers) : [...SEED_TRANSFER_REQUESTS];

        const storedWithdrawals = localStorage.getItem(STORAGE_KEYS.WITHDRAWALS);
        this.withdrawals = storedWithdrawals ? JSON.parse(storedWithdrawals) : [...SEED_WITHDRAWAL_REQUESTS];

        const storedAlumni = localStorage.getItem(STORAGE_KEYS.ALUMNI);
        this.alumni = storedAlumni ? JSON.parse(storedAlumni) : [...SEED_ALUMNI_PROFILES];
      } else {
        this.transfers = [...SEED_TRANSFER_REQUESTS];
        this.withdrawals = [...SEED_WITHDRAWAL_REQUESTS];
        this.alumni = [...SEED_ALUMNI_PROFILES];
      }
    } catch (e) {
      console.warn('Error reading from localStorage in StudentLifecycleTransitionService:', e);
      this.transfers = [...SEED_TRANSFER_REQUESTS];
      this.withdrawals = [...SEED_WITHDRAWAL_REQUESTS];
      this.alumni = [...SEED_ALUMNI_PROFILES];
    }
  }

  private persist(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEYS.TRANSFERS, JSON.stringify(this.transfers));
        localStorage.setItem(STORAGE_KEYS.WITHDRAWALS, JSON.stringify(this.withdrawals));
        localStorage.setItem(STORAGE_KEYS.ALUMNI, JSON.stringify(this.alumni));
      }
    } catch (e) {
      console.warn('Error persisting in StudentLifecycleTransitionService:', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  // ====================================================================
  // 1. TRANSFERS WORKFLOW
  // ====================================================================

  public getTransferRequests(
    filters?: {
      studentId?: string;
      status?: TransferRequestStatus | 'all';
      campusId?: string;
      search?: string;
    },
    session?: UserSession | null
  ): StudentTransferRequest[] {
    let list = [...this.transfers];

    if (filters?.studentId) {
      list = list.filter((t) => t.studentId === filters.studentId);
    }

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((t) => t.sourceCampusId === filters.campusId || t.targetCampusId === filters.campusId);
    }

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((t) => t.status === filters.status);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.studentName.toLowerCase().includes(q) ||
          t.admissionNumber.toLowerCase().includes(q) ||
          t.reason.toLowerCase().includes(q)
      );
    }

    return list;
  }

  public requestTransfer(
    payload: {
      studentId: string;
      transferType: 'internal_campus' | 'class_section' | 'external_school';
      targetCampusId?: string;
      targetCampusName?: string;
      targetClassSectionName?: string;
      destinationSchoolName?: string;
      destinationSchoolCity?: string;
      destinationSchoolCountry?: string;
      reason: string;
      effectiveDate: string;
      issueTransferCertificate?: boolean;
    },
    session?: UserSession | null
  ): StudentTransferRequest {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) throw new Error(`Student ${payload.studentId} not found.`);

    const transferId = `trf_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    // Initiate multi-department clearance automatically
    const clearance = studentClearanceService.initiateClearance(
      {
        studentId: student.id,
        requestType: 'transfer',
        requestId: transferId,
        remarks: `Clearance for ${payload.transferType} transfer. Effective: ${payload.effectiveDate}`,
      },
      session
    );

    const request: StudentTransferRequest = {
      id: transferId,
      organizationId: student.organizationId,
      sourceCampusId: student.campusId,
      sourceCampusName: student.campusName,
      targetCampusId: payload.targetCampusId,
      targetCampusName: payload.targetCampusName,
      destinationSchoolName: payload.destinationSchoolName,
      destinationSchoolCity: payload.destinationSchoolCity,
      destinationSchoolCountry: payload.destinationSchoolCountry,
      transferType: payload.transferType,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      currentClassSectionName: student.classSectionName,
      targetClassSectionName: payload.targetClassSectionName,
      reason: payload.reason,
      effectiveDate: payload.effectiveDate,
      status: 'clearance_in_progress',
      issueTransferCertificate: payload.issueTransferCertificate !== false,
      clearanceId: clearance.id,
      requestedByUserId: session?.userId || 'usr_requester',
      requestedByName: session?.fullName || 'Parent / Staff',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.transfers.unshift(request);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_requester',
      actorName: session?.fullName || 'Requester',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'TRANSFER_REQUESTED',
      entityType: 'TransferRequest',
      entityId: request.id,
      entityName: student.fullName,
      changesSummary: `Submitted ${payload.transferType} transfer request for ${student.fullName}. Destination: ${payload.destinationSchoolName || payload.targetCampusName || 'Section Reassignment'}`,
      status: 'SUCCESS',
    });

    this.persist();
    return request;
  }

  public finalizeTransfer(
    transferId: string,
    overrideClearance: boolean = false,
    session?: UserSession | null
  ): { success: boolean; transfer: StudentTransferRequest; message: string } {
    const transfer = this.transfers.find((t) => t.id === transferId);
    if (!transfer) throw new Error(`Transfer request ${transferId} not found.`);

    const student = studentService.getStudentById(transfer.studentId);
    if (!student) throw new Error(`Student ${transfer.studentId} not found.`);

    // Check clearance status
    if (transfer.clearanceId && !overrideClearance) {
      const clearance = studentClearanceService.getClearanceById(transfer.clearanceId);
      if (clearance && clearance.overallStatus !== 'cleared') {
        throw new Error(
          `Cannot finalize transfer: Multi-department clearance is "${clearance.overallStatus}". Resolve blockers or check override.`
        );
      }
    }

    let tcId: string | undefined;

    if (transfer.transferType === 'external_school') {
      if (transfer.issueTransferCertificate) {
        const cert = studentCertificateService.issueCertificate(
          {
            studentId: student.id,
            certificateType: 'transfer_certificate',
            title: 'Official School Transfer Certificate (TC)',
            signatoryName: session?.fullName || 'Dr. Evelyn Hawthorne',
            signatoryRole: 'Principal & Head of School',
            templateTheme: 'gold_crest',
            customRemarks: `Transferred to ${transfer.destinationSchoolName || 'External Institution'}. Reason: ${transfer.reason}`,
          },
          session
        );
        tcId = cert.id;
        transfer.transferCertificateId = cert.id;
      }

      // Update canonical student status to transferred
      studentService.updateStudent(
        student.id,
        {
          status: 'transferred',
          archivedReason: `Transferred to ${transfer.destinationSchoolName || 'External Institution'} on ${transfer.effectiveDate}`,
        },
        session
      );

      // Register alumni record for historical linkage
      this.createAlumniProfile({
        studentId: student.id,
        exitType: 'transferred_out',
        notes: `Transferred out to ${transfer.destinationSchoolName || 'External School'}. TC Ref: ${tcId || 'None'}`,
      }, session);

    } else if (transfer.transferType === 'internal_campus' && transfer.targetCampusId) {
      studentService.updateStudent(
        student.id,
        {
          campusId: transfer.targetCampusId,
          campusName: transfer.targetCampusName || 'Target Campus',
          classSectionName: transfer.targetClassSectionName || student.classSectionName,
        },
        session
      );
    } else if (transfer.transferType === 'class_section' && transfer.targetClassSectionName) {
      studentService.updateStudent(
        student.id,
        {
          classSectionName: transfer.targetClassSectionName,
        },
        session
      );
    }

    transfer.status = 'completed';
    transfer.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: transfer.organizationId,
      campusId: transfer.sourceCampusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'TRANSFER_COMPLETED',
      entityType: 'TransferRequest',
      entityId: transfer.id,
      entityName: student.fullName,
      changesSummary: `Finalized and executed ${transfer.transferType} transfer for ${student.fullName}. Status: completed.`,
      status: 'SUCCESS',
    });

    this.persist();
    return {
      success: true,
      transfer,
      message: `Transfer for ${student.fullName} has been successfully finalized.`,
    };
  }

  // ====================================================================
  // 2. WITHDRAWAL WORKFLOW
  // ====================================================================

  public getWithdrawalRequests(
    filters?: {
      studentId?: string;
      status?: WithdrawalStatus | 'all';
      campusId?: string;
      search?: string;
    },
    session?: UserSession | null
  ): StudentWithdrawalRequest[] {
    let list = [...this.withdrawals];

    if (filters?.studentId) {
      list = list.filter((w) => w.studentId === filters.studentId);
    }

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((w) => w.campusId === filters.campusId || !w.campusId);
    }

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((w) => w.status === filters.status);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (w) =>
          w.studentName.toLowerCase().includes(q) ||
          w.admissionNumber.toLowerCase().includes(q) ||
          w.detailedReason.toLowerCase().includes(q)
      );
    }

    return list;
  }

  public submitWithdrawalRequest(
    payload: {
      studentId: string;
      reasonCategory: StudentWithdrawalRequest['reasonCategory'];
      detailedReason: string;
      requestedBy: 'parent' | 'school';
      effectiveDate: string;
      notes?: string;
    },
    session?: UserSession | null
  ): StudentWithdrawalRequest {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) throw new Error(`Student ${payload.studentId} not found.`);

    const withdrawalId = `wth_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    // Automatically initiate multi-department clearance
    const clearance = studentClearanceService.initiateClearance(
      {
        studentId: student.id,
        requestType: 'withdrawal',
        requestId: withdrawalId,
        remarks: `Withdrawal departure clearance (${payload.reasonCategory}). Effective: ${payload.effectiveDate}`,
      },
      session
    );

    const guardian = student.guardians?.find((g) => g.isPrimary) || student.guardians?.[0];

    const record: StudentWithdrawalRequest = {
      id: withdrawalId,
      organizationId: student.organizationId,
      campusId: student.campusId,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      classSectionName: student.classSectionName,
      academicYear: student.academicYear,
      reasonCategory: payload.reasonCategory,
      detailedReason: payload.detailedReason,
      requestedBy: payload.requestedBy,
      parentId: guardian?.guardianId,
      parentName: guardian?.guardian.fullName,
      effectiveDate: payload.effectiveDate,
      status: 'clearance_in_progress',
      clearanceId: clearance.id,
      notes: payload.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.withdrawals.unshift(record);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_requester',
      actorName: session?.fullName || 'Requester',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'WITHDRAWAL_REQUESTED',
      entityType: 'WithdrawalRequest',
      entityId: record.id,
      entityName: student.fullName,
      changesSummary: `Submitted withdrawal request for ${student.fullName}. Reason: ${payload.reasonCategory} - ${payload.detailedReason}`,
      status: 'WARNING',
    });

    this.persist();
    return record;
  }

  public finalizeWithdrawal(
    withdrawalId: string,
    overrideClearance: boolean = false,
    session?: UserSession | null
  ): { success: boolean; withdrawal: StudentWithdrawalRequest; message: string } {
    const withdrawal = this.withdrawals.find((w) => w.id === withdrawalId);
    if (!withdrawal) throw new Error(`Withdrawal request ${withdrawalId} not found.`);

    const student = studentService.getStudentById(withdrawal.studentId);
    if (!student) throw new Error(`Student ${withdrawal.studentId} not found.`);

    if (withdrawal.clearanceId && !overrideClearance) {
      const clearance = studentClearanceService.getClearanceById(withdrawal.clearanceId);
      if (clearance && clearance.overallStatus !== 'cleared') {
        throw new Error(
          `Cannot finalize withdrawal: Clearance status is "${clearance.overallStatus}". All departments must be cleared or waived.`
        );
      }
    }

    // Generate formal School Leaving Certificate
    const cert = studentCertificateService.issueCertificate(
      {
        studentId: student.id,
        certificateType: 'school_leaving',
        title: 'Institutional School Leaving Certificate',
        signatoryName: session?.fullName || 'Dr. Evelyn Hawthorne',
        signatoryRole: 'Principal & Head of School',
        templateTheme: 'gold_crest',
        customRemarks: `Formal withdrawal finalized on ${withdrawal.effectiveDate}. Reason: ${withdrawal.reasonCategory}`,
      },
      session
    );

    withdrawal.transferCertificateId = cert.id;
    withdrawal.status = 'finalized';
    withdrawal.archivedAt = new Date().toISOString();
    withdrawal.updatedAt = new Date().toISOString();

    // Mark student as archived
    studentService.updateStudent(
      student.id,
      {
        status: 'archived',
        isArchived: true,
        archivedAt: new Date().toISOString(),
        archivedReason: `Formal withdrawal finalized on ${withdrawal.effectiveDate} (${withdrawal.reasonCategory})`,
      },
      session
    );

    // Create alumni linkage
    const alumni = this.createAlumniProfile(
      {
        studentId: student.id,
        exitType: 'withdrawn',
        notes: `Withdrawn on ${withdrawal.effectiveDate}. Departure reason: ${withdrawal.reasonCategory}.`,
      },
      session
    );
    withdrawal.alumniId = alumni.id;

    auditService.log({
      organizationId: withdrawal.organizationId,
      campusId: withdrawal.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'WITHDRAWAL_FINALIZED',
      entityType: 'WithdrawalRequest',
      entityId: withdrawal.id,
      entityName: student.fullName,
      changesSummary: `Finalized withdrawal for ${student.fullName}. Generated School Leaving Certificate #${cert.certificateNumber} and created Alumni Registry record.`,
      status: 'SUCCESS',
    });

    this.persist();
    return {
      success: true,
      withdrawal,
      message: `Withdrawal successfully finalized for ${student.fullName}. School Leaving Certificate generated.`,
    };
  }

  // ====================================================================
  // 3. ALUMNI FOUNDATION
  // ====================================================================

  public getAlumniProfiles(
    filters?: {
      graduationYear?: number;
      campusId?: string;
      exitType?: AlumniProfile['exitType'] | 'all';
      search?: string;
    },
    session?: UserSession | null
  ): AlumniProfile[] {
    let list = [...this.alumni];

    if (filters?.graduationYear) {
      list = list.filter((a) => a.graduationYear === filters.graduationYear);
    }

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((a) => a.campusId === filters.campusId || !a.campusId);
    }

    if (filters?.exitType && filters.exitType !== 'all') {
      list = list.filter((a) => a.exitType === filters.exitType);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (a) =>
          a.fullName.toLowerCase().includes(q) ||
          a.admissionNumber.toLowerCase().includes(q) ||
          a.graduatingClass.toLowerCase().includes(q) ||
          a.email.toLowerCase().includes(q) ||
          a.currentEmployment?.organization.toLowerCase().includes(q) ||
          a.higherEducation?.some((h) => h.institution.toLowerCase().includes(q))
      );
    }

    return list;
  }

  public getAlumniById(id: string): AlumniProfile | undefined {
    return this.alumni.find((a) => a.id === id || a.studentId === id);
  }

  public createAlumniProfile(
    payload: {
      studentId: string;
      exitType?: AlumniProfile['exitType'];
      graduationYear?: number;
      notes?: string;
    },
    session?: UserSession | null
  ): AlumniProfile {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) throw new Error(`Student ${payload.studentId} not found.`);

    const existing = this.alumni.find((a) => a.studentId === student.id);
    if (existing) {
      return existing;
    }

    const currentYear = new Date().getFullYear();
    const gradYear = payload.graduationYear || currentYear;
    const alumniId = `alm_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    const profile: AlumniProfile = {
      id: alumniId,
      organizationId: student.organizationId,
      campusId: student.campusId,
      campusName: student.campusName,
      studentId: student.id,
      admissionNumber: student.admissionNumber,
      fullName: student.fullName,
      graduatingClass: `Class of ${gradYear}`,
      graduationYear: gradYear,
      lastGradeLevel: student.gradeLevel,
      exitType: payload.exitType || (student.status === 'graduated' ? 'graduated' : 'transferred_out'),
      email: student.email || `${student.firstName.toLowerCase()}.${student.lastName.toLowerCase()}@alumni.thegreatgarden.edu`,
      phone: student.phone || '+1 (555) 000-0000',
      avatarUrl: student.avatarUrl,
      currentCity: student.city,
      currentCountry: student.country,
      directoryPrivacy: 'public',
      notes: payload.notes,
      achievements: ['Honor Roll Graduate', 'Merit Scholar'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.alumni.unshift(profile);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ALUMNI_PROFILE_CREATED',
      entityType: 'AlumniProfile',
      entityId: profile.id,
      entityName: student.fullName,
      changesSummary: `Registered student ${student.fullName} (${student.admissionNumber}) into Alumni Foundation (${profile.graduatingClass})`,
      status: 'SUCCESS',
    });

    this.persist();
    return profile;
  }

  public updateAlumniProfile(
    alumniId: string,
    updates: Partial<AlumniProfile>,
    session?: UserSession | null
  ): AlumniProfile {
    const profile = this.alumni.find((a) => a.id === alumniId);
    if (!profile) throw new Error(`Alumni profile ${alumniId} not found.`);

    Object.assign(profile, updates, { updatedAt: new Date().toISOString() });

    auditService.log({
      organizationId: profile.organizationId,
      campusId: profile.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ALUMNI_PROFILE_UPDATED',
      entityType: 'AlumniProfile',
      entityId: profile.id,
      entityName: profile.fullName,
      changesSummary: `Updated career and higher education telemetry for alumni ${profile.fullName}`,
      status: 'SUCCESS',
    });

    this.persist();
    return profile;
  }

  // ====================================================================
  // 4. METRICS & DATA QUALITY
  // ====================================================================

  public getDashboardMetrics(campusId?: string): Phase17cDashboardMetrics {
    const docs = studentOfficialDocumentService.getDocuments({ campusId });
    const certs = studentCertificateService.getCertificates({ campusId });
    const cards = studentIdCardService.getIdCards({ campusId });
    const transfers = this.getTransferRequests({ campusId });
    const withdrawals = this.getWithdrawalRequests({ campusId });
    const clearances = studentClearanceService.getClearances({ campusId });
    const alumniList = this.getAlumniProfiles({ campusId });

    const expiryInfo = studentOfficialDocumentService.getExpiringDocuments(30);

    const pendingDocs = docs.filter((d) => d.verificationStatus === 'under_review' || d.verificationStatus === 'uploaded').length;
    const verifiedDocs = docs.filter((d) => d.verificationStatus === 'verified').length;
    const complianceRate = docs.length > 0 ? Math.round((verifiedDocs / docs.length) * 100) : 100;

    return {
      totalOfficialDocuments: docs.length,
      documentsPendingVerification: pendingDocs,
      documentsExpiringIn30Days: expiryInfo.expiringSoon.length,
      documentsExpired: expiryInfo.expired.length,
      complianceRatePercentage: complianceRate,
      totalCertificatesIssued: certs.filter((c) => c.status === 'issued').length,
      certificatesRevoked: certs.filter((c) => c.status === 'revoked').length,
      activeIdCards: cards.filter((c) => c.status === 'active').length,
      idCardsReplaced: cards.filter((c) => c.status === 'replaced').length,
      pendingTransfersCount: transfers.filter((t) => t.status === 'clearance_in_progress' || t.status === 'submitted').length,
      pendingWithdrawalsCount: withdrawals.filter((w) => w.status === 'clearance_in_progress' || w.status === 'submitted').length,
      activeClearanceCount: clearances.filter((c) => c.overallStatus === 'in_progress' || c.overallStatus === 'pending').length,
      totalAlumniRegistered: alumniList.length,
    };
  }
}

export const studentLifecycleTransitionService = StudentLifecycleTransitionService.getInstance();

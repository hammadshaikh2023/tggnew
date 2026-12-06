/**
 * The Great Garden School OS - Student Pickup & Early Release Service
 * Phase 19B: Authorized pickup rosters, guardian verification, early student release
 * request approvals, gate passes, and physical departure checkout.
 */

import {
  StudentPickupAuthorization,
  StudentReleaseRequest,
  PickupAuthorizationStatus,
  ReleaseRequestStatus,
  EarlyReleaseReasonCategory,
} from '../../types/frontOffice';
import {
  SEED_PICKUP_AUTHORIZATIONS,
  SEED_RELEASE_REQUESTS,
} from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { gateService } from './gateService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_AUTH = 'tgg_front_office_pickup_auth_v1';
const STORAGE_KEY_REL = 'tgg_front_office_release_req_v1';

export class StudentPickupService {
  private authorizations: StudentPickupAuthorization[] = [];
  private releaseRequests: StudentReleaseRequest[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedAuth = localStorage.getItem(STORAGE_KEY_AUTH);
      if (storedAuth) {
        this.authorizations = JSON.parse(storedAuth);
      } else {
        this.authorizations = [...SEED_PICKUP_AUTHORIZATIONS];
        this.saveAuthToStorage();
      }

      const storedRel = localStorage.getItem(STORAGE_KEY_REL);
      if (storedRel) {
        this.releaseRequests = JSON.parse(storedRel);
      } else {
        this.releaseRequests = [...SEED_RELEASE_REQUESTS];
        this.saveRelToStorage();
      }
    } catch {
      this.authorizations = [...SEED_PICKUP_AUTHORIZATIONS];
      this.releaseRequests = [...SEED_RELEASE_REQUESTS];
    }
  }

  private saveAuthToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(this.authorizations));
    } catch {
      // ignore
    }
  }

  private saveRelToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_REL, JSON.stringify(this.releaseRequests));
    } catch {
      // ignore
    }
  }

  public generateReleaseNumber(organizationId: string): string {
    const year = new Date().getFullYear();
    const count = this.releaseRequests.filter((r) => r.organizationId === organizationId).length + 1;
    return `TGG-REL-${year}-${String(count).padStart(6, '0')}`;
  }

  // ==========================================================================
  // 1. PICKUP AUTHORIZATIONS
  // ==========================================================================

  public getAuthorizations(
    organizationId: string,
    filters?: {
      campusId?: string;
      studentId?: string;
      status?: PickupAuthorizationStatus;
      searchQuery?: string;
    }
  ): StudentPickupAuthorization[] {
    let result = this.authorizations.filter((a) => a.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((a) => a.campusId === filters.campusId);
      }
      if (filters.studentId) {
        result = result.filter((a) => a.studentId === filters.studentId);
      }
      if (filters.status) {
        result = result.filter((a) => a.status === filters.status);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (a) =>
            a.studentName.toLowerCase().includes(query) ||
            a.authorizedPersonName.toLowerCase().includes(query) ||
            a.relationship.toLowerCase().includes(query) ||
            a.phone.includes(query) ||
            a.gradeClass.toLowerCase().includes(query)
        );
      }
    }

    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public createAuthorization(
    data: {
      organizationId: string;
      campusId: string;
      studentId: string;
      studentName: string;
      gradeClass: string;
      authorizedPersonName: string;
      relationship: string;
      phone: string;
      email?: string;
      guardianId?: string;
      idVerificationRequirement: 'GOVERNMENT_ID' | 'PARENT_CONFIRMATION' | 'TRUSTED_ON_FILE';
      effectiveDate: string;
      expiryDate?: string;
      pickupTimeWindow?: string;
      notes?: string;
    },
    session: UserSession
  ): StudentPickupAuthorization {
    const now = new Date().toISOString();
    const newAuth: StudentPickupAuthorization = {
      id: `pua_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      organizationId: data.organizationId,
      campusId: data.campusId,
      studentId: data.studentId,
      studentName: data.studentName,
      gradeClass: data.gradeClass,
      authorizedPersonName: data.authorizedPersonName,
      relationship: data.relationship,
      phone: data.phone,
      email: data.email,
      guardianId: data.guardianId,
      idVerificationRequirement: data.idVerificationRequirement,
      effectiveDate: data.effectiveDate,
      expiryDate: data.expiryDate,
      pickupTimeWindow: data.pickupTimeWindow,
      notes: data.notes,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.authorizations.unshift(newAuth);
    this.saveAuthToStorage();

    auditService.logAction(
      session,
      'create',
      'student_pickups',
      newAuth.id,
      `Authorized ${newAuth.authorizedPersonName} (${newAuth.relationship}) to pick up ${newAuth.studentName} (${newAuth.gradeClass})`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newAuth;
  }

  public revokeAuthorization(id: string, reason: string, session: UserSession): StudentPickupAuthorization | null {
    const index = this.authorizations.findIndex((a) => a.id === id && a.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.authorizations[index];
    const updated: StudentPickupAuthorization = {
      ...existing,
      status: 'REVOKED',
      notes: existing.notes ? `${existing.notes} | REVOKED: ${reason}` : `REVOKED: ${reason}`,
      updatedAt: new Date().toISOString(),
    };

    this.authorizations[index] = updated;
    this.saveAuthToStorage();

    auditService.logAction(
      session,
      'manage',
      'student_pickups',
      id,
      `Revoked pickup authorization for ${updated.authorizedPersonName} for student ${updated.studentName}`,
      { organizationId: session.organizationId, campusId: updated.campusId }
    );

    return updated;
  }

  public verifyPickupEligibility(
    organizationId: string,
    studentId: string,
    personName: string,
    phone?: string
  ): {
    isAuthorized: boolean;
    authorization?: StudentPickupAuthorization;
    reason?: string;
  } {
    const records = this.authorizations.filter(
      (a) => a.organizationId === organizationId && a.studentId === studentId && a.status === 'ACTIVE'
    );

    if (records.length === 0) {
      return { isAuthorized: false, reason: 'No active pickup authorizations found for this student.' };
    }

    const matched = records.find(
      (a) =>
        a.authorizedPersonName.toLowerCase().trim() === personName.toLowerCase().trim() ||
        (phone && a.phone.replace(/\D/g, '') === phone.replace(/\D/g, ''))
    );

    if (!matched) {
      return {
        isAuthorized: false,
        reason: `Individual "${personName}" is not on the active authorized pickup roster for this student.`,
      };
    }

    // Check expiry
    if (matched.expiryDate) {
      const today = new Date().toISOString().split('T')[0];
      if (today > matched.expiryDate) {
        return {
          isAuthorized: false,
          authorization: matched,
          reason: `Pickup authorization expired on ${matched.expiryDate}.`,
        };
      }
    }

    return { isAuthorized: true, authorization: matched };
  }

  // ==========================================================================
  // 2. EARLY STUDENT RELEASES & GATE PASSES
  // ==========================================================================

  public getReleaseRequests(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: ReleaseRequestStatus;
      reasonCategory?: EarlyReleaseReasonCategory;
      date?: string;
      searchQuery?: string;
    }
  ): StudentReleaseRequest[] {
    let result = this.releaseRequests.filter((r) => r.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((r) => r.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((r) => r.status === filters.status);
      }
      if (filters.reasonCategory) {
        result = result.filter((r) => r.reasonCategory === filters.reasonCategory);
      }
      if (filters.date) {
        result = result.filter((r) => r.requestedTime.startsWith(filters.date!));
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (r) =>
            r.releaseNumber.toLowerCase().includes(query) ||
            r.studentName.toLowerCase().includes(query) ||
            r.gradeClass.toLowerCase().includes(query) ||
            r.pickupPersonName.toLowerCase().includes(query) ||
            r.requestingGuardianName.toLowerCase().includes(query) ||
            r.pickupPersonPhone.includes(query)
        );
      }
    }

    return result.sort((a, b) => b.requestedTime.localeCompare(a.requestedTime));
  }

  public getReleaseRequestById(organizationId: string, id: string): StudentReleaseRequest | undefined {
    return this.releaseRequests.find((r) => r.id === id && r.organizationId === organizationId);
  }

  public requestEarlyRelease(
    data: {
      organizationId: string;
      campusId: string;
      campusName: string;
      studentId: string;
      studentName: string;
      gradeClass: string;
      requestingGuardianId: string;
      requestingGuardianName: string;
      pickupPersonName: string;
      pickupPersonRelationship: string;
      pickupPersonPhone: string;
      requestedTime: string;
      reasonCategory: EarlyReleaseReasonCategory;
      reasonDetails?: string;
    },
    session: UserSession
  ): StudentReleaseRequest {
    const now = new Date().toISOString();
    const releaseNumber = this.generateReleaseNumber(data.organizationId);

    const tokenHash = Math.random().toString(36).substr(2, 8).toUpperCase();
    const qrToken = `TGG-REL:${releaseNumber}:${tokenHash}`;
    const qrTokenExpiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

    const newRequest: StudentReleaseRequest = {
      id: `rel_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      releaseNumber,
      organizationId: data.organizationId,
      campusId: data.campusId,
      campusName: data.campusName,
      studentId: data.studentId,
      studentName: data.studentName,
      gradeClass: data.gradeClass,
      requestingGuardianId: data.requestingGuardianId,
      requestingGuardianName: data.requestingGuardianName,
      pickupPersonName: data.pickupPersonName,
      pickupPersonRelationship: data.pickupPersonRelationship,
      pickupPersonPhone: data.pickupPersonPhone,
      pickupPersonIdVerified: false,
      requestedTime: data.requestedTime,
      reasonCategory: data.reasonCategory,
      reasonDetails: data.reasonDetails,
      status: 'REQUESTED',
      qrToken,
      qrTokenExpiresAt,
      createdAt: now,
      updatedAt: now,
    };

    this.releaseRequests.unshift(newRequest);
    this.saveRelToStorage();

    auditService.logAction(
      session,
      'create',
      'early_releases',
      newRequest.id,
      `Requested early release ${newRequest.releaseNumber} for student ${newRequest.studentName} (${newRequest.reasonCategory})`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newRequest;
  }

  public approveReleaseRequest(id: string, session: UserSession): StudentReleaseRequest | null {
    const index = this.releaseRequests.findIndex((r) => r.id === id && r.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.releaseRequests[index];
    const updated: StudentReleaseRequest = {
      ...existing,
      status: 'APPROVED',
      approvedBy: session.fullName || session.userId,
      approvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.releaseRequests[index] = updated;
    this.saveRelToStorage();

    auditService.logAction(
      session,
      'approve',
      'early_releases',
      id,
      `Approved early release ${updated.releaseNumber} for student ${updated.studentName}`,
      { organizationId: session.organizationId, campusId: updated.campusId }
    );

    return updated;
  }

  public rejectReleaseRequest(id: string, reason: string, session: UserSession): StudentReleaseRequest | null {
    const index = this.releaseRequests.findIndex((r) => r.id === id && r.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.releaseRequests[index];
    const updated: StudentReleaseRequest = {
      ...existing,
      status: 'REJECTED',
      reasonDetails: existing.reasonDetails ? `${existing.reasonDetails} | REJECTED: ${reason}` : `REJECTED: ${reason}`,
      updatedAt: new Date().toISOString(),
    };

    this.releaseRequests[index] = updated;
    this.saveRelToStorage();

    auditService.logAction(
      session,
      'reject',
      'early_releases',
      id,
      `Rejected early release ${updated.releaseNumber} for student ${updated.studentName}: ${reason}`,
      { organizationId: session.organizationId, campusId: updated.campusId }
    );

    return updated;
  }

  public executeStudentRelease(
    id: string,
    releaseData: {
      gateId: string;
      gateName: string;
      officerId: string;
      officerName: string;
      notes?: string;
    },
    session: UserSession
  ): StudentReleaseRequest | null {
    const index = this.releaseRequests.findIndex((r) => r.id === id && r.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.releaseRequests[index];
    const now = new Date().toISOString();

    const updated: StudentReleaseRequest = {
      ...existing,
      status: 'RELEASED',
      pickupPersonIdVerified: true,
      releaseOfficerId: releaseData.officerId,
      releaseOfficerName: releaseData.officerName,
      releaseTime: now,
      gateId: releaseData.gateId,
      gateName: releaseData.gateName,
      updatedAt: now,
    };

    this.releaseRequests[index] = updated;
    this.saveRelToStorage();

    // Log gate exit
    gateService.logGateActivity(
      {
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        gateId: releaseData.gateId,
        gateName: releaseData.gateName,
        officerId: releaseData.officerId,
        officerName: releaseData.officerName,
        entityType: 'STUDENT_RELEASE',
        entityId: existing.studentId,
        entityName: existing.studentName,
        direction: 'EXIT',
        referenceNumber: existing.releaseNumber,
        notes: `Released to ${existing.pickupPersonName} (${existing.pickupPersonRelationship}). Reason: ${existing.reasonCategory}`,
      },
      session
    );

    auditService.logAction(
      session,
      'manage',
      'early_releases',
      id,
      `Student physically released at ${releaseData.gateName}: ${existing.studentName} (${existing.releaseNumber}) to ${existing.pickupPersonName}`,
      { organizationId: session.organizationId, campusId: existing.campusId }
    );

    return updated;
  }
}

export const studentPickupService = new StudentPickupService();

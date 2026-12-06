/**
 * The Great Garden School OS - Visitor Check-In & On-Campus Presence Service
 * Phase 19B: Real-time physical check-in, on-campus headcounts,
 * automated check-out, duration metrics, and gate synchronization.
 */

import {
  VisitorCheckIn,
  CheckInStatus,
  IdVerificationStatus,
  VisitorType,
} from '../../types/frontOffice';
import { SEED_VISITOR_CHECKINS } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { visitorService } from './visitorService';
import { badgeService } from './badgeService';
import { appointmentService } from './appointmentService';
import { gateService } from './gateService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_front_office_checkins_v1';

export class CheckInService {
  private checkIns: VisitorCheckIn[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.checkIns = JSON.parse(stored);
      } else {
        this.checkIns = [...SEED_VISITOR_CHECKINS];
        this.saveToStorage();
      }
    } catch {
      this.checkIns = [...SEED_VISITOR_CHECKINS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.checkIns));
    } catch {
      // ignore
    }
  }

  public generateCheckInNumber(organizationId: string): string {
    const year = new Date().getFullYear();
    const count = this.checkIns.filter((c) => c.organizationId === organizationId).length + 1;
    return `TGG-VIN-${year}-${String(count).padStart(6, '0')}`;
  }

  public getCheckIns(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: CheckInStatus;
      date?: string;
      searchQuery?: string;
      entryGateId?: string;
    }
  ): VisitorCheckIn[] {
    let result = this.checkIns.filter((c) => c.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((c) => c.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((c) => c.status === filters.status);
      }
      if (filters.entryGateId && filters.entryGateId !== 'ALL') {
        result = result.filter((c) => c.entryGateId === filters.entryGateId);
      }
      if (filters.date) {
        result = result.filter((c) => c.checkInTime.startsWith(filters.date!));
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (c) =>
            c.checkInNumber.toLowerCase().includes(query) ||
            c.visitorName.toLowerCase().includes(query) ||
            c.purpose.toLowerCase().includes(query) ||
            (c.badgeNumber && c.badgeNumber.toLowerCase().includes(query)) ||
            (c.vehiclePlate && c.vehiclePlate.toLowerCase().includes(query)) ||
            (c.organizationOrCompany && c.organizationOrCompany.toLowerCase().includes(query))
        );
      }
    }

    return result.sort((a, b) => b.checkInTime.localeCompare(a.checkInTime));
  }

  public getCurrentlyOnCampus(organizationId: string, campusId?: string): VisitorCheckIn[] {
    return this.getCheckIns(organizationId, {
      campusId,
      status: 'ON_CAMPUS',
    });
  }

  public getCheckInById(organizationId: string, id: string): VisitorCheckIn | undefined {
    return this.checkIns.find((c) => c.id === id && c.organizationId === organizationId);
  }

  public checkInVisitor(
    data: {
      organizationId: string;
      campusId: string;
      campusName: string;
      visitorId: string;
      visitorNumber: string;
      visitorName: string;
      visitorType: VisitorType;
      organizationOrCompany?: string;
      appointmentId?: string;
      appointmentNumber?: string;
      entryGateId: string;
      entryGateName: string;
      idVerificationState: IdVerificationStatus;
      purpose: string;
      vehiclePlate?: string;
      vehicleModel?: string;
      escortRequired: boolean;
      escortEmployeeId?: string;
      escortEmployeeName?: string;
      allowedZones: string[];
      notes?: string;
      issueBadgeImmediate?: boolean;
    },
    session: UserSession
  ): VisitorCheckIn {
    const now = new Date();
    const checkInTime = now.toISOString();
    const checkInNumber = this.generateCheckInNumber(data.organizationId);

    let badgeNumber: string | undefined;
    let badgeId: string | undefined;

    // Issue badge if requested
    if (data.issueBadgeImmediate !== false) {
      const badgeType =
        data.visitorType === 'CONTRACTOR'
          ? 'CONTRACTOR'
          : data.visitorType === 'PARENT_GUARDIAN'
          ? 'PARENT'
          : data.visitorType === 'OFFICIAL_GUEST'
          ? 'OFFICIAL_GUEST'
          : 'STANDARD';

      const badge = badgeService.issueBadge(
        {
          organizationId: data.organizationId,
          campusId: data.campusId,
          campusName: data.campusName,
          visitorId: data.visitorId,
          visitorName: data.visitorName,
          visitorType: data.visitorType,
          organizationOrCompany: data.organizationOrCompany,
          badgeType,
          hostName: data.escortEmployeeName || 'Front Desk Administration',
          purpose: data.purpose,
          allowedZones: data.allowedZones,
          escortRequired: data.escortRequired,
        },
        session
      );

      badgeNumber = badge.badgeNumber;
      badgeId = badge.id;
    }

    const newCheckIn: VisitorCheckIn = {
      id: `vin_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      checkInNumber,
      organizationId: data.organizationId,
      campusId: data.campusId,
      campusName: data.campusName,
      visitorId: data.visitorId,
      visitorNumber: data.visitorNumber,
      visitorName: data.visitorName,
      visitorType: data.visitorType,
      organizationOrCompany: data.organizationOrCompany,
      appointmentId: data.appointmentId,
      appointmentNumber: data.appointmentNumber,
      entryGateId: data.entryGateId,
      entryGateName: data.entryGateName,
      checkInTime,
      frontDeskOfficerId: session.userId,
      frontDeskOfficerName: session.fullName || 'Reception Officer',
      idVerificationState: data.idVerificationState,
      badgeNumber,
      badgeId,
      purpose: data.purpose,
      vehiclePlate: data.vehiclePlate,
      vehicleModel: data.vehicleModel,
      escortRequired: data.escortRequired,
      escortEmployeeId: data.escortEmployeeId,
      escortEmployeeName: data.escortEmployeeName,
      allowedZones: data.allowedZones,
      notes: data.notes,
      status: 'ON_CAMPUS',
      createdAt: checkInTime,
      updatedAt: checkInTime,
    };

    this.checkIns.unshift(newCheckIn);
    this.saveToStorage();

    // Increment visitor master count
    visitorService.incrementVisitCount(data.organizationId, data.visitorId);

    // If linked to appointment, mark it checked in
    if (data.appointmentId) {
      appointmentService.markCheckedIn(data.appointmentId, session);
    }

    // Record gate entry log
    gateService.logGateActivity(
      {
        organizationId: data.organizationId,
        campusId: data.campusId,
        gateId: data.entryGateId,
        gateName: data.entryGateName,
        officerId: session.userId,
        officerName: session.fullName || 'Reception Officer',
        entityType: 'VISITOR',
        entityId: data.visitorId,
        entityName: data.visitorName,
        direction: 'ENTRY',
        referenceNumber: newCheckIn.checkInNumber,
        vehiclePlate: data.vehiclePlate,
        notes: `Checked in for ${data.purpose}`,
      },
      session
    );

    auditService.logAction(
      session,
      'create',
      'visitor_checkins',
      newCheckIn.id,
      `Checked in visitor ${newCheckIn.visitorName} (${newCheckIn.checkInNumber}) at ${newCheckIn.entryGateName}. Badge: ${badgeNumber || 'N/A'}`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newCheckIn;
  }

  public checkOutVisitor(
    id: string,
    checkoutData: {
      exitGateId?: string;
      exitGateName?: string;
      notes?: string;
    },
    session: UserSession
  ): VisitorCheckIn | null {
    const index = this.checkIns.findIndex((c) => c.id === id && c.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.checkIns[index];
    if (existing.status === 'CHECKED_OUT') return existing;

    const now = new Date();
    const checkOutTime = now.toISOString();

    const checkInDate = new Date(existing.checkInTime);
    const durationMinutes = Math.max(1, Math.round((now.getTime() - checkInDate.getTime()) / (1000 * 60)));

    const updated: VisitorCheckIn = {
      ...existing,
      status: 'CHECKED_OUT',
      checkOutTime,
      durationMinutes,
      notes: checkoutData.notes
        ? existing.notes
          ? `${existing.notes} | Checkout: ${checkoutData.notes}`
          : checkoutData.notes
        : existing.notes,
      updatedAt: checkOutTime,
    };

    this.checkIns[index] = updated;
    this.saveToStorage();

    // Return badge if linked
    if (existing.badgeId) {
      badgeService.returnBadge(existing.badgeId, session);
    }

    // Record gate exit log
    const exitGateId = checkoutData.exitGateId || existing.entryGateId;
    const exitGateName = checkoutData.exitGateName || existing.entryGateName;

    gateService.logGateActivity(
      {
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        gateId: exitGateId,
        gateName: exitGateName,
        officerId: session.userId,
        officerName: session.fullName || 'Reception Officer',
        entityType: 'VISITOR',
        entityId: existing.visitorId,
        entityName: existing.visitorName,
        direction: 'EXIT',
        referenceNumber: existing.checkInNumber,
        vehiclePlate: existing.vehiclePlate,
        notes: `Checked out after ${durationMinutes} min on campus.`,
      },
      session
    );

    auditService.logAction(
      session,
      'manage',
      'visitor_checkins',
      id,
      `Checked out visitor ${existing.visitorName} (${existing.checkInNumber}). Duration: ${durationMinutes} min`,
      { organizationId: session.organizationId, campusId: existing.campusId }
    );

    return updated;
  }
}

export const checkInService = new CheckInService();

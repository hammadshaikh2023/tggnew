/**
 * The Great Garden School OS - Visitor Appointment Service
 * Phase 19B: Pre-registration, host employee approvals, appointment lifecycle,
 * and secure pre-arrival QR tokens.
 */

import {
  VisitorAppointment,
  AppointmentStatus,
  AppointmentApprovalRequirement,
  VisitorType,
} from '../../types/frontOffice';
import { SEED_VISITOR_APPOINTMENTS } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_front_office_appointments_v1';

export class AppointmentService {
  private appointments: VisitorAppointment[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.appointments = JSON.parse(stored);
      } else {
        this.appointments = [...SEED_VISITOR_APPOINTMENTS];
        this.saveToStorage();
      }
    } catch {
      this.appointments = [...SEED_VISITOR_APPOINTMENTS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.appointments));
    } catch {
      // ignore
    }
  }

  public generateAppointmentNumber(organizationId: string): string {
    const year = new Date().getFullYear();
    const count = this.appointments.filter((a) => a.organizationId === organizationId).length + 1;
    return `TGG-VAP-${year}-${String(count).padStart(6, '0')}`;
  }

  public getAppointments(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: AppointmentStatus;
      date?: string;
      hostEmployeeId?: string;
      visitorId?: string;
      searchQuery?: string;
    }
  ): VisitorAppointment[] {
    let result = this.appointments.filter((a) => a.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((a) => a.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((a) => a.status === filters.status);
      }
      if (filters.date) {
        result = result.filter((a) => a.date === filters.date);
      }
      if (filters.hostEmployeeId) {
        result = result.filter((a) => a.hostEmployeeId === filters.hostEmployeeId);
      }
      if (filters.visitorId) {
        result = result.filter((a) => a.visitorId === filters.visitorId);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (a) =>
            a.appointmentNumber.toLowerCase().includes(query) ||
            a.visitorName.toLowerCase().includes(query) ||
            a.hostEmployeeName.toLowerCase().includes(query) ||
            a.purpose.toLowerCase().includes(query) ||
            (a.studentContextName && a.studentContextName.toLowerCase().includes(query)) ||
            (a.visitorOrganization && a.visitorOrganization.toLowerCase().includes(query))
        );
      }
    }

    return result.sort((a, b) => {
      // Sort by date desc, then startTime desc
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.startTime.localeCompare(a.startTime);
    });
  }

  public getAppointmentById(organizationId: string, id: string): VisitorAppointment | undefined {
    return this.appointments.find((a) => a.id === id && a.organizationId === organizationId);
  }

  public createAppointment(
    data: {
      organizationId: string;
      campusId: string;
      campusName: string;
      visitorId: string;
      visitorNumber: string;
      visitorName: string;
      visitorType: VisitorType;
      visitorPhone: string;
      visitorEmail?: string;
      visitorOrganization?: string;
      hostEmployeeId: string;
      hostEmployeeName: string;
      hostDepartment: string;
      hostEmail?: string;
      studentContextId?: string;
      studentContextName?: string;
      vendorId?: string;
      workOrderId?: string;
      building?: string;
      room?: string;
      date: string;
      startTime: string;
      endTime: string;
      purpose: string;
      notes?: string;
      expectedAttendeesCount?: number;
      approvalRequirement: AppointmentApprovalRequirement;
    },
    session: UserSession
  ): VisitorAppointment {
    const now = new Date().toISOString();
    const appointmentNumber = this.generateAppointmentNumber(data.organizationId);
    const initialStatus: AppointmentStatus =
      data.approvalRequirement === 'NONE' ? 'CONFIRMED' : 'PENDING_APPROVAL';

    // Generate pre-registration token
    const tokenHash = Math.random().toString(36).substr(2, 8).toUpperCase();
    const qrToken = `TGG-VAP:${appointmentNumber}:${tokenHash}`;
    const qrTokenExpiresAt = `${data.date}T${data.endTime}:00Z`;

    const newAppointment: VisitorAppointment = {
      id: `vap_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      appointmentNumber,
      organizationId: data.organizationId,
      campusId: data.campusId,
      campusName: data.campusName,
      visitorId: data.visitorId,
      visitorNumber: data.visitorNumber,
      visitorName: data.visitorName,
      visitorType: data.visitorType,
      visitorPhone: data.visitorPhone,
      visitorEmail: data.visitorEmail,
      visitorOrganization: data.visitorOrganization,
      hostEmployeeId: data.hostEmployeeId,
      hostEmployeeName: data.hostEmployeeName,
      hostDepartment: data.hostDepartment,
      hostEmail: data.hostEmail,
      studentContextId: data.studentContextId,
      studentContextName: data.studentContextName,
      vendorId: data.vendorId,
      workOrderId: data.workOrderId,
      building: data.building || 'Main Administration Block',
      room: data.room || 'Visitor Meeting Room 1',
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      purpose: data.purpose,
      notes: data.notes,
      expectedAttendeesCount: data.expectedAttendeesCount || 1,
      approvalRequirement: data.approvalRequirement,
      status: initialStatus,
      qrToken,
      qrTokenExpiresAt,
      createdBy: session.fullName || session.userId,
      createdAt: now,
      updatedAt: now,
    };

    this.appointments.unshift(newAppointment);
    this.saveToStorage();

    auditService.logAction(
      session,
      'create',
      'visitor_appointments',
      newAppointment.id,
      `Booked appointment ${newAppointment.appointmentNumber} for ${newAppointment.visitorName} with ${newAppointment.hostEmployeeName} on ${newAppointment.date}`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newAppointment;
  }

  public approveAppointment(id: string, session: UserSession): VisitorAppointment | null {
    const index = this.appointments.findIndex((a) => a.id === id && a.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.appointments[index];
    const updated: VisitorAppointment = {
      ...existing,
      status: 'CONFIRMED',
      approvedBy: session.fullName || session.userId,
      approvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.appointments[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'approve',
      'visitor_appointments',
      id,
      `Approved appointment ${updated.appointmentNumber} for ${updated.visitorName}`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public cancelAppointment(id: string, reason: string, session: UserSession): VisitorAppointment | null {
    const index = this.appointments.findIndex((a) => a.id === id && a.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.appointments[index];
    const updated: VisitorAppointment = {
      ...existing,
      status: 'CANCELLED',
      cancellationReason: reason,
      updatedAt: new Date().toISOString(),
    };

    this.appointments[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'cancel',
      'visitor_appointments',
      id,
      `Cancelled appointment ${updated.appointmentNumber} (${reason})`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public markCheckedIn(id: string, session: UserSession): VisitorAppointment | null {
    const index = this.appointments.findIndex((a) => a.id === id && a.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.appointments[index];
    const updated: VisitorAppointment = {
      ...existing,
      status: 'CHECKED_IN',
      updatedAt: new Date().toISOString(),
    };

    this.appointments[index] = updated;
    this.saveToStorage();

    return updated;
  }
}

export const appointmentService = new AppointmentService();

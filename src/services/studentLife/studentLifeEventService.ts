/**
 * The Great Garden School OS - Student Life Events & Calendar Service
 * Multi-tenant events, inter-house sports meets, club festivals,
 * registrations, check-in validation, and attendance logs.
 */

import {
  StudentLifeEvent,
  EventRegistration,
  EventStatus,
} from '../../types/studentLife';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import {
  SEED_STUDENT_EVENTS,
  SEED_EVENT_REGISTRATIONS,
} from '../../db/studentLifeSeeds';

class StudentLifeEventService {
  private static instance: StudentLifeEventService;
  private events: StudentLifeEvent[] = [];
  private registrations: EventRegistration[] = [];

  private constructor() {
    this.events = [...SEED_STUDENT_EVENTS];
    this.registrations = [...SEED_EVENT_REGISTRATIONS];
  }

  public static getInstance(): StudentLifeEventService {
    if (!StudentLifeEventService.instance) {
      StudentLifeEventService.instance = new StudentLifeEventService();
    }
    return StudentLifeEventService.instance;
  }

  public getAllEvents(campusId?: string, status?: EventStatus): StudentLifeEvent[] {
    let result = [...this.events];
    if (campusId) {
      result = result.filter(e => e.campusId === campusId);
    }
    if (status) {
      result = result.filter(e => e.status === status);
    }
    return result.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
  }

  public getEventById(id: string): StudentLifeEvent | undefined {
    return this.events.find(e => e.id === id || e.eventCode === id);
  }

  public createEvent(
    payload: Omit<StudentLifeEvent, 'id' | 'registeredCount' | 'attendedCount' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): StudentLifeEvent {
    const event: StudentLifeEvent = {
      ...payload,
      id: `evt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      registeredCount: 0,
      attendedCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.events.push(event);

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: event.organizationId,
      campusId: event.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'student' as any,
      entityId: event.id,
      changesSummary: `Created student life event: ${event.eventName}`,
      details: {
        eventName: event.eventName,
        type: event.type,
        startDateTime: event.startDateTime,
        location: event.location,
      },
      status: 'SUCCESS',
    });

    return event;
  }

  public getRegistrations(eventId?: string, studentId?: string): EventRegistration[] {
    let result = [...this.registrations];
    if (eventId) {
      result = result.filter(r => r.eventId === eventId);
    }
    if (studentId) {
      result = result.filter(r => r.studentId === studentId);
    }
    return result;
  }

  public registerForEvent(
    payload: {
      eventId: string;
      studentId: string;
    },
    session?: UserSession | null
  ): EventRegistration {
    const event = this.getEventById(payload.eventId);
    if (!event) {
      throw new Error(`Event "${payload.eventId}" not found.`);
    }

    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student "${payload.studentId}" not found.`);
    }

    // Check if already registered
    const existing = this.registrations.find(
      r => r.eventId === event.id && r.studentId === student.id && r.status !== 'CANCELLED'
    );
    if (existing) {
      throw new Error(`Student ${student.fullName} is already registered for this event.`);
    }

    // Target audience check
    if (event.targetAudience === 'SPECIFIC_GRADES' && event.allowedGrades?.length) {
      if (!event.allowedGrades.includes(student.gradeLevel)) {
        throw new Error(`Event is restricted to grades: ${event.allowedGrades.join(', ')}.`);
      }
    }

    const isWaitlist = event.capacity > 0 && event.registeredCount >= event.capacity;

    const registration: EventRegistration = {
      id: `evreg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      organizationId: event.organizationId,
      campusId: event.campusId,
      eventId: event.id,
      eventName: event.eventName,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      gradeLevel: student.gradeLevel,
      registrationDate: new Date().toISOString(),
      status: isWaitlist ? 'WAITLISTED' : 'REGISTERED',
    };

    this.registrations.push(registration);
    if (!isWaitlist) {
      event.registeredCount += 1;
    }

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: event.organizationId,
      campusId: event.campusId,
      actorId: session?.userId || student.id,
      actorName: session?.fullName || student.fullName,
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'student',
      entityType: 'student' as any,
      entityId: registration.id,
      changesSummary: `Registered student ${student.fullName} for event ${event.eventName}`,
      details: {
        eventId: event.id,
        eventName: event.eventName,
        studentName: student.fullName,
        status: registration.status,
      },
      status: 'SUCCESS',
    });

    return registration;
  }

  public checkInStudent(
    registrationId: string,
    method: 'QR_SCAN' | 'MANUAL_ROSTER' = 'MANUAL_ROSTER',
    session?: UserSession | null
  ): EventRegistration {
    const reg = this.registrations.find(r => r.id === registrationId);
    if (!reg) {
      throw new Error(`Registration "${registrationId}" not found.`);
    }

    const event = this.getEventById(reg.eventId);

    reg.status = 'ATTENDED';
    reg.checkInTimestamp = new Date().toISOString();
    reg.checkInMethod = method;

    if (event) {
      event.attendedCount += 1;
    }

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: reg.organizationId,
      campusId: reg.campusId,
      actorId: session?.userId || 'staff',
      actorName: session?.fullName || 'Event Staff',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'student' as any,
      entityId: reg.id,
      changesSummary: `Checked in attendee ${reg.studentName} for event ${reg.eventName} via ${method}`,
      details: {
        eventName: reg.eventName,
        studentName: reg.studentName,
        method,
      },
      status: 'SUCCESS',
    });

    return reg;
  }

  public cancelRegistration(registrationId: string, session?: UserSession | null): EventRegistration {
    const reg = this.registrations.find(r => r.id === registrationId);
    if (!reg) {
      throw new Error(`Registration "${registrationId}" not found.`);
    }

    reg.status = 'CANCELLED';
    const event = this.getEventById(reg.eventId);
    if (event && event.registeredCount > 0) {
      event.registeredCount -= 1;
    }

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: reg.organizationId,
      campusId: reg.campusId,
      actorId: session?.userId || reg.studentId,
      actorName: session?.fullName || reg.studentName,
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'student',
      entityType: 'student' as any,
      entityId: reg.id,
      changesSummary: `Cancelled registration for ${reg.studentName} on event ${reg.eventName}`,
      details: {
        eventName: reg.eventName,
        studentName: reg.studentName,
      },
      status: 'SUCCESS',
    });

    return reg;
  }
}

export const studentLifeEventService = StudentLifeEventService.getInstance();

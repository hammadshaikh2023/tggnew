/**
 * The Great Garden School OS - Student Service Parent Communication Service
 * Records parent/guardian communications, formal warning notices, conference requests, and acknowledgements.
 */

import {
  StudentServiceParentCommunication,
  AcknowledgementStatus,
  StudentServiceCommType,
  StudentServiceCommChannel,
} from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_PARENT_COMMUNICATIONS } from './studentServicesSeedData';

const COMM_STORAGE_KEY = 'tgg_student_service_comms_v1';

export class StudentServiceCommunicationService {
  private static instance: StudentServiceCommunicationService;
  private communications: StudentServiceParentCommunication[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentServiceCommunicationService {
    if (!StudentServiceCommunicationService.instance) {
      StudentServiceCommunicationService.instance = new StudentServiceCommunicationService();
    }
    return StudentServiceCommunicationService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(COMM_STORAGE_KEY);
      this.communications = stored ? JSON.parse(stored) : [...SEED_PARENT_COMMUNICATIONS];
    } catch {
      this.communications = [...SEED_PARENT_COMMUNICATIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(COMM_STORAGE_KEY, JSON.stringify(this.communications));
    } catch (err) {
      console.warn('Failed to persist student service communications:', err);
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

  public getCommunications(filter?: {
    caseId?: string;
    studentId?: string;
    communicationType?: StudentServiceCommType;
    acknowledgementStatus?: AcknowledgementStatus;
  }): StudentServiceParentCommunication[] {
    let result = [...this.communications];

    if (filter?.caseId) {
      result = result.filter((c) => c.caseId === filter.caseId);
    }
    if (filter?.studentId) {
      result = result.filter((c) => c.studentId === filter.studentId);
    }
    if (filter?.communicationType) {
      result = result.filter((c) => c.communicationType === filter.communicationType);
    }
    if (filter?.acknowledgementStatus) {
      result = result.filter((c) => c.acknowledgementStatus === filter.acknowledgementStatus);
    }

    return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public logCommunication(
    payload: Omit<StudentServiceParentCommunication, 'id' | 'createdAt'>,
    session: UserSession | null
  ): StudentServiceParentCommunication {
    const comm: StudentServiceParentCommunication = {
      ...payload,
      id: `pcomm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.communications.unshift(comm);
    this.persist();

    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: comm.id,
      entityName: `${comm.communicationType} to ${comm.guardianName}`,
      changesSummary: `Logged parent communication (${comm.channel}) with ${comm.guardianName} for student ${comm.studentName}`,
      status: 'SUCCESS',
    });

    return comm;
  }

  public recordAcknowledgement(
    id: string,
    status: AcknowledgementStatus,
    acknowledgementNotes?: string,
    session?: UserSession | null
  ): StudentServiceParentCommunication {
    const comm = this.communications.find((c) => c.id === id);
    if (!comm) throw new Error('Communication record not found');

    comm.acknowledgementStatus = status;
    comm.acknowledgedAt = new Date().toISOString();
    if (acknowledgementNotes) comm.acknowledgementNotes = acknowledgementNotes;

    this.persist();

    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Parent/Staff',
      actorRole: session?.activeRole || 'parent',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: comm.id,
      entityName: comm.communicationType,
      changesSummary: `Parent acknowledgment recorded: ${status} by ${comm.guardianName}`,
      status: 'SUCCESS',
    });

    return comm;
  }
}

export const studentServiceCommunicationService = StudentServiceCommunicationService.getInstance();

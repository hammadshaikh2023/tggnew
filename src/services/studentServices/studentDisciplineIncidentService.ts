/**
 * The Great Garden School OS - Student Discipline Incident Service
 * Logs and tracks objective, factual behavioral incidents associated with student service cases.
 */

import {
  StudentDisciplineIncident,
  IncidentStatus,
  CaseSeverity,
} from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_DISCIPLINE_INCIDENTS } from './studentServicesSeedData';

const INCIDENTS_STORAGE_KEY = 'tgg_discipline_incidents_v1';

export class StudentDisciplineIncidentService {
  private static instance: StudentDisciplineIncidentService;
  private incidents: StudentDisciplineIncident[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentDisciplineIncidentService {
    if (!StudentDisciplineIncidentService.instance) {
      StudentDisciplineIncidentService.instance = new StudentDisciplineIncidentService();
    }
    return StudentDisciplineIncidentService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(INCIDENTS_STORAGE_KEY);
      this.incidents = stored ? JSON.parse(stored) : [...SEED_DISCIPLINE_INCIDENTS];
    } catch {
      this.incidents = [...SEED_DISCIPLINE_INCIDENTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(INCIDENTS_STORAGE_KEY, JSON.stringify(this.incidents));
    } catch (err) {
      console.warn('Failed to persist discipline incidents:', err);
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

  public generateIncidentNumber(year = new Date().getFullYear()): string {
    const prefix = `TGG-INC-${year}-`;
    const yearIncidents = this.incidents.filter((i) => i.incidentNumber.startsWith(prefix));
    let maxSeq = 40;
    yearIncidents.forEach((i) => {
      const seq = parseInt(i.incidentNumber.replace(prefix, ''), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    });
    return `${prefix}${(maxSeq + 1).toString().padStart(4, '0')}`;
  }

  public getIncidents(filter?: {
    organizationId?: string;
    campusId?: string;
    studentId?: string;
    caseId?: string;
    category?: string;
    status?: IncidentStatus;
    severity?: CaseSeverity;
    dateFrom?: string;
    dateTo?: string;
  }): StudentDisciplineIncident[] {
    let result = [...this.incidents];

    if (filter?.organizationId) {
      result = result.filter((i) => i.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((i) => i.campusId === filter.campusId);
    }
    if (filter?.studentId) {
      result = result.filter((i) => i.studentId === filter.studentId);
    }
    if (filter?.caseId) {
      result = result.filter((i) => i.caseId === filter.caseId);
    }
    if (filter?.category && filter.category !== 'all') {
      result = result.filter((i) => i.category.toLowerCase().includes(filter.category!.toLowerCase()));
    }
    if (filter?.status) {
      result = result.filter((i) => i.status === filter.status);
    }
    if (filter?.severity) {
      result = result.filter((i) => i.severity === filter.severity);
    }
    if (filter?.dateFrom) {
      result = result.filter((i) => i.incidentDate >= filter.dateFrom!);
    }
    if (filter?.dateTo) {
      result = result.filter((i) => i.incidentDate <= filter.dateTo!);
    }

    return result.sort((a, b) => new Date(`${b.incidentDate}T${b.incidentTime || '00:00'}`).getTime() - new Date(`${a.incidentDate}T${a.incidentTime || '00:00'}`).getTime());
  }

  public getIncidentById(id: string): StudentDisciplineIncident | undefined {
    return this.incidents.find((i) => i.id === id);
  }

  public createIncident(
    payload: Omit<StudentDisciplineIncident, 'id' | 'incidentNumber' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentDisciplineIncident {
    const incidentNumber = this.generateIncidentNumber();
    const now = new Date().toISOString();

    const incident: StudentDisciplineIncident = {
      ...payload,
      id: `inc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      incidentNumber,
      createdAt: now,
      updatedAt: now,
    };

    this.incidents.unshift(incident);
    this.persist();

    auditService.log({
      organizationId: incident.organizationId,
      campusId: incident.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: incident.id,
      entityName: `${incident.incidentNumber} (${incident.studentName})`,
      changesSummary: `Recorded discipline incident #${incident.incidentNumber} (${incident.category}) for ${incident.studentName}`,
      status: 'SUCCESS',
    });

    return incident;
  }

  public updateIncidentStatus(
    id: string,
    status: IncidentStatus,
    session?: UserSession | null
  ): StudentDisciplineIncident {
    const incident = this.getIncidentById(id);
    if (!incident) throw new Error('Incident not found');

    const prev = incident.status;
    incident.status = status;
    incident.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      organizationId: incident.organizationId,
      campusId: incident.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: incident.id,
      entityName: incident.incidentNumber,
      changesSummary: `Updated incident #${incident.incidentNumber} status from ${prev} to ${status}`,
      status: 'SUCCESS',
    });

    return incident;
  }
}

export const studentDisciplineIncidentService = StudentDisciplineIncidentService.getInstance();

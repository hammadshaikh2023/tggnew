/**
 * The Great Garden School OS - Student Behavior Observation Service
 * Records objective, factual observations of student behavior and contextual engagement.
 */

import { StudentBehaviorObservation } from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_BEHAVIOR_OBSERVATIONS } from './studentServicesSeedData';

const OBS_STORAGE_KEY = 'tgg_student_observations_v1';

export class StudentObservationService {
  private static instance: StudentObservationService;
  private observations: StudentBehaviorObservation[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentObservationService {
    if (!StudentObservationService.instance) {
      StudentObservationService.instance = new StudentObservationService();
    }
    return StudentObservationService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(OBS_STORAGE_KEY);
      this.observations = stored ? JSON.parse(stored) : [...SEED_BEHAVIOR_OBSERVATIONS];
    } catch {
      this.observations = [...SEED_BEHAVIOR_OBSERVATIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(OBS_STORAGE_KEY, JSON.stringify(this.observations));
    } catch (err) {
      console.warn('Failed to persist student observations:', err);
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

  public getObservations(filter?: {
    organizationId?: string;
    campusId?: string;
    studentId?: string;
    caseId?: string;
    tone?: StudentBehaviorObservation['tone'];
  }): StudentBehaviorObservation[] {
    let result = [...this.observations];

    if (filter?.organizationId) {
      result = result.filter((o) => o.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((o) => o.campusId === filter.campusId);
    }
    if (filter?.studentId) {
      result = result.filter((o) => o.studentId === filter.studentId);
    }
    if (filter?.caseId) {
      result = result.filter((o) => o.caseId === filter.caseId);
    }
    if (filter?.tone) {
      result = result.filter((o) => o.tone === filter.tone);
    }

    return result.sort((a, b) => new Date(`${b.date}T${b.time || '00:00'}`).getTime() - new Date(`${a.date}T${a.time || '00:00'}`).getTime());
  }

  public recordObservation(
    payload: Omit<StudentBehaviorObservation, 'id' | 'createdAt'>,
    session: UserSession | null
  ): StudentBehaviorObservation {
    const observation: StudentBehaviorObservation = {
      ...payload,
      id: `obs_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.observations.unshift(observation);
    this.persist();

    auditService.log({
      organizationId: observation.organizationId,
      campusId: observation.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: observation.id,
      entityName: `Observation for ${observation.studentName}`,
      changesSummary: `Recorded behavior observation (${observation.tone}) for ${observation.studentName}`,
      status: 'SUCCESS',
    });

    return observation;
  }
}

export const studentObservationService = StudentObservationService.getInstance();

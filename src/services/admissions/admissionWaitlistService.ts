/**
 * The Great Garden School OS - Admission Waitlist Service
 * Configurable, auditable waitlist management, position rankings, and reorder history tracking.
 */

import {
  AdmissionWaitlistEntry,
  WaitlistStatus,
  AdmissionPriorityCategory,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';

const STORAGE_KEY = 'tgg_admissions_waitlist';

class AdmissionWaitlistService {
  private entries: AdmissionWaitlistEntry[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.entries = JSON.parse(stored);
      }
    } catch {
      this.entries = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries));
    } catch (e) {
      console.warn('Failed to persist waitlist entries', e);
    }
  }

  public getWaitlist(filter?: {
    organizationId?: string;
    campusId?: string;
    cycleId?: string;
    offeringId?: string;
    status?: WaitlistStatus;
  }): AdmissionWaitlistEntry[] {
    return this.entries
      .filter((e) => {
        if (filter?.organizationId && e.organizationId !== filter.organizationId) return false;
        if (filter?.campusId && e.campusId !== filter.campusId && e.campusId !== 'all') return false;
        if (filter?.cycleId && e.cycleId !== filter.cycleId) return false;
        if (filter?.offeringId && e.offeringId !== filter.offeringId) return false;
        if (filter?.status && e.status !== filter.status) return false;
        return true;
      })
      .sort((a, b) => a.position - b.position);
  }

  public getEntryForApplication(applicationId: string): AdmissionWaitlistEntry | undefined {
    return this.entries.find((e) => e.applicationId === applicationId);
  }

  public addToWaitlist(
    data: Omit<AdmissionWaitlistEntry, 'id' | 'position' | 'status' | 'createdDate' | 'createdBy'>,
    session?: UserSession | null
  ): AdmissionWaitlistEntry {
    const existing = this.entries.find(
      (e) => e.applicationId === data.applicationId && e.status === 'ACTIVE'
    );
    if (existing) return existing;

    // Calculate next sequential position for this offering
    const offeringEntries = this.entries.filter(
      (e) => e.offeringId === data.offeringId && e.status === 'ACTIVE'
    );
    const nextPosition = offeringEntries.length + 1;

    const newEntry: AdmissionWaitlistEntry = {
      ...data,
      id: `wl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      position: nextPosition,
      status: 'ACTIVE',
      createdDate: new Date().toISOString().split('T')[0],
      createdBy: session?.fullName || 'Admissions Review Board',
      reorderHistory: [],
    };

    this.entries.push(newEntry);
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_WAITLIST_ADDED' as any,
      'AdmissionWaitlistEntry' as any,
      newEntry.id,
      `${newEntry.applicantName} (Pos #${newEntry.position})`,
      {
        offeringId: newEntry.offeringId,
        position: newEntry.position,
        priority: newEntry.priorityCategory,
      }
    );

    return newEntry;
  }

  /**
   * Reorder an applicant on the waitlist with explicit justification and audit tracking.
   */
  public reorderApplicant(
    entryId: string,
    newPosition: number,
    reason: string,
    session?: UserSession | null
  ): AdmissionWaitlistEntry {
    const entry = this.entries.find((e) => e.id === entryId);
    if (!entry) throw new Error(`Waitlist entry ${entryId} not found.`);

    const oldPosition = entry.position;
    if (oldPosition === newPosition) return entry;

    const offeringEntries = this.entries
      .filter((e) => e.offeringId === entry.offeringId && e.status === 'ACTIVE')
      .sort((a, b) => a.position - b.position);

    // Shift other applicants
    if (newPosition < oldPosition) {
      offeringEntries.forEach((e) => {
        if (e.id !== entryId && e.position >= newPosition && e.position < oldPosition) {
          e.position += 1;
        }
      });
    } else {
      offeringEntries.forEach((e) => {
        if (e.id !== entryId && e.position <= newPosition && e.position > oldPosition) {
          e.position -= 1;
        }
      });
    }

    entry.position = newPosition;
    entry.reorderHistory = entry.reorderHistory || [];
    entry.reorderHistory.push({
      fromPosition: oldPosition,
      toPosition: newPosition,
      changedBy: session?.fullName || 'Admissions Administrator',
      reason,
      timestamp: new Date().toISOString(),
    });

    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_WAITLIST_REORDERED' as any,
      'AdmissionWaitlistEntry' as any,
      entry.id,
      entry.applicantName,
      {
        fromPosition: oldPosition,
        toPosition: newPosition,
        reason,
      }
    );

    return entry;
  }

  public updateStatus(
    entryId: string,
    status: WaitlistStatus,
    session?: UserSession | null
  ): AdmissionWaitlistEntry {
    const entry = this.entries.find((e) => e.id === entryId);
    if (!entry) throw new Error(`Waitlist entry ${entryId} not found.`);

    entry.status = status;
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_WAITLIST_STATUS_CHANGED' as any,
      'AdmissionWaitlistEntry' as any,
      entry.id,
      entry.applicantName,
      { newStatus: status }
    );

    return entry;
  }

  public seedWaitlist(seedList: AdmissionWaitlistEntry[]): void {
    if (this.entries.length === 0) {
      this.entries = [...seedList];
      this.persist();
    }
  }
}

export const admissionWaitlistService = new AdmissionWaitlistService();

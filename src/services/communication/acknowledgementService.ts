/**
 * The Great Garden School OS - Acknowledgement Tracking Service
 * Phase 19A: Mandatory & optional acknowledgement tracking for circulars,
 * policy updates, and critical notices. Manages deadlines, overdue states, and reminders.
 */

import {
  CommunicationAcknowledgement,
  CommunicationType,
} from '../../types/communication';
import { SEED_ACKNOWLEDGEMENTS } from '../../db/communicationSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_communication_acknowledgements_v1';

export class AcknowledgementService {
  private acknowledgements: CommunicationAcknowledgement[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.acknowledgements = JSON.parse(stored);
      } else {
        this.acknowledgements = [...SEED_ACKNOWLEDGEMENTS];
        this.saveToStorage();
      }
    } catch {
      this.acknowledgements = [...SEED_ACKNOWLEDGEMENTS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.acknowledgements));
    } catch {
      // quota handling
    }
  }

  public getAcknowledgements(
    organizationId: string,
    communicationId?: string,
    recipientId?: string,
    filter?: 'ALL' | 'ACKNOWLEDGED' | 'PENDING' | 'OVERDUE'
  ): CommunicationAcknowledgement[] {
    const now = new Date();
    let result = this.acknowledgements.filter((a) => a.organizationId === organizationId);

    if (communicationId) {
      result = result.filter((a) => a.communicationId === communicationId);
    }
    if (recipientId) {
      result = result.filter((a) => a.recipientId === recipientId);
    }

    if (filter === 'ACKNOWLEDGED') {
      result = result.filter((a) => a.isAcknowledged);
    } else if (filter === 'PENDING') {
      result = result.filter((a) => !a.isAcknowledged);
    } else if (filter === 'OVERDUE') {
      result = result.filter((a) => !a.isAcknowledged && a.dueDate && new Date(a.dueDate) < now);
    }

    return result.sort((a, b) => {
      if (a.isAcknowledged === b.isAcknowledged) {
        return (a.dueDate ? new Date(a.dueDate).getTime() : 0) - (b.dueDate ? new Date(b.dueDate).getTime() : 0);
      }
      return a.isAcknowledged ? 1 : -1;
    });
  }

  public getByRecipientAndCommunication(
    communicationId: string,
    recipientId: string
  ): CommunicationAcknowledgement | undefined {
    return this.acknowledgements.find(
      (a) => a.communicationId === communicationId && a.recipientId === recipientId
    );
  }

  /**
   * Registers acknowledgement requirements for a published communication.
   */
  public registerRequirements(params: {
    communicationId: string;
    communicationNumber: string;
    communicationTitle: string;
    communicationType: CommunicationType;
    organizationId: string;
    recipients: Array<{
      recipientId: string;
      recipientName: string;
      recipientRole: any;
      studentName?: string;
    }>;
    isRequired: boolean;
    dueDate?: string;
  }): void {
    const now = new Date();
    const isOverdue = params.dueDate ? new Date(params.dueDate) < now : false;

    for (const r of params.recipients) {
      const exists = this.acknowledgements.some(
        (a) => a.communicationId === params.communicationId && a.recipientId === r.recipientId
      );
      if (exists) continue;

      this.acknowledgements.push({
        id: `ack_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        communicationId: params.communicationId,
        communicationNumber: params.communicationNumber,
        communicationTitle: params.communicationTitle,
        communicationType: params.communicationType,
        organizationId: params.organizationId,
        recipientId: r.recipientId,
        recipientName: r.recipientName,
        recipientRole: r.recipientRole,
        studentName: r.studentName,
        isRequired: params.isRequired,
        isAcknowledged: false,
        dueDate: params.dueDate,
        isOverdue,
        reminderSentCount: 0,
      });
    }

    this.saveToStorage();
  }

  /**
   * Submits an acknowledgement signature and optional comment.
   */
  public submitAcknowledgement(params: {
    communicationId: string;
    recipientId: string;
    acknowledgedBy: string;
    responseNote?: string;
    session?: UserSession;
  }): { success: boolean; acknowledgement?: CommunicationAcknowledgement; error?: string } {
    const ack = this.acknowledgements.find(
      (a) => a.communicationId === params.communicationId && a.recipientId === params.recipientId
    );
    if (!ack) {
      return { success: false, error: 'Acknowledgement requirement not found for this user and communication' };
    }

    const now = new Date().toISOString();
    ack.isAcknowledged = true;
    ack.acknowledgedAt = now;
    ack.acknowledgedBy = params.acknowledgedBy;
    ack.responseNote = params.responseNote;

    this.saveToStorage();

    // Log immutable audit record
    try {
      if (params.session) {
        auditService.log(
          params.session,
          'edit' as any,
          'communication_acknowledgements' as any,
          ack.id,
          `${ack.communicationNumber} acknowledged by ${params.acknowledgedBy}`
        );
      }
    } catch {
      // audit logging fallback
    }

    return { success: true, acknowledgement: ack };
  }

  /**
   * Dispatch reminders to all recipients with pending acknowledgements.
   */
  public sendReminders(communicationId: string): { remindersDispatched: number } {
    let count = 0;
    const now = new Date().toISOString();

    for (const ack of this.acknowledgements) {
      if (ack.communicationId === communicationId && !ack.isAcknowledged) {
        ack.reminderSentCount += 1;
        ack.lastReminderSentAt = now;
        count++;
      }
    }

    if (count > 0) {
      this.saveToStorage();
    }
    return { remindersDispatched: count };
  }

  public getSummary(organizationId: string, communicationId?: string) {
    const acks = this.getAcknowledgements(organizationId, communicationId);
    const required = acks.filter((a) => a.isRequired);
    const acknowledged = required.filter((a) => a.isAcknowledged);
    const pending = required.filter((a) => !a.isAcknowledged);
    const overdue = pending.filter((a) => a.dueDate && new Date(a.dueDate) < new Date());

    const rate = required.length > 0 ? Math.round((acknowledged.length / required.length) * 100) : 100;

    return {
      totalRequired: required.length,
      acknowledgedCount: acknowledged.length,
      pendingCount: pending.length,
      overdueCount: overdue.length,
      acknowledgementRatePercent: rate,
    };
  }

  public resetToSeeds(): void {
    this.acknowledgements = [...SEED_ACKNOWLEDGEMENTS];
    this.saveToStorage();
  }
}

export const acknowledgementService = new AcknowledgementService();

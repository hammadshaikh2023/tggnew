/**
 * The Great Garden School OS - Circular Service
 * Phase 19A: Institutional circulars, reference codes, formal approvals,
 * acknowledgement tracking, and official PDF-ready documents.
 */

import {
  SchoolCircular,
  CircularStatus,
  CommunicationAudienceRule,
} from '../../types/communication';
import { SEED_CIRCULARS } from '../../db/communicationSeeds';
import { audienceResolutionService } from './audienceResolutionService';
import { channelAdapterService } from './channelAdapterService';
import { acknowledgementService } from './acknowledgementService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_school_circulars_v1';

export class CircularService {
  private circulars: SchoolCircular[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.circulars = JSON.parse(stored);
      } else {
        this.circulars = [...SEED_CIRCULARS];
        this.saveToStorage();
      }
    } catch {
      this.circulars = [...SEED_CIRCULARS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.circulars));
    } catch {
      // storage quota handling
    }
  }

  public getCirculars(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: CircularStatus;
      approvalStatus?: string;
      requiresAcknowledgement?: boolean;
      searchQuery?: string;
      targetRole?: string;
    }
  ): SchoolCircular[] {
    let result = this.circulars.filter((c) => c.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'all') {
        result = result.filter((c) => c.campusId === 'all' || c.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((c) => c.status === filters.status);
      }
      if (filters.approvalStatus) {
        result = result.filter((c) => c.approvalStatus === filters.approvalStatus);
      }
      if (filters.requiresAcknowledgement !== undefined) {
        result = result.filter((c) => c.requiresAcknowledgement === filters.requiresAcknowledgement);
      }
      if (filters.targetRole) {
        result = result.filter((c) =>
          c.audienceRule.targetRoles.includes(filters.targetRole as any)
        );
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        result = result.filter(
          (c) =>
            c.subject.toLowerCase().includes(query) ||
            c.circularNumber.toLowerCase().includes(query) ||
            c.referenceCode.toLowerCase().includes(query) ||
            (c.summary && c.summary.toLowerCase().includes(query)) ||
            c.issuerName.toLowerCase().includes(query)
        );
      }
    }

    return result.sort(
      (a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()
    );
  }

  public getCircularById(organizationId: string, id: string): SchoolCircular | undefined {
    return this.circulars.find((c) => c.organizationId === organizationId && c.id === id);
  }

  public generateCircularNumber(): string {
    const year = new Date().getFullYear();
    const count = this.circulars.length + 1;
    return `TGG-CIR-${year}-${count.toString().padStart(6, '0')}`;
  }

  public createCircular(
    circularData: Omit<SchoolCircular, 'id' | 'circularNumber' | 'createdAt' | 'updatedAt' | 'stats'>,
    currentUser: UserSession
  ): SchoolCircular {
    const now = new Date().toISOString();
    const newCircular: SchoolCircular = {
      ...circularData,
      id: `cir_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      circularNumber: this.generateCircularNumber(),
      stats: {
        totalRecipients: 0,
        acknowledgedCount: 0,
        pendingCount: 0,
        readCount: 0,
      },
      createdAt: now,
      updatedAt: now,
    };

    // Auto-resolve audience snapshot
    const snapshot = audienceResolutionService.generateSnapshot(
      newCircular.organizationId,
      newCircular.audienceRule,
      'AT_SCHEDULE_TIME'
    );
    newCircular.audienceSnapshot = snapshot;
    newCircular.stats.totalRecipients = snapshot.totalRecipientCount;
    newCircular.stats.pendingCount = snapshot.totalRecipientCount;

    this.circulars.unshift(newCircular);
    this.saveToStorage();

    auditService.log(
      currentUser,
      'create',
      'communication',
      newCircular.id,
      newCircular.subject,
      {
        circularNumber: newCircular.circularNumber,
        referenceCode: newCircular.referenceCode,
      }
    );

    return newCircular;
  }

  public updateCircular(
    id: string,
    updates: Partial<SchoolCircular>,
    currentUser: UserSession
  ): SchoolCircular {
    const index = this.circulars.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Circular not found');

    const updated: SchoolCircular = {
      ...this.circulars[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.circulars[index] = updated;
    this.saveToStorage();

    auditService.log(
      currentUser,
      'edit',
      'communication',
      updated.id,
      updated.subject,
      updates
    );

    return updated;
  }

  public approveCircular(id: string, currentUser: UserSession): SchoolCircular {
    const circular = this.circulars.find((c) => c.id === id);
    if (!circular) throw new Error('Circular not found');

    const now = new Date().toISOString();
    circular.approvalStatus = 'APPROVED';
    circular.approvedBy = currentUser.fullName || currentUser.name || 'Admin';
    circular.approvedAt = now;
    circular.updatedAt = now;

    this.saveToStorage();

    auditService.log(
      currentUser,
      'approve',
      'communication',
      circular.id,
      circular.subject,
      { approvedBy: circular.approvedBy }
    );

    return circular;
  }

  public publishCircular(id: string, currentUser: UserSession): SchoolCircular {
    const circular = this.circulars.find((c) => c.id === id);
    if (!circular) throw new Error('Circular not found');

    const now = new Date().toISOString();
    circular.status = 'PUBLISHED';
    circular.approvalStatus = 'APPROVED';
    circular.updatedAt = now;

    // Resolve audience snapshot
    const snapshot = audienceResolutionService.generateSnapshot(
      circular.organizationId,
      circular.audienceRule,
      'AT_SEND_TIME'
    );
    circular.audienceSnapshot = snapshot;
    circular.stats.totalRecipients = snapshot.totalRecipientCount;
    circular.stats.pendingCount = snapshot.totalRecipientCount;

    // Dispatch deliveries via In-App & Email
    channelAdapterService.batchDispatch({
      communicationId: circular.id,
      communicationNumber: circular.circularNumber,
      communicationType: 'CIRCULAR',
      organizationId: circular.organizationId,
      recipients: snapshot.recipients,
      channels: ['IN_APP', 'EMAIL'],
      title: `[Circular ${circular.referenceCode}] ${circular.subject}`,
      message: circular.summary || circular.body.slice(0, 160),
    });

    // If acknowledgement required, auto-initialize acknowledgement records
    if (circular.requiresAcknowledgement) {
      acknowledgementService.registerRequirements({
        communicationId: circular.id,
        communicationNumber: circular.circularNumber,
        communicationTitle: circular.subject,
        communicationType: 'CIRCULAR',
        organizationId: circular.organizationId,
        recipients: snapshot.recipients,
        isRequired: true,
        dueDate: circular.acknowledgementDeadline,
      });
    }

    this.saveToStorage();

    auditService.log(
      currentUser,
      'publish',
      'communication',
      circular.id,
      circular.subject,
      {
        circularNumber: circular.circularNumber,
        recipientsCount: snapshot.totalRecipientCount,
        requiresAcknowledgement: circular.requiresAcknowledgement,
      }
    );

    return circular;
  }

  public syncAcknowledgementStats(circularId: string): void {
    const circular = this.circulars.find((c) => c.id === circularId);
    if (!circular) return;

    const acks = acknowledgementService.getAcknowledgements(circular.organizationId, circularId);
    const acknowledgedCount = acks.filter((a) => a.isAcknowledged).length;
    const pendingCount = acks.filter((a) => !a.isAcknowledged).length;

    circular.stats.acknowledgedCount = acknowledgedCount;
    circular.stats.pendingCount = pendingCount;
    circular.stats.totalRecipients = acks.length;
    this.saveToStorage();
  }

  public archiveCircular(id: string, currentUser: UserSession): SchoolCircular {
    return this.updateCircular(id, { status: 'ARCHIVED' }, currentUser);
  }
}

export const circularService = new CircularService();

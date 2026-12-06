/**
 * The Great Garden School OS - Announcement Service
 * Phase 19A: Institutional announcements, multi-channel broadcast,
 * approval workflow, scheduling, and read receipt tracking.
 */

import {
  SchoolAnnouncement,
  AnnouncementStatus,
  CommunicationPriority,
  CommunicationAudienceRule,
  CommunicationChannel,
} from '../../types/communication';
import { SEED_ANNOUNCEMENTS } from '../../db/communicationSeeds';
import { audienceResolutionService } from './audienceResolutionService';
import { channelAdapterService } from './channelAdapterService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_school_announcements_v1';

export class AnnouncementService {
  private announcements: SchoolAnnouncement[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.announcements = JSON.parse(stored);
      } else {
        this.announcements = [...SEED_ANNOUNCEMENTS];
        this.saveToStorage();
      }
    } catch {
      this.announcements = [...SEED_ANNOUNCEMENTS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.announcements));
    } catch {
      // quota handling
    }
  }

  public getAnnouncements(
    organizationId: string,
    filters?: {
      campusId?: string;
      category?: string;
      status?: AnnouncementStatus;
      priority?: CommunicationPriority;
      searchQuery?: string;
      targetRole?: string;
    }
  ): SchoolAnnouncement[] {
    let result = this.announcements.filter((a) => a.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'all') {
        result = result.filter((a) => a.campusId === 'all' || a.campusId === filters.campusId);
      }
      if (filters.category && filters.category !== 'ALL') {
        result = result.filter((a) => a.category === filters.category);
      }
      if (filters.status) {
        result = result.filter((a) => a.status === filters.status);
      }
      if (filters.priority) {
        result = result.filter((a) => a.priority === filters.priority);
      }
      if (filters.targetRole) {
        result = result.filter((a) =>
          a.audienceRule.targetRoles.includes(filters.targetRole as any)
        );
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        result = result.filter(
          (a) =>
            a.title.toLowerCase().includes(query) ||
            a.announcementNumber.toLowerCase().includes(query) ||
            a.summary.toLowerCase().includes(query) ||
            a.body.toLowerCase().includes(query) ||
            a.authorName.toLowerCase().includes(query)
        );
      }
    }

    return result.sort(
      (a, b) => new Date(b.publishAt || b.createdAt).getTime() - new Date(a.publishAt || a.createdAt).getTime()
    );
  }

  public getAnnouncementById(organizationId: string, id: string): SchoolAnnouncement | undefined {
    return this.announcements.find((a) => a.organizationId === organizationId && a.id === id);
  }

  public generateAnnouncementNumber(): string {
    const year = new Date().getFullYear();
    const count = this.announcements.length + 1;
    return `TGG-ANN-${year}-${count.toString().padStart(6, '0')}`;
  }

  public createAnnouncement(
    announcementData: Omit<SchoolAnnouncement, 'id' | 'announcementNumber' | 'createdAt' | 'updatedAt' | 'stats'>,
    currentUser: UserSession
  ): SchoolAnnouncement {
    const now = new Date().toISOString();
    const newAnnouncement: SchoolAnnouncement = {
      ...announcementData,
      id: `ann_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      announcementNumber: this.generateAnnouncementNumber(),
      stats: {
        totalRecipients: 0,
        deliveredCount: 0,
        readCount: 0,
        acknowledgedCount: 0,
        failedCount: 0,
      },
      createdAt: now,
      updatedAt: now,
    };

    // Auto-resolve audience snapshot
    const snapshot = audienceResolutionService.generateSnapshot(
      newAnnouncement.organizationId,
      newAnnouncement.audienceRule,
      'AT_SCHEDULE_TIME'
    );
    newAnnouncement.audienceSnapshot = snapshot;
    newAnnouncement.stats.totalRecipients = snapshot.totalRecipientCount;

    // If published immediately, dispatch via channels
    if (newAnnouncement.status === 'PUBLISHED') {
      channelAdapterService.batchDispatch({
        communicationId: newAnnouncement.id,
        communicationNumber: newAnnouncement.announcementNumber,
        communicationType: 'ANNOUNCEMENT',
        organizationId: newAnnouncement.organizationId,
        recipients: snapshot.recipients,
        channels: newAnnouncement.channels,
        title: newAnnouncement.title,
        message: newAnnouncement.summary || newAnnouncement.body.slice(0, 140),
      });
      newAnnouncement.stats.deliveredCount = snapshot.recipients.length;
    }

    this.announcements.unshift(newAnnouncement);
    this.saveToStorage();

    auditService.log(
      currentUser,
      'create',
      'communication',
      newAnnouncement.id,
      newAnnouncement.title,
      {
        announcementNumber: newAnnouncement.announcementNumber,
        status: newAnnouncement.status,
        recipientsCount: newAnnouncement.stats.totalRecipients,
      }
    );

    return newAnnouncement;
  }

  public updateAnnouncement(
    id: string,
    updates: Partial<SchoolAnnouncement>,
    currentUser: UserSession
  ): SchoolAnnouncement {
    const index = this.announcements.findIndex((a) => a.id === id);
    if (index === -1) {
      throw new Error(`Announcement ${id} not found`);
    }

    const updated: SchoolAnnouncement = {
      ...this.announcements[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.announcements[index] = updated;
    this.saveToStorage();

    auditService.log(
      currentUser,
      'edit',
      'communication',
      updated.id,
      updated.title,
      updates
    );

    return updated;
  }

  public approveAnnouncement(
    id: string,
    currentUser: UserSession
  ): SchoolAnnouncement {
    const announcement = this.announcements.find((a) => a.id === id);
    if (!announcement) throw new Error('Announcement not found');

    const now = new Date().toISOString();
    announcement.status = 'APPROVED';
    announcement.approvedBy = currentUser.fullName || currentUser.name || 'Admin';
    announcement.approvedAt = now;
    announcement.updatedAt = now;

    this.saveToStorage();

    auditService.log(
      currentUser,
      'approve',
      'communication',
      announcement.id,
      announcement.title,
      { approvedBy: announcement.approvedBy }
    );

    return announcement;
  }

  public publishAnnouncement(
    id: string,
    currentUser: UserSession
  ): SchoolAnnouncement {
    const announcement = this.announcements.find((a) => a.id === id);
    if (!announcement) throw new Error('Announcement not found');

    const now = new Date().toISOString();
    announcement.status = 'PUBLISHED';
    announcement.publishAt = now;
    announcement.updatedAt = now;

    // Resolve audience snapshot
    const snapshot = audienceResolutionService.generateSnapshot(
      announcement.organizationId,
      announcement.audienceRule,
      'AT_SEND_TIME'
    );
    announcement.audienceSnapshot = snapshot;
    announcement.stats.totalRecipients = snapshot.totalRecipientCount;

    // Dispatch deliveries
    channelAdapterService.batchDispatch({
      communicationId: announcement.id,
      communicationNumber: announcement.announcementNumber,
      communicationType: 'ANNOUNCEMENT',
      organizationId: announcement.organizationId,
      recipients: snapshot.recipients,
      channels: announcement.channels,
      title: announcement.title,
      message: announcement.summary || announcement.body.slice(0, 140),
    });
    announcement.stats.deliveredCount = snapshot.recipients.length;

    this.saveToStorage();

    auditService.log(
      currentUser,
      'publish',
      'communication',
      announcement.id,
      announcement.title,
      {
        recipientsCount: snapshot.totalRecipientCount,
        channels: announcement.channels,
      }
    );

    return announcement;
  }

  public recordRead(id: string, recipientId: string): void {
    const announcement = this.announcements.find((a) => a.id === id);
    if (announcement) {
      announcement.stats.readCount += 1;
      this.saveToStorage();
      channelAdapterService.markAsRead(id, recipientId);
    }
  }

  public archiveAnnouncement(id: string, currentUser: UserSession): SchoolAnnouncement {
    return this.updateAnnouncement(id, { status: 'ARCHIVED' }, currentUser);
  }

  public deleteAnnouncement(id: string, currentUser: UserSession): void {
    const index = this.announcements.findIndex((a) => a.id === id);
    if (index === -1) throw new Error('Announcement not found');

    const announcement = this.announcements[index];
    this.announcements.splice(index, 1);
    this.saveToStorage();

    auditService.log(
      currentUser,
      'delete',
      'communication',
      id,
      announcement.announcementNumber
    );
  }
}

export const announcementService = new AnnouncementService();

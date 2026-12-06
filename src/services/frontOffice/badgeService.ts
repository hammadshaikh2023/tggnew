/**
 * The Great Garden School OS - Visitor Badge Service
 * Phase 19B: Physical badge allocation, QR token issuance, pass verification,
 * and badge return / revocation lifecycle.
 */

import { VisitorBadge, BadgeStatus, BadgeType, VisitorType } from '../../types/frontOffice';
import { SEED_VISITOR_BADGES } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_front_office_badges_v1';

export class BadgeService {
  private badges: VisitorBadge[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.badges = JSON.parse(stored);
      } else {
        this.badges = [...SEED_VISITOR_BADGES];
        this.saveToStorage();
      }
    } catch {
      this.badges = [...SEED_VISITOR_BADGES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.badges));
    } catch {
      // ignore
    }
  }

  public generateBadgeNumber(organizationId: string): string {
    const count = this.badges.filter((b) => b.organizationId === organizationId).length + 1;
    return `BDG-${String(count).padStart(4, '0')}`;
  }

  public getBadges(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: BadgeStatus;
      badgeType?: BadgeType;
      searchQuery?: string;
    }
  ): VisitorBadge[] {
    let result = this.badges.filter((b) => b.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((b) => b.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((b) => b.status === filters.status);
      }
      if (filters.badgeType) {
        result = result.filter((b) => b.badgeType === filters.badgeType);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (b) =>
            b.badgeNumber.toLowerCase().includes(query) ||
            b.visitorName.toLowerCase().includes(query) ||
            b.hostName.toLowerCase().includes(query) ||
            b.purpose.toLowerCase().includes(query) ||
            (b.organizationOrCompany && b.organizationOrCompany.toLowerCase().includes(query))
        );
      }
    }

    return result.sort((a, b) => b.issueTime.localeCompare(a.issueTime));
  }

  public getBadgeById(organizationId: string, id: string): VisitorBadge | undefined {
    return this.badges.find((b) => b.id === id && b.organizationId === organizationId);
  }

  public getBadgeByNumber(organizationId: string, badgeNumber: string): VisitorBadge | undefined {
    return this.badges.find((b) => b.badgeNumber === badgeNumber && b.organizationId === organizationId);
  }

  public issueBadge(
    data: {
      organizationId: string;
      campusId: string;
      campusName: string;
      visitorId: string;
      visitorName: string;
      visitorType: VisitorType;
      organizationOrCompany?: string;
      badgeType: BadgeType;
      hostName: string;
      purpose: string;
      allowedZones: string[];
      escortRequired: boolean;
      expiryHours?: number;
    },
    session: UserSession
  ): VisitorBadge {
    const now = new Date();
    const issueTime = now.toISOString();
    const expiryHours = data.expiryHours || 8;
    const expiryDate = new Date(now.getTime() + expiryHours * 60 * 60 * 1000);
    const expiryTime = expiryDate.toISOString();

    const badgeNumber = this.generateBadgeNumber(data.organizationId);
    const tokenHash = Math.random().toString(36).substr(2, 8).toUpperCase();
    const qrToken = `TGG-VPASS:${badgeNumber}:${tokenHash}`;

    const newBadge: VisitorBadge = {
      id: `bdg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      badgeNumber,
      organizationId: data.organizationId,
      campusId: data.campusId,
      campusName: data.campusName,
      visitorId: data.visitorId,
      visitorName: data.visitorName,
      visitorType: data.visitorType,
      organizationOrCompany: data.organizationOrCompany,
      badgeType: data.badgeType,
      hostName: data.hostName,
      purpose: data.purpose,
      allowedZones: data.allowedZones,
      escortRequired: data.escortRequired,
      qrToken,
      issueTime,
      expiryTime,
      status: 'ACTIVE',
      createdAt: issueTime,
      updatedAt: issueTime,
    };

    this.badges.unshift(newBadge);
    this.saveToStorage();

    auditService.logAction(
      session,
      'create',
      'visitor_badges',
      newBadge.id,
      `Issued visitor badge ${newBadge.badgeNumber} (${newBadge.badgeType}) to ${newBadge.visitorName}`,
      { organizationId: data.organizationId, campusId: data.campusId }
    );

    return newBadge;
  }

  public returnBadge(id: string, session: UserSession): VisitorBadge | null {
    const index = this.badges.findIndex((b) => b.id === id && b.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.badges[index];
    const updated: VisitorBadge = {
      ...existing,
      status: 'RETURNED',
      returnTime: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.badges[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'visitor_badges',
      id,
      `Returned visitor badge ${updated.badgeNumber} from ${updated.visitorName}`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public revokeBadge(id: string, reason: string, session: UserSession): VisitorBadge | null {
    const index = this.badges.findIndex((b) => b.id === id && b.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.badges[index];
    const updated: VisitorBadge = {
      ...existing,
      status: 'REVOKED',
      updatedAt: new Date().toISOString(),
    };

    this.badges[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'visitor_badges',
      id,
      `Revoked visitor badge ${updated.badgeNumber} (${reason})`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public markLostBadge(id: string, session: UserSession): VisitorBadge | null {
    const index = this.badges.findIndex((b) => b.id === id && b.organizationId === session.organizationId);
    if (index === -1) return null;

    const existing = this.badges[index];
    const updated: VisitorBadge = {
      ...existing,
      status: 'LOST',
      updatedAt: new Date().toISOString(),
    };

    this.badges[index] = updated;
    this.saveToStorage();

    auditService.logAction(
      session,
      'manage',
      'visitor_badges',
      id,
      `Marked visitor badge ${updated.badgeNumber} as LOST`,
      { organizationId: session.organizationId }
    );

    return updated;
  }

  public validateQrToken(
    token: string,
    organizationId: string
  ): {
    valid: boolean;
    reason?: string;
    badge?: VisitorBadge;
  } {
    if (!token || !token.startsWith('TGG-VPASS:')) {
      return { valid: false, reason: 'Invalid pass token prefix or format.' };
    }

    const badge = this.badges.find((b) => b.qrToken === token && b.organizationId === organizationId);
    if (!badge) {
      return { valid: false, reason: 'Pass token not found in school badge registry.' };
    }

    if (badge.status === 'REVOKED') {
      return { valid: false, reason: 'Badge has been formally revoked by administration.', badge };
    }

    if (badge.status === 'RETURNED') {
      return { valid: false, reason: 'Badge has already been checked out and returned.', badge };
    }

    if (badge.status === 'LOST') {
      return { valid: false, reason: 'Badge has been flagged as LOST.', badge };
    }

    const now = new Date();
    const expiry = new Date(badge.expiryTime);
    if (now > expiry) {
      return { valid: false, reason: `Pass expired at ${badge.expiryTime}.`, badge };
    }

    return { valid: true, badge };
  }
}

export const badgeService = new BadgeService();

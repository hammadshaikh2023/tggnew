/**
 * The Great Garden School OS - Super Admin Security, Threat Detection & 2FA Service
 */

import { SaaSSecurityAlert } from '../../types/saas';
import { SEED_SECURITY_ALERTS } from '../../db/saas-seeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

export interface ActiveSessionRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: string;
  schoolName: string;
  ipAddress: string;
  device: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface RateLimitRule {
  id: string;
  pathPattern: string;
  maxRequestsPerMinute: number;
  burstAllowance: number;
  action: 'throttle' | 'block' | 'challenge_2fa';
  isActive: boolean;
}

class SecurityService {
  private alerts: SaaSSecurityAlert[] = [...SEED_SECURITY_ALERTS];
  private activeSessions: ActiveSessionRecord[] = [
    {
      id: 'sess_1',
      userId: 'usr_super_admin_01',
      userName: 'Alexander Wright',
      userEmail: 'director@thegreatgarden.edu',
      role: 'Super Admin',
      schoolName: 'The Great Garden (HQ)',
      ipAddress: '192.168.1.100',
      device: 'MacBook Pro / Chrome 128 (macOS Sonoma)',
      location: 'Metropolis, CA, USA',
      lastActive: 'Active now',
      isCurrent: true,
    },
    {
      id: 'sess_2',
      userId: 'usr_admin_01',
      userName: 'Victoria Sterling',
      userEmail: 'admin.main@thegreatgarden.edu',
      role: 'School Admin',
      schoolName: 'The Great Garden',
      ipAddress: '192.168.1.105',
      device: 'ThinkPad X1 / Firefox 129 (Ubuntu)',
      location: 'Metropolis, CA, USA',
      lastActive: '5 mins ago',
      isCurrent: false,
    },
    {
      id: 'sess_3',
      userId: 'usr_dean_02',
      userName: 'Dr. Arthur Sterling',
      userEmail: 'dean@oakwoodprep.org',
      role: 'School Admin',
      schoolName: 'Oakwood International Academy',
      ipAddress: '72.14.201.88',
      device: 'Dell XPS 15 / Chrome 128 (Windows 11)',
      location: 'Boston, MA, USA',
      lastActive: '18 mins ago',
      isCurrent: false,
    },
  ];

  private rateLimitRules: RateLimitRule[] = [
    {
      id: 'rl_1',
      pathPattern: '/api/v1/auth/login',
      maxRequestsPerMinute: 5,
      burstAllowance: 10,
      action: 'challenge_2fa',
      isActive: true,
    },
    {
      id: 'rl_2',
      pathPattern: '/api/v1/attendance/*',
      maxRequestsPerMinute: 300,
      burstAllowance: 600,
      action: 'throttle',
      isActive: true,
    },
    {
      id: 'rl_3',
      pathPattern: '/api/v1/export/*',
      maxRequestsPerMinute: 10,
      burstAllowance: 20,
      action: 'block',
      isActive: true,
    },
  ];

  private blacklistedIPs: string[] = ['185.220.101.5', '194.26.29.112'];
  private listeners: Array<() => void> = [];

  public getAlerts(): SaaSSecurityAlert[] {
    return this.alerts;
  }

  public getActiveSessions(): ActiveSessionRecord[] {
    return this.activeSessions;
  }

  public getRateLimitRules(): RateLimitRule[] {
    return this.rateLimitRules;
  }

  public getBlacklistedIPs(): string[] {
    return this.blacklistedIPs;
  }

  public resolveAlert(alertId: string, actor?: UserSession | null) {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (!alert) return;
    alert.isResolved = true;
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: alert.schoolId || 'org_the_great_garden',
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'SECURITY_POLICY_CHANGED' as any,
        entityType: 'SecurityAlert',
        entityId: alert.id,
        entityName: alert.type,
        previousState: { isResolved: false },
        newState: { isResolved: true },
        changesSummary: `Resolved security incident: ${alert.details}`,
        status: 'SUCCESS',
      });
    }
  }

  public terminateSession(sessionId: string, actor?: UserSession | null) {
    const session = this.activeSessions.find((s) => s.id === sessionId);
    if (!session) return;

    this.activeSessions = this.activeSessions.filter((s) => s.id !== sessionId);
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: 'org_the_great_garden',
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'SECURITY_POLICY_CHANGED' as any,
        entityType: 'UserSession',
        entityId: session.id,
        entityName: `${session.userName} (${session.userEmail})`,
        previousState: { active: true },
        newState: { active: false, revokedAt: new Date().toISOString() },
        changesSummary: `Revoked active session for ${session.userName} from IP ${session.ipAddress}.`,
        status: 'SUCCESS',
      });
    }
  }

  public toggleIPBlacklist(ip: string) {
    if (this.blacklistedIPs.includes(ip)) {
      this.blacklistedIPs = this.blacklistedIPs.filter((i) => i !== ip);
    } else {
      this.blacklistedIPs = [...this.blacklistedIPs, ip];
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    listener();
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const securityService = new SecurityService();

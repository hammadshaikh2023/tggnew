/**
 * The Great Garden School OS - SaaS Platform Infrastructure Management Service
 * Controls Storage Quotas, API Keys, AI Allocation, System Logs, Support, Announcements & Backups.
 */

import {
  SaaSStorageUsage,
  SaaSNotificationUsage,
  SaaSApiKey,
  SaaSBackupRecord,
  SaaSSystemLog,
  SaaSAnnouncement,
  SaaSSupportTicket,
} from '../../types/saas';
import {
  SEED_STORAGE_USAGE,
  SEED_NOTIFICATION_USAGE,
  SEED_API_KEYS,
  SEED_BACKUPS,
  SEED_SYSTEM_LOGS,
  SEED_ANNOUNCEMENTS,
  SEED_SUPPORT_TICKETS,
} from '../../db/saas-seeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

export interface MaintenanceSettings {
  isEnabled: boolean;
  isGlobalMaintenance?: boolean;
  title: string;
  message: string;
  allowedIps: string[];
  estimatedEndTime?: string;
  suspendedSchoolIds?: string[];
}

export interface BrandingSettings {
  platformName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  supportEmail: string;
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
  customCss?: string;
}

export interface AiManagementSettings {
  globalModel: string;
  temperature: number;
  maxOutputTokens: number;
  totalTokensConsumedThisMonth: number;
  monthlyQuotaCap: number;
  isAiEnabledGlobally: boolean;
  perSchoolQuotas: Record<string, { used: number; cap: number }>;
}

class SaasPlatformService {
  private storageUsage: SaaSStorageUsage[] = [...SEED_STORAGE_USAGE];
  private notificationUsage: SaaSNotificationUsage[] = [...SEED_NOTIFICATION_USAGE];
  private apiKeys: SaaSApiKey[] = [...SEED_API_KEYS];
  private backups: SaaSBackupRecord[] = [...SEED_BACKUPS];
  private systemLogs: SaaSSystemLog[] = [...SEED_SYSTEM_LOGS];
  private announcements: SaaSAnnouncement[] = [...SEED_ANNOUNCEMENTS];
  private supportTickets: SaaSSupportTicket[] = [...SEED_SUPPORT_TICKETS];

  private maintenance: MaintenanceSettings = {
    isEnabled: false,
    isGlobalMaintenance: false,
    title: 'Scheduled Platform Maintenance Window',
    message: 'The Great Garden School OS is currently undergoing scheduled platform optimization. We will be back online shortly.',
    allowedIps: ['192.168.1.100'],
    estimatedEndTime: 'Sunday 04:00 AM UTC',
    suspendedSchoolIds: [],
  };

  private branding: BrandingSettings = {
    platformName: 'The Great Garden School OS',
    tagline: 'Enterprise Multi-Campus Educational Operating System',
    logoUrl: '/assets/tgg-crest.svg',
    primaryColor: '#059669',
    accentColor: '#10b981',
    supportEmail: 'superadmin@thegreatgarden.edu',
    privacyPolicyUrl: 'https://thegreatgarden.edu/privacy',
    termsOfServiceUrl: 'https://thegreatgarden.edu/terms',
  };

  private aiSettings: AiManagementSettings = {
    globalModel: 'gemini-2.5-flash',
    temperature: 0.7,
    maxOutputTokens: 2048,
    totalTokensConsumedThisMonth: 1342800,
    monthlyQuotaCap: 10000000,
    isAiEnabledGlobally: true,
    perSchoolQuotas: {
      org_the_great_garden: { used: 840000, cap: 5000000 },
      org_oakwood_prep: { used: 412000, cap: 1000000 },
      org_st_jude_grammar: { used: 90800, cap: 250000 },
    },
  };

  private listeners: Array<() => void> = [];

  public getStorageUsage(): SaaSStorageUsage[] {
    return this.storageUsage;
  }

  public getNotificationUsage(): SaaSNotificationUsage[] {
    return this.notificationUsage;
  }

  public getApiKeys(): SaaSApiKey[] {
    return this.apiKeys;
  }

  public getBackups(): SaaSBackupRecord[] {
    return this.backups;
  }

  public getSystemLogs(): SaaSSystemLog[] {
    return this.systemLogs;
  }

  public getAnnouncements(): SaaSAnnouncement[] {
    return this.announcements;
  }

  public getSupportTickets(): SaaSSupportTicket[] {
    return this.supportTickets;
  }

  public getMaintenance(): MaintenanceSettings {
    return this.maintenance;
  }

  public getBranding(): BrandingSettings {
    return this.branding;
  }

  public getAiSettings(): AiManagementSettings {
    return this.aiSettings;
  }

  public createApiKey(payload: { schoolId: string; schoolName: string; name: string; scopes: string[] }, actor?: UserSession | null): SaaSApiKey {
    const newKey: SaaSApiKey = {
      id: `key_${Date.now().toString(36)}`,
      schoolId: payload.schoolId,
      schoolName: payload.schoolName,
      name: payload.name,
      keyPrefix: `tgg_live_${Math.random().toString(36).substring(2, 6)}_${Math.random().toString(36).substring(2, 6)}`,
      scopes: payload.scopes,
      createdAt: new Date().toISOString(),
      status: 'active',
    };

    this.apiKeys = [newKey, ...this.apiKeys];
    this.notify();
    return newKey;
  }

  public revokeApiKey(keyId: string) {
    const key = this.apiKeys.find((k) => k.id === keyId);
    if (!key) return;
    key.status = 'revoked';
    this.notify();
  }

  public triggerBackup(
    schoolId: string = 'org_the_great_garden',
    schoolName: string = 'The Great Garden Multi-Cluster',
    type: 'full' | 'incremental' | 'schema_only' = 'full',
    actor?: UserSession | null
  ): SaaSBackupRecord {
    const newBackup: SaaSBackupRecord = {
      id: `bkp_${Date.now().toString(36)}`,
      schoolId,
      schoolName,
      type,
      sizeMb: Math.round((Math.random() * 800 + 400) * 10) / 10,
      checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      backupType: type,
      status: 'completed',
      storageLocation: `s3://tgg-school-os-vault/backups/${schoolId}_${Date.now()}.tar.enc`,
      createdAt: new Date().toISOString(),
    };

    this.backups = [newBackup, ...this.backups];
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: schoolId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'BACKUP_CREATED',
        entityType: 'Backup',
        entityId: newBackup.id,
        entityName: `${type.toUpperCase()} Snapshot for ${schoolName}`,
        previousState: null,
        newState: newBackup,
        changesSummary: `Triggered encrypted ${type} database backup (${newBackup.sizeMb} MB) for ${schoolName}.`,
        status: 'SUCCESS',
      });
    }

    return newBackup;
  }

  public createAnnouncement(payload: {
    title: string;
    content: string;
    targetAudience: 'all_schools' | 'selected_tiers' | 'selected_schools';
    priority?: 'normal' | 'important' | 'urgent';
  }): SaaSAnnouncement {
    const newAnn: SaaSAnnouncement = {
      id: `ann_${Date.now().toString(36)}`,
      title: payload.title,
      content: payload.content,
      targetAudience: payload.targetAudience,
      priority: payload.priority || 'normal',
      isPublished: true,
      createdAt: new Date().toISOString(),
    };

    this.announcements = [newAnn, ...this.announcements];
    this.notify();
    return newAnn;
  }

  public replySupportTicket(ticketId: string, message: string, senderName: string = 'Super Admin') {
    const ticket = this.supportTickets.find((t) => t.id === ticketId);
    if (!ticket) return;

    ticket.replies.push({
      id: `rep_${Date.now().toString(36)}`,
      sender: 'support_admin',
      senderName,
      message,
      timestamp: new Date().toISOString(),
    });
    ticket.status = 'in_progress';
    ticket.updatedAt = new Date().toISOString();
    this.notify();
  }

  public updateMaintenance(settings: Partial<MaintenanceSettings>, actor?: UserSession | null) {
    this.maintenance = { ...this.maintenance, ...settings };
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: 'org_the_great_garden',
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'MAINTENANCE_UPDATED',
        entityType: 'MaintenanceMode',
        entityId: 'global_maintenance',
        entityName: 'Maintenance Settings',
        previousState: null,
        newState: this.maintenance,
        changesSummary: `Updated platform maintenance mode settings. Active: ${this.maintenance.isEnabled}`,
        status: 'SUCCESS',
      });
    }
  }

  public updateBranding(settings: Partial<BrandingSettings>) {
    this.branding = { ...this.branding, ...settings };
    this.notify();
  }

  public updateAiSettings(settings: Partial<AiManagementSettings>) {
    this.aiSettings = { ...this.aiSettings, ...settings };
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

export const saasPlatformService = new SaasPlatformService();

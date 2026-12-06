/**
 * The Great Garden School OS - API Client Management & Governance Service
 * Phase 22B: API keys, client scopes, rate limiting tiers, version negotiation, and security governance.
 */

import {
  ApiClient,
  ApiScope,
  RateLimitTier,
  ApiVersionConfig,
} from '../../types/integration';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const API_CLIENTS_STORAGE_KEY = 'tgg_api_clients_v1';

export const RATE_LIMIT_TIERS: Record<RateLimitTier, { limit: number; label: string; description: string }> = {
  STANDARD: {
    limit: 60,
    label: 'Standard (60 req/min)',
    description: 'General third-party integrations and standard student service webhooks.',
  },
  HIGH_VOLUME: {
    limit: 300,
    label: 'High Volume (300 req/min)',
    description: 'Attendance scanners, barcode kiosks, and cafeteria point-of-sale clients.',
  },
  PARTNER: {
    limit: 1000,
    label: 'Partner Tier (1,000 req/min)',
    description: 'Approved government MIS sync, LMS curriculum sync, and banking partners.',
  },
  INTERNAL: {
    limit: 5000,
    label: 'Internal Core (5,000 req/min)',
    description: 'Official school microservices, mobile notification engines, and edge daemons.',
  },
};

export const API_SCOPES_CATALOG: { scope: ApiScope; name: string; description: string; category: string }[] = [
  { scope: 'read:students', name: 'Read Students', description: 'View student profiles, enrollments, and guardians', category: 'Students' },
  { scope: 'write:students', name: 'Write Students', description: 'Create and update student profile records', category: 'Students' },
  { scope: 'read:academics', name: 'Read Academics', description: 'Access classes, subjects, timetables, and curricula', category: 'Academics' },
  { scope: 'write:academics', name: 'Write Academics', description: 'Create/modify classes, subjects, and assignments', category: 'Academics' },
  { scope: 'read:finance', name: 'Read Finance', description: 'Inspect fee structures, invoices, and payment receipts', category: 'Finance' },
  { scope: 'write:payments', name: 'Write Payments', description: 'Record external gateway payments and allocations', category: 'Finance' },
  { scope: 'read:attendance', name: 'Read Attendance', description: 'Query daily and session attendance records', category: 'Attendance' },
  { scope: 'write:attendance', name: 'Write Attendance', description: 'Ingest biometric and RFID attendance punches', category: 'Attendance' },
  { scope: 'read:communications', name: 'Read Communications', description: 'View circulars, notice boards, and messages', category: 'Communication' },
  { scope: 'write:communications', name: 'Write Communications', description: 'Dispatch SMS, Email, and WhatsApp templates', category: 'Communication' },
  { scope: 'read:lms', name: 'Read LMS', description: 'Access digital lessons, assignments, and submissions', category: 'LMS' },
  { scope: 'write:lms', name: 'Write LMS', description: 'Publish coursework and sync grades', category: 'LMS' },
  { scope: 'telematics:ingest', name: 'Telematics Ingest', description: 'Ingest GPS vehicle coordinates and speed alerts', category: 'Transport' },
  { scope: 'webhook:manage', name: 'Manage Webhooks', description: 'Create, update, and inspect webhook subscriptions', category: 'Webhooks' },
  { scope: 'reports:export', name: 'Reports Export', description: 'Download institutional report spreadsheets & datasets', category: 'Analytics' },
  { scope: 'admin:integrations', name: 'Admin Integrations', description: 'Full administrative rights over integration hub', category: 'System' },
];

export const API_VERSIONS: ApiVersionConfig[] = [
  {
    version: 'v1',
    releaseDate: '2026-01-01',
    status: 'ACTIVE',
    documentationUrl: '/integrations/documentation?version=v1',
    breakingChanges: [],
  },
  {
    version: 'v2',
    releaseDate: '2026-09-01',
    status: 'BETA',
    documentationUrl: '/integrations/documentation?version=v2',
    breakingChanges: [
      'Fee invoice amounts represented exclusively in integer minor units (e.g. cents/paise).',
      'Unified pagination using opaque cursor tokens (?after=cursor) replacing numeric offset.',
      'All webhook payloads require HMAC-SHA256 signature verification via X-Garden-Signature header.',
    ],
  },
];

const SEED_API_CLIENTS: ApiClient[] = [
  {
    id: 'cli_rec_01',
    organizationId: 'org-main',
    name: 'Guardian Mobile App Gateway',
    description: 'Official iOS and Android native app backend connection pool.',
    clientId: 'cli_tgg_mobile_app_prod',
    clientSecretMasked: 'tgg_sec_••••••••8190',
    secretRef: 'vault://sec_api_client_mobile_01',
    scopes: ['read:students', 'read:academics', 'read:finance', 'read:attendance', 'read:communications', 'read:lms'],
    rateLimitTier: 'INTERNAL',
    requestsPerMinuteLimit: 5000,
    currentRequestsInWindow: 342,
    status: 'ACTIVE',
    allowedOrigins: ['https://mobile.gardenschool.edu'],
    allowedIps: ['10.0.0.0/8'],
    lastUsedAt: '2026-10-12T01:15:00.000Z',
    createdBy: 'admin_sys',
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-10-12T01:15:00.000Z',
  },
  {
    id: 'cli_rec_02',
    organizationId: 'org-main',
    name: 'Turnstile RFID Attendance Scanner Kiosk',
    description: 'Campus main gate turnstiles pushing instantaneous student RFID punches.',
    clientId: 'cli_tgg_turnstile_kiosk_01',
    clientSecretMasked: 'tgg_sec_••••••••4122',
    secretRef: 'vault://sec_api_client_rfid_01',
    scopes: ['read:students', 'read:attendance', 'write:attendance'],
    rateLimitTier: 'HIGH_VOLUME',
    requestsPerMinuteLimit: 300,
    currentRequestsInWindow: 18,
    status: 'ACTIVE',
    allowedOrigins: [],
    allowedIps: ['192.168.1.50', '192.168.1.51'],
    lastUsedAt: '2026-10-12T01:10:00.000Z',
    createdBy: 'admin_sys',
    createdAt: '2026-07-15T00:00:00.000Z',
    updatedAt: '2026-10-12T01:10:00.000Z',
  },
  {
    id: 'cli_rec_03',
    organizationId: 'org-main',
    name: 'National Education MIS Sync Partner',
    description: 'Ministry of Education periodic statistical student census ingestion partner.',
    clientId: 'cli_tgg_gov_mis_sync',
    clientSecretMasked: 'tgg_sec_••••••••9931',
    secretRef: 'vault://sec_api_client_mis_01',
    scopes: ['read:students', 'read:academics', 'reports:export'],
    rateLimitTier: 'PARTNER',
    requestsPerMinuteLimit: 1000,
    currentRequestsInWindow: 0,
    status: 'ACTIVE',
    allowedOrigins: ['https://gov-mis.education.gov.pk'],
    allowedIps: ['202.142.15.0/24'],
    lastUsedAt: '2026-10-08T04:00:00.000Z',
    createdBy: 'admin_sys',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-10-08T04:00:00.000Z',
  },
];

export class ApiGovernanceService {
  private clients: ApiClient[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(API_CLIENTS_STORAGE_KEY);
        if (stored) {
          this.clients = JSON.parse(stored);
        } else {
          this.clients = [...SEED_API_CLIENTS];
          this.saveData();
        }
      } else {
        this.clients = [...SEED_API_CLIENTS];
      }
    } catch {
      this.clients = [...SEED_API_CLIENTS];
    }
  }

  private saveData(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(API_CLIENTS_STORAGE_KEY, JSON.stringify(this.clients));
      }
    } catch (e) {
      console.warn('Could not save API clients to storage', e);
    }
  }

  public getClients(organizationId: string, campusId?: string): ApiClient[] {
    return this.clients.filter((c) => {
      if (c.organizationId !== organizationId) return false;
      if (campusId && c.campusId && c.campusId !== campusId) return false;
      return true;
    });
  }

  public getClientById(id: string, organizationId?: string): ApiClient | undefined {
    const client = this.clients.find((c) => c.id === id);
    if (!client) return undefined;
    if (organizationId && client.organizationId !== organizationId) {
      return undefined;
    }
    return client;
  }

  public getClientByClientId(clientId: string, organizationId?: string): ApiClient | undefined {
    const client = this.clients.find((c) => c.clientId === clientId);
    if (!client) return undefined;
    if (organizationId && client.organizationId !== organizationId) {
      return undefined;
    }
    return client;
  }

  /**
   * Registers a new API Client with dedicated scopes and rate limit tier.
   * Generates a masked secret and stores secret reference in vault.
   */
  public createClient(
    session: UserSession,
    params: {
      organizationId: string;
      campusId?: string;
      name: string;
      description: string;
      scopes: ApiScope[];
      rateLimitTier: RateLimitTier;
      allowedOrigins?: string[];
      allowedIps?: string[];
    }
  ): { client: ApiClient; generatedSecretPlainText: string } {
    const rawSecret = `tgg_sec_${Math.random().toString(36).substring(2)}${Math.random().toString(36).substring(2)}`;
    const maskedSecret = `tgg_sec_••••••••${rawSecret.slice(-4)}`;
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    const clientId = `cli_tgg_${params.name.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 16)}_${randomSuffix}`;

    const tierInfo = RATE_LIMIT_TIERS[params.rateLimitTier];
    const now = new Date().toISOString();

    const newClient: ApiClient = {
      id: `cli_rec_${Date.now()}_${randomSuffix}`,
      organizationId: params.organizationId,
      campusId: params.campusId,
      name: params.name,
      description: params.description,
      clientId,
      clientSecretMasked: maskedSecret,
      secretRef: `vault://sec_client_${randomSuffix}`,
      scopes: params.scopes,
      rateLimitTier: params.rateLimitTier,
      requestsPerMinuteLimit: tierInfo.limit,
      currentRequestsInWindow: 0,
      status: 'ACTIVE',
      allowedOrigins: params.allowedOrigins || [],
      allowedIps: params.allowedIps || [],
      createdBy: session.fullName || session.email,
      createdAt: now,
      updatedAt: now,
    };

    this.clients.unshift(newClient);
    this.saveData();

    auditService.log(
      session,
      'API_CLIENT_CREATED' as any,
      'ApiClient' as any,
      newClient.id,
      newClient.name,
      { clientId: newClient.clientId, scopes: newClient.scopes, rateLimitTier: newClient.rateLimitTier },
      undefined,
      `Provisioned API Client: ${newClient.name} (${newClient.rateLimitTier})`
    );

    return { client: newClient, generatedSecretPlainText: rawSecret };
  }

  /**
   * Updates an existing API Client's configuration, tier, or status.
   */
  public updateClient(
    session: UserSession,
    clientId: string,
    updates: Partial<Pick<ApiClient, 'name' | 'description' | 'scopes' | 'rateLimitTier' | 'status' | 'allowedOrigins' | 'allowedIps'>>
  ): ApiClient {
    const idx = this.clients.findIndex((c) => c.id === clientId);
    if (idx === -1) {
      throw new Error(`API Client ${clientId} not found`);
    }

    const prev = this.clients[idx];
    const limit = updates.rateLimitTier
      ? RATE_LIMIT_TIERS[updates.rateLimitTier].limit
      : prev.requestsPerMinuteLimit;

    const updated: ApiClient = {
      ...prev,
      ...updates,
      requestsPerMinuteLimit: limit,
      updatedAt: new Date().toISOString(),
    };

    this.clients[idx] = updated;
    this.saveData();

    auditService.log(
      session,
      'API_CLIENT_UPDATED' as any,
      'ApiClient' as any,
      updated.id,
      updated.name,
      updated,
      prev,
      `Updated API client configuration for ${updated.name}`
    );

    return updated;
  }

  /**
   * Rotates an API Client's secret credential.
   */
  public rotateClientSecret(
    session: UserSession,
    id: string
  ): { success: boolean; client?: ApiClient; newSecretPlainText?: string } {
    const idx = this.clients.findIndex((c) => c.id === id);
    if (idx === -1) return { success: false };

    const rawSecret = `tgg_sec_${Math.random().toString(36).substring(2)}${Math.random().toString(36).substring(2)}`;
    const maskedSecret = `tgg_sec_••••••••${rawSecret.slice(-4)}`;

    const prev = this.clients[idx];

    // Tenancy authorization verification
    if (session.activeRole !== 'super_admin' && prev.organizationId !== session.organizationId) {
      console.warn(`[SECURITY ALERT] Cross-organization client secret rotation attempt blocked for user ${session.userId}`);
      return { success: false };
    }

    const updated: ApiClient = {
      ...prev,
      clientSecretMasked: maskedSecret,
      updatedAt: new Date().toISOString(),
    };

    this.clients[idx] = updated;
    this.saveData();

    auditService.log(
      session,
      'API_CLIENT_SECRET_ROTATED' as any,
      'ApiClient' as any,
      updated.id,
      updated.name,
      { clientSecretMasked: maskedSecret },
      { clientSecretMasked: prev.clientSecretMasked },
      `Rotated client secret for ${updated.name}`
    );

    return { success: true, client: updated, newSecretPlainText: rawSecret };
  }

  /**
   * Scope verification guard.
   */
  public hasScope(client: ApiClient, requiredScope: ApiScope): boolean {
    if (client.status !== 'ACTIVE') return false;
    return client.scopes.includes(requiredScope) || client.scopes.includes('admin:integrations');
  }

  /**
   * API Version Negotiation.
   * Parses requested header and outputs applicable deprecation / version warnings.
   */
  public negotiateVersion(headers: Record<string, string>): {
    resolvedVersion: string;
    isDeprecated: boolean;
    sunsetDate?: string;
    warningHeader?: string;
    breakingChanges: string[];
  } {
    const requested = headers['x-api-version'] || headers['X-Api-Version'] || 'v1';
    const found = API_VERSIONS.find((v) => v.version.toLowerCase() === requested.toLowerCase()) || API_VERSIONS[0];

    const isDeprecated = found.status === 'DEPRECATED';
    const warning = isDeprecated
      ? `299 - "API Version ${found.version} is deprecated and scheduled for sunset on ${found.sunsetDate}."`
      : undefined;

    return {
      resolvedVersion: found.version,
      isDeprecated,
      sunsetDate: found.sunsetDate,
      warningHeader: warning,
      breakingChanges: found.breakingChanges,
    };
  }
}

export const apiGovernanceService = new ApiGovernanceService();

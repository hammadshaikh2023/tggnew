/**
 * The Great Garden School OS - Integration Hub & API Governance Types
 * Phase 22B: Production-grade integration registry, connection models, secret references,
 * API client governance, rate limits, webhooks, DLQ, health monitoring, and documentation.
 */

export type ProviderCategory =
  | 'PAYMENTS'
  | 'EMAIL'
  | 'SMS'
  | 'WHATSAPP'
  | 'PUSH'
  | 'VIDEO_CONFERENCING'
  | 'FILE_STORAGE'
  | 'IDENTITY'
  | 'CALENDAR'
  | 'ACCOUNTING'
  | 'TELEMATICS'
  | 'OTHER';

export type IntegrationEnvironment =
  | 'DEVELOPMENT'
  | 'SANDBOX'
  | 'STAGING'
  | 'PRODUCTION';

/**
 * Strict zero-fiction connection status
 * An integration is ONLY assigned SANDBOX_CONNECTED or LIVE_CONNECTED
 * after a real, verified connection test handshake.
 */
export type IntegrationStatus =
  | 'NOT_CONFIGURED'
  | 'CONFIGURATION_INCOMPLETE'
  | 'READY_TO_TEST'
  | 'TESTING'
  | 'SANDBOX_CONNECTED'
  | 'LIVE_CONNECTED'
  | 'DEGRADED'
  | 'NEEDS_REAUTH'
  | 'FAILED'
  | 'DISABLED';

export type IntegrationHealthStatus =
  | 'HEALTHY'
  | 'DEGRADED'
  | 'DOWN'
  | 'UNTESTED';

export interface ProviderConfigFieldSchema {
  key: string;
  label: string;
  type: 'string' | 'url' | 'number' | 'boolean' | 'secret_ref' | 'select';
  required: boolean;
  description: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: any;
  validationRegex?: string;
}

export interface ProviderDefinition {
  integrationKey: string;
  displayName: string;
  category: ProviderCategory;
  providerKey: string;
  logoIcon: string;
  description: string;
  websiteUrl: string;
  supportedFeatures: string[];
  supportedEnvironments: IntegrationEnvironment[];
  configurationSchema: ProviderConfigFieldSchema[];
  healthCheckCapabilities: {
    supportsPing: boolean;
    supportsAuthCheck: boolean;
    supportsWebhookValidation: boolean;
  };
  webhookCapabilities: {
    supportsInbound: boolean;
    supportsOutbound: boolean;
    signatureAlgorithm?: 'HMAC_SHA256' | 'RSA_SHA256' | 'BEARER_TOKEN';
  };
  documentationReference: string;
  adapterVersion: string;
  isSimulated?: boolean;
}

export interface ProviderConnection {
  connectionId: string;
  organizationId: string;
  campusId?: string; // Optional campus-specific override
  integrationKey: string;
  providerKey: string;
  environment: IntegrationEnvironment;
  connectionStatus: IntegrationStatus;
  configurationVersion: number;
  config: Record<string, any>; // Non-sensitive values only
  credentialSecretReference?: string; // Vault / KMS reference identifier, NEVER plaintext
  webhookSecretReference?: string;
  lastTestedAt?: string;
  lastSuccessfulConnectionAt?: string;
  lastFailureAt?: string;
  lastFailureCode?: string;
  lastFailureMessage?: string;
  healthStatus: IntegrationHealthStatus;
  isSimulated?: boolean;
  latencyMs?: number;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type SecretType =
  | 'API_KEY'
  | 'CLIENT_SECRET'
  | 'WEBHOOK_SECRET'
  | 'PRIVATE_KEY'
  | 'OAUTH_TOKEN';

export type SecretRotationStatus =
  | 'ACTIVE'
  | 'PENDING_ROTATION'
  | 'ROTATED'
  | 'EXPIRED'
  | 'REVOKED';

export interface SecretReference {
  id: string; // e.g. "vault://sec_stripe_sk_live_01"
  name: string;
  providerKey: string;
  secretType: SecretType;
  maskedValue: string; // e.g. "sk_live_••••••••3829"
  environment: IntegrationEnvironment;
  status: SecretRotationStatus;
  createdAt: string;
  lastRotatedAt?: string;
  expiresAt?: string;
  dualActiveUntil?: string; // Dual-active grace window for zero-downtime rotation
  rotationScheduleDays: number;
}

export type ApiScope =
  | 'read:students'
  | 'write:students'
  | 'read:academics'
  | 'write:academics'
  | 'read:finance'
  | 'write:payments'
  | 'read:attendance'
  | 'write:attendance'
  | 'read:communications'
  | 'write:communications'
  | 'read:lms'
  | 'write:lms'
  | 'telematics:ingest'
  | 'webhook:manage'
  | 'reports:export'
  | 'admin:integrations';

export type RateLimitTier =
  | 'STANDARD' // 60 req/min
  | 'HIGH_VOLUME' // 300 req/min
  | 'PARTNER' // 1,000 req/min
  | 'INTERNAL'; // 5,000 req/min

export interface ApiClient {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  description: string;
  clientId: string; // e.g. "cli_tgg_partner_4812"
  clientSecretMasked: string; // e.g. "tgg_sec_••••••••8819"
  secretRef: string;
  scopes: ApiScope[];
  rateLimitTier: RateLimitTier;
  requestsPerMinuteLimit: number;
  currentRequestsInWindow: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  allowedOrigins: string[];
  allowedIps: string[];
  lastUsedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiVersionConfig {
  version: string;
  releaseDate: string;
  status: 'ACTIVE' | 'DEPRECATED' | 'BETA';
  sunsetDate?: string;
  documentationUrl: string;
  breakingChanges: string[];
}

export interface WebhookEventCatalogItem {
  eventType: string; // e.g. "student.enrolled"
  category: string;
  description: string;
  module: string;
  version: string;
  payloadSchema: Record<string, string>;
  examplePayload: Record<string, any>;
}

export interface WebhookSubscription {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  targetUrl: string;
  events: string[];
  secretMasked: string;
  secretRef: string;
  status: 'ACTIVE' | 'PAUSED' | 'FAILED' | 'DISABLED';
  environment: IntegrationEnvironment;
  failureCount: number;
  maxRetries: number;
  retryPolicy: 'EXPONENTIAL_BACKOFF';
  lastDeliveryAt?: string;
  lastDeliveryStatus?: 'SUCCESS' | 'FAILED';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type WebhookDeliveryStatus =
  | 'DELIVERED'
  | 'PENDING'
  | 'RETRYING'
  | 'FAILED'
  | 'DEAD_LETTER';

export interface WebhookDelivery {
  id: string;
  subscriptionId: string;
  subscriptionName: string;
  eventType: string;
  eventId: string;
  targetUrl: string;
  environment: IntegrationEnvironment;
  requestHeaders: Record<string, string>;
  requestPayloadSummary: string;
  fullPayload?: any;
  signature: string;
  status: WebhookDeliveryStatus;
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt?: string;
  responseStatusCode?: number;
  responseLatencyMs?: number;
  responseBodyPreview?: string;
  errorMessage?: string;
  dlqReason?: string;
  idempotencyKey: string;
  createdAt: string;
  completedAt?: string;
}

export interface InboundWebhookEvent {
  id: string;
  providerKey: string;
  eventType: string;
  providerEventId: string;
  idempotencyKey: string;
  signatureHeader: string;
  signatureVerified: boolean;
  payload: any;
  processedStatus: 'PROCESSED' | 'IGNORED' | 'FAILED' | 'DUPLICATE';
  failureReason?: string;
  receivedAt: string;
  processedAt?: string;
}

export interface IntegrationLog {
  id: string;
  organizationId: string;
  campusId?: string;
  timestamp: string;
  source: 'API_CLIENT' | 'OUTBOUND_WEBHOOK' | 'INBOUND_WEBHOOK' | 'PROVIDER_CONNECTION';
  targetOrClient: string;
  actionOrEndpoint: string;
  httpMethod?: string;
  statusCode?: number;
  latencyMs?: number;
  status: 'SUCCESS' | 'ERROR' | 'WARNING';
  message: string;
  payloadPreview?: string;
  details?: Record<string, any>;
}

export interface IntegrationAlert {
  id: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  integrationKey?: string;
  providerKey?: string;
  code: string;
  createdAt: string;
  acknowledged: boolean;
}

export interface ConnectionTestResult {
  success: boolean;
  durationMs: number;
  status: IntegrationStatus;
  health: IntegrationHealthStatus;
  steps: {
    name: string;
    passed: boolean;
    durationMs: number;
    detail?: string;
  }[];
  failureReason?: string;
  resolutionGuidance?: string;
}

export interface IntegrationHubDashboardKPIs {
  configuredProviders: number;
  connectedSandboxIntegrations: number;
  connectedLiveIntegrations: number;
  integrationsRequiringSetup: number;
  degradedIntegrations: number;
  failedConnectionTests: number;
  activeApiClients: number;
  activeWebhookSubscriptions: number;
  pendingWebhookDeliveries: number;
  failedWebhookDeliveries: number;
  deadLetterEvents: number;
  recentProviderErrors: number;
  credentialsRequiringRotation: number;
  integrationConfigurationChanges: number;
  overallHealthScore: number;
}

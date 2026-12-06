/**
 * The Great Garden School OS - Backend Server Configuration
 * Phase 22G-F: Environment, Security, Port Resolution & Explicit Database Modes
 *
 * Server-side only. Never import this file into frontend client code.
 */

import dotenv from 'dotenv';
dotenv.config();

export type DatabaseMode = 'postgres' | 'demo';
export type RuntimeProfile = 'aistudio_supervisor' | 'cloud_run' | 'local_custom';

export interface ServerConfig {
  nodeEnv: 'development' | 'test' | 'staging' | 'production';
  databaseMode: DatabaseMode;
  runtimeProfile: RuntimeProfile;
  port: number;
  portResolutionReason: string;
  databaseUrl: string | undefined;
  databaseSsl: boolean;
  databaseRejectUnauthorized: boolean;
  databasePoolMin: number;
  databasePoolMax: number;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtExpiresInSeconds: number;
  corsOrigins: string[];
  bootstrapAdminSecret: string | undefined;
  rateLimitMaxRequests: number;
  rateLimitWindowMs: number;
  frameAncestors: string;
  trustProxy: boolean | number | string;
  loginRateLimitMax: number;
  loginRateLimitWindowMs: number;
}

/**
 * Resolves the application port and runtime profile deterministically.
 */
export function resolvePortAndProfile(env: NodeJS.ProcessEnv = process.env): {
  port: number;
  profile: RuntimeProfile;
  reason: string;
} {
  // 1. Explicit override via APP_PORT
  if (env.APP_PORT) {
    const parsed = parseInt(env.APP_PORT, 10);
    if (isNaN(parsed) || parsed <= 0 || parsed > 65535) {
      throw new Error(`CRITICAL CONFIGURATION ERROR: Invalid APP_PORT '${env.APP_PORT}'. Must be a number between 1 and 65535.`);
    }
    return {
      port: parsed,
      profile: 'local_custom',
      reason: `Explicit override via APP_PORT=${env.APP_PORT}`,
    };
  }

  // 2. AI Studio supervisor environment:
  // Detected when CONTROL_PLANE_PORT or DEFAULT_APP_PORT is defined in container environment
  const isAiStudioSupervisor = Boolean(
    env.CONTROL_PLANE_PORT ||
    env.DEFAULT_APP_PORT ||
    (env.NGINX_PORT && env.PORT === env.NGINX_PORT && env.DEFAULT_APP_PORT)
  );

  if (isAiStudioSupervisor) {
    const supervisorPort = parseInt(env.DEFAULT_APP_PORT || '3000', 10);
    return {
      port: supervisorPort,
      profile: 'aistudio_supervisor',
      reason: `AI Studio development supervisor detected. Binding to DEFAULT_APP_PORT=${supervisorPort} to cooperate with Nginx proxy on ${env.PORT || '8080'}.`,
    };
  }

  // 3. Standalone Google Cloud Run deployment:
  // In Cloud Run, PORT is injected (typically 8080 or custom container port)
  if (env.PORT) {
    const parsed = parseInt(env.PORT, 10);
    if (isNaN(parsed) || parsed <= 0 || parsed > 65535) {
      throw new Error(`CRITICAL CONFIGURATION ERROR: Injected Cloud Run PORT '${env.PORT}' is invalid. Must be between 1 and 65535.`);
    }
    return {
      port: parsed,
      profile: 'cloud_run',
      reason: `Standalone Cloud Run container detected. Binding directly to ingress PORT=${parsed}.`,
    };
  }

  // 4. Fallback default for local development
  return {
    port: 3000,
    profile: 'local_custom',
    reason: 'Standard local development default (port 3000).',
  };
}

export function validateDatabaseMode(mode: string | undefined, nodeEnv: string, databaseUrl?: string): DatabaseMode {
  let normalized = (mode || '').toLowerCase().trim();

  // Support 'production' or 'prod' as alias for 'postgres'
  if (normalized === 'production' || normalized === 'prod') {
    normalized = 'postgres';
  }

  if (!normalized || normalized === 'undefined') {
    const fallback = nodeEnv === 'production' || nodeEnv === 'staging' ? 'postgres' : 'demo';
    return validateDatabaseMode(fallback, nodeEnv, databaseUrl);
  }

  if (normalized !== 'postgres' && normalized !== 'demo') {
    throw new Error(
      `CRITICAL CONFIGURATION ERROR: Invalid DATABASE_MODE '${mode}'. Allowed values are 'postgres' or 'demo'.`
    );
  }

  // In production or staging, demo mode is strictly forbidden!
  if ((nodeEnv === 'production' || nodeEnv === 'staging') && normalized === 'demo') {
    throw new Error(
      `CRITICAL SECURITY VIOLATION: DATABASE_MODE 'demo' is strictly forbidden in ${nodeEnv} environment. Only 'postgres' mode is allowed.`
    );
  }

  // In postgres mode, DATABASE_URL must be provided
  if (normalized === 'postgres' && !databaseUrl) {
    throw new Error(
      'CRITICAL CONFIGURATION ERROR: DATABASE_URL must be configured when DATABASE_MODE=postgres.'
    );
  }

  return normalized as DatabaseMode;
}

const EXPRESS_TRUST_PROXY_PRESETS = new Set(['loopback', 'linklocal', 'uniquelocal']);

function isValidIPv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) >= 0 && Number(p) <= 255);
}

function isValidIPv6(ip: string): boolean {
  if (!ip.includes(':') || ip.includes('://')) return false;
  const doubleColonParts = ip.split('::');
  if (doubleColonParts.length > 2) return false;
  const groups = ip.split(':').filter((g) => g.length > 0);
  if (doubleColonParts.length === 1 && groups.length !== 8) return false;
  if (doubleColonParts.length === 2 && groups.length > 7) return false;
  return groups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g));
}

function getIpVersion(ip: string): 0 | 4 | 6 {
  if (isValidIPv4(ip)) return 4;
  if (isValidIPv6(ip)) return 6;
  return 0;
}

function isValidTrustProxyToken(token: string): boolean {
  if (!token) return false;
  if (EXPRESS_TRUST_PROXY_PRESETS.has(token)) return true;

  const slashIdx = token.lastIndexOf('/');
  if (slashIdx === -1) {
    return getIpVersion(token) !== 0;
  }

  const ipPart = token.substring(0, slashIdx);
  const rangePart = token.substring(slashIdx + 1);
  const ipVersion = getIpVersion(ipPart);
  if (ipVersion === 0 || !rangePart) return false;

  if (/^\d+$/.test(rangePart)) {
    const prefix = Number(rangePart);
    const maxBits = ipVersion === 6 ? 128 : 32;
    return prefix > 0 && prefix <= maxBits;
  }

  // IPv4 subnet mask notation
  return ipVersion === 4 && getIpVersion(rangePart) === 4;
}

export function resolveTrustProxy(
  rawTrustProxy: string | undefined,
  fallback: boolean | number | string
): boolean | number | string {
  if (rawTrustProxy === undefined) {
    return fallback;
  }

  const trimmed = rawTrustProxy.trim();
  if (!trimmed) {
    return fallback;
  }

  const lower = trimmed.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }

  const tokens = trimmed
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (tokens.length > 0 && tokens.every(isValidTrustProxyToken)) {
    return tokens.join(', ');
  }

  console.log(
    `[TGG School OS] Ignoring invalid TRUST_PROXY setting; using safe profile default (${String(fallback)}).`
  );
  return fallback;
}

export function getServerConfig(customEnv?: NodeJS.ProcessEnv): ServerConfig {
  const env = customEnv || process.env;
  const nodeEnv = ((env.NODE_ENV as any) || 'development') as ServerConfig['nodeEnv'];

  // Resolve port & profile
  const { port, profile, reason } = resolvePortAndProfile(env);

  const databaseUrl = env.DATABASE_URL || undefined;

  // Resolve explicit database mode (default: postgres in prod/staging, demo in dev/test unless explicitly overridden)
  const defaultMode = nodeEnv === 'production' || nodeEnv === 'staging' ? 'postgres' : 'demo';
  const rawDatabaseMode = env.DATABASE_MODE || defaultMode;
  const databaseMode = validateDatabaseMode(rawDatabaseMode, nodeEnv, databaseUrl);

  const databaseSsl =
    env.DATABASE_SSL === 'true' ||
    (databaseUrl
      ? databaseUrl.includes('sslmode=require') ||
        databaseUrl.includes('sslmode=verify-full') ||
        databaseUrl.includes('sslmode=verify-ca') ||
        databaseUrl.includes('neon.tech') ||
        databaseUrl.includes('pooler.supabase.com')
      : false);

  const databaseRejectUnauthorized =
    env.DATABASE_REJECT_UNAUTHORIZED !== undefined
      ? env.DATABASE_REJECT_UNAUTHORIZED === 'true'
      : databaseSsl || nodeEnv === 'production' || nodeEnv === 'staging';

  const databasePoolMin = parseInt(env.DATABASE_POOL_MIN || '2', 10);
  const databasePoolMax = parseInt(env.DATABASE_POOL_MAX || '10', 10);

  // In production, require secure secrets; in development/test provide secure fallbacks
  const jwtAccessSecret =
    env.JWT_ACCESS_SECRET ||
    (nodeEnv === 'production'
      ? (() => {
          throw new Error('CRITICAL CONFIGURATION ERROR: JWT_ACCESS_SECRET must be set in production');
        })()
      : 'tgg_dev_secret_key_change_in_production_min32chars!');

  const jwtRefreshSecret =
    env.JWT_REFRESH_SECRET ||
    (nodeEnv === 'production'
      ? (() => {
          throw new Error('CRITICAL CONFIGURATION ERROR: JWT_REFRESH_SECRET must be set in production');
        })()
      : 'tgg_dev_refresh_secret_key_change_in_production_32ch!');

  const bootstrapAdminSecret = env.BOOTSTRAP_ADMIN_SECRET || undefined;

  const corsOrigins = env.CORS_ALLOWED_ORIGINS
    ? env.CORS_ALLOWED_ORIGINS.split(',').map((s) => s.trim())
    : ['http://localhost:3000', 'http://127.0.0.1:3000'];

  const isProdOrStaging = nodeEnv === 'production' || nodeEnv === 'staging';

  // Environment-specific frame ancestors:
  // Development / AI Studio: Narrow CSP frame-ancestors permitting AI Studio embedding
  // Staging / Production: 'none' by default unless explicitly configured via FRAME_ANCESTORS
  const defaultDevFrameAncestors = "'self' https://*.google.com https://localhost.corp.google.com:26001";
  const frameAncestors = isProdOrStaging
    ? env.FRAME_ANCESTORS || "'none'"
    : profile === 'aistudio_supervisor'
      ? defaultDevFrameAncestors
      : env.FRAME_ANCESTORS || defaultDevFrameAncestors;

  // Trust proxy resolution:
  // Cloud Run ingress: 1 hop
  // AI Studio supervisor: loopback
  // Local custom: false
  const defaultTrustProxy: boolean | number | string =
    profile === 'cloud_run' ? 1 : profile === 'aistudio_supervisor' ? 'loopback' : false;
  const trustProxy = resolveTrustProxy(env.TRUST_PROXY, defaultTrustProxy);

  return {
    nodeEnv,
    databaseMode,
    runtimeProfile: profile,
    port,
    portResolutionReason: reason,
    databaseUrl,
    databaseSsl,
    databaseRejectUnauthorized,
    databasePoolMin,
    databasePoolMax,
    jwtAccessSecret,
    jwtRefreshSecret,
    jwtExpiresInSeconds: parseInt(env.JWT_EXPIRES_IN_SECONDS || '28800', 10), // 8 hours
    corsOrigins,
    bootstrapAdminSecret,
    rateLimitMaxRequests: parseInt(env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    rateLimitWindowMs: parseInt(env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    frameAncestors,
    trustProxy,
    loginRateLimitMax: parseInt(env.LOGIN_RATE_LIMIT_MAX || '10', 10),
    loginRateLimitWindowMs: parseInt(env.LOGIN_RATE_LIMIT_WINDOW_MS || '60000', 10),
  };
}

export function isPostgresMode(): boolean {
  return getServerConfig().databaseMode === 'postgres';
}

export function isDemoMode(): boolean {
  return getServerConfig().databaseMode === 'demo';
}

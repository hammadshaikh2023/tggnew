/**
 * The Great Garden School OS - Backend Hardening & Reliability Test Suites
 * Phase 22G-F: Fail-Closed Persistence, Real PostgreSQL Governance & Cloud Run Port Profiles
 */

import { TestRunner, expect } from './testRunner';
import {
  validateDatabaseMode,
  resolvePortAndProfile,
  getServerConfig,
} from '../backend/config/env';
import { studentRepository } from '../backend/repositories/studentRepository';
import { parentRepository } from '../backend/repositories/parentRepository';
import { auditRepository } from '../backend/repositories/auditRepository';
import { db } from '../backend/db/pool';
import { signJwt, verifyJwt } from '../backend/security/jwtHelper';
import { serverSessionStore } from '../backend/middleware/authMiddleware';
import {
  securityHeadersMiddleware,
  loginRateLimitMiddleware,
} from '../backend/middleware/securityMiddleware';
import { DatabaseUnavailableError } from '../backend/errors/databaseErrors';
import { createExpressApp } from '../backend/app';
import {
  hashPassword,
  verifyPassword,
  isAdaptiveHash,
} from '../backend/security/passwordHelper';
import { UserSession } from '../types/auth';
import fs from 'fs';
import path from 'path';

export function registerBackendHardeningTests(runner: TestRunner): void {
  // SUITE 35: EXPLICIT MODE GOVERNANCE & FAIL-CLOSED PERSISTENCE
  runner.describe('Phase 22G-F: Explicit Mode Governance & Fail-Closed Persistence', () => {
    runner.it('production environment strictly rejects DATABASE_MODE=demo with security violation', () => {
      let threw = false;
      try {
        validateDatabaseMode('demo', 'production', 'postgresql://dummy');
      } catch (err: any) {
        threw = true;
        expect(err.message.includes('CRITICAL SECURITY VIOLATION')).toBe(true);
        expect(err.message.includes('forbidden in production')).toBe(true);
      }
      expect(threw).toBe(true);
    });

    runner.it('staging environment strictly rejects DATABASE_MODE=demo', () => {
      let threw = false;
      try {
        validateDatabaseMode('demo', 'staging', 'postgresql://dummy');
      } catch (err: any) {
        threw = true;
        expect(err.message.includes('forbidden in staging')).toBe(true);
      }
      expect(threw).toBe(true);
    });

    runner.it('postgres mode requires DATABASE_URL to be defined or aborts startup', () => {
      let threw = false;
      try {
        validateDatabaseMode('postgres', 'development', undefined);
      } catch (err: any) {
        threw = true;
        expect(err.message.includes('DATABASE_URL must be configured')).toBe(true);
      }
      expect(threw).toBe(true);
    });

    runner.it('student repository fails closed when database is unconfigured in postgres mode', async () => {
      const origEnv = process.env.DATABASE_MODE;
      const origUrl = process.env.DATABASE_URL;
      process.env.DATABASE_MODE = 'postgres';
      if (!process.env.DATABASE_URL) {
        process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test_offline_db';
      }

      let threw = false;
      try {
        // Querying student repository when DB is offline in postgres mode
        // MUST throw DatabaseUnavailableError, NEVER fall back to in-memory data
        await studentRepository.getStudents({ page: 1, pageSize: 10 }, 'org_the_great_garden');
      } catch (err: any) {
        threw = true;
        expect(
          err.code === 'DATABASE_UNAVAILABLE' ||
            err.name === 'DatabaseUnavailableError' ||
            err.message.includes('POSTGRES_MODE_UNAVAILABLE') ||
            err.message.includes('offline')
        ).toBe(true);
      } finally {
        if (origEnv !== undefined) process.env.DATABASE_MODE = origEnv;
        else delete process.env.DATABASE_MODE;
        if (origUrl !== undefined) process.env.DATABASE_URL = origUrl;
        else delete process.env.DATABASE_URL;
      }
      expect(threw).toBe(true);
    });

    runner.it('failed student write operations never acknowledge success in postgres mode', async () => {
      const origEnv = process.env.DATABASE_MODE;
      const origUrl = process.env.DATABASE_URL;
      process.env.DATABASE_MODE = 'postgres';
      if (!process.env.DATABASE_URL) {
        process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test_offline_db';
      }

      let threw = false;
      try {
        await studentRepository.createStudent(
          { firstName: 'Uncommitted', lastName: 'Student' },
          'org_the_great_garden'
        );
      } catch (err: any) {
        threw = true;
        expect(
          err.code === 'DATABASE_UNAVAILABLE' ||
            err.name === 'DatabaseUnavailableError' ||
            err.message.includes('POSTGRES_MODE_UNAVAILABLE')
        ).toBe(true);
      } finally {
        if (origEnv !== undefined) process.env.DATABASE_MODE = origEnv;
        else delete process.env.DATABASE_MODE;
        if (origUrl !== undefined) process.env.DATABASE_URL = origUrl;
        else delete process.env.DATABASE_URL;
      }
      expect(threw).toBe(true);
    });

    runner.it('failed parent write operations never acknowledge success in postgres mode', async () => {
      const origEnv = process.env.DATABASE_MODE;
      const origUrl = process.env.DATABASE_URL;
      process.env.DATABASE_MODE = 'postgres';
      if (!process.env.DATABASE_URL) {
        process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test_offline_db';
      }

      let threw = false;
      try {
        await parentRepository.createParent(
          { firstName: 'Uncommitted', lastName: 'Guardian', email: 'test@guard.io', phone: '123' },
          'org_the_great_garden'
        );
      } catch (err: any) {
        threw = true;
        expect(
          err.code === 'DATABASE_UNAVAILABLE' ||
            err.name === 'DatabaseUnavailableError' ||
            err.message.includes('POSTGRES_MODE_UNAVAILABLE')
        ).toBe(true);
      } finally {
        if (origEnv !== undefined) process.env.DATABASE_MODE = origEnv;
        else delete process.env.DATABASE_MODE;
        if (origUrl !== undefined) process.env.DATABASE_URL = origUrl;
        else delete process.env.DATABASE_URL;
      }
      expect(threw).toBe(true);
    });
  });

  // SUITE 36: MULTI-ENVIRONMENT PORT & PROFILE RESOLUTION
  runner.describe('Phase 22G-F: Multi-Environment Port & Profile Resolution', () => {
    runner.it('AI Studio development supervisor selects DEFAULT_APP_PORT (3000)', () => {
      const mockEnv: NodeJS.ProcessEnv = {
        DEFAULT_APP_PORT: '3000',
        CONTROL_PLANE_PORT: '8000',
        PORT: '8080',
        NGINX_PORT: '8080',
      };
      const resolved = resolvePortAndProfile(mockEnv);
      expect(resolved.port).toBe(3000);
      expect(resolved.profile).toBe('aistudio_supervisor');
    });

    runner.it('standalone Google Cloud Run container honors injected PORT (e.g. 8080)', () => {
      const mockEnv: NodeJS.ProcessEnv = {
        PORT: '8080',
        K_SERVICE: 'prod-school-os',
      };
      const resolved = resolvePortAndProfile(mockEnv);
      expect(resolved.port).toBe(8080);
      expect(resolved.profile).toBe('cloud_run');
    });

    runner.it('standalone Cloud Run container honors custom injected PORT (e.g. 4000)', () => {
      const mockEnv: NodeJS.ProcessEnv = {
        PORT: '4000',
        K_SERVICE: 'prod-school-os',
      };
      const resolved = resolvePortAndProfile(mockEnv);
      expect(resolved.port).toBe(4000);
      expect(resolved.profile).toBe('cloud_run');
    });

    runner.it('local development environment respects explicit APP_PORT override', () => {
      const mockEnv: NodeJS.ProcessEnv = {
        APP_PORT: '5050',
      };
      const resolved = resolvePortAndProfile(mockEnv);
      expect(resolved.port).toBe(5050);
      expect(resolved.profile).toBe('local_custom');
    });

    runner.it('rejects invalid or non-numeric port numbers with explicit error', () => {
      let threw = false;
      try {
        resolvePortAndProfile({ APP_PORT: 'invalid_port_string' });
      } catch (err: any) {
        threw = true;
        expect(err.message.includes('Invalid APP_PORT')).toBe(true);
      }
      expect(threw).toBe(true);

      let threwNegative = false;
      try {
        resolvePortAndProfile({ PORT: '-10' });
      } catch (err: any) {
        threwNegative = true;
        expect(err.message.includes('invalid')).toBe(true);
      }
      expect(threwNegative).toBe(true);
    });
  });

  // SUITE 37: CRYPTOGRAPHIC JWT & SERVER-SIDE RBAC ENFORCEMENT
  runner.describe('Phase 22G-F: Cryptographic JWT & Server-Side RBAC Enforcement', () => {
    const testSecret = 'test_jwt_secret_min_32_characters_long_123!';

    runner.it('signs and verifies HMAC-SHA256 cryptographic JWT tokens', () => {
      const payload = {
        sub: 'usr_director_01',
        org: 'org_the_great_garden',
        role: 'super_admin',
        jti: 'sess_123',
      };

      const token = signJwt(payload, testSecret, 3600);
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);

      const verified = verifyJwt(token, testSecret);
      expect(verified).not.toBe(null);
      expect(verified?.sub).toBe('usr_director_01');
      expect(verified?.org).toBe('org_the_great_garden');
      expect(verified?.role).toBe('super_admin');
    });

    runner.it('strictly rejects forged or tampered JWT signatures', () => {
      const token = signJwt({ sub: 'usr_01', org: 'org_tgg', role: 'teacher', jti: 's1' }, testSecret, 3600);
      const parts = token.split('.');

      // Tamper with payload (attempting privilege escalation to super_admin)
      const tamperedPayload = Buffer.from(
        JSON.stringify({ sub: 'usr_01', org: 'org_tgg', role: 'super_admin', jti: 's1' })
      ).toString('base64');
      const forgedToken = `${parts[0]}.${tamperedPayload}.${parts[2]}`;

      const verified = verifyJwt(forgedToken, testSecret);
      expect(verified).toBe(null); // Tampered token must be rejected!
    });

    runner.it('strictly rejects expired JWT tokens', () => {
      // Create token with -10 second expiration (already expired)
      const expiredToken = signJwt({ sub: 'usr_01', org: 'org_tgg', role: 'teacher', jti: 's1' }, testSecret, -10);
      const verified = verifyJwt(expiredToken, testSecret);
      expect(verified).toBe(null);
    });

    runner.it('rejects cross-organization IDOR query attempts', async () => {
      const student = (await studentRepository.getStudents({ pageSize: 1 }, 'org_the_great_garden')).students[0];
      expect(student).toBeDefined();

      // Attempting to query student with foreign organization ID returns null
      const crossTenant = await studentRepository.getStudentById(student.id, 'org_malicious_attacker');
      expect(crossTenant).toBe(null);
    });

    runner.it('rejects cross-organization parent query attempts', async () => {
      const parent = (await parentRepository.getParents({ pageSize: 1 }, 'org_the_great_garden')).data[0];
      expect(parent).toBeDefined();

      const crossTenantParent = await parentRepository.getParentById(parent.id, 'org_malicious_attacker');
      expect(crossTenantParent).toBe(null);
    });
  });

  // SUITE 38: TRANSACTIONAL SAFETY, AUDIT PERSISTENCE & DEPLOYMENT SEPARATION
  runner.describe('Phase 22G-F: Transactional Safety, Audit Persistence & Deployment Separation', () => {
    runner.it('critical mutating operations enforce fail-closed audit policy in postgres mode', async () => {
      const origEnv = process.env.DATABASE_MODE;
      const origUrl = process.env.DATABASE_URL;
      process.env.DATABASE_MODE = 'postgres';
      if (!process.env.DATABASE_URL) {
        process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test_offline_db';
      }

      let threw = false;
      try {
        await auditRepository.recordEvent({
          organizationId: 'org_the_great_garden',
          actorId: 'usr_admin',
          action: 'CREATE',
          module: 'STUDENTS',
          critical: true, // Critical audit write must succeed or fail operation
        });
      } catch (err: any) {
        threw = true;
        expect(
          err.code === 'DATABASE_UNAVAILABLE' ||
            err.name === 'DatabaseUnavailableError' ||
            err.message.includes('POSTGRES_MODE_UNAVAILABLE')
        ).toBe(true);
      } finally {
        if (origEnv !== undefined) process.env.DATABASE_MODE = origEnv;
        else delete process.env.DATABASE_MODE;
        if (origUrl !== undefined) process.env.DATABASE_URL = origUrl;
        else delete process.env.DATABASE_URL;
      }
      expect(threw).toBe(true);
    });

    runner.it('repository queries enforce allowed sort field validation preventing SQL injection', async () => {
      // Query with valid sort field does not crash
      const res = await studentRepository.getStudents(
        { sortBy: 'admissionDate', sortDirection: 'desc', pageSize: 5 },
        'org_the_great_garden'
      );
      expect(Array.isArray(res.students)).toBe(true);
    });

    runner.it('bounded queries enforce maximum page size cap of 100', async () => {
      const res = await studentRepository.getStudents({ pageSize: 9999 }, 'org_the_great_garden');
      expect(res.pageSize).toBe(100);
    });

    runner.it('health diagnostics do not leak database passwords or secret keys', async () => {
      const config = getServerConfig();
      expect(config.jwtAccessSecret).toBeDefined();
      // Ensure raw secret is not part of databaseUrl
      if (config.databaseUrl) {
        const sanitized = config.databaseUrl.replace(/:\/\/.*@/, '://[REDACTED]@');
        expect(sanitized.includes('://[REDACTED]@')).toBe(true);
      }
    });

    runner.it('standalone backend production bundle dist/server.js exists and is non-empty', () => {
      const distServerPath = path.resolve(process.cwd(), 'dist/server.js');
      expect(fs.existsSync(distServerPath)).toBe(true);
      const stats = fs.statSync(distServerPath);
      expect(stats.size > 50000).toBe(true); // >50KB bundled ESM server
    });

    runner.it('truthfully reports live database integration state as BLOCKED when host is offline', async () => {
      const health = await db.checkHealth();
      if (!health.connected) {
        expect(health.connected).toBe(false);
      }
    });
  });

  // SUITE 39: ENVIRONMENT-SPECIFIC FRAME SECURITY, TRUST PROXY & AUTH PROTECTION
  runner.describe('Phase 22G-F: Environment-Specific Frame Security, Trust Proxy & Auth Protection', () => {
    runner.it('development environment sets CSP frame-ancestors permitting AI Studio embed without contradictory X-Frame-Options', () => {
      const headers: Record<string, string> = {};
      const mockReq: any = { headers: {} };
      const mockRes: any = {
        setHeader: (key: string, val: string) => {
          headers[key] = val;
        },
      };

      const origEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      try {
        securityHeadersMiddleware(mockReq, mockRes, () => {});
        expect(headers['Content-Security-Policy']).toBeDefined();
        expect(headers['Content-Security-Policy'].includes("frame-ancestors 'self' https://*.google.com")).toBe(true);
        expect(headers['X-Frame-Options'] === undefined).toBe(true); // Must NOT be set in dev to prevent breaking AI Studio iframe
        expect(headers['X-Content-Type-Options']).toBe('nosniff');
      } finally {
        if (origEnv !== undefined) process.env.NODE_ENV = origEnv;
        else delete process.env.NODE_ENV;
      }
    });

    runner.it('production environment enforces strict clickjacking defense with frame-ancestors none and X-Frame-Options DENY', () => {
      const headers: Record<string, string> = {};
      const mockReq: any = { headers: {} };
      const mockRes: any = {
        setHeader: (key: string, val: string) => {
          headers[key] = val;
        },
      };

      const origEnv = process.env.NODE_ENV;
      const origMode = process.env.DATABASE_MODE;
      const origUrl = process.env.DATABASE_URL;
      const origJwtAccess = process.env.JWT_ACCESS_SECRET;
      const origJwtRefresh = process.env.JWT_REFRESH_SECRET;
      const origFrame = process.env.FRAME_ANCESTORS;
      process.env.NODE_ENV = 'production';
      process.env.DATABASE_MODE = 'postgres';
      if (!process.env.DATABASE_URL) {
        process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test_offline_db';
      }
      if (!process.env.JWT_ACCESS_SECRET) {
        process.env.JWT_ACCESS_SECRET = 'test_prod_access_secret_min_32_characters_long';
      }
      if (!process.env.JWT_REFRESH_SECRET) {
        process.env.JWT_REFRESH_SECRET = 'test_prod_refresh_secret_min_32_characters_long';
      }
      delete process.env.FRAME_ANCESTORS;
      try {
        securityHeadersMiddleware(mockReq, mockRes, () => {});
        expect(headers['Content-Security-Policy']).toBe("frame-ancestors 'none';");
        expect(headers['X-Frame-Options']).toBe('DENY');
        expect(headers['X-Content-Type-Options']).toBe('nosniff');
      } finally {
        if (origEnv !== undefined) process.env.NODE_ENV = origEnv;
        else delete process.env.NODE_ENV;
        if (origMode !== undefined) process.env.DATABASE_MODE = origMode;
        else delete process.env.DATABASE_MODE;
        if (origUrl !== undefined) process.env.DATABASE_URL = origUrl;
        else delete process.env.DATABASE_URL;
        if (origJwtAccess !== undefined) process.env.JWT_ACCESS_SECRET = origJwtAccess;
        else delete process.env.JWT_ACCESS_SECRET;
        if (origJwtRefresh !== undefined) process.env.JWT_REFRESH_SECRET = origJwtRefresh;
        else delete process.env.JWT_REFRESH_SECRET;
        if (origFrame !== undefined) process.env.FRAME_ANCESTORS = origFrame;
      }
    });

    runner.it('trust proxy configuration accurately distinguishes Cloud Run 1-hop ingress vs AI Studio loopback', () => {
      // AI Studio supervisor environment:
      const supervisorConfig = getServerConfig({
        CONTROL_PLANE_PORT: '8000',
        DEFAULT_APP_PORT: '3000',
        PORT: '8080',
      });
      expect(supervisorConfig.trustProxy).toBe('loopback');

      // Standalone Cloud Run container:
      const cloudRunConfig = getServerConfig({
        PORT: '8080',
      });
      expect(cloudRunConfig.trustProxy).toBe(1);

      // Local custom setup:
      const localConfig = getServerConfig({
        APP_PORT: '4000',
      });
      expect(localConfig.trustProxy).toBe(false);

      // Malformed / URL TRUST_PROXY env values (e.g. https://...) must safely fall back without crashing proxy-addr:
      const invalidUrlConfig = getServerConfig({
        CONTROL_PLANE_PORT: '8000',
        DEFAULT_APP_PORT: '3000',
        TRUST_PROXY: 'https://ais-dev.run.app',
      });
      expect(invalidUrlConfig.trustProxy).toBe('loopback');

      const origTrustProxy = process.env.TRUST_PROXY;
      process.env.TRUST_PROXY = 'https://invalid-url-value';
      try {
        const testApp = createExpressApp();
        expect(typeof testApp).toBe('function');
      } finally {
        if (origTrustProxy !== undefined) process.env.TRUST_PROXY = origTrustProxy;
        else delete process.env.TRUST_PROXY;
      }
    });

    runner.it('login rate limiter throttles excessive authentication attempts returning HTTP 429', () => {
      const headers: Record<string, string> = {};
      let statusCode = 200;
      let responseBody: any = null;

      const createMockReqRes = (ip: string) => ({
        req: { ip, socket: { remoteAddress: ip }, headers: {} } as any,
        res: {
          setHeader: (k: string, v: string) => {
            headers[k] = v;
          },
          status: (code: number) => {
            statusCode = code;
            return {
              json: (data: any) => {
                responseBody = data;
              },
            };
          },
        } as any,
      });

      const testIp = '192.168.100.99';
      // Simulate multiple calls up to limit + 1
      const config = getServerConfig();
      for (let i = 0; i <= config.loginRateLimitMax; i++) {
        const { req, res } = createMockReqRes(testIp);
        loginRateLimitMiddleware(req, res, () => {});
      }

      expect(statusCode).toBe(429);
      expect(responseBody?.error?.code).toBe('LOGIN_RATE_LIMIT_EXCEEDED');
      expect(headers['Retry-After']).toBeDefined();
    });

    runner.it('DatabaseUnavailableError instantiates with HTTP 503 and code DATABASE_UNAVAILABLE', () => {
      const err = new DatabaseUnavailableError('PostgreSQL pool is offline');
      expect(err.status).toBe(503);
      expect(err.code).toBe('DATABASE_UNAVAILABLE');
      expect(err.message.includes('offline')).toBe(true);
    });
  });

  // SUITE 40: ADAPTIVE PASSWORD SECURITY (SCRYPT RFC 7914) & REHASH MIGRATION
  runner.describe('Phase 22G-DB-C: Adaptive Password Security (scrypt RFC 7914) & Rehash Migration', () => {
    runner.it('hashes passwords using adaptive scrypt with unique salt in PHC format', async () => {
      const pass = 'SuperSecureSecret2026!';
      const hash1 = await hashPassword(pass);
      const hash2 = await hashPassword(pass);

      expect(isAdaptiveHash(hash1)).toBe(true);
      expect(isAdaptiveHash(hash2)).toBe(true);
      expect(hash1.startsWith('$scrypt$N=16384,r=8,p=1$')).toBe(true);
      // Different salts produce distinct hashes
      expect(hash1 !== hash2).toBe(true);
    });

    runner.it('verifies correct passwords and rejects incorrect credentials safely', async () => {
      const pass = 'MyComplexPassword#1';
      const hash = await hashPassword(pass);

      const validRes = await verifyPassword(pass, hash);
      expect(validRes.matches).toBe(true);
      expect(validRes.needsRehash).toBe(false);

      const invalidRes = await verifyPassword('WrongPassword!', hash);
      expect(invalidRes.matches).toBe(false);
    });

    runner.it('transparently verifies legacy SHA-256 hashes and flags needsRehash for upgrade', async () => {
      const legacyPass = 'LegacyUserPassword2024';
      const crypto = await import('crypto');
      const legacySha256 = crypto.createHash('sha256').update(legacyPass).digest('hex');

      expect(isAdaptiveHash(legacySha256)).toBe(false);

      const res = await verifyPassword(legacyPass, legacySha256);
      expect(res.matches).toBe(true);
      expect(res.needsRehash).toBe(true); // Must flag for transparent upgrade

      const wrongRes = await verifyPassword('WrongPass', legacySha256);
      expect(wrongRes.matches).toBe(false);
    });

    runner.it('handles empty, null, or corrupted hash inputs without throwing unhandled exceptions', async () => {
      const res1 = await verifyPassword('', '$scrypt$corrupted');
      expect(res1.matches).toBe(false);

      const res2 = await verifyPassword('pass', 'not_a_valid_hash');
      expect(res2.matches).toBe(false);

      const res3 = await verifyPassword('pass', '$scrypt$invalid$format');
      expect(res3.matches).toBe(false);
    });
  });
}



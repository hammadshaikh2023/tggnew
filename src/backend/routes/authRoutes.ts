/**
 * The Great Garden School OS - Authentication API Routes
 * Phase 22G-F: Server-Side Authentication, Session Tokens, and Bootstrap
 */

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { requireAuth, serverSessionStore } from '../middleware/authMiddleware';
import { UserSession, RoleType } from '../../types/auth';
import { getDefaultRolePermissions } from '../../config/permissions.config';
import { SEED_USERS, SEED_ORGANIZATION, SEED_CAMPUSES } from '../../db/seeds';
import { db } from '../db/pool';
import { getServerConfig, isPostgresMode } from '../config/env';
import { auditRepository } from '../repositories/auditRepository';
import { signJwt, verifyJwt } from '../security/jwtHelper';
import { loginRateLimitMiddleware } from '../middleware/securityMiddleware';
import { verifyPassword, hashPassword } from '../security/passwordHelper';

const router = Router();

/**
 * POST /api/v1/auth/login
 */
router.post('/login', loginRateLimitMiddleware, async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  const config = getServerConfig();

  if (!email || !password) {
    res.status(400).json({
      error: { code: 'INVALID_CREDENTIALS_PAYLOAD', message: 'Email and password are required.' },
    });
    return;
  }

  // 1. POSTGRES MODE: Authenticate against authoritative PostgreSQL database
  if (isPostgresMode()) {
    if (!db.isConfigured()) {
      res.status(503).json({
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'PostgreSQL database pool is offline. Cannot authenticate users in postgres mode.',
        },
      });
      return;
    }

    try {
      const userRes = await db.query(
        `SELECT u.id, u.organization_id, u.email, u.full_name, u.password_hash, u.status, u.is_two_factor_enabled,
                o.name as org_name
         FROM users u
         JOIN organizations o ON u.organization_id = o.id
         WHERE u.email = $1`,
        [email.toLowerCase().trim()]
      );

      if (userRes.rows.length === 0) {
        res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
        return;
      }

      const u = userRes.rows[0];
      if (u.status !== 'active') {
        res.status(403).json({ error: { code: 'ACCOUNT_DEACTIVATED', message: 'Account is deactivated' } });
        return;
      }

      // Verify password using adaptive scrypt algorithm with transparent legacy rehash
      const { matches: passwordMatches, needsRehash } = await verifyPassword(password, u.password_hash);

      if (!passwordMatches) {
        res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
        return;
      }

      // If legacy hash matched, transparently upgrade user's stored hash to adaptive scrypt
      if (needsRehash) {
        try {
          const upgradedHash = await hashPassword(password);
          await db.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
            upgradedHash,
            u.id,
          ]);
        } catch (upgradeErr: any) {
          console.error('[Security Warning]: Failed to upgrade password hash:', upgradeErr.message);
        }
      }

      // Fetch user roles
      const rolesRes = await db.query(
        `SELECT r.name, ur.campus_id, ur.is_primary
         FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         WHERE ur.user_id = $1`,
        [u.id]
      );

      const availableRoles: RoleType[] = rolesRes.rows.map((r: any) => r.name as RoleType);
      const primaryRole =
        (rolesRes.rows.find((r: any) => r.is_primary)?.name as RoleType) || availableRoles[0] || 'school_admin';
      const campusId = rolesRes.rows[0]?.campus_id || 'campus_tgg_main';

      const sessionId = `sess_${Date.now()}_${crypto.randomBytes(12).toString('hex')}`;
      const token = signJwt(
        {
          sub: u.id,
          org: u.organization_id,
          role: primaryRole,
          campus: campusId,
          jti: sessionId,
        },
        config.jwtAccessSecret,
        config.jwtExpiresInSeconds
      );

      const expiresAt = new Date(Date.now() + config.jwtExpiresInSeconds * 1000).toISOString();

      // Store session in DB
      await db.query(
        `INSERT INTO sessions (id, user_id, organization_id, campus_id, active_role, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, u.id, u.organization_id, campusId, primaryRole, expiresAt]
      );

      const session: UserSession = {
        userId: u.id,
        organizationId: u.organization_id,
        organizationName: u.org_name,
        campusId,
        campusName: 'Main Campus',
        email: u.email,
        fullName: u.full_name,
        primaryRole,
        activeRole: primaryRole,
        availableRoles,
        permissions: getDefaultRolePermissions(primaryRole),
        token,
        expiresAt,
      };

      serverSessionStore.set(token, session);

      await auditRepository.recordEvent({
        organizationId: u.organization_id,
        campusId,
        actorId: u.id,
        actorName: u.full_name,
        actorRole: primaryRole,
        action: 'LOGIN',
        module: 'AUTH',
        resource: 'SESSION',
        status: 'SUCCESS',
      });

      res.json({ success: true, session, token });
      return;
    } catch (err: any) {
      res.status(503).json({
        error: { code: 'DATABASE_UNAVAILABLE', message: `Authentication failed: ${err.message}` },
      });
      return;
    }
  }

  // 2. DEMO MODE: Canonical seed users for development / testing environments only
  const seedUser = SEED_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase().trim());
  if (!seedUser) {
    res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
    return;
  }

  const primaryRole = seedUser.primaryRole as RoleType;
  const sessionId = `sess_demo_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  const token = signJwt(
    {
      sub: seedUser.id,
      org: seedUser.organizationId,
      role: primaryRole,
      campus: seedUser.campusId || SEED_CAMPUSES[0].id,
      jti: sessionId,
      mode: 'demo',
    },
    config.jwtAccessSecret,
    config.jwtExpiresInSeconds
  );

  const expiresAt = new Date(Date.now() + config.jwtExpiresInSeconds * 1000).toISOString();

  const session: UserSession = {
    userId: seedUser.id,
    organizationId: seedUser.organizationId,
    organizationName: SEED_ORGANIZATION.name,
    campusId: seedUser.campusId || SEED_CAMPUSES[0].id,
    campusName: SEED_CAMPUSES[0].name,
    email: seedUser.email,
    fullName: seedUser.fullName,
    primaryRole,
    activeRole: primaryRole,
    availableRoles: seedUser.availableRoles as RoleType[],
    permissions: getDefaultRolePermissions(primaryRole),
    token,
    expiresAt,
  };

  serverSessionStore.set(token, session);

  res.json({ success: true, session, token, mode: 'demo' });
});

/**
 * GET /api/v1/auth/me
 */
router.get('/me', requireAuth, (req: Request, res: Response): void => {
  res.json({ success: true, session: req.user });
});

/**
 * POST /api/v1/auth/switch-role
 */
router.post('/switch-role', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { targetRole } = req.body;
  const user = req.user!;
  const config = getServerConfig();

  if (!targetRole || !user.availableRoles.includes(targetRole)) {
    res.status(403).json({
      error: { code: 'FORBIDDEN_ROLE_SWITCH', message: 'Target role is not assigned to this user.' },
    });
    return;
  }

  // Issue new cryptographic token with updated active role
  const sessionId = `sess_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  const expiresAt = new Date(Date.now() + config.jwtExpiresInSeconds * 1000).toISOString();
  const token = signJwt(
    {
      sub: user.userId,
      org: user.organizationId,
      role: targetRole,
      campus: user.campusId,
      jti: sessionId,
    },
    config.jwtAccessSecret,
    config.jwtExpiresInSeconds
  );

  if (isPostgresMode() && db.isConfigured()) {
    try {
      await db.query(
        `INSERT INTO sessions (id, user_id, organization_id, campus_id, active_role, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, user.userId, user.organizationId, user.campusId, targetRole, expiresAt]
      );
    } catch (err: any) {
      res.status(503).json({
        error: { code: 'DATABASE_UNAVAILABLE', message: `Failed to persist switched role session: ${err.message}` },
      });
      return;
    }
  }

  const updatedSession: UserSession = {
    ...user,
    activeRole: targetRole,
    permissions: getDefaultRolePermissions(targetRole),
    token,
    expiresAt,
  };

  serverSessionStore.set(token, updatedSession);

  await auditRepository.recordEvent({
    organizationId: user.organizationId,
    campusId: user.campusId,
    actorId: user.userId,
    actorName: user.fullName,
    actorRole: targetRole,
    action: 'SWITCH_ROLE',
    module: 'AUTH',
    resource: 'SESSION',
    details: { fromRole: user.activeRole, toRole: targetRole },
    status: 'SUCCESS',
  });

  res.json({ success: true, session: updatedSession, token });
});

/**
 * POST /api/v1/auth/logout
 */
router.post('/logout', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const token = req.user?.token;
  if (token) {
    serverSessionStore.delete(token);

    if (isPostgresMode() && db.isConfigured()) {
      try {
        const config = getServerConfig();
        const payload = token.includes('.') ? verifyJwt(token, config.jwtAccessSecret) : null;
        const sessionLookupId = typeof payload?.jti === 'string' && payload.jti.trim() ? payload.jti.trim() : token;
        if (sessionLookupId.length <= 128) {
          await db.query(`UPDATE sessions SET is_revoked = TRUE WHERE id = $1`, [sessionLookupId]);
        }
      } catch {
        // Safe ignore
      }
    }
  }

  res.json({ success: true, message: 'Logged out successfully.' });
});

export default router;

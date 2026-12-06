/**
 * The Great Garden School OS - Server-Side Authentication & RBAC Middleware
 * Phase 22G-F: Cryptographic JWT Verification, Session Resolution & RBAC Gates
 *
 * Server-side only. Enforces server-authoritative authentication and authorization.
 */

import { Request, Response, NextFunction } from 'express';
import { UserSession, RoleType, PermissionModule, PermissionAction, PermissionScope } from '../../types/auth';
import { can } from '../../shared/authorization/can';
import { db } from '../db/pool';
import { getServerConfig, isPostgresMode } from '../config/env';
import { verifyJwt } from '../security/jwtHelper';

// Extend Express Request with authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: UserSession;
      correlationId?: string;
    }
  }
}

import { getDefaultRolePermissions } from '../../config/permissions.config';

// In-memory session cache for server validation
export const serverSessionStore = new Map<string, UserSession>();

/**
 * Extracts and verifies Bearer token, populating req.user
 */
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    next();
    return;
  }

  try {
    const config = getServerConfig();
    let sessionLookupId = token;

    // 1. Verify cryptographic token signature if formatted as JWT
    if (token.includes('.')) {
      const jwtPayload = verifyJwt(token, config.jwtAccessSecret);
      if (!jwtPayload) {
        // Token has invalid cryptographic signature or is expired
        res.status(401).json({
          error: {
            code: 'INVALID_TOKEN_SIGNATURE',
            message: 'Authentication failed. Session token has an invalid signature or is expired.',
          },
        });
        return;
      }
      if (typeof jwtPayload.jti === 'string' && jwtPayload.jti.trim()) {
        sessionLookupId = jwtPayload.jti.trim();
      }
    }

    // 2. Check server session store
    if (serverSessionStore.has(token)) {
      const session = serverSessionStore.get(token)!;
      if (new Date(session.expiresAt).getTime() > Date.now()) {
        req.user = session;
        next();
        return;
      } else {
        serverSessionStore.delete(token);
        res.status(401).json({
          error: {
            code: 'SESSION_EXPIRED',
            message: 'Session has expired. Please log in again.',
          },
        });
        return;
      }
    }

    // 3. In POSTGRES mode, verify against PostgreSQL sessions table by jti / session ID
    if (isPostgresMode() && db.isConfigured() && sessionLookupId.length <= 128) {
      const resSession = await db.query(
        `SELECT s.id, s.user_id, s.organization_id, s.campus_id, s.active_role, s.expires_at, s.is_revoked,
                u.email, u.full_name, u.status as user_status, o.name as org_name, c.name as campus_name
         FROM sessions s
         JOIN users u ON s.user_id = u.id
         JOIN organizations o ON s.organization_id = o.id
         LEFT JOIN campuses c ON s.campus_id = c.id
         WHERE s.id = $1 AND s.is_revoked = FALSE AND s.expires_at > CURRENT_TIMESTAMP`,
        [sessionLookupId]
      );

      if (resSession.rows.length > 0) {
        const row = resSession.rows[0];
        if (row.user_status === 'suspended' || row.user_status === 'deactivated') {
          res.status(403).json({
            error: {
              code: 'ACCOUNT_DEACTIVATED',
              message: 'This user account has been deactivated or suspended.',
            },
          });
          return;
        }

        const rolesRes = await db.query<{ name: string }>(
          `SELECT r.name
           FROM user_roles ur
           JOIN roles r ON ur.role_id = r.id
           WHERE ur.user_id = $1`,
          [row.user_id]
        );
        const availableRoles: RoleType[] =
          rolesRes.rows.length > 0
            ? (rolesRes.rows.map((r) => r.name as RoleType))
            : [row.active_role as RoleType];
        const activeRole = row.active_role as RoleType;

        const session: UserSession = {
          userId: row.user_id,
          organizationId: row.organization_id,
          organizationName: row.org_name,
          campusId: row.campus_id || 'campus_tgg_main',
          campusName: row.campus_name || 'Main Campus',
          email: row.email,
          fullName: row.full_name,
          primaryRole: activeRole,
          activeRole,
          availableRoles,
          permissions: getDefaultRolePermissions(activeRole),
          token,
          expiresAt: new Date(row.expires_at).toISOString(),
        };

        serverSessionStore.set(token, session);
        req.user = session;
        next();
        return;
      }
    }
  } catch (err: any) {
    console.error('[Auth Middleware Error]:', err.message);
  }

  next();
}

/**
 * Guard: Requires valid authenticated session
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || !req.user.userId) {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required. Missing, invalid, or expired session token.',
      },
    });
    return;
  }

  if (new Date(req.user.expiresAt).getTime() <= Date.now()) {
    res.status(401).json({
      error: {
        code: 'SESSION_EXPIRED',
        message: 'Session has expired. Please log in again.',
      },
    });
    return;
  }

  next();
}

/**
 * Guard: Enforces strict multi-tenant organization boundary
 */
export function requireTenant(paramName: string = 'organizationId') {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
      return;
    }

    const requestedOrg = req.params[paramName] || req.body[paramName] || (req.query[paramName] as string);
    if (requestedOrg && requestedOrg !== req.user.organizationId) {
      if (req.user.activeRole !== 'super_admin') {
        res.status(403).json({
          error: {
            code: 'TENANT_BOUNDARY_VIOLATION',
            message: 'Forbidden: Cross-organization access is strictly forbidden.',
          },
        });
        return;
      }
    }

    next();
  };
}

/**
 * Guard: Enforces campus boundary for campus-scoped roles
 */
export function requireCampus(paramName: string = 'campusId') {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
      return;
    }

    if (req.user.activeRole === 'super_admin') {
      next();
      return;
    }

    const requestedCampus = req.params[paramName] || req.body[paramName] || (req.query[paramName] as string);
    if (requestedCampus && requestedCampus !== req.user.campusId && requestedCampus !== 'all') {
      res.status(403).json({
        error: {
          code: 'CAMPUS_BOUNDARY_VIOLATION',
          message: 'Forbidden: Access to this campus is not permitted for your active role.',
        },
      });
      return;
    }

    next();
  };
}

/**
 * Guard: Enforces granular RBAC permissions
 */
export function requirePermission(
  module: PermissionModule | string,
  action: PermissionAction | string,
  scope?: PermissionScope
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
      return;
    }

    const targetOrg = req.params.organizationId || req.body.organizationId || req.user.organizationId;
    const targetCampus = req.params.campusId || req.body.campusId || req.user.campusId;

    const hasAccess = can(req.user, module, action, scope, {
      targetOrganizationId: targetOrg,
      targetCampusId: targetCampus,
    });

    if (!hasAccess) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Forbidden: Role ${req.user.activeRole} lacks permission to ${action} ${module}.`,
        },
      });
      return;
    }

    next();
  };
}

/**
 * Guard: Enforces specific role(s)
 */
export function requireRole(...allowedRoles: (RoleType | string)[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
      return;
    }

    if (!allowedRoles.includes(req.user.activeRole)) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN_ROLE',
          message: `Forbidden: Active role '${req.user.activeRole}' is not authorized to access this resource. Required: ${allowedRoles.join(', ')}`,
        },
      });
      return;
    }

    next();
  };
}

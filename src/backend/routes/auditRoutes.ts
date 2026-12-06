/**
 * The Great Garden School OS - Audit Log API Routes
 * Phase 22G: Immutable Server-Side Audit Logs Endpoints
 */

import { Router, Request, Response } from 'express';
import { requireAuth, requirePermission } from '../middleware/authMiddleware';
import { auditRepository } from '../repositories/auditRepository';

const router = Router();

/**
 * GET /api/v1/audit
 * Query audit log events scoped to tenant organization
 */
router.get(
  '/',
  requireAuth,
  requirePermission('audit_logs', 'view'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const { campusId, module, action, actorId } = req.query;

      // Restrict campus scoping unless super_admin
      const effectiveCampusId =
        user.activeRole === 'super_admin' ? (campusId as string) : user.campusId;

      const events = await auditRepository.getEvents(
        {
          campusId: effectiveCampusId,
          module: module as any,
          action: action as any,
          actorId: actorId as string,
        },
        user.organizationId
      );

      res.json({
        success: true,
        data: {
          events,
          totalCount: events.length,
        },
      });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'AUDIT_QUERY_FAILED', message: err.message } });
    }
  }
);

/**
 * POST /api/v1/audit
 * Record an audit event from authorized subsystems
 */
router.post(
  '/',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const payload = req.body;

      await auditRepository.recordEvent({
        organizationId: user.organizationId,
        campusId: user.campusId,
        actorId: user.userId,
        actorName: user.fullName,
        actorRole: user.activeRole,
        action: payload.action || 'CUSTOM_EVENT',
        module: payload.module || 'SYSTEM',
        resource: payload.resource || 'GENERAL',
        targetId: payload.targetId,
        targetLabel: payload.targetLabel,
        details: payload.details,
        status: payload.status || 'SUCCESS',
        ipAddress: req.ip,
      });

      res.status(201).json({ success: true, message: 'Audit event recorded.' });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'AUDIT_RECORD_FAILED', message: err.message } });
    }
  }
);

export default router;

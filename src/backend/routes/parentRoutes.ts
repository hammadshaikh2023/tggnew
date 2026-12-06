/**
 * The Great Garden School OS - Parent / Guardian API Routes
 * Phase 22G: Server-Side Multi-Tenant Parent Records & Student Linkages
 *
 * Provides RESTful endpoints for Parent / Guardian records, verified
 * student-guardian relationships, and parent portal queries.
 */

import { Router, Request, Response } from 'express';
import { requireAuth, requirePermission } from '../middleware/authMiddleware';
import { parentRepository } from '../repositories/parentRepository';
import { studentRepository } from '../repositories/studentRepository';
import { auditRepository } from '../repositories/auditRepository';

const router = Router();

/**
 * GET /api/v1/parents
 * List parents with search, status filters, and pagination
 */
router.get(
  '/',
  requireAuth,
  requirePermission('parents', 'view'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const { page, pageSize, search, accountStatus } = req.query;

      // If user is a parent, they can only view their own profile
      if (user.activeRole === 'parent') {
        const parent = await parentRepository.getParentByUserId(user.userId, user.organizationId);
        if (!parent) {
          res.json({
            success: true,
            data: { data: [], totalCount: 0, page: 1, pageSize: 1, totalPages: 0 },
          });
          return;
        }
        res.json({
          success: true,
          data: { data: [parent], totalCount: 1, page: 1, pageSize: 1, totalPages: 1 },
        });
        return;
      }

      const result = await parentRepository.getParents(
        {
          page: page ? parseInt(page as string, 10) : 1,
          pageSize: pageSize ? parseInt(pageSize as string, 10) : 10,
          search: search as string,
          accountStatus: accountStatus as any,
        },
        user.organizationId
      );

      res.json({ success: true, data: result });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'PARENTS_QUERY_FAILED', message: err.message } });
    }
  }
);

/**
 * GET /api/v1/parents/:id
 * Retrieve a single parent profile with linked students
 */
router.get(
  '/:id',
  requireAuth,
  requirePermission('parents', 'view'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const parentId = req.params.id;

      const parent = await parentRepository.getParentById(parentId, user.organizationId);
      if (!parent) {
        res.status(404).json({ error: { code: 'PARENT_NOT_FOUND', message: 'Parent record not found in this organization.' } });
        return;
      }

      // If user is parent role, verify ownership
      if (user.activeRole === 'parent' && parent.userId !== user.userId) {
        res.status(403).json({
          error: {
            code: 'UNAUTHORIZED_PARENT_ACCESS',
            message: 'Forbidden: You can only view your own parent record.',
          },
        });
        return;
      }

      // Fetch linked students
      const linkedStudents = await parentRepository.getLinkedStudentsByParentId(parentId, user.organizationId);

      res.json({
        success: true,
        data: {
          ...parent,
          students: linkedStudents,
        },
      });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'PARENT_FETCH_FAILED', message: err.message } });
    }
  }
);

/**
 * POST /api/v1/parents
 * Create a new parent/guardian record
 */
router.post(
  '/',
  requireAuth,
  requirePermission('parents', 'create'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const payload = req.body;

      if (!payload.firstName || !payload.lastName || !payload.email || !payload.phone) {
        res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'First name, last name, email, and phone are required.' },
        });
        return;
      }

      const created = await parentRepository.createParent(payload, user.organizationId);

      await auditRepository.recordEvent({
        organizationId: user.organizationId,
        campusId: user.campusId,
        actorId: user.userId,
        actorName: user.fullName,
        actorRole: user.activeRole,
        action: 'CREATE',
        module: 'PARENT_PORTAL',
        resource: 'GUARDIAN',
        targetId: created.id,
        targetLabel: created.fullName,
        details: { email: created.email, phone: created.phone },
        status: 'SUCCESS',
        ipAddress: req.ip,
      });

      res.status(201).json({ success: true, data: created });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'PARENT_CREATE_FAILED', message: err.message } });
    }
  }
);

/**
 * PUT /api/v1/parents/:id
 * Update an existing parent record
 */
router.put(
  '/:id',
  requireAuth,
  requirePermission('parents', 'edit'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const parentId = req.params.id;
      const updates = { ...req.body };

      const existing = await parentRepository.getParentById(parentId, user.organizationId);
      if (!existing) {
        res.status(404).json({ error: { code: 'PARENT_NOT_FOUND', message: 'Parent record not found.' } });
        return;
      }

      if (user.activeRole === 'parent' && existing.userId !== user.userId) {
        res.status(403).json({
          error: { code: 'UNAUTHORIZED_PARENT_ACCESS', message: 'Forbidden: You can only edit your own profile.' },
        });
        return;
      }

      delete updates.id;
      delete updates.organizationId;
      delete updates.userId;
      if (user.activeRole !== 'super_admin') {
        delete updates.campusId;
      }

      const updated = await parentRepository.updateParent(parentId, updates, user.organizationId);
      if (!updated) {
        res.status(404).json({ error: { code: 'PARENT_NOT_FOUND', message: 'Parent record not found.' } });
        return;
      }

      await auditRepository.recordEvent({
        organizationId: user.organizationId,
        campusId: user.campusId,
        actorId: user.userId,
        actorName: user.fullName,
        actorRole: user.activeRole,
        action: 'UPDATE',
        module: 'PARENT_PORTAL',
        resource: 'GUARDIAN',
        targetId: parentId,
        targetLabel: updated.fullName,
        details: { changes: Object.keys(updates) },
        status: 'SUCCESS',
        ipAddress: req.ip,
      });

      res.json({ success: true, data: updated });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'PARENT_UPDATE_FAILED', message: err.message } });
    }
  }
);

/**
 * POST /api/v1/parents/:id/link-student
 * Associate a student with a parent/guardian
 */
router.post(
  '/:id/link-student',
  requireAuth,
  requirePermission('parents', 'edit'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const parentId = req.params.id;
      const { studentId, relationship, isPrimary, isEmergencyContact, canPickup } = req.body;

      if (!studentId || !relationship) {
        res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'studentId and relationship are required.' },
        });
        return;
      }

      // Verify parent and student exist in same organization
      const [parent, student] = await Promise.all([
        parentRepository.getParentById(parentId, user.organizationId),
        studentRepository.getStudentById(studentId, user.organizationId),
      ]);

      if (!parent) {
        res.status(404).json({ error: { code: 'PARENT_NOT_FOUND', message: 'Parent record not found.' } });
        return;
      }

      if (!student) {
        res.status(404).json({ error: { code: 'STUDENT_NOT_FOUND', message: 'Student record not found.' } });
        return;
      }

      await parentRepository.linkStudentToGuardian(
        parentId,
        studentId,
        relationship,
        user.organizationId,
        {
          isPrimary: !!isPrimary,
          isEmergencyContact: !!isEmergencyContact,
          canPickup: canPickup !== undefined ? !!canPickup : true,
        }
      );

      await auditRepository.recordEvent({
        organizationId: user.organizationId,
        campusId: user.campusId,
        actorId: user.userId,
        actorName: user.fullName,
        actorRole: user.activeRole,
        action: 'LINK',
        module: 'PARENT_PORTAL',
        resource: 'STUDENT_GUARDIAN_LINK',
        targetId: `${parentId}:${studentId}`,
        targetLabel: `${parent.fullName} -> ${student.fullName}`,
        details: { relationship, isPrimary, isEmergencyContact },
        status: 'SUCCESS',
        ipAddress: req.ip,
      });

      res.json({ success: true, message: 'Student successfully linked to guardian.' });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'LINK_STUDENT_FAILED', message: err.message } });
    }
  }
);

/**
 * DELETE /api/v1/parents/:id/unlink-student/:studentId
 * Remove relationship between parent and student
 */
router.delete(
  '/:id/unlink-student/:studentId',
  requireAuth,
  requirePermission('parents', 'edit'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const { id: parentId, studentId } = req.params;

      await parentRepository.unlinkStudentFromGuardian(parentId, studentId, user.organizationId);

      await auditRepository.recordEvent({
        organizationId: user.organizationId,
        campusId: user.campusId,
        actorId: user.userId,
        actorName: user.fullName,
        actorRole: user.activeRole,
        action: 'UNLINK',
        module: 'PARENT_PORTAL',
        resource: 'STUDENT_GUARDIAN_LINK',
        targetId: `${parentId}:${studentId}`,
        targetLabel: `Unlinked parent ${parentId} from student ${studentId}`,
        status: 'SUCCESS',
        ipAddress: req.ip,
      });

      res.json({ success: true, message: 'Student unlinked successfully.' });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'UNLINK_STUDENT_FAILED', message: err.message } });
    }
  }
);

export default router;

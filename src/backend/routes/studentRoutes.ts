/**
 * The Great Garden School OS - Student API Routes
 * Phase 22G: Server-Side Multi-Tenant Student Records Endpoints
 */

import { Router, Request, Response } from 'express';
import { requireAuth, requirePermission } from '../middleware/authMiddleware';
import { studentRepository } from '../repositories/studentRepository';
import { parentRepository } from '../repositories/parentRepository';
import { auditRepository } from '../repositories/auditRepository';

const router = Router();

/**
 * GET /api/v1/students
 * List students with pagination, search, status, and grade filters
 */
router.get(
  '/',
  requireAuth,
  requirePermission('students', 'view'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const { page, pageSize, search, status, gradeLevel, campusId } = req.query;

      // If user is a parent, they only see their linked students
      if (user.activeRole === 'parent') {
        const linked = await parentRepository.getLinkedStudents(user.userId, user.organizationId);
        res.json({
          success: true,
          data: {
            students: linked,
            totalCount: linked.length,
            page: 1,
            pageSize: linked.length || 10,
            totalPages: 1,
          },
        });
        return;
      }

      // Non-super-admins are strictly scoped to their assigned campus
      const effectiveCampusId = user.activeRole === 'super_admin' ? (campusId as string) : user.campusId;

      const result = await studentRepository.getStudents(
        {
          page: page ? parseInt(page as string, 10) : 1,
          pageSize: pageSize ? parseInt(pageSize as string, 10) : 10,
          search: search as string,
          status: status as any,
          gradeLevel: gradeLevel as string,
        },
        user.organizationId,
        effectiveCampusId
      );

      res.json({ success: true, data: result });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'STUDENTS_QUERY_FAILED', message: err.message } });
    }
  }
);

/**
 * GET /api/v1/students/:id
 * Retrieve single student by ID with tenant isolation & guardian verification
 */
router.get(
  '/:id',
  requireAuth,
  requirePermission('students', 'view'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const studentId = req.params.id;

      // If parent role, verify guardian relationship
      if (user.activeRole === 'parent') {
        const linked = await parentRepository.getLinkedStudents(user.userId, user.organizationId);
        const isLinked = linked.some((s) => s.id === studentId);
        if (!isLinked) {
          res.status(403).json({
            error: {
              code: 'UNAUTHORIZED_STUDENT_ACCESS',
              message: 'Forbidden: You are not authorized to view records for this student.',
            },
          });
          return;
        }
      }

      const student = await studentRepository.getStudentById(studentId, user.organizationId);
      if (!student) {
        res.status(404).json({ error: { code: 'STUDENT_NOT_FOUND', message: 'Student not found in this organization.' } });
        return;
      }

      // Check campus boundary for non-super-admin staff
      if (user.activeRole !== 'super_admin' && user.activeRole !== 'parent') {
        if (student.campusId && student.campusId !== user.campusId) {
          res.status(403).json({
            error: {
              code: 'CROSS_CAMPUS_FORBIDDEN',
              message: 'Forbidden: Student belongs to another campus within the organization.',
            },
          });
          return;
        }
      }

      res.json({ success: true, data: student });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'STUDENT_FETCH_FAILED', message: err.message } });
    }
  }
);

/**
 * POST /api/v1/students
 * Creates student record
 */
router.post(
  '/',
  requireAuth,
  requirePermission('students', 'create'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const body = req.body;

      if (!body.firstName || !body.lastName) {
        res.status(400).json({
          error: { code: 'MISSING_REQUIRED_FIELDS', message: 'firstName and lastName are required.' },
        });
        return;
      }

      const campusId = user.activeRole === 'super_admin' ? body.campusId || user.campusId : user.campusId;

      const created = await studentRepository.createStudent(
        {
          ...body,
          campusId,
        },
        user.organizationId
      );

      await auditRepository.recordEvent({
        organizationId: user.organizationId,
        campusId,
        actorId: user.userId,
        actorName: user.fullName,
        actorRole: user.activeRole,
        action: 'CREATE',
        module: 'STUDENTS',
        resource: 'STUDENT_PROFILE',
        targetId: created.id,
        targetLabel: created.fullName,
        details: { admissionNumber: created.admissionNumber, gradeLevel: created.gradeLevel },
        status: 'SUCCESS',
      });

      res.status(201).json({ success: true, data: created });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'STUDENT_CREATION_FAILED', message: err.message } });
    }
  }
);

/**
 * PUT /api/v1/students/:id
 * Updates student record
 */
router.put(
  '/:id',
  requireAuth,
  requirePermission('students', 'edit'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = req.user!;
      const studentId = req.params.id;
      const updates = { ...req.body };

      const existing = await studentRepository.getStudentById(studentId, user.organizationId);
      if (!existing) {
        res.status(404).json({ error: { code: 'STUDENT_NOT_FOUND', message: 'Student not found in this organization.' } });
        return;
      }

      if (user.activeRole !== 'super_admin' && existing.campusId && existing.campusId !== user.campusId) {
        res.status(403).json({
          error: {
            code: 'CROSS_CAMPUS_FORBIDDEN',
            message: 'Forbidden: Student belongs to another campus within the organization.',
          },
        });
        return;
      }

      // Disallow changing authoritative tenant, ID, or cross-campus reassignment by campus staff
      delete updates.id;
      delete updates.organizationId;
      if (user.activeRole !== 'super_admin') {
        delete updates.campusId;
      }

      const updated = await studentRepository.updateStudent(studentId, updates, user.organizationId);
      if (!updated) {
        res.status(404).json({ error: { code: 'STUDENT_NOT_FOUND', message: 'Student not found in this organization.' } });
        return;
      }

      await auditRepository.recordEvent({
        organizationId: user.organizationId,
        campusId: updated.campusId,
        actorId: user.userId,
        actorName: user.fullName,
        actorRole: user.activeRole,
        action: 'UPDATE',
        module: 'STUDENTS',
        resource: 'STUDENT_PROFILE',
        targetId: updated.id,
        targetLabel: updated.fullName,
        details: { modifiedFields: Object.keys(updates) },
        status: 'SUCCESS',
      });

      res.json({ success: true, data: updated });
    } catch (err: any) {
      const status = err.status || (err.code === 'DATABASE_UNAVAILABLE' ? 503 : 500);
      res.status(status).json({ error: { code: err.code || 'STUDENT_UPDATE_FAILED', message: err.message } });
    }
  }
);

export default router;

/**
 * The Great Garden School OS - Parent & Guardian Repository
 * Phase 22G-F: Durable Relational Guardian Persistence & Fail-Closed Modes
 *
 * Implements real PostgreSQL queries with parameterization, tenant isolation,
 * verified student-guardian relationships, and explicit DATABASE_MODE governance.
 */

import { ParentProfile, ParentFilterParams, PaginatedParentResult, ParentCreatePayload, ParentUpdatePayload } from '../../types/parent';
import { Student } from '../../types/student';
import { db } from '../db/pool';
import { getServerConfig, isPostgresMode } from '../config/env';
import { DatabaseUnavailableError, TenantIsolationViolationError } from '../errors/databaseErrors';
import { parentService } from '../../services/parents/parentService';
import { studentRepository } from './studentRepository';

export class ParentRepository {
  private static instance: ParentRepository;

  private constructor() {}

  public static getInstance(): ParentRepository {
    if (!ParentRepository.instance) {
      ParentRepository.instance = new ParentRepository();
    }
    return ParentRepository.instance;
  }

  public isUsingRealDatabase(): boolean {
    return isPostgresMode() && db.isConfigured();
  }

  public async getParents(
    params: Partial<ParentFilterParams> = {},
    organizationId: string
  ): Promise<PaginatedParentResult> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required for parent queries');
    }

    if (!isPostgresMode()) {
      const res = parentService.getParents(params, {
        userId: 'server_adapter',
        organizationId,
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'system@thegreatgarden.edu',
        fullName: 'System Adapter',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'internal',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      });
      const filtered = res.data.filter((p) => p.organizationId === organizationId);
      return {
        ...res,
        data: filtered,
        totalCount: filtered.length,
      };
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError(
        'POSTGRES_MODE_UNAVAILABLE: PostgreSQL database pool is offline. Refusing to serve uncommitted in-memory records.'
      );
    }

    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(Math.max(1, params.pageSize || 10), 100);
    const offset = (page - 1) * pageSize;

    const conditions: string[] = ['organization_id = $1', 'is_archived = FALSE'];
    const values: any[] = [organizationId];
    let paramIndex = 2;

    if (params.search) {
      conditions.push(`(full_name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR phone ILIKE $${paramIndex})`);
      values.push(`%${params.search}%`);
      paramIndex++;
    }

    if (params.accountStatus && params.accountStatus !== 'all') {
      conditions.push(`status ILIKE $${paramIndex}`);
      values.push(params.accountStatus);
      paramIndex++;
    }

    const whereClause = conditions.join(' AND ');

    const countQuery = `SELECT COUNT(*) as total FROM guardians WHERE ${whereClause}`;
    const countRes = await db.query<{ total: string }>(countQuery, values);
    const totalCount = parseInt(countRes.rows[0]?.total || '0', 10);

    const dataQuery = `
      SELECT id, organization_id as "organizationId", campus_id as "campusId",
             user_id as "userId", first_name as "firstName", last_name as "lastName",
             full_name as "fullName", email, phone, relationship as "primaryRelationship",
             occupation, employer, address, status,
             communication_preference as "communicationPreference",
             portal_access_enabled as "portalAccessEnabled",
             is_archived as "isArchived",
             created_at as "createdAt", updated_at as "updatedAt"
      FROM guardians
      WHERE ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(pageSize, offset);
    const dataRes = await db.query<any>(dataQuery, values);

    return {
      data: dataRes.rows,
      totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
      stats: {
        totalParents: totalCount,
        activeParents: totalCount,
        pendingParents: 0,
        inactiveParents: 0,
        multiChildFamilies: 0,
        totalActiveChildren: 0,
      },
    };
  }

  public async getParentById(id: string, organizationId: string): Promise<ParentProfile | null> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required for parent query');
    }

    if (!isPostgresMode()) {
      const p = parentService.getParentById(id);
      if (p && p.organizationId === organizationId) return p;
      return null;
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: PostgreSQL database pool is offline.');
    }

    const res = await db.query<any>(
      `SELECT id, organization_id as "organizationId", campus_id as "campusId",
              user_id as "userId", first_name as "firstName", last_name as "lastName",
              full_name as "fullName", email, phone, relationship as "primaryRelationship",
              occupation, employer, address, status,
              communication_preference as "communicationPreference",
              portal_access_enabled as "portalAccessEnabled",
              is_archived as "isArchived",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM guardians
       WHERE id = $1 AND organization_id = $2 AND is_archived = FALSE`,
      [id, organizationId]
    );

    return res.rows[0] || null;
  }

  public async getParentByUserId(userId: string, organizationId: string): Promise<ParentProfile | null> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required');
    }

    if (!isPostgresMode()) {
      const all = parentService.getParents({}, {
        userId,
        organizationId,
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'system@thegreatgarden.edu',
        fullName: 'System Adapter',
        primaryRole: 'super_admin',
        activeRole: 'super_admin',
        availableRoles: ['super_admin'],
        permissions: [],
        token: 'internal',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      });
      return all.data.find((p) => p.userId === userId || p.email.toLowerCase().includes(userId.toLowerCase())) || null;
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: PostgreSQL database pool is offline.');
    }

    const res = await db.query<any>(
      `SELECT id, organization_id as "organizationId", campus_id as "campusId",
              user_id as "userId", first_name as "firstName", last_name as "lastName",
              full_name as "fullName", email, phone, relationship as "primaryRelationship",
              occupation, employer, address, status,
              communication_preference as "communicationPreference",
              portal_access_enabled as "portalAccessEnabled",
              is_archived as "isArchived",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM guardians
       WHERE user_id = $1 AND organization_id = $2 AND is_archived = FALSE`,
      [userId, organizationId]
    );

    return res.rows[0] || null;
  }

  public async getLinkedStudents(guardianId: string, organizationId: string): Promise<Student[]> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required');
    }

    if (!isPostgresMode()) {
      let p = parentService.getParentById(guardianId);
      if (!p) {
        p = await this.getParentByUserId(guardianId, organizationId);
      }
      if (!p || p.organizationId !== organizationId) return [];
      const students: Student[] = [];
      const studentIds = Array.from(
        new Set(
          (p.relationships || [])
            .map((r) => r.studentId)
            .concat((p.linkedStudents || []).map((l) => l.id))
        )
      );
      for (const sId of studentIds) {
        const s = await studentRepository.getStudentById(sId, organizationId);
        if (s && s.organizationId === organizationId) students.push(s);
      }
      return students;
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: PostgreSQL database pool is offline.');
    }

    const query = `
      SELECT DISTINCT s.id, s.organization_id as "organizationId", s.campus_id as "campusId",
             s.admission_number as "admissionNumber", s.roll_number as "rollNumber",
             s.first_name as "firstName", s.middle_name as "middleName", s.last_name as "lastName",
             s.full_name as "fullName", s.gender, s.date_of_birth as "dateOfBirth",
             s.email, s.phone, s.avatar_url as "avatarUrl", s.academic_year as "academicYear",
             s.grade_level as "gradeLevel", s.class_section_name as "classSectionName",
             s.status, s.fee_status as "feeStatus", s.fee_balance_due_minor as "feeBalanceDueMinor",
             s.gpa, s.attendance_rate as "attendanceRate"
      FROM student_guardians sg
      JOIN guardians g ON sg.guardian_id = g.id
      JOIN students s ON sg.student_id = s.id
      WHERE (sg.guardian_id = $1 OR g.user_id = $1)
        AND sg.organization_id = $2
        AND g.organization_id = $2
        AND g.is_archived = FALSE
        AND s.is_archived = FALSE
    `;

    const res = await db.query<Student>(query, [guardianId, organizationId]);
    return res.rows;
  }

  public async getLinkedStudentsByParentId(parentId: string, organizationId: string): Promise<Student[]> {
    return this.getLinkedStudents(parentId, organizationId);
  }

  public async createParent(payload: ParentCreatePayload, organizationId: string): Promise<ParentProfile> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required to create a parent');
    }

    const id = `par_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const firstName = payload.firstName || '';
    const lastName = payload.lastName || '';
    const fullName = payload.fullName || `${firstName} ${lastName}`.trim();

    if (!isPostgresMode()) {
      return parentService.createParent(payload, {
        userId: 'server_adapter',
        organizationId,
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'system@thegreatgarden.edu',
        fullName: 'System Adapter',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'internal',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      });
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: Cannot create parent without active PostgreSQL connection.');
    }

    const query = `
      INSERT INTO guardians (
        id, organization_id, campus_id, first_name, last_name, full_name,
        email, phone, relationship, occupation, employer, address, status,
        communication_preference, portal_access_enabled
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING id, organization_id as "organizationId", campus_id as "campusId",
                first_name as "firstName", last_name as "lastName", full_name as "fullName",
                email, phone, relationship as "primaryRelationship", occupation, employer,
                address, status, communication_preference as "communicationPreference",
                portal_access_enabled as "portalAccessEnabled", is_archived as "isArchived",
                created_at as "createdAt", updated_at as "updatedAt"
    `;

    const values = [
      id,
      organizationId,
      payload.campusId || 'campus_tgg_main',
      firstName,
      lastName,
      fullName,
      payload.email,
      payload.phone,
      payload.relationship || 'Guardian',
      payload.occupation || null,
      payload.employer || null,
      payload.address || null,
      'Active',
      payload.communicationPreference || 'All',
      true,
    ];

    const res = await db.query<any>(query, values);
    return res.rows[0];
  }

  public async updateParent(
    id: string,
    payload: ParentUpdatePayload,
    organizationId: string
  ): Promise<ParentProfile> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required to update a parent');
    }

    if (!isPostgresMode()) {
      return parentService.updateParent(id, payload, {
        userId: 'server_adapter',
        organizationId,
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'system@thegreatgarden.edu',
        fullName: 'System Adapter',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'internal',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      });
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: Cannot update parent without active PostgreSQL connection.');
    }

    const existing = await this.getParentById(id, organizationId);
    if (!existing) {
      throw new Error('Parent record not found.');
    }

    const updates: string[] = ['updated_at = CURRENT_TIMESTAMP'];
    const values: any[] = [id, organizationId];
    let paramIndex = 3;

    if (payload.firstName !== undefined) {
      updates.push(`first_name = $${paramIndex}`);
      values.push(payload.firstName);
      paramIndex++;
    }
    if (payload.lastName !== undefined) {
      updates.push(`last_name = $${paramIndex}`);
      values.push(payload.lastName);
      paramIndex++;
    }
    if ((payload as any).fullName !== undefined) {
      updates.push(`full_name = $${paramIndex}`);
      values.push((payload as any).fullName);
      paramIndex++;
    } else if (payload.firstName !== undefined || payload.lastName !== undefined) {
      const nextFirst = payload.firstName !== undefined ? payload.firstName : existing.firstName;
      const nextLast = payload.lastName !== undefined ? payload.lastName : existing.lastName;
      updates.push(`full_name = $${paramIndex}`);
      values.push(`${nextFirst} ${nextLast}`.trim());
      paramIndex++;
    }
    if (payload.email !== undefined) {
      updates.push(`email = $${paramIndex}`);
      values.push(payload.email);
      paramIndex++;
    }
    if (payload.phone !== undefined) {
      updates.push(`phone = $${paramIndex}`);
      values.push(payload.phone);
      paramIndex++;
    }
    if ((payload as any).relationship !== undefined) {
      updates.push(`relationship = $${paramIndex}`);
      values.push((payload as any).relationship);
      paramIndex++;
    }
    if (payload.occupation !== undefined) {
      updates.push(`occupation = $${paramIndex}`);
      values.push(payload.occupation);
      paramIndex++;
    }
    if (payload.employer !== undefined) {
      updates.push(`employer = $${paramIndex}`);
      values.push(payload.employer);
      paramIndex++;
    }
    if (payload.address !== undefined) {
      updates.push(`address = $${paramIndex}`);
      values.push(payload.address);
      paramIndex++;
    }
    if (payload.communicationPreference !== undefined) {
      updates.push(`communication_preference = $${paramIndex}`);
      values.push(payload.communicationPreference);
      paramIndex++;
    }
    if (payload.status !== undefined) {
      updates.push(`status = $${paramIndex}`);
      values.push(payload.status);
      paramIndex++;
    }
    if ((payload as any).portalAccessEnabled !== undefined) {
      updates.push(`portal_access_enabled = $${paramIndex}`);
      values.push(Boolean((payload as any).portalAccessEnabled));
      paramIndex++;
    }

    const query = `
      UPDATE guardians
      SET ${updates.join(', ')}
      WHERE id = $1 AND organization_id = $2
      RETURNING id, organization_id as "organizationId", campus_id as "campusId",
                user_id as "userId", first_name as "firstName", last_name as "lastName",
                full_name as "fullName", email, phone, relationship as "primaryRelationship",
                occupation, employer, address, status,
                communication_preference as "communicationPreference",
                portal_access_enabled as "portalAccessEnabled",
                is_archived as "isArchived",
                created_at as "createdAt", updated_at as "updatedAt"
    `;

    const res = await db.query<any>(query, values);
    return res.rows[0];
  }

  public async linkStudent(
    studentId: string,
    guardianId: string,
    organizationId: string,
    relationship: string = 'Guardian',
    isPrimary: boolean = false
  ): Promise<boolean> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required to link student');
    }

    if (!isPostgresMode()) {
      return parentService.linkStudentToParent(
        guardianId,
        studentId,
        relationship as any,
        {
          isPrimaryGuardian: !!isPrimary,
          isEmergencyContact: true,
          canPickup: true,
          canReceiveNotifications: true,
          canViewAcademicInformation: true,
          canViewAttendance: true,
          canViewFees: true,
          canViewResults: true,
          canCommunicate: true,
        },
        {
          userId: 'server_adapter',
          organizationId,
          organizationName: 'The Great Garden',
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          email: 'system@thegreatgarden.edu',
          fullName: 'System Adapter',
          primaryRole: 'school_admin',
          activeRole: 'school_admin',
          availableRoles: ['school_admin'],
          permissions: [],
          token: 'internal',
          expiresAt: new Date(Date.now() + 3600000).toISOString(),
        }
      );
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: Cannot link student without active PostgreSQL connection.');
    }

    // Verify student exists in same organization
    const student = await studentRepository.getStudentById(studentId, organizationId);
    if (!student) {
      throw new Error(`Student ${studentId} not found in organization ${organizationId}`);
    }

    const id = `rel_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const query = `
      INSERT INTO student_guardians (
        id, organization_id, student_id, guardian_id, relationship, is_primary, is_emergency_contact, can_pickup
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (student_id, guardian_id) DO UPDATE
      SET relationship = EXCLUDED.relationship, is_primary = EXCLUDED.is_primary
    `;

    await db.query(query, [id, organizationId, studentId, guardianId, relationship, isPrimary, true, true]);
    return true;
  }

  public async linkStudentToGuardian(
    parentId: string,
    studentId: string,
    relationship: string,
    organizationId: string,
    options: { isPrimary?: boolean; isEmergencyContact?: boolean; canPickup?: boolean } = {}
  ): Promise<boolean> {
    return this.linkStudent(studentId, parentId, organizationId, relationship, options.isPrimary ?? false);
  }

  public async unlinkStudentFromGuardian(
    parentId: string,
    studentId: string,
    organizationId: string
  ): Promise<boolean> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required to unlink student');
    }

    if (!isPostgresMode()) {
      return parentService.unlinkStudentFromParent(parentId, studentId, {
        userId: 'server_adapter',
        organizationId,
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'system@thegreatgarden.edu',
        fullName: 'System Adapter',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'internal',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      });
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: Cannot unlink student without active PostgreSQL connection.');
    }

    await db.query(
      `DELETE FROM student_guardians WHERE guardian_id = $1 AND student_id = $2 AND organization_id = $3`,
      [parentId, studentId, organizationId]
    );
    return true;
  }
}

export const parentRepository = ParentRepository.getInstance();

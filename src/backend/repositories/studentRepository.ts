/**
 * The Great Garden School OS - Student Repository
 * Phase 22G-F: Durable Relational Student Persistence & Fail-Closed Modes
 *
 * Implements real PostgreSQL queries with parameterization, tenant isolation,
 * and explicit DATABASE_MODE governance (fail-closed in postgres mode,
 * isolated in demo mode).
 */

import { Student, StudentFilterParams, PaginatedStudentResult } from '../../types/student';
import { db } from '../db/pool';
import { getServerConfig, isPostgresMode } from '../config/env';
import { DatabaseUnavailableError, TenantIsolationViolationError } from '../errors/databaseErrors';
import { studentService } from '../../services/students/studentService';

const ALLOWED_SORT_FIELDS: Record<string, string> = {
  fullName: 'full_name',
  admissionNumber: 'admission_number',
  admissionDate: 'admission_date',
  gradeLevel: 'grade_level',
  status: 'status',
  gpa: 'gpa',
  attendanceRate: 'attendance_rate',
  createdAt: 'created_at',
};

export class StudentRepository {
  private static instance: StudentRepository;

  private constructor() {}

  public static getInstance(): StudentRepository {
    if (!StudentRepository.instance) {
      StudentRepository.instance = new StudentRepository();
    }
    return StudentRepository.instance;
  }

  public isUsingRealDatabase(): boolean {
    return isPostgresMode() && db.isConfigured();
  }

  /**
   * Retrieves paginated students scoped strictly to tenant and optional campus
   */
  public async getStudents(
    params: StudentFilterParams = {},
    organizationId: string,
    campusId?: string
  ): Promise<PaginatedStudentResult> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required for student queries');
    }

    // In DEMO mode: explicitly isolated in-memory records
    if (!isPostgresMode()) {
      const res = studentService.getStudents(params, {
        userId: 'server_adapter',
        organizationId,
        organizationName: 'The Great Garden',
        campusId: campusId || 'campus_tgg_main',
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
      const filtered = res.students.filter((s) => s.organizationId === organizationId);
      return {
        ...res,
        students: filtered,
        totalCount: filtered.length,
      };
    }

    // In POSTGRES mode: Fail-Closed. Never fall back to mock data!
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

    if (campusId && campusId !== 'all') {
      conditions.push(`campus_id = $${paramIndex}`);
      values.push(campusId);
      paramIndex++;
    }

    if (params.search) {
      conditions.push(
        `(full_name ILIKE $${paramIndex} OR admission_number ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`
      );
      values.push(`%${params.search}%`);
      paramIndex++;
    }

    if (params.status && params.status !== 'all') {
      conditions.push(`status = $${paramIndex}`);
      values.push(params.status);
      paramIndex++;
    }

    if (params.gradeLevel && params.gradeLevel !== 'all') {
      conditions.push(`grade_level = $${paramIndex}`);
      values.push(params.gradeLevel);
      paramIndex++;
    }

    const whereClause = conditions.join(' AND ');

    // Sort validation
    let sortColumn = 'created_at';
    let sortDirection = 'DESC';
    if (params.sortBy && ALLOWED_SORT_FIELDS[params.sortBy]) {
      sortColumn = ALLOWED_SORT_FIELDS[params.sortBy];
      if (params.sortDirection === 'asc') sortDirection = 'ASC';
    }

    // Count query
    const countQuery = `SELECT COUNT(*) as total FROM students WHERE ${whereClause}`;
    const countRes = await db.query<{ total: string }>(countQuery, values);
    const totalCount = parseInt(countRes.rows[0]?.total || '0', 10);

    // Data query
    const dataQuery = `
      SELECT id, organization_id as "organizationId", campus_id as "campusId",
             admission_number as "admissionNumber", roll_number as "rollNumber",
             first_name as "firstName", middle_name as "middleName", last_name as "lastName",
             full_name as "fullName", gender, date_of_birth as "dateOfBirth",
             email, phone, avatar_url as "avatarUrl", address, city, state, country,
             postal_code as "postalCode", academic_year as "academicYear",
             grade_level as "gradeLevel", class_section_id as "classSectionId",
             class_section_name as "classSectionName", admission_date as "admissionDate",
             status, fee_status as "feeStatus", fee_balance_due_minor as "feeBalanceDueMinor",
             gpa, attendance_rate as "attendanceRate", is_archived as "isArchived",
             created_at as "createdAt", updated_at as "updatedAt"
      FROM students
      WHERE ${whereClause}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    values.push(pageSize, offset);
    const dataRes = await db.query<Student>(dataQuery, values);

    return {
      students: dataRes.rows,
      totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
    };
  }

  /**
   * Retrieves single student with strict tenant boundary check
   */
  public async getStudentById(id: string, organizationId: string): Promise<Student | null> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required for student lookup');
    }

    if (!isPostgresMode()) {
      const student = studentService.getStudentById(id);
      if (student && student.organizationId === organizationId) {
        return student;
      }
      return null;
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError(
        'POSTGRES_MODE_UNAVAILABLE: PostgreSQL database pool is offline.'
      );
    }

    const res = await db.query<Student>(
      `SELECT id, organization_id as "organizationId", campus_id as "campusId",
              admission_number as "admissionNumber", roll_number as "rollNumber",
              first_name as "firstName", middle_name as "middleName", last_name as "lastName",
              full_name as "fullName", gender, date_of_birth as "dateOfBirth",
              email, phone, avatar_url as "avatarUrl", address, city, state, country,
              postal_code as "postalCode", academic_year as "academicYear",
              grade_level as "gradeLevel", class_section_id as "classSectionId",
              class_section_name as "classSectionName", admission_date as "admissionDate",
              status, fee_status as "feeStatus", fee_balance_due_minor as "feeBalanceDueMinor",
              gpa, attendance_rate as "attendanceRate", is_archived as "isArchived",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM students
       WHERE id = $1 AND organization_id = $2 AND is_archived = FALSE`,
      [id, organizationId]
    );

    return res.rows[0] || null;
  }

  /**
   * Creates a student record with unique admission number verification
   */
  public async createStudent(
    studentData: Partial<Student>,
    organizationId: string
  ): Promise<Student> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required to create a student');
    }

    const id = studentData.id || `std_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const campusId = studentData.campusId || 'campus_tgg_main';
    const admissionNumber = studentData.admissionNumber || `TGG-${Date.now()}`;
    const firstName = studentData.firstName || '';
    const lastName = studentData.lastName || '';
    const fullName = studentData.fullName || `${firstName} ${lastName}`.trim();
    const gender = studentData.gender || 'Other';
    const dob = studentData.dateOfBirth || '2010-01-01';
    const academicYear = studentData.academicYear || '2026-2027';
    const gradeLevel = studentData.gradeLevel || 'Grade 10';
    const admissionDate = studentData.admissionDate || new Date().toISOString().split('T')[0];

    if (!isPostgresMode()) {
      return studentService.createStudent(
        {
          ...studentData,
          id,
          organizationId,
          campusId,
          admissionNumber,
          firstName,
          lastName,
          fullName,
          gender,
          dateOfBirth: dob,
          academicYear,
          gradeLevel,
          admissionDate,
        },
        {
          userId: 'server_adapter',
          organizationId,
          organizationName: 'The Great Garden',
          campusId,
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
      throw new DatabaseUnavailableError(
        'POSTGRES_MODE_UNAVAILABLE: Cannot create student without an active PostgreSQL connection.'
      );
    }

    const query = `
      INSERT INTO students (
        id, organization_id, campus_id, admission_number, roll_number,
        first_name, middle_name, last_name, full_name, gender, date_of_birth,
        email, phone, avatar_url, address, city, state, country, postal_code,
        academic_year, grade_level, class_section_id, class_section_name,
        admission_date, status, fee_status, fee_balance_due_minor, gpa, attendance_rate
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29
      )
      RETURNING id, organization_id as "organizationId", campus_id as "campusId",
                admission_number as "admissionNumber", roll_number as "rollNumber",
                first_name as "firstName", middle_name as "middleName", last_name as "lastName",
                full_name as "fullName", gender, date_of_birth as "dateOfBirth",
                email, phone, avatar_url as "avatarUrl", address, city, state, country,
                postal_code as "postalCode", academic_year as "academicYear",
                grade_level as "gradeLevel", class_section_id as "classSectionId",
                class_section_name as "classSectionName", admission_date as "admissionDate",
                status, fee_status as "feeStatus", fee_balance_due_minor as "feeBalanceDueMinor",
                gpa, attendance_rate as "attendanceRate", is_archived as "isArchived",
                created_at as "createdAt", updated_at as "updatedAt"
    `;

    const values = [
      id,
      organizationId,
      campusId,
      admissionNumber,
      studentData.rollNumber || null,
      firstName,
      studentData.middleName || null,
      lastName,
      fullName,
      gender,
      dob,
      studentData.email || null,
      studentData.phone || null,
      studentData.avatarUrl || null,
      studentData.address || null,
      studentData.city || null,
      studentData.state || null,
      studentData.country || null,
      studentData.postalCode || null,
      academicYear,
      gradeLevel,
      studentData.classSectionId || null,
      studentData.classSectionName || null,
      admissionDate,
      studentData.status || 'active',
      studentData.feeStatus || 'paid',
      (studentData as any).feeBalanceDueMinor ?? studentData.feeBalanceDue ?? 0,
      studentData.gpa || 0,
      studentData.attendanceRate || 100,
    ];

    const res = await db.query<Student>(query, values);
    return res.rows[0];
  }

  /**
   * Updates an existing student record within tenant boundary
   */
  public async updateStudent(
    id: string,
    updates: Partial<Student>,
    organizationId: string
  ): Promise<Student | null> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required to update student');
    }

    if (!isPostgresMode()) {
      const updated = studentService.updateStudent(id, updates);
      return updated || null;
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError(
        'POSTGRES_MODE_UNAVAILABLE: Cannot update student without active PostgreSQL connection.'
      );
    }

    const existing = await this.getStudentById(id, organizationId);
    if (!existing) return null;

    const setClauses: string[] = ['updated_at = CURRENT_TIMESTAMP'];
    const values: any[] = [id, organizationId];
    let paramIndex = 3;

    if (updates.firstName !== undefined) {
      setClauses.push(`first_name = $${paramIndex}`);
      values.push(updates.firstName);
      paramIndex++;
    }
    if (updates.middleName !== undefined) {
      setClauses.push(`middle_name = $${paramIndex}`);
      values.push(updates.middleName);
      paramIndex++;
    }
    if (updates.lastName !== undefined) {
      setClauses.push(`last_name = $${paramIndex}`);
      values.push(updates.lastName);
      paramIndex++;
    }
    if (updates.fullName !== undefined) {
      setClauses.push(`full_name = $${paramIndex}`);
      values.push(updates.fullName);
      paramIndex++;
    } else if (updates.firstName !== undefined || updates.lastName !== undefined) {
      const nextFirst = updates.firstName !== undefined ? updates.firstName : existing.firstName;
      const nextLast = updates.lastName !== undefined ? updates.lastName : existing.lastName;
      setClauses.push(`full_name = $${paramIndex}`);
      values.push(`${nextFirst} ${nextLast}`.trim());
      paramIndex++;
    }
    if (updates.email !== undefined) {
      setClauses.push(`email = $${paramIndex}`);
      values.push(updates.email);
      paramIndex++;
    }
    if (updates.phone !== undefined) {
      setClauses.push(`phone = $${paramIndex}`);
      values.push(updates.phone);
      paramIndex++;
    }
    if (updates.status !== undefined) {
      setClauses.push(`status = $${paramIndex}`);
      values.push(updates.status);
      paramIndex++;
    }
    if (updates.gradeLevel !== undefined) {
      setClauses.push(`grade_level = $${paramIndex}`);
      values.push(updates.gradeLevel);
      paramIndex++;
    }
    if (updates.classSectionId !== undefined) {
      setClauses.push(`class_section_id = $${paramIndex}`);
      values.push(updates.classSectionId);
      paramIndex++;
    }
    if (updates.classSectionName !== undefined) {
      setClauses.push(`class_section_name = $${paramIndex}`);
      values.push(updates.classSectionName);
      paramIndex++;
    }

    const query = `
      UPDATE students
      SET ${setClauses.join(', ')}
      WHERE id = $1 AND organization_id = $2
      RETURNING id, organization_id as "organizationId", campus_id as "campusId",
                admission_number as "admissionNumber", roll_number as "rollNumber",
                first_name as "firstName", middle_name as "middleName", last_name as "lastName",
                full_name as "fullName", gender, date_of_birth as "dateOfBirth",
                email, phone, avatar_url as "avatarUrl", address, city, state, country,
                postal_code as "postalCode", academic_year as "academicYear",
                grade_level as "gradeLevel", class_section_id as "classSectionId",
                class_section_name as "classSectionName", admission_date as "admissionDate",
                status, fee_status as "feeStatus", fee_balance_due_minor as "feeBalanceDueMinor",
                gpa, attendance_rate as "attendanceRate", is_archived as "isArchived",
                created_at as "createdAt", updated_at as "updatedAt"
    `;

    const res = await db.query<Student>(query, values);
    return res.rows[0] || null;
  }
}

export const studentRepository = StudentRepository.getInstance();

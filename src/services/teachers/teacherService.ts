/**
 * The Great Garden School OS - Complete Teacher & Faculty Management Service
 * Multi-tenant, campus-isolated backend engine with role-based scoping,
 * audit logging, conflict detection, and secure document access controls.
 */

import {
  Teacher,
  TeacherFilterParams,
  PaginatedTeachersResponse,
  Department,
  Designation,
  TeacherSubjectAssignment,
  TeacherClassAssignment,
  TeacherTimetablePeriod,
  TeacherAttendanceRecord,
  TeacherLeaveType,
  TeacherLeaveRequest,
  TeacherLeaveBalance,
  TeacherPerformanceReview,
  TeacherDocument,
  TeacherStudyMaterial,
  TeacherHomeworkItem,
} from '../../types/teacher';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_DEPARTMENTS,
  SEED_DESIGNATIONS,
  SEED_LEAVE_TYPES,
  SEED_TEACHERS,
  SEED_TIMETABLE_PERIODS,
  SEED_TEACHER_ATTENDANCE,
  SEED_LEAVE_REQUESTS,
  SEED_PERFORMANCE_REVIEWS,
  SEED_STUDY_MATERIALS,
  SEED_HOMEWORK_ITEMS,
} from '../../db/teacherSeeds';

const STORAGE_KEYS = {
  TEACHERS: 'tgg_teachers_v1',
  DEPARTMENTS: 'tgg_departments_v1',
  DESIGNATIONS: 'tgg_designations_v1',
  LEAVE_TYPES: 'tgg_leave_types_v1',
  LEAVE_REQUESTS: 'tgg_leave_requests_v1',
  TIMETABLE: 'tgg_teacher_timetable_v1',
  ATTENDANCE: 'tgg_teacher_attendance_v1',
  PERFORMANCE: 'tgg_teacher_performance_v1',
  STUDY_MATERIALS: 'tgg_study_materials_v1',
  HOMEWORK: 'tgg_homework_items_v1',
};

class TeacherService {
  private teachers: Teacher[] = [];
  private departments: Department[] = [];
  private designations: Designation[] = [];
  private leaveTypes: TeacherLeaveType[] = [];
  private leaveRequests: TeacherLeaveRequest[] = [];
  private timetablePeriods: TeacherTimetablePeriod[] = [];
  private attendanceRecords: TeacherAttendanceRecord[] = [];
  private performanceReviews: TeacherPerformanceReview[] = [];
  private studyMaterials: TeacherStudyMaterial[] = [];
  private homeworkItems: TeacherHomeworkItem[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const storedTeachers = localStorage.getItem(STORAGE_KEYS.TEACHERS);
      this.teachers = storedTeachers ? JSON.parse(storedTeachers) : SEED_TEACHERS;

      const storedDepts = localStorage.getItem(STORAGE_KEYS.DEPARTMENTS);
      this.departments = storedDepts ? JSON.parse(storedDepts) : SEED_DEPARTMENTS;

      const storedDesigs = localStorage.getItem(STORAGE_KEYS.DESIGNATIONS);
      this.designations = storedDesigs ? JSON.parse(storedDesigs) : SEED_DESIGNATIONS;

      const storedLt = localStorage.getItem(STORAGE_KEYS.LEAVE_TYPES);
      this.leaveTypes = storedLt ? JSON.parse(storedLt) : SEED_LEAVE_TYPES;

      const storedLr = localStorage.getItem(STORAGE_KEYS.LEAVE_REQUESTS);
      this.leaveRequests = storedLr ? JSON.parse(storedLr) : SEED_LEAVE_REQUESTS;

      const storedTt = localStorage.getItem(STORAGE_KEYS.TIMETABLE);
      this.timetablePeriods = storedTt ? JSON.parse(storedTt) : SEED_TIMETABLE_PERIODS;

      const storedAtt = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
      this.attendanceRecords = storedAtt ? JSON.parse(storedAtt) : SEED_TEACHER_ATTENDANCE;

      const storedPerf = localStorage.getItem(STORAGE_KEYS.PERFORMANCE);
      this.performanceReviews = storedPerf ? JSON.parse(storedPerf) : SEED_PERFORMANCE_REVIEWS;

      const storedMat = localStorage.getItem(STORAGE_KEYS.STUDY_MATERIALS);
      this.studyMaterials = storedMat ? JSON.parse(storedMat) : SEED_STUDY_MATERIALS;

      const storedHw = localStorage.getItem(STORAGE_KEYS.HOMEWORK);
      this.homeworkItems = storedHw ? JSON.parse(storedHw) : SEED_HOMEWORK_ITEMS;
    } catch {
      this.teachers = SEED_TEACHERS;
      this.departments = SEED_DEPARTMENTS;
      this.designations = SEED_DESIGNATIONS;
      this.leaveTypes = SEED_LEAVE_TYPES;
      this.leaveRequests = SEED_LEAVE_REQUESTS;
      this.timetablePeriods = SEED_TIMETABLE_PERIODS;
      this.attendanceRecords = SEED_TEACHER_ATTENDANCE;
      this.performanceReviews = SEED_PERFORMANCE_REVIEWS;
      this.studyMaterials = SEED_STUDY_MATERIALS;
      this.homeworkItems = SEED_HOMEWORK_ITEMS;
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(this.teachers));
      localStorage.setItem(STORAGE_KEYS.DEPARTMENTS, JSON.stringify(this.departments));
      localStorage.setItem(STORAGE_KEYS.DESIGNATIONS, JSON.stringify(this.designations));
      localStorage.setItem(STORAGE_KEYS.LEAVE_TYPES, JSON.stringify(this.leaveTypes));
      localStorage.setItem(STORAGE_KEYS.LEAVE_REQUESTS, JSON.stringify(this.leaveRequests));
      localStorage.setItem(STORAGE_KEYS.TIMETABLE, JSON.stringify(this.timetablePeriods));
      localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(this.attendanceRecords));
      localStorage.setItem(STORAGE_KEYS.PERFORMANCE, JSON.stringify(this.performanceReviews));
      localStorage.setItem(STORAGE_KEYS.STUDY_MATERIALS, JSON.stringify(this.studyMaterials));
      localStorage.setItem(STORAGE_KEYS.HOMEWORK, JSON.stringify(this.homeworkItems));
    } catch (e) {
      console.error('Failed to persist teachers state:', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  // ==========================================
  // TEACHERS QUERY & PAGINATION
  // ==========================================

  public getTeachers(params: TeacherFilterParams, session: UserSession | null = null): PaginatedTeachersResponse {
    let result = [...this.teachers];

    // Organization / Tenant Isolation
    if (session && session.organizationId) {
      result = result.filter((t) => t.organizationId === session.organizationId);
    }

    // Campus Scoping: If user is campus-restricted, filter by session campus
    if (session && session.campusId && session.activeRole !== 'super_admin' && (!session.availableCampuses || session.availableCampuses.length <= 1)) {
      result = result.filter((t) => t.campusId === session.campusId);
    }

    // Filter by explicit campus parameter
    if (params.campusId && params.campusId !== 'all') {
      result = result.filter((t) => t.campusId === params.campusId);
    }

    // Filter by Department
    if (params.departmentId && params.departmentId !== 'all') {
      result = result.filter((t) => t.departmentId === params.departmentId || t.departmentName === params.departmentId);
    }

    // Filter by Designation
    if (params.designationId && params.designationId !== 'all') {
      result = result.filter((t) => t.designationId === params.designationId || t.designationName === params.designationId);
    }

    // Filter by Employment Status
    if (params.employmentStatus && params.employmentStatus !== 'all') {
      result = result.filter((t) => t.employmentStatus.toLowerCase() === params.employmentStatus?.toLowerCase());
    }

    // Filter by Employment Type
    if (params.employmentType && params.employmentType !== 'all') {
      result = result.filter((t) => t.employmentType.toLowerCase() === params.employmentType?.toLowerCase());
    }

    // Filter by Subject
    if (params.subjectName && params.subjectName !== 'all') {
      const subLower = params.subjectName.toLowerCase();
      result = result.filter(
        (t) =>
          t.subjectSpecializations.some((s) => s.subjectName.toLowerCase().includes(subLower)) ||
          t.assignedSubjects.some((s) => s.subjectName.toLowerCase().includes(subLower))
      );
    }

    // Filter by Assigned Class / Section
    if (params.assignedClass && params.assignedClass !== 'all') {
      const clsLower = params.assignedClass.toLowerCase();
      result = result.filter((t) =>
        t.assignedClasses.some(
          (c) =>
            c.classSectionName.toLowerCase().includes(clsLower) ||
            c.gradeLevel.toLowerCase().includes(clsLower)
        )
      );
    }

    // Search query (debounced across Name, Employee ID, Email, Phone, Department, Designation)
    if (params.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.fullName.toLowerCase().includes(q) ||
          t.employeeId.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.phone.toLowerCase().includes(q) ||
          t.departmentName.toLowerCase().includes(q) ||
          t.designationName.toLowerCase().includes(q) ||
          t.specialization.toLowerCase().includes(q)
      );
    }

    // Calculate Summary Metrics
    const total = result.length;
    const active = result.filter((t) => t.employmentStatus === 'Active').length;
    const inactive = result.filter((t) => ['Inactive', 'Suspended', 'Resigned', 'Terminated', 'Retired'].includes(t.employmentStatus)).length;
    const pending = result.filter((t) => t.employmentStatus === 'Pending').length;
    const onLeave = result.filter((t) => t.employmentStatus === 'On Leave').length;

    // Sorting
    const sortBy = params.sortBy || 'fullName';
    const sortDir = params.sortDirection === 'desc' ? -1 : 1;

    result.sort((a, b) => {
      let valA = (a as any)[sortBy];
      let valB = (b as any)[sortBy];

      if (typeof valA === 'string') {
        return valA.localeCompare(valB) * sortDir;
      }
      if (typeof valA === 'number') {
        return (valA - valB) * sortDir;
      }
      return 0;
    });

    // Pagination
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.max(1, params.pageSize || 10);
    const totalPages = Math.ceil(total / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const paginatedTeachers = result.slice(startIndex, startIndex + pageSize);

    return {
      teachers: paginatedTeachers,
      total,
      page,
      pageSize,
      totalPages,
      summary: {
        total,
        active,
        inactive,
        pending,
        onLeave,
      },
    };
  }

  public getAllTeachers(campusId?: string): Teacher[] {
    let list = this.teachers;
    if (campusId && campusId !== 'all') {
      list = list.filter((t) => t.campusId === campusId);
    }
    return list;
  }

  public getTeacherById(id: string, session?: UserSession | null): Teacher | null {
    const teacher = this.teachers.find((t) => t.id === id);
    if (!teacher) return null;

    // IDOR / Security Verification
    if (session && session.organizationId && teacher.organizationId !== session.organizationId) {
      return null;
    }

    // If teacher role: can only view own profile unless authorized as coordinator
    if (session && session.activeRole === 'teacher' && session.userId && teacher.userId !== session.userId && teacher.id !== session.userId) {
      // Allow viewing basic public roster info, but block confidential fields
      return {
        ...teacher,
        documents: [], // Hide HR documents
        emergencyContact: { name: '', relationship: '', phone: '' },
      };
    }

    return teacher;
  }

  public bulkUpdateStatus(ids: string[], status: 'Active' | 'Inactive' | 'On Leave' | 'Pending' | 'Terminated', session: UserSession | null): void {
    const updatedIds: string[] = [];
    this.teachers = this.teachers.map((t) => {
      if (ids.includes(t.id)) {
        updatedIds.push(t.id);
        return {
          ...t,
          employmentStatus: status as any,
          updatedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    this.persist();

    if (updatedIds.length > 0) {
      auditService.log({
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: session?.campusId || 'campus_tgg_main',
        actorId: session?.userId || 'usr_admin_01',
        actorName: session?.fullName || 'Administrator',
        actorEmail: session?.email || 'admin@thegreatgarden.edu',
        actorRole: session?.activeRole || 'school_admin',
        action: 'STAFF_BULK_STATUS_UPDATED' as any,
        entityType: 'Teacher',
        entityId: updatedIds.join(','),
        entityName: `${updatedIds.length} faculty records`,
        changesSummary: `Bulk updated status to ${status} for ${updatedIds.length} faculty members`,
        status: 'SUCCESS',
      });
    }
  }

  // ==========================================
  // TEACHER CRUD & LIFECYCLE
  // ==========================================

  public createTeacher(payload: Partial<Teacher>, session: UserSession | null): Teacher {
    // Unique Employee ID check
    const employeeId = payload.employeeId?.trim() || `EMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const existing = this.teachers.find(
      (t) => t.organizationId === (session?.organizationId || 'org_the_great_garden') && t.employeeId.toLowerCase() === employeeId.toLowerCase()
    );

    if (existing) {
      throw new Error(`Employee ID "${employeeId}" is already assigned to ${existing.fullName}.`);
    }

    const orgId = session?.organizationId || 'org_the_great_garden';
    const campusId = payload.campusId || session?.campusId || 'campus_tgg_main';
    const campusName = payload.campusName || (campusId === 'campus_tgg_main' ? 'Main Campus' : 'Junior Campus');

    const fullName = payload.fullName || `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || 'New Educator';

    const newTeacher: Teacher = {
      id: `tch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId: orgId,
      campusId,
      campusName,
      employeeId,
      firstName: payload.firstName || '',
      middleName: payload.middleName || '',
      lastName: payload.lastName || '',
      preferredName: payload.preferredName || payload.firstName || '',
      fullName,
      avatarUrl:
        payload.avatarUrl ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      dateOfBirth: payload.dateOfBirth || '1990-01-01',
      gender: payload.gender || 'Female',
      nationality: payload.nationality || 'American',
      email: payload.email || `${payload.firstName?.toLowerCase() || 'educator'}.${payload.lastName?.toLowerCase() || 'staff'}@thegreatgarden.edu`,
      phone: payload.phone || '+1 (555) 019-8800',
      alternatePhone: payload.alternatePhone,
      address: payload.address || {
        street: '100 School Garden Lane',
        city: 'Metropolis',
        state: 'CA',
        country: 'United States',
        postalCode: '90210',
      },
      departmentId: payload.departmentId || 'dept_stem',
      departmentName: payload.departmentName || 'Science & STEM',
      designationId: payload.designationId || 'desig_faculty',
      designationName: payload.designationName || 'Teacher / Faculty Instructor',
      employmentType: payload.employmentType || 'Full Time',
      joiningDate: payload.joiningDate || new Date().toISOString().split('T')[0],
      contractStartDate: payload.contractStartDate,
      contractEndDate: payload.contractEndDate,
      employmentStatus: payload.employmentStatus || 'Active',
      reportingManagerId: payload.reportingManagerId,
      reportingManagerName: payload.reportingManagerName,
      workEmail: payload.workEmail || payload.email || `${payload.firstName?.toLowerCase() || 'educator'}@thegreatgarden.edu`,
      highestQualification: payload.highestQualification || 'B.Ed / Master Degree',
      qualifications: payload.qualifications || [],
      certifications: payload.certifications || [],
      specialization: payload.specialization || 'Instruction & Pedagogy',
      yearsOfExperience: payload.yearsOfExperience || 0,
      previousInstitution: payload.previousInstitution,
      bio: payload.bio || '',
      subjectSpecializations: payload.subjectSpecializations || [],
      assignedSubjects: payload.assignedSubjects || [],
      assignedClasses: payload.assignedClasses || [],
      documents: payload.documents || [],
      emergencyContact: payload.emergencyContact || {
        name: 'Emergency Contact',
        relationship: 'Relative',
        phone: '+1 (555) 019-9999',
      },
      userId: payload.userId,
      portalAccessEnabled: payload.portalAccessEnabled ?? true,
      inviteStatus: payload.inviteStatus || 'Active',
      weeklyPeriodsCount: 0,
      attendanceRate: 100.0,
      pendingHomeworkReviews: 0,
      upcomingExamsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.teachers.unshift(newTeacher);
    this.persist();

    // Audit Logging
    auditService.log({
      organizationId: newTeacher.organizationId,
      campusId: newTeacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_CREATED' as any,
      entityType: 'Teacher',
      entityId: newTeacher.id,
      entityName: newTeacher.fullName,
      changesSummary: `Onboarded teacher ${newTeacher.fullName} (${newTeacher.employeeId}) in ${newTeacher.departmentName}`,
      status: 'SUCCESS',
    });

    return newTeacher;
  }

  public updateTeacher(id: string, updates: Partial<Teacher>, session: UserSession | null): Teacher {
    const index = this.teachers.findIndex((t) => t.id === id);
    if (index === -1) throw new Error('Teacher record not found');

    const prev = this.teachers[index];

    // Check Employee ID uniqueness if changed
    if (updates.employeeId && updates.employeeId !== prev.employeeId) {
      const duplicate = this.teachers.find(
        (t) => t.id !== id && t.organizationId === prev.organizationId && t.employeeId.toLowerCase() === updates.employeeId!.toLowerCase()
      );
      if (duplicate) throw new Error(`Employee ID "${updates.employeeId}" is already in use.`);
    }

    const updated: Teacher = {
      ...prev,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.teachers[index] = updated;
    this.persist();

    // Audit Logging
    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_UPDATED' as any,
      entityType: 'Teacher',
      entityId: updated.id,
      entityName: updated.fullName,
      changesSummary: `Updated profile & assignments for ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public archiveTeacher(id: string, session: UserSession | null): void {
    const teacher = this.teachers.find((t) => t.id === id);
    if (!teacher) return;

    this.updateTeacher(id, { employmentStatus: 'Inactive' }, session);

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_ARCHIVED' as any,
      entityType: 'Teacher',
      entityId: teacher.id,
      entityName: teacher.fullName,
      changesSummary: `Archived teacher record for ${teacher.fullName}`,
      status: 'SUCCESS',
    });
  }

  public restoreTeacher(id: string, session: UserSession | null): void {
    const teacher = this.teachers.find((t) => t.id === id);
    if (!teacher) return;

    this.updateTeacher(id, { employmentStatus: 'Active' }, session);

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_RESTORED' as any,
      entityType: 'Teacher',
      entityId: teacher.id,
      entityName: teacher.fullName,
      changesSummary: `Restored active teacher status for ${teacher.fullName}`,
      status: 'SUCCESS',
    });
  }

  // ==========================================
  // DEPARTMENTS & DESIGNATIONS MANAGEMENT
  // ==========================================

  public getDepartments(campusId?: string): Department[] {
    let result = this.departments;
    if (campusId && campusId !== 'all') {
      result = result.filter((d) => d.campusId === campusId || !d.campusId);
    }
    // Calculate live teacherCount for each department
    return result.map((d) => ({
      ...d,
      teacherCount: this.teachers.filter((t) => t.departmentId === d.id && t.employmentStatus === 'Active').length,
    }));
  }

  public getDepartmentById(id: string): Department | undefined {
    const dept = this.departments.find((d) => d.id === id);
    if (!dept) return undefined;
    return {
      ...dept,
      teacherCount: this.teachers.filter((t) => t.departmentId === dept.id && t.employmentStatus === 'Active').length,
    };
  }

  public createDepartment(payload: Partial<Department>, session: UserSession | null): Department {
    if (!payload.name?.trim()) throw new Error('Department name is required');
    const existing = this.departments.find(
      (d) => d.name.toLowerCase() === payload.name!.toLowerCase()
    );
    if (existing) throw new Error(`Department "${payload.name}" already exists.`);

    const newDept: Department = {
      id: payload.id || `dept_${Date.now()}`,
      organizationId: payload.organizationId || session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId || session?.campusId || 'campus_tgg_main',
      campusName: payload.campusName || 'Main Campus',
      name: payload.name.trim(),
      code: payload.code?.trim().toUpperCase() || payload.name.substring(0, 4).toUpperCase(),
      description: payload.description || '',
      headOfDepartmentId: payload.headOfDepartmentId,
      headOfDepartmentName: payload.headOfDepartmentName,
      status: payload.status || 'Active',
      sequence: payload.sequence || this.departments.length + 1,
      teacherCount: 0,
      subjectCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.departments.push(newDept);
    this.persist();

    auditService.log({
      organizationId: newDept.organizationId,
      campusId: newDept.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'DEPARTMENT_CREATED',
      entityType: 'Department',
      entityId: newDept.id,
      entityName: newDept.name,
      changesSummary: `Created academic department ${newDept.name} (${newDept.code})`,
      status: 'SUCCESS',
    });

    return newDept;
  }

  public updateDepartment(id: string, updates: Partial<Department>, session: UserSession | null): Department {
    const index = this.departments.findIndex((d) => d.id === id);
    if (index === -1) throw new Error('Department not found');

    const updated = {
      ...this.departments[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.departments[index] = updated;
    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'DEPARTMENT_UPDATED',
      entityType: 'Department',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated department ${updated.name}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public assignHeadOfDepartment(
    departmentId: string,
    headTeacherId: string | null,
    session: UserSession | null
  ): Department {
    const dept = this.departments.find((d) => d.id === departmentId);
    if (!dept) throw new Error('Department not found');

    let headName = '';
    if (headTeacherId) {
      const teacher = this.teachers.find((t) => t.id === headTeacherId);
      if (!teacher) throw new Error('Selected teacher does not exist.');
      headName = teacher.fullName;
    }

    return this.updateDepartment(
      departmentId,
      {
        headOfDepartmentId: headTeacherId || undefined,
        headOfDepartmentName: headName || undefined,
      },
      session
    );
  }

  public archiveDepartment(id: string, session: UserSession | null): void {
    const dept = this.departments.find((d) => d.id === id);
    if (!dept) return;

    this.updateDepartment(id, { status: 'Inactive' }, session);

    auditService.log({
      organizationId: dept.organizationId,
      campusId: dept.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'DEPARTMENT_ARCHIVED',
      entityType: 'Department',
      entityId: dept.id,
      entityName: dept.name,
      changesSummary: `Archived department ${dept.name}`,
      status: 'SUCCESS',
    });
  }

  public getDesignations(): Designation[] {
    return this.designations;
  }

  public createDesignation(payload: Partial<Designation>, session: UserSession | null): Designation {
    if (!payload.name?.trim()) throw new Error('Designation title is required');

    const newDesig: Designation = {
      id: `desig_${Date.now()}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      name: payload.name.trim(),
      code: payload.code?.trim().toUpperCase() || payload.name.substring(0, 4).toUpperCase(),
      description: payload.description || '',
      departmentId: payload.departmentId,
      departmentName: payload.departmentName,
      status: 'Active',
      teacherCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.designations.push(newDesig);
    this.persist();
    return newDesig;
  }

  public updateDesignation(id: string, updates: Partial<Designation>): Designation {
    const index = this.designations.findIndex((d) => d.id === id);
    if (index === -1) throw new Error('Designation not found');

    const updated = {
      ...this.designations[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.designations[index] = updated;
    this.persist();
    return updated;
  }

  // ==========================================
  // SUBJECT & CLASS ALLOCATIONS (PART 10 & 11)
  // ==========================================

  public assignSubjectToTeacher(
    payload: {
      teacherId: string;
      subjectId: string;
      subjectName: string;
      subjectCode: string;
      gradeLevel: string;
      classSectionId: string;
      classSectionName: string;
      academicYearId: string;
      academicYearName: string;
      periodsPerWeek: number;
    },
    session: UserSession | null
  ): TeacherSubjectAssignment {
    const teacher = this.teachers.find((t) => t.id === payload.teacherId);
    if (!teacher) throw new Error('Teacher not found');

    // Prevent duplicate assignment for same subject, class section, and academic year
    const existing = teacher.assignedSubjects.find(
      (s) =>
        s.subjectId === payload.subjectId &&
        s.classSectionId === payload.classSectionId &&
        s.academicYearId === payload.academicYearId
    );
    if (existing) {
      throw new Error(`Teacher is already assigned to ${payload.subjectName} for ${payload.classSectionName}.`);
    }

    const newAssignment: TeacherSubjectAssignment = {
      id: `asgn_sub_${Date.now()}`,
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      campusName: teacher.campusName,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      subjectId: payload.subjectId,
      subjectName: payload.subjectName,
      subjectCode: payload.subjectCode,
      academicYearId: payload.academicYearId,
      academicYearName: payload.academicYearName,
      gradeLevel: payload.gradeLevel,
      classSectionId: payload.classSectionId,
      classSectionName: payload.classSectionName,
      periodsPerWeek: payload.periodsPerWeek || 4,
      assignedAt: new Date().toISOString(),
      assignedById: session?.userId || 'usr_admin_01',
      assignedByName: session?.fullName || 'School Admin',
    };

    teacher.assignedSubjects.push(newAssignment);
    teacher.weeklyPeriodsCount = teacher.assignedSubjects.reduce((sum, a) => sum + a.periodsPerWeek, 0);
    this.persist();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_SUBJECT_ASSIGNED' as any,
      entityType: 'Teacher',
      entityId: teacher.id,
      entityName: teacher.fullName,
      changesSummary: `Assigned ${payload.subjectName} (${payload.classSectionName}) to ${teacher.fullName}`,
      status: 'SUCCESS',
    });

    return newAssignment;
  }

  public removeSubjectAssignment(teacherId: string, assignmentId: string, session: UserSession | null): void {
    const teacher = this.teachers.find((t) => t.id === teacherId);
    if (!teacher) return;

    teacher.assignedSubjects = teacher.assignedSubjects.filter((a) => a.id !== assignmentId);
    teacher.weeklyPeriodsCount = teacher.assignedSubjects.reduce((sum, a) => sum + a.periodsPerWeek, 0);
    this.persist();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_SUBJECT_REMOVED' as any,
      entityType: 'Teacher',
      entityId: teacher.id,
      entityName: teacher.fullName,
      changesSummary: `Removed subject assignment from ${teacher.fullName}`,
      status: 'SUCCESS',
    });
  }

  public assignClassToTeacher(
    payload: {
      teacherId: string;
      classSectionId: string;
      classSectionName: string;
      gradeLevel: string;
      academicYearId: string;
      academicYearName: string;
      role: 'Subject Teacher' | 'Class Teacher' | 'Assistant Teacher' | 'Substitute Teacher' | 'Coordinator';
      isPrimaryClassTeacher: boolean;
      roomNumber?: string;
    },
    session: UserSession | null
  ): TeacherClassAssignment {
    const teacher = this.teachers.find((t) => t.id === payload.teacherId);
    if (!teacher) throw new Error('Teacher not found');

    // Rule: Single Primary Class Teacher per section per academic year
    if (payload.isPrimaryClassTeacher) {
      this.teachers.forEach((t) => {
        t.assignedClasses.forEach((c) => {
          if (
            c.classSectionId === payload.classSectionId &&
            c.academicYearId === payload.academicYearId &&
            c.isPrimaryClassTeacher &&
            t.id !== payload.teacherId
          ) {
            c.isPrimaryClassTeacher = false; // Demote previous or notify
          }
        });
      });
    }

    // Check duplicate
    const existingIndex = teacher.assignedClasses.findIndex(
      (c) => c.classSectionId === payload.classSectionId && c.academicYearId === payload.academicYearId
    );

    const newAssignment: TeacherClassAssignment = {
      id: `asgn_cls_${Date.now()}`,
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      campusName: teacher.campusName,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      classSectionId: payload.classSectionId,
      classSectionName: payload.classSectionName,
      gradeLevel: payload.gradeLevel,
      academicYearId: payload.academicYearId,
      academicYearName: payload.academicYearName,
      role: payload.role,
      isPrimaryClassTeacher: payload.isPrimaryClassTeacher,
      assignedAt: new Date().toISOString(),
      roomNumber: payload.roomNumber,
    };

    if (existingIndex >= 0) {
      teacher.assignedClasses[existingIndex] = newAssignment;
    } else {
      teacher.assignedClasses.push(newAssignment);
    }

    this.persist();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_CLASS_ASSIGNED' as any,
      entityType: 'Teacher',
      entityId: teacher.id,
      entityName: teacher.fullName,
      changesSummary: `Assigned ${teacher.fullName} as ${payload.role} for ${payload.classSectionName}`,
      status: 'SUCCESS',
    });

    return newAssignment;
  }

  public removeClassAssignment(teacherId: string, classSectionId: string): void {
    const teacher = this.teachers.find((t) => t.id === teacherId);
    if (!teacher) return;

    teacher.assignedClasses = teacher.assignedClasses.filter((c) => c.classSectionId !== classSectionId);
    this.persist();
  }

  // ==========================================
  // TIMETABLE & CONFLICT DETECTION (PART 13)
  // ==========================================

  public getTeacherTimetable(teacherId: string): TeacherTimetablePeriod[] {
    return this.timetablePeriods.filter((t) => t.teacherId === teacherId);
  }

  public checkScheduleConflict(
    teacherId: string,
    dayOfWeek: string,
    periodNumber: number,
    excludePeriodId?: string
  ): { hasConflict: boolean; conflictingPeriod?: TeacherTimetablePeriod } {
    const conflict = this.timetablePeriods.find(
      (p) =>
        p.teacherId === teacherId &&
        p.dayOfWeek === dayOfWeek &&
        p.periodNumber === periodNumber &&
        p.id !== excludePeriodId
    );

    return {
      hasConflict: !!conflict,
      conflictingPeriod: conflict,
    };
  }

  public addTimetablePeriod(
    period: Omit<TeacherTimetablePeriod, 'id'>,
    session: UserSession | null
  ): TeacherTimetablePeriod {
    const conflictCheck = this.checkScheduleConflict(period.teacherId, period.dayOfWeek, period.periodNumber);
    if (conflictCheck.hasConflict) {
      throw new Error(
        `Timetable conflict! Teacher is already scheduled for ${conflictCheck.conflictingPeriod?.classSectionName} (${conflictCheck.conflictingPeriod?.subjectName}) at Period ${period.periodNumber} on ${period.dayOfWeek}.`
      );
    }

    const newPeriod: TeacherTimetablePeriod = {
      ...period,
      id: `tt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };

    this.timetablePeriods.push(newPeriod);
    this.persist();
    return newPeriod;
  }

  public deleteTimetablePeriod(id: string): void {
    this.timetablePeriods = this.timetablePeriods.filter((p) => p.id !== id);
    this.persist();
  }

  // ==========================================
  // ATTENDANCE & LEAVE MANAGEMENT (PART 14 & 15)
  // ==========================================

  public getTeacherAttendance(teacherId: string, dateStart?: string, dateEnd?: string): TeacherAttendanceRecord[] {
    let records = this.attendanceRecords.filter((a) => a.teacherId === teacherId);
    if (dateStart) records = records.filter((r) => r.date >= dateStart);
    if (dateEnd) records = records.filter((r) => r.date <= dateEnd);
    return records.sort((a, b) => b.date.localeCompare(a.date));
  }

  public markTeacherAttendance(record: Omit<TeacherAttendanceRecord, 'id' | 'recordedAt'>, session: UserSession | null): TeacherAttendanceRecord {
    const existingIndex = this.attendanceRecords.findIndex(
      (a) => a.teacherId === record.teacherId && a.date === record.date
    );

    const newRec: TeacherAttendanceRecord = {
      ...record,
      id: `att_${Date.now()}`,
      recordedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      this.attendanceRecords[existingIndex] = newRec;
    } else {
      this.attendanceRecords.unshift(newRec);
    }

    // Update teacher attendance rate
    const teacher = this.teachers.find((t) => t.id === record.teacherId);
    if (teacher) {
      const teacherLogs = this.attendanceRecords.filter((a) => a.teacherId === teacher.id);
      const presents = teacherLogs.filter((l) => ['Present', 'Half Day'].includes(l.status)).length;
      teacher.attendanceRate = teacherLogs.length > 0 ? Number(((presents / teacherLogs.length) * 100).toFixed(1)) : 100.0;
    }

    this.persist();
    return newRec;
  }

  public getLeaveTypes(): TeacherLeaveType[] {
    return this.leaveTypes;
  }

  public getLeaveBalances(teacherId: string): TeacherLeaveBalance[] {
    const teacherRequests = this.leaveRequests.filter((r) => r.teacherId === teacherId);

    return this.leaveTypes.map((lt) => {
      const used = teacherRequests
        .filter((r) => r.leaveTypeId === lt.id && r.status === 'Approved')
        .reduce((sum, r) => sum + r.totalDays, 0);

      const pending = teacherRequests
        .filter((r) => r.leaveTypeId === lt.id && r.status === 'Pending')
        .reduce((sum, r) => sum + r.totalDays, 0);

      return {
        leaveTypeId: lt.id,
        leaveTypeName: lt.name,
        totalAllowed: lt.daysAllowedPerYear,
        used,
        pending,
        remaining: Math.max(0, lt.daysAllowedPerYear - used),
      };
    });
  }

  public getLeaveRequests(teacherId?: string): TeacherLeaveRequest[] {
    if (teacherId) {
      return this.leaveRequests.filter((r) => r.teacherId === teacherId).sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
    }
    return [...this.leaveRequests].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }

  public submitLeaveRequest(
    payload: {
      teacherId: string;
      leaveTypeId: string;
      startDate: string;
      endDate: string;
      totalDays: number;
      reason: string;
    },
    session: UserSession | null
  ): TeacherLeaveRequest {
    const teacher = this.teachers.find((t) => t.id === payload.teacherId);
    if (!teacher) throw new Error('Teacher not found');

    const lt = this.leaveTypes.find((l) => l.id === payload.leaveTypeId);

    const newRequest: TeacherLeaveRequest = {
      id: `lvr_${Date.now()}`,
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      teacherId: teacher.id,
      teacherName: teacher.fullName,
      departmentName: teacher.departmentName,
      leaveTypeId: payload.leaveTypeId,
      leaveTypeName: lt?.name || 'Leave Request',
      startDate: payload.startDate,
      endDate: payload.endDate,
      totalDays: payload.totalDays,
      reason: payload.reason,
      status: 'Pending',
      appliedAt: new Date().toISOString(),
    };

    this.leaveRequests.unshift(newRequest);
    this.persist();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || teacher.id,
      actorName: session?.fullName || teacher.fullName,
      actorEmail: session?.email || teacher.email,
      actorRole: session?.activeRole || 'teacher',
      action: 'TEACHER_LEAVE_SUBMITTED' as any,
      entityType: 'TeacherLeave',
      entityId: newRequest.id,
      entityName: newRequest.leaveTypeName,
      changesSummary: `Submitted ${newRequest.totalDays}-day leave request (${newRequest.leaveTypeName}) for ${teacher.fullName}`,
      status: 'SUCCESS',
    });

    return newRequest;
  }

  public reviewLeaveRequest(
    requestId: string,
    status: 'Approved' | 'Rejected',
    reviewNotes: string,
    session: UserSession | null
  ): TeacherLeaveRequest {
    const index = this.leaveRequests.findIndex((r) => r.id === requestId);
    if (index === -1) throw new Error('Leave request not found');

    const req = this.leaveRequests[index];
    req.status = status;
    req.reviewedById = session?.userId || 'usr_principal_01';
    req.reviewedByName = session?.fullName || 'Principal / Supervisor';
    req.reviewedAt = new Date().toISOString();
    req.reviewNotes = reviewNotes;

    // If approved, update teacher's status if starting today
    if (status === 'Approved') {
      const teacher = this.teachers.find((t) => t.id === req.teacherId);
      const today = new Date().toISOString().split('T')[0];
      if (teacher && req.startDate <= today && req.endDate >= today) {
        teacher.employmentStatus = 'On Leave';
      }
    }

    this.persist();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'usr_principal_01',
      actorName: session?.fullName || 'Principal',
      actorEmail: session?.email || 'principal@thegreatgarden.edu',
      actorRole: session?.activeRole || 'principal',
      action: status === 'Approved' ? ('TEACHER_LEAVE_APPROVED' as any) : ('TEACHER_LEAVE_REJECTED' as any),
      entityType: 'TeacherLeave',
      entityId: req.id,
      entityName: req.leaveTypeName,
      changesSummary: `${status} leave request for ${req.teacherName}. Notes: ${reviewNotes}`,
      status: status === 'Approved' ? 'SUCCESS' : 'WARNING',
    });

    return req;
  }

  // ==========================================
  // SECURE DOCUMENT MANAGEMENT (PART 16)
  // ==========================================

  public uploadTeacherDocument(
    teacherId: string,
    payload: {
      title: string;
      documentType: any;
      fileName: string;
      fileSize: number;
      fileUrl: string;
      mimeType: string;
      expiryDate?: string;
    },
    session: UserSession | null
  ): TeacherDocument {
    const teacher = this.teachers.find((t) => t.id === teacherId);
    if (!teacher) throw new Error('Teacher not found');

    const newDoc: TeacherDocument = {
      id: `doc_tch_${Date.now()}`,
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      teacherId: teacher.id,
      title: payload.title,
      documentType: payload.documentType,
      fileName: payload.fileName,
      fileSize: payload.fileSize,
      fileUrl: payload.fileUrl,
      mimeType: payload.mimeType,
      isVerified: true,
      uploadedAt: new Date().toISOString(),
      expiryDate: payload.expiryDate,
      uploadedById: session?.userId,
      uploadedByName: session?.fullName,
    };

    teacher.documents = [newDoc, ...(teacher.documents || [])];
    this.persist();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_DOCUMENT_UPLOADED' as any,
      entityType: 'TeacherDocument',
      entityId: newDoc.id,
      entityName: newDoc.title,
      changesSummary: `Uploaded confidential document (${newDoc.title}) for teacher ${teacher.fullName}`,
      status: 'SUCCESS',
    });

    return newDoc;
  }

  public deleteTeacherDocument(teacherId: string, documentId: string, session: UserSession | null): void {
    const teacher = this.teachers.find((t) => t.id === teacherId);
    if (!teacher) return;

    teacher.documents = teacher.documents.filter((d) => d.id !== documentId);
    this.persist();

    auditService.log({
      organizationId: teacher.organizationId,
      campusId: teacher.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'TEACHER_DOCUMENT_DELETED' as any,
      entityType: 'TeacherDocument',
      entityId: documentId,
      entityName: 'Document',
      changesSummary: `Removed document from teacher ${teacher.fullName}`,
      status: 'WARNING',
    });
  }

  // ==========================================
  // PERFORMANCE EVALUATION (PART 17)
  // ==========================================

  public getTeacherPerformance(teacherId: string): TeacherPerformanceReview[] {
    return this.performanceReviews.filter((p) => p.teacherId === teacherId);
  }

  public createPerformanceReview(
    payload: Omit<TeacherPerformanceReview, 'id' | 'reviewedAt'>,
    session: UserSession | null
  ): TeacherPerformanceReview {
    const newRev: TeacherPerformanceReview = {
      ...payload,
      id: `perf_${Date.now()}`,
      reviewedAt: new Date().toISOString(),
    };

    this.performanceReviews.unshift(newRev);
    this.persist();

    auditService.log({
      organizationId: newRev.organizationId,
      campusId: newRev.campusId,
      actorId: session?.userId || 'usr_principal_01',
      actorName: session?.fullName || 'Evaluator',
      actorEmail: session?.email || 'principal@thegreatgarden.edu',
      actorRole: session?.activeRole || 'principal',
      action: 'TEACHER_EVALUATED' as any,
      entityType: 'TeacherPerformance',
      entityId: newRev.id,
      entityName: newRev.teacherName,
      changesSummary: `Recorded academic performance review for ${newRev.teacherName} (Rating: ${newRev.overallRating}/5)`,
      status: 'SUCCESS',
    });

    return newRev;
  }

  // ==========================================
  // STUDY MATERIALS & HOMEWORK (PARTS 23 & 25)
  // ==========================================

  public getStudyMaterials(teacherId?: string, classSectionId?: string): TeacherStudyMaterial[] {
    let result = [...this.studyMaterials];
    if (teacherId) result = result.filter((m) => m.teacherId === teacherId);
    if (classSectionId) result = result.filter((m) => m.classSectionId === classSectionId);
    return result.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }

  public addStudyMaterial(material: Omit<TeacherStudyMaterial, 'id' | 'publishedAt' | 'downloadsCount' | 'isArchived'>): TeacherStudyMaterial {
    const newMat: TeacherStudyMaterial = {
      ...material,
      id: `mat_${Date.now()}`,
      publishedAt: new Date().toISOString(),
      isArchived: false,
      downloadsCount: 0,
    };

    this.studyMaterials.unshift(newMat);
    this.persist();
    return newMat;
  }

  public getHomeworkItems(teacherId?: string): TeacherHomeworkItem[] {
    if (teacherId) {
      return this.homeworkItems.filter((h) => h.teacherId === teacherId).sort((a, b) => b.issueDate.localeCompare(a.issueDate));
    }
    return [...this.homeworkItems].sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }

  public addHomeworkItem(hw: Omit<TeacherHomeworkItem, 'id' | 'submissionsCount' | 'status'>): TeacherHomeworkItem {
    const newHw: TeacherHomeworkItem = {
      ...hw,
      id: `hw_${Date.now()}`,
      submissionsCount: 0,
      status: 'Published',
    };

    this.homeworkItems.unshift(newHw);
    this.persist();
    return newHw;
  }
}

export const teacherService = new TeacherService();

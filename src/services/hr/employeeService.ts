/**
 * The Great Garden School OS - Phase 15A Human Resources & Employee Lifecycle Service
 * Multi-tenant, campus-isolated authoritative workforce service.
 * Manages central Employee identity across Teaching, Administration, Operations,
 * Finance, HR, IT, Transport, Healthcare and Facilities.
 *
 * Provides lifecycle state machines (DRAFT -> ONBOARDING -> PROBATION -> ACTIVE ->
 * ON_LEAVE -> NOTICE_PERIOD -> OFFBOARDING -> RESIGNED / TERMINATED / RETIRED).
 * Synchronizes transparently with TeacherService to avoid duplications.
 */

import {
  Employee,
  EmployeeLifecycleStatus,
  StaffCategory,
  EmployeeDocument,
  OnboardingTask,
  OffboardingTask,
  LifecycleEvent,
  HRDashboardStats,
  HRDataQualityIssue,
  EmployeeFilterParams,
  PaginatedEmployeesResponse,
} from '../../types/employee';
import { Department, Designation, Teacher, EmploymentStatus as TeacherEmploymentStatus } from '../../types/teacher';
import { UserSession, RoleType } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { teacherService } from '../teachers/teacherService';
import { SEED_EMPLOYEES, SEED_HR_DEPARTMENTS, SEED_HR_DESIGNATIONS } from '../../db/hrSeeds';

const STORAGE_KEYS = {
  EMPLOYEES: 'tgg_employees_v1',
  DEPARTMENTS: 'tgg_departments_v1',
  DESIGNATIONS: 'tgg_designations_v1',
  RESOLVED_DQ: 'tgg_hr_resolved_dq_v1',
  TEACHERS: 'tgg_teachers_v1',
};

class EmployeeService {
  private employees: Employee[] = [];
  private employeesById: Map<string, Employee> = new Map();
  private employeesByTeacherId: Map<string, Employee> = new Map();
  private departments: Department[] = [];
  private designations: Designation[] = [];
  private resolvedDqIssueIds: Set<string> = new Set();
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private rebuildIndexes(): void {
    this.employeesById.clear();
    this.employeesByTeacherId.clear();
    for (let i = 0; i < this.employees.length; i++) {
      const e = this.employees[i];
      this.employeesById.set(e.id, e);
      if (e.teacherId) {
        this.employeesByTeacherId.set(e.teacherId, e);
      }
    }
  }

  private loadState(): void {
    if (typeof localStorage === 'undefined') {
      this.departments = [...SEED_HR_DEPARTMENTS];
      this.designations = [...SEED_HR_DESIGNATIONS];
      this.employees = [...SEED_EMPLOYEES];
      this.rebuildIndexes();
      return;
    }
    try {
      // 1. Departments
      const storedDepts = localStorage.getItem(STORAGE_KEYS.DEPARTMENTS);
      let depts: Department[] = storedDepts ? JSON.parse(storedDepts) : [];
      if (!depts || depts.length === 0) {
        depts = SEED_HR_DEPARTMENTS;
      } else {
        // Merge missing HR departments into existing departments
        const existingIds = new Set(depts.map((d) => d.id));
        for (const seedDept of SEED_HR_DEPARTMENTS) {
          if (!existingIds.has(seedDept.id)) {
            depts.push(seedDept);
          }
        }
      }
      this.departments = depts;

      // 2. Designations
      const storedDesigs = localStorage.getItem(STORAGE_KEYS.DESIGNATIONS);
      let desigs: Designation[] = storedDesigs ? JSON.parse(storedDesigs) : [];
      if (!desigs || desigs.length === 0) {
        desigs = SEED_HR_DESIGNATIONS;
      } else {
        const existingIds = new Set(desigs.map((d) => d.id));
        for (const seedDesig of SEED_HR_DESIGNATIONS) {
          if (!existingIds.has(seedDesig.id)) {
            desigs.push(seedDesig);
          }
        }
      }
      this.designations = desigs;

      // 3. Resolved DQ issues
      const storedDq = localStorage.getItem(STORAGE_KEYS.RESOLVED_DQ);
      if (storedDq) {
        this.resolvedDqIssueIds = new Set(JSON.parse(storedDq));
      }

      // 4. Employees
      const storedEmployees = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
      let emps: Employee[] = storedEmployees ? JSON.parse(storedEmployees) : [];
      if (!emps || emps.length === 0) {
        emps = [...SEED_EMPLOYEES];
      }

      // 5. Harmonize with existing Teacher records in tgg_teachers_v1
      const storedTeachers = localStorage.getItem(STORAGE_KEYS.TEACHERS);
      if (storedTeachers) {
        try {
          const teachers: Teacher[] = JSON.parse(storedTeachers);
          const existingTeacherIds = new Set(emps.filter((e) => e.teacherId).map((e) => e.teacherId));
          const existingCodes = new Set(emps.map((e) => e.employeeCode));

          for (const teacher of teachers) {
            if (!existingTeacherIds.has(teacher.id) && !existingCodes.has(teacher.employeeId)) {
              // Synthesize HR Employee identity
              const synthEmp: Employee = {
                id: `emp_${teacher.id}`,
                organizationId: teacher.organizationId || 'org_the_great_garden',
                campusId: teacher.campusId || 'campus_tgg_main',
                campusName: teacher.campusName || 'Main Campus',
                employeeCode: teacher.employeeId,
                firstName: teacher.firstName,
                middleName: teacher.middleName || '',
                lastName: teacher.lastName,
                fullName: teacher.fullName,
                preferredName: teacher.preferredName,
                avatarUrl: teacher.avatarUrl,
                gender: (teacher.gender?.toUpperCase() as any) || 'OTHER',
                dateOfBirth: teacher.dateOfBirth || '1985-01-01',
                bloodGroup: 'O+',
                nationality: teacher.nationality || 'United States',
                maritalStatus: 'MARRIED',
                workEmail: teacher.email,
                personalEmail: teacher.email,
                workPhone: teacher.phone,
                personalPhone: teacher.phone,
                address: {
                  street: teacher.address?.street || '',
                  city: teacher.address?.city || '',
                  state: teacher.address?.state || '',
                  postalCode: teacher.address?.postalCode || '',
                  country: teacher.address?.country || 'United States',
                },
                emergencyContacts: teacher.emergencyContact
                  ? [
                      {
                        id: `emg_${teacher.id}_0`,
                        name: teacher.emergencyContact.name,
                        relationship: teacher.emergencyContact.relationship,
                        phone: teacher.emergencyContact.phone,
                        alternatePhone: teacher.emergencyContact.alternatePhone,
                        isPrimary: true,
                      },
                    ]
                  : [],
                staffCategory: 'TEACHING',
                departmentId: teacher.departmentId,
                departmentName: teacher.departmentName,
                designationId: teacher.designationId,
                designationName: teacher.designationName,
                reportsToEmployeeName: 'Dr. Evelyn Hawthorne, Ph.D.',
                reportsToDesignation: 'School Principal & Head of Institution',
                workLocation: 'Main Campus Classrooms',
                workShift: 'Standard Academic (07:45 - 15:45)',
                employmentType: teacher.employmentType === 'Part Time' ? 'PART_TIME' : 'FULL_TIME',
                employmentStatus: teacher.employmentStatus === 'On Leave' ? 'ON_LEAVE' : 'ACTIVE',
                joiningDate: teacher.joiningDate,
                noticePeriodDays: 60,
                isTeachingFaculty: true,
                teacherId: teacher.id,
                subjectSpecializations: teacher.subjectSpecializations?.map((s) => s.subjectName) || [teacher.specialization],
                highestQualification: teacher.highestQualification || 'Bachelor of Education',
                qualifications: (teacher.qualifications as any) || [],
                certifications: (teacher.certifications as any) || [],
                workExperience: [],
                skills: [teacher.specialization, 'Classroom Management', 'Curriculum Delivery'],
                bio: teacher.bio,
                onboardingChecklist: [],
                offboardingChecklist: [],
                lifecycleHistory: [
                  {
                    id: `evt_synth_${teacher.id}`,
                    employeeId: `emp_${teacher.id}`,
                    eventType: 'CREATED',
                    effectiveDate: teacher.joiningDate,
                    notes: 'Synchronized from verified academic faculty registry.',
                    actorId: 'system_sync',
                    actorName: 'System Sync',
                    timestamp: new Date().toISOString(),
                  },
                ],
                documents: [],
                backgroundCheckStatus: 'PASSED',
                userId: teacher.userId,
                systemRole: 'teacher',
                isSystemAccessEnabled: teacher.portalAccessEnabled ?? true,
                createdAt: teacher.createdAt || new Date().toISOString(),
                updatedAt: teacher.updatedAt || new Date().toISOString(),
              };
              emps.push(synthEmp);
            }
          }
        } catch {
          // ignore sync fallback
        }
      }

      this.employees = emps;
      this.persist();
    } catch {
      this.departments = SEED_HR_DEPARTMENTS;
      this.designations = SEED_HR_DESIGNATIONS;
      this.employees = [...SEED_EMPLOYEES];
      this.persist();
    }
  }

  private persist(): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(this.employees));
        localStorage.setItem(STORAGE_KEYS.DEPARTMENTS, JSON.stringify(this.departments));
        localStorage.setItem(STORAGE_KEYS.DESIGNATIONS, JSON.stringify(this.designations));
        localStorage.setItem(STORAGE_KEYS.RESOLVED_DQ, JSON.stringify(Array.from(this.resolvedDqIssueIds)));
      } catch (e) {
        console.error('Failed to persist HR employee state:', e);
      }
    }
    this.rebuildIndexes();
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error('Error in HR listener:', err);
      }
    });
  }

  // ==========================================
  // EMPLOYEE RETRIEVAL & QUERYING
  // ==========================================

  public getAllEmployees(campusId?: string): Employee[] {
    let result = this.employees;
    if (campusId && campusId !== 'all') {
      result = result.filter((e) => !e.campusId || e.campusId === campusId);
    }
    return result;
  }

  public getEmployeeById(id: string): Employee | undefined {
    return this.employeesById.get(id);
  }

  public getEmployeeByTeacherId(teacherId: string): Employee | undefined {
    return this.employeesByTeacherId.get(teacherId);
  }

  public getEmployees(params?: EmployeeFilterParams): PaginatedEmployeesResponse {
    let result = [...this.employees];

    if (!params) {
      return {
        data: result,
        employees: result,
        total: result.length,
        page: 1,
        pageSize: result.length,
        totalPages: 1,
      };
    }

    if (params.campusId && params.campusId !== 'all') {
      result = result.filter((e) => !e.campusId || e.campusId === params.campusId);
    }

    if (params.departmentId && params.departmentId !== 'all') {
      result = result.filter((e) => e.departmentId === params.departmentId);
    }

    if (params.designationId && params.designationId !== 'all') {
      result = result.filter((e) => e.designationId === params.designationId);
    }

    const cat = params.staffCategory || params.category;
    if (cat && cat !== 'ALL' && (cat as string) !== 'all') {
      result = result.filter((e) => e.staffCategory === cat);
    }

    const st = params.employmentStatus || params.status;
    if (st && st !== 'ALL' && (st as string) !== 'all') {
      result = result.filter((e) => e.employmentStatus === st);
    }

    if (params.employmentType && params.employmentType !== 'ALL' && (params.employmentType as string) !== 'all') {
      result = result.filter((e) => e.employmentType === params.employmentType);
    }

    if (params.isTeachingFaculty !== undefined) {
      result = result.filter((e) => e.isTeachingFaculty === params.isTeachingFaculty);
    }

    const search = params.searchQuery || params.search;
    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (e) =>
          e.fullName.toLowerCase().includes(q) ||
          e.employeeCode.toLowerCase().includes(q) ||
          e.workEmail.toLowerCase().includes(q) ||
          (e.personalEmail && e.personalEmail.toLowerCase().includes(q)) ||
          e.departmentName.toLowerCase().includes(q) ||
          e.designationName.toLowerCase().includes(q) ||
          (e.workPhone && e.workPhone.toLowerCase().includes(q)) ||
          (e.personalPhone && e.personalPhone.toLowerCase().includes(q))
      );
    }

    // Sort
    const sortBy = params.sortBy || 'fullName';
    const sortOrder = params.sortOrder || 'asc';
    result.sort((a, b) => {
      let valA: any = (a as any)[sortBy] ?? '';
      let valB: any = (b as any)[sortBy] ?? '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = result.length;
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.max(1, params.pageSize || 25);
    const totalPages = Math.ceil(total / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const paginated = result.slice(startIndex, startIndex + pageSize);

    return {
      data: paginated,
      employees: paginated,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  // ==========================================
  // EMPLOYEE MUTATIONS & CRUD
  // ==========================================

  public createEmployee(data: Partial<Employee>, session?: UserSession | null): Employee {
    const timestamp = new Date().toISOString();
    const id = data.id || `emp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const firstName = data.firstName?.trim() || 'New';
    const lastName = data.lastName?.trim() || 'Employee';
    const fullName = `${firstName} ${lastName}`;

    const newEmp: Employee = {
      id,
      organizationId: data.organizationId || session?.organizationId || 'org_the_great_garden',
      campusId: data.campusId || session?.campusId || 'campus_tgg_main',
      campusName: data.campusName || 'Main Campus',
      employeeCode: data.employeeCode || `EMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      firstName,
      middleName: data.middleName || '',
      lastName,
      fullName,
      preferredName: data.preferredName || firstName,
      avatarUrl: data.avatarUrl || `https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=256&auto=format&fit=crop`,
      gender: data.gender || 'FEMALE',
      dateOfBirth: data.dateOfBirth || '1990-01-01',
      bloodGroup: data.bloodGroup || 'O+',
      nationality: data.nationality || 'United States',
      nationalIdMasked: data.nationalIdMasked || '***-**-0000',
      maritalStatus: data.maritalStatus || 'SINGLE',
      workEmail: data.workEmail || `${firstName.toLowerCase()}.${lastName.toLowerCase()}@thegreatgarden.edu`,
      personalEmail: data.personalEmail || '',
      workPhone: data.workPhone || '+1 (555) 234-5678',
      personalPhone: data.personalPhone || '+1 (555) 000-0000',
      address: data.address || {
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
      },
      emergencyContacts: data.emergencyContacts || [],
      staffCategory: data.staffCategory || 'TEACHING',
      departmentId: data.departmentId || 'dept_stem',
      departmentName: data.departmentName || 'Science & STEM',
      designationId: data.designationId || 'desig_faculty',
      designationName: data.designationName || 'Teacher / Faculty Instructor',
      reportsToEmployeeId: data.reportsToEmployeeId,
      reportsToEmployeeName: data.reportsToEmployeeName || 'Dr. Evelyn Hawthorne, Ph.D.',
      reportsToDesignation: data.reportsToDesignation || 'School Principal & Head of Institution',
      workLocation: data.workLocation || 'Main Campus Building',
      workShift: data.workShift || 'Standard (08:00 - 16:30)',
      employmentType: data.employmentType || 'FULL_TIME',
      employmentStatus: data.employmentStatus || 'ONBOARDING',
      joiningDate: data.joiningDate || timestamp.split('T')[0],
      probationEndDate: data.probationEndDate,
      confirmationDate: data.confirmationDate,
      contractStartDate: data.contractStartDate,
      contractEndDate: data.contractEndDate,
      noticePeriodDays: data.noticePeriodDays ?? 30,
      isTeachingFaculty: data.isTeachingFaculty ?? (data.staffCategory === 'TEACHING' || data.staffCategory === 'ACADEMIC_LEADERSHIP'),
      teacherId: data.teacherId,
      subjectSpecializations: data.subjectSpecializations || [],
      highestQualification: data.highestQualification || 'Bachelor Degree',
      qualifications: data.qualifications || [],
      certifications: data.certifications || [],
      workExperience: data.workExperience || [],
      skills: data.skills || [],
      bio: data.bio || '',
      onboardingChecklist: data.onboardingChecklist || this.generateDefaultOnboardingChecklist(data.staffCategory || 'TEACHING'),
      offboardingChecklist: [],
      lifecycleHistory: [
        {
          id: `evt_${Date.now()}`,
          employeeId: id,
          eventType: 'CREATED',
          effectiveDate: data.joiningDate || timestamp.split('T')[0],
          notes: 'Employee profile established in HR registry.',
          actorId: session?.userId,
          actorName: session?.fullName || 'HR Administrator',
          timestamp,
        },
      ],
      documents: data.documents || [],
      backgroundCheckStatus: data.backgroundCheckStatus || 'PENDING',
      backgroundCheckDate: data.backgroundCheckDate,
      policeClearanceNumber: data.policeClearanceNumber,
      userId: data.userId,
      systemRole: (data.systemRole as RoleType) || (data.isTeachingFaculty ? 'teacher' : 'maintenance_staff'),
      isSystemAccessEnabled: data.isSystemAccessEnabled ?? true,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.employees.unshift(newEmp);
    this.updateDepartmentStaffCounts();
    this.persist();

    auditService.log({
      organizationId: newEmp.organizationId,
      campusId: newEmp.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_CREATED',
      entityType: 'Employee',
      entityId: newEmp.id,
      entityName: newEmp.fullName,
      changesSummary: `Created new employee record for ${newEmp.fullName} (${newEmp.employeeCode}) in ${newEmp.departmentName}`,
      status: 'SUCCESS',
    });

    return newEmp;
  }

  public updateEmployee(id: string, updates: Partial<Employee>, session?: UserSession | null): Employee {
    const index = this.employees.findIndex((e) => e.id === id);
    if (index === -1) {
      throw new Error(`Employee with ID ${id} not found.`);
    }

    const current = this.employees[index];
    const timestamp = new Date().toISOString();

    // Recalculate full name if first or last name changes
    let fullName = current.fullName;
    if (updates.firstName || updates.lastName) {
      const f = updates.firstName ?? current.firstName;
      const l = updates.lastName ?? current.lastName;
      fullName = `${f} ${l}`;
    }

    const updated: Employee = {
      ...current,
      ...updates,
      fullName,
      updatedAt: timestamp,
    };

    this.employees[index] = updated;
    this.updateDepartmentStaffCounts();
    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_UPDATED',
      entityType: 'Employee',
      entityId: updated.id,
      entityName: updated.fullName,
      changesSummary: `Updated profile details for employee ${updated.fullName} (${updated.employeeCode})`,
      status: 'SUCCESS',
    });

    return updated;
  }

  // ==========================================
  // LIFECYCLE MANAGEMENT & STATE MACHINE
  // ==========================================

  public updateLifecycleStatus(
    id: string,
    newStatus: EmployeeLifecycleStatus,
    reason?: string,
    effectiveDate?: string,
    session?: UserSession | null
  ): Employee {
    const employee = this.getEmployeeById(id);
    if (!employee) {
      throw new Error(`Employee ${id} not found.`);
    }

    const oldStatus = employee.employmentStatus;
    if (oldStatus === newStatus) {
      return employee;
    }

    const timestamp = new Date().toISOString();
    const effDate = effectiveDate || timestamp.split('T')[0];

    // Determine corresponding lifecycle event
    let eventType: any = 'STATUS_CHANGED';
    if (newStatus === 'PROBATION') eventType = 'PROBATION_STARTED';
    else if (newStatus === 'ACTIVE' && oldStatus === 'PROBATION') eventType = 'CONFIRMED';
    else if (newStatus === 'ON_LEAVE') eventType = 'LEAVE_STARTED';
    else if (oldStatus === 'ON_LEAVE' && newStatus === 'ACTIVE') eventType = 'LEAVE_RETURNED';
    else if (newStatus === 'NOTICE_PERIOD') eventType = 'NOTICE_SUBMITTED';
    else if (newStatus === 'OFFBOARDING') eventType = 'OFFBOARDING_STARTED';
    else if (newStatus === 'RESIGNED') eventType = 'RESIGNED';
    else if (newStatus === 'TERMINATED') eventType = 'TERMINATED';
    else if (newStatus === 'RETIRED') eventType = 'RETIRED';

    const newEvent: LifecycleEvent = {
      id: `evt_${Date.now()}`,
      employeeId: employee.id,
      eventType,
      effectiveDate: effDate,
      reason,
      notes: `Status transitioned from ${oldStatus} to ${newStatus}${reason ? `: ${reason}` : ''}`,
      actorId: session?.userId,
      actorName: session?.fullName || 'HR Administrator',
      timestamp,
    };

    // If initiating offboarding or notice period, seed offboarding checklist if empty
    let offboardingChecklist = [...employee.offboardingChecklist];
    if ((newStatus === 'OFFBOARDING' || newStatus === 'NOTICE_PERIOD') && offboardingChecklist.length === 0) {
      offboardingChecklist = this.generateDefaultOffboardingChecklist();
    }

    // If confirmation
    const confirmationDate = newStatus === 'ACTIVE' && oldStatus === 'PROBATION' ? effDate : employee.confirmationDate;

    // If termination or resignation, set lastWorkingDate
    const lastWorkingDate =
      newStatus === 'RESIGNED' || newStatus === 'TERMINATED' || newStatus === 'RETIRED'
        ? effDate
        : employee.lastWorkingDate;

    const updated = this.updateEmployee(
      id,
      {
        employmentStatus: newStatus,
        confirmationDate,
        lastWorkingDate,
        exitReason: reason || employee.exitReason,
        lifecycleHistory: [newEvent, ...employee.lifecycleHistory],
        offboardingChecklist,
        isSystemAccessEnabled: newStatus !== 'RESIGNED' && newStatus !== 'TERMINATED' && newStatus !== 'RETIRED',
      },
      session
    );

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_STATUS_CHANGED',
      entityType: 'Employee',
      entityId: updated.id,
      entityName: updated.fullName,
      changesSummary: `Changed lifecycle status from ${oldStatus} to ${newStatus} for ${updated.fullName}`,
      status: 'SUCCESS',
    });

    // Synchronize status to TeacherService if linked
    if (updated.teacherId) {
      try {
        let tStatus: TeacherEmploymentStatus = 'Active';
        if (newStatus === 'ON_LEAVE') tStatus = 'On Leave';
        else if (newStatus === 'TERMINATED') tStatus = 'Terminated';
        else if (newStatus === 'RESIGNED') tStatus = 'Resigned';
        else if (newStatus === 'RETIRED') tStatus = 'Retired';
        else if (newStatus === 'PROBATION' || newStatus === 'ONBOARDING' || newStatus === 'DRAFT') tStatus = 'Pending';
        else if (newStatus === 'NOTICE_PERIOD' || newStatus === 'OFFBOARDING') tStatus = 'Active';

        const access = updated.isSystemAccessEnabled && newStatus !== 'TERMINATED' && newStatus !== 'RESIGNED' && newStatus !== 'RETIRED';

        teacherService.updateTeacher(
          updated.teacherId,
          {
            employmentStatus: tStatus,
            portalAccessEnabled: access,
          },
          session || null
        );
      } catch (err) {
        console.warn('Could not sync status change to TeacherService:', err);
      }
    }

    return updated;
  }

  // ==========================================
  // ONBOARDING & OFFBOARDING TASKS
  // ==========================================

  public updateOnboardingTask(
    employeeId: string,
    taskId: string,
    isCompleted: boolean,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const tasks = emp.onboardingChecklist.map((t) => {
      if (t.id === taskId) {
        return {
          ...t,
          isCompleted,
          completedAt: isCompleted ? new Date().toISOString() : undefined,
          completedById: isCompleted ? session?.userId : undefined,
          completedByName: isCompleted ? session?.fullName || 'HR Administrator' : undefined,
        };
      }
      return t;
    });

    const updated = this.updateEmployee(employeeId, { onboardingChecklist: tasks }, session);

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_ONBOARDING_TASK_COMPLETED',
      entityType: 'EmployeeOnboarding',
      entityId: taskId,
      entityName: `${updated.fullName} Onboarding Task`,
      changesSummary: `Marked onboarding task ${isCompleted ? 'completed' : 'pending'} for ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public updateOffboardingTask(
    employeeId: string,
    taskId: string,
    isCompleted: boolean,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const tasks = emp.offboardingChecklist.map((t) => {
      if (t.id === taskId) {
        return {
          ...t,
          isCompleted,
          completedAt: isCompleted ? new Date().toISOString() : undefined,
          completedById: isCompleted ? session?.userId : undefined,
          completedByName: isCompleted ? session?.fullName || 'HR Administrator' : undefined,
        };
      }
      return t;
    });

    const updated = this.updateEmployee(employeeId, { offboardingChecklist: tasks }, session);

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_OFFBOARDING_TASK_COMPLETED',
      entityType: 'EmployeeOffboarding',
      entityId: taskId,
      entityName: `${updated.fullName} Offboarding Task`,
      changesSummary: `Marked offboarding task ${isCompleted ? 'completed' : 'pending'} for ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public addOnboardingTask(
    employeeId: string,
    task: Omit<OnboardingTask, 'id'>,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const newTask: OnboardingTask = {
      ...task,
      id: `onb_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    };

    return this.updateEmployee(
      employeeId,
      { onboardingChecklist: [...emp.onboardingChecklist, newTask] },
      session
    );
  }

  public addOffboardingTask(
    employeeId: string,
    task: Omit<OffboardingTask, 'id'>,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const newTask: OffboardingTask = {
      ...task,
      id: `off_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    };

    return this.updateEmployee(
      employeeId,
      { offboardingChecklist: [...emp.offboardingChecklist, newTask] },
      session
    );
  }

  // ==========================================
  // DEPARTMENT TRANSFERS & PROMOTIONS
  // ==========================================

  public transferDepartment(
    employeeId: string,
    newDeptId: string,
    newDesignationId: string,
    effectiveDate: string,
    reason: string,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const targetDept = this.departments.find((d) => d.id === newDeptId);
    const targetDesig = this.designations.find((d) => d.id === newDesignationId);

    if (!targetDept) throw new Error('Target department not found');
    if (!targetDesig) throw new Error('Target designation not found');

    const timestamp = new Date().toISOString();
    const event: LifecycleEvent = {
      id: `evt_${Date.now()}`,
      employeeId: emp.id,
      eventType: 'DEPARTMENT_TRANSFERRED',
      effectiveDate,
      previousValue: `${emp.departmentName} (${emp.designationName})`,
      newValue: `${targetDept.name} (${targetDesig.name})`,
      reason,
      notes: `Transferred to ${targetDept.name} as ${targetDesig.name}. Reason: ${reason}`,
      actorId: session?.userId,
      actorName: session?.fullName || 'HR Administrator',
      timestamp,
    };

    const updated = this.updateEmployee(
      employeeId,
      {
        departmentId: targetDept.id,
        departmentName: targetDept.name,
        designationId: targetDesig.id,
        designationName: targetDesig.name,
        lifecycleHistory: [event, ...emp.lifecycleHistory],
      },
      session
    );

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_DEPARTMENT_TRANSFERRED',
      entityType: 'Employee',
      entityId: updated.id,
      entityName: updated.fullName,
      changesSummary: `Transferred ${updated.fullName} from ${emp.departmentName} to ${targetDept.name}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  // ==========================================
  // USER ACCOUNT LINKING
  // ==========================================

  public linkUserAccount(
    employeeId: string,
    userId: string,
    systemRole: RoleType,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const timestamp = new Date().toISOString();
    const event: LifecycleEvent = {
      id: `evt_${Date.now()}`,
      employeeId: emp.id,
      eventType: 'USER_LINKED',
      effectiveDate: timestamp.split('T')[0],
      newValue: `${userId} (${systemRole})`,
      notes: `Linked system authentication credentials [${userId}] with role [${systemRole}]`,
      actorId: session?.userId,
      actorName: session?.fullName || 'IT & HR Administrator',
      timestamp,
    };

    const updated = this.updateEmployee(
      employeeId,
      {
        userId,
        systemRole,
        isSystemAccessEnabled: true,
        lifecycleHistory: [event, ...emp.lifecycleHistory],
      },
      session
    );

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_USER_LINKED',
      entityType: 'Employee',
      entityId: updated.id,
      entityName: updated.fullName,
      changesSummary: `Linked system user account ${userId} with role ${systemRole} for ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public unlinkUserAccount(employeeId: string, session?: UserSession | null): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const timestamp = new Date().toISOString();
    const event: LifecycleEvent = {
      id: `evt_${Date.now()}`,
      employeeId: emp.id,
      eventType: 'USER_UNLINKED',
      effectiveDate: timestamp.split('T')[0],
      previousValue: emp.userId,
      notes: `Revoked and unlinked system authentication credentials`,
      actorId: session?.userId,
      actorName: session?.fullName || 'IT & HR Administrator',
      timestamp,
    };

    const updated = this.updateEmployee(
      employeeId,
      {
        userId: undefined,
        isSystemAccessEnabled: false,
        lifecycleHistory: [event, ...emp.lifecycleHistory],
      },
      session
    );

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_USER_UNLINKED',
      entityType: 'Employee',
      entityId: updated.id,
      entityName: updated.fullName,
      changesSummary: `Unlinked system login user account from ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  // ==========================================
  // DOCUMENT MANAGEMENT & VERIFICATION
  // ==========================================

  public uploadDocument(
    employeeId: string,
    doc: Omit<EmployeeDocument, 'id' | 'uploadedAt'>,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const timestamp = new Date().toISOString();
    const newDoc: EmployeeDocument = {
      ...doc,
      id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      uploadedAt: timestamp,
      status: doc.status || 'PENDING',
    };

    const updated = this.updateEmployee(
      employeeId,
      {
        documents: [newDoc, ...emp.documents],
      },
      session
    );

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_DOCUMENT_UPLOADED',
      entityType: 'EmployeeDocument',
      entityId: newDoc.id,
      entityName: newDoc.title,
      changesSummary: `Uploaded HR document [${newDoc.title}] for employee ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public verifyDocument(
    employeeId: string,
    docId: string,
    isVerified: boolean,
    session?: UserSession | null
  ): Employee {
    const emp = this.getEmployeeById(employeeId);
    if (!emp) throw new Error('Employee not found');

    const timestamp = new Date().toISOString();
    const documents = emp.documents.map((d) => {
      if (d.id === docId) {
        return {
          ...d,
          status: isVerified ? ('VERIFIED' as const) : ('REJECTED' as const),
          verifiedAt: isVerified ? timestamp : undefined,
          verifiedById: isVerified ? session?.userId : undefined,
          verifiedByName: isVerified ? session?.fullName || 'HR Administrator' : undefined,
        };
      }
      return d;
    });

    const updated = this.updateEmployee(employeeId, { documents }, session);

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'EMPLOYEE_DOCUMENT_VERIFIED',
      entityType: 'EmployeeDocument',
      entityId: docId,
      entityName: `Document ${docId}`,
      changesSummary: `Document ${docId} verification set to ${isVerified ? 'VERIFIED' : 'REJECTED'} for ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  // ==========================================
  // ARCHIVAL & RESTORATION
  // ==========================================

  public archiveEmployee(id: string, reason: string, session?: UserSession | null): boolean {
    const emp = this.getEmployeeById(id);
    if (!emp) return false;

    this.updateLifecycleStatus(id, 'TERMINATED', `Archived: ${reason}`, undefined, session);
    return true;
  }

  // ==========================================
  // DEPARTMENTS & DESIGNATIONS
  // ==========================================

  public getDepartments(campusId?: string): Department[] {
    let depts = [...this.departments];
    if (campusId && campusId !== 'all') {
      depts = depts.filter((d) => !d.campusId || d.campusId === campusId);
    }
    return depts;
  }

  public getDepartmentById(id: string): Department | undefined {
    return this.departments.find((d) => d.id === id);
  }

  public createDepartment(dept: Partial<Department>, session?: UserSession | null): Department {
    const timestamp = new Date().toISOString();
    const id = dept.id || `dept_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const newDept: Department = {
      id,
      organizationId: dept.organizationId || session?.organizationId || 'org_the_great_garden',
      campusId: dept.campusId || session?.campusId || 'campus_tgg_main',
      campusName: dept.campusName || 'Main Campus',
      name: dept.name?.trim() || 'New Department',
      code: (dept.code || 'DEPT').toUpperCase().trim(),
      description: dept.description || '',
      type: dept.type || 'ADMINISTRATIVE',
      headOfDepartmentId: dept.headOfDepartmentId,
      headOfDepartmentName: dept.headOfDepartmentName,
      status: dept.status || 'Active',
      teacherCount: 0,
      staffCount: 0,
      sequence: (dept.sequence ?? this.departments.length) + 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.departments.push(newDept);
    this.updateDepartmentStaffCounts();
    this.persist();

    auditService.log({
      organizationId: newDept.organizationId,
      campusId: newDept.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DEPARTMENT_CREATED',
      entityType: 'HRDepartment',
      entityId: newDept.id,
      entityName: newDept.name,
      changesSummary: `Created new department: ${newDept.name} (${newDept.code})`,
      status: 'SUCCESS',
    });

    return newDept;
  }

  public updateDepartment(id: string, updates: Partial<Department>, session?: UserSession | null): Department {
    const index = this.departments.findIndex((d) => d.id === id);
    if (index === -1) throw new Error(`Department ${id} not found.`);

    const current = this.departments[index];
    const updated: Department = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.departments[index] = updated;

    // Cascade name update to employees if department name changed
    if (updates.name && updates.name !== current.name) {
      this.employees = this.employees.map((e) => {
        if (e.departmentId === id) {
          return { ...e, departmentName: updates.name! };
        }
        return e;
      });
    }

    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DEPARTMENT_UPDATED',
      entityType: 'HRDepartment',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated department parameters for ${updated.name}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public getDesignations(campusId?: string): Designation[] {
    let desigs = [...this.designations];
    if (campusId && campusId !== 'all') {
      desigs = desigs.filter((d) => !d.campusId || d.campusId === campusId);
    }
    return desigs;
  }

  public getDesignationById(id: string): Designation | undefined {
    return this.designations.find((d) => d.id === id);
  }

  public createDesignation(desig: Partial<Designation>, session?: UserSession | null): Designation {
    const timestamp = new Date().toISOString();
    const id = desig.id || `desig_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const newDesig: Designation = {
      id,
      organizationId: desig.organizationId || session?.organizationId || 'org_the_great_garden',
      campusId: desig.campusId || session?.campusId,
      name: desig.name?.trim() || 'New Designation',
      code: (desig.code || 'DESIG').toUpperCase().trim(),
      description: desig.description || '',
      departmentId: desig.departmentId,
      departmentName: desig.departmentName,
      staffCategory: desig.staffCategory || 'ADMINISTRATIVE',
      status: desig.status || 'Active',
      teacherCount: 0,
      staffCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.designations.push(newDesig);
    this.updateDepartmentStaffCounts();
    this.persist();

    auditService.log({
      organizationId: newDesig.organizationId,
      campusId: newDesig.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DESIGNATION_CREATED',
      entityType: 'HRDesignation',
      entityId: newDesig.id,
      entityName: newDesig.name,
      changesSummary: `Created new staff designation: ${newDesig.name} (${newDesig.code})`,
      status: 'SUCCESS',
    });

    return newDesig;
  }

  public updateDesignation(id: string, updates: Partial<Designation>, session?: UserSession | null): Designation {
    const index = this.designations.findIndex((d) => d.id === id);
    if (index === -1) throw new Error(`Designation ${id} not found.`);

    const current = this.designations[index];
    const updated: Designation = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.designations[index] = updated;

    // Cascade designation name if changed
    if (updates.name && updates.name !== current.name) {
      this.employees = this.employees.map((e) => {
        if (e.designationId === id) {
          return { ...e, designationName: updates.name! };
        }
        return e;
      });
    }

    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DESIGNATION_UPDATED',
      entityType: 'HRDesignation',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated designation: ${updated.name}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  private updateDepartmentStaffCounts(): void {
    const deptCounts: Record<string, number> = {};
    const desigCounts: Record<string, number> = {};
    const teachingCounts: Record<string, number> = {};

    for (const emp of this.employees) {
      if (emp.employmentStatus !== 'RESIGNED' && emp.employmentStatus !== 'TERMINATED') {
        deptCounts[emp.departmentId] = (deptCounts[emp.departmentId] || 0) + 1;
        desigCounts[emp.designationId] = (desigCounts[emp.designationId] || 0) + 1;
        if (emp.isTeachingFaculty) {
          teachingCounts[emp.departmentId] = (teachingCounts[emp.departmentId] || 0) + 1;
        }
      }
    }

    this.departments = this.departments.map((d) => ({
      ...d,
      staffCount: deptCounts[d.id] || 0,
      teacherCount: teachingCounts[d.id] || 0,
    }));

    this.designations = this.designations.map((desig) => ({
      ...desig,
      staffCount: desigCounts[desig.id] || 0,
      teacherCount: desig.staffCategory === 'TEACHING' ? desigCounts[desig.id] || 0 : 0,
    }));
  }

  // ==========================================
  // HR DASHBOARD ANALYTICS
  // ==========================================

  public getHRDashboardStats(campusId?: string): HRDashboardStats {
    const list = this.getAllEmployees(campusId);

    let activeCount = 0;
    let onboardingCount = 0;
    let probationCount = 0;
    let onLeaveCount = 0;
    let noticePeriodCount = 0;
    let offboardingCount = 0;
    let teachingCount = 0;
    let nonTeachingCount = 0;
    let documentsPendingVerification = 0;
    let backgroundChecksPending = 0;

    const byCategory: Partial<Record<StaffCategory, number>> = {
      TEACHING: 0,
      ACADEMIC_LEADERSHIP: 0,
      ADMINISTRATIVE: 0,
      FINANCE: 0,
      HR: 0,
      IT: 0,
      LIBRARY: 0,
      TRANSPORT: 0,
      HEALTH_WELLNESS: 0,
      FACILITIES_SECURITY: 0,
      EXECUTIVE: 0,
    };

    const byDepartmentMap: Record<string, { count: number; name: string }> = {};

    for (const emp of list) {
      // By status
      if (emp.employmentStatus === 'ACTIVE') activeCount++;
      else if (emp.employmentStatus === 'ONBOARDING') onboardingCount++;
      else if (emp.employmentStatus === 'PROBATION') probationCount++;
      else if (emp.employmentStatus === 'ON_LEAVE') onLeaveCount++;
      else if (emp.employmentStatus === 'NOTICE_PERIOD') noticePeriodCount++;
      else if (emp.employmentStatus === 'OFFBOARDING') offboardingCount++;

      // Teaching vs Non-teaching
      if (emp.isTeachingFaculty) teachingCount++;
      else nonTeachingCount++;

      // Category
      if (emp.staffCategory && byCategory[emp.staffCategory] !== undefined) {
        byCategory[emp.staffCategory]++;
      }

      // Department
      if (!byDepartmentMap[emp.departmentId]) {
        byDepartmentMap[emp.departmentId] = { count: 0, name: emp.departmentName };
      }
      byDepartmentMap[emp.departmentId].count++;

      // Documents
      for (const d of emp.documents) {
        if (d.status === 'PENDING') documentsPendingVerification++;
      }

      // Background checks
      if (emp.backgroundCheckStatus === 'PENDING' || !emp.backgroundCheckStatus) {
        backgroundChecksPending++;
      }
    }

    const byDepartment = Object.entries(byDepartmentMap).map(([departmentId, data]) => ({
      departmentId,
      departmentName: data.name,
      count: data.count,
    }));

    return {
      total: list.length,
      totalEmployees: list.length,
      active: activeCount,
      activeCount,
      onboarding: onboardingCount,
      onboardingCount,
      probation: probationCount,
      probationCount,
      onLeave: onLeaveCount,
      onLeaveCount,
      noticePeriod: noticePeriodCount,
      noticePeriodCount,
      offboarding: offboardingCount,
      offboardingCount,
      teachingFaculty: teachingCount,
      teachingCount,
      nonTeachingStaff: nonTeachingCount,
      nonTeachingCount,
      byCategory,
      byDepartment,
      documentsPendingVerification,
      backgroundChecksPending,
    } as any;
  }

  public getWorkforceStats(campusId?: string) {
    return this.getHRDashboardStats(campusId);
  }

  // ==========================================
  // DATA QUALITY AUDITING
  // ==========================================

  public getDataQualityIssues(campusId?: string): HRDataQualityIssue[] {
    const list = this.getAllEmployees(campusId);
    const issues: HRDataQualityIssue[] = [];

    for (const emp of list) {
      // 1. Missing Emergency Contact
      const emgIssueId = `dq_emg_${emp.id}`;
      if ((!emp.emergencyContacts || emp.emergencyContacts.length === 0) && !this.resolvedDqIssueIds.has(emgIssueId)) {
        issues.push({
          id: emgIssueId,
          employeeId: emp.id,
          employeeName: emp.fullName,
          employeeCode: emp.employeeCode,
          issueType: 'MISSING_EMERGENCY_CONTACT',
          severity: 'HIGH',
          description: 'No verified emergency contact on file for this staff member.',
          remedyActionUrl: `/hr?employeeId=${emp.id}&tab=personal`,
          detectedAt: emp.updatedAt,
        });
      }

      // 2. Missing National ID / Tax Mask
      const ssnIssueId = `dq_nid_${emp.id}`;
      if ((!emp.nationalIdMasked || emp.nationalIdMasked.trim() === '') && !this.resolvedDqIssueIds.has(ssnIssueId)) {
        issues.push({
          id: ssnIssueId,
          employeeId: emp.id,
          employeeName: emp.fullName,
          employeeCode: emp.employeeCode,
          issueType: 'MISSING_NATIONAL_ID',
          severity: 'HIGH',
          description: 'Missing government identification / SSN mask required for statutory compliance.',
          remedyActionUrl: `/hr?employeeId=${emp.id}&tab=personal`,
          detectedAt: emp.updatedAt,
        });
      }

      // 3. Pending Background Check
      const bgIssueId = `dq_bg_${emp.id}`;
      if (
        (emp.backgroundCheckStatus === 'PENDING' || !emp.backgroundCheckStatus) &&
        !this.resolvedDqIssueIds.has(bgIssueId)
      ) {
        issues.push({
          id: bgIssueId,
          employeeId: emp.id,
          employeeName: emp.fullName,
          employeeCode: emp.employeeCode,
          issueType: 'BACKGROUND_CHECK_PENDING',
          severity: emp.isTeachingFaculty ? 'CRITICAL' : 'MEDIUM',
          description: 'Criminal background screening & child safety clearance pending certification.',
          remedyActionUrl: `/hr?employeeId=${emp.id}&tab=compliance`,
          detectedAt: emp.createdAt,
        });
      }

      // 4. Overdue Probation Confirmation
      const probIssueId = `dq_prob_${emp.id}`;
      if (
        emp.employmentStatus === 'PROBATION' &&
        emp.probationEndDate &&
        new Date(emp.probationEndDate) < new Date() &&
        !this.resolvedDqIssueIds.has(probIssueId)
      ) {
        issues.push({
          id: probIssueId,
          employeeId: emp.id,
          employeeName: emp.fullName,
          employeeCode: emp.employeeCode,
          issueType: 'PROBATION_OVERDUE',
          severity: 'MEDIUM',
          description: `Probation period completed on ${emp.probationEndDate}; confirmation decision pending.`,
          remedyActionUrl: `/hr?employeeId=${emp.id}&tab=lifecycle`,
          detectedAt: emp.probationEndDate,
        });
      }

      // 5. Incomplete Onboarding Checklist
      const onbIssueId = `dq_onb_${emp.id}`;
      if (
        emp.employmentStatus === 'ONBOARDING' &&
        emp.onboardingChecklist.some((t) => !t.isCompleted) &&
        !this.resolvedDqIssueIds.has(onbIssueId)
      ) {
        const pendingCount = emp.onboardingChecklist.filter((t) => !t.isCompleted).length;
        issues.push({
          id: onbIssueId,
          employeeId: emp.id,
          employeeName: emp.fullName,
          employeeCode: emp.employeeCode,
          issueType: 'ONBOARDING_INCOMPLETE',
          severity: 'MEDIUM',
          description: `${pendingCount} onboarding milestones remaining before staff activation.`,
          remedyActionUrl: `/hr?employeeId=${emp.id}&tab=lifecycle`,
          detectedAt: emp.createdAt,
        });
      }
    }

    return issues;
  }

  public resolveDataQualityIssue(issueId: string): void {
    this.resolvedDqIssueIds.add(issueId);
    this.persist();

    auditService.log({
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      actorId: 'usr_hr_01',
      actorName: 'HR Administrator',
      actorEmail: 'hr@thegreatgarden.edu',
      actorRole: 'hr_manager',
      action: 'HR_DATA_QUALITY_RESOLVED',
      entityType: 'HRDataQuality',
      entityId: issueId,
      entityName: `Resolved DQ Issue ${issueId}`,
      changesSummary: `Manually dismissed or verified data quality alert ${issueId}`,
      status: 'SUCCESS',
    });
  }

  // ==========================================
  // DEFAULT CHECKLIST BUILDERS
  // ==========================================

  private generateDefaultOnboardingChecklist(category: StaffCategory): OnboardingTask[] {
    const today = new Date().toISOString().split('T')[0];
    const isAcademic = category === 'TEACHING' || category === 'ACADEMIC_LEADERSHIP';

    return [
      {
        id: `onb_${Date.now()}_1`,
        title: 'Verify government ID, legal right-to-work, and Form I-9',
        category: 'DOCUMENTATION',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `onb_${Date.now()}_2`,
        title: 'Complete FBI/DOJ fingerprint criminal background clearance',
        category: 'COMPLIANCE',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `onb_${Date.now()}_3`,
        title: 'Submit official university degree transcripts & verified licenses',
        category: 'DOCUMENTATION',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `onb_${Date.now()}_4`,
        title: 'Provision Google Workspace, School OS staff login & security credentials',
        category: 'IT_PROVISIONING',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `onb_${Date.now()}_5`,
        title: 'Issue RFID smart campus badge, parking permit & facility key assignments',
        category: 'CAMPUS_ACCESS',
        dueDate: today,
        isCompleted: false,
      },
      ...(isAcademic
        ? [
            {
              id: `onb_${Date.now()}_6`,
              title: 'Academic department curriculum alignment & lesson plan standards review',
              category: 'ACADEMIC_ONBOARDING' as const,
              dueDate: today,
              isCompleted: false,
            },
          ]
        : []),
    ];
  }

  private generateDefaultOffboardingChecklist(): OffboardingTask[] {
    const today = new Date().toISOString().split('T')[0];
    return [
      {
        id: `off_${Date.now()}_1`,
        title: 'Departmental handover of student grades, ongoing projects & duties',
        category: 'DEPARTMENTAL_HANDOVER',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `off_${Date.now()}_2`,
        title: 'Return campus keys, security fobs, parking passes & smart badges',
        category: 'FACILITY_KEY_RETURN',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `off_${Date.now()}_3`,
        title: 'Library clearance: return all borrowed books, media & digital equipment',
        category: 'LIBRARY_CLEARANCE',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `off_${Date.now()}_4`,
        title: 'Revoke institutional email, School OS portal credentials & cloud file access',
        category: 'IT_REVOCATION',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `off_${Date.now()}_5`,
        title: 'Finance & payroll clearance: finalize unpaid expenses, benefits & last paycheck',
        category: 'FINANCE_CLEARANCE',
        dueDate: today,
        isCompleted: false,
      },
      {
        id: `off_${Date.now()}_6`,
        title: 'Conduct confidential exit interview with Human Resources director',
        category: 'EXIT_INTERVIEW',
        dueDate: today,
        isCompleted: false,
      },
    ];
  }
}

export const employeeService = new EmployeeService();

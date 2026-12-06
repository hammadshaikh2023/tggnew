/**
 * The Great Garden School OS - Student Academic Enrollment Service (Phase 7D)
 * Manages Student Academic Enrollments, Class & Section Rosters, Roll Number Management,
 * Campus/Section Transfers, Change Requests, and Enrollment History Timeline.
 */

import {
  StudentEnrollmentRecord,
  EnrollmentTimelineEntry,
  EnrollmentChangeRequest,
  RollNumberHistory,
  SectionRosterSummary,
  SectionRosterStudentItem,
  CreateEnrollmentPayload,
  BulkEnrollPayload,
  TransferStudentPayload,
  AutoAssignRollNumbersPayload,
  EnrollmentFilterParams,
  PaginatedEnrollmentResult,
  EnrollmentStatsSummary,
  EnrollmentStatus,
  EnrollmentImportPreview,
  EnrollmentImportRow,
} from '../../types/enrollment';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from './studentService';
import { academicYearService } from '../academic/academicYearService';
import { classSectionService } from '../academic/classSectionService';
import {
  SEED_STUDENT_ENROLLMENTS,
  SEED_ENROLLMENT_REQUESTS,
  SEED_ROLL_NUMBER_HISTORIES,
} from '../../db/enrollmentSeeds';

const STORAGE_KEYS = {
  ENROLLMENTS: 'tgg_student_enrollments_v1',
  REQUESTS: 'tgg_enrollment_requests_v1',
  ROLL_HISTORIES: 'tgg_roll_number_history_v1',
};

export class StudentEnrollmentService {
  private static instance: StudentEnrollmentService;
  private enrollments: StudentEnrollmentRecord[] = [];
  private changeRequests: EnrollmentChangeRequest[] = [];
  private rollHistories: RollNumberHistory[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentEnrollmentService {
    if (!StudentEnrollmentService.instance) {
      StudentEnrollmentService.instance = new StudentEnrollmentService();
    }
    return StudentEnrollmentService.instance;
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.enrollments = [...SEED_STUDENT_ENROLLMENTS];
      this.changeRequests = [...SEED_ENROLLMENT_REQUESTS];
      this.rollHistories = [...SEED_ROLL_NUMBER_HISTORIES];
      return;
    }
    try {
      const storedEnrollments = localStorage.getItem(STORAGE_KEYS.ENROLLMENTS);
      this.enrollments = storedEnrollments
        ? JSON.parse(storedEnrollments)
        : [...SEED_STUDENT_ENROLLMENTS];

      const storedRequests = localStorage.getItem(STORAGE_KEYS.REQUESTS);
      this.changeRequests = storedRequests
        ? JSON.parse(storedRequests)
        : [...SEED_ENROLLMENT_REQUESTS];

      const storedRollHistories = localStorage.getItem(STORAGE_KEYS.ROLL_HISTORIES);
      this.rollHistories = storedRollHistories
        ? JSON.parse(storedRollHistories)
        : [...SEED_ROLL_NUMBER_HISTORIES];
    } catch {
      this.enrollments = [...SEED_STUDENT_ENROLLMENTS];
      this.changeRequests = [...SEED_ENROLLMENT_REQUESTS];
      this.rollHistories = [...SEED_ROLL_NUMBER_HISTORIES];
    }
  }

  private saveToStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.notify();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.ENROLLMENTS, JSON.stringify(this.enrollments));
      localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(this.changeRequests));
      localStorage.setItem(STORAGE_KEYS.ROLL_HISTORIES, JSON.stringify(this.rollHistories));
    } catch (err) {
      console.warn('Storage save failed:', err);
    }
    this.notify();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Enrollment listener error:', err);
      }
    });
  }

  // ==========================================
  // QUERY METHODS
  // ==========================================

  public getEnrollments(
    params: EnrollmentFilterParams = {},
    session?: UserSession | null
  ): PaginatedEnrollmentResult {
    let result = [...this.enrollments];

    // Campus isolation
    if (session && session.campusId && session.activeRole !== 'super_admin') {
      result = result.filter((e) => e.campusId === session.campusId);
    } else if (params.campusId && params.campusId !== 'all') {
      result = result.filter((e) => e.campusId === params.campusId);
    }

    if (params.academicYearId && params.academicYearId !== 'all') {
      result = result.filter((e) => e.academicYearId === params.academicYearId);
    }

    if (params.classId && params.classId !== 'all') {
      result = result.filter((e) => e.classId === params.classId);
    }

    if (params.sectionId && params.sectionId !== 'all') {
      result = result.filter((e) => e.sectionId === params.sectionId);
    }

    if (params.status && params.status !== 'all') {
      result = result.filter((e) => e.status === params.status);
    }

    if (params.enrollmentType && params.enrollmentType !== 'all') {
      result = result.filter((e) => e.enrollmentType === params.enrollmentType);
    }

    if (params.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      result = result.filter(
        (e) =>
          e.studentName.toLowerCase().includes(q) ||
          e.admissionNumber.toLowerCase().includes(q) ||
          e.rollNumber.toLowerCase().includes(q) ||
          e.className.toLowerCase().includes(q) ||
          e.sectionName.toLowerCase().includes(q) ||
          (e.primaryGuardianName && e.primaryGuardianName.toLowerCase().includes(q))
      );
    }

    // Sorting
    const sortBy = params.sortBy || 'createdAt';
    const sortDir = params.sortDirection || 'desc';

    result.sort((a: any, b: any) => {
      let valA = a[sortBy] ?? '';
      let valB = b[sortBy] ?? '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    const totalCount = result.length;
    const page = params.page || 1;
    const pageSize = params.pageSize || 15;
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const enrollments = result.slice(startIndex, startIndex + pageSize);

    return {
      enrollments,
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  }

  public getEnrollmentById(id: string): StudentEnrollmentRecord | null {
    return this.enrollments.find((e) => e.id === id) || null;
  }

  public getActiveEnrollmentForStudent(
    studentId: string,
    academicYearId?: string
  ): StudentEnrollmentRecord | null {
    const currentYear = academicYearId || academicYearService.getCurrentAcademicYear()?.id;
    return (
      this.enrollments.find(
        (e) =>
          e.studentId === studentId &&
          e.status === 'active' &&
          (!currentYear || e.academicYearId === currentYear)
      ) ||
      this.enrollments.find((e) => e.studentId === studentId && e.status === 'active') ||
      null
    );
  }

  public getEnrollmentHistoryForStudent(studentId: string): EnrollmentTimelineEntry[] {
    const records = this.enrollments
      .filter((e) => e.studentId === studentId)
      .sort((a, b) => new Date(b.effectiveStartDate).getTime() - new Date(a.effectiveStartDate).getTime());

    return records.map((rec) => ({
      id: rec.id,
      enrollmentId: rec.id,
      academicYear: rec.academicYearName,
      academicYearId: rec.academicYearId,
      campusName: rec.campusName,
      campusId: rec.campusId,
      className: rec.className,
      classId: rec.classId,
      sectionName: rec.sectionName,
      sectionId: rec.sectionId,
      rollNumber: rec.rollNumber,
      status: rec.status,
      startDate: rec.effectiveStartDate,
      endDate: rec.effectiveEndDate,
      reason: rec.reason,
      notes: rec.notes,
      isCurrent: rec.status === 'active',
      enrollmentType: rec.enrollmentType,
    }));
  }

  // ==========================================
  // ENROLLMENT LIFECYCLE & MUTATIONS
  // ==========================================

  public enrollStudent(
    payload: CreateEnrollmentPayload,
    session?: UserSession | null
  ): StudentEnrollmentRecord {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student record not found with ID: ${payload.studentId}`);
    }

    const academicYear = academicYearService.getAcademicYearById(payload.academicYearId);
    if (!academicYear) {
      throw new Error(`Academic year not found with ID: ${payload.academicYearId}`);
    }

    const classModel = classSectionService.getClassById(payload.classId);
    if (!classModel) {
      throw new Error(`Class not found with ID: ${payload.classId}`);
    }

    const section = classSectionService.getSectionById(payload.sectionId);
    if (!section) {
      throw new Error(`Section not found with ID: ${payload.sectionId}`);
    }

    // Compound Uniqueness: Check if active enrollment already exists for Student + Academic Year + Campus
    const existingActive = this.enrollments.find(
      (e) =>
        e.studentId === payload.studentId &&
        e.academicYearId === payload.academicYearId &&
        e.campusId === payload.campusId &&
        e.status === 'active'
    );

    if (existingActive) {
      throw new Error(
        `${student.fullName} already has an active enrollment in ${existingActive.className} (${existingActive.sectionName}) for ${academicYear.name}. Please transfer or update existing enrollment.`
      );
    }

    // Compute Roll Number if not provided
    let finalRollNumber = payload.rollNumber?.trim();
    if (!finalRollNumber) {
      const sectionEnrollments = this.enrollments.filter(
        (e) =>
          e.academicYearId === payload.academicYearId &&
          e.sectionId === payload.sectionId &&
          e.status === 'active'
      );
      const nextNum = sectionEnrollments.length + 1;
      finalRollNumber = `${section.code || section.name.split(' ')[0]}-${String(nextNum).padStart(2, '0')}`;
    }

    // Check roll number collision within the section
    const rollCollision = this.enrollments.find(
      (e) =>
        e.academicYearId === payload.academicYearId &&
        e.sectionId === payload.sectionId &&
        e.rollNumber.toLowerCase() === finalRollNumber!.toLowerCase() &&
        e.status === 'active'
    );
    if (rollCollision) {
      throw new Error(
        `Roll number ${finalRollNumber} is already assigned to ${rollCollision.studentName} in ${section.name}.`
      );
    }

    const orgId = session?.organizationId || student.organizationId || 'org_the_great_garden';
    const primaryGuardian = student.guardians?.find((g) => g.isPrimary)?.guardian;

    const newRecord: StudentEnrollmentRecord = {
      id: `enr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      studentId: student.id,
      studentName: student.fullName,
      studentAvatarUrl: student.avatarUrl,
      admissionNumber: student.admissionNumber,
      gender: student.gender,
      organizationId: orgId,
      campusId: payload.campusId || student.campusId,
      campusName: student.campusName || 'Main Campus',
      academicYearId: academicYear.id,
      academicYearName: academicYear.name,
      classId: classModel.id,
      className: classModel.name,
      classCode: classModel.code,
      sectionId: section.id,
      sectionName: section.name,
      sectionCode: section.code,
      rollNumber: finalRollNumber,
      status: payload.status || 'active',
      enrollmentDate: payload.enrollmentDate || new Date().toISOString().split('T')[0],
      effectiveStartDate: payload.effectiveStartDate || academicYear.startDate || new Date().toISOString().split('T')[0],
      effectiveEndDate: payload.effectiveEndDate,
      enrollmentType: payload.enrollmentType || 'new_admission',
      reason: payload.reason,
      notes: payload.notes,
      house: payload.house || 'Emerald Falcon',
      transportEnrolled: payload.transportEnrolled ?? student.transport?.enrolled ?? false,
      hostelResident: payload.hostelResident ?? student.hostel?.resident ?? false,
      primaryGuardianName: primaryGuardian?.fullName || 'Parent / Guardian',
      primaryGuardianPhone: primaryGuardian?.phone || '+1 (555) 000-0000',
      primaryGuardianEmail: primaryGuardian?.email,
      primaryGuardianRelationship: student.guardians?.find((g) => g.isPrimary)?.relationship || 'Guardian',
      primaryClassTeacherName: section.primaryClassTeacherName || 'Class Faculty Lead',
      createdBy: session?.userId || 'usr_admin',
      createdByName: session?.fullName || 'Administrator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isArchived: false,
    };

    this.enrollments.unshift(newRecord);
    this.saveToStorage();

    // Sync student model if this is the active enrollment for the active academic session
    if (academicYear.isCurrent && newRecord.status === 'active') {
      try {
        studentService.updateStudent(
          student.id,
          {
            gradeLevel: classModel.name,
            classSectionId: section.id,
            classSectionName: section.name,
            rollNumber: finalRollNumber,
            academicYear: academicYear.name,
          },
          session
        );
      } catch (syncErr) {
        console.warn('Student profile placement sync notice:', syncErr);
      }
    }

    // Audit trail logging
    auditService.log({
      organizationId: orgId,
      campusId: newRecord.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_ENROLLED',
      entityType: 'StudentEnrollment',
      entityId: newRecord.id,
      entityName: `${student.fullName} (${academicYear.name})`,
      changesSummary: `Enrolled ${student.fullName} (Adm: ${student.admissionNumber}) into ${classModel.name} - ${section.name} (Roll #${finalRollNumber}) for ${academicYear.name}`,
      status: 'SUCCESS',
    });

    return newRecord;
  }

  public bulkEnrollStudents(
    payload: BulkEnrollPayload,
    session?: UserSession | null
  ): { enrolledCount: number; errors: string[] } {
    const errors: string[] = [];
    let count = 0;

    const academicYear = academicYearService.getAcademicYearById(payload.academicYearId);
    const classModel = classSectionService.getClassById(payload.classId);
    const section = classSectionService.getSectionById(payload.sectionId);

    if (!academicYear || !classModel || !section) {
      throw new Error('Invalid academic session, class, or section specified for bulk enrollment.');
    }

    let startingRoll = payload.startingRollNumber || 1;
    const prefix = payload.rollNumberPrefix || `${section.code || section.name.split(' ')[0]}-`;

    payload.studentIds.forEach((stdId) => {
      try {
        const student = studentService.getStudentById(stdId);
        if (!student) {
          errors.push(`Student not found: ${stdId}`);
          return;
        }

        // Check if student already enrolled
        const existing = this.enrollments.find(
          (e) =>
            e.studentId === stdId &&
            e.academicYearId === payload.academicYearId &&
            e.campusId === payload.campusId &&
            e.status === 'active'
        );
        if (existing) {
          errors.push(`Student ${student.fullName} is already enrolled in ${existing.className}. Skipped.`);
          return;
        }

        let assignedRoll = `${prefix}${String(startingRoll).padStart(2, '0')}`;
        // Verify collision
        while (
          this.enrollments.some(
            (e) =>
              e.academicYearId === payload.academicYearId &&
              e.sectionId === payload.sectionId &&
              e.rollNumber === assignedRoll &&
              e.status === 'active'
          )
        ) {
          startingRoll++;
          assignedRoll = `${prefix}${String(startingRoll).padStart(2, '0')}`;
        }

        this.enrollStudent(
          {
            studentId: stdId,
            academicYearId: payload.academicYearId,
            campusId: payload.campusId,
            classId: payload.classId,
            sectionId: payload.sectionId,
            rollNumber: assignedRoll,
            status: payload.status || 'active',
            enrollmentDate: payload.enrollmentDate,
            effectiveStartDate: payload.effectiveStartDate,
            enrollmentType: payload.enrollmentType || 'academic_promotion',
            reason: payload.reason || 'Bulk cohort class assignment',
            notes: payload.notes,
          },
          session
        );

        startingRoll++;
        count++;
      } catch (err: any) {
        errors.push(`Error enrolling ${stdId}: ${err.message}`);
      }
    });

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'BULK_ENROLLMENT_PROCESSED',
      entityType: 'StudentEnrollment',
      entityId: `bulk_${Date.now()}`,
      entityName: `${classModel.name} - ${section.name}`,
      changesSummary: `Bulk enrolled ${count} students into ${classModel.name} (${section.name}) for ${academicYear.name}`,
      status: errors.length === 0 ? 'SUCCESS' : 'FAILURE',
    });

    return { enrolledCount: count, errors };
  }

  public updateEnrollmentStatus(
    enrollmentId: string,
    newStatus: EnrollmentStatus,
    reason?: string,
    session?: UserSession | null
  ): StudentEnrollmentRecord {
    const record = this.enrollments.find((e) => e.id === enrollmentId);
    if (!record) {
      throw new Error(`Enrollment not found with ID: ${enrollmentId}`);
    }

    const prevStatus = record.status;
    record.status = newStatus;
    if (reason) record.reason = reason;
    record.updatedAt = new Date().toISOString();
    record.updatedBy = session?.userId || 'usr_admin';
    record.updatedByName = session?.fullName || 'Administrator';

    if (newStatus === 'withdrawn' || newStatus === 'completed' || newStatus === 'transferred') {
      record.effectiveEndDate = new Date().toISOString().split('T')[0];
    }

    this.saveToStorage();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_ENROLLMENT_STATUS_CHANGED',
      entityType: 'StudentEnrollment',
      entityId: record.id,
      entityName: record.studentName,
      changesSummary: `Updated enrollment status for ${record.studentName} from ${prevStatus} to ${newStatus}. Reason: ${reason || 'Administrative action'}`,
      status: 'SUCCESS',
    });

    return record;
  }

  public updateEnrollment(
    enrollmentId: string,
    updates: Partial<StudentEnrollmentRecord>,
    session?: UserSession | null
  ): StudentEnrollmentRecord {
    const idx = this.enrollments.findIndex((e) => e.id === enrollmentId);
    if (idx === -1) {
      throw new Error(`Enrollment not found with ID: ${enrollmentId}`);
    }

    const updated = {
      ...this.enrollments[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: session?.userId || 'usr_admin',
      updatedByName: session?.fullName || 'Administrator',
    };

    this.enrollments[idx] = updated;
    this.saveToStorage();
    return updated;
  }

  public deleteEnrollment(enrollmentId: string, session?: UserSession | null): boolean {
    const idx = this.enrollments.findIndex((e) => e.id === enrollmentId);
    if (idx === -1) return false;
    this.enrollments.splice(idx, 1);
    this.saveToStorage();
    return true;
  }

  public getStudentEnrollmentHistory(studentId: string): StudentEnrollmentRecord[] {
    return this.enrollments
      .filter((e) => e.studentId === studentId)
      .sort((a, b) => new Date(b.effectiveStartDate).getTime() - new Date(a.effectiveStartDate).getTime());
  }

  // ==========================================
  // STUDENT TRANSFERS (SECTION / CLASS / CAMPUS)
  // ==========================================

  public transferStudent(
    payload: TransferStudentPayload,
    session?: UserSession | null
  ): { previousEnrollment: StudentEnrollmentRecord; newEnrollment: StudentEnrollmentRecord } {
    const currentEnrollment = this.enrollments.find((e) => e.id === payload.enrollmentId);
    if (!currentEnrollment) {
      throw new Error(`Current enrollment not found: ${payload.enrollmentId}`);
    }

    const targetClass = classSectionService.getClassById(payload.targetClassId);
    if (!targetClass) {
      throw new Error(`Target class not found: ${payload.targetClassId}`);
    }

    const targetSection = classSectionService.getSectionById(payload.targetSectionId);
    if (!targetSection) {
      throw new Error(`Target section not found: ${payload.targetSectionId}`);
    }

    // Step 1: Mark previous enrollment as transferred & end date set
    currentEnrollment.status = 'transferred';
    currentEnrollment.effectiveEndDate = payload.effectiveDate || new Date().toISOString().split('T')[0];
    currentEnrollment.updatedAt = new Date().toISOString();
    currentEnrollment.updatedBy = session?.userId || 'usr_admin';

    // Step 2: Compute target roll number if not specified
    let targetRoll = payload.targetRollNumber?.trim();
    if (!targetRoll) {
      const targetSectionEnrollments = this.enrollments.filter(
        (e) =>
          e.academicYearId === currentEnrollment.academicYearId &&
          e.sectionId === payload.targetSectionId &&
          e.status === 'active'
      );
      const nextNum = targetSectionEnrollments.length + 1;
      targetRoll = `${targetSection.code || targetSection.name.split(' ')[0]}-${String(nextNum).padStart(2, '0')}`;
    }

    // Check collision in target section
    const rollCollision = this.enrollments.find(
      (e) =>
        e.academicYearId === currentEnrollment.academicYearId &&
        e.sectionId === payload.targetSectionId &&
        e.rollNumber.toLowerCase() === targetRoll!.toLowerCase() &&
        e.status === 'active'
    );
    if (rollCollision) {
      throw new Error(
        `Roll number ${targetRoll} is already in use by ${rollCollision.studentName} in target section ${targetSection.name}.`
      );
    }

    // Step 3: Create new active enrollment
    const newEnrollment: StudentEnrollmentRecord = {
      id: `enr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      studentId: currentEnrollment.studentId,
      studentName: currentEnrollment.studentName,
      studentAvatarUrl: currentEnrollment.studentAvatarUrl,
      admissionNumber: currentEnrollment.admissionNumber,
      gender: currentEnrollment.gender,
      organizationId: currentEnrollment.organizationId,
      campusId: payload.targetCampusId || currentEnrollment.campusId,
      campusName: currentEnrollment.campusName,
      academicYearId: currentEnrollment.academicYearId,
      academicYearName: currentEnrollment.academicYearName,
      classId: targetClass.id,
      className: targetClass.name,
      classCode: targetClass.code,
      sectionId: targetSection.id,
      sectionName: targetSection.name,
      sectionCode: targetSection.code,
      rollNumber: targetRoll,
      status: 'active',
      enrollmentDate: new Date().toISOString().split('T')[0],
      effectiveStartDate: payload.effectiveDate || new Date().toISOString().split('T')[0],
      enrollmentType:
        payload.transferType === 'campus_transfer'
          ? 'campus_transfer'
          : payload.transferType === 'class_transfer'
          ? 'class_transfer'
          : 'section_change',
      reason: payload.reason,
      notes: payload.notes,
      house: currentEnrollment.house,
      transportEnrolled: currentEnrollment.transportEnrolled,
      hostelResident: currentEnrollment.hostelResident,
      primaryGuardianName: currentEnrollment.primaryGuardianName,
      primaryGuardianPhone: currentEnrollment.primaryGuardianPhone,
      primaryGuardianEmail: currentEnrollment.primaryGuardianEmail,
      primaryGuardianRelationship: currentEnrollment.primaryGuardianRelationship,
      primaryClassTeacherName: targetSection.primaryClassTeacherName || 'Faculty Lead',
      createdBy: session?.userId || 'usr_admin',
      createdByName: session?.fullName || 'Administrator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isArchived: false,
    };

    this.enrollments.unshift(newEnrollment);

    // Step 4: Record Roll Number history entry
    const rollHistoryEntry: RollNumberHistory = {
      id: `rnh_${Date.now()}`,
      organizationId: currentEnrollment.organizationId,
      campusId: newEnrollment.campusId,
      academicYearId: newEnrollment.academicYearId,
      academicYearName: newEnrollment.academicYearName,
      classId: newEnrollment.classId,
      className: newEnrollment.className,
      sectionId: newEnrollment.sectionId,
      sectionName: newEnrollment.sectionName,
      studentId: currentEnrollment.studentId,
      studentName: currentEnrollment.studentName,
      admissionNumber: currentEnrollment.admissionNumber,
      enrollmentId: newEnrollment.id,
      oldRollNumber: currentEnrollment.rollNumber,
      newRollNumber: targetRoll,
      reason: `Transfer from ${currentEnrollment.className} (${currentEnrollment.sectionName}) to ${targetClass.name} (${targetSection.name}). ${payload.reason}`,
      changedByUserId: session?.userId || 'usr_admin',
      changedByUserName: session?.fullName || 'Administrator',
      changedAt: new Date().toISOString(),
    };
    this.rollHistories.unshift(rollHistoryEntry);

    this.saveToStorage();

    // Step 5: Sync student profile
    try {
      studentService.updateStudent(
        currentEnrollment.studentId,
        {
          gradeLevel: targetClass.name,
          classSectionId: targetSection.id,
          classSectionName: targetSection.name,
          rollNumber: targetRoll,
          campusId: newEnrollment.campusId,
        },
        session
      );
    } catch (syncErr) {
      console.warn('Student sync after transfer:', syncErr);
    }

    // Step 6: Audit log
    auditService.log({
      organizationId: currentEnrollment.organizationId,
      campusId: newEnrollment.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_TRANSFERRED',
      entityType: 'StudentEnrollment',
      entityId: newEnrollment.id,
      entityName: currentEnrollment.studentName,
      changesSummary: `Transferred ${currentEnrollment.studentName} from ${currentEnrollment.className} (${currentEnrollment.sectionName}, Roll: ${currentEnrollment.rollNumber}) to ${targetClass.name} (${targetSection.name}, Roll: ${targetRoll}). Reason: ${payload.reason}`,
      status: 'SUCCESS',
    });

    return { previousEnrollment: currentEnrollment, newEnrollment };
  }

  // ==========================================
  // ENROLLMENT CHANGE REQUEST WORKFLOWS
  // ==========================================

  public getChangeRequests(
    campusIdOrParams?: string | { campusId?: string; academicYearId?: string; status?: string },
    statusOrSession?: string | UserSession | null,
    session?: UserSession | null
  ): EnrollmentChangeRequest[] {
    let list = [...this.changeRequests];
    let actualCampusId: string | undefined;
    let actualStatus: string | undefined;
    let actualSession: UserSession | null | undefined = session;

    if (typeof campusIdOrParams === 'object' && campusIdOrParams !== null) {
      actualCampusId = campusIdOrParams.campusId;
      actualStatus = campusIdOrParams.status;
      if (statusOrSession && typeof statusOrSession === 'object' && 'userId' in statusOrSession) {
        actualSession = statusOrSession as UserSession;
      }
    } else if (typeof campusIdOrParams === 'string') {
      actualCampusId = campusIdOrParams;
      actualStatus = typeof statusOrSession === 'string' ? statusOrSession : undefined;
      if (statusOrSession && typeof statusOrSession === 'object' && 'userId' in statusOrSession) {
        actualSession = statusOrSession as UserSession;
      }
    }

    if (actualSession && actualSession.campusId && actualSession.activeRole !== 'super_admin') {
      list = list.filter((r) => r.campusId === actualSession!.campusId);
    } else if (actualCampusId && actualCampusId !== 'all') {
      list = list.filter((r) => r.campusId === actualCampusId);
    }
    if (actualStatus && actualStatus !== 'all') {
      list = list.filter((r) => r.status === actualStatus);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public submitChangeRequest(
    payload: {
      enrollmentId: string;
      targetCampusId: string;
      targetClassId: string;
      targetSectionId: string;
      transferType: 'section_transfer' | 'class_transfer' | 'campus_transfer';
      effectiveDate: string;
      reason: string;
      notes?: string;
    },
    session?: UserSession | null
  ): EnrollmentChangeRequest {
    const current = this.enrollments.find((e) => e.id === payload.enrollmentId);
    if (!current) {
      throw new Error(`Enrollment not found: ${payload.enrollmentId}`);
    }

    const targetClass = classSectionService.getClassById(payload.targetClassId);
    const targetSection = classSectionService.getSectionById(payload.targetSectionId);

    const newReq: EnrollmentChangeRequest = {
      id: `req_enr_${Date.now()}`,
      organizationId: current.organizationId,
      campusId: current.campusId,
      studentId: current.studentId,
      studentName: current.studentName,
      admissionNumber: current.admissionNumber,
      currentEnrollmentId: current.id,
      currentCampusId: current.campusId,
      currentCampusName: current.campusName,
      currentClassId: current.classId,
      currentClassName: current.className,
      currentSectionId: current.sectionId,
      currentSectionName: current.sectionName,
      currentRollNumber: current.rollNumber,
      targetCampusId: payload.targetCampusId || current.campusId,
      targetCampusName: current.campusName,
      targetClassId: payload.targetClassId,
      targetClassName: targetClass?.name || 'Target Class',
      targetSectionId: payload.targetSectionId,
      targetSectionName: targetSection?.name || 'Target Section',
      transferType: payload.transferType,
      effectiveDate: payload.effectiveDate || new Date().toISOString().split('T')[0],
      reason: payload.reason,
      notes: payload.notes,
      status: 'pending',
      requestedByUserId: session?.userId || 'usr_staff',
      requestedByUserName: session?.fullName || 'Staff Member',
      requestedByRole: (session?.activeRole as string) || 'Faculty Lead',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.changeRequests.unshift(newReq);
    this.saveToStorage();

    auditService.log({
      organizationId: current.organizationId,
      campusId: current.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'teacher',
      action: 'ENROLLMENT_REQUEST_SUBMITTED',
      entityType: 'EnrollmentChangeRequest',
      entityId: newReq.id,
      entityName: `${current.studentName} Transfer Request`,
      changesSummary: `Submitted ${payload.transferType} request for ${current.studentName} to ${targetClass?.name} - ${targetSection?.name}`,
      status: 'SUCCESS',
    });

    return newReq;
  }

  public approveChangeRequest(
    requestId: string,
    session?: UserSession | null
  ): { request: EnrollmentChangeRequest; newEnrollment: StudentEnrollmentRecord } {
    const req = this.changeRequests.find((r) => r.id === requestId);
    if (!req) {
      throw new Error(`Change request not found: ${requestId}`);
    }
    if (req.status !== 'pending') {
      throw new Error(`Request has already been processed with status: ${req.status}`);
    }

    // Execute transfer
    const { newEnrollment } = this.transferStudent(
      {
        enrollmentId: req.currentEnrollmentId,
        targetCampusId: req.targetCampusId,
        targetClassId: req.targetClassId,
        targetSectionId: req.targetSectionId,
        effectiveDate: req.effectiveDate,
        transferType: req.transferType,
        reason: `Approved formal change request #${req.id}: ${req.reason}`,
      },
      session
    );

    req.status = 'approved';
    req.reviewedByUserId = session?.userId || 'usr_admin';
    req.reviewedByUserName = session?.fullName || 'Administrator';
    req.reviewedAt = new Date().toISOString();
    req.updatedAt = new Date().toISOString();

    this.saveToStorage();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ENROLLMENT_REQUEST_APPROVED',
      entityType: 'EnrollmentChangeRequest',
      entityId: req.id,
      entityName: `${req.studentName} Transfer Request`,
      changesSummary: `Approved change request #${req.id} for ${req.studentName}`,
      status: 'SUCCESS',
    });

    return { request: req, newEnrollment };
  }

  public rejectChangeRequest(
    requestId: string,
    reviewNotes: string,
    session?: UserSession | null
  ): EnrollmentChangeRequest {
    const req = this.changeRequests.find((r) => r.id === requestId);
    if (!req) {
      throw new Error(`Change request not found: ${requestId}`);
    }
    if (req.status !== 'pending') {
      throw new Error(`Request has already been processed with status: ${req.status}`);
    }

    req.status = 'rejected';
    req.reviewNotes = reviewNotes;
    req.reviewedByUserId = session?.userId || 'usr_admin';
    req.reviewedByUserName = session?.fullName || 'Administrator';
    req.reviewedAt = new Date().toISOString();
    req.updatedAt = new Date().toISOString();

    this.saveToStorage();

    auditService.log({
      organizationId: req.organizationId,
      campusId: req.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ENROLLMENT_REQUEST_REJECTED',
      entityType: 'EnrollmentChangeRequest',
      entityId: req.id,
      entityName: `${req.studentName} Transfer Request`,
      changesSummary: `Rejected change request #${req.id} for ${req.studentName}. Notes: ${reviewNotes}`,
      status: 'SUCCESS',
    });

    return req;
  }

  public reviewChangeRequest(
    requestId: string,
    action: 'approved' | 'rejected',
    notes: string,
    session?: UserSession | null
  ): any {
    if (action === 'approved') {
      return this.approveChangeRequest(requestId, session);
    } else {
      return this.rejectChangeRequest(requestId, notes, session);
    }
  }

  // ==========================================
  // ROLL NUMBER MANAGEMENT & SEQUENCING
  // ==========================================

  public autoAssignRollNumbers(
    payload: AutoAssignRollNumbersPayload,
    session?: UserSession | null
  ): { updatedCount: number; assignments: Array<{ studentName: string; rollNumber: string }> } {
    const sectionEnrollments = this.enrollments.filter(
      (e) =>
        e.academicYearId === payload.academicYearId &&
        e.sectionId === payload.sectionId &&
        e.status === 'active'
    );

    if (sectionEnrollments.length === 0) {
      return { updatedCount: 0, assignments: [] };
    }

    // Sort active enrollments based on chosen mode
    const sorted = [...sectionEnrollments].sort((a, b) => {
      if (payload.sortBy === 'alphabetical') {
        return a.studentName.localeCompare(b.studentName);
      }
      if (payload.sortBy === 'admission_number') {
        return a.admissionNumber.localeCompare(b.admissionNumber);
      }
      return (a.rollNumber || '').localeCompare(b.rollNumber || '');
    });

    if (payload.sortDirection === 'desc') {
      sorted.reverse();
    }

    const prefix = payload.prefix !== undefined ? payload.prefix : '';
    const padLen = payload.zeroPadding || 2;
    let startNum = payload.startingNumber || 1;
    const assignments: Array<{ studentName: string; rollNumber: string }> = [];

    sorted.forEach((enr) => {
      const oldRoll = enr.rollNumber;
      const newRoll = `${prefix}${String(startNum).padStart(padLen, '0')}`;
      enr.rollNumber = newRoll;
      enr.updatedAt = new Date().toISOString();
      enr.updatedBy = session?.userId || 'usr_admin';

      assignments.push({ studentName: enr.studentName, rollNumber: newRoll });

      // Save roll change history
      if (oldRoll !== newRoll) {
        this.rollHistories.unshift({
          id: `rnh_${Date.now()}_${startNum}`,
          organizationId: enr.organizationId,
          campusId: enr.campusId,
          academicYearId: enr.academicYearId,
          academicYearName: enr.academicYearName,
          classId: enr.classId,
          className: enr.className,
          sectionId: enr.sectionId,
          sectionName: enr.sectionName,
          studentId: enr.studentId,
          studentName: enr.studentName,
          admissionNumber: enr.admissionNumber,
          enrollmentId: enr.id,
          oldRollNumber: oldRoll,
          newRollNumber: newRoll,
          reason: `Sequential batch auto-assignment (Sorted by ${payload.sortBy})`,
          changedByUserId: session?.userId || 'usr_admin',
          changedByUserName: session?.fullName || 'Administrator',
          changedAt: new Date().toISOString(),
        });
      }

      // Sync student profile roll #
      try {
        studentService.updateStudent(enr.studentId, { rollNumber: newRoll }, session);
      } catch {}

      startNum++;
    });

    this.saveToStorage();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ROLL_NUMBER_ASSIGNED',
      entityType: 'RollNumberRecord',
      entityId: payload.sectionId,
      entityName: `Section Roll Assignment (${assignments.length} students)`,
      changesSummary: `Auto-assigned sequential roll numbers to ${assignments.length} students in section ${payload.sectionId}`,
      status: 'SUCCESS',
    });

    return { updatedCount: assignments.length, assignments };
  }

  public updateSingleRollNumber(
    enrollmentId: string,
    newRollNumber: string,
    reason: string,
    session?: UserSession | null
  ): StudentEnrollmentRecord {
    const enr = this.enrollments.find((e) => e.id === enrollmentId);
    if (!enr) {
      throw new Error(`Enrollment not found: ${enrollmentId}`);
    }

    const trimmed = newRollNumber.trim();
    if (!trimmed) {
      throw new Error('Roll number cannot be empty.');
    }

    // Check collision in same section and academic year
    const collision = this.enrollments.find(
      (e) =>
        e.id !== enr.id &&
        e.academicYearId === enr.academicYearId &&
        e.sectionId === enr.sectionId &&
        e.rollNumber.toLowerCase() === trimmed.toLowerCase() &&
        e.status === 'active'
    );
    if (collision) {
      throw new Error(`Roll number ${trimmed} is already assigned to ${collision.studentName} in this section.`);
    }

    const oldRoll = enr.rollNumber;
    enr.rollNumber = trimmed;
    enr.updatedAt = new Date().toISOString();
    enr.updatedBy = session?.userId || 'usr_admin';

    this.rollHistories.unshift({
      id: `rnh_${Date.now()}`,
      organizationId: enr.organizationId,
      campusId: enr.campusId,
      academicYearId: enr.academicYearId,
      academicYearName: enr.academicYearName,
      classId: enr.classId,
      className: enr.className,
      sectionId: enr.sectionId,
      sectionName: enr.sectionName,
      studentId: enr.studentId,
      studentName: enr.studentName,
      admissionNumber: enr.admissionNumber,
      enrollmentId: enr.id,
      oldRollNumber: oldRoll,
      newRollNumber: trimmed,
      reason: reason || 'Manual roll number update',
      changedByUserId: session?.userId || 'usr_admin',
      changedByUserName: session?.fullName || 'Administrator',
      changedAt: new Date().toISOString(),
    });

    this.saveToStorage();

    // Sync student record
    try {
      studentService.updateStudent(enr.studentId, { rollNumber: trimmed }, session);
    } catch {}

    auditService.log({
      organizationId: enr.organizationId,
      campusId: enr.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ROLL_NUMBER_CHANGED',
      entityType: 'RollNumberRecord',
      entityId: enr.id,
      entityName: enr.studentName,
      changesSummary: `Changed roll number for ${enr.studentName} from ${oldRoll} to ${trimmed}. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return enr;
  }

  public getRollNumberHistories(
    params: { sectionId?: string; studentId?: string; academicYearId?: string },
    session?: UserSession | null
  ): RollNumberHistory[] {
    let list = [...this.rollHistories];
    if (session && session.campusId && session.activeRole !== 'super_admin') {
      list = list.filter((r) => r.campusId === session.campusId);
    }
    if (params.sectionId && params.sectionId !== 'all') {
      list = list.filter((r) => r.sectionId === params.sectionId);
    }
    if (params.studentId) {
      list = list.filter((r) => r.studentId === params.studentId);
    }
    if (params.academicYearId && params.academicYearId !== 'all') {
      list = list.filter((r) => r.academicYearId === params.academicYearId);
    }
    return list;
  }

  // ==========================================
  // SECTION & CLASS ROSTER VIEWS
  // ==========================================

  public getSectionRosterSummary(
    sectionId: string,
    classId?: string,
    academicYearId?: string
  ): SectionRosterSummary | null {
    const section = classSectionService.getSectionById(sectionId);
    if (!section) return null;
    return this.getRoster(
      academicYearId || section.academicYearId,
      section.campusId,
      classId || section.classId,
      sectionId
    );
  }

  public getRoster(
    academicYearId: string,
    campusId: string,
    classId: string,
    sectionId: string,
    session?: UserSession | null
  ): SectionRosterSummary | null {
    const section = classSectionService.getSectionById(sectionId);
    if (!section) return null;

    const classModel = classSectionService.getClassById(classId || section.classId);
    const ay = academicYearService.getAcademicYearById(academicYearId || section.academicYearId);

    const activeEnrollments = this.enrollments.filter(
      (e) =>
        e.academicYearId === (academicYearId || section.academicYearId) &&
        e.sectionId === sectionId &&
        e.status !== 'archived' &&
        e.status !== 'cancelled'
    );

    // Sort by roll number ascending
    activeEnrollments.sort((a, b) => (a.rollNumber || '').localeCompare(b.rollNumber || '', undefined, { numeric: true }));

    const students: SectionRosterStudentItem[] = activeEnrollments.map((enr) => {
      const std = studentService.getStudentById(enr.studentId);
      return {
        enrollmentId: enr.id,
        studentId: enr.studentId,
        studentName: enr.studentName,
        studentAvatarUrl: enr.studentAvatarUrl || std?.avatarUrl,
        gender: enr.gender || std?.gender,
        admissionNumber: enr.admissionNumber,
        rollNumber: enr.rollNumber,
        enrollmentStatus: enr.status,
        enrollmentDate: enr.enrollmentDate,
        effectiveStartDate: enr.effectiveStartDate,
        effectiveEndDate: enr.effectiveEndDate,
        guardianName: enr.primaryGuardianName || std?.guardians?.[0]?.guardian?.fullName || 'N/A',
        guardianPhone: enr.primaryGuardianPhone || std?.guardians?.[0]?.guardian?.phone || 'N/A',
        guardianEmail: enr.primaryGuardianEmail || std?.guardians?.[0]?.guardian?.email || '',
        guardianRelationship: enr.primaryGuardianRelationship || 'Guardian',
        attendanceRate: std?.attendanceRate || 97.5,
        feeStatus: std?.feeStatus || 'paid',
        gpa: std?.gpa || 3.9,
        house: enr.house || 'Emerald Falcon',
      };
    });

    const enrolledCount = students.filter((s) => s.enrollmentStatus === 'active').length;
    const capacity = section.capacity || 32;
    const availableCapacity = Math.max(0, capacity - enrolledCount);
    let capacityStatus: 'available' | 'full' | 'over_capacity' = 'available';
    if (enrolledCount === capacity) capacityStatus = 'full';
    else if (enrolledCount > capacity) capacityStatus = 'over_capacity';

    return {
      campusId: section.campusId,
      campusName: section.campusName || 'Main Campus',
      academicYearId: ay?.id || section.academicYearId,
      academicYearName: ay?.name || section.academicYearName || '2026–2027',
      classId: classModel?.id || section.classId,
      className: classModel?.name || section.className,
      sectionId: section.id,
      sectionName: section.name,
      sectionCode: section.code || section.fullCode,
      roomNumber: section.roomNumber,
      capacity,
      enrolledCount,
      availableCapacity,
      capacityStatus,
      primaryTeacherName: section.primaryClassTeacherName,
      assistantTeacherName: section.assistantClassTeacherName,
      students,
    };
  }

  // ==========================================
  // ENROLLMENT METRICS & STATS
  // ==========================================

  public getEnrollmentStats(
    campusId?: string,
    academicYearId?: string,
    session?: UserSession | null
  ): EnrollmentStatsSummary {
    const activeYearId = academicYearId || academicYearService.getCurrentAcademicYear()?.id || 'ay_2026_2027';

    let list = this.enrollments.filter((e) => !activeYearId || e.academicYearId === activeYearId);
    if (session && session.campusId && session.activeRole !== 'super_admin') {
      list = list.filter((e) => e.campusId === session.campusId);
    } else if (campusId && campusId !== 'all') {
      list = list.filter((e) => e.campusId === campusId);
    }

    const allStudents = studentService.getStudents({ page: 1, pageSize: 500 }, session).students;
    const activeEnrollments = list.filter((e) => e.status === 'active').length;
    const pendingEnrollments = list.filter((e) => e.status === 'pending').length;
    const transferredCount = list.filter((e) => e.status === 'transferred').length;
    const withdrawnCount = list.filter((e) => e.status === 'withdrawn').length;

    // Unassigned students: active students in studentService without an active enrollment in this year
    const enrolledStudentIds = new Set(list.filter((e) => e.status === 'active').map((e) => e.studentId));
    const unassignedStudents = allStudents.filter((s) => s.status === 'active' && !enrolledStudentIds.has(s.id)).length;

    // Section Capacity calculations
    const allSections = classSectionService.getSections(session);
    const capacityWarnings: EnrollmentStatsSummary['capacityWarnings'] = [];
    let fullSectionsCount = 0;
    let overCapacitySectionsCount = 0;

    allSections.forEach((sec) => {
      const secEnrolled = list.filter((e) => e.sectionId === sec.id && e.status === 'active').length;
      if (secEnrolled === sec.capacity) {
        fullSectionsCount++;
        capacityWarnings.push({
          sectionId: sec.id,
          sectionName: sec.name,
          className: sec.className,
          capacity: sec.capacity,
          enrolledCount: secEnrolled,
          type: 'full',
        });
      } else if (secEnrolled > sec.capacity) {
        overCapacitySectionsCount++;
        capacityWarnings.push({
          sectionId: sec.id,
          sectionName: sec.name,
          className: sec.className,
          capacity: sec.capacity,
          enrolledCount: secEnrolled,
          type: 'over_capacity',
        });
      }
    });

    // Students by Campus breakdown
    const campusMap = new Map<string, { campusId: string; campusName: string; count: number }>();
    list.filter((e) => e.status === 'active').forEach((e) => {
      const cur = campusMap.get(e.campusId) || { campusId: e.campusId, campusName: e.campusName, count: 0 };
      cur.count++;
      campusMap.set(e.campusId, cur);
    });

    // Students by Class breakdown
    const classMap = new Map<string, { classId: string; className: string; count: number }>();
    list.filter((e) => e.status === 'active').forEach((e) => {
      const cur = classMap.get(e.classId) || { classId: e.classId, className: e.className, count: 0 };
      cur.count++;
      classMap.set(e.classId, cur);
    });

    // Recent change feed
    const recentChanges = list.slice(0, 5).map((e) => ({
      id: e.id,
      studentName: e.studentName,
      action: e.enrollmentType.replace(/_/g, ' ').toUpperCase(),
      details: `${e.className} (${e.sectionName}) • Roll #${e.rollNumber}`,
      timestamp: e.updatedAt || e.createdAt,
    }));

    const totalCapacity = allSections.reduce((sum, s) => sum + (s.capacity || 0), 0);
    const totalEnrolled = list.length;
    const occupancyPercentage = totalCapacity > 0 ? Math.round((activeEnrollments / totalCapacity) * 100) : 0;
    const pendingRequests = this.changeRequests.filter((r) => r.status === 'pending').length;

    return {
      totalStudents: allStudents.length,
      totalEnrolled,
      activeEnrollments,
      pendingEnrollments,
      pendingRequests,
      unassignedStudents,
      unassignedCount: unassignedStudents,
      transferredCount,
      transferredEnrollments: transferredCount,
      withdrawnCount,
      fullSectionsCount,
      overCapacitySectionsCount,
      totalCapacity,
      occupancyPercentage,
      capacityWarnings,
      studentsByCampus: Array.from(campusMap.values()),
      studentsByClass: Array.from(classMap.values()),
      recentChanges,
    };
  }

  public getStatsSummary(academicYearId?: string, session?: UserSession | null): EnrollmentStatsSummary {
    return this.getEnrollmentStats(undefined, academicYearId, session);
  }

  // ==========================================
  // BULK CSV / EXCEL IMPORT & EXPORT PIPELINE
  // ==========================================

  public validateImportData(rows: any[]): EnrollmentImportPreview {
    const previewRows: EnrollmentImportRow[] = [];
    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;

    const existingEnrollmentKeys = new Set(
      this.enrollments.map((e) => `${e.admissionNumber.toUpperCase()}_${e.academicYearId}`)
    );

    rows.forEach((r, idx) => {
      const errors: string[] = [];
      const isDuplicate = existingEnrollmentKeys.has(
        `${(r.admissionNumber || '').toUpperCase()}_${r.academicYearId || 'ay_2026_2027'}`
      );

      if (!r.admissionNumber?.trim()) errors.push('Admission Number is required');
      if (!r.studentName?.trim()) errors.push('Student Name is required');
      if (!r.className?.trim()) errors.push('Target Class is required');
      if (!r.sectionName?.trim()) errors.push('Target Section is required');
      if (isDuplicate) errors.push(`Student with Admission Number ${r.admissionNumber} is already enrolled in this session.`);

      const isValid = errors.length === 0;
      if (isValid) validCount++;
      else invalidCount++;
      if (isDuplicate) duplicateCount++;

      previewRows.push({
        rowNumber: idx + 1,
        admissionNumber: r.admissionNumber || '',
        studentName: r.studentName || '',
        academicYear: r.academicYear || '2026–2027',
        campus: r.campus || 'Main Campus',
        className: r.className || '',
        sectionName: r.sectionName || '',
        rollNumber: r.rollNumber || `${idx + 1}`,
        enrollmentDate: r.enrollmentDate || new Date().toISOString().split('T')[0],
        status: r.status || 'active',
        isValid,
        errors,
        isDuplicate,
      });
    });

    return {
      totalRows: rows.length,
      validRowsCount: validCount,
      invalidRowsCount: invalidCount,
      duplicateRowsCount: duplicateCount,
      rows: previewRows,
      validationErrors: previewRows.flatMap((p) => p.errors),
    };
  }

  public processImport(preview: EnrollmentImportPreview, session?: UserSession | null): number {
    let imported = 0;
    const currentYear = academicYearService.getCurrentAcademicYear();

    preview.rows
      .filter((r) => r.isValid)
      .forEach((r) => {
        // Match or resolve student ID
        const student = studentService.getStudents({ search: r.admissionNumber, page: 1, pageSize: 1 }).students[0];
        const studentId = student ? student.id : `std_imp_${Date.now()}_${imported}`;

        const newRec: StudentEnrollmentRecord = {
          id: `enr_imp_${Date.now()}_${imported}`,
          studentId,
          studentName: r.studentName,
          admissionNumber: r.admissionNumber,
          gender: student?.gender || 'Non-disclosed',
          organizationId: session?.organizationId || 'org_the_great_garden',
          campusId: session?.campusId || 'campus_tgg_main',
          campusName: r.campus || 'Main Campus',
          academicYearId: currentYear?.id || 'ay_2026_2027',
          academicYearName: currentYear?.name || '2026–2027',
          classId: 'cls_g10',
          className: r.className,
          sectionId: 'sec_10a',
          sectionName: r.sectionName,
          rollNumber: r.rollNumber,
          status: 'active',
          enrollmentDate: r.enrollmentDate,
          effectiveStartDate: r.enrollmentDate,
          enrollmentType: 'new_admission',
          createdBy: session?.userId || 'usr_admin',
          createdByName: session?.fullName || 'Administrator',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isArchived: false,
        };

        this.enrollments.unshift(newRec);
        imported++;
      });

    this.saveToStorage();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'BULK_ENROLLMENT_PROCESSED',
      entityType: 'StudentEnrollment',
      entityId: `imp_${Date.now()}`,
      entityName: `Imported Roster Data (${imported} records)`,
      changesSummary: `Imported and validated ${imported} student academic enrollment records via CSV pipeline.`,
      status: 'SUCCESS',
    });

    return imported;
  }
}

export const studentEnrollmentService = StudentEnrollmentService.getInstance();

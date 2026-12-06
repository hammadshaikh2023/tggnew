/**
 * The Great Garden School OS - Graduation Management Service (Phase 7E)
 * Manages Graduation Cohorts, Clearance Statuses, Approval Workflows,
 * Conferrals, and Immutable Graduation History.
 */

import { GraduationRecord, GraduationStatus } from '../../types/promotion';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { academicYearService } from './academicYearService';
import { classSectionService } from './classSectionService';
import { SEED_GRADUATION_RECORDS } from '../../db/promotionSeeds';

const STORAGE_KEY = 'tgg_graduation_records_v1';

export class GraduationService {
  private static instance: GraduationService;
  private records: GraduationRecord[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): GraduationService {
    if (!GraduationService.instance) {
      GraduationService.instance = new GraduationService();
    }
    return GraduationService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.records = stored ? JSON.parse(stored) : [...SEED_GRADUATION_RECORDS];
    } catch {
      this.records = [...SEED_GRADUATION_RECORDS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch (err) {
      console.warn('Failed to save graduation records:', err);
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
        console.error('Graduation listener error:', err);
      }
    });
  }

  public getGraduationRecords(filters?: {
    academicYearId?: string;
    campusId?: string;
    classId?: string;
    status?: GraduationStatus | 'all';
    search?: string;
  }, session?: UserSession | null): GraduationRecord[] {
    let list = [...this.records];

    if (session && session.campusId && session.activeRole !== 'super_admin') {
      list = list.filter((r) => r.campusId === session.campusId);
    } else if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((r) => r.campusId === filters.campusId);
    }

    if (filters?.academicYearId && filters.academicYearId !== 'all') {
      list = list.filter((r) => r.academicYearId === filters.academicYearId);
    }

    if (filters?.classId && filters.classId !== 'all') {
      list = list.filter((r) => r.finalClassId === filters.classId);
    }

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((r) => r.status === filters.status);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (r) =>
          r.studentName.toLowerCase().includes(q) ||
          r.admissionNumber.toLowerCase().includes(q) ||
          (r.certificateNumber && r.certificateNumber.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getGraduationById(id: string): GraduationRecord | null {
    return this.records.find((r) => r.id === id) || null;
  }

  public getGraduationByStudentId(studentId: string): GraduationRecord | null {
    return this.records.find((r) => r.studentId === studentId) || null;
  }

  /**
   * Identifies final-year class students (e.g. Grade 12 or highest order classes)
   * and populates graduation cohort records if not already present.
   */
  public generateGraduationCohort(
    academicYearId: string,
    campusId: string = 'all',
    session?: UserSession | null
  ): { addedCount: number; message: string } {
    const year = academicYearService.getAcademicYearById(academicYearId);
    if (!year) throw new Error('Academic year not found.');

    // Find final classes (Grade 12 or highest level)
    const allClasses = classSectionService.getClasses(campusId !== 'all' ? campusId : undefined);
    const finalClasses = allClasses.filter(
      (c) =>
        c.code.toLowerCase().includes('12') ||
        c.name.toLowerCase().includes('12') ||
        c.name.toLowerCase().includes('senior') ||
        c.sequence >= 12
    );

    if (finalClasses.length === 0) {
      // Fallback to highest sequence class
      const sorted = [...allClasses].sort((a, b) => b.sequence - a.sequence);
      if (sorted[0]) finalClasses.push(sorted[0]);
    }

    let addedCount = 0;
    const finalClassIds = finalClasses.map((c) => c.id);

    // Get active enrollments for these classes in the specified academic year
    const enrollments = studentEnrollmentService.getEnrollments({
      academicYearId,
      campusId: campusId !== 'all' ? campusId : undefined,
      status: 'active',
    });

    enrollments.enrollments.forEach((enr) => {
      if (finalClassIds.includes(enr.classId)) {
        const existing = this.records.find(
          (r) => r.studentId === enr.studentId && r.academicYearId === academicYearId
        );
        if (!existing) {
          const newRecord: GraduationRecord = {
            id: `grad_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            organizationId: enr.organizationId,
            campusId: enr.campusId,
            campusName: enr.campusName,
            studentId: enr.studentId,
            studentName: enr.studentName,
            studentAvatarUrl: enr.studentAvatarUrl,
            admissionNumber: enr.admissionNumber,
            gender: enr.gender,
            academicYearId: enr.academicYearId,
            academicYearName: enr.academicYearName,
            finalClassId: enr.classId,
            finalClassName: enr.className,
            finalSectionId: enr.sectionId,
            finalSectionName: enr.sectionName,
            graduationDate: `${new Date().getFullYear()}-06-15`,
            status: 'eligible',
            certificateIssued: false,
            certificateEligibility: 'pending_verification',
            academicClearance: 'cleared',
            attendanceClearance: 'pending_verification',
            financeClearance: 'pending_verification',
            disciplinaryClearance: 'cleared',
            notes: 'Auto-identified graduation cohort candidate from final-year class roster.',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          this.records.unshift(newRecord);
          addedCount++;
        }
      }
    });

    if (addedCount > 0) {
      this.saveToStorage();
      auditService.log({
        organizationId: year.organizationId,
        campusId: campusId !== 'all' ? campusId : 'campus_downtown',
        actorId: session?.userId || 'usr_admin',
        actorName: session?.fullName || 'Administrator',
        actorEmail: session?.email || 'admin@thegreatgarden.edu',
        actorRole: (session?.activeRole as any) || 'school_admin',
        action: 'GRADUATION_COHORT_GENERATED',
        entityType: 'GraduationRecord',
        entityId: `cohort_${academicYearId}`,
        entityName: `Graduation Cohort ${year.name}`,
        changesSummary: `Generated graduation candidates roster: ${addedCount} eligible senior students identified for ${year.name}`,
        status: 'SUCCESS',
      });
    }

    return {
      addedCount,
      message: `Identified ${addedCount} eligible final-year graduation candidate(s).`,
    };
  }

  public updateGraduationStatus(
    id: string,
    status: GraduationStatus,
    notes?: string,
    session?: UserSession | null
  ): { success: boolean; data?: GraduationRecord; error?: string } {
    const record = this.records.find((r) => r.id === id);
    if (!record) return { success: false, error: 'Graduation record not found.' };

    const oldStatus = record.status;
    record.status = status;
    if (notes) record.notes = notes;
    record.updatedAt = new Date().toISOString();

    if (status === 'approved') {
      record.approvedByUserId = session?.userId || 'usr_principal';
      record.approvedByUserName = session?.fullName || 'Dr. Evelyn Vance (Principal)';
      record.approvedAt = new Date().toISOString();
      record.certificateEligibility = 'eligible';
      if (!record.certificateNumber) {
        record.certificateNumber = `DIPLOMA-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
      }
    }

    this.saveToStorage();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'GRADUATION_STATUS_UPDATED',
      entityType: 'GraduationRecord',
      entityId: record.id,
      entityName: `${record.studentName} Graduation`,
      changesSummary: `Updated graduation status for ${record.studentName} from ${oldStatus.toUpperCase()} to ${status.toUpperCase()}`,
      status: 'SUCCESS',
    });

    return { success: true, data: record };
  }

  public conferGraduation(
    id: string,
    graduationDate: string,
    certificateNumber?: string,
    notes?: string,
    session?: UserSession | null
  ): { success: boolean; data?: GraduationRecord; error?: string } {
    const record = this.records.find((r) => r.id === id);
    if (!record) return { success: false, error: 'Graduation record not found.' };

    record.status = 'graduated';
    record.graduationDate = graduationDate || new Date().toISOString().split('T')[0];
    record.certificateIssued = true;
    record.certificateEligibility = 'eligible';
    if (certificateNumber) record.certificateNumber = certificateNumber;
    else if (!record.certificateNumber) {
      record.certificateNumber = `DIPLOMA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    if (notes) record.notes = notes;
    record.updatedAt = new Date().toISOString();

    // Update Student Profile Status to 'graduated' while leaving all historical enrollments intact!
    try {
      studentService.updateStudent(
        record.studentId,
        {
          status: 'graduated',
        },
        session
      );
    } catch (err) {
      console.warn('Student profile status graduation update notice:', err);
    }

    this.saveToStorage();

    auditService.log({
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || 'usr_principal',
      actorName: session?.fullName || 'Dr. Evelyn Vance (Principal)',
      actorEmail: session?.email || 'principal@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'principal',
      action: 'GRADUATION_CONFERRED',
      entityType: 'GraduationRecord',
      entityId: record.id,
      entityName: `${record.studentName} Diploma Conferral`,
      changesSummary: `Formally conferred graduation diploma (${record.certificateNumber}) to ${record.studentName}. Historical enrollment preserved.`,
      status: 'SUCCESS',
    });

    return { success: true, data: record };
  }

  public bulkApproveGraduations(
    ids: string[],
    session?: UserSession | null
  ): { approvedCount: number; errors: string[] } {
    let approvedCount = 0;
    const errors: string[] = [];

    ids.forEach((id) => {
      const res = this.updateGraduationStatus(id, 'approved', undefined, session);
      if (res.success) approvedCount++;
      else errors.push(res.error || `Failed to approve ${id}`);
    });

    return { approvedCount, errors };
  }

  public bulkConferGraduations(
    ids: string[],
    graduationDate: string,
    session?: UserSession | null
  ): { conferredCount: number; errors: string[] } {
    let conferredCount = 0;
    const errors: string[] = [];

    ids.forEach((id) => {
      const res = this.conferGraduation(id, graduationDate, undefined, undefined, session);
      if (res.success) conferredCount++;
      else errors.push(res.error || `Failed to confer graduation for ${id}`);
    });

    return { conferredCount, errors };
  }
}

export const graduationService = GraduationService.getInstance();

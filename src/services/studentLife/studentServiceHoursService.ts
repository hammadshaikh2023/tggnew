/**
 * The Great Garden School OS - Community Service & Volunteering Hours Service
 * Tracks student volunteer service, supervisor contacts, reflective learning summaries,
 * and multi-step faculty verification workflows for graduation requirements.
 */

import {
  CommunityServiceRecord,
  ServiceVerificationStatus,
} from '../../types/studentLife';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import { SEED_COMMUNITY_SERVICE_RECORDS } from '../../db/studentLifeSeeds';

class StudentServiceHoursService {
  private static instance: StudentServiceHoursService;
  private records: CommunityServiceRecord[] = [];
  public static readonly GRADUATION_HOURS_TARGET = 40; // 40 hours required for senior graduation honors

  private constructor() {
    this.records = [...SEED_COMMUNITY_SERVICE_RECORDS];
  }

  public static getInstance(): StudentServiceHoursService {
    if (!StudentServiceHoursService.instance) {
      StudentServiceHoursService.instance = new StudentServiceHoursService();
    }
    return StudentServiceHoursService.instance;
  }

  public getServiceRecords(studentId?: string, status?: ServiceVerificationStatus): CommunityServiceRecord[] {
    let result = [...this.records];
    if (studentId) {
      result = result.filter(r => r.studentId === studentId);
    }
    if (status) {
      result = result.filter(r => r.verificationStatus === status);
    }
    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  public logServiceHours(
    payload: {
      studentId: string;
      activityTitle: string;
      organizationServed: string;
      hours: number;
      date: string;
      supervisorName: string;
      supervisorContact: string;
      description: string;
      learningOutcomes: string;
    },
    session?: UserSession | null
  ): CommunityServiceRecord {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student "${payload.studentId}" not found.`);
    }

    if (payload.hours <= 0) {
      throw new Error('Service hours must be greater than zero.');
    }

    const record: CommunityServiceRecord = {
      id: `csr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      organizationId: student.organizationId,
      campusId: student.campusId,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      gradeLevel: student.gradeLevel,
      activityTitle: payload.activityTitle,
      organizationServed: payload.organizationServed,
      hours: payload.hours,
      date: payload.date,
      supervisorName: payload.supervisorName,
      supervisorContact: payload.supervisorContact,
      description: payload.description,
      learningOutcomes: payload.learningOutcomes,
      verificationStatus: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    this.records.unshift(record);

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || student.id,
      actorName: session?.fullName || student.fullName,
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'student',
      entityType: 'STUDENT',
      entityId: record.id,
      entityName: student.fullName,
      changesSummary: `Logged ${record.hours} community service hours for ${student.fullName} at ${record.organizationServed}`,
      details: {
        studentName: student.fullName,
        activityTitle: record.activityTitle,
        hours: record.hours,
        organizationServed: record.organizationServed,
      },
      status: 'SUCCESS',
    });

    return record;
  }

  public verifyServiceHours(
    recordId: string,
    status: 'VERIFIED' | 'REJECTED',
    remarks?: string,
    session?: UserSession | null
  ): CommunityServiceRecord {
    const record = this.records.find(r => r.id === recordId);
    if (!record) {
      throw new Error(`Service record "${recordId}" not found.`);
    }

    record.verificationStatus = status;
    record.verifiedByUserId = session?.userId || 'faculty_lead';
    record.verifiedByUserName = session?.fullName || 'Faculty Reviewer';
    record.verifiedAt = new Date().toISOString();
    record.verificationRemarks = remarks;

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: record.organizationId,
      campusId: record.campusId,
      actorId: session?.userId || 'faculty',
      actorName: session?.fullName || 'Faculty Reviewer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'STUDENT',
      entityId: record.id,
      entityName: record.studentName,
      changesSummary: `Verified community service hours for ${record.studentName}: ${status}`,
      details: {
        studentName: record.studentName,
        activityTitle: record.activityTitle,
        hours: record.hours,
        remarks,
      },
      status: 'SUCCESS',
    });

    return record;
  }

  public getStudentHoursSummary(studentId: string) {
    const studentRecords = this.records.filter(r => r.studentId === studentId);
    const verifiedHours = studentRecords
      .filter(r => r.verificationStatus === 'VERIFIED')
      .reduce((sum, r) => sum + r.hours, 0);
    const pendingHours = studentRecords
      .filter(r => r.verificationStatus === 'PENDING')
      .reduce((sum, r) => sum + r.hours, 0);

    return {
      verifiedHours,
      pendingHours,
      targetHours: StudentServiceHoursService.GRADUATION_HOURS_TARGET,
      requirementMet: verifiedHours >= StudentServiceHoursService.GRADUATION_HOURS_TARGET,
    };
  }
}

export const studentServiceHoursService = StudentServiceHoursService.getInstance();

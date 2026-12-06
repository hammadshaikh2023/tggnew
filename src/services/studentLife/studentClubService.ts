/**
 * The Great Garden School OS - Student Clubs & Societies Service
 * Manages club charters, student applications, faculty advisor approval flows,
 * executive committee leadership, meeting timetables, and participation logs.
 */

import {
  StudentClub,
  ClubMembership,
  ClubMemberRole,
  ClubApplicationStatus,
  ClubCategory,
} from '../../types/studentLife';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import { SEED_CLUBS, SEED_CLUB_MEMBERSHIPS } from '../../db/studentLifeSeeds';

class StudentClubService {
  private static instance: StudentClubService;
  private clubs: StudentClub[] = [];
  private memberships: ClubMembership[] = [];

  private constructor() {
    this.clubs = [...SEED_CLUBS];
    this.memberships = [...SEED_CLUB_MEMBERSHIPS];
  }

  public static getInstance(): StudentClubService {
    if (!StudentClubService.instance) {
      StudentClubService.instance = new StudentClubService();
    }
    return StudentClubService.instance;
  }

  public getAllClubs(campusId?: string, category?: ClubCategory): StudentClub[] {
    let result = [...this.clubs];
    if (campusId) {
      result = result.filter(c => c.campusId === campusId);
    }
    if (category) {
      result = result.filter(c => c.category === category);
    }
    return result;
  }

  public getClubById(id: string): StudentClub | undefined {
    return this.clubs.find(c => c.id === id || c.clubCode === id);
  }

  public createClub(payload: Omit<StudentClub, 'id' | 'createdAt' | 'updatedAt' | 'currentMemberCount'>, session?: UserSession | null): StudentClub {
    const newClub: StudentClub = {
      ...payload,
      id: `club_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      currentMemberCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.clubs.push(newClub);

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: newClub.organizationId,
      campusId: newClub.campusId,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'student' as any,
      entityId: newClub.id,
      changesSummary: `Created club charter: ${newClub.clubName}`,
      details: {
        clubName: newClub.clubName,
        category: newClub.category,
        advisorName: newClub.facultyAdvisorName,
      },
      status: 'SUCCESS',
    });

    return newClub;
  }

  public getMemberships(clubId?: string, studentId?: string, status?: ClubApplicationStatus): ClubMembership[] {
    let result = [...this.memberships];
    if (clubId) {
      result = result.filter(m => m.clubId === clubId);
    }
    if (studentId) {
      result = result.filter(m => m.studentId === studentId);
    }
    if (status) {
      result = result.filter(m => m.applicationStatus === status);
    }
    return result;
  }

  public applyForClub(
    payload: {
      clubId: string;
      studentId: string;
      statement?: string;
    },
    session?: UserSession | null
  ): ClubMembership {
    const club = this.getClubById(payload.clubId);
    if (!club) {
      throw new Error(`Club "${payload.clubId}" not found.`);
    }

    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student "${payload.studentId}" not found.`);
    }

    // Check if already applied or member
    const existing = this.memberships.find(
      m => m.clubId === club.id && m.studentId === student.id && m.applicationStatus !== 'REJECTED'
    );
    if (existing) {
      throw new Error(`Student ${student.fullName} has already registered or applied for ${club.clubName}.`);
    }

    // Check capacity
    if (club.currentMemberCount >= club.maxCapacity) {
      throw new Error(`Club ${club.clubName} is at maximum capacity (${club.maxCapacity} members).`);
    }

    const membership: ClubMembership = {
      id: `clbm_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      organizationId: club.organizationId,
      campusId: club.campusId,
      clubId: club.id,
      clubName: club.clubName,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      gradeLevel: student.gradeLevel,
      academicYear: student.academicYear,
      role: 'MEMBER',
      applicationStatus: 'PENDING_APPROVAL',
      applicationStatement: payload.statement,
      joinedDate: new Date().toISOString().split('T')[0],
      attendanceRate: 100,
    };

    this.memberships.push(membership);

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: club.organizationId,
      campusId: club.campusId,
      actorId: session?.userId || student.id,
      actorName: session?.fullName || student.fullName,
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'student',
      entityType: 'student' as any,
      entityId: membership.id,
      changesSummary: `Student ${student.fullName} submitted application to join ${club.clubName}`,
      details: {
        clubId: club.id,
        clubName: club.clubName,
        studentName: student.fullName,
      },
      status: 'SUCCESS',
    });

    return membership;
  }

  public reviewApplication(
    membershipId: string,
    action: 'APPROVED' | 'REJECTED',
    notes?: string,
    session?: UserSession | null
  ): ClubMembership {
    const membership = this.memberships.find(m => m.id === membershipId);
    if (!membership) {
      throw new Error(`Membership application "${membershipId}" not found.`);
    }

    const club = this.getClubById(membership.clubId);
    membership.applicationStatus = action;
    membership.reviewNotes = notes;
    membership.reviewedByUserId = session?.userId || 'faculty_lead';
    membership.reviewedAt = new Date().toISOString();

    if (action === 'APPROVED' && club) {
      club.currentMemberCount += 1;
    }

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: membership.organizationId,
      campusId: membership.campusId,
      actorId: session?.userId || 'faculty',
      actorName: session?.fullName || 'Faculty Advisor',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'student' as any,
      entityId: membership.id,
      changesSummary: `Club application for ${membership.studentName} in ${membership.clubName}: ${action}`,
      details: {
        membershipId,
        studentName: membership.studentName,
        clubName: membership.clubName,
        notes,
      },
      status: 'SUCCESS',
    });

    return membership;
  }

  public updateMembershipRole(
    membershipId: string,
    role: ClubMemberRole,
    session?: UserSession | null
  ): ClubMembership {
    const membership = this.memberships.find(m => m.id === membershipId);
    if (!membership) {
      throw new Error(`Membership "${membershipId}" not found.`);
    }

    const oldRole = membership.role;
    membership.role = role;

    // Update club officer references if applicable
    const club = this.getClubById(membership.clubId);
    if (club) {
      if (role === 'PRESIDENT') {
        club.presidentStudentId = membership.studentId;
        club.presidentStudentName = membership.studentName;
      } else if (role === 'VICE_PRESIDENT') {
        club.vicePresidentStudentId = membership.studentId;
        club.vicePresidentStudentName = membership.studentName;
      }
    }

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: membership.organizationId,
      campusId: membership.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'student' as any,
      entityId: membership.id,
      changesSummary: `Updated membership role for ${membership.studentName} in ${membership.clubName} to ${role}`,
      details: {
        membershipId,
        studentName: membership.studentName,
        clubName: membership.clubName,
        previousRole: oldRole,
        newRole: role,
      },
      status: 'SUCCESS',
    });

    return membership;
  }
}

export const studentClubService = StudentClubService.getInstance();

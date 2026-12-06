/**
 * The Great Garden School OS - Student House System Service
 * Multi-tenant, campus-isolated house master operations, points engine,
 * rankings, captain allocations, and live house standings.
 */

import {
  StudentHouse,
  HouseMembership,
  HousePointTransaction,
  HouseRole,
  HousePointCategory,
} from '../../types/studentLife';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import {
  SEED_HOUSES,
  SEED_HOUSE_MEMBERSHIPS,
  SEED_HOUSE_POINT_TRANSACTIONS,
} from '../../db/studentLifeSeeds';

class StudentHouseService {
  private static instance: StudentHouseService;
  private houses: StudentHouse[] = [];
  private memberships: HouseMembership[] = [];
  private transactions: HousePointTransaction[] = [];

  private constructor() {
    this.houses = [...SEED_HOUSES];
    this.memberships = [...SEED_HOUSE_MEMBERSHIPS];
    this.transactions = [...SEED_HOUSE_POINT_TRANSACTIONS];
    this.recalculateRanks();
  }

  public static getInstance(): StudentHouseService {
    if (!StudentHouseService.instance) {
      StudentHouseService.instance = new StudentHouseService();
    }
    return StudentHouseService.instance;
  }

  private recalculateRanks(): void {
    // Sort houses descending by totalPoints
    this.houses.sort((a, b) => b.totalPoints - a.totalPoints);
    this.houses.forEach((house, index) => {
      house.rank = index + 1;
    });
  }

  public getAllHouses(campusId?: string): StudentHouse[] {
    this.recalculateRanks();
    if (!campusId) return [...this.houses];
    return this.houses.filter(h => h.campusId === campusId);
  }

  public getHouseById(id: string): StudentHouse | undefined {
    return this.houses.find(h => h.id === id || h.houseCode === id);
  }

  public getHouseLeaderboard() {
    this.recalculateRanks();
    return this.houses.map(h => ({
      houseId: h.id,
      houseName: h.houseName,
      code: h.houseCode,
      color: h.primaryColor,
      totalPoints: h.totalPoints,
      rank: h.rank,
      memberCount: h.memberCount,
      motto: h.motto,
      houseMasterName: h.houseMasterName,
    }));
  }

  public getHouseMemberships(houseId?: string, studentId?: string): HouseMembership[] {
    let result = [...this.memberships];
    if (houseId) {
      result = result.filter(m => m.houseId === houseId);
    }
    if (studentId) {
      result = result.filter(m => m.studentId === studentId);
    }
    return result;
  }

  public getStudentHouseMembership(studentId: string): HouseMembership | undefined {
    return this.memberships.find(m => m.studentId === studentId && m.status === 'ACTIVE');
  }

  public assignStudentToHouse(
    payload: {
      studentId: string;
      houseId: string;
      role?: HouseRole;
    },
    session?: UserSession | null
  ): HouseMembership {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student ${payload.studentId} not found in authoritative records.`);
    }

    const house = this.getHouseById(payload.houseId);
    if (!house) {
      throw new Error(`House ${payload.houseId} not found.`);
    }

    // Remove or deactivate existing active house membership if any
    const existingIndex = this.memberships.findIndex(
      m => m.studentId === payload.studentId && m.status === 'ACTIVE'
    );
    if (existingIndex >= 0) {
      this.memberships[existingIndex].status = 'INACTIVE';
    }

    const newMembership: HouseMembership = {
      id: `hmem_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      organizationId: student.organizationId,
      campusId: student.campusId,
      houseId: house.id,
      houseName: house.houseName,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      gradeLevel: student.gradeLevel,
      classSectionName: student.classSectionName,
      academicYear: student.academicYear,
      role: payload.role || 'MEMBER',
      joinedDate: new Date().toISOString().split('T')[0],
      status: 'ACTIVE',
      pointsContributed: 0,
    };

    this.memberships.push(newMembership);
    house.memberCount += 1;

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'student' as any,
      entityId: newMembership.id,
      changesSummary: `Assigned student ${student.fullName} to house ${house.houseName} as ${newMembership.role}`,
      details: {
        studentId: student.id,
        studentName: student.fullName,
        houseName: house.houseName,
        role: newMembership.role,
      },
      status: 'SUCCESS',
    });

    return newMembership;
  }

  public awardHousePoints(
    payload: {
      houseId: string;
      points: number;
      reason: string;
      category: HousePointCategory;
      studentId?: string;
      eventId?: string;
    },
    session?: UserSession | null
  ): HousePointTransaction {
    const house = this.getHouseById(payload.houseId);
    if (!house) {
      throw new Error(`House with id "${payload.houseId}" not found.`);
    }

    let studentName: string | undefined;
    if (payload.studentId) {
      const student = studentService.getStudentById(payload.studentId);
      studentName = student?.fullName;

      // Update student points contributed in house membership
      const member = this.memberships.find(
        m => m.studentId === payload.studentId && m.houseId === house.id && m.status === 'ACTIVE'
      );
      if (member) {
        member.pointsContributed += payload.points;
      }
    }

    const transaction: HousePointTransaction = {
      id: `hpt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      organizationId: house.organizationId,
      campusId: house.campusId,
      houseId: house.id,
      houseName: house.houseName,
      academicYear: '2026-2027',
      points: payload.points,
      reason: payload.reason,
      category: payload.category,
      awardedToStudentId: payload.studentId,
      awardedToStudentName: studentName,
      awardedByUserId: session?.userId || 'usr_staff_01',
      awardedByUserName: session?.fullName || 'Faculty Master',
      awardedByRole: session?.activeRole || 'school_admin',
      eventId: payload.eventId,
      timestamp: new Date().toISOString(),
    };

    this.transactions.unshift(transaction);
    house.totalPoints += payload.points;
    this.recalculateRanks();

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: house.organizationId,
      campusId: house.campusId,
      actorId: session?.userId || 'system',
      actorName: session?.fullName || 'Faculty Master',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'student' as any,
      entityId: transaction.id,
      changesSummary: `Awarded ${payload.points} points to ${house.houseName}: ${payload.reason}`,
      details: {
        houseId: house.id,
        houseName: house.houseName,
        points: payload.points,
        category: payload.category,
        reason: payload.reason,
        studentName,
      },
      status: 'SUCCESS',
    });

    return transaction;
  }

  public getPointTransactions(houseId?: string, limit = 50): HousePointTransaction[] {
    let result = [...this.transactions];
    if (houseId) {
      result = result.filter(t => t.houseId === houseId);
    }
    return result.slice(0, limit);
  }
}

export const studentHouseService = StudentHouseService.getInstance();

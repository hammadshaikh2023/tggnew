/**
 * The Great Garden School OS - Student Achievements & Honors Service
 * Records co-curricular awards, athletic medals, academic olympiad victories,
 * seamless links to Phase 17C certificates, and house points attribution.
 */

import { StudentAchievement, AchievementCategory } from '../../types/studentLife';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import { studentHouseService } from './studentHouseService';
import { SEED_ACHIEVEMENTS } from '../../db/studentLifeSeeds';

class StudentAchievementService {
  private static instance: StudentAchievementService;
  private achievements: StudentAchievement[] = [];

  private constructor() {
    this.achievements = [...SEED_ACHIEVEMENTS];
  }

  public static getInstance(): StudentAchievementService {
    if (!StudentAchievementService.instance) {
      StudentAchievementService.instance = new StudentAchievementService();
    }
    return StudentAchievementService.instance;
  }

  public getAllAchievements(studentId?: string, category?: AchievementCategory): StudentAchievement[] {
    let result = [...this.achievements];
    if (studentId) {
      result = result.filter(a => a.studentId === studentId);
    }
    if (category) {
      result = result.filter(a => a.category === category);
    }
    return result.sort((a, b) => new Date(b.dateAwarded).getTime() - new Date(a.dateAwarded).getTime());
  }

  public getAchievementById(id: string): StudentAchievement | undefined {
    return this.achievements.find(a => a.id === id);
  }

  public getAchievementsByHouse(houseId: string): StudentAchievement[] {
    return this.achievements.filter(a => a.houseId === houseId);
  }

  public createAchievement(
    payload: {
      studentId: string;
      title: string;
      category: AchievementCategory;
      awardLevel: StudentAchievement['awardLevel'];
      dateAwarded: string;
      awardingBody: string;
      description: string;
      certificateReferenceId?: string;
      pointsToAwardHouse?: number;
    },
    session?: UserSession | null
  ): StudentAchievement {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student "${payload.studentId}" not found.`);
    }

    // Lookup student's current house to attribute points
    const houseMembership = studentHouseService.getStudentHouseMembership(student.id);
    const houseId = houseMembership?.houseId;
    const points = payload.pointsToAwardHouse || 0;

    const achievement: StudentAchievement = {
      id: `ach_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      organizationId: student.organizationId,
      campusId: student.campusId,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      gradeLevel: student.gradeLevel,
      academicYear: student.academicYear,
      title: payload.title,
      category: payload.category,
      awardLevel: payload.awardLevel,
      dateAwarded: payload.dateAwarded,
      awardingBody: payload.awardingBody,
      description: payload.description,
      certificateReferenceId: payload.certificateReferenceId,
      pointsContributedToHouse: points,
      houseId,
      createdAt: new Date().toISOString(),
    };

    this.achievements.unshift(achievement);

    // If points to award to house and student belongs to a house, award points
    if (points > 0 && houseId) {
      studentHouseService.awardHousePoints(
        {
          houseId,
          points,
          reason: `Achievement: ${payload.title} (${payload.awardLevel})`,
          category: payload.category === 'SPORTS' ? 'SPORTS' : payload.category === 'ARTS' ? 'ARTS_CULTURE' : 'ACADEMIC_MERIT',
          studentId: student.id,
        },
        session
      );
    }

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: achievement.organizationId,
      campusId: achievement.campusId,
      actorId: session?.userId || 'faculty',
      actorName: session?.fullName || 'Faculty Lead',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'student' as any,
      entityId: achievement.id,
      changesSummary: `Conferred achievement ${achievement.title} to ${student.fullName}`,
      details: {
        studentName: student.fullName,
        title: achievement.title,
        category: achievement.category,
        awardLevel: achievement.awardLevel,
        housePointsContributed: points,
      },
      status: 'SUCCESS',
    });

    return achievement;
  }
}

export const studentAchievementService = StudentAchievementService.getInstance();

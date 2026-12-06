/**
 * The Great Garden School OS - Student Life Portfolio & Analytics Service
 * Compiles comprehensive co-curricular transcripts, leadership records,
 * engagement analytics, and identifies disengaged students for pastoral wellness.
 */

import {
  StudentLifePortfolio,
  StudentLifeAnalytics,
} from '../../types/studentLife';
import { studentService } from '../students/studentService';
import { studentHouseService } from './studentHouseService';
import { studentClubService } from './studentClubService';
import { studentSportsService } from './studentSportsService';
import { studentLifeEventService } from './studentLifeEventService';
import { studentAchievementService } from './studentAchievementService';
import { studentServiceHoursService } from './studentServiceHoursService';

class StudentLifePortfolioService {
  private static instance: StudentLifePortfolioService;

  private constructor() {}

  public static getInstance(): StudentLifePortfolioService {
    if (!StudentLifePortfolioService.instance) {
      StudentLifePortfolioService.instance = new StudentLifePortfolioService();
    }
    return StudentLifePortfolioService.instance;
  }

  public getStudentPortfolio(studentId: string): StudentLifePortfolio {
    const student = studentService.getStudentById(studentId);
    if (!student) {
      throw new Error(`Student "${studentId}" not found.`);
    }

    const houseMembership = studentHouseService.getStudentHouseMembership(student.id);
    const clubMemberships = studentClubService.getMemberships(undefined, student.id);
    const sportsRoster = studentSportsService.getRoster(undefined, student.id);
    const eventsAttended = studentLifeEventService.getRegistrations(undefined, student.id);
    const achievements = studentAchievementService.getAllAchievements(student.id);
    const serviceRecords = studentServiceHoursService.getServiceRecords(student.id);
    const hoursSummary = studentServiceHoursService.getStudentHoursSummary(student.id);

    // Aggregate leadership positions
    const leadershipPositions: { title: string; domain: 'HOUSE' | 'CLUB' | 'SPORTS' | 'COUNCIL'; year: string }[] = [];

    if (houseMembership && houseMembership.role !== 'MEMBER') {
      leadershipPositions.push({
        title: `${houseMembership.houseName} ${houseMembership.role.replace('_', ' ')}`,
        domain: 'HOUSE',
        year: houseMembership.academicYear,
      });
    }

    clubMemberships.forEach(c => {
      if (c.role !== 'MEMBER' && c.applicationStatus === 'APPROVED') {
        leadershipPositions.push({
          title: `${c.clubName} (${c.role.replace('_', ' ')})`,
          domain: 'CLUB',
          year: c.academicYear,
        });
      }
    });

    sportsRoster.forEach(s => {
      if (s.position.toLowerCase().includes('captain')) {
        leadershipPositions.push({
          title: `${s.teamName} Captain`,
          domain: 'SPORTS',
          year: '2026-2027',
        });
      }
    });

    return {
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      gradeLevel: student.gradeLevel,
      classSectionName: student.classSectionName,
      academicYear: student.academicYear,
      houseMembership,
      clubMemberships,
      sportsRoster,
      eventsAttended,
      achievements,
      communityServiceHours: {
        totalVerifiedHours: hoursSummary.verifiedHours,
        totalPendingHours: hoursSummary.pendingHours,
        graduationRequirementTarget: hoursSummary.targetHours,
        records: serviceRecords,
      },
      leadershipPositions,
    };
  }

  public getInactiveStudents(): { studentId: string; studentName: string; gradeLevel: string; admissionNumber: string }[] {
    const allStudents = studentService.getAllStudents();
    const inactive: { studentId: string; studentName: string; gradeLevel: string; admissionNumber: string }[] = [];

    allStudents.forEach(st => {
      const clubs = studentClubService.getMemberships(undefined, st.id, 'APPROVED');
      const sports = studentSportsService.getRoster(undefined, st.id);
      const events = studentLifeEventService.getRegistrations(undefined, st.id);
      const hours = studentServiceHoursService.getServiceRecords(st.id);

      // Student has zero engagement across clubs, sports, events, and community service
      if (clubs.length === 0 && sports.length === 0 && events.length === 0 && hours.length === 0) {
        inactive.push({
          studentId: st.id,
          studentName: st.fullName,
          gradeLevel: st.gradeLevel,
          admissionNumber: st.admissionNumber,
        });
      }
    });

    return inactive;
  }

  public getAnalytics(): StudentLifeAnalytics {
    const houses = studentHouseService.getAllHouses();
    const clubs = studentClubService.getAllClubs();
    const sportsTeams = studentSportsService.getAllTeams();
    const events = studentLifeEventService.getAllEvents();
    const leaderboard = studentHouseService.getHouseLeaderboard();
    const allStudents = studentService.getAllStudents();

    const totalStudents = allStudents.length || 1;
    let studentsInClubs = 0;
    let studentsInSports = 0;
    let totalServiceHours = 0;

    allStudents.forEach(st => {
      const c = studentClubService.getMemberships(undefined, st.id, 'APPROVED');
      if (c.length > 0) studentsInClubs++;
      const s = studentSportsService.getRoster(undefined, st.id);
      if (s.length > 0) studentsInSports++;
      const summary = studentServiceHoursService.getStudentHoursSummary(st.id);
      totalServiceHours += summary.verifiedHours;
    });

    const popularClubs = clubs.map(c => ({
      clubName: c.clubName,
      category: c.category,
      memberCount: c.currentMemberCount,
      maxCapacity: c.maxCapacity,
    })).sort((a, b) => b.memberCount - a.memberCount);

    const upcomingFixtures = studentSportsService.getFixtures(undefined, true).slice(0, 5);
    const upcomingEvents = events.filter(e => e.status !== 'COMPLETED' && e.status !== 'CANCELLED').slice(0, 5);
    const inactiveStudents = this.getInactiveStudents();

    return {
      totalHouses: houses.length,
      totalClubs: clubs.length,
      totalSportsTeams: sportsTeams.length,
      totalEventsThisTerm: events.length,
      houseLeaderboard: leaderboard,
      clubParticipationRate: Math.round((studentsInClubs / totalStudents) * 100),
      sportsParticipationRate: Math.round((studentsInSports / totalStudents) * 100),
      totalCommunityServiceHours: totalServiceHours,
      inactiveStudentsCount: inactiveStudents.length,
      popularClubs,
      upcomingFixtures,
      upcomingEvents,
    };
  }
}

export const studentLifePortfolioService = StudentLifePortfolioService.getInstance();

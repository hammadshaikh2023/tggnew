/**
 * The Great Garden School OS - Student Athletics & Sports Management Service
 * Multi-tenant, campus-isolated athletics rosters, match fixtures, results,
 * and medical clearance integration with Phase 17B Student Health.
 */

import {
  SportsTeam,
  SportsRosterMember,
  SportsFixture,
  MedicalClearanceStatus,
  ParentalConsentStatus,
  SportType,
} from '../../types/studentLife';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';
import {
  SEED_SPORTS_TEAMS,
  SEED_SPORTS_ROSTER,
  SEED_SPORTS_FIXTURES,
} from '../../db/studentLifeSeeds';

class StudentSportsService {
  private static instance: StudentSportsService;
  private teams: SportsTeam[] = [];
  private roster: SportsRosterMember[] = [];
  private fixtures: SportsFixture[] = [];

  private constructor() {
    this.teams = [...SEED_SPORTS_TEAMS];
    this.roster = [...SEED_SPORTS_ROSTER];
    this.fixtures = [...SEED_SPORTS_FIXTURES];
  }

  public static getInstance(): StudentSportsService {
    if (!StudentSportsService.instance) {
      StudentSportsService.instance = new StudentSportsService();
    }
    return StudentSportsService.instance;
  }

  public getAllTeams(campusId?: string, sportType?: SportType): SportsTeam[] {
    let result = [...this.teams];
    if (campusId) {
      result = result.filter(t => t.campusId === campusId);
    }
    if (sportType) {
      result = result.filter(t => t.sportType === sportType);
    }
    return result;
  }

  public getTeamById(id: string): SportsTeam | undefined {
    return this.teams.find(t => t.id === id);
  }

  public getRoster(teamId?: string, studentId?: string): SportsRosterMember[] {
    let result = [...this.roster];
    if (teamId) {
      result = result.filter(r => r.teamId === teamId);
    }
    if (studentId) {
      result = result.filter(r => r.studentId === studentId);
    }
    return result;
  }

  public addRosterMember(
    payload: {
      teamId: string;
      studentId: string;
      jerseyNumber: number;
      position: string;
      parentalConsent?: ParentalConsentStatus;
    },
    session?: UserSession | null
  ): SportsRosterMember {
    const team = this.getTeamById(payload.teamId);
    if (!team) {
      throw new Error(`Sports team "${payload.teamId}" not found.`);
    }

    const student = studentService.getStudentById(payload.studentId);
    if (!student) {
      throw new Error(`Student "${payload.studentId}" not found.`);
    }

    // Check if jersey number already taken in team
    const takenJersey = this.roster.find(
      r => r.teamId === team.id && r.jerseyNumber === payload.jerseyNumber && r.status === 'ACTIVE'
    );
    if (takenJersey) {
      throw new Error(`Jersey #${payload.jerseyNumber} is already taken by ${takenJersey.studentName}.`);
    }

    // Check if already in roster
    const existing = this.roster.find(r => r.teamId === team.id && r.studentId === student.id);
    if (existing) {
      throw new Error(`Student ${student.fullName} is already registered on team ${team.teamName}.`);
    }

    // Inspect Phase 17B Medical Record for automatic pre-screening
    let clearance: MedicalClearanceStatus = 'CLEARED';
    let medicalNotes = 'Pre-cleared with standard campus health check.';
    if (student.medicalProfile) {
      if (student.medicalProfile.chronicConditions?.length > 0) {
        medicalNotes = `Health 17B flagged: ${student.medicalProfile.chronicConditions.join(', ')}. Inhaler/medication available.`;
      }
      if (student.medicalProfile.allergies?.length > 0) {
        medicalNotes += ` Allergies: ${student.medicalProfile.allergies.join(', ')}.`;
      }
    }

    const member: SportsRosterMember = {
      id: `srm_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      organizationId: team.organizationId,
      campusId: team.campusId,
      teamId: team.id,
      teamName: team.teamName,
      sportType: team.sportType,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      gradeLevel: student.gradeLevel,
      jerseyNumber: payload.jerseyNumber,
      position: payload.position,
      medicalClearanceStatus: clearance,
      medicalNotes,
      parentalConsentStatus: payload.parentalConsent || 'GRANTED',
      status: 'ACTIVE',
      matchesPlayed: 0,
      joinedDate: new Date().toISOString().split('T')[0],
    };

    this.roster.push(member);
    team.rosterCount += 1;

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: team.organizationId,
      campusId: team.campusId,
      actorId: session?.userId || 'coach',
      actorName: session?.fullName || 'Coach Sterling',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'student' as any,
      entityId: member.id,
      changesSummary: `Added athlete ${student.fullName} to team ${team.teamName} (#${member.jerseyNumber})`,
      details: {
        teamName: team.teamName,
        studentName: student.fullName,
        position: member.position,
        jerseyNumber: member.jerseyNumber,
        medicalClearance: clearance,
      },
      status: 'SUCCESS',
    });

    return member;
  }

  public updateMedicalClearance(
    rosterMemberId: string,
    status: MedicalClearanceStatus,
    notes?: string,
    session?: UserSession | null
  ): SportsRosterMember {
    const member = this.roster.find(r => r.id === rosterMemberId);
    if (!member) {
      throw new Error(`Roster member "${rosterMemberId}" not found.`);
    }

    member.medicalClearanceStatus = status;
    if (notes) member.medicalNotes = notes;

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: member.organizationId,
      campusId: member.campusId,
      actorId: session?.userId || 'nurse',
      actorName: session?.fullName || 'Health Center Nurse',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'staff',
      entityType: 'student' as any,
      entityId: member.id,
      changesSummary: `Updated sports medical clearance for ${member.studentName} on ${member.teamName} to ${status}`,
      details: {
        studentName: member.studentName,
        teamName: member.teamName,
        newStatus: status,
        notes,
      },
      status: 'SUCCESS',
    });

    return member;
  }

  public getFixtures(teamId?: string, upcomingOnly = false): SportsFixture[] {
    let result = [...this.fixtures];
    if (teamId) {
      result = result.filter(f => f.teamId === teamId);
    }
    if (upcomingOnly) {
      result = result.filter(f => f.result === 'UPCOMING');
    }
    return result.sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
  }

  public createFixture(payload: Omit<SportsFixture, 'id'>, session?: UserSession | null): SportsFixture {
    const fixture: SportsFixture = {
      ...payload,
      id: `fix_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    };

    this.fixtures.push(fixture);

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: fixture.organizationId,
      campusId: fixture.campusId,
      actorId: session?.userId || 'coach',
      actorName: session?.fullName || 'Coach Sterling',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'student' as any,
      entityId: fixture.id,
      changesSummary: `Created fixture: ${fixture.teamName} vs ${fixture.opponent}`,
      details: {
        teamName: fixture.teamName,
        opponent: fixture.opponent,
        dateTime: fixture.dateTime,
        venue: fixture.venue,
      },
      status: 'SUCCESS',
    });

    return fixture;
  }

  public recordMatchResult(
    fixtureId: string,
    scoreHome: number,
    scoreAway: number,
    report?: string,
    momPlayerId?: string,
    session?: UserSession | null
  ): SportsFixture {
    const fixture = this.fixtures.find(f => f.id === fixtureId);
    if (!fixture) {
      throw new Error(`Fixture "${fixtureId}" not found.`);
    }

    fixture.scoreHome = scoreHome;
    fixture.scoreAway = scoreAway;
    fixture.matchReport = report;

    // Determine result for team
    if (fixture.venueType === 'HOME') {
      if (scoreHome > scoreAway) fixture.result = 'WIN';
      else if (scoreHome < scoreAway) fixture.result = 'LOSS';
      else fixture.result = 'DRAW';
    } else {
      if (scoreAway > scoreHome) fixture.result = 'WIN';
      else if (scoreAway < scoreHome) fixture.result = 'LOSS';
      else fixture.result = 'DRAW';
    }

    if (momPlayerId) {
      const student = studentService.getStudentById(momPlayerId);
      if (student) {
        fixture.momPlayerStudentId = student.id;
        fixture.momPlayerName = student.fullName;
      }
    }

    // Update team overall stats
    const team = this.getTeamById(fixture.teamId);
    if (team) {
      if (fixture.result === 'WIN') team.wins += 1;
      else if (fixture.result === 'LOSS') team.losses += 1;
      else if (fixture.result === 'DRAW') team.draws += 1;
    }

    auditService.log({
      action: 'STUDENT_UPDATED' as any,
      organizationId: fixture.organizationId,
      campusId: fixture.campusId,
      actorId: session?.userId || 'coach',
      actorName: session?.fullName || 'Coach Sterling',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'teacher',
      entityType: 'student' as any,
      entityId: fixture.id,
      changesSummary: `Recorded match result: ${fixture.teamName} vs ${fixture.opponent} (${fixture.result} ${scoreHome}-${scoreAway})`,
      details: {
        teamName: fixture.teamName,
        opponent: fixture.opponent,
        scoreHome,
        scoreAway,
        result: fixture.result,
      },
      status: 'SUCCESS',
    });

    return fixture;
  }
}

export const studentSportsService = StudentSportsService.getInstance();

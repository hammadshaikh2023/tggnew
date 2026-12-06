/**
 * The Great Garden School OS - Student Life, Houses, Clubs, Sports & Extracurricular Domain
 * Phase 17D: Production-grade multi-tenant models for houses, societies, athletics,
 * events, achievements, community service hours, and co-curricular portfolios.
 */

export type HouseRole =
  | 'MEMBER'
  | 'HOUSE_CAPTAIN'
  | 'VICE_CAPTAIN'
  | 'PREFECT'
  | 'SPORTS_CAPTAIN'
  | 'CULTURAL_REP';

export type HouseMembershipStatus = 'ACTIVE' | 'ALUMNI' | 'INACTIVE';

export type HousePointCategory =
  | 'ACADEMIC_MERIT'
  | 'SPORTS'
  | 'ARTS_CULTURE'
  | 'COMMUNITY_SERVICE'
  | 'DISCIPLINE_DEDUCTION'
  | 'EVENT_WIN'
  | 'DEBATE_ORATORY'
  | 'SPIRIT_FAIRPLAY';

export interface StudentHouse {
  id: string;
  organizationId: string;
  campusId: string;
  houseCode: string; // e.g. "HOUSE_BLUE"
  houseName: string; // e.g. "Blue Heron House"
  description: string;
  emblem: string; // e.g. "feather" | "shield" | "falcon" | "dragon"
  primaryColor: string; // Hex color e.g. "#2563EB"
  secondaryColor: string;
  motto: string;
  isActive: boolean;
  houseMasterTeacherId: string;
  houseMasterName: string;
  headBoyStudentId?: string;
  headBoyName?: string;
  headGirlStudentId?: string;
  headGirlName?: string;
  sportsCaptainStudentId?: string;
  sportsCaptainName?: string;
  totalPoints: number;
  rank: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface HouseMembership {
  id: string;
  organizationId: string;
  campusId: string;
  houseId: string;
  houseName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  classSectionName: string;
  academicYear: string;
  role: HouseRole;
  joinedDate: string;
  status: HouseMembershipStatus;
  pointsContributed: number;
}

export interface HousePointTransaction {
  id: string;
  organizationId: string;
  campusId: string;
  houseId: string;
  houseName: string;
  academicYear: string;
  points: number; // positive or negative
  reason: string;
  category: HousePointCategory;
  awardedToStudentId?: string;
  awardedToStudentName?: string;
  awardedByUserId: string;
  awardedByUserName: string;
  awardedByRole: string;
  eventId?: string;
  timestamp: string;
}

export type ClubCategory =
  | 'ACADEMIC_STEM'
  | 'ARTS_CULTURE'
  | 'DEBATING_LITERARY'
  | 'COMMUNITY_VOLUNTEERING'
  | 'LEADERSHIP_ECO'
  | 'MUSIC_PERFORMING'
  | 'TECHNOLOGY_ROBOTICS'
  | 'SPECIAL_INTEREST';

export type ClubStatus = 'PROPOSED' | 'ACTIVE' | 'HIATUS' | 'ARCHIVED';

export type ClubMemberRole =
  | 'MEMBER'
  | 'PRESIDENT'
  | 'VICE_PRESIDENT'
  | 'SECRETARY'
  | 'TREASURER'
  | 'COMMITTEE_MEMBER';

export type ClubApplicationStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface ClubMeetingSchedule {
  recurrence: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  startTime: string; // e.g. "15:30"
  endTime: string; // e.g. "17:00"
  roomOrFacility: string;
}

export interface StudentClub {
  id: string;
  organizationId: string;
  campusId: string;
  clubCode: string;
  clubName: string;
  category: ClubCategory;
  description: string;
  facultyAdvisorId: string;
  facultyAdvisorName: string;
  presidentStudentId?: string;
  presidentStudentName?: string;
  vicePresidentStudentId?: string;
  vicePresidentStudentName?: string;
  secretaryStudentId?: string;
  meetingSchedule: ClubMeetingSchedule;
  maxCapacity: number;
  currentMemberCount: number;
  eligibilityCriteria?: {
    minGradeLevel?: string;
    maxGradeLevel?: string;
    prerequisites?: string[];
  };
  status: ClubStatus;
  membershipFee: number;
  budgetAllocated: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClubMembership {
  id: string;
  organizationId: string;
  campusId: string;
  clubId: string;
  clubName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  academicYear: string;
  role: ClubMemberRole;
  applicationStatus: ClubApplicationStatus;
  applicationStatement?: string;
  reviewNotes?: string;
  reviewedByUserId?: string;
  reviewedAt?: string;
  joinedDate: string;
  exitDate?: string;
  attendanceRate: number; // e.g. 95%
  notes?: string;
}

export type SportType =
  | 'SOCCER'
  | 'BASKETBALL'
  | 'CRICKET'
  | 'TRACK_FIELD'
  | 'SWIMMING'
  | 'VOLLEYBALL'
  | 'TENNIS'
  | 'BADMINTON'
  | 'CHESS'
  | 'TABLE_TENNIS'
  | 'RUGBY'
  | 'CROSS_COUNTRY';

export type SportsDivision =
  | 'VARSITY'
  | 'JUNIOR_VARSITY'
  | 'UNDER_16'
  | 'UNDER_14'
  | 'UNDER_12'
  | 'HOUSE_LEAGUE';

export type GenderCategory = 'BOYS' | 'GIRLS' | 'CO_ED';

export type SportsRosterStatus =
  | 'ACTIVE'
  | 'INJURED'
  | 'RESERVE'
  | 'SUSPENDED'
  | 'ALUMNI';

export type MedicalClearanceStatus = 'CLEARED' | 'PENDING' | 'RESTRICTED';

export type ParentalConsentStatus = 'GRANTED' | 'PENDING' | 'DENIED';

export interface SportsTeam {
  id: string;
  organizationId: string;
  campusId: string;
  sportType: SportType;
  teamName: string;
  division: SportsDivision;
  genderCategory: GenderCategory;
  headCoachId: string;
  headCoachName: string;
  assistantCoachName?: string;
  captainStudentIds: string[];
  captainNames?: string[];
  season: 'FALL' | 'WINTER' | 'SPRING' | 'ANNUAL';
  academicYear: string;
  practiceSchedule: {
    days: string[];
    time: string;
    facility: string;
  };
  maxRosterSize: number;
  rosterCount: number;
  wins: number;
  losses: number;
  draws: number;
  status: 'ACTIVE' | 'OFF_SEASON' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

export interface SportsRosterMember {
  id: string;
  organizationId: string;
  campusId: string;
  teamId: string;
  teamName: string;
  sportType: SportType;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  jerseyNumber: number;
  position: string;
  medicalClearanceStatus: MedicalClearanceStatus; // Integrated with Health 17B
  medicalNotes?: string;
  parentalConsentStatus: ParentalConsentStatus;
  status: SportsRosterStatus;
  matchesPlayed: number;
  joinedDate: string;
}

export type FixtureVenueType = 'HOME' | 'AWAY' | 'NEUTRAL';
export type FixtureResult = 'WIN' | 'LOSS' | 'DRAW' | 'UPCOMING' | 'POSTPONED' | 'CANCELLED';

export interface SportsFixture {
  id: string;
  organizationId: string;
  campusId: string;
  teamId: string;
  teamName: string;
  opponent: string;
  fixtureType: 'LEAGUE' | 'FRIENDLY' | 'TOURNAMENT_QUARTER' | 'TOURNAMENT_SEMI' | 'TOURNAMENT_FINAL' | 'INTER_HOUSE';
  venueType: FixtureVenueType;
  venue: string;
  dateTime: string;
  scoreHome?: number;
  scoreAway?: number;
  result: FixtureResult;
  matchReport?: string;
  momPlayerStudentId?: string;
  momPlayerName?: string;
}

export type StudentLifeEventType =
  | 'INTER_HOUSE'
  | 'SPORTS_MEET'
  | 'CLUB_FESTIVAL'
  | 'CULTURAL_NIGHT'
  | 'GUEST_LECTURE'
  | 'WORKSHOP'
  | 'FIELD_TRIP'
  | 'TOURNAMENT'
  | 'CEREMONY'
  | 'CHARITY_DRIVE';

export type EventStatus =
  | 'SCHEDULED'
  | 'REGISTRATION_OPEN'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface StudentLifeEvent {
  id: string;
  organizationId: string;
  campusId: string;
  eventCode: string;
  eventName: string;
  type: StudentLifeEventType;
  description: string;
  startDateTime: string;
  endDateTime: string;
  location: string;
  organizerType: 'HOUSE' | 'CLUB' | 'SPORTS_DEPT' | 'SCHOOL_ADMIN' | 'STUDENT_COUNCIL';
  organizerId?: string;
  organizerName: string;
  targetAudience: 'ALL_SCHOOL' | 'SPECIFIC_GRADES' | 'CLUB_MEMBERS' | 'HOUSE_MEMBERS';
  allowedGrades?: string[];
  capacity: number;
  registeredCount: number;
  attendedCount: number;
  registrationRequired: boolean;
  registrationDeadline?: string;
  facultyLeadId: string;
  facultyLeadName: string;
  status: EventStatus;
  bannerColor?: string;
  createdAt: string;
  updatedAt: string;
}

export type EventRegistrationStatus =
  | 'REGISTERED'
  | 'WAITLISTED'
  | 'CANCELLED'
  | 'ATTENDED'
  | 'ABSENT';

export interface EventRegistration {
  id: string;
  organizationId: string;
  campusId: string;
  eventId: string;
  eventName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  registrationDate: string;
  status: EventRegistrationStatus;
  checkInTimestamp?: string;
  checkInMethod?: 'QR_SCAN' | 'MANUAL_ROSTER';
  feedbackRating?: number; // 1-5
  notes?: string;
}

export type AchievementCategory =
  | 'SPORTS'
  | 'ARTS'
  | 'LEADERSHIP'
  | 'STEM'
  | 'COMMUNITY_SERVICE'
  | 'HOUSE_HONOR'
  | 'CLUB_EXCELLENCE';

export type AwardLevel =
  | 'SCHOOL'
  | 'INTER_SCHOOL'
  | 'REGIONAL'
  | 'NATIONAL'
  | 'INTERNATIONAL';

export interface StudentAchievement {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  academicYear: string;
  title: string;
  category: AchievementCategory;
  awardLevel: AwardLevel;
  dateAwarded: string;
  awardingBody: string;
  description: string;
  certificateReferenceId?: string; // Links to StudentCertificate in 17C or external
  pointsContributedToHouse: number;
  houseId?: string;
  createdAt: string;
}

export type ServiceVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface CommunityServiceRecord {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  activityTitle: string;
  organizationServed: string;
  hours: number;
  date: string;
  supervisorName: string;
  supervisorContact: string;
  description: string;
  learningOutcomes: string;
  verificationStatus: ServiceVerificationStatus;
  verifiedByUserId?: string;
  verifiedByUserName?: string;
  verifiedAt?: string;
  verificationRemarks?: string;
  createdAt: string;
}

export interface StudentLifePortfolio {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  gradeLevel: string;
  classSectionName: string;
  academicYear: string;
  houseMembership?: HouseMembership;
  clubMemberships: ClubMembership[];
  sportsRoster: SportsRosterMember[];
  eventsAttended: EventRegistration[];
  achievements: StudentAchievement[];
  communityServiceHours: {
    totalVerifiedHours: number;
    totalPendingHours: number;
    graduationRequirementTarget: number; // e.g. 40 hours
    records: CommunityServiceRecord[];
  };
  leadershipPositions: {
    title: string;
    domain: 'HOUSE' | 'CLUB' | 'SPORTS' | 'COUNCIL';
    year: string;
  }[];
}

export interface StudentLifeAnalytics {
  totalHouses: number;
  totalClubs: number;
  totalSportsTeams: number;
  totalEventsThisTerm: number;
  houseLeaderboard: {
    houseId: string;
    houseName: string;
    code: string;
    color: string;
    totalPoints: number;
    rank: number;
    memberCount: number;
  }[];
  clubParticipationRate: number; // percentage e.g. 78%
  sportsParticipationRate: number; // percentage e.g. 62%
  totalCommunityServiceHours: number;
  inactiveStudentsCount: number; // students with 0 club/sport/activity engagement
  popularClubs: {
    clubName: string;
    category: ClubCategory;
    memberCount: number;
    maxCapacity: number;
  }[];
  upcomingFixtures: SportsFixture[];
  upcomingEvents: StudentLifeEvent[];
}

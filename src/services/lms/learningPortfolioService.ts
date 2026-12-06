/**
 * The Great Garden School OS - Student Learning Portfolio Service
 * Phase 20B: Authentic Evidence Timelines, Competency Badges & Reflective Portfolios.
 */

import {
  StudentLearningPortfolio,
  PortfolioGoal,
  CompetencyBadge,
  TeacherEndorsement,
} from '../../types/learningOutcomes';
import { competencyEvidenceService } from './competencyEvidenceService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_PORTFOLIOS = 'tgg_lms_student_portfolios';

interface StoredPortfolioMetadata {
  studentId: string;
  studentName: string;
  gradeName: string;
  sectionName: string;
  bio?: string;
  goals: PortfolioGoal[];
  badges: CompetencyBadge[];
  endorsements: TeacherEndorsement[];
}

const SEED_PORTFOLIO_META: Record<string, StoredPortfolioMetadata> = {
  'usr-student-alex': {
    studentId: 'usr-student-alex',
    studentName: 'Alex Morgan',
    gradeName: 'Grade 8',
    sectionName: 'Section A',
    bio: 'Aspiring biotechnologist fascinated by renewable bio-fuels and empirical biochemistry laboratory methods.',
    goals: [
      {
        id: 'g-01',
        outcomeId: 'lo-sci-001',
        outcomeCode: 'SCI-8-LO-01',
        goalText: 'Master enzymatic reaction pathways and accurately identify cellular respiration rates in diverse yeasts.',
        targetDate: '2026-02-15',
        achieved: true,
        achievedDate: '2026-01-18',
      },
      {
        id: 'g-02',
        outcomeId: 'lo-math-001',
        outcomeCode: 'MATH-8-LO-01',
        goalText: 'Formulate multi-variable linear break-even systems for community solar arrays.',
        targetDate: '2026-03-01',
        achieved: true,
        achievedDate: '2026-01-20',
      },
      {
        id: 'g-03',
        outcomeId: 'lo-dig-001',
        outcomeCode: 'CS-8-LO-01',
        goalText: 'Build an automated Arduino temperature data-logger for biology fermentation chambers.',
        targetDate: '2026-03-25',
        achieved: false,
      },
    ],
    badges: [
      {
        id: 'bdg-01',
        title: 'Master of Empirical Inquiry',
        description: 'Demonstrated outstanding variable isolation and repeatable lab measurement precision.',
        domain: 'PRACTICAL_SKILL',
        earnedDate: '2026-01-18',
        iconName: 'FlaskConical',
      },
      {
        id: 'bdg-02',
        title: 'Mathematical Modeler',
        description: 'Constructed real-world parametric linear equation systems with zero calculation flaws.',
        domain: 'PROBLEM_SOLVING',
        earnedDate: '2026-01-20',
        iconName: 'Calculator',
      },
    ],
    endorsements: [
      {
        id: 'end-01',
        teacherId: 'usr-teacher-sarah',
        teacherName: 'Sarah Jenkins (STEM Lead)',
        comment:
          'Alex has shown exemplary curiosity and academic integrity during laboratory investigations. Highly organized notes and methodical technique.',
        date: '2026-01-19',
        outcomeId: 'lo-sci-002',
      },
    ],
  },
};

class LearningPortfolioService {
  private portfolios: Record<string, StoredPortfolioMetadata> = { ...SEED_PORTFOLIO_META };
  private initialized = false;

  private getStorage(): Record<string, StoredPortfolioMetadata> {
    if (this.initialized) return this.portfolios;
    this.initialized = true;
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_PORTFOLIOS);
        if (data) {
          this.portfolios = JSON.parse(data);
        } else {
          localStorage.setItem(STORAGE_KEY_PORTFOLIOS, JSON.stringify(this.portfolios));
        }
      }
    } catch {
      // Memory fallback
    }
    return this.portfolios;
  }

  private setStorage(data: Record<string, StoredPortfolioMetadata>): void {
    this.portfolios = data;
    this.initialized = true;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_PORTFOLIOS, JSON.stringify(data));
      }
    } catch {
      // Memory fallback
    }
  }

  public getPortfolioForStudent(
    studentId: string,
    orgId: string,
    campusId: string
  ): StudentLearningPortfolio {
    const allMeta = this.getStorage();
    const meta = allMeta[studentId] || {
      studentId,
      studentName: 'Student Learner',
      gradeName: 'Grade 8',
      sectionName: 'Section A',
      bio: 'Enthusiastic middle school learner exploring STEM, humanities, and arts competencies.',
      goals: [],
      badges: [],
      endorsements: [],
    };

    const evidenceTimeline = competencyEvidenceService.getAllEvidence(orgId, campusId, {
      studentId,
    });

    return {
      studentId: meta.studentId,
      studentName: meta.studentName,
      gradeName: meta.gradeName,
      sectionName: meta.sectionName,
      bio: meta.bio,
      goals: meta.goals,
      badges: meta.badges,
      endorsements: meta.endorsements,
      evidenceTimeline,
    };
  }

  public addPortfolioGoal(
    studentId: string,
    goal: Omit<PortfolioGoal, 'id' | 'achieved'>,
    _session: UserSession
  ): PortfolioGoal {
    const allMeta = this.getStorage();
    if (!allMeta[studentId]) {
      allMeta[studentId] = {
        studentId,
        studentName: 'Student Learner',
        gradeName: 'Grade 8',
        sectionName: 'Section A',
        goals: [],
        badges: [],
        endorsements: [],
      };
    }

    const newGoal: PortfolioGoal = {
      ...goal,
      id: `g-${Date.now()}`,
      achieved: false,
    };

    allMeta[studentId].goals.push(newGoal);
    this.setStorage(allMeta);
    return newGoal;
  }

  public toggleGoalAchievement(studentId: string, goalId: string): void {
    const allMeta = this.getStorage();
    if (!allMeta[studentId]) return;

    const goal = allMeta[studentId].goals.find((g) => g.id === goalId);
    if (goal) {
      goal.achieved = !goal.achieved;
      goal.achievedDate = goal.achieved ? new Date().toISOString().split('T')[0] : undefined;
      this.setStorage(allMeta);
    }
  }

  public addTeacherEndorsement(
    studentId: string,
    endorsement: Omit<TeacherEndorsement, 'id' | 'date'>,
    _session: UserSession
  ): TeacherEndorsement {
    const allMeta = this.getStorage();
    if (!allMeta[studentId]) {
      allMeta[studentId] = {
        studentId,
        studentName: 'Student Learner',
        gradeName: 'Grade 8',
        sectionName: 'Section A',
        goals: [],
        badges: [],
        endorsements: [],
      };
    }

    const newEndorsement: TeacherEndorsement = {
      ...endorsement,
      id: `end-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
    };

    allMeta[studentId].endorsements.unshift(newEndorsement);
    this.setStorage(allMeta);
    return newEndorsement;
  }

  public awardBadge(
    studentId: string,
    badge: Omit<CompetencyBadge, 'id' | 'earnedDate'>
  ): CompetencyBadge {
    const allMeta = this.getStorage();
    if (!allMeta[studentId]) {
      allMeta[studentId] = {
        studentId,
        studentName: 'Student Learner',
        gradeName: 'Grade 8',
        sectionName: 'Section A',
        goals: [],
        badges: [],
        endorsements: [],
      };
    }

    const newBadge: CompetencyBadge = {
      ...badge,
      id: `bdg-${Date.now()}`,
      earnedDate: new Date().toISOString().split('T')[0],
    };

    allMeta[studentId].badges.push(newBadge);
    this.setStorage(allMeta);
    return newBadge;
  }
}

export const learningPortfolioService = new LearningPortfolioService();

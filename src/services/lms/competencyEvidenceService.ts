/**
 * The Great Garden School OS - Competency & Formative Evidence Service
 * Phase 20B: Authentic Work Samples, Pedagogical Observations & Self-Reflection Portfolios.
 */

import {
  CompetencyEvidence,
  EvidenceStatus,
  EvidenceType,
  MasteryScale,
  StudentSelfReflection,
} from '../../types/learningOutcomes';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_EVIDENCE = 'tgg_lms_competency_evidence';

function generateEvidenceNumber(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `TGG-EVD-${year}-${randomSuffix}`;
}

const SEED_EVIDENCES: CompetencyEvidence[] = [
  {
    id: 'evd-2026-001',
    evidenceNumber: 'TGG-EVD-2026-301001',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    studentId: 'usr-student-alex',
    studentName: 'Alex Morgan',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    subjectId: 'sub-science-08',
    subjectName: 'Integrated Sciences',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    courseId: 'crs-sci-801',
    lessonId: 'les-respiration-01',
    activityId: 'act-respiration-lab',
    activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
    outcomeIds: ['lo-sci-001', 'lo-sci-002'],
    title: 'Cellular Respiration Microscopic Smear & Fermentation Graph',
    description:
      'Empirical investigation measuring CO2 displacement and cell density under differing glucose concentrations.',
    observationNotes:
      'Alex demonstrated meticulous lab safety, accurately measured syringe gas volume in 60-second intervals, and identified cellular budding under the compound microscope.',
    evidenceType: 'WORK_SAMPLE',
    attachments: [
      {
        id: 'att-01',
        fileName: 'yeast_respiration_rate_graph.png',
        fileType: 'image/png',
        fileSize: '1.4 MB',
        url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=600&q=80',
      },
      {
        id: 'att-02',
        fileName: 'alex_lab_journal_entry.pdf',
        fileType: 'application/pdf',
        fileSize: '3.2 MB',
        url: '#',
      },
    ],
    masteryDemonstrated: 'PROFICIENT',
    teacherFeedback:
      'Outstanding laboratory technique, Alex. Your mathematical conversion of displacement volume into rate per minute was exemplary.',
    studentReflection: {
      submittedAt: '2026-01-18T16:00:00Z',
      reflectionText:
        'I felt confident setting up the temperature control water bath. I was confused at first why the cold tube had almost zero bubbling, but comparing with the warm trial made the enzyme activation concept click!',
      confidenceRating: 4,
      questionsRaised: 'Would adding salt slow down the fermentation as much as dropping the temperature?',
    },
    dateObserved: '2026-01-18T14:00:00Z',
    status: 'VERIFIED',
    moderationComment: 'Verified against Grade 8 STEM benchmarks. Excellent demonstration of independent variable isolation.',
    moderatedBy: 'Dr. Evelyn Reed',
    moderatedAt: '2026-01-19T10:30:00Z',
    createdAt: '2026-01-18T14:30:00Z',
    updatedAt: '2026-01-19T10:30:00Z',
  },
  {
    id: 'evd-2026-002',
    evidenceNumber: 'TGG-EVD-2026-301002',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    studentId: 'usr-student-alex',
    studentName: 'Alex Morgan',
    teacherId: 'usr-teacher-math',
    teacherName: 'Arthur Pendelton',
    subjectId: 'sub-math-08',
    subjectName: 'Mathematics',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    courseId: 'crs-math-801',
    lessonId: 'les-linear-01',
    activityId: 'act-math-model-01',
    activityTitle: 'Solar Panel Cost Efficiency Modeling',
    outcomeIds: ['lo-math-001'],
    title: 'Linear Algebraic Break-Even Cost Function Analysis',
    description: 'System of equations modeling energy payback periods for rooftop photovoltaic installations.',
    observationNotes:
      'Alex constructed the linear model f(t) = 12000 - 180t correctly, solved for intersection points, and explained payback intervals.',
    evidenceType: 'PROJECT',
    attachments: [
      {
        id: 'att-03',
        fileName: 'solar_breakeven_desmos_calc.png',
        fileType: 'image/png',
        fileSize: '820 KB',
        url: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=600&q=80',
      },
    ],
    masteryDemonstrated: 'ADVANCED',
    teacherFeedback:
      'Exceptional mathematical reasoning. Your inclusion of variable utility rate adjustments demonstrates mastery beyond standard curriculum requirements.',
    studentReflection: {
      submittedAt: '2026-01-20T17:00:00Z',
      reflectionText:
        'Solving the system by substitution was quick, but graphing it helped me realize the slope represents monthly utility savings.',
      confidenceRating: 5,
    },
    dateObserved: '2026-01-20T11:00:00Z',
    status: 'VERIFIED',
    createdAt: '2026-01-20T11:30:00Z',
    updatedAt: '2026-01-20T17:00:00Z',
  },
  {
    id: 'evd-2026-003',
    evidenceNumber: 'TGG-EVD-2026-301003',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    studentId: 'usr-student-maya',
    studentName: 'Maya Lin',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    subjectId: 'sub-science-08',
    subjectName: 'Integrated Sciences',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    courseId: 'crs-sci-801',
    lessonId: 'les-respiration-01',
    activityId: 'act-respiration-lab',
    activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
    outcomeIds: ['lo-sci-001', 'lo-sci-002'],
    title: 'Spectrophotometric Density & Kinetic Reaction Curve',
    description: 'Comprehensive research paper incorporating triplicate trials and optical density metrics.',
    observationNotes:
      'Maya spearheaded the calibration of optical density measuring devices and assisted peers with experimental error calculations.',
    evidenceType: 'WORK_SAMPLE',
    attachments: [
      {
        id: 'att-04',
        fileName: 'maya_spectro_kinetics.pdf',
        fileType: 'application/pdf',
        fileSize: '4.8 MB',
        url: '#',
      },
    ],
    masteryDemonstrated: 'ADVANCED',
    teacherFeedback:
      'Exemplary empirical investigation. The standard deviation error bars are presented with academic precision.',
    studentReflection: {
      submittedAt: '2026-01-18T18:00:00Z',
      reflectionText:
        'I really enjoyed designing the error analysis section. Running triplicate trials was time-consuming but proved our results were statistically sound.',
      confidenceRating: 5,
    },
    dateObserved: '2026-01-18T15:00:00Z',
    status: 'VERIFIED',
    moderationComment: 'Mastery confirmed at Advanced tier.',
    moderatedBy: 'Dr. Evelyn Reed',
    moderatedAt: '2026-01-19T11:00:00Z',
    createdAt: '2026-01-18T15:15:00Z',
    updatedAt: '2026-01-19T11:00:00Z',
  },
  {
    id: 'evd-2026-004',
    evidenceNumber: 'TGG-EVD-2026-301004',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    studentId: 'usr-student-jordan',
    studentName: 'Jordan Patel',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    subjectId: 'sub-science-08',
    subjectName: 'Integrated Sciences',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    courseId: 'crs-sci-801',
    lessonId: 'les-respiration-01',
    activityId: 'act-respiration-lab',
    activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
    outcomeIds: ['lo-sci-001', 'lo-sci-002'],
    title: 'Controlled Respiration Observation Log',
    description: 'Manual gas displacement measurements and qualitative color changes.',
    observationNotes:
      'Jordan needed initial guidance with water displacement leveling, but succeeded in recording reliable displacement milestones.',
    evidenceType: 'OBSERVATION',
    attachments: [],
    masteryDemonstrated: 'DEVELOPING',
    teacherFeedback:
      'Good effort on the observation chart, Jordan. For our next lab, be sure to note exact measurement timestamps at one-minute marks.',
    studentReflection: {
      submittedAt: '2026-01-19T10:00:00Z',
      reflectionText:
        'I had trouble keeping the tube steady without bubbles leaking, but Mrs. Jenkins helped me clamp it down properly.',
      confidenceRating: 3,
    },
    dateObserved: '2026-01-18T14:45:00Z',
    status: 'PENDING_REVIEW',
    createdAt: '2026-01-18T15:00:00Z',
    updatedAt: '2026-01-19T10:00:00Z',
  },
];

class CompetencyEvidenceService {
  private evidenceList: CompetencyEvidence[] = [...SEED_EVIDENCES];
  private initialized = false;

  private ensureLoaded(): void {
    if (this.initialized) return;
    this.initialized = true;
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_EVIDENCE);
        if (data) {
          this.evidenceList = JSON.parse(data);
        } else {
          localStorage.setItem(STORAGE_KEY_EVIDENCE, JSON.stringify(this.evidenceList));
        }
      }
    } catch {
      // Memory fallback
    }
  }

  private saveEvidence(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_EVIDENCE, JSON.stringify(this.evidenceList));
      }
    } catch {
      // Memory fallback
    }
  }

  public getAllEvidence(
    orgId: string,
    campusId?: string,
    filter?: {
      studentId?: string;
      teacherId?: string;
      subjectId?: string;
      gradeId?: string;
      outcomeId?: string;
      status?: EvidenceStatus;
      evidenceType?: EvidenceType;
      search?: string;
    }
  ): CompetencyEvidence[] {
    this.ensureLoaded();
    return this.evidenceList.filter((item) => {
      if (item.organizationId !== orgId) return false;
      if (campusId && item.campusId !== campusId) return false;
      if (filter?.studentId && item.studentId !== filter.studentId) return false;
      if (filter?.teacherId && item.teacherId !== filter.teacherId) return false;
      if (filter?.subjectId && item.subjectId !== filter.subjectId) return false;
      if (filter?.gradeId && item.gradeId !== filter.gradeId) return false;
      if (filter?.outcomeId && !item.outcomeIds.includes(filter.outcomeId)) return false;
      if (filter?.status && item.status !== filter.status) return false;
      if (filter?.evidenceType && item.evidenceType !== filter.evidenceType) return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.studentName.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.observationNotes.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }

  public getEvidenceById(id: string): CompetencyEvidence | undefined {
    this.ensureLoaded();
    return this.evidenceList.find((e) => e.id === id);
  }

  public createEvidence(
    data: Omit<CompetencyEvidence, 'id' | 'evidenceNumber' | 'createdAt' | 'updatedAt'>,
    session: UserSession
  ): CompetencyEvidence {
    this.ensureLoaded();
    const now = new Date().toISOString();
    const newEvidence: CompetencyEvidence = {
      ...data,
      id: `evd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      evidenceNumber: generateEvidenceNumber(),
      createdAt: now,
      updatedAt: now,
    };
    this.evidenceList.unshift(newEvidence);
    this.saveEvidence();
    return newEvidence;
  }

  public updateEvidence(
    id: string,
    updates: Partial<CompetencyEvidence>,
    session: UserSession
  ): CompetencyEvidence {
    this.ensureLoaded();
    const index = this.evidenceList.findIndex((e) => e.id === id);
    if (index === -1) {
      throw new Error(`Evidence with id "${id}" not found.`);
    }

    const current = this.evidenceList[index];
    const updated: CompetencyEvidence = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.evidenceList[index] = updated;
    this.saveEvidence();
    return updated;
  }

  public addStudentReflection(
    id: string,
    reflection: StudentSelfReflection,
    session: UserSession
  ): CompetencyEvidence {
    return this.updateEvidence(id, { studentReflection: reflection }, session);
  }

  public addTeacherFeedback(
    id: string,
    feedback: string,
    masteryDemonstrated?: MasteryScale,
    session?: UserSession
  ): CompetencyEvidence {
    const updates: Partial<CompetencyEvidence> = { teacherFeedback: feedback };
    if (masteryDemonstrated) {
      updates.masteryDemonstrated = masteryDemonstrated;
      updates.status = 'VERIFIED';
    }
    return this.updateEvidence(id, updates, session!);
  }

  public deleteEvidence(id: string): void {
    this.ensureLoaded();
    this.evidenceList = this.evidenceList.filter((e) => e.id !== id);
    this.saveEvidence();
  }
}

export const competencyEvidenceService = new CompetencyEvidenceService();

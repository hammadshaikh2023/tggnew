/**
 * The Great Garden School OS - Rubric Template & Assessment Service
 * Phase 20B: Multi-criteria Rubric Templates, Scoring Descriptors & Formative Evaluations.
 */

import {
  RubricTemplate,
  RubricAssessment,
  RubricTemplateStatus,
  OutcomeLevel,
} from '../../types/learningOutcomes';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_TEMPLATES = 'tgg_lms_rubric_templates';
const STORAGE_KEY_ASSESSMENTS = 'tgg_lms_rubric_assessments';

function generateTemplateNumber(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `TGG-RUB-${year}-${randomSuffix}`;
}

function generateAssessmentNumber(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `TGG-RA-${year}-${randomSuffix}`;
}

const SEED_TEMPLATES: RubricTemplate[] = [
  {
    id: 'rub-sci-lab-01',
    templateNumber: 'TGG-RUB-2026-440101',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    name: 'STEM Empirical Lab Investigation Rubric',
    description:
      'Standardized multi-criteria evaluation rubric assessing empirical inquiry, hypothesis validation, data fidelity, and scientific discourse.',
    subjectId: 'sub-science-08',
    subjectName: 'Integrated Sciences',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    version: 1,
    status: 'ACTIVE',
    scoringType: 'ANALYTIC',
    maxScore: 16,
    createdBy: 'Sarah Jenkins',
    createdAt: '2026-01-14T08:00:00Z',
    updatedAt: '2026-01-14T08:00:00Z',
    criteria: [
      {
        id: 'crit-01',
        code: 'CRIT-HYP',
        title: 'Hypothesis Formulation & Variables Control',
        description: 'Quality of the testable hypothesis and isolation of controlled vs independent variables.',
        weight: 25,
        outcomeId: 'lo-sci-002',
        levels: [
          {
            id: 'lvl-1-1',
            levelNumber: 1,
            name: 'Beginning',
            points: 1,
            description: 'Hypothesis is vague or lacks variable differentiation.',
            descriptorGuidance: 'Needs explicit independent variable definition.',
          },
          {
            id: 'lvl-1-2',
            levelNumber: 2,
            name: 'Developing',
            points: 2,
            description: 'Variables identified but control mechanism is incomplete.',
            descriptorGuidance: 'Identify baseline controls.',
          },
          {
            id: 'lvl-1-3',
            levelNumber: 3,
            name: 'Proficient',
            points: 3,
            description: 'Well-stated testable hypothesis with clear independent and control variables.',
            descriptorGuidance: 'Clear empirical controls present.',
          },
          {
            id: 'lvl-1-4',
            levelNumber: 4,
            name: 'Exemplary',
            points: 4,
            description: 'Sophisticated hypothesis with rigorous mathematical variable isolation and risk controls.',
            descriptorGuidance: 'Exceeds benchmark standards.',
          },
        ],
      },
      {
        id: 'crit-02',
        code: 'CRIT-DATA',
        title: 'Data Collection & Quantitative Precision',
        description: 'Systematic measurement recording, significant digits, and error estimation.',
        weight: 25,
        outcomeId: 'lo-sci-002',
        levels: [
          {
            id: 'lvl-2-1',
            levelNumber: 1,
            name: 'Beginning',
            points: 1,
            description: 'Raw data is disorganized or missing units.',
            descriptorGuidance: 'Tabulate data with units.',
          },
          {
            id: 'lvl-2-2',
            levelNumber: 2,
            name: 'Developing',
            points: 2,
            description: 'Data tabulated with partial units and erratic measurements.',
            descriptorGuidance: 'Maintain consistent measurement intervals.',
          },
          {
            id: 'lvl-2-3',
            levelNumber: 3,
            name: 'Proficient',
            points: 3,
            description: 'Structured data table with consistent SI units and repeatable observations.',
            descriptorGuidance: 'Strong empirical reliability.',
          },
          {
            id: 'lvl-2-4',
            levelNumber: 4,
            name: 'Exemplary',
            points: 4,
            description: 'Flawless quantitative tables with uncertainty bars and variance analysis.',
            descriptorGuidance: 'Exceptional scientific precision.',
          },
        ],
      },
      {
        id: 'crit-03',
        code: 'CRIT-ANALYSIS',
        title: 'Data Interpretation & Bioenergetics Reasoning',
        description: 'Analytical synthesis linking experimental evidence to cellular bioenergetics models.',
        weight: 25,
        outcomeId: 'lo-sci-001',
        levels: [
          {
            id: 'lvl-3-1',
            levelNumber: 1,
            name: 'Beginning',
            points: 1,
            description: 'Restates data without scientific explanation.',
            descriptorGuidance: 'Link observations to respiration concepts.',
          },
          {
            id: 'lvl-3-2',
            levelNumber: 2,
            name: 'Developing',
            points: 2,
            description: 'Describes trends but offers limited biochemical rationale.',
            descriptorGuidance: 'Explain metabolic pathways.',
          },
          {
            id: 'lvl-3-3',
            levelNumber: 3,
            name: 'Proficient',
            points: 3,
            description: 'Accurately explains outcomes using ATP yield and cellular respiration principles.',
            descriptorGuidance: 'Solid scientific comprehension.',
          },
          {
            id: 'lvl-3-4',
            levelNumber: 4,
            name: 'Exemplary',
            points: 4,
            description: 'Insightful cross-disciplinary explanation connecting thermodynamics and cellular kinetics.',
            descriptorGuidance: 'Demonstrates deep mastery.',
          },
        ],
      },
      {
        id: 'crit-04',
        code: 'CRIT-EVAL',
        title: 'Reflection & Methodological Limitations',
        description: 'Critical critique of procedural error and constructive revision strategies.',
        weight: 25,
        outcomeId: 'lo-sci-002',
        levels: [
          {
            id: 'lvl-4-1',
            levelNumber: 1,
            name: 'Beginning',
            points: 1,
            description: 'No identification of experimental limitations.',
            descriptorGuidance: 'Identify at least one source of error.',
          },
          {
            id: 'lvl-4-2',
            levelNumber: 2,
            name: 'Developing',
            points: 2,
            description: 'Mentions generic errors without explaining impact.',
            descriptorGuidance: 'Explain how errors influenced data.',
          },
          {
            id: 'lvl-4-3',
            levelNumber: 3,
            name: 'Proficient',
            points: 3,
            description: 'Pinpoints specific procedural systematic errors and proposes viable improvements.',
            descriptorGuidance: 'Constructive methodological critique.',
          },
          {
            id: 'lvl-4-4',
            levelNumber: 4,
            name: 'Exemplary',
            points: 4,
            description: 'Exhaustive sensitivity evaluation with redesigned protocol specifications.',
            descriptorGuidance: 'Published-level investigative rigor.',
          },
        ],
      },
    ],
  },
  {
    id: 'rub-math-model-01',
    templateNumber: 'TGG-RUB-2026-440102',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    name: 'Mathematical Problem Solving & Modeling Rubric',
    description: 'Analytical rubric assessing mathematical reasoning, equation solving, and communicative clarity.',
    subjectId: 'sub-math-08',
    subjectName: 'Mathematics',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    version: 1,
    status: 'ACTIVE',
    scoringType: 'ANALYTIC',
    maxScore: 12,
    createdBy: 'Arthur Pendelton',
    createdAt: '2026-01-15T09:30:00Z',
    updatedAt: '2026-01-15T09:30:00Z',
    criteria: [
      {
        id: 'crit-m01',
        code: 'CRIT-MATH-REP',
        title: 'Model Formulation & Representation',
        description: 'Translating narrative conditions into algebraic equations.',
        weight: 33.3,
        outcomeId: 'lo-math-001',
        levels: [
          { id: 'lvl-m1-1', levelNumber: 1, name: 'Beginning', points: 1, description: 'Incorrect equation structure.', descriptorGuidance: 'Define variables.' },
          { id: 'lvl-m1-2', levelNumber: 2, name: 'Developing', points: 2, description: 'Partial equation setup with sign errors.', descriptorGuidance: 'Check constants.' },
          { id: 'lvl-m1-3', levelNumber: 3, name: 'Proficient', points: 3, description: 'Correct algebraic model reflecting scenario parameters.', descriptorGuidance: 'Complete model.' },
          { id: 'lvl-m1-4', levelNumber: 4, name: 'Exemplary', points: 4, description: 'Generalizes model with parametric flexibility.', descriptorGuidance: 'General formula.' },
        ],
      },
      {
        id: 'crit-m02',
        code: 'CRIT-MATH-CALC',
        title: 'Computational Precision & Step Logic',
        description: 'Sequential algebraic manipulations with zero arithmetic slips.',
        weight: 33.3,
        outcomeId: 'lo-math-001',
        levels: [
          { id: 'lvl-m2-1', levelNumber: 1, name: 'Beginning', points: 1, description: 'Multiple calculation breakdowns.', descriptorGuidance: 'Review basics.' },
          { id: 'lvl-m2-2', levelNumber: 2, name: 'Developing', points: 2, description: 'Minor arithmetic fault, correct methodology.', descriptorGuidance: 'Verify arithmetic.' },
          { id: 'lvl-m2-3', levelNumber: 3, name: 'Proficient', points: 3, description: 'Precise algebraic computation throughout.', descriptorGuidance: 'Accurate.' },
          { id: 'lvl-m2-4', levelNumber: 4, name: 'Exemplary', points: 4, description: 'Multiple verification methods applied.', descriptorGuidance: 'Dual verification.' },
        ],
      },
      {
        id: 'crit-m03',
        code: 'CRIT-MATH-COMM',
        title: 'Mathematical Reasoning & Justification',
        description: 'Explaining the contextual meaning of solutions and constraints.',
        weight: 33.4,
        outcomeId: 'lo-math-001',
        levels: [
          { id: 'lvl-m3-1', levelNumber: 1, name: 'Beginning', points: 1, description: 'Numbers given with no interpretation.', descriptorGuidance: 'Provide explanation.' },
          { id: 'lvl-m3-2', levelNumber: 2, name: 'Developing', points: 2, description: 'Brief explanation with missing units.', descriptorGuidance: 'Specify units.' },
          { id: 'lvl-m3-3', levelNumber: 3, name: 'Proficient', points: 3, description: 'Clear narrative explaining real-world meaning of final values.', descriptorGuidance: 'Contextual clarity.' },
          { id: 'lvl-m3-4', levelNumber: 4, name: 'Exemplary', points: 4, description: 'Rigorous mathematical argumentation exploring boundary limits.', descriptorGuidance: 'Boundary exploration.' },
        ],
      },
    ],
  },
];

const SEED_ASSESSMENTS: RubricAssessment[] = [
  {
    id: 'ra-2026-001',
    assessmentNumber: 'TGG-RA-2026-901001',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    templateId: 'rub-sci-lab-01',
    templateName: 'STEM Empirical Lab Investigation Rubric',
    studentId: 'usr-student-alex',
    studentName: 'Alex Morgan',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    courseId: 'crs-sci-801',
    lessonId: 'les-respiration-01',
    activityId: 'act-respiration-lab',
    activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
    criteriaScores: [
      {
        criterionId: 'crit-01',
        criterionTitle: 'Hypothesis Formulation & Variables Control',
        selectedLevelId: 'lvl-1-3',
        levelName: 'Proficient',
        levelNumber: 3,
        pointsAwarded: 3,
        maxPoints: 4,
        qualitativeFeedback: 'Alex clearly isolated glucose concentration as the independent variable with water bath temperature held constant.',
      },
      {
        criterionId: 'crit-02',
        criterionTitle: 'Data Collection & Quantitative Precision',
        selectedLevelId: 'lvl-2-4',
        levelName: 'Exemplary',
        levelNumber: 4,
        pointsAwarded: 4,
        maxPoints: 4,
        qualitativeFeedback: 'Outstanding gas syringe measurement logs recorded every 60 seconds with millimeter precision.',
      },
      {
        criterionId: 'crit-03',
        criterionTitle: 'Data Interpretation & Bioenergetics Reasoning',
        selectedLevelId: 'lvl-3-3',
        levelName: 'Proficient',
        levelNumber: 3,
        pointsAwarded: 3,
        maxPoints: 4,
        qualitativeFeedback: 'Thorough explanation of anaerobic glycolysis kinetics and CO2 production volume.',
      },
      {
        criterionId: 'crit-04',
        criterionTitle: 'Reflection & Methodological Limitations',
        selectedLevelId: 'lvl-4-3',
        levelName: 'Proficient',
        levelNumber: 3,
        pointsAwarded: 3,
        maxPoints: 4,
        qualitativeFeedback: 'Thoughtfully noted thermal heat loss in the uninsulated test tubes as a minor error source.',
      },
    ],
    totalScore: 13,
    maxScore: 16,
    percentageScore: 81.25,
    masteryLevel: 'PROFICIENT',
    overallFeedback: 'Excellent experimental execution, Alex. Your quantitative data precision is commendable. Continue expanding your written biochemical explanations.',
    nextSteps: 'Compare aerobic respiration with yeast fermentation pathways in your next investigation.',
    dateAssessed: '2026-01-18T14:30:00Z',
    status: 'PUBLISHED',
    moderatorNotes: 'Moderated and approved by Department Coordinator.',
    moderatedBy: 'Dr. Evelyn Reed',
    moderatedAt: '2026-01-19T10:00:00Z',
    createdAt: '2026-01-18T14:30:00Z',
    updatedAt: '2026-01-19T10:00:00Z',
  },
  {
    id: 'ra-2026-002',
    assessmentNumber: 'TGG-RA-2026-901002',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    templateId: 'rub-sci-lab-01',
    templateName: 'STEM Empirical Lab Investigation Rubric',
    studentId: 'usr-student-maya',
    studentName: 'Maya Lin',
    teacherId: 'usr-teacher-sarah',
    teacherName: 'Sarah Jenkins',
    courseId: 'crs-sci-801',
    lessonId: 'les-respiration-01',
    activityId: 'act-respiration-lab',
    activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
    criteriaScores: [
      {
        criterionId: 'crit-01',
        criterionTitle: 'Hypothesis Formulation & Variables Control',
        selectedLevelId: 'lvl-1-4',
        levelName: 'Exemplary',
        levelNumber: 4,
        pointsAwarded: 4,
        maxPoints: 4,
        qualitativeFeedback: 'Brilliant conceptual hypothesis with thorough control matrix.',
      },
      {
        criterionId: 'crit-02',
        criterionTitle: 'Data Collection & Quantitative Precision',
        selectedLevelId: 'lvl-2-4',
        levelName: 'Exemplary',
        levelNumber: 4,
        pointsAwarded: 4,
        maxPoints: 4,
        qualitativeFeedback: 'Recorded triplicate trials with standard deviation error calculations.',
      },
      {
        criterionId: 'crit-03',
        criterionTitle: 'Data Interpretation & Bioenergetics Reasoning',
        selectedLevelId: 'lvl-3-4',
        levelName: 'Exemplary',
        levelNumber: 4,
        pointsAwarded: 4,
        maxPoints: 4,
        qualitativeFeedback: 'Exceptional depth of cellular bioenergetics synthesis.',
      },
      {
        criterionId: 'crit-04',
        criterionTitle: 'Reflection & Methodological Limitations',
        selectedLevelId: 'lvl-4-4',
        levelName: 'Exemplary',
        levelNumber: 4,
        pointsAwarded: 4,
        maxPoints: 4,
        qualitativeFeedback: 'Proposes revised optical density spectrophotometry for future replication.',
      },
    ],
    totalScore: 16,
    maxScore: 16,
    percentageScore: 100,
    masteryLevel: 'ADVANCED',
    overallFeedback: 'Flawless investigative paper, Maya. Work represents exemplary scientific rigor and research competence.',
    nextSteps: 'Prepare submission for the regional middle school STEM symposium.',
    dateAssessed: '2026-01-18T15:15:00Z',
    status: 'PUBLISHED',
    createdAt: '2026-01-18T15:15:00Z',
    updatedAt: '2026-01-18T15:15:00Z',
  },
];

class RubricService {
  private templates: RubricTemplate[] = [...SEED_TEMPLATES];
  private assessments: RubricAssessment[] = [...SEED_ASSESSMENTS];
  private initialized = false;

  private ensureLoaded(): void {
    if (this.initialized) return;
    this.initialized = true;
    try {
      if (typeof localStorage !== 'undefined') {
        const t = localStorage.getItem(STORAGE_KEY_TEMPLATES);
        if (t) {
          this.templates = JSON.parse(t);
        } else {
          localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(this.templates));
        }
        const a = localStorage.getItem(STORAGE_KEY_ASSESSMENTS);
        if (a) {
          this.assessments = JSON.parse(a);
        } else {
          localStorage.setItem(STORAGE_KEY_ASSESSMENTS, JSON.stringify(this.assessments));
        }
      }
    } catch {
      // Memory fallback
    }
  }

  private saveTemplates(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_TEMPLATES, JSON.stringify(this.templates));
      }
    } catch {
      // Memory fallback
    }
  }

  private saveAssessments(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_ASSESSMENTS, JSON.stringify(this.assessments));
      }
    } catch {
      // Memory fallback
    }
  }

  // --- Rubric Templates ---

  public getAllTemplates(
    orgId: string,
    campusId?: string,
    filter?: {
      subjectId?: string;
      gradeId?: string;
      status?: RubricTemplateStatus;
      search?: string;
    }
  ): RubricTemplate[] {
    this.ensureLoaded();
    return this.templates.filter((item) => {
      if (item.organizationId !== orgId) return false;
      if (campusId && item.campusId !== campusId) return false;
      if (filter?.subjectId && item.subjectId !== filter.subjectId) return false;
      if (filter?.gradeId && item.gradeId !== filter.gradeId) return false;
      if (filter?.status && item.status !== filter.status) return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        if (!item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }

  public getTemplateById(id: string): RubricTemplate | undefined {
    this.ensureLoaded();
    return this.templates.find((t) => t.id === id);
  }

  public createTemplate(
    data: Omit<RubricTemplate, 'id' | 'templateNumber' | 'version' | 'createdAt' | 'updatedAt'>,
    session: UserSession
  ): RubricTemplate {
    this.ensureLoaded();
    const now = new Date().toISOString();
    const newTemplate: RubricTemplate = {
      ...data,
      id: `rub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      templateNumber: generateTemplateNumber(),
      version: 1,
      status: data.status || 'ACTIVE',
      createdBy: session.fullName || session.userId,
      createdAt: now,
      updatedAt: now,
    };
    this.templates.unshift(newTemplate);
    this.saveTemplates();
    return newTemplate;
  }

  public updateTemplate(
    id: string,
    updates: Partial<RubricTemplate>,
    session: UserSession
  ): RubricTemplate {
    this.ensureLoaded();
    const index = this.templates.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error(`RubricTemplate with id "${id}" not found.`);
    }

    const current = this.templates[index];
    const now = new Date().toISOString();
    const updated: RubricTemplate = {
      ...current,
      ...updates,
      version: updates.criteria ? current.version + 1 : current.version,
      updatedAt: now,
    };

    this.templates[index] = updated;
    this.saveTemplates();
    return updated;
  }

  // --- Rubric Assessments ---

  public getAllAssessments(
    orgId: string,
    campusId?: string,
    filter?: {
      studentId?: string;
      teacherId?: string;
      courseId?: string;
      activityId?: string;
    }
  ): RubricAssessment[] {
    this.ensureLoaded();
    return this.assessments.filter((a) => {
      if (a.organizationId !== orgId) return false;
      if (campusId && a.campusId !== campusId) return false;
      if (filter?.studentId && a.studentId !== filter.studentId) return false;
      if (filter?.teacherId && a.teacherId !== filter.teacherId) return false;
      if (filter?.courseId && a.courseId !== filter.courseId) return false;
      if (filter?.activityId && a.activityId !== filter.activityId) return false;
      return true;
    });
  }

  public getAssessmentById(id: string): RubricAssessment | undefined {
    this.ensureLoaded();
    return this.assessments.find((a) => a.id === id);
  }

  public createAssessment(
    data: Omit<
      RubricAssessment,
      'id' | 'assessmentNumber' | 'percentageScore' | 'masteryLevel' | 'createdAt' | 'updatedAt'
    >,
    session: UserSession
  ): RubricAssessment {
    this.ensureLoaded();
    const now = new Date().toISOString();

    const percentage = data.maxScore > 0 ? (data.totalScore / data.maxScore) * 100 : 0;
    let mastery: OutcomeLevel = 'DEVELOPING';
    if (percentage >= 90) mastery = 'ADVANCED';
    else if (percentage >= 75) mastery = 'PROFICIENT';
    else if (percentage >= 55) mastery = 'DEVELOPING';
    else mastery = 'INTRODUCTORY';

    const newAssessment: RubricAssessment = {
      ...data,
      id: `ra-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      assessmentNumber: generateAssessmentNumber(),
      percentageScore: Math.round(percentage * 10) / 10,
      masteryLevel: mastery,
      createdAt: now,
      updatedAt: now,
    };

    this.assessments.unshift(newAssessment);
    this.saveAssessments();
    return newAssessment;
  }

  public updateAssessment(
    id: string,
    updates: Partial<RubricAssessment>,
    session: UserSession
  ): RubricAssessment {
    this.ensureLoaded();
    const index = this.assessments.findIndex((a) => a.id === id);
    if (index === -1) {
      throw new Error(`RubricAssessment with id "${id}" not found.`);
    }

    const current = this.assessments[index];
    const totalScore = updates.totalScore !== undefined ? updates.totalScore : current.totalScore;
    const maxScore = updates.maxScore !== undefined ? updates.maxScore : current.maxScore;
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;

    let mastery = current.masteryLevel;
    if (percentage >= 90) mastery = 'ADVANCED';
    else if (percentage >= 75) mastery = 'PROFICIENT';
    else if (percentage >= 55) mastery = 'DEVELOPING';
    else mastery = 'INTRODUCTORY';

    const updated: RubricAssessment = {
      ...current,
      ...updates,
      percentageScore: Math.round(percentage * 10) / 10,
      masteryLevel: mastery,
      updatedAt: new Date().toISOString(),
    };

    this.assessments[index] = updated;
    this.saveAssessments();
    return updated;
  }
}

export const rubricService = new RubricService();

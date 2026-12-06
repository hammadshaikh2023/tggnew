/**
 * The Great Garden School OS - Learning Outcome Service
 * Phase 20B: Standards-based Learning Outcomes, Outcome Versioning & Pedagogical Mapping.
 */

import {
  LearningOutcome,
  OutcomeMapping,
  OutcomeDomain,
  OutcomeLevel,
  OutcomeStatus,
} from '../../types/learningOutcomes';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_OUTCOMES = 'tgg_lms_learning_outcomes';
const STORAGE_KEY_MAPPINGS = 'tgg_lms_outcome_mappings';

function generateOutcomeNumber(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `TGG-LO-${year}-${randomSuffix}`;
}

const SEED_OUTCOMES: LearningOutcome[] = [
  {
    id: 'lo-sci-001',
    outcomeNumber: 'TGG-LO-2026-100201',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    academicYearId: 'ay-2025-2026',
    subjectId: 'sub-science-08',
    subjectName: 'Integrated Sciences',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    curriculumReferenceId: 'cur-stem-core',
    code: 'SCI-8-LO-01',
    title: 'Cellular Respiration and Energy Transformation',
    description:
      'Formulate and analyze biochemical pathways of aerobic and anaerobic energy transformation in eukaryotic cells using empirical observations.',
    domain: 'UNDERSTANDING',
    level: 'PROFICIENT',
    status: 'ACTIVE',
    version: 1,
    effectiveFrom: '2026-01-10T00:00:00Z',
    effectiveTo: null,
    createdBy: 'usr-teacher-sarah',
    createdAt: '2026-01-10T08:30:00Z',
    updatedAt: '2026-01-10T08:30:00Z',
  },
  {
    id: 'lo-sci-002',
    outcomeNumber: 'TGG-LO-2026-100202',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    academicYearId: 'ay-2025-2026',
    subjectId: 'sub-science-08',
    subjectName: 'Integrated Sciences',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    curriculumReferenceId: 'cur-stem-core',
    code: 'SCI-8-LO-02',
    title: 'Controlled Experimental Laboratory Investigation',
    description:
      'Design, execute, and calibrate an empirical investigation with isolated independent variables, systematic controls, and quantitative measurement precision.',
    domain: 'PRACTICAL_SKILL',
    level: 'ADVANCED',
    status: 'ACTIVE',
    version: 2,
    effectiveFrom: '2026-01-15T00:00:00Z',
    effectiveTo: null,
    createdBy: 'usr-teacher-sarah',
    createdAt: '2026-01-12T09:00:00Z',
    updatedAt: '2026-01-15T11:20:00Z',
    versionHistory: [
      {
        version: 1,
        changedAt: '2026-01-15T11:20:00Z',
        changedBy: 'Sarah Jenkins',
        changeSummary: 'Elevated quantitative precision expectations to align with international STEM benchmarks.',
        previousTitle: 'Laboratory Investigation and Variable Testing',
        previousDescription: 'Design and execute a lab experiment testing independent variables.',
      },
    ],
  },
  {
    id: 'lo-math-001',
    outcomeNumber: 'TGG-LO-2026-100203',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    academicYearId: 'ay-2025-2026',
    subjectId: 'sub-math-08',
    subjectName: 'Mathematics',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    curriculumReferenceId: 'cur-math-standard',
    code: 'MATH-8-LO-01',
    title: 'Linear Algebraic Modelling and Multi-step Equations',
    description:
      'Solve, interpret, and visually represent multi-variable linear equations representing real-world rate of change and resource allocation scenarios.',
    domain: 'PROBLEM_SOLVING',
    level: 'PROFICIENT',
    status: 'ACTIVE',
    version: 1,
    effectiveFrom: '2026-01-10T00:00:00Z',
    effectiveTo: null,
    createdBy: 'usr-teacher-math',
    createdAt: '2026-01-10T10:00:00Z',
    updatedAt: '2026-01-10T10:00:00Z',
  },
  {
    id: 'lo-eng-001',
    outcomeNumber: 'TGG-LO-2026-100204',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    academicYearId: 'ay-2025-2026',
    subjectId: 'sub-english-08',
    subjectName: 'English Literature & Composition',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    curriculumReferenceId: 'cur-humanities',
    code: 'ENG-8-LO-01',
    title: 'Textual Critique, Rhetorical Analysis & Thesis Formulation',
    description:
      'Construct a reasoned analytical thesis statement backed by close textual evidence and synthesized secondary commentary.',
    domain: 'ANALYSIS',
    level: 'ADVANCED',
    status: 'ACTIVE',
    version: 1,
    effectiveFrom: '2026-01-10T00:00:00Z',
    effectiveTo: null,
    createdBy: 'usr-teacher-lit',
    createdAt: '2026-01-10T10:15:00Z',
    updatedAt: '2026-01-10T10:15:00Z',
  },
  {
    id: 'lo-dig-001',
    outcomeNumber: 'TGG-LO-2026-100205',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    academicYearId: 'ay-2025-2026',
    subjectId: 'sub-cs-08',
    subjectName: 'Computer Science & Robotics',
    gradeId: 'grade-08',
    gradeName: 'Grade 8',
    curriculumReferenceId: 'cur-cs-pathway',
    code: 'CS-8-LO-01',
    title: 'Algorithmic Decomposition & Data Structures',
    description:
      'Deconstruct real-world problem statements into modular computational functions and select appropriate data containers with boundary validation.',
    domain: 'DIGITAL_LITERACY',
    level: 'PROFICIENT',
    status: 'ACTIVE',
    version: 1,
    effectiveFrom: '2026-01-10T00:00:00Z',
    effectiveTo: null,
    createdBy: 'usr-teacher-cs',
    createdAt: '2026-01-10T11:00:00Z',
    updatedAt: '2026-01-10T11:00:00Z',
  },
];

const SEED_MAPPINGS: OutcomeMapping[] = [
  {
    id: 'map-001',
    outcomeId: 'lo-sci-001',
    subjectId: 'sub-science-08',
    gradeId: 'grade-08',
    courseId: 'crs-sci-801',
    courseName: 'Middle School Biology & Ecology',
    moduleId: 'mod-cells-01',
    moduleTitle: 'Unit 1: Cellular Systems',
    lessonId: 'les-respiration-01',
    lessonTitle: 'Cellular Respiration in Living Organisms',
    activityId: 'act-respiration-lab',
    activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
    weight: 30,
    mappedAt: '2026-01-16T09:00:00Z',
    mappedBy: 'usr-teacher-sarah',
  },
  {
    id: 'map-002',
    outcomeId: 'lo-sci-002',
    subjectId: 'sub-science-08',
    gradeId: 'grade-08',
    courseId: 'crs-sci-801',
    courseName: 'Middle School Biology & Ecology',
    moduleId: 'mod-cells-01',
    moduleTitle: 'Unit 1: Cellular Systems',
    lessonId: 'les-respiration-01',
    lessonTitle: 'Cellular Respiration in Living Organisms',
    activityId: 'act-respiration-lab',
    activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
    weight: 70,
    mappedAt: '2026-01-16T09:05:00Z',
    mappedBy: 'usr-teacher-sarah',
  },
];

class LearningOutcomeService {
  private outcomes: LearningOutcome[] = [...SEED_OUTCOMES];
  private mappings: OutcomeMapping[] = [...SEED_MAPPINGS];
  private initialized = false;

  private ensureLoaded(): void {
    if (this.initialized) return;
    this.initialized = true;
    try {
      if (typeof localStorage !== 'undefined') {
        const outc = localStorage.getItem(STORAGE_KEY_OUTCOMES);
        if (outc) {
          this.outcomes = JSON.parse(outc);
        } else {
          localStorage.setItem(STORAGE_KEY_OUTCOMES, JSON.stringify(this.outcomes));
        }
        const maps = localStorage.getItem(STORAGE_KEY_MAPPINGS);
        if (maps) {
          this.mappings = JSON.parse(maps);
        } else {
          localStorage.setItem(STORAGE_KEY_MAPPINGS, JSON.stringify(this.mappings));
        }
      }
    } catch {
      // Memory fallback
    }
  }

  private saveOutcomes(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_OUTCOMES, JSON.stringify(this.outcomes));
      }
    } catch {
      // Memory fallback
    }
  }

  private saveMappings(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_MAPPINGS, JSON.stringify(this.mappings));
      }
    } catch {
      // Memory fallback
    }
  }

  public getAllOutcomes(
    orgId: string,
    campusId?: string,
    filter?: {
      subjectId?: string;
      gradeId?: string;
      domain?: OutcomeDomain;
      status?: OutcomeStatus;
      search?: string;
    }
  ): LearningOutcome[] {
    this.ensureLoaded();
    return this.outcomes.filter((item) => {
      if (item.organizationId !== orgId) return false;
      if (campusId && item.campusId !== campusId) return false;
      if (filter?.subjectId && item.subjectId !== filter.subjectId) return false;
      if (filter?.gradeId && item.gradeId !== filter.gradeId) return false;
      if (filter?.domain && item.domain !== filter.domain) return false;
      if (filter?.status && item.status !== filter.status) return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        const match =
          item.code.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }

  public getOutcomeById(id: string): LearningOutcome | undefined {
    this.ensureLoaded();
    return this.outcomes.find((item) => item.id === id);
  }

  public createOutcome(
    data: Omit<
      LearningOutcome,
      'id' | 'outcomeNumber' | 'version' | 'createdAt' | 'updatedAt' | 'versionHistory'
    >,
    session: UserSession
  ): LearningOutcome {
    this.ensureLoaded();
    const now = new Date().toISOString();
    const newOutcome: LearningOutcome = {
      ...data,
      id: `lo-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      outcomeNumber: generateOutcomeNumber(),
      version: 1,
      status: data.status || 'ACTIVE',
      createdBy: session.fullName || session.userId,
      createdAt: now,
      updatedAt: now,
      versionHistory: [],
    };
    this.outcomes.unshift(newOutcome);
    this.saveOutcomes();
    return newOutcome;
  }

  public updateOutcome(
    id: string,
    updates: Partial<LearningOutcome>,
    session: UserSession,
    changeSummary?: string
  ): LearningOutcome {
    this.ensureLoaded();
    const index = this.outcomes.findIndex((o) => o.id === id);
    if (index === -1) {
      throw new Error(`LearningOutcome with id "${id}" not found.`);
    }

    const current = this.outcomes[index];
    const now = new Date().toISOString();

    // Check if material change requires a version bump
    const isMaterialChange =
      (updates.title && updates.title !== current.title) ||
      (updates.description && updates.description !== current.description) ||
      (updates.domain && updates.domain !== current.domain) ||
      (updates.level && updates.level !== current.level);

    let nextVersion = current.version;
    const history = [...(current.versionHistory || [])];

    if (isMaterialChange && current.status === 'ACTIVE') {
      nextVersion = current.version + 1;
      history.push({
        version: current.version,
        changedAt: now,
        changedBy: session.fullName || session.userId,
        changeSummary:
          changeSummary || `Version ${nextVersion} revisions to learning statements and rigor levels.`,
        previousTitle: current.title,
        previousDescription: current.description,
      });
    }

    const updated: LearningOutcome = {
      ...current,
      ...updates,
      version: nextVersion,
      versionHistory: history,
      updatedAt: now,
    };

    this.outcomes[index] = updated;
    this.saveOutcomes();
    return updated;
  }

  public archiveOutcome(id: string, session: UserSession): LearningOutcome {
    return this.updateOutcome(id, { status: 'ARCHIVED' }, session, 'Outcome archived by administrator.');
  }

  // Outcome Mappings
  public getAllMappings(): OutcomeMapping[] {
    this.ensureLoaded();
    return [...this.mappings];
  }

  public getMappingsForOutcome(outcomeId: string): OutcomeMapping[] {
    return this.getAllMappings().filter((m) => m.outcomeId === outcomeId);
  }

  public getMappingsForLesson(lessonId: string): OutcomeMapping[] {
    return this.getAllMappings().filter((m) => m.lessonId === lessonId);
  }

  public getMappingsForActivity(activityId: string): OutcomeMapping[] {
    return this.getAllMappings().filter((m) => m.activityId === activityId);
  }

  public createMapping(
    mappingData: Omit<OutcomeMapping, 'id' | 'mappedAt' | 'mappedBy'>,
    session: UserSession
  ): OutcomeMapping {
    this.ensureLoaded();
    const newMap: OutcomeMapping = {
      ...mappingData,
      id: `map-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      mappedAt: new Date().toISOString(),
      mappedBy: session.fullName || session.userId,
    };
    this.mappings.unshift(newMap);
    this.saveMappings();
    return newMap;
  }

  public deleteMapping(id: string): void {
    this.ensureLoaded();
    this.mappings = this.mappings.filter((m) => m.id !== id);
    this.saveMappings();
  }
}

export const learningOutcomeService = new LearningOutcomeService();

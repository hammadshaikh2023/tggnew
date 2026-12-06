/**
 * The Great Garden School OS - Curriculum Management Service (Phase 7C)
 * Enterprise hierarchical curriculum repository with versioning, Bloom's Taxonomy,
 * structured learning objectives, import/export validation, and audit tracking.
 */

import {
  CurriculumModel,
  CurriculumUnitModel,
  CurriculumChapterModel,
  CurriculumTopicModel,
  LearningObjectiveModel,
  CurriculumStatus,
  CreateCurriculumPayload,
  CreateCurriculumUnitPayload,
  CreateCurriculumChapterPayload,
  CreateCurriculumTopicPayload,
  CreateLearningObjectivePayload,
  TeachingProgressStatus,
} from '../../types/academic';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { classSectionService } from './classSectionService';
import { subjectService } from './subjectService';
import { academicYearService } from './academicYearService';

const STORAGE_KEYS = {
  CURRICULA: 'tgg_academic_curricula_v1',
};

export const SEED_CURRICULA: CurriculumModel[] = [
  // Grade 7 - Mathematics (Published v1.0)
  {
    id: 'curr_g07_math_v1',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g07',
    className: 'Grade 7',
    subjectId: 'sub_math',
    subjectName: 'Pure & Applied Mathematics',
    subjectCode: 'MATH',
    departmentId: 'dept_math',
    departmentName: 'Mathematics',
    version: 1,
    versionLabel: 'v1.0 (Official Standard)',
    title: 'Grade 7 Foundations of Algebra & Geometric Reasoning',
    description: 'Comprehensive curriculum covering pre-algebra, one-step and multi-step equations, spatial geometry, and introductory statistics.',
    status: 'published',
    publishedAt: '2026-08-01T10:00:00.000Z',
    publishedById: 'usr_school_admin_01',
    publishedByName: 'Dr. Marcus Vance, Ph.D.',
    totalUnitsCount: 3,
    totalChaptersCount: 6,
    totalTopicsCount: 12,
    totalObjectivesCount: 24,
    estimatedTotalHours: 120,
    units: [
      {
        id: 'unit_alg_01',
        curriculumId: 'curr_g07_math_v1',
        title: 'Unit 1: Foundations of Algebra & Algebraic Expressions',
        code: 'UNIT-ALG-01',
        sequence: 1,
        description: 'Variables, algebraic expressions, combining like terms, and the distributive property.',
        estimatedTeachingHours: 40,
        status: 'active',
        chapters: [
          {
            id: 'chap_alg_01',
            unitId: 'unit_alg_01',
            title: 'Chapter 1: Linear Equations & Inequalities',
            sequence: 1,
            description: 'Solving single-variable linear equations and representing solutions graphically.',
            estimatedTeachingHours: 20,
            status: 'active',
            topics: [
              {
                id: 'top_alg_01',
                chapterId: 'chap_alg_01',
                title: 'Topic 1.1: Solving One-Step Equations',
                sequence: 1,
                description: 'Using inverse operations (addition, subtraction, multiplication, division) to isolate variables.',
                keywords: ['inverse operations', 'variable', 'equation balance', 'constant'],
                estimatedTeachingHours: 6,
                progressStatus: 'completed',
                status: 'active',
                learningObjectives: [
                  {
                    id: 'lo_alg_01_1',
                    topicId: 'top_alg_01',
                    code: 'LO-MATH-7.1.1',
                    description: 'Solve one-step linear equations involving integers, fractions, and decimals.',
                    bloomLevel: 'Apply',
                    sequence: 1,
                    status: 'active',
                  },
                  {
                    id: 'lo_alg_01_2',
                    topicId: 'top_alg_01',
                    code: 'LO-MATH-7.1.2',
                    description: 'Verify solution accuracy through algebraic substitution and balance checks.',
                    bloomLevel: 'Evaluate',
                    sequence: 2,
                    status: 'active',
                  },
                  {
                    id: 'lo_alg_01_3',
                    topicId: 'top_alg_01',
                    code: 'LO-MATH-7.1.3',
                    description: 'Formulate a one-step equation from a real-world word problem scenario.',
                    bloomLevel: 'Create',
                    sequence: 3,
                    status: 'active',
                  },
                ],
              },
              {
                id: 'top_alg_02',
                chapterId: 'chap_alg_01',
                title: 'Topic 1.2: Two-Step Equations & Distributive Expansion',
                sequence: 2,
                description: 'Sequencing inverse operations and expanding parenthetical expressions.',
                keywords: ['distributive property', 'two-step', 'order of operations'],
                estimatedTeachingHours: 8,
                progressStatus: 'in_progress',
                status: 'active',
                learningObjectives: [
                  {
                    id: 'lo_alg_02_1',
                    topicId: 'top_alg_02',
                    code: 'LO-MATH-7.1.4',
                    description: 'Apply the distributive property to simplify expressions before solving.',
                    bloomLevel: 'Apply',
                    sequence: 1,
                    status: 'active',
                  },
                  {
                    id: 'lo_alg_02_2',
                    topicId: 'top_alg_02',
                    code: 'LO-MATH-7.1.5',
                    description: 'Solve two-step linear equations containing rational coefficients.',
                    bloomLevel: 'Apply',
                    sequence: 2,
                    status: 'active',
                  },
                ],
              },
            ],
          },
          {
            id: 'chap_alg_02',
            unitId: 'unit_alg_01',
            title: 'Chapter 2: Proportions & Direct Variation',
            sequence: 2,
            description: 'Unit rates, constant of proportionality, and graph representations.',
            estimatedTeachingHours: 20,
            status: 'active',
            topics: [
              {
                id: 'top_prop_01',
                chapterId: 'chap_alg_02',
                title: 'Topic 2.1: Constant of Proportionality (k = y/x)',
                sequence: 1,
                description: 'Identifying and interpreting the constant of proportionality in tables, graphs, and equations.',
                keywords: ['unit rate', 'slope', 'origin', 'proportional relationship'],
                estimatedTeachingHours: 10,
                progressStatus: 'planned',
                status: 'active',
                learningObjectives: [
                  {
                    id: 'lo_prop_01',
                    topicId: 'top_prop_01',
                    code: 'LO-MATH-7.2.1',
                    description: 'Compute unit rates associated with ratios of fractions and quantities.',
                    bloomLevel: 'Apply',
                    sequence: 1,
                    status: 'active',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'unit_geom_02',
        curriculumId: 'curr_g07_math_v1',
        title: 'Unit 2: 2D & 3D Geometry and Spatial Measurement',
        code: 'UNIT-GEOM-02',
        sequence: 2,
        description: 'Angle relationships, circumference and area of circles, volume and surface area of prisms.',
        estimatedTeachingHours: 40,
        status: 'active',
        chapters: [
          {
            id: 'chap_geom_01',
            unitId: 'unit_geom_02',
            title: 'Chapter 3: Circles and Composite Figures',
            sequence: 1,
            description: 'Pi (π), radius, diameter, circumference, and composite area partitioning.',
            estimatedTeachingHours: 20,
            status: 'active',
            topics: [
              {
                id: 'top_circ_01',
                chapterId: 'chap_geom_01',
                title: 'Topic 3.1: Area and Circumference Formulas',
                sequence: 1,
                description: 'Deriving and applying C = 2πr and A = πr².',
                keywords: ['pi', 'radius', 'circumference', 'circle area'],
                estimatedTeachingHours: 8,
                progressStatus: 'planned',
                status: 'active',
                learningObjectives: [
                  {
                    id: 'lo_circ_01',
                    topicId: 'top_circ_01',
                    code: 'LO-MATH-7.3.1',
                    description: 'Explain the relationship between circle diameter and circumference.',
                    bloomLevel: 'Understand',
                    sequence: 1,
                    status: 'active',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    createdAt: '2026-07-20T08:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  },

  // Grade 10 - Physics (Published v1.0)
  {
    id: 'curr_g10_phy_v1',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g10',
    className: 'Grade 10',
    subjectId: 'sub_phy',
    subjectName: 'Classical Mechanics & Modern Physics',
    subjectCode: 'PHY',
    departmentId: 'dept_stem',
    departmentName: 'Science & STEM',
    version: 1,
    versionLabel: 'v1.0 (Lab Certified)',
    title: 'Grade 10 AP Physics 1: Mechanics, Energy & Waves',
    description: 'Calculus-ready inquiry physics covering 1D/2D kinematics, Newton’s laws of motion, work-energy theorem, and simple harmonic oscillators.',
    status: 'published',
    publishedAt: '2026-08-02T11:00:00.000Z',
    publishedById: 'usr_school_admin_01',
    publishedByName: 'Dr. Arthur Pendelton',
    totalUnitsCount: 2,
    totalChaptersCount: 4,
    totalTopicsCount: 8,
    totalObjectivesCount: 16,
    estimatedTotalHours: 140,
    units: [
      {
        id: 'unit_kin_01',
        curriculumId: 'curr_g10_phy_v1',
        title: 'Unit 1: Kinematics in One and Two Dimensions',
        code: 'UNIT-PHY-KIN',
        sequence: 1,
        description: 'Position, displacement, instantaneous velocity, uniform acceleration, and projectile vectors.',
        estimatedTeachingHours: 45,
        status: 'active',
        chapters: [
          {
            id: 'chap_kin_01',
            unitId: 'unit_kin_01',
            title: 'Chapter 1: 1D Constant Acceleration Motion',
            sequence: 1,
            description: 'Derivation of the 4 kinematic equations and kinematic graph interpretation (d-t, v-t, a-t).',
            estimatedTeachingHours: 20,
            status: 'active',
            topics: [
              {
                id: 'top_kin_01',
                chapterId: 'chap_kin_01',
                title: 'Topic 1.1: Position-Time and Velocity-Time Graphs',
                sequence: 1,
                description: 'Slope analysis for velocity/acceleration and area under curve for displacement.',
                keywords: ['kinematics', 'velocity vector', 'acceleration slope', 'area under curve'],
                estimatedTeachingHours: 10,
                progressStatus: 'completed',
                status: 'active',
                learningObjectives: [
                  {
                    id: 'lo_kin_01',
                    topicId: 'top_kin_01',
                    code: 'LO-PHY-10.1.1',
                    description: 'Differentiate between scalar distance/speed and vector displacement/velocity.',
                    bloomLevel: 'Understand',
                    sequence: 1,
                    status: 'active',
                  },
                  {
                    id: 'lo_kin_02',
                    topicId: 'top_kin_01',
                    code: 'LO-PHY-10.1.2',
                    description: 'Construct and interpret motion graphs to model uniform accelerated motion.',
                    bloomLevel: 'Analyze',
                    sequence: 2,
                    status: 'active',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    createdAt: '2026-07-25T08:00:00.000Z',
    updatedAt: '2026-08-02T11:00:00.000Z',
  },
];

class CurriculumService {
  private curricula: CurriculumModel[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CURRICULA);
      if (stored) {
        this.curricula = JSON.parse(stored);
      } else {
        this.curricula = [...SEED_CURRICULA];
        this.saveState();
      }
    } catch {
      this.curricula = [...SEED_CURRICULA];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CURRICULA, JSON.stringify(this.curricula));
    } catch (e) {
      console.error('Failed to persist curricula to localStorage:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.saveState();
    this.listeners.forEach((l) => l());
  }

  // ==========================================
  // QUERY METHODS
  // ==========================================

  public getCurricula(params?: {
    organizationId?: string;
    campusId?: string;
    academicYearId?: string;
    classId?: string;
    subjectId?: string;
    status?: CurriculumStatus;
    searchQuery?: string;
  }): CurriculumModel[] {
    let result = [...this.curricula];

    if (params?.organizationId) {
      result = result.filter((c) => c.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      result = result.filter((c) => c.campusId === params.campusId);
    }
    if (params?.academicYearId && params.academicYearId !== 'all') {
      result = result.filter((c) => c.academicYearId === params.academicYearId);
    }
    if (params?.classId && params.classId !== 'all') {
      result = result.filter((c) => c.classId === params.classId);
    }
    if (params?.subjectId && params.subjectId !== 'all') {
      result = result.filter((c) => c.subjectId === params.subjectId);
    }
    if (params?.status) {
      result = result.filter((c) => c.status === params.status);
    }
    if (params?.searchQuery && params.searchQuery.trim()) {
      const q = params.searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.subjectName.toLowerCase().includes(q) ||
          c.subjectCode.toLowerCase().includes(q) ||
          c.className.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q)) ||
          c.units.some(
            (u) =>
              u.title.toLowerCase().includes(q) ||
              u.chapters.some(
                (ch) =>
                  ch.title.toLowerCase().includes(q) ||
                  ch.topics.some(
                    (tp) =>
                      tp.title.toLowerCase().includes(q) ||
                      tp.keywords.some((k) => k.toLowerCase().includes(q)) ||
                      tp.learningObjectives.some((lo) => lo.description.toLowerCase().includes(q))
                  )
              )
          )
      );
    }

    return result;
  }

  public getCurriculumById(id: string): CurriculumModel | undefined {
    return this.curricula.find((c) => c.id === id);
  }

  public getCurriculumByClassAndSubject(
    classId: string,
    subjectId: string,
    academicYearId: string
  ): CurriculumModel | undefined {
    // Prefer published version, else latest draft
    const matches = this.curricula.filter(
      (c) => c.classId === classId && c.subjectId === subjectId && c.academicYearId === academicYearId
    );
    if (matches.length === 0) return undefined;
    return matches.find((c) => c.status === 'published') || matches.sort((a, b) => b.version - a.version)[0];
  }

  // ==========================================
  // CURRICULUM MUTATIONS
  // ==========================================

  public createCurriculum(
    payload: CreateCurriculumPayload,
    session: UserSession | null
  ): { success: boolean; curriculum?: CurriculumModel; errors?: string[] } {
    const orgId = session?.organizationId || 'org_the_great_garden';
    const cls = classSectionService.getClassById(payload.classId);
    const subject = subjectService.getSubjectById(payload.subjectId);
    const ay = academicYearService.getAcademicYearById(payload.academicYearId, orgId);

    if (!cls || !subject) {
      return { success: false, errors: ['Invalid class or subject reference for curriculum creation.'] };
    }

    // Determine next version number
    const existingVersions = this.curricula.filter(
      (c) => c.classId === payload.classId && c.subjectId === payload.subjectId && c.academicYearId === payload.academicYearId
    );
    const versionNumber = existingVersions.reduce((max, c) => Math.max(max, c.version || 0), 0) + 1;

    const newCurriculumId = `curr_${payload.classId}_${payload.subjectId}_v${versionNumber}`;
    const resolvedCampusId = payload.campusId || session?.campusId || 'campus_tgg_main';

    // Transform initial units if provided
    const units: CurriculumUnitModel[] = (payload.units || []).map((uPayload, uIdx) => {
      const unitId = `unit_${newCurriculumId}_${uIdx + 1}`;
      const chapters: CurriculumChapterModel[] = (uPayload.chapters || []).map((cPayload, cIdx) => {
        const chapterId = `chap_${unitId}_${cIdx + 1}`;
        const topics: CurriculumTopicModel[] = (cPayload.topics || []).map((tPayload, tIdx) => {
          const topicId = `top_${chapterId}_${tIdx + 1}`;
          const learningObjectives: LearningObjectiveModel[] = (tPayload.learningObjectives || []).map(
            (loPayload, loIdx) => ({
              id: `lo_${topicId}_${loIdx + 1}`,
              topicId,
              code: loPayload.code || `LO-${subject.code}-${uIdx + 1}.${cIdx + 1}.${tIdx + 1}.${loIdx + 1}`,
              description: loPayload.description,
              bloomLevel: loPayload.bloomLevel || 'Understand',
              sequence: loPayload.sequence || loIdx + 1,
              status: 'active',
            })
          );

          return {
            id: topicId,
            chapterId,
            title: tPayload.title,
            sequence: tPayload.sequence || tIdx + 1,
            description: tPayload.description,
            keywords: tPayload.keywords || [],
            estimatedTeachingHours: tPayload.estimatedTeachingHours || 4,
            progressStatus: 'planned',
            learningObjectives,
            status: 'active',
          };
        });

        return {
          id: chapterId,
          unitId,
          title: cPayload.title,
          sequence: cPayload.sequence || cIdx + 1,
          description: cPayload.description,
          estimatedTeachingHours: cPayload.estimatedTeachingHours || 12,
          topics,
          status: 'active',
        };
      });

      return {
        id: unitId,
        curriculumId: newCurriculumId,
        title: uPayload.title,
        code: uPayload.code || `UNIT-${subject.code}-${uIdx + 1}`,
        sequence: uPayload.sequence || uIdx + 1,
        description: uPayload.description,
        estimatedTeachingHours: uPayload.estimatedTeachingHours || 24,
        chapters,
        status: 'active',
      };
    });

    const counts = this.computeCurriculumCounts(units);

    const newCurriculum: CurriculumModel = {
      id: newCurriculumId,
      organizationId: orgId,
      campusId: resolvedCampusId,
      campusName: resolvedCampusId.includes('junior') ? 'Junior Campus' : 'Main Campus',
      academicYearId: payload.academicYearId,
      academicYearName: ay?.name || '2026–2027',
      classId: payload.classId,
      className: cls.name,
      subjectId: payload.subjectId,
      subjectName: subject.name,
      subjectCode: subject.code,
      departmentId: subject.departmentId,
      departmentName: subject.departmentName,
      version: versionNumber,
      versionLabel: `v${versionNumber}.0 (Draft)`,
      title: payload.title,
      description: payload.description,
      status: 'draft',
      totalUnitsCount: counts.totalUnits,
      totalChaptersCount: counts.totalChapters,
      totalTopicsCount: counts.totalTopics,
      totalObjectivesCount: counts.totalObjectives,
      estimatedTotalHours: counts.totalHours,
      units,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.curricula.unshift(newCurriculum);
    this.notify();

    if (session) {
      auditService.log({
        organizationId: orgId,
        campusId: resolvedCampusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_CREATED',
        entityType: 'Curriculum',
        entityId: newCurriculum.id,
        entityName: newCurriculum.title,
        newState: newCurriculum,
        changesSummary: `Created draft curriculum version ${versionNumber} for ${cls.name} ${subject.name}`,
        status: 'SUCCESS',
      });
    }

    return { success: true, curriculum: newCurriculum };
  }

  public updateCurriculum(
    curriculumId: string,
    updates: {
      title?: string;
      description?: string;
    },
    session: UserSession | null
  ): CurriculumModel | undefined {
    const existing = this.getCurriculumById(curriculumId);
    if (!existing) return undefined;

    const previousState = { ...existing };
    if (updates.title) existing.title = updates.title;
    if (updates.description !== undefined) existing.description = updates.description;
    existing.updatedAt = new Date().toISOString();

    this.notify();

    if (session) {
      auditService.log({
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_UPDATED',
        entityType: 'Curriculum',
        entityId: existing.id,
        entityName: existing.title,
        previousState,
        newState: existing,
        changesSummary: `Updated curriculum metadata for "${existing.title}"`,
        status: 'SUCCESS',
      });
    }

    return existing;
  }

  public publishCurriculum(curriculumId: string, session: UserSession | null): boolean {
    const existing = this.getCurriculumById(curriculumId);
    if (!existing) return false;

    // Archive any previous published version for this exact class, subject, and year
    this.curricula.forEach((c) => {
      if (
        c.id !== existing.id &&
        c.classId === existing.classId &&
        c.subjectId === existing.subjectId &&
        c.academicYearId === existing.academicYearId &&
        c.status === 'published'
      ) {
        c.status = 'archived';
        c.updatedAt = new Date().toISOString();
      }
    });

    const previousState = { ...existing };
    existing.status = 'published';
    existing.versionLabel = `v${existing.version}.0 (Published)`;
    existing.publishedAt = new Date().toISOString();
    existing.publishedById = session?.userId || 'usr_school_admin_01';
    existing.publishedByName = session?.fullName || 'Academic Administrator';
    existing.updatedAt = new Date().toISOString();

    this.notify();

    if (session) {
      auditService.log({
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_PUBLISHED',
        entityType: 'Curriculum',
        entityId: existing.id,
        entityName: existing.title,
        previousState,
        newState: existing,
        changesSummary: `Published curriculum ${existing.versionLabel} for ${existing.className} ${existing.subjectName}`,
        status: 'SUCCESS',
      });
    }

    return true;
  }

  public archiveCurriculum(curriculumId: string, session: UserSession | null): boolean {
    const existing = this.getCurriculumById(curriculumId);
    if (!existing) return false;

    const previousState = { ...existing };
    existing.status = 'archived';
    existing.updatedAt = new Date().toISOString();
    this.notify();

    if (session) {
      auditService.log({
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_ARCHIVED',
        entityType: 'Curriculum',
        entityId: existing.id,
        entityName: existing.title,
        previousState,
        newState: existing,
        changesSummary: `Archived curriculum ${existing.title}`,
        status: 'SUCCESS',
      });
    }

    return true;
  }

  public createNewVersion(
    sourceCurriculumId: string,
    session: UserSession | null
  ): { success: boolean; curriculum?: CurriculumModel; errors?: string[] } {
    const source = this.getCurriculumById(sourceCurriculumId);
    if (!source) {
      return { success: false, errors: ['Source curriculum not found.'] };
    }

    const nextVersion = source.version + 1;
    const newId = `curr_${source.classId}_${source.subjectId}_v${nextVersion}`;

    // Deep copy units with refreshed IDs
    const newUnits: CurriculumUnitModel[] = source.units.map((u, uIdx) => {
      const uId = `unit_${newId}_${uIdx + 1}`;
      const chapters: CurriculumChapterModel[] = u.chapters.map((ch, cIdx) => {
        const chId = `chap_${uId}_${cIdx + 1}`;
        const topics: CurriculumTopicModel[] = ch.topics.map((tp, tIdx) => {
          const tpId = `top_${chId}_${tIdx + 1}`;
          const objectives: LearningObjectiveModel[] = tp.learningObjectives.map((lo, loIdx) => ({
            ...lo,
            id: `lo_${tpId}_${loIdx + 1}`,
            topicId: tpId,
          }));
          return {
            ...tp,
            id: tpId,
            chapterId: chId,
            progressStatus: 'planned',
            learningObjectives: objectives,
          };
        });
        return {
          ...ch,
          id: chId,
          unitId: uId,
          topics,
        };
      });
      return {
        ...u,
        id: uId,
        curriculumId: newId,
        chapters,
      };
    });

    const counts = this.computeCurriculumCounts(newUnits);

    const newCurriculum: CurriculumModel = {
      ...source,
      id: newId,
      version: nextVersion,
      versionLabel: `v${nextVersion}.0 (Draft)`,
      title: `${source.title} (v${nextVersion})`,
      status: 'draft',
      publishedAt: undefined,
      publishedById: undefined,
      publishedByName: undefined,
      totalUnitsCount: counts.totalUnits,
      totalChaptersCount: counts.totalChapters,
      totalTopicsCount: counts.totalTopics,
      totalObjectivesCount: counts.totalObjectives,
      estimatedTotalHours: counts.totalHours,
      units: newUnits,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.curricula.unshift(newCurriculum);
    this.notify();

    if (session) {
      auditService.log({
        organizationId: source.organizationId,
        campusId: source.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_CREATED',
        entityType: 'Curriculum',
        entityId: newCurriculum.id,
        entityName: newCurriculum.title,
        newState: newCurriculum,
        changesSummary: `Forked new version ${nextVersion} from ${source.versionLabel}`,
        status: 'SUCCESS',
      });
    }

    return { success: true, curriculum: newCurriculum };
  }

  // ==========================================
  // UNIT / CHAPTER / TOPIC / OBJECTIVE MUTATIONS
  // ==========================================

  public addUnit(
    curriculumId: string,
    payload: CreateCurriculumUnitPayload,
    session: UserSession | null
  ): CurriculumUnitModel | undefined {
    const curr = this.getCurriculumById(curriculumId);
    if (!curr) return undefined;

    const unitId = `unit_${curr.id}_${Date.now()}`;
    const newUnit: CurriculumUnitModel = {
      id: unitId,
      curriculumId: curr.id,
      title: payload.title,
      code: payload.code || `UNIT-${curr.subjectCode}-${curr.units.length + 1}`,
      sequence: payload.sequence || curr.units.length + 1,
      description: payload.description,
      estimatedTeachingHours: payload.estimatedTeachingHours || 20,
      chapters: [],
      status: 'active',
    };

    curr.units.push(newUnit);
    this.recalculateCurriculum(curr);
    this.notify();

    if (session) {
      auditService.log({
        organizationId: curr.organizationId,
        campusId: curr.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_UNIT_CREATED',
        entityType: 'CurriculumUnit',
        entityId: newUnit.id,
        entityName: newUnit.title,
        newState: newUnit,
        changesSummary: `Added unit "${newUnit.title}" to curriculum "${curr.title}"`,
        status: 'SUCCESS',
      });
    }

    return newUnit;
  }

  public addChapter(
    curriculumId: string,
    unitId: string,
    payload: CreateCurriculumChapterPayload,
    session: UserSession | null
  ): CurriculumChapterModel | undefined {
    const curr = this.getCurriculumById(curriculumId);
    if (!curr) return undefined;

    const unit = curr.units.find((u) => u.id === unitId);
    if (!unit) return undefined;

    const chapId = `chap_${unit.id}_${Date.now()}`;
    const newChap: CurriculumChapterModel = {
      id: chapId,
      unitId: unit.id,
      title: payload.title,
      sequence: payload.sequence || unit.chapters.length + 1,
      description: payload.description,
      estimatedTeachingHours: payload.estimatedTeachingHours || 10,
      topics: [],
      status: 'active',
    };

    unit.chapters.push(newChap);
    this.recalculateCurriculum(curr);
    this.notify();

    if (session) {
      auditService.log({
        organizationId: curr.organizationId,
        campusId: curr.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_CHAPTER_CREATED',
        entityType: 'CurriculumChapter',
        entityId: newChap.id,
        entityName: newChap.title,
        newState: newChap,
        changesSummary: `Added chapter "${newChap.title}" to unit "${unit.title}"`,
        status: 'SUCCESS',
      });
    }

    return newChap;
  }

  public addTopic(
    curriculumId: string,
    unitId: string,
    chapterId: string,
    payload: CreateCurriculumTopicPayload,
    session: UserSession | null
  ): CurriculumTopicModel | undefined {
    const curr = this.getCurriculumById(curriculumId);
    if (!curr) return undefined;

    const unit = curr.units.find((u) => u.id === unitId);
    const chapter = unit?.chapters.find((ch) => ch.id === chapterId);
    if (!chapter) return undefined;

    const topId = `top_${chapter.id}_${Date.now()}`;
    const newTopic: CurriculumTopicModel = {
      id: topId,
      chapterId: chapter.id,
      title: payload.title,
      sequence: payload.sequence || chapter.topics.length + 1,
      description: payload.description,
      keywords: payload.keywords || [],
      estimatedTeachingHours: payload.estimatedTeachingHours || 4,
      progressStatus: 'planned',
      learningObjectives: [],
      status: 'active',
    };

    chapter.topics.push(newTopic);
    this.recalculateCurriculum(curr);
    this.notify();

    if (session) {
      auditService.log({
        organizationId: curr.organizationId,
        campusId: curr.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'CURRICULUM_TOPIC_CREATED',
        entityType: 'CurriculumTopic',
        entityId: newTopic.id,
        entityName: newTopic.title,
        newState: newTopic,
        changesSummary: `Added topic "${newTopic.title}" to chapter "${chapter.title}"`,
        status: 'SUCCESS',
      });
    }

    return newTopic;
  }

  public addLearningObjective(
    curriculumId: string,
    unitId: string,
    chapterId: string,
    topicId: string,
    payload: CreateLearningObjectivePayload,
    session: UserSession | null
  ): LearningObjectiveModel | undefined {
    const curr = this.getCurriculumById(curriculumId);
    if (!curr) return undefined;

    const unit = curr.units.find((u) => u.id === unitId);
    const chapter = unit?.chapters.find((ch) => ch.id === chapterId);
    const topic = chapter?.topics.find((tp) => tp.id === topicId);
    if (!topic) return undefined;

    const loId = `lo_${topic.id}_${Date.now()}`;
    const newLO: LearningObjectiveModel = {
      id: loId,
      topicId: topic.id,
      code: payload.code || `LO-${Date.now()}`,
      description: payload.description,
      bloomLevel: payload.bloomLevel || 'Understand',
      sequence: payload.sequence || topic.learningObjectives.length + 1,
      status: 'active',
    };

    topic.learningObjectives.push(newLO);
    this.recalculateCurriculum(curr);
    this.notify();

    if (session) {
      auditService.log({
        organizationId: curr.organizationId,
        campusId: curr.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'LEARNING_OBJECTIVE_CREATED',
        entityType: 'LearningObjective',
        entityId: newLO.id,
        entityName: newLO.code,
        newState: newLO,
        changesSummary: `Added learning objective "${newLO.code}: ${newLO.description}" to topic "${topic.title}"`,
        status: 'SUCCESS',
      });
    }

    return newLO;
  }

  public updateTopicProgress(
    curriculumId: string,
    topicId: string,
    progressStatus: TeachingProgressStatus,
    session: UserSession | null
  ): boolean {
    const curr = this.getCurriculumById(curriculumId);
    if (!curr) return false;

    let targetTopic: CurriculumTopicModel | undefined;
    for (const u of curr.units) {
      for (const ch of u.chapters) {
        for (const tp of ch.topics) {
          if (tp.id === topicId) {
            targetTopic = tp;
            break;
          }
        }
      }
    }

    if (!targetTopic) return false;

    targetTopic.progressStatus = progressStatus;
    curr.updatedAt = new Date().toISOString();
    this.notify();

    return true;
  }

  private recalculateCurriculum(curr: CurriculumModel): void {
    const counts = this.computeCurriculumCounts(curr.units);
    curr.totalUnitsCount = counts.totalUnits;
    curr.totalChaptersCount = counts.totalChapters;
    curr.totalTopicsCount = counts.totalTopics;
    curr.totalObjectivesCount = counts.totalObjectives;
    curr.estimatedTotalHours = counts.totalHours;
    curr.updatedAt = new Date().toISOString();
  }

  private computeCurriculumCounts(units: CurriculumUnitModel[]) {
    let totalChapters = 0;
    let totalTopics = 0;
    let totalObjectives = 0;
    let totalHours = 0;

    units.forEach((u) => {
      totalHours += u.estimatedTeachingHours || 0;
      totalChapters += u.chapters.length;
      u.chapters.forEach((ch) => {
        totalTopics += ch.topics.length;
        ch.topics.forEach((tp) => {
          totalObjectives += tp.learningObjectives.length;
        });
      });
    });

    return {
      totalUnits: units.length,
      totalChapters,
      totalTopics,
      totalObjectives,
      totalHours,
    };
  }

  // ==========================================
  // BULK IMPORT & VALIDATION
  // ==========================================

  public parseAndValidateImport(
    jsonText: string,
    session: UserSession | null
  ): {
    valid: boolean;
    curriculaToImport?: CreateCurriculumPayload[];
    errors: string[];
    warnings: string[];
    summary: { totalRecords: number; classNames: string[]; subjectNames: string[] };
  } {
    const errors: string[] = [];
    const warnings: string[] = [];
    const classNames = new Set<string>();
    const subjectNames = new Set<string>();

    try {
      const parsed = JSON.parse(jsonText);
      const items: any[] = Array.isArray(parsed) ? parsed : [parsed];

      if (items.length === 0) {
        return {
          valid: false,
          errors: ['Import payload is empty.'],
          warnings: [],
          summary: { totalRecords: 0, classNames: [], subjectNames: [] },
        };
      }

      const validPayloads: CreateCurriculumPayload[] = [];

      items.forEach((item, idx) => {
        const row = idx + 1;
        if (!item.classId && !item.className) {
          errors.push(`Row ${row}: Missing required "classId" or "className".`);
        }
        if (!item.subjectId && !item.subjectName) {
          errors.push(`Row ${row}: Missing required "subjectId" or "subjectName".`);
        }
        if (!item.title) {
          errors.push(`Row ${row}: Missing curriculum "title".`);
        }

        if (item.className) classNames.add(item.className);
        if (item.subjectName) subjectNames.add(item.subjectName);

        validPayloads.push({
          campusId: item.campusId || session?.campusId || 'campus_tgg_main',
          academicYearId: item.academicYearId || 'ay_2026_2027',
          classId: item.classId || 'cls_g07',
          subjectId: item.subjectId || 'sub_math',
          title: item.title || 'Untitled Curriculum',
          description: item.description,
          units: item.units || [],
        });
      });

      return {
        valid: errors.length === 0,
        curriculaToImport: errors.length === 0 ? validPayloads : undefined,
        errors,
        warnings,
        summary: {
          totalRecords: items.length,
          classNames: Array.from(classNames),
          subjectNames: Array.from(subjectNames),
        },
      };
    } catch (e: any) {
      return {
        valid: false,
        errors: [`JSON syntax parse error: ${e?.message || 'Invalid format'}`],
        warnings: [],
        summary: { totalRecords: 0, classNames: [], subjectNames: [] },
      };
    }
  }

  public executeImport(
    payloads: CreateCurriculumPayload[],
    session: UserSession | null
  ): { importedCount: number; errors?: string[] } {
    let importedCount = 0;
    const errors: string[] = [];

    payloads.forEach((payload) => {
      const res = this.createCurriculum(payload, session);
      if (res.success) {
        importedCount++;
      } else if (res.errors) {
        errors.push(...res.errors);
      }
    });

    if (session && importedCount > 0) {
      auditService.log({
        organizationId: session.organizationId,
        campusId: session.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'BULK_CURRICULUM_IMPORTED',
        entityType: 'Curriculum',
        entityId: 'bulk_import',
        entityName: `Bulk Imported ${importedCount} Curricula`,
        newState: { count: importedCount },
        changesSummary: `Bulk imported ${importedCount} curriculum frameworks via JSON upload.`,
        status: 'SUCCESS',
      });
    }

    return { importedCount, errors: errors.length > 0 ? errors : undefined };
  }
}

export const curriculumService = new CurriculumService();

/**
 * The Great Garden School OS - LMS Course Service
 * Phase 20A: Course Catalog, Modules/Units, Lessons, Versioning & Enrollments.
 */

import {
  LearningCourse,
  CourseModule,
  LearningLesson,
  CourseEnrollment,
  CourseStatus,
  LessonStatus,
  LessonVersion,
} from '../../types/lms';
import { UserSession } from '../../types/auth';
import { lmsAuditService } from './lmsAuditService';

class LMSCourseService {
  private courses: LearningCourse[] = [];
  private modules: CourseModule[] = [];
  private lessons: LearningLesson[] = [];
  private enrollments: CourseEnrollment[] = [];

  constructor() {
    this.loadFromStorage();
    if (this.courses.length === 0) {
      this.seedInitialData();
    }
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const c = localStorage.getItem('tgg_lms_courses');
        if (c) this.courses = JSON.parse(c);
        const m = localStorage.getItem('tgg_lms_modules');
        if (m) this.modules = JSON.parse(m);
        const l = localStorage.getItem('tgg_lms_lessons');
        if (l) this.lessons = JSON.parse(l);
        const e = localStorage.getItem('tgg_lms_enrollments');
        if (e) this.enrollments = JSON.parse(e);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_courses', JSON.stringify(this.courses));
        localStorage.setItem('tgg_lms_modules', JSON.stringify(this.modules));
        localStorage.setItem('tgg_lms_lessons', JSON.stringify(this.lessons));
        localStorage.setItem('tgg_lms_enrollments', JSON.stringify(this.enrollments));
      }
    } catch {
      // Memory fallback
    }
  }

  private generateCourseNumber(): string {
    const year = new Date().getFullYear();
    const count = this.courses.length + 1;
    return `TGG-LMS-${year}-${count.toString().padStart(6, '0')}`;
  }

  private generateLessonNumber(): string {
    const year = new Date().getFullYear();
    const count = this.lessons.length + 1;
    return `TGG-LES-${year}-${count.toString().padStart(6, '0')}`;
  }

  // ==========================================================================
  // COURSES
  // ==========================================================================

  public getCourses(organizationId: string, campusId?: string): LearningCourse[] {
    return this.courses.filter((c) => {
      if (c.organizationId !== organizationId) return false;
      if (campusId && c.campusId !== campusId) return false;
      return true;
    });
  }

  public getCourseById(courseId: string, organizationId?: string): LearningCourse | undefined {
    return this.courses.find((c) => {
      if (c.id !== courseId) return false;
      if (organizationId && c.organizationId !== organizationId) return false;
      return true;
    });
  }

  public createCourse(
    payload: Omit<LearningCourse, 'id' | 'courseNumber' | 'createdAt' | 'updatedAt' | 'isArchived' | 'createdBy'> & {
      createdBy?: string;
    },
    session?: UserSession | null
  ): LearningCourse {
    const newCourse: LearningCourse = {
      ...payload,
      id: `crs-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      courseNumber: this.generateCourseNumber(),
      isArchived: false,
      createdBy: session?.fullName || payload.createdBy || 'Authorized Teacher',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.courses.unshift(newCourse);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newCourse.organizationId,
        campusId: newCourse.campusId,
        action: 'COURSE_CREATED',
        entity: 'COURSE',
        entityId: newCourse.id,
        entityNumber: newCourse.courseNumber,
        after: newCourse,
      },
      session
    );

    return newCourse;
  }

  public updateCourse(
    courseId: string,
    updates: Partial<LearningCourse>,
    session?: UserSession | null
  ): LearningCourse | undefined {
    const courseIndex = this.courses.findIndex((c) => c.id === courseId);
    if (courseIndex === -1) return undefined;

    const before = { ...this.courses[courseIndex] };
    const updated: LearningCourse = {
      ...this.courses[courseIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.courses[courseIndex] = updated;
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: updated.organizationId,
        campusId: updated.campusId,
        action: 'COURSE_UPDATED',
        entity: 'COURSE',
        entityId: updated.id,
        entityNumber: updated.courseNumber,
        before,
        after: updated,
      },
      session
    );

    return updated;
  }

  public setCourseStatus(
    courseId: string,
    status: CourseStatus,
    session?: UserSession | null
  ): LearningCourse | undefined {
    return this.updateCourse(courseId, { status, isArchived: status === 'ARCHIVED' }, session);
  }

  // ==========================================================================
  // MODULES / UNITS
  // ==========================================================================

  public getModulesByCourse(courseId: string): CourseModule[] {
    return this.modules
      .filter((m) => m.courseId === courseId)
      .sort((a, b) => a.order - b.order);
  }

  public createModule(
    payload: Omit<CourseModule, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): CourseModule {
    const newModule: CourseModule = {
      ...payload,
      id: `mod-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.modules.push(newModule);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: session?.organizationId || 'org-main',
        campusId: session?.campusId || 'campus-main',
        action: 'MODULE_CREATED',
        entity: 'MODULE',
        entityId: newModule.id,
        after: newModule,
      },
      session
    );

    return newModule;
  }

  public updateModule(moduleId: string, updates: Partial<CourseModule>): CourseModule | undefined {
    const idx = this.modules.findIndex((m) => m.id === moduleId);
    if (idx === -1) return undefined;

    this.modules[idx] = {
      ...this.modules[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    return this.modules[idx];
  }

  public reorderModules(courseId: string, orderedModuleIds: string[]): CourseModule[] {
    orderedModuleIds.forEach((modId, index) => {
      const mod = this.modules.find((m) => m.id === modId && m.courseId === courseId);
      if (mod) {
        mod.order = index + 1;
        mod.updatedAt = new Date().toISOString();
      }
    });
    this.saveToStorage();
    return this.getModulesByCourse(courseId);
  }

  // ==========================================================================
  // LESSONS & VERSIONING
  // ==========================================================================

  public getLessonsByCourse(courseId: string): LearningLesson[] {
    return this.lessons.filter((l) => l.courseId === courseId);
  }

  public getLessonsByModule(moduleId: string): LearningLesson[] {
    return this.lessons.filter((l) => l.moduleId === moduleId);
  }

  public getLessonById(lessonId: string): LearningLesson | undefined {
    return this.lessons.find((l) => l.id === lessonId);
  }

  public createLesson(
    payload: Omit<
      LearningLesson,
      'id' | 'lessonNumber' | 'createdAt' | 'updatedAt' | 'version' | 'versionHistory' | 'createdBy'
    > & { createdBy?: string },
    session?: UserSession | null
  ): LearningLesson {
    const newLesson: LearningLesson = {
      ...payload,
      id: `les-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      lessonNumber: this.generateLessonNumber(),
      version: 1,
      versionHistory: [
        {
          versionNumber: 1,
          summary: payload.summary,
          learningObjectives: payload.learningObjectives,
          teacherInstructions: payload.teacherInstructions,
          studentInstructions: payload.studentInstructions,
          changeSummary: 'Initial lesson creation',
          createdBy: session?.fullName || payload.createdBy || 'Teacher',
          createdAt: new Date().toISOString(),
        },
      ],
      createdBy: session?.fullName || payload.createdBy || 'Teacher',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.lessons.push(newLesson);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newLesson.organizationId,
        campusId: newLesson.campusId,
        action: 'LESSON_CREATED',
        entity: 'LESSON',
        entityId: newLesson.id,
        entityNumber: newLesson.lessonNumber,
        after: newLesson,
      },
      session
    );

    return newLesson;
  }

  public updateLesson(
    lessonId: string,
    updates: Partial<LearningLesson>,
    changeSummary?: string,
    session?: UserSession | null
  ): LearningLesson | undefined {
    const idx = this.lessons.findIndex((l) => l.id === lessonId);
    if (idx === -1) return undefined;

    const current = this.lessons[idx];
    const before = { ...current };

    // If published lesson is modified in content/summary, create a new version
    let newVersion = current.version;
    const history: LessonVersion[] = [...current.versionHistory];

    if (current.status === 'PUBLISHED' && changeSummary) {
      newVersion += 1;
      history.push({
        versionNumber: newVersion,
        summary: updates.summary || current.summary,
        learningObjectives: updates.learningObjectives || current.learningObjectives,
        teacherInstructions: updates.teacherInstructions || current.teacherInstructions,
        studentInstructions: updates.studentInstructions || current.studentInstructions,
        changeSummary: changeSummary || `Revision v${newVersion}`,
        createdBy: session?.fullName || 'Teacher',
        createdAt: new Date().toISOString(),
      });
    }

    const updated: LearningLesson = {
      ...current,
      ...updates,
      version: newVersion,
      versionHistory: history,
      updatedAt: new Date().toISOString(),
    };

    this.lessons[idx] = updated;
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: updated.organizationId,
        campusId: updated.campusId,
        action: 'LESSON_UPDATED',
        entity: 'LESSON',
        entityId: updated.id,
        entityNumber: updated.lessonNumber,
        before,
        after: updated,
        reason: changeSummary,
      },
      session
    );

    return updated;
  }

  public publishLesson(
    lessonId: string,
    session?: UserSession | null
  ): LearningLesson | undefined {
    return this.updateLesson(
      lessonId,
      {
        status: 'PUBLISHED',
        publishedAt: new Date().toISOString(),
        reviewedBy: session?.fullName || 'Academic Reviewer',
      },
      'Published for student access',
      session
    );
  }

  // ==========================================================================
  // ENROLLMENT & STUDENT ACCESS
  // ==========================================================================

  public getEnrollmentsByCourse(courseId: string): CourseEnrollment[] {
    return this.enrollments.filter((e) => e.courseId === courseId);
  }

  public getStudentCourses(studentId: string, organizationId: string): LearningCourse[] {
    const studentEnrollments = this.enrollments.filter(
      (e) => e.studentId === studentId && e.organizationId === organizationId && e.status === 'ACTIVE'
    );
    const courseIds = new Set(studentEnrollments.map((e) => e.courseId));
    return this.courses.filter((c) => courseIds.has(c.id) && c.status === 'ACTIVE');
  }

  public enrollStudent(
    payload: Omit<CourseEnrollment, 'id' | 'enrolledAt' | 'overallProgressPercentage'>,
    session?: UserSession | null
  ): CourseEnrollment {
    // Prevent duplicate enrollment
    const existing = this.enrollments.find(
      (e) => e.courseId === payload.courseId && e.studentId === payload.studentId
    );
    if (existing) {
      if (existing.status !== 'ACTIVE') {
        existing.status = 'ACTIVE';
        this.saveToStorage();
      }
      return existing;
    }

    const newEnrollment: CourseEnrollment = {
      ...payload,
      id: `enr-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      enrolledAt: new Date().toISOString(),
      overallProgressPercentage: 0,
    };

    this.enrollments.push(newEnrollment);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newEnrollment.organizationId,
        campusId: newEnrollment.campusId,
        action: 'STUDENT_ENROLLED',
        entity: 'COURSE',
        entityId: newEnrollment.courseId,
        after: newEnrollment,
        reason: `Enrolled student ${newEnrollment.studentName}`,
      },
      session
    );

    return newEnrollment;
  }

  // ==========================================================================
  // SEED DATA
  // ==========================================================================

  private seedInitialData() {
    const orgId = 'org-main';
    const campusId = 'campus-main';

    const course1: LearningCourse = {
      id: 'crs-sci-8',
      courseNumber: 'TGG-LMS-2026-000001',
      organizationId: orgId,
      campusId,
      academicYearId: 'ay-2026',
      termId: 'term-1',
      gradeId: 'grade-8',
      gradeName: 'Grade 8',
      classId: 'cls-8a',
      className: 'Grade 8-A',
      sectionId: 'sec-8a',
      sectionName: 'Section A',
      subjectId: 'sub-science',
      subjectName: 'Physical & Natural Sciences',
      teacherId: 'tch-001',
      teacherName: 'Dr. Evelyn Reed',
      courseCode: 'SCI-801',
      title: 'Grade 8 Science: Living Systems & Thermodynamic Principles',
      description: 'Comprehensive exploratory course covering cellular biology, plant energetics, ecosystems, thermodynamics and laboratory safety protocols.',
      coverImage: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=600&q=80',
      learningObjectives: [
        { id: 'lo-1', code: 'SCI.8.1', description: 'Analyze energy transfer across trophic levels in local aquatic ecosystems', expectedOutcome: 'Student models food webs with energy percentages', sequence: 1 },
        { id: 'lo-2', code: 'SCI.8.2', description: 'Compare cellular respiration with photosynthesis at organelle resolution', expectedOutcome: 'Student diagrams mitochondria and chloroplast biochemical cycles', sequence: 2 },
      ],
      startDate: '2026-09-01',
      endDate: '2026-12-18',
      status: 'ACTIVE',
      visibility: 'CLASS_ONLY',
      completionRule: { type: 'MIN_PERCENTAGE', minimumPercentage: 80 },
      sequentialDrip: true,
      allowDiscussions: true,
      isArchived: false,
      createdBy: 'Dr. Evelyn Reed',
      createdAt: '2026-09-01T08:00:00Z',
      updatedAt: '2026-10-01T10:00:00Z',
    };

    const course2: LearningCourse = {
      id: 'crs-math-10',
      courseNumber: 'TGG-LMS-2026-000002',
      organizationId: orgId,
      campusId,
      academicYearId: 'ay-2026',
      termId: 'term-1',
      gradeId: 'grade-10',
      gradeName: 'Grade 10',
      classId: 'cls-10a',
      className: 'Grade 10-A',
      sectionId: 'sec-10a',
      sectionName: 'Section A',
      subjectId: 'sub-math',
      subjectName: 'Advanced Mathematics',
      teacherId: 'tch-002',
      teacherName: 'Prof. Julian Vance',
      courseCode: 'MTH-1002',
      title: 'Grade 10 Mathematics: Calculus Foundations & Vectors',
      description: 'Rigorous introduction to limits, differential rates of change, trigonometric applications, coordinate transformations, and vectors.',
      coverImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
      learningObjectives: [
        { id: 'lo-3', code: 'MTH.10.1', description: 'Evaluate limit behavior graphically and algebraically', expectedOutcome: 'Student evaluates indeterminate limits using factoring and conjugates', sequence: 1 },
        { id: 'lo-4', code: 'MTH.10.2', description: 'Calculate instantaneous velocity from displacement-time models', expectedOutcome: 'Student applies first derivatives to physical contexts', sequence: 2 },
      ],
      startDate: '2026-09-01',
      endDate: '2026-12-18',
      status: 'ACTIVE',
      visibility: 'CLASS_ONLY',
      completionRule: { type: 'ALL_LESSONS' },
      sequentialDrip: false,
      allowDiscussions: true,
      isArchived: false,
      createdBy: 'Prof. Julian Vance',
      createdAt: '2026-09-01T08:00:00Z',
      updatedAt: '2026-10-01T10:00:00Z',
    };

    this.courses = [course1, course2];

    // Modules
    const mod1: CourseModule = {
      id: 'mod-101',
      courseId: 'crs-sci-8',
      title: 'Module 1: Cellular Energetics & Photosynthesis',
      description: 'The biochemical mechanics of plant light harvesting and glucose synthesis.',
      order: 1,
      visibility: 'PUBLISHED',
      status: 'ACTIVE',
      createdAt: '2026-09-01T08:00:00Z',
      updatedAt: '2026-09-01T08:00:00Z',
    };

    const mod2: CourseModule = {
      id: 'mod-102',
      courseId: 'crs-sci-8',
      title: 'Module 2: Cellular Respiration & ATP Storage',
      description: 'Mitochondrial pathways, electron transport chain, and cellular gas exchange.',
      order: 2,
      visibility: 'PUBLISHED',
      status: 'ACTIVE',
      prerequisiteModuleId: 'mod-101',
      createdAt: '2026-09-05T08:00:00Z',
      updatedAt: '2026-09-05T08:00:00Z',
    };

    this.modules = [mod1, mod2];

    // Lessons
    const les1: LearningLesson = {
      id: 'les-201',
      lessonNumber: 'TGG-LES-2026-000001',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      moduleId: 'mod-101',
      title: 'Lesson 1.1: The Anatomy of a Chloroplast',
      summary: 'Explore thylakoid membranes, stroma, and the role of chlorophyll a & b in photon absorption.',
      learningObjectives: ['Identify chloroplast organelles', 'Explain chlorophyll excitation'],
      teacherInstructions: 'Begin with live pondweed elodea wet-mount microscopy before introducing light spectrum charts.',
      studentInstructions: 'Review textbook Chapter 4 pages 88-94 and record organelle diameters in your lab notebook.',
      estimatedMinutes: 45,
      scheduledDate: '2026-10-05',
      contentReferences: ['cnt-301', 'cnt-302'],
      activityReferences: ['act-401'],
      prerequisites: [],
      status: 'PUBLISHED',
      visibility: 'ENROLLED',
      version: 1,
      versionHistory: [
        {
          versionNumber: 1,
          summary: 'Explore thylakoid membranes, stroma, and the role of chlorophyll a & b in photon absorption.',
          learningObjectives: ['Identify chloroplast organelles', 'Explain chlorophyll excitation'],
          changeSummary: 'Initial publication',
          createdBy: 'Dr. Evelyn Reed',
          createdAt: '2026-09-02T10:00:00Z',
        },
      ],
      homeworkReferenceId: 'hw-sci-04',
      publishedAt: '2026-09-02T10:00:00Z',
      createdBy: 'Dr. Evelyn Reed',
      createdAt: '2026-09-01T09:00:00Z',
      updatedAt: '2026-09-02T10:00:00Z',
    };

    const les2: LearningLesson = {
      id: 'les-202',
      lessonNumber: 'TGG-LES-2026-000002',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      moduleId: 'mod-101',
      title: 'Lesson 1.2: Light-Dependent Reactions & Calvin Cycle',
      summary: 'Step-by-step molecular walk-through of Photosystem II, Photosystem I, ATP synthase and carbon fixation.',
      learningObjectives: ['Diagram the Calvin Cycle', 'Calculate ATP yield from water splitting'],
      teacherInstructions: 'Use physical ball-and-stick modeling kit during group work.',
      studentInstructions: 'Complete the simulation review before attempting the formative check.',
      estimatedMinutes: 50,
      scheduledDate: '2026-10-08',
      contentReferences: ['cnt-303'],
      activityReferences: ['act-402'],
      prerequisites: ['les-201'],
      status: 'PUBLISHED',
      visibility: 'ENROLLED',
      version: 1,
      versionHistory: [
        {
          versionNumber: 1,
          summary: 'Step-by-step molecular walk-through of Photosystem II, Photosystem I, ATP synthase and carbon fixation.',
          learningObjectives: ['Diagram the Calvin Cycle', 'Calculate ATP yield from water splitting'],
          changeSummary: 'Initial publication',
          createdBy: 'Dr. Evelyn Reed',
          createdAt: '2026-09-03T11:00:00Z',
        },
      ],
      publishedAt: '2026-09-03T11:00:00Z',
      createdBy: 'Dr. Evelyn Reed',
      createdAt: '2026-09-02T11:00:00Z',
      updatedAt: '2026-09-03T11:00:00Z',
    };

    this.lessons = [les1, les2];

    // Enrollments
    this.enrollments = [
      {
        id: 'enr-501',
        organizationId: orgId,
        campusId,
        courseId: 'crs-sci-8',
        studentId: 'stu-001',
        studentName: 'Aiden Montgomery',
        studentRollNumber: 'G8-01',
        gradeId: 'grade-8',
        classId: 'cls-8a',
        sectionId: 'sec-8a',
        status: 'ACTIVE',
        enrolledAt: '2026-09-01T08:00:00Z',
        overallProgressPercentage: 65,
      },
      {
        id: 'enr-502',
        organizationId: orgId,
        campusId,
        courseId: 'crs-sci-8',
        studentId: 'stu-002',
        studentName: 'Maya Chen',
        studentRollNumber: 'G8-02',
        gradeId: 'grade-8',
        classId: 'cls-8a',
        sectionId: 'sec-8a',
        status: 'ACTIVE',
        enrolledAt: '2026-09-01T08:00:00Z',
        overallProgressPercentage: 90,
      },
    ];

    this.saveToStorage();
  }
}

export const lmsCourseService = new LMSCourseService();

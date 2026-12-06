/**
 * The Great Garden School OS - LMS Lesson Plan Service
 * Phase 20A: Curricular Lesson Plans, Teaching Steps & Approval Workflow.
 */

import { LessonPlan, LessonPlanStatus, TeachingStep } from '../../types/lms';
import { UserSession } from '../../types/auth';
import { lmsAuditService } from './lmsAuditService';

class LMSLessonPlanService {
  private lessonPlans: LessonPlan[] = [];

  constructor() {
    this.loadFromStorage();
    if (this.lessonPlans.length === 0) {
      this.seedInitialPlans();
    }
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem('tgg_lms_lesson_plans');
        if (data) this.lessonPlans = JSON.parse(data);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_lesson_plans', JSON.stringify(this.lessonPlans));
      }
    } catch {
      // Memory fallback
    }
  }

  private generatePlanNumber(): string {
    const year = new Date().getFullYear();
    const count = this.lessonPlans.length + 1;
    return `TGG-LP-${year}-${count.toString().padStart(6, '0')}`;
  }

  public getLessonPlans(organizationId: string, campusId?: string, teacherId?: string): LessonPlan[] {
    return this.lessonPlans.filter((lp) => {
      if (lp.organizationId !== organizationId) return false;
      if (campusId && lp.campusId !== campusId) return false;
      if (teacherId && lp.teacherId !== teacherId) return false;
      return true;
    });
  }

  public getLessonPlanById(planId: string): LessonPlan | undefined {
    return this.lessonPlans.find((lp) => lp.id === planId);
  }

  public createLessonPlan(
    payload: Omit<LessonPlan, 'id' | 'planNumber' | 'status' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LessonPlan {
    const newPlan: LessonPlan = {
      ...payload,
      id: `lp-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      planNumber: this.generatePlanNumber(),
      status: 'DRAFT',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.lessonPlans.unshift(newPlan);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newPlan.organizationId,
        campusId: newPlan.campusId,
        action: 'LESSON_PLAN_CREATED',
        entity: 'LESSON_PLAN',
        entityId: newPlan.id,
        entityNumber: newPlan.planNumber,
        after: newPlan,
      },
      session
    );

    return newPlan;
  }

  public updateLessonPlan(planId: string, updates: Partial<LessonPlan>): LessonPlan | undefined {
    const idx = this.lessonPlans.findIndex((lp) => lp.id === planId);
    if (idx === -1) return undefined;

    this.lessonPlans[idx] = {
      ...this.lessonPlans[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    return this.lessonPlans[idx];
  }

  public submitLessonPlan(planId: string, session?: UserSession | null): LessonPlan | undefined {
    const plan = this.getLessonPlanById(planId);
    if (!plan) return undefined;

    plan.status = 'SUBMITTED';
    plan.updatedAt = new Date().toISOString();
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: plan.organizationId,
        campusId: plan.campusId,
        action: 'LESSON_PLAN_SUBMITTED',
        entity: 'LESSON_PLAN',
        entityId: planId,
        entityNumber: plan.planNumber,
      },
      session
    );

    return plan;
  }

  public approveLessonPlan(planId: string, reviewerNotes?: string, session?: UserSession | null): LessonPlan | undefined {
    const plan = this.getLessonPlanById(planId);
    if (!plan) return undefined;

    plan.status = 'APPROVED';
    plan.reviewerNotes = reviewerNotes || 'Approved by Academic Coordinator.';
    plan.approvedBy = session?.fullName || 'Academic Coordinator';
    plan.approvedAt = new Date().toISOString();
    plan.updatedAt = new Date().toISOString();
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: plan.organizationId,
        campusId: plan.campusId,
        action: 'LESSON_PLAN_APPROVED',
        entity: 'LESSON_PLAN',
        entityId: planId,
        entityNumber: plan.planNumber,
        reason: reviewerNotes,
      },
      session
    );

    return plan;
  }

  private seedInitialPlans() {
    const orgId = 'org-main';
    const campusId = 'campus-main';

    const p1: LessonPlan = {
      id: 'lp-801',
      planNumber: 'TGG-LP-2026-000001',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      subjectId: 'sub-science',
      subjectName: 'Physical & Natural Sciences',
      gradeId: 'grade-8',
      gradeName: 'Grade 8',
      classId: 'cls-8a',
      className: 'Grade 8-A',
      sectionId: 'sec-8a',
      sectionName: 'Section A',
      teacherId: 'tch-001',
      teacherName: 'Dr. Evelyn Reed',
      lessonDate: '2026-10-05',
      topic: 'Chloroplast Ultrastructure and Photolysis',
      learningObjectives: [
        'Diagram thylakoid membrane arrangement with 100% anatomical accuracy',
        'Demonstrate that O2 production depends directly on photon irradiance',
      ],
      priorKnowledge: 'Grade 7 plant cell structure and basic light wavelengths',
      materials: ['Light microscopes', 'Elodea leaf samples', 'Sodium bicarbonate water bath', 'Lux meters'],
      teachingSteps: [
        {
          step: 1,
          title: 'Anticipatory Hook & Prior Retrieval',
          durationMinutes: 10,
          description: 'Project dark versus light pondweed oxygen bubble rates.',
          teacherAction: 'Facilitate Socratic inquiry on bubble gas identity.',
          studentAction: 'Formulate testable hypothesis in lab notebook.',
        },
        {
          step: 2,
          title: 'Direct Instruction: Thylakoid Electron Flow',
          durationMinutes: 15,
          description: 'Present diagram of photosystem II reaction centers.',
          teacherAction: 'Annotate interactive board with photon absorption stages.',
          studentAction: 'Complete guided flow chart of proton gradients.',
        },
        {
          step: 3,
          title: 'Guided Laboratory Investigation',
          durationMinutes: 20,
          description: 'Wet mount preparation and live stomatal observing.',
          teacherAction: 'Circulate to verify microscope focus and slide safety.',
          studentAction: 'Capture eyepiece image and count chloroplast count per cell.',
        },
      ],
      differentiationNotes: 'High-contrast labeled diagrams for visual learners; paired peer support during wet-mount slide preparation.',
      assessmentCheckReference: 'Check for Understanding: 3-question formative exit ticket',
      homeworkReference: 'Worksheet 04: Photosystem Electron Cascade',
      reflection: 'Pacing was smooth; 85% of student pairs observed active cytoplasmic streaming.',
      status: 'APPROVED',
      approvedBy: 'Academic Coordinator Dr. Vance',
      approvedAt: '2026-10-03T09:00:00Z',
      createdAt: '2026-10-02T08:00:00Z',
      updatedAt: '2026-10-03T09:00:00Z',
    };

    this.lessonPlans = [p1];
    this.saveToStorage();
  }
}

export const lmsLessonPlanService = new LMSLessonPlanService();

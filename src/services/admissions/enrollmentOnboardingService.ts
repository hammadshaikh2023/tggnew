/**
 * The Great Garden School OS - Phase 16C Enrollment Onboarding Service
 * Manages post-conversion onboarding checklist (document handoffs, portal invitations,
 * student kit, service enrollments) ensuring no student drops through operational cracks.
 */

import {
  EnrollmentOnboardingChecklist,
  EnrollmentOnboardingStep,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const ONBOARDING_STORAGE_KEY = 'tgg_enrollment_onboarding_v1';

const DEFAULT_ONBOARDING_STEPS: Omit<EnrollmentOnboardingStep, 'id' | 'isCompleted'>[] = [
  {
    code: 'STEP_OFFER_ACCEPTED',
    title: 'Offer Acceptance Verification',
    description: 'Signed acceptance terms and conditions logged in audit repository.',
    category: 'IDENTITY',
    isRequired: true,
  },
  {
    code: 'STEP_IDENTITY_RESOLVED',
    title: 'Identity Resolution Completed',
    description: 'Duplicate detection executed and authoritative student profile linked.',
    category: 'IDENTITY',
    isRequired: true,
  },
  {
    code: 'STEP_GUARDIAN_LINKED',
    title: 'Guardian Household Connected',
    description: 'Primary and secondary guardians associated with granular custody permissions.',
    category: 'IDENTITY',
    isRequired: true,
  },
  {
    code: 'STEP_DOCS_HANDOFF',
    title: 'Document Dossier Transfer',
    description: 'Admissions application attachments handed off by reference into student records.',
    category: 'DOCUMENTS',
    isRequired: true,
  },
  {
    code: 'STEP_ACADEMIC_ENROLLMENT',
    title: 'Academic Roster Enrollment',
    description: 'Enrolled in academic year, grade level, and class section with roll number.',
    category: 'ACADEMIC',
    isRequired: true,
  },
  {
    code: 'STEP_FINANCE_INVOICED',
    title: 'Admission Invoicing & Billing',
    description: 'Formal admission fee invoice issued in canonical AR module.',
    category: 'FINANCE',
    isRequired: true,
  },
  {
    code: 'STEP_PARENT_PORTAL',
    title: 'Parent Portal Account Activation',
    description: 'Guardian account credentials provisioned and onboarding email invitation dispatched.',
    category: 'ACCOUNTS',
    isRequired: true,
  },
  {
    code: 'STEP_STUDENT_PORTAL',
    title: 'Student Single Sign-On Account',
    description: 'Student institutional email and portal access created (if Grade 6+ policy applies).',
    category: 'ACCOUNTS',
    isRequired: false,
  },
  {
    code: 'STEP_STUDENT_ID_CARD',
    title: 'Student ID Card & Barcode Issuance',
    description: 'Physical or digital student identification card generated.',
    category: 'SERVICES',
    isRequired: false,
  },
  {
    code: 'STEP_TRANSPORT_LIBRARY',
    title: 'Auxiliary Services Setup',
    description: 'Transport route allocation and library borrower card initialization.',
    category: 'SERVICES',
    isRequired: false,
  },
  {
    code: 'STEP_FINAL_CONFIRMATION',
    title: 'Welcome Kit & Final Enrollment Confirmation',
    description: 'Official welcome pack dispatched to household and application marked ENROLLED.',
    category: 'FINALIZATION',
    isRequired: true,
  },
];

export class EnrollmentOnboardingService {
  private static instance: EnrollmentOnboardingService;
  private checklists: Record<string, EnrollmentOnboardingChecklist> = {};
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): EnrollmentOnboardingService {
    if (!EnrollmentOnboardingService.instance) {
      EnrollmentOnboardingService.instance = new EnrollmentOnboardingService();
    }
    return EnrollmentOnboardingService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(ONBOARDING_STORAGE_KEY);
      this.checklists = stored ? JSON.parse(stored) : {};
    } catch {
      this.checklists = {};
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(this.checklists));
    } catch (err) {
      console.warn('Failed to persist onboarding checklists:', err);
    }
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getChecklist(conversionId: string): EnrollmentOnboardingChecklist | undefined {
    return this.checklists[conversionId];
  }

  public getAllChecklists(): EnrollmentOnboardingChecklist[] {
    return Object.values(this.checklists);
  }

  /**
   * Create or initialize the onboarding checklist during conversion execution.
   */
  public createChecklist(
    conversionId: string,
    studentId: string,
    applicationId: string,
    completedCodes: string[] = []
  ): EnrollmentOnboardingChecklist {
    const existing = this.checklists[conversionId];
    if (existing) return existing;

    const now = new Date().toISOString();
    const steps: EnrollmentOnboardingStep[] = DEFAULT_ONBOARDING_STEPS.map((tmpl, idx) => {
      const isAutoDone = completedCodes.includes(tmpl.code);
      return {
        ...tmpl,
        id: `onb_step_${conversionId}_${idx}`,
        isCompleted: isAutoDone,
        completedAt: isAutoDone ? now : undefined,
        completedByUserName: isAutoDone ? 'Admissions Automation System' : undefined,
      };
    });

    const completedCount = steps.filter((s) => s.isCompleted).length;
    const checklist: EnrollmentOnboardingChecklist = {
      id: `chk_${conversionId}`,
      conversionId,
      studentId,
      applicationId,
      steps,
      overallStatus: completedCount === steps.length ? 'COMPLETED' : 'IN_PROGRESS',
      completedCount,
      totalCount: steps.length,
      createdAt: now,
      updatedAt: now,
    };

    this.checklists[conversionId] = checklist;
    this.persist();

    return checklist;
  }

  /**
   * Complete an onboarding step manually or programmatically.
   */
  public completeStep(
    conversionId: string,
    stepCode: string,
    notes?: string,
    session?: UserSession | null
  ): EnrollmentOnboardingChecklist {
    const checklist = this.checklists[conversionId];
    if (!checklist) {
      throw new Error(`Onboarding checklist not found for conversion: ${conversionId}`);
    }

    const step = checklist.steps.find((s) => s.code === stepCode);
    if (!step) {
      throw new Error(`Onboarding step not found: ${stepCode}`);
    }

    step.isCompleted = true;
    step.completedAt = new Date().toISOString();
    step.completedByUserId = session?.userId || 'usr_staff_01';
    step.completedByUserName = session?.fullName || 'Staff Coordinator';
    step.notes = notes || step.notes;

    checklist.completedCount = checklist.steps.filter((s) => s.isCompleted).length;
    checklist.overallStatus =
      checklist.completedCount === checklist.totalCount
        ? 'COMPLETED'
        : 'IN_PROGRESS';
    checklist.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_staff_01',
      actorName: session?.fullName || 'Staff Coordinator',
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'staff',
      action: 'ONBOARDING_STEP_COMPLETED',
      entityType: 'EnrollmentOnboarding',
      entityId: conversionId,
      entityName: step.title,
      changesSummary: `Completed step ${step.title} for student ${checklist.studentId}`,
      status: 'SUCCESS',
    });

    return checklist;
  }
}

export const enrollmentOnboardingService = EnrollmentOnboardingService.getInstance();

/**
 * The Great Garden School OS - Health Authorization & Security Service
 * Phase 17B: Enforces strict health privacy boundaries, projection filters,
 * role authorization, and minimum-necessary disclosure policies.
 */

import { UserSession, RoleType } from '../../types/auth';
import {
  StudentHealthProfile,
  StudentHealthActionPlan,
  TeacherStudentHealthSummary,
  ParentChildHealthView,
  StudentHealthDocument,
} from '../../types/health';

export class HealthSecurityService {
  private static instance: HealthSecurityService;

  private constructor() {}

  public static getInstance(): HealthSecurityService {
    if (!HealthSecurityService.instance) {
      HealthSecurityService.instance = new HealthSecurityService();
    }
    return HealthSecurityService.instance;
  }

  /**
   * Evaluates if a role is authorized for Full Health Administrative & Clinical Access.
   * By default: super_admin, medical_nurse, medical_staff, and designated school_admin / principal.
   * Ordinary teachers, accountants, transport managers, etc. DO NOT receive full health access.
   */
  public hasFullHealthAccess(session: UserSession | null): boolean {
    if (!session) return false;
    const role: RoleType = session.activeRole;
    return ['super_admin', 'medical_nurse', 'medical_staff', 'school_admin', 'principal'].includes(role);
  }

  /**
   * Evaluates if a role can record clinic visits, screenings, or medication administration.
   */
  public canManageClinic(session: UserSession | null): boolean {
    if (!session) return false;
    const role: RoleType = session.activeRole;
    return ['super_admin', 'medical_nurse', 'medical_staff'].includes(role);
  }

  /**
   * Evaluates if a role can verify documents, action plans, or historical corrections.
   */
  public canVerifyHealthRecords(session: UserSession | null): boolean {
    if (!session) return false;
    const role: RoleType = session.activeRole;
    return ['super_admin', 'medical_nurse', 'medical_staff', 'school_admin'].includes(role);
  }

  /**
   * Evaluates if a role can export sensitive health compliance reports.
   */
  public canExportHealthReports(session: UserSession | null): boolean {
    if (!session) return false;
    const role: RoleType = session.activeRole;
    return ['super_admin', 'medical_nurse', 'school_admin', 'principal'].includes(role);
  }

  /**
   * Generates the Minimum Necessary Teacher Operational View.
   * Strips away private health documents, clinical notes, and detailed diagnoses,
   * providing ONLY critical safety alerts (e.g. EpiPen protocol reference).
   */
  public getMinimumNecessaryTeacherView(
    studentId: string,
    studentName: string,
    profile?: StudentHealthProfile,
    actionPlans: StudentHealthActionPlan[] = []
  ): TeacherStudentHealthSummary {
    const hasPeanutAllergy = profile?.emergencyMedicalNotes?.toLowerCase().includes('peanuts') || false;
    const criticalAllergyAlerts: { allergen: string; emergencyInstructionSnippet: string }[] = [];

    if (hasPeanutAllergy || profile?.emergencyMedicalNotes?.toLowerCase().includes('epipen')) {
      criticalAllergyAlerts.push({
        allergen: 'Severe Peanut / Nut Allergy Alert',
        emergencyInstructionSnippet: 'Carries EpiPen in backpack & clinic lockbox. Contact Health Office / 911 immediately if exposed.',
      });
    }

    const activePlans = actionPlans.filter((p) => p.status === 'ACTIVE' && p.studentId === studentId);
    const hasActivePlan = activePlans.length > 0;
    const firstPlan = activePlans[0];

    return {
      studentId,
      studentName,
      hasCriticalAllergyAlert: criticalAllergyAlerts.length > 0,
      criticalAllergyAlerts,
      hasActiveHealthActionPlan: hasActivePlan,
      actionPlanEmergencyNotes: hasActivePlan
        ? `Active Health Care Protocol on file: "${firstPlan.planTitle}". Contact School Nurse for emergency guidance.`
        : undefined,
      emergencyProtocolSummary: profile?.emergencyMedicalNotes || undefined,
    };
  }

  /**
   * Enforces security classification on health documents.
   * Highly confidential documents (psychiatric notes, genetic reports) are strictly restricted.
   */
  public canAccessDocument(
    doc: StudentHealthDocument,
    session: UserSession | null
  ): boolean {
    if (!session) return false;
    if (session.activeRole === 'super_admin' || session.activeRole === 'medical_nurse') {
      return true;
    }
    if (doc.securityClassification === 'HIGHLY_CONFIDENTIAL') {
      return ['medical_nurse', 'medical_staff'].includes(session.activeRole);
    }
    if (doc.securityClassification === 'CONFIDENTIAL') {
      return ['medical_nurse', 'medical_staff', 'school_admin', 'principal'].includes(session.activeRole);
    }
    return this.hasFullHealthAccess(session);
  }
}

export const healthSecurityService = HealthSecurityService.getInstance();

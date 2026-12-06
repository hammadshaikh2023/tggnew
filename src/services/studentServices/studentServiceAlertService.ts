/**
 * The Great Garden School OS - Student Service Alert Service
 * Scans live cases, referrals, support plans, and safeguarding records for operational SLA overdues,
 * immediate safety flags, and pending actions.
 */

import { StudentServiceAlert } from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentServiceCaseService } from './studentServiceCaseService';
import { studentReferralService } from './studentReferralService';
import { studentSupportPlanService } from './studentSupportPlanService';
import { studentSafeguardingService } from './studentSafeguardingService';
import { studentServiceCommunicationService } from './studentServiceCommunicationService';

export class StudentServiceAlertService {
  private static instance: StudentServiceAlertService;
  private alerts: StudentServiceAlert[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.runLiveScan();
  }

  public static getInstance(): StudentServiceAlertService {
    if (!StudentServiceAlertService.instance) {
      StudentServiceAlertService.instance = new StudentServiceAlertService();
    }
    return StudentServiceAlertService.instance;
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

  public runLiveScan(orgId: string = 'org_the_great_garden', campusId?: string, session?: UserSession | null): StudentServiceAlert[] {
    const alerts: StudentServiceAlert[] = [];
    const now = Date.now();

    const cases = studentServiceCaseService.getCases({ organizationId: orgId, campusId });
    const referrals = studentReferralService.getReferrals({ organizationId: orgId, campusId });
    const plans = studentSupportPlanService.getPlans({ organizationId: orgId, campusId });
    const comms = studentServiceCommunicationService.getCommunications();

    // 1. High/Critical cases with due dates past or near
    for (const c of cases) {
      if (c.status !== 'RESOLVED' && c.status !== 'CLOSED') {
        if (c.severity === 'CRITICAL') {
          alerts.push({
            id: `alt_crit_${c.id}`,
            organizationId: c.organizationId,
            campusId: c.campusId,
            campusName: c.campusName,
            category: 'HIGH_SEVERITY_PENDING',
            severity: 'CRITICAL',
            title: `Critical Severity Case #${c.caseNumber}`,
            description: `Active critical case for ${c.studentName} requires prioritized management oversight.`,
            entityType: 'StudentServiceCase',
            entityId: c.id,
            entityReference: `${c.caseNumber} - ${c.studentName}`,
            detectedAt: c.openedAt,
            isResolved: false,
            suggestedAction: 'Review case action plan and ensure assigned coordinator is actively engaged.',
          });
        }

        if (c.dueDate && new Date(c.dueDate).getTime() < now) {
          alerts.push({
            id: `alt_due_${c.id}`,
            organizationId: c.organizationId,
            campusId: c.campusId,
            campusName: c.campusName,
            category: 'CASE_SLA_OVERDUE',
            severity: 'WARNING',
            title: `Case #${c.caseNumber} Resolution Target Overdue`,
            description: `Target resolution due date was ${new Date(c.dueDate).toLocaleDateString()}. Status is currently ${c.status}.`,
            entityType: 'StudentServiceCase',
            entityId: c.id,
            entityReference: `${c.caseNumber} - ${c.studentName}`,
            detectedAt: new Date().toISOString(),
            isResolved: false,
            suggestedAction: 'Update target due date or schedule review meeting to close out pending actions.',
          });
        }
      }
    }

    // 2. Unreviewed referrals > 48h
    for (const ref of referrals) {
      if (ref.status === 'SUBMITTED') {
        const ageHours = (now - new Date(ref.submittedAt).getTime()) / (3600 * 1000);
        if (ageHours >= 24) {
          alerts.push({
            id: `alt_ref_${ref.id}`,
            organizationId: ref.organizationId,
            campusId: ref.campusId,
            campusName: ref.campusName,
            category: 'UNRESOLVED_REFERRAL',
            severity: ref.urgency === 'URGENT' || ref.urgency === 'IMMEDIATE_SAFETY' ? 'CRITICAL' : 'WARNING',
            title: `Pending Staff Referral #${ref.referralNumber}`,
            description: `Submitted by ${ref.referredByUserName} (${ref.referredByRole}) for ${ref.studentName}. Awaiting initial intake review.`,
            entityType: 'StudentServiceReferral',
            entityId: ref.id,
            entityReference: `${ref.referralNumber} - ${ref.studentName}`,
            detectedAt: ref.submittedAt,
            isResolved: false,
            suggestedAction: 'Accept referral into an active case or respond to referring teacher.',
          });
        }
      }
    }

    // 3. Support Plans with overdue review dates
    for (const plan of plans) {
      if (plan.status === 'ACTIVE' && plan.reviewDate) {
        if (new Date(plan.reviewDate).getTime() < now) {
          alerts.push({
            id: `alt_plan_${plan.id}`,
            organizationId: plan.organizationId,
            campusId: plan.campusId,
            campusName: plan.campusName,
            category: 'SUPPORT_PLAN_REVIEW_DUE',
            severity: 'WARNING',
            title: `Support Plan Review Due: #${plan.planNumber}`,
            description: `Review date was ${plan.reviewDate} for student ${plan.studentName}. Milestones require assessment.`,
            entityType: 'StudentSupportPlan',
            entityId: plan.id,
            entityReference: `${plan.planNumber} - ${plan.studentName}`,
            detectedAt: new Date().toISOString(),
            isResolved: false,
            suggestedAction: 'Convene review check-in and update milestone completion states.',
          });
        }
      }
    }

    // 4. Pending Parent Acknowledgments
    for (const com of comms) {
      if (com.acknowledgementRequired && com.acknowledgementStatus === 'PENDING') {
        const ageDays = (now - new Date(com.timestamp).getTime()) / (86400 * 1000);
        if (ageDays >= 3) {
          alerts.push({
            id: `alt_pcom_${com.id}`,
            organizationId: orgId,
            campusId: campusId || 'campus_tgg_main',
            campusName: 'Campus',
            category: 'PARENT_ACK_PENDING',
            severity: 'WARNING',
            title: `Parent Acknowledgment Pending (>3 Days)`,
            description: `${com.guardianName} has not yet acknowledged ${com.communicationType} regarding ${com.studentName}.`,
            entityType: 'StudentServiceCase',
            entityId: com.caseId,
            entityReference: `${com.studentName} (${com.guardianName})`,
            detectedAt: com.timestamp,
            isResolved: false,
            suggestedAction: 'Initiate follow-up phone call or dispatch portal reminder.',
          });
        }
      }
    }

    // 5. Safeguarding immediate safety flags (only if authorized)
    if (studentSafeguardingService.hasSafeguardingAccess(session || null)) {
      const concerns = studentSafeguardingService.getConcerns(session || null, { organizationId: orgId, campusId });
      for (const sg of concerns) {
        if (sg.status !== 'CLOSED' && sg.immediateSafetyFlag) {
          alerts.push({
            id: `alt_sg_${sg.id}`,
            organizationId: sg.organizationId,
            campusId: sg.campusId,
            campusName: sg.campusName,
            category: 'IMMEDIATE_SAFETY',
            severity: 'CRITICAL',
            title: `Urgent Safeguarding Welfare Flag: #${sg.concernNumber}`,
            description: `Active safeguarding concern for ${sg.studentName} has immediate safety flag enabled. Assigned to ${sg.assignedSafeguardingLeadName || 'Unassigned'}.`,
            entityType: 'SafeguardingConcern',
            entityId: sg.id,
            entityReference: `${sg.concernNumber} - ${sg.studentName}`,
            detectedAt: sg.reportedAt,
            isResolved: false,
            suggestedAction: 'Ensure designated safeguarding lead has prioritized this student immediately.',
          });
        }
      }
    }

    this.alerts = alerts;
    this.notify();
    return alerts;
  }

  public getAlerts(filter?: {
    organizationId?: string;
    campusId?: string;
    severity?: 'WARNING' | 'CRITICAL';
    category?: StudentServiceAlert['category'];
  }): StudentServiceAlert[] {
    let result = [...this.alerts];

    if (filter?.organizationId) {
      result = result.filter((a) => a.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((a) => a.campusId === filter.campusId);
    }
    if (filter?.severity) {
      result = result.filter((a) => a.severity === filter.severity);
    }
    if (filter?.category) {
      result = result.filter((a) => a.category === filter.category);
    }

    return result;
  }

  public resolveAlert(id: string, session: UserSession | null): void {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) return;

    alert.isResolved = true;
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedByUserName = session?.fullName || 'Staff Member';

    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: alert.id,
      entityName: alert.title,
      changesSummary: `Acknowledged and resolved student services operational alert: "${alert.title}"`,
      status: 'SUCCESS',
    });

    this.notify();
  }

  public acknowledgeAlert(id: string, session: UserSession | null): void {
    this.resolveAlert(id, session);
  }

  public dismissAlert(id: string, session: UserSession | null): void {
    this.resolveAlert(id, session);
  }
}

export const studentServiceAlertService = StudentServiceAlertService.getInstance();

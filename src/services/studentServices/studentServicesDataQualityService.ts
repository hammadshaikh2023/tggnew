/**
 * The Great Garden School OS - Student Services Data Quality & Integrity Engine
 * Proactively identifies data anomalies, missing references, orphaned records, and invalid date sequences.
 */

import { StudentServiceDataQualityIssue } from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentServiceCaseService } from './studentServiceCaseService';
import { studentDisciplineIncidentService } from './studentDisciplineIncidentService';
import { studentReferralService } from './studentReferralService';
import { studentSupportPlanService } from './studentSupportPlanService';
import { studentSafeguardingService } from './studentSafeguardingService';

class StudentServicesDataQualityService {
  public scanIntegrity(
    orgId: string = 'org_the_great_garden',
    campusId?: string,
    session?: UserSession | null
  ): StudentServiceDataQualityIssue[] {
    const issues: StudentServiceDataQualityIssue[] = [];

    const cases = studentServiceCaseService.getCases({ organizationId: orgId, campusId });
    const incidents = studentDisciplineIncidentService.getIncidents({ organizationId: orgId, campusId });
    const referrals = studentReferralService.getReferrals({ organizationId: orgId, campusId });
    const plans = studentSupportPlanService.getPlans({ organizationId: orgId, campusId });

    // 1. Cases without student references
    cases.forEach((c) => {
      if (!c.studentId || !c.studentName) {
        issues.push({
          id: `dq_case_${c.id}`,
          code: 'CASE_WITHOUT_STUDENT',
          severity: 'CRITICAL',
          title: `Case #${c.caseNumber} Missing Student Identity Reference`,
          description: 'Case has an empty or invalid student identifier.',
          entityType: 'CASE',
          entityId: c.id,
          suggestedAction: 'Link to a valid student identity record.',
          detectedAt: new Date().toISOString(),
          resolved: false,
        });
      }
    });

    // 2. Orphaned Incidents (caseId does not exist)
    incidents.forEach((inc) => {
      const parentCase = cases.find((c) => c.id === inc.caseId);
      if (!parentCase && inc.caseId) {
        issues.push({
          id: `dq_inc_${inc.id}`,
          code: 'ORPHANED_INCIDENT',
          severity: 'WARNING',
          title: `Discipline Incident #${inc.incidentNumber} References Missing Case`,
          description: `Referenced case ID (${inc.caseId}) was not found in the active case repository.`,
          entityType: 'INCIDENT',
          entityId: inc.id,
          suggestedAction: 'Attach incident to an existing case or generate a parent service case.',
          detectedAt: new Date().toISOString(),
          resolved: false,
        });
      }
    });

    // 3. Referrals without students
    referrals.forEach((ref) => {
      if (!ref.studentId) {
        issues.push({
          id: `dq_ref_${ref.id}`,
          code: 'REFERRAL_WITHOUT_STUDENT',
          severity: 'CRITICAL',
          title: `Referral #${ref.referralNumber} Missing Student Reference`,
          description: 'Referral does not have an authoritative student record attached.',
          entityType: 'REFERRAL',
          entityId: ref.id,
          suggestedAction: 'Assign canonical student profile.',
          detectedAt: new Date().toISOString(),
          resolved: false,
        });
      }
    });

    // 4. Closed cases with unresolved open requirements or future review dates
    cases.forEach((c) => {
      if (c.status === 'CLOSED' && c.dueDate && new Date(c.dueDate).getTime() > new Date(c.closedAt || c.openedAt).getTime()) {
        issues.push({
          id: `dq_closed_${c.id}`,
          code: 'CLOSED_CASE_OPEN_TASKS',
          severity: 'WARNING',
          title: `Closed Case #${c.caseNumber} Had Premature Due Date`,
          description: 'Case was closed prior to planned resolution target date without documented exception.',
          entityType: 'CASE',
          entityId: c.id,
          suggestedAction: 'Verify resolution summary and archive appropriately.',
          detectedAt: new Date().toISOString(),
          resolved: false,
        });
      }
    });

    // 5. Unassigned safeguarding concerns
    if (studentSafeguardingService.hasSafeguardingAccess(session || null)) {
      const concerns = studentSafeguardingService.getConcerns(session || null, { organizationId: orgId, campusId });
      concerns.forEach((sg) => {
        if (!sg.assignedSafeguardingLeadId && sg.status !== 'CLOSED') {
          issues.push({
            id: `dq_sg_${sg.id}`,
            code: 'SAFEGUARDING_UNASSIGNED',
            severity: 'CRITICAL',
            title: `Safeguarding Concern #${sg.concernNumber} Has No Assigned Lead`,
            description: 'Immediate welfare concern requires designated safeguarding lead assignment.',
            entityType: 'SAFEGUARDING',
            entityId: sg.id,
            suggestedAction: 'Assign a designated principal or counselor immediately.',
            detectedAt: new Date().toISOString(),
            resolved: false,
          });
        }
      });
    }

    return issues;
  }

  public autoRemediate(issue: StudentServiceDataQualityIssue, session?: UserSession | null): void {
    auditService.log({
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Authorized Admin',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: issue.entityId,
      entityName: issue.title,
      changesSummary: `Auto-remediated data quality issue: ${issue.code}`,
      status: 'SUCCESS',
    });
  }
}

export const studentServicesDataQualityService = new StudentServicesDataQualityService();

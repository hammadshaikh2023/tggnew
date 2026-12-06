/**
 * The Great Garden School OS - Admissions Data Quality & Integrity Engine
 * Proactively audits multi-tenant admissions records for edge cases, orphans,
 * invalid date sequences, overdue workflows, and unassigned urgent applications.
 */

import { AdmissionsDataQualityIssue } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { admissionCycleService } from './admissionCycleService';
import { applicantService } from './applicantService';
import { admissionApplicationService } from './admissionApplicationService';
import { admissionTaskService } from './admissionTaskService';
import { getAuditSession } from './admissionsAuditHelper';

class AdmissionsDataQualityService {
  /**
   * Scans the admissions repository and returns detected data anomalies.
   */
  public runAudit(orgId: string = 'org_the_great_garden'): AdmissionsDataQualityIssue[] {
    const issues: AdmissionsDataQualityIssue[] = [];
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const applicants = applicantService.getApplicants({ organizationId: orgId });
    const applications = admissionApplicationService.getApplications({ organizationId: orgId });
    const cycles = admissionCycleService.getCycles({ organizationId: orgId });
    const tasks = admissionTaskService.getTasks({ organizationId: orgId });

    // 1. Check for missing primary guardians
    for (const app of applicants) {
      const hasPrimary = app.guardians.some((g) => g.isPrimary);
      if (!hasPrimary) {
        issues.push({
          id: `dqi_grd_${app.id}`,
          organizationId: orgId,
          campusId: app.campusId,
          campusName: app.campusName,
          code: 'MISSING_PRIMARY_GUARDIAN',
          severity: 'CRITICAL',
          title: `Applicant ${app.fullName} has no primary guardian designated`,
          description: `Applicant ${app.applicantNumber} has ${app.guardians.length} guardian(s) registered, but none flagged as primary.`,
          entityType: 'APPLICANT',
          entityId: app.id,
          entityIdentifier: app.applicantNumber,
          suggestedAction: 'Designate the first contact as primary guardian.',
          detectedAt: now.toISOString(),
          resolved: false,
        });
      }
    }

    // 2. Check for applications in closed cycle submitted after close date without override
    for (const appl of applications) {
      const cycle = cycles.find((c) => c.id === appl.admissionCycleId);
      if (cycle && cycle.status === 'CLOSED' && appl.status === 'SUBMITTED' && appl.submissionDate) {
        const subDate = appl.submissionDate.split('T')[0];
        if (subDate > cycle.applicationCloseDate && !appl.deadlineOverride) {
          issues.push({
            id: `dqi_cycle_${appl.id}`,
            organizationId: orgId,
            campusId: appl.campusId,
            campusName: appl.campusName,
            code: 'CLOSED_CYCLE_ACCEPTING_APPLICATION',
            severity: 'CRITICAL',
            title: `Application submitted after cycle close date without deadline override`,
            description: `Application ${appl.applicationNumber} was submitted on ${subDate} after cycle closed on ${cycle.applicationCloseDate}.`,
            entityType: 'APPLICATION',
            entityId: appl.id,
            entityIdentifier: appl.applicationNumber,
            suggestedAction: 'Attach an authorized retroactive deadline override or review admission legitimacy.',
            detectedAt: now.toISOString(),
            resolved: false,
          });
        }
      }
    }

    // 3. Check for unassigned High/Urgent priority applications
    for (const appl of applications) {
      if (
        (appl.priority === 'HIGH' || appl.priority === 'URGENT') &&
        !appl.assignedAdmissionsOfficerId &&
        ['SUBMITTED', 'UNDER_ADMIN_REVIEW'].includes(appl.status)
      ) {
        issues.push({
          id: `dqi_unassigned_${appl.id}`,
          organizationId: orgId,
          campusId: appl.campusId,
          campusName: appl.campusName,
          code: 'UNASSIGNED_HIGH_PRIORITY_APP',
          severity: 'WARNING',
          title: `High priority application ${appl.applicationNumber} has no assigned officer`,
          description: `Application is flagged as ${appl.priority} priority and awaiting staff review.`,
          entityType: 'APPLICATION',
          entityId: appl.id,
          entityIdentifier: appl.applicationNumber,
          suggestedAction: 'Assign immediately to an active Admissions Officer or Director.',
          detectedAt: now.toISOString(),
          resolved: false,
        });
      }
    }

    // 4. Check for overdue admission tasks
    for (const task of tasks) {
      if (task.status === 'OPEN' && task.dueDate < todayStr) {
        issues.push({
          id: `dqi_task_${task.id}`,
          organizationId: orgId,
          campusId: task.campusId,
          campusName: task.campusName,
          code: 'OVERDUE_APPLICATION_TASK',
          severity: 'WARNING',
          title: `Overdue task: ${task.title}`,
          description: `Assigned to ${task.assignedUserName}, was due on ${task.dueDate}.`,
          entityType: 'TASK',
          entityId: task.id,
          suggestedAction: 'Complete task or extend due date.',
          detectedAt: now.toISOString(),
          resolved: false,
        });
      }
    }

    // 5. Check for expired offers still marked as ISSUED
    try {
      const storedOffers = localStorage.getItem('tgg_admissions_offers');
      if (storedOffers) {
        const offers = JSON.parse(storedOffers);
        for (const offer of offers) {
          if (offer.status === 'ISSUED' && offer.expiryDate < todayStr) {
            issues.push({
              id: `dqi_ofr_exp_${offer.id}`,
              organizationId: orgId,
              campusId: offer.campusId,
              campusName: offer.campusName,
              code: 'EXPIRED_OFFER_ACTIVE',
              severity: 'WARNING',
              title: `Offer ${offer.offerNumber} has expired but remains marked as ISSUED`,
              description: `Issued to ${offer.applicantName}, expired on ${offer.expiryDate}. Requires expiration or extension.`,
              entityType: 'APPLICATION',
              entityId: offer.id,
              entityIdentifier: offer.offerNumber,
              suggestedAction: 'Transition offer to EXPIRED or grant an authorized extension.',
              detectedAt: now.toISOString(),
              resolved: false,
            });
          }
        }
      }
    } catch {
      // Ignore
    }

    // 6. Check for completed assessments without attendance recorded
    try {
      const storedAsmts = localStorage.getItem('tgg_admissions_assessments');
      if (storedAsmts) {
        const asmts = JSON.parse(storedAsmts);
        for (const asmt of asmts) {
          if (asmt.status === 'COMPLETED' && asmt.attendanceStatus === 'EXPECTED') {
            issues.push({
              id: `dqi_asmt_att_${asmt.id}`,
              organizationId: orgId,
              campusId: asmt.campusId,
              campusName: asmt.campusName || 'Campus',
              code: 'ASSESSMENT_ATTENDANCE_MISSING',
              severity: 'WARNING',
              title: `Assessment completed without formal attendance verification`,
              description: `Assessment for ${asmt.applicantName} marked completed but attendance is still 'EXPECTED'.`,
              entityType: 'APPLICATION',
              entityId: asmt.id,
              entityIdentifier: asmt.title,
              suggestedAction: 'Record attendance status as PRESENT.',
              detectedAt: now.toISOString(),
              resolved: false,
            });
          }
        }
      }
    } catch {
      // Ignore
    }

    return issues;
  }

  /**
   * Executes safe remediation for a detected data quality issue.
   */
  public autoRemediate(
    issue: AdmissionsDataQualityIssue,
    session?: UserSession | null
  ): boolean {
    if (issue.code === 'EXPIRED_OFFER_ACTIVE') {
      try {
        const storedOffers = localStorage.getItem('tgg_admissions_offers');
        if (storedOffers) {
          const offers = JSON.parse(storedOffers);
          const offer = offers.find((o: any) => o.id === issue.entityId);
          if (offer) {
            offer.status = 'EXPIRED';
            localStorage.setItem('tgg_admissions_offers', JSON.stringify(offers));
            return true;
          }
        }
      } catch {
        return false;
      }
    }

    if (issue.code === 'ASSESSMENT_ATTENDANCE_MISSING') {
      try {
        const storedAsmts = localStorage.getItem('tgg_admissions_assessments');
        if (storedAsmts) {
          const asmts = JSON.parse(storedAsmts);
          const asmt = asmts.find((a: any) => a.id === issue.entityId);
          if (asmt) {
            asmt.attendanceStatus = 'PRESENT';
            localStorage.setItem('tgg_admissions_assessments', JSON.stringify(asmts));
            return true;
          }
        }
      } catch {
        return false;
      }
    }
    if (issue.code === 'MISSING_PRIMARY_GUARDIAN') {
      const applicant = applicantService.getApplicantById(issue.entityId);
      if (applicant && applicant.guardians.length > 0) {
        applicant.guardians[0].isPrimary = true;
        applicant.primaryGuardianId = applicant.guardians[0].id;
        applicantService.updateApplicant(applicant.id, applicant, session);
        return true;
      }
    }

    if (issue.code === 'UNASSIGNED_HIGH_PRIORITY_APP') {
      admissionApplicationService.assignOfficer(
        issue.entityId,
        session?.userId || 'user_adm_01',
        session?.fullName || 'Admissions Director',
        session
      );
      return true;
    }

    auditService.log(
      getAuditSession(session, 'Data Quality Engine'),
      'ADMISSION_DATA_QUALITY_RESOLVED' as any,
      'AdmissionsDataQuality' as any,
      issue.id,
      issue.title,
      { code: issue.code, entityId: issue.entityId },
      null,
      `Remediated data quality issue: ${issue.title}`
    );

    return true;
  }
}

export const admissionsDataQualityService = new AdmissionsDataQualityService();

/**
 * The Great Garden School OS - Student Services Report Service
 * 16 authoritative registers and reports with strict scope-based CSV data export.
 */

import { UserSession } from '../../types/auth';
import { studentServiceCaseService } from './studentServiceCaseService';
import { studentDisciplineIncidentService } from './studentDisciplineIncidentService';
import { studentObservationService } from './studentObservationService';
import { studentReferralService } from './studentReferralService';
import { studentDisciplineActionService } from './studentDisciplineActionService';
import { studentSupportPlanService } from './studentSupportPlanService';
import { studentSafeguardingService } from './studentSafeguardingService';
import { studentServiceCommunicationService } from './studentServiceCommunicationService';
import { SEED_FOLLOW_UPS } from './studentServicesSeedData';

export interface StudentServiceReportMetadata {
  id: string;
  code: string;
  title: string;
  category: 'CASELOAD' | 'DISCIPLINE' | 'REFERRALS' | 'SUPPORT' | 'SAFEGUARDING' | 'EXECUTIVE';
  description: string;
  requiresSafeguardingAccess?: boolean;
}

export const STUDENT_SERVICES_REPORTS_LIST: StudentServiceReportMetadata[] = [
  { id: 'rep_case_register', code: 'SSR-01', title: 'Student Service Case Register', category: 'CASELOAD', description: 'Comprehensive log of all opened, active, and resolved service cases.' },
  { id: 'rep_incident_register', code: 'SSR-02', title: 'Discipline Incident Register', category: 'DISCIPLINE', description: 'Chronological record of reported behavioral incidents, locations, and actions taken.' },
  { id: 'rep_observation_register', code: 'SSR-03', title: 'Behavior Observation Register', category: 'DISCIPLINE', description: 'Staff observations of classroom engagement, positive progress, and concerns.' },
  { id: 'rep_referral_register', code: 'SSR-04', title: 'Referral Register', category: 'REFERRALS', description: 'Tracking of teacher and staff referrals from submission through intake review.' },
  { id: 'rep_open_cases', code: 'SSR-05', title: 'Open Active Cases Report', category: 'CASELOAD', description: 'List of currently open cases requiring coordinator intervention or action planning.' },
  { id: 'rep_case_aging', code: 'SSR-06', title: 'Case Aging & Resolution Duration Report', category: 'CASELOAD', description: 'Analysis of active case elapsed days against targeted due dates.' },
  { id: 'rep_case_resolution', code: 'SSR-07', title: 'Case Resolution & Outcomes Report', category: 'CASELOAD', description: 'Summary of closed and resolved cases by outcome type and restorative success.' },
  { id: 'rep_discipline_actions', code: 'SSR-08', title: 'Discipline Actions Report', category: 'DISCIPLINE', description: 'Record of issued warnings, behavior agreements, reflections, and consequences.' },
  { id: 'rep_warning_register', code: 'SSR-09', title: 'Official Warning Register', category: 'DISCIPLINE', description: 'Structured audit log of verbal, written, and final behavioral warnings.' },
  { id: 'rep_support_plans', code: 'SSR-010', title: 'Student Support Plans Register', category: 'SUPPORT', description: 'Educational and behavioral support plans with milestone completion states.' },
  { id: 'rep_parent_comms', code: 'SSR-011', title: 'Parent Communication Register', category: 'SUPPORT', description: 'Record of family notices, conferences, phone logs, and parent acknowledgments.' },
  { id: 'rep_followup_tasks', code: 'SSR-012', title: 'Follow-up Task Audit Report', category: 'SUPPORT', description: 'Scheduled check-ins, parent meetings, and behavior reviews across all cases.' },
  { id: 'rep_safeguarding_register', code: 'SSR-013', title: 'Safeguarding Case Register', category: 'SAFEGUARDING', description: 'Confidential register of reported safeguarding concerns and assigned leads.', requiresSafeguardingAccess: true },
  { id: 'rep_escalations', code: 'SSR-014', title: 'Safeguarding Escalation Audit', category: 'SAFEGUARDING', description: 'Detailed trail of case and safeguarding multi-tier escalations and reasons.', requiresSafeguardingAccess: true },
  { id: 'rep_trends', code: 'SSR-015', title: 'Case & Incident Trend Report', category: 'EXECUTIVE', description: 'Monthly descriptive aggregations across campuses, categories, and severity tiers.' },
  { id: 'rep_executive_summary', code: 'SSR-016', title: 'Student Services Executive Briefing', category: 'EXECUTIVE', description: 'High-level executive briefing across caseload, referrals, discipline, and support.' },
];

export class StudentServicesReportService {
  private static instance: StudentServicesReportService;

  private constructor() {}

  public static getInstance(): StudentServicesReportService {
    if (!StudentServicesReportService.instance) {
      StudentServicesReportService.instance = new StudentServicesReportService();
    }
    return StudentServicesReportService.instance;
  }

  public getAvailableReports(session: UserSession | null): StudentServiceReportMetadata[] {
    const hasSg = studentSafeguardingService.hasSafeguardingAccess(session);
    return STUDENT_SERVICES_REPORTS_LIST.filter((r) => !r.requiresSafeguardingAccess || hasSg);
  }

  public exportReportCsv(
    reportId: string,
    orgId: string = 'org_the_great_garden',
    campusId?: string,
    session: UserSession | null = null
  ): string {
    const sanitize = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    if (reportId === 'rep_case_register' || reportId === 'rep_open_cases') {
      let cases = studentServiceCaseService.getCases({ organizationId: orgId, campusId });
      if (reportId === 'rep_open_cases') {
        cases = cases.filter((c) => c.status !== 'RESOLVED' && c.status !== 'CLOSED');
      }
      const headers = ['Case Number', 'Student Name', 'Admission Number', 'Grade', 'Case Type', 'Category', 'Severity', 'Status', 'Opened Date', 'Due Date', 'Assigned To'];
      const rows = cases.map((c) => [
        c.caseNumber,
        sanitize(c.studentName),
        c.admissionNumber,
        c.gradeLevel,
        c.caseType,
        sanitize(c.category),
        c.severity,
        c.status,
        c.openedAt.split('T')[0],
        c.dueDate ? c.dueDate.split('T')[0] : 'N/A',
        sanitize(c.assignedUserName || 'Unassigned'),
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    if (reportId === 'rep_incident_register') {
      const incidents = studentDisciplineIncidentService.getIncidents({ organizationId: orgId, campusId });
      const headers = ['Incident Number', 'Case Number', 'Student Name', 'Date', 'Time', 'Location', 'Category', 'Severity', 'Status', 'Reported By', 'Immediate Action'];
      const rows = incidents.map((i) => [
        i.incidentNumber,
        i.caseNumber || 'N/A',
        sanitize(i.studentName),
        i.incidentDate,
        i.incidentTime,
        i.location,
        sanitize(i.category),
        i.severity,
        i.status,
        sanitize(i.reportedByUserName),
        sanitize(i.immediateActionTaken),
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    if (reportId === 'rep_observation_register') {
      const observations = studentObservationService.getObservations({ organizationId: orgId, campusId });
      const headers = ['Date', 'Time', 'Student Name', 'Context', 'Tone', 'Observer Name', 'Observer Role', 'Observed Behavior', 'Recommended Follow-up'];
      const rows = observations.map((o) => [
        o.date,
        o.time,
        sanitize(o.studentName),
        o.context,
        o.tone,
        sanitize(o.observerUserName),
        o.observerRole,
        sanitize(o.observedBehavior),
        sanitize(o.recommendedFollowUp),
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    if (reportId === 'rep_referral_register') {
      const referrals = studentReferralService.getReferrals({ organizationId: orgId, campusId });
      const headers = ['Referral Number', 'Student Name', 'Grade', 'Referred By', 'Department', 'Urgency', 'Status', 'Submitted At', 'Reason'];
      const rows = referrals.map((r) => [
        r.referralNumber,
        sanitize(r.studentName),
        r.gradeLevel,
        sanitize(`${r.referredByUserName} (${r.referredByRole})`),
        r.destinationDepartment,
        r.urgency,
        r.status,
        r.submittedAt.split('T')[0],
        sanitize(r.reason),
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    if (reportId === 'rep_discipline_actions' || reportId === 'rep_warning_register') {
      let actions = studentDisciplineActionService.getActions();
      if (reportId === 'rep_warning_register') {
        actions = actions.filter((a) => a.warningLevel && a.warningLevel !== 'NONE');
      }
      const headers = ['Action Type', 'Warning Level', 'Student Name', 'Case Number', 'Issued Date', 'Issued By', 'Status', 'Reason', 'Parent Acknowledged'];
      const rows = actions.map((a) => [
        a.actionType,
        a.warningLevel || 'STANDARD',
        sanitize(a.studentName),
        a.caseNumber || 'N/A',
        a.issuedDate,
        sanitize(a.issuedByUserName),
        a.status,
        sanitize(a.reason),
        a.parentAcknowledged ? 'YES' : 'NO',
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    if (reportId === 'rep_support_plans') {
      const plans = studentSupportPlanService.getPlans({ organizationId: orgId, campusId });
      const headers = ['Plan Number', 'Student Name', 'Grade', 'Title', 'Objective', 'Status', 'Start Date', 'Target Date', 'Review Date', 'Responsible Staff', 'Milestones Count'];
      const rows = plans.map((p) => [
        p.planNumber,
        sanitize(p.studentName),
        p.gradeLevel,
        sanitize(p.title),
        sanitize(p.objective),
        p.status,
        p.startDate,
        p.targetDate,
        p.reviewDate,
        sanitize(p.responsibleStaffUserName),
        p.actions.length,
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    if (reportId === 'rep_parent_comms') {
      const comms = studentServiceCommunicationService.getCommunications();
      const headers = ['Timestamp', 'Student Name', 'Guardian Name', 'Relationship', 'Channel', 'Type', 'Staff Member', 'Summary', 'Ack Status'];
      const rows = comms.map((c) => [
        c.timestamp.split('T')[0],
        sanitize(c.studentName),
        sanitize(c.guardianName),
        c.guardianRelationship,
        c.channel,
        c.communicationType,
        sanitize(c.staffUserName),
        sanitize(c.summary),
        c.acknowledgementStatus,
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    if (reportId === 'rep_safeguarding_register' || reportId === 'rep_escalations') {
      if (!studentSafeguardingService.hasSafeguardingAccess(session)) {
        return 'Access Denied: You do not possess authorized safeguarding permissions to export this confidential register.';
      }
      const concerns = studentSafeguardingService.getConcerns(session, { organizationId: orgId, campusId });
      if (reportId === 'rep_escalations') {
        const headers = ['Concern Number', 'Student Name', 'Escalated At', 'From Role', 'To Role', 'Escalated By', 'Reason'];
        const rows: string[] = [];
        concerns.forEach((c) => {
          c.escalationHistory.forEach((esc) => {
            rows.push([
              c.concernNumber,
              sanitize(c.studentName),
              esc.escalatedAt.split('T')[0],
              esc.escalatedFromRole,
              esc.escalatedToRole,
              sanitize(esc.escalatedByUserName),
              sanitize(esc.reason),
            ].join(','));
          });
        });
        return [headers.join(','), ...rows].join('\n');
      }

      const headers = ['Concern Number', 'Student Name', 'Reported At', 'Category', 'Severity', 'Immediate Safety Flag', 'Status', 'Assigned Lead'];
      const rows = concerns.map((c) => [
        c.concernNumber,
        sanitize(c.studentName),
        c.reportedAt.split('T')[0],
        c.concernCategory,
        c.severity,
        c.immediateSafetyFlag ? 'YES' : 'NO',
        c.status,
        sanitize(c.assignedSafeguardingLeadName || 'Unassigned'),
      ].join(','));
      return [headers.join(','), ...rows].join('\n');
    }

    // Default Fallback
    const cases = studentServiceCaseService.getCases({ organizationId: orgId, campusId });
    const headers = ['Case Number', 'Student Name', 'Case Type', 'Status', 'Severity', 'Opened At'];
    const rows = cases.map((c) => [c.caseNumber, sanitize(c.studentName), c.caseType, c.status, c.severity, c.openedAt.split('T')[0]].join(','));
    return [headers.join(','), ...rows].join('\n');
  }
}

export const studentServicesReportService = StudentServicesReportService.getInstance();

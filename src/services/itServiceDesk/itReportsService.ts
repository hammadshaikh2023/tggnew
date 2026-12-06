/**
 * The Great Garden School OS - IT Service Desk Reporting Engine
 * Phase 19D: 30 Enterprise IT Reports covering Tickets, SLAs, Incidents,
 * Outages, Service Requests, Problems, Changes, Licenses, Assets, and Audits.
 */

import { ITReportMetadata } from '../../types/itServiceDesk';
import { itTicketService } from './itTicketService';
import { itServiceRequestService } from './itServiceRequestService';
import { itIncidentOutageService } from './itIncidentOutageService';
import { itProblemChangeService } from './itProblemChangeService';
import { itSoftwareLicenseService } from './itSoftwareLicenseService';
import { itKnowledgeService } from './itKnowledgeService';
import { SEED_TECHNICIANS, SEED_DATA_QUALITY_ISSUES } from '../../db/itServiceDeskSeeds';

export const IT_REPORTS_REGISTRY: ITReportMetadata[] = [
  { id: 'rep-01', code: 'IT-RPT-01', title: '1. IT Ticket Register', category: 'TICKETS', description: 'Comprehensive log of all submitted IT support tickets across statuses and priorities.' },
  { id: 'rep-02', code: 'IT-RPT-02', title: '2. Open Ticket Report', category: 'TICKETS', description: 'Active backlog of unresolved tickets requiring triage or in-progress resolution.' },
  { id: 'rep-03', code: 'IT-RPT-03', title: '3. Ticket Aging Report', category: 'TICKETS', description: 'Duration analysis of open tickets grouped by age brackets (<24h, 24-48h, 3-7d, >7d).' },
  { id: 'rep-04', code: 'IT-RPT-04', title: '4. Ticket Priority Report', category: 'TICKETS', description: 'Breakdown of tickets by urgency/impact classification (Critical, Urgent, High, Normal, Low).' },
  { id: 'rep-05', code: 'IT-RPT-05', title: '5. Ticket by Campus Report', category: 'TICKETS', description: 'Volume and density of support requests partitioned by campus location.' },
  { id: 'rep-06', code: 'IT-RPT-06', title: '6. Ticket by Service Report', category: 'TICKETS', description: 'Support ticket distribution by technology category and academic service.' },
  { id: 'rep-07', code: 'IT-RPT-07', title: '7. Incident Register', category: 'INCIDENTS_OUTAGES', description: 'Log of all technological disruptions, service degradations, and system failures.' },
  { id: 'rep-08', code: 'IT-RPT-08', title: '8. Major Incident Report', category: 'INCIDENTS_OUTAGES', description: 'High-severity SEV-1 incidents invoking formal Incident Command and post-incident reviews.' },
  { id: 'rep-09', code: 'IT-RPT-09', title: '9. Outage Register', category: 'INCIDENTS_OUTAGES', description: 'Record of all technology outages, start timestamps, and estimated restorations.' },
  { id: 'rep-10', code: 'IT-RPT-10', title: '10. Outage Duration Report', category: 'INCIDENTS_OUTAGES', description: 'Downtime metrics and Mean Time to Restoration (MTTR) by affected service.' },
  { id: 'rep-11', code: 'IT-RPT-11', title: '11. SLA Performance Report', category: 'SLA', description: 'Percentage compliance against target response and resolution hours.' },
  { id: 'rep-12', code: 'IT-RPT-12', title: '12. SLA Breach Report', category: 'SLA', description: 'Audit log of tickets that exceeded configured SLA time windows.' },
  { id: 'rep-13', code: 'IT-RPT-13', title: '13. Service Request Register', category: 'TICKETS', description: 'Log of all formal hardware/software requisitions submitted through the Service Catalog.' },
  { id: 'rep-14', code: 'IT-RPT-14', title: '14. Service Request Aging', category: 'TICKETS', description: 'Pending approval and fulfillment lead times for catalog requests.' },
  { id: 'rep-15', code: 'IT-RPT-15', title: '15. Technician Assignment Report', category: 'OPERATIONS', description: 'Active ticket counts, closed counts, and current queues per technician.' },
  { id: 'rep-16', code: 'IT-RPT-16', title: '16. Team Work Queue Report', category: 'OPERATIONS', description: 'Backlog allocation across Help Desk, AV, Network, and Systems teams.' },
  { id: 'rep-17', code: 'IT-RPT-17', title: '17. Problem Register', category: 'PROBLEMS_CHANGES', description: 'Identified root cause problems and recurring technological defect records.' },
  { id: 'rep-18', code: 'IT-RPT-18', title: '18. Recurring Problem Report', category: 'PROBLEMS_CHANGES', description: 'Analysis of multiple incidents linked to single known errors and hardware bottlenecks.' },
  { id: 'rep-19', code: 'IT-RPT-19', title: '19. Change Request Register', category: 'PROBLEMS_CHANGES', description: 'Log of all Request for Change (RFC) submissions and CAB approvals.' },
  { id: 'rep-20', code: 'IT-RPT-20', title: '20. Change Completion Report', category: 'PROBLEMS_CHANGES', description: 'Audit of successfully implemented infrastructure changes and validation results.' },
  { id: 'rep-21', code: 'IT-RPT-21', title: '21. Failed Change Report', category: 'PROBLEMS_CHANGES', description: 'Changes that encountered errors or triggered emergency backout / rollback procedures.' },
  { id: 'rep-22', code: 'IT-RPT-22', title: '22. Software Product Register', category: 'LICENSES_ASSETS', description: 'Catalog of approved academic and institutional software packages in use.' },
  { id: 'rep-23', code: 'IT-RPT-23', title: '23. Software License Register', category: 'LICENSES_ASSETS', description: 'License contracts, purchase references, license keys policy, and seat counts.' },
  { id: 'rep-24', code: 'IT-RPT-24', title: '24. License Expiry Report', category: 'LICENSES_ASSETS', description: 'Upcoming subscription expirations partitioned by 90, 60, and 30-day horizons.' },
  { id: 'rep-25', code: 'IT-RPT-25', title: '25. License Utilization Report', category: 'LICENSES_ASSETS', description: 'Seat assignment ratios (purchased vs assigned vs available) to prevent waste.' },
  { id: 'rep-26', code: 'IT-RPT-26', title: '26. IT Asset Support History', category: 'LICENSES_ASSETS', description: 'Cross-reference of tickets and incidents linked to specific SchoolAsset tags.' },
  { id: 'rep-27', code: 'IT-RPT-27', title: '27. Warranty Expiry Report', category: 'LICENSES_ASSETS', description: 'Hardware warranty and vendor AMC termination milestones.' },
  { id: 'rep-28', code: 'IT-RPT-28', title: '28. IT Vendor Support Report', category: 'OPERATIONS', description: 'Service contracts, ISP leased lines, and third-party response commitments.' },
  { id: 'rep-29', code: 'IT-RPT-29', title: '29. Knowledge Base Register', category: 'OPERATIONS', description: 'Published support articles, view counts, audience access, and helpful ratings.' },
  { id: 'rep-30', code: 'IT-RPT-30', title: '30. IT Data Quality Report', category: 'OPERATIONS', description: 'Integrity scan of unassigned tickets, expired licenses, and orphaned linkages.' },
];

export interface ReportQueryResult {
  headers: string[];
  rows: Array<Record<string, string | number>>;
  totalCount: number;
}

export class ITReportsService {
  public generateReport(
    reportId: string,
    organizationId: string
  ): ReportQueryResult {
    const tickets = itTicketService.getTickets(organizationId);
    const requests = itServiceRequestService.getRequests(organizationId);
    const incidents = itIncidentOutageService.getIncidents(organizationId);
    const outages = itIncidentOutageService.getOutages(organizationId);
    const problems = itProblemChangeService.getProblems(organizationId);
    const changes = itProblemChangeService.getChanges(organizationId);
    const licenses = itSoftwareLicenseService.getLicenses(organizationId);
    const products = itSoftwareLicenseService.getProducts();
    const articles = itKnowledgeService.getArticles();
    const contracts = itSoftwareLicenseService.getContracts(organizationId);

    switch (reportId) {
      case 'rep-01': // 1. IT Ticket Register
        return {
          headers: ['Ticket #', 'Title', 'Type', 'Priority', 'Status', 'Requester', 'Created'],
          rows: tickets.map((t) => ({
            'Ticket #': t.ticketNumber,
            Title: t.title,
            Type: t.type,
            Priority: t.priority,
            Status: t.status,
            Requester: t.requesterName,
            Created: t.createdAt.split('T')[0],
          })),
          totalCount: tickets.length,
        };

      case 'rep-02': // 2. Open Ticket Report
        const openTickets = tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED' && t.status !== 'CANCELLED');
        return {
          headers: ['Ticket #', 'Title', 'Priority', 'Status', 'Assigned Tech', 'Location'],
          rows: openTickets.map((t) => ({
            'Ticket #': t.ticketNumber,
            Title: t.title,
            Priority: t.priority,
            Status: t.status,
            'Assigned Tech': t.assignedTechnicianName || 'Unassigned',
            Location: t.location,
          })),
          totalCount: openTickets.length,
        };

      case 'rep-03': // 3. Ticket Aging Report
        return {
          headers: ['Ticket #', 'Title', 'Created Date', 'Age Category', 'Status', 'Priority'],
          rows: tickets.map((t) => {
            const ageDays = Math.floor((Date.now() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60 * 24));
            let bracket = '< 24 Hours';
            if (ageDays >= 7) bracket = '> 7 Days';
            else if (ageDays >= 3) bracket = '3 - 7 Days';
            else if (ageDays >= 1) bracket = '24 - 48 Hours';
            return {
              'Ticket #': t.ticketNumber,
              Title: t.title,
              'Created Date': t.createdAt.split('T')[0],
              'Age Category': bracket,
              Status: t.status,
              Priority: t.priority,
            };
          }),
          totalCount: tickets.length,
        };

      case 'rep-04': // 4. Ticket Priority Report
        return {
          headers: ['Ticket #', 'Priority', 'Impact', 'Urgency', 'Service', 'Status'],
          rows: tickets.map((t) => ({
            'Ticket #': t.ticketNumber,
            Priority: t.priority,
            Impact: t.impact,
            Urgency: t.urgency,
            Service: t.service,
            Status: t.status,
          })),
          totalCount: tickets.length,
        };

      case 'rep-05': // 5. Ticket by Campus
        return {
          headers: ['Campus', 'Ticket #', 'Title', 'Type', 'Status'],
          rows: tickets.map((t) => ({
            Campus: t.campusName,
            'Ticket #': t.ticketNumber,
            Title: t.title,
            Type: t.type,
            Status: t.status,
          })),
          totalCount: tickets.length,
        };

      case 'rep-06': // 6. Ticket by Service
        return {
          headers: ['Service', 'Category', 'Ticket #', 'Priority', 'Status'],
          rows: tickets.map((t) => ({
            Service: t.service,
            Category: t.category,
            'Ticket #': t.ticketNumber,
            Priority: t.priority,
            Status: t.status,
          })),
          totalCount: tickets.length,
        };

      case 'rep-07': // 7. Incident Register
        return {
          headers: ['Incident #', 'Title', 'Severity', 'Status', 'Impact', 'Reported At'],
          rows: incidents.map((i) => ({
            'Incident #': i.incidentNumber,
            Title: i.title,
            Severity: i.severity,
            Status: i.status,
            Impact: i.impact,
            'Reported At': i.reportedAt.split('T')[0],
          })),
          totalCount: incidents.length,
        };

      case 'rep-08': // 8. Major Incident Report
        const majors = incidents.filter((i) => !!i.majorIncidentDetails?.isMajorIncident);
        return {
          headers: ['Incident #', 'Title', 'Commander', 'Technical Lead', 'Impacted Users', 'Status'],
          rows: majors.map((i) => ({
            'Incident #': i.incidentNumber,
            Title: i.title,
            Commander: i.majorIncidentDetails?.incidentCommander || 'N/A',
            'Technical Lead': i.majorIncidentDetails?.technicalLead || 'N/A',
            'Impacted Users': i.majorIncidentDetails?.impactedUserCountEstimated || 0,
            Status: i.status,
          })),
          totalCount: majors.length,
        };

      case 'rep-09': // 9. Outage Register
        return {
          headers: ['Outage #', 'Service', 'Cause Category', 'Status', 'Start Time', 'Est. Restoration'],
          rows: outages.map((o) => ({
            'Outage #': o.outageNumber,
            Service: o.service,
            'Cause Category': o.causeCategory,
            Status: o.status,
            'Start Time': o.startTime.split('T')[0],
            'Est. Restoration': o.estimatedRestoration.split('T')[0],
          })),
          totalCount: outages.length,
        };

      case 'rep-10': // 10. Outage Duration Report
        return {
          headers: ['Outage #', 'Service', 'Status', 'Planned?', 'Duration Minutes'],
          rows: outages.map((o) => {
            const start = new Date(o.startTime).getTime();
            const end = o.actualRestoration ? new Date(o.actualRestoration).getTime() : Date.now();
            const mins = Math.round((end - start) / (1000 * 60));
            return {
              'Outage #': o.outageNumber,
              Service: o.service,
              Status: o.status,
              'Planned?': o.isPlannedMaintenance ? 'Yes' : 'No',
              'Duration Minutes': mins,
            };
          }),
          totalCount: outages.length,
        };

      case 'rep-11': // 11. SLA Performance Report
        return {
          headers: ['Ticket #', 'Priority', 'SLA Status', 'Response Due', 'Resolution Due'],
          rows: tickets.map((t) => ({
            'Ticket #': t.ticketNumber,
            Priority: t.priority,
            'SLA Status': t.slaStatus,
            'Response Due': t.responseDueAt ? t.responseDueAt.split('T')[0] : 'N/A',
            'Resolution Due': t.resolutionDueAt ? t.resolutionDueAt.split('T')[0] : 'N/A',
          })),
          totalCount: tickets.length,
        };

      case 'rep-12': // 12. SLA Breach Report
        const breached = tickets.filter((t) => t.slaStatus === 'BREACHED' || t.slaStatus === 'OVERDUE');
        return {
          headers: ['Ticket #', 'Title', 'Priority', 'Assigned Tech', 'Resolution Due', 'Status'],
          rows: breached.map((t) => ({
            'Ticket #': t.ticketNumber,
            Title: t.title,
            Priority: t.priority,
            'Assigned Tech': t.assignedTechnicianName || 'Unassigned',
            'Resolution Due': t.resolutionDueAt ? t.resolutionDueAt.split('T')[0] : 'N/A',
            Status: t.status,
          })),
          totalCount: breached.length,
        };

      case 'rep-13': // 13. Service Request Register
        return {
          headers: ['Request #', 'Service', 'Category', 'Requester', 'Status', 'Date'],
          rows: requests.map((r) => ({
            'Request #': r.requestNumber,
            Service: r.serviceTitle,
            Category: r.category,
            Requester: r.requesterName,
            Status: r.status,
            Date: r.createdAt.split('T')[0],
          })),
          totalCount: requests.length,
        };

      case 'rep-14': // 14. Service Request Aging
        return {
          headers: ['Request #', 'Service', 'Status', 'Target Completion', 'Approver'],
          rows: requests.map((r) => ({
            'Request #': r.requestNumber,
            Service: r.serviceTitle,
            Status: r.status,
            'Target Completion': r.targetCompletionDate || 'Not set',
            Approver: r.approverName || 'Pending',
          })),
          totalCount: requests.length,
        };

      case 'rep-15': // 15. Technician Assignment Report
        return {
          headers: ['Technician', 'Team', 'Email', 'Active Tickets Count', 'Available'],
          rows: SEED_TECHNICIANS.map((tc) => ({
            Technician: tc.fullName,
            Team: tc.teamName,
            Email: tc.email,
            'Active Tickets Count': tc.activeTicketsCount,
            Available: tc.isAvailable ? 'Yes' : 'No',
          })),
          totalCount: SEED_TECHNICIANS.length,
        };

      case 'rep-16': // 16. Team Work Queue Report
        return {
          headers: ['Ticket #', 'Assigned Team', 'Technician', 'Priority', 'Status'],
          rows: tickets.map((t) => ({
            'Ticket #': t.ticketNumber,
            'Assigned Team': t.assignedTeam || 'Unassigned',
            Technician: t.assignedTechnicianName || 'Unassigned',
            Priority: t.priority,
            Status: t.status,
          })),
          totalCount: tickets.length,
        };

      case 'rep-17': // 17. Problem Register
        return {
          headers: ['Problem #', 'Title', 'Affected Service', 'Status', 'Owner', 'Linked Incidents'],
          rows: problems.map((p) => ({
            'Problem #': p.problemNumber,
            Title: p.title,
            'Affected Service': p.affectedService,
            Status: p.status,
            Owner: p.ownerName,
            'Linked Incidents': p.relatedIncidentIds.length,
          })),
          totalCount: problems.length,
        };

      case 'rep-18': // 18. Recurring Problem Report
        return {
          headers: ['Problem #', 'Title', 'Known Cause', 'Workaround', 'Status'],
          rows: problems.map((p) => ({
            'Problem #': p.problemNumber,
            Title: p.title,
            'Known Cause': p.knownCause || 'Under investigation',
            Workaround: p.workaround || 'None',
            Status: p.status,
          })),
          totalCount: problems.length,
        };

      case 'rep-19': // 19. Change Request Register
        return {
          headers: ['Change #', 'Title', 'Risk', 'Status', 'Lead', 'Planned Start'],
          rows: changes.map((c) => ({
            'Change #': c.changeNumber,
            Title: c.title,
            Risk: c.risk,
            Status: c.status,
            Lead: c.implementationLead,
            'Planned Start': c.plannedStartTime.split('T')[0],
          })),
          totalCount: changes.length,
        };

      case 'rep-20': // 20. Change Completion Report
        const completedChanges = changes.filter((c) => c.status === 'COMPLETED');
        return {
          headers: ['Change #', 'Title', 'Risk', 'Completed At', 'Lead'],
          rows: completedChanges.map((c) => ({
            'Change #': c.changeNumber,
            Title: c.title,
            Risk: c.risk,
            'Completed At': c.actualEndTime ? c.actualEndTime.split('T')[0] : 'Recorded',
            Lead: c.implementationLead,
          })),
          totalCount: completedChanges.length,
        };

      case 'rep-21': // 21. Failed Change Report
        const failedChanges = changes.filter((c) => c.status === 'FAILED' || c.status === 'ROLLED_BACK');
        return {
          headers: ['Change #', 'Title', 'Status', 'Rollback Plan', 'Lead'],
          rows: failedChanges.map((c) => ({
            'Change #': c.changeNumber,
            Title: c.title,
            Status: c.status,
            'Rollback Plan': c.rollbackPlan,
            Lead: c.implementationLead,
          })),
          totalCount: failedChanges.length,
        };

      case 'rep-22': // 22. Software Product Register
        return {
          headers: ['Product Name', 'Publisher', 'Category', 'License Model', 'Version', 'Status'],
          rows: products.map((pr) => ({
            'Product Name': pr.name,
            Publisher: pr.publisher,
            Category: pr.category,
            'License Model': pr.licenseModel,
            Version: pr.version,
            Status: pr.status,
          })),
          totalCount: products.length,
        };

      case 'rep-23': // 23. Software License Register
        return {
          headers: ['License #', 'Product', 'Vendor', 'Seats Purchased', 'Assigned', 'Available', 'Status'],
          rows: licenses.map((l) => ({
            'License #': l.licenseNumber,
            Product: l.softwareProductName,
            Vendor: l.vendorName,
            'Seats Purchased': l.quantityPurchased,
            Assigned: l.quantityAssigned,
            Available: l.quantityAvailable,
            Status: l.status,
          })),
          totalCount: licenses.length,
        };

      case 'rep-24': // 24. License Expiry Report
        return {
          headers: ['License #', 'Product', 'End Date', 'Renewal Date', 'Status'],
          rows: licenses.map((l) => ({
            'License #': l.licenseNumber,
            Product: l.softwareProductName,
            'End Date': l.endDate,
            'Renewal Date': l.renewalDate || 'N/A',
            Status: l.status,
          })),
          totalCount: licenses.length,
        };

      case 'rep-25': // 25. License Utilization Report
        return {
          headers: ['Product', 'Purchased', 'Assigned', 'Available', 'Utilization Rate'],
          rows: licenses.map((l) => {
            const rate = l.quantityPurchased > 0 ? `${Math.round((l.quantityAssigned / l.quantityPurchased) * 100)}%` : '0%';
            return {
              Product: l.softwareProductName,
              Purchased: l.quantityPurchased,
              Assigned: l.quantityAssigned,
              Available: l.quantityAvailable,
              'Utilization Rate': rate,
            };
          }),
          totalCount: licenses.length,
        };

      case 'rep-26': // 26. IT Asset Support History
        const assetTickets = tickets.filter((t) => !!t.assetTag);
        return {
          headers: ['Asset Tag', 'Asset Name', 'Ticket #', 'Title', 'Priority', 'Status'],
          rows: assetTickets.map((t) => ({
            'Asset Tag': t.assetTag || 'N/A',
            'Asset Name': t.assetName || 'N/A',
            'Ticket #': t.ticketNumber,
            Title: t.title,
            Priority: t.priority,
            Status: t.status,
          })),
          totalCount: assetTickets.length,
        };

      case 'rep-27': // 27. Warranty Expiry Report
        return {
          headers: ['Contract #', 'Vendor', 'Category', 'End Date', 'Status'],
          rows: contracts.map((c) => ({
            'Contract #': c.contractNumber,
            Vendor: c.vendorName,
            Category: c.serviceCategory,
            'End Date': c.endDate,
            Status: c.status,
          })),
          totalCount: contracts.length,
        };

      case 'rep-28': // 28. IT Vendor Support Report
        return {
          headers: ['Vendor', 'Category', 'SLA Commitment', 'Support Hours', 'Contact'],
          rows: contracts.map((c) => ({
            Vendor: c.vendorName,
            Category: c.serviceCategory,
            'SLA Commitment': c.slaCommitment,
            'Support Hours': c.supportHours,
            Contact: `${c.contactPerson} (${c.contactPhone})`,
          })),
          totalCount: contracts.length,
        };

      case 'rep-29': // 29. Knowledge Base Register
        return {
          headers: ['Article #', 'Title', 'Category', 'Audience', 'Version', 'Views', 'Helpful'],
          rows: articles.map((a) => ({
            'Article #': a.articleNumber,
            Title: a.title,
            Category: a.category,
            Audience: a.audience,
            Version: `v${a.version}`,
            Views: a.viewCount,
            Helpful: a.helpfulVotes,
          })),
          totalCount: articles.length,
        };

      case 'rep-30': // 30. IT Data Quality Report
      default:
        return {
          headers: ['Issue Type', 'Severity', 'Title', 'Entity', 'Suggested Action'],
          rows: SEED_DATA_QUALITY_ISSUES.map((d) => ({
            'Issue Type': d.issueType,
            Severity: d.severity,
            Title: d.title,
            Entity: `${d.entityType}: ${d.entityNumber || d.entityId}`,
            'Suggested Action': d.suggestedAction,
          })),
          totalCount: SEED_DATA_QUALITY_ISSUES.length,
        };
    }
  }

  public exportReportToCsv(queryResult: ReportQueryResult): string {
    const headerLine = queryResult.headers.join(',');
    const dataLines = queryResult.rows.map((row) =>
      queryResult.headers
        .map((header) => {
          const val = String(row[header] ?? '');
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(',')
    );
    return [headerLine, ...dataLines].join('\n');
  }
}

export const itReportsService = new ITReportsService();

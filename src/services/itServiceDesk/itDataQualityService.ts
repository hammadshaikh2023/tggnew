/**
 * The Great Garden School OS - IT Data Quality Service
 * Phase 19D: Automated system integrity audits, orphaned record detection,
 * license seat oversubscription checks, and controlled correction workflows.
 */

import { ITDataQualityIssue } from '../../types/itServiceDesk';
import { SEED_DATA_QUALITY_ISSUES } from '../../db/itServiceDeskSeeds';
import { itTicketService } from './itTicketService';
import { itSoftwareLicenseService } from './itSoftwareLicenseService';
import { itProblemChangeService } from './itProblemChangeService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_DQI = 'tgg_it_data_quality_v1';

export class ITDataQualityService {
  private issues: ITDataQualityIssue[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_DQI);
      if (stored) {
        this.issues = JSON.parse(stored);
      } else {
        this.issues = [...SEED_DATA_QUALITY_ISSUES];
        this.saveToStorage();
      }
    } catch {
      this.issues = [...SEED_DATA_QUALITY_ISSUES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_DQI, JSON.stringify(this.issues));
    } catch {
      // ignore
    }
  }

  public scanIssues(organizationId: string): ITDataQualityIssue[] {
    const detected: ITDataQualityIssue[] = [];
    const now = new Date().toISOString();

    // 1. Scan tickets
    const tickets = itTicketService.getTickets(organizationId);
    tickets.forEach((t) => {
      if (!t.organizationId) {
        detected.push({
          id: `dqi-tkt-org-${t.id}`,
          issueType: 'TICKET_WITHOUT_ORG',
          severity: 'CRITICAL',
          title: `Ticket ${t.ticketNumber} missing tenant organizationId`,
          description: `Ticket lacks tenant isolation binding.`,
          entityType: 'TICKET',
          entityId: t.id,
          entityNumber: t.ticketNumber,
          suggestedAction: 'Bind ticket to authenticated session organizationId.',
          detectedAt: now,
          isResolved: false,
        });
      }
      if (t.status === 'CLOSED' && !t.resolutionSummary) {
        detected.push({
          id: `dqi-tkt-res-${t.id}`,
          issueType: 'CLOSED_TICKET_WITHOUT_RESOLUTION',
          severity: 'WARNING',
          title: `Closed ticket ${t.ticketNumber} lacks resolution notes`,
          description: `Ticket was marked closed without an official resolution code or summary.`,
          entityType: 'TICKET',
          entityId: t.id,
          entityNumber: t.ticketNumber,
          suggestedAction: 'Append resolution code and audit summary.',
          detectedAt: now,
          isResolved: false,
        });
      }
      if (t.status === 'NEW' && t.slaStatus === 'OVERDUE') {
        detected.push({
          id: `dqi-tkt-unassigned-${t.id}`,
          issueType: 'UNASSIGNED_OVERDUE_TICKET',
          severity: 'CRITICAL',
          title: `Unassigned ticket ${t.ticketNumber} breached response SLA`,
          description: `Ticket has been in NEW status beyond configured SLA threshold without triage.`,
          entityType: 'TICKET',
          entityId: t.id,
          entityNumber: t.ticketNumber,
          suggestedAction: 'Immediately assign to on-duty Help Desk technician.',
          detectedAt: now,
          isResolved: false,
        });
      }
    });

    // 2. Scan licenses
    const licenses = itSoftwareLicenseService.getLicenses(organizationId);
    licenses.forEach((l) => {
      if (l.quantityAssigned > l.quantityPurchased) {
        detected.push({
          id: `dqi-lic-qty-${l.id}`,
          issueType: 'LICENSE_QUANTITY_INCONSISTENCY',
          severity: 'CRITICAL',
          title: `License ${l.licenseNumber} seats oversubscribed`,
          description: `Assigned seats (${l.quantityAssigned}) exceed purchased capacity (${l.quantityPurchased}).`,
          entityType: 'LICENSE',
          entityId: l.id,
          entityNumber: l.licenseNumber,
          suggestedAction: 'Release inactive seats or procure additional licenses.',
          detectedAt: now,
          isResolved: false,
        });
      }
      if (new Date(l.endDate) < new Date() && l.status === 'ACTIVE') {
        detected.push({
          id: `dqi-lic-exp-${l.id}`,
          issueType: 'EXPIRED_LICENSE_ACTIVE',
          severity: 'WARNING',
          title: `Expired license ${l.licenseNumber} marked as active`,
          description: `End date ${l.endDate} has elapsed.`,
          entityType: 'LICENSE',
          entityId: l.id,
          entityNumber: l.licenseNumber,
          suggestedAction: 'Mark license status as EXPIRED and initiate renewal.',
          detectedAt: now,
          isResolved: false,
        });
      }
    });

    // 3. Scan changes
    const changes = itProblemChangeService.getChanges(organizationId);
    changes.forEach((c) => {
      if (c.risk === 'CRITICAL' && (!c.rollbackPlan || c.rollbackPlan.length < 5)) {
        detected.push({
          id: `dqi-chg-rb-${c.id}`,
          issueType: 'CHANGE_WITHOUT_ROLLBACK_PLAN',
          severity: 'CRITICAL',
          title: `Critical change ${c.changeNumber} has no rollback plan`,
          description: `Production change submitted without documented backout steps.`,
          entityType: 'CHANGE',
          entityId: c.id,
          entityNumber: c.changeNumber,
          suggestedAction: 'Require author to document verified rollback conditions before CAB approval.',
          detectedAt: now,
          isResolved: false,
        });
      }
    });

    // Merge with persisted
    this.issues = detected;
    this.saveToStorage();
    return this.issues;
  }

  public resolveIssue(issueId: string, session: UserSession): void {
    const issue = this.issues.find((i) => i.id === issueId);
    if (issue) {
      issue.isResolved = true;
      this.saveToStorage();

      auditService.logAction(
        session,
        'edit',
        'it_service_desk',
        issue.id,
        `Data quality issue resolved: ${issue.title}`
      );
    }
  }
}

export const itDataQualityService = new ITDataQualityService();

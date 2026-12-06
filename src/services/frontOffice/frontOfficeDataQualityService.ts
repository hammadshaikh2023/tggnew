/**
 * The Great Garden School OS - Front Office Data Quality Service
 * Phase 19B: Automated integrity scanner, orphaned record detector,
 * unreturned badge tracker, and automated one-click resolution algorithms.
 */

import { FrontOfficeDataQualityIssue } from '../../types/frontOffice';
import { visitorService } from './visitorService';
import { checkInService } from './checkInService';
import { badgeService } from './badgeService';
import { studentPickupService } from './studentPickupService';
import { gateService } from './gateService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_front_office_dq_issues_v1';

export class FrontOfficeDataQualityService {
  private issues: FrontOfficeDataQualityIssue[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.issues = JSON.parse(stored);
      } else {
        this.issues = [];
      }
    } catch {
      this.issues = [];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.issues));
    } catch {
      // ignore
    }
  }

  public scanIntegrity(organizationId: string): FrontOfficeDataQualityIssue[] {
    const detectedIssues: FrontOfficeDataQualityIssue[] = [];
    const now = new Date();
    const nowIso = now.toISOString();
    const todayStr = nowIso.split('T')[0];

    const visitors = visitorService.getVisitors(organizationId);
    const checkIns = checkInService.getCheckIns(organizationId);
    const badges = badgeService.getBadges(organizationId);
    const authorizations = studentPickupService.getAuthorizations(organizationId);
    const gateLogs = gateService.getGateLogs(organizationId);

    // 1. Check for Duplicate Active Check-ins for the same visitor
    const activeVisitors = new Map<string, typeof checkIns>();
    checkIns
      .filter((c) => c.status === 'ON_CAMPUS')
      .forEach((c) => {
        const list = activeVisitors.get(c.visitorId) || [];
        list.push(c);
        activeVisitors.set(c.visitorId, list);
      });

    activeVisitors.forEach((list, visitorId) => {
      if (list.length > 1) {
        detectedIssues.push({
          id: `dq_dup_checkin_${visitorId}`,
          issueType: 'DUPLICATE_ACTIVE_CHECKIN',
          severity: 'CRITICAL',
          title: `Duplicate Active Presence: ${list[0].visitorName}`,
          description: `Visitor has ${list.length} simultaneous active on-campus check-in records (${list.map((c) => c.checkInNumber).join(', ')}).`,
          entityType: 'CHECK_IN',
          entityId: list[0].id,
          entityNumber: list[0].checkInNumber,
          suggestedAction: 'Check out duplicate earlier records and keep only the latest gate arrival.',
          detectedAt: nowIso,
          isResolved: false,
        });
      }
    });

    // 2. Check for Badges Active after Check-out
    checkIns
      .filter((c) => c.status === 'CHECKED_OUT' && c.badgeId)
      .forEach((c) => {
        const badge = badges.find((b) => b.id === c.badgeId);
        if (badge && (badge.status === 'ACTIVE' || badge.status === 'ISSUED')) {
          detectedIssues.push({
            id: `dq_badge_unreturned_${badge.id}`,
            issueType: 'BADGE_ACTIVE_AFTER_CHECKOUT',
            severity: 'WARNING',
            title: `Uncollected Physical Badge: ${badge.badgeNumber}`,
            description: `Visitor ${c.visitorName} checked out (${c.checkInNumber}) but badge ${badge.badgeNumber} is still marked as ${badge.status}.`,
            entityType: 'BADGE',
            entityId: badge.id,
            entityNumber: badge.badgeNumber,
            suggestedAction: 'Reconcile physical badge drop-box and mark badge status as RETURNED.',
            detectedAt: nowIso,
            isResolved: false,
          });
        }
      });

    // 3. Check for Expired Badges still marked ACTIVE
    badges
      .filter((b) => b.status === 'ACTIVE')
      .forEach((b) => {
        const expiry = new Date(b.expiryTime);
        if (now > expiry) {
          detectedIssues.push({
            id: `dq_badge_expired_${b.id}`,
            issueType: 'EXPIRED_QR_TOKEN_ACTIVE',
            severity: 'WARNING',
            title: `Badge Past Validity Window: ${b.badgeNumber}`,
            description: `Badge ${b.badgeNumber} assigned to ${b.visitorName} expired at ${b.expiryTime} but remains marked ACTIVE.`,
            entityType: 'BADGE',
            entityId: b.id,
            entityNumber: b.badgeNumber,
            suggestedAction: 'Transition badge status to EXPIRED or execute formal gate checkout.',
            detectedAt: nowIso,
            isResolved: false,
          });
        }
      });

    // 4. Check for Expired Pickup Authorizations still marked ACTIVE
    authorizations
      .filter((a) => a.status === 'ACTIVE' && a.expiryDate)
      .forEach((a) => {
        if (todayStr > a.expiryDate!) {
          detectedIssues.push({
            id: `dq_pickup_expired_${a.id}`,
            issueType: 'EXPIRED_PICKUP_AUTHORIZATION_ACTIVE',
            severity: 'INFO',
            title: `Expired Guardian Authorization: ${a.authorizedPersonName}`,
            description: `Authorization to pick up ${a.studentName} expired on ${a.expiryDate} but remains marked ACTIVE.`,
            entityType: 'RELEASE',
            entityId: a.id,
            entityNumber: a.id,
            suggestedAction: 'Update authorization status to EXPIRED and alert requesting parent.',
            detectedAt: nowIso,
            isResolved: false,
          });
        }
      });

    // 5. Check for Gate Logs without Officer
    gateLogs
      .filter((l) => !l.officerName || l.officerName.trim() === '' || l.officerName.toLowerCase().includes('unknown'))
      .forEach((l) => {
        detectedIssues.push({
          id: `dq_gatelog_no_officer_${l.id}`,
          issueType: 'GATE_LOG_WITHOUT_OFFICER',
          severity: 'INFO',
          title: `Gate Activity Missing Duty Officer: ${l.gateName}`,
          description: `Entry log ${l.referenceNumber} recorded at ${l.timestamp} lacks verified duty officer assignment.`,
          entityType: 'GATE_LOG',
          entityId: l.id,
          entityNumber: l.referenceNumber,
          suggestedAction: 'Assign the on-duty shift guard to the perimeter gate log.',
          detectedAt: nowIso,
          isResolved: false,
        });
      });

    // Merge detected issues into internal list without re-adding already resolved ones
    const existingMap = new Map(this.issues.map((i) => [i.id, i]));
    detectedIssues.forEach((issue) => {
      const existing = existingMap.get(issue.id);
      if (existing) {
        // preserve resolution state if already marked resolved
        if (existing.isResolved) return;
        existingMap.set(issue.id, issue);
      } else {
        existingMap.set(issue.id, issue);
      }
    });

    this.issues = Array.from(existingMap.values());
    this.saveToStorage();

    return this.issues;
  }

  public getIssues(organizationId: string): FrontOfficeDataQualityIssue[] {
    this.scanIntegrity(organizationId);
    return this.issues.filter((i) => !i.isResolved);
  }

  public resolveIssue(issueId: string, session: UserSession): boolean {
    const index = this.issues.findIndex((i) => i.id === issueId);
    if (index === -1) return false;

    const issue = this.issues[index];

    // Execute automated fix based on issueType
    if (issue.issueType === 'BADGE_ACTIVE_AFTER_CHECKOUT') {
      badgeService.returnBadge(issue.entityId, session);
    } else if (issue.issueType === 'EXPIRED_QR_TOKEN_ACTIVE') {
      // Return badge to clear active state
      badgeService.returnBadge(issue.entityId, session);
    } else if (issue.issueType === 'EXPIRED_PICKUP_AUTHORIZATION_ACTIVE') {
      studentPickupService.revokeAuthorization(issue.entityId, 'System auto-expiry scan', session);
    } else if (issue.issueType === 'DUPLICATE_ACTIVE_CHECKIN') {
      // find earlier duplicates and check them out
      const checkIns = checkInService.getCheckIns(session.organizationId);
      const matched = checkIns.filter((c) => c.status === 'ON_CAMPUS' && c.id === issue.entityId);
      if (matched.length > 0) {
        checkInService.checkOutVisitor(issue.entityId, { notes: 'Auto-reconciled duplicate check-in' }, session);
      }
    }

    issue.isResolved = true;
    this.issues[index] = issue;
    this.saveToStorage();

    auditService.logAction(
      session,
      'resolve',
      'front_office',
      issue.id,
      `Resolved data quality issue: ${issue.title}`,
      { organizationId: session.organizationId }
    );

    return true;
  }
}

export const frontOfficeDataQualityService = new FrontOfficeDataQualityService();

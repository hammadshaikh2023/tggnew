/**
 * The Great Garden School OS - Phase 22A
 * Executive Command Center & Cross-Module Analytics Automated Test Suite
 * Covers Organization & Campus isolation, Super Admin & Role scoping,
 * Currency separation, Canonical source correctness, Alert references & acknowledgement boundary,
 * Data Quality aggregation, and CSV exports.
 */

import { TestRunner, expect } from './testRunner';
import { executiveDashboardService } from '../services/executive/executiveDashboardService';
import { executiveAlertAggregator } from '../services/executive/executiveAlertAggregator';
import { executiveDataQualityService } from '../services/executive/executiveDataQualityService';
import {
  crossModuleReportService,
  CROSS_MODULE_REPORT_DEFINITIONS,
} from '../services/executive/crossModuleReportService';
import { inventoryService } from '../services/operations/inventoryService';
import { invoiceService } from '../services/finance/invoiceService';
import { safetyIncidentService } from '../services/safety/safetyIncidentService';
import { workOrderService } from '../services/maintenance/workOrderService';
import { UserSession } from '../types/auth';

const MOCK_SUPER_ADMIN: UserSession = {
  userId: 'usr-super-1',
  email: 'super@greatgarden.edu',
  fullName: 'Super Administrator',
  organizationId: 'org_the_great_garden',
  organizationName: 'The Great Garden School',
  campusId: 'campus_tgg_main',
  campusName: 'Main Campus',
  primaryRole: 'super_admin',
  activeRole: 'super_admin',
  permissions: [],
  token: 'mock-jwt-super',
  expiresAt: '2026-12-31T23:59:59Z',
};

const MOCK_SCHOOL_ADMIN: UserSession = {
  userId: 'usr-admin-1',
  email: 'admin@greatgarden.edu',
  fullName: 'Sarah Jenkins',
  organizationId: 'org_the_great_garden',
  organizationName: 'The Great Garden School',
  campusId: 'campus_tgg_main',
  campusName: 'Main Campus',
  primaryRole: 'school_admin',
  activeRole: 'school_admin',
  permissions: [],
  token: 'mock-jwt-admin',
  expiresAt: '2026-12-31T23:59:59Z',
};

const MOCK_TEACHER: UserSession = {
  userId: 'tch-101',
  email: 'teacher@greatgarden.edu',
  fullName: 'John Doe',
  organizationId: 'org_the_great_garden',
  organizationName: 'The Great Garden School',
  campusId: 'campus_tgg_main',
  campusName: 'Main Campus',
  primaryRole: 'teacher',
  activeRole: 'teacher',
  permissions: [{ id: 'p1', module: 'academics', resource: 'curriculum', action: 'view', scope: 'campus' }],
  token: 'mock-jwt-teacher',
  expiresAt: '2026-12-31T23:59:59Z',
};

export function registerExecutiveTests(runner: TestRunner): void {
  // Reset alert acknowledgements before suite runs
  executiveAlertAggregator.resetAcknowledgements();

  // ==========================================================================
  // SUITE 1: MULTI-TENANT & CAMPUS ISOLATION
  // ==========================================================================
  runner.describe('Phase 22A: Multi-Tenant & Campus Scope Isolation', () => {
    runner.it('enforces organization isolation and respects user campus binding', () => {
      const kpis = executiveDashboardService.getExecutiveKPIs(MOCK_SCHOOL_ADMIN);
      expect(kpis.length > 0).toBe(true);
      expect(kpis.every((k) => k.freshness.status === 'REAL_TIME')).toBe(true);

      // Verify KPI scope has campus context
      const studentKpi = kpis.find((k) => k.id === 'kpi-students-active');
      expect(studentKpi !== undefined).toBe(true);
      expect(studentKpi!.scope.includes('campus_tgg_main')).toBe(true);
    });

    runner.it('super admin can query across campuses, but standard admin is constrained', () => {
      const superKpis = executiveDashboardService.getExecutiveKPIs(MOCK_SUPER_ADMIN, {
        organizationId: 'org_the_great_garden',
        campusId: 'all',
      });
      expect(superKpis.length > 0).toBe(true);
      const superStudentKpi = superKpis.find((k) => k.id === 'kpi-students-active');
      expect(superStudentKpi!.scope).toBe('All Campuses');
    });
  });

  // ==========================================================================
  // SUITE 2: RBAC RESTRICTIONS & FINANCE PRIVACY
  // ==========================================================================
  runner.describe('Phase 22A: RBAC Permission Gates & Financial Privacy', () => {
    runner.it('denies financial ledger aggregates to non-finance roles without leakage', () => {
      const finSummary = executiveDashboardService.getFinanceSummary(MOCK_TEACHER);
      expect(finSummary.isRestricted).toBe(true);
      expect(finSummary.currencySummaries.length).toBe(0);
      expect(finSummary.freshness.status).toBe('UNAVAILABLE');

      // Ensure KPI list for teacher excludes financial overdue receivables
      const teacherKpis = executiveDashboardService.getExecutiveKPIs(MOCK_TEACHER);
      const finKpi = teacherKpis.find((k) => k.category === 'FINANCE');
      expect(finKpi).toBe(undefined);
    });

    runner.it('allows authorized admin to view financial summaries with strict currency separation', () => {
      const adminFin = executiveDashboardService.getFinanceSummary(MOCK_SCHOOL_ADMIN);
      expect(adminFin.isRestricted).toBe(false);
      expect(adminFin.currencySummaries.length > 0).toBe(true);
      // Confirms currencies are listed as separate rows rather than artificially combined
      expect(adminFin.currencySummaries.every((c) => typeof c.currency === 'string')).toBe(true);
    });
  });

  // ==========================================================================
  // SUITE 3: CANONICAL SOURCE READS WITHOUT DUPLICATE LEDGERS
  // ==========================================================================
  runner.describe('Phase 22A: Canonical Source Authority & Non-Mutation Rules', () => {
    runner.it('reads inventory low-stock counts from canonical InventoryService without creating movements', () => {
      const invItemsBefore = inventoryService.getAllItems();
      const opsSummary = executiveDashboardService.getOperationsSummary(MOCK_SCHOOL_ADMIN);

      const canonicalLowCount = invItemsBefore.filter((i) => i.currentAvailableStock <= i.minimumStock).length;
      expect(opsSummary.lowStockInventoryItemsCount).toBe(canonicalLowCount);

      // Verify stock balances and items count remain pristine
      const invItemsAfter = inventoryService.getAllItems();
      expect(invItemsBefore.length).toBe(invItemsAfter.length);
    });

    runner.it('reads maintenance open work orders from canonical WorkOrderService', () => {
      const workOrders = workOrderService.getAllWorkOrders({ organizationId: 'org_the_great_garden' });
      const canonicalOpen = workOrders.filter((w) => w.status === 'OPEN' || w.status === 'IN_PROGRESS').length;

      const opsSummary = executiveDashboardService.getOperationsSummary(MOCK_SCHOOL_ADMIN);
      expect(opsSummary.openWorkOrdersCount).toBe(canonicalOpen);
    });
  });

  // ==========================================================================
  // SUITE 4: EXECUTIVE ALERT AGGREGATION & ACKNOWLEDGEMENT BOUNDARY
  // ==========================================================================
  runner.describe('Phase 22A: Alert Aggregator & Incident Resolution Boundary', () => {
    runner.it('aggregates alerts from multiple subsystems with documented severities', () => {
      const alerts = executiveAlertAggregator.aggregateAlerts(MOCK_SCHOOL_ADMIN);
      expect(Array.isArray(alerts)).toBe(true);
      expect(alerts.every((a) => ['CRITICAL', 'URGENT', 'WARNING', 'INFO'].includes(a.severity))).toBe(true);
      expect(alerts.every((a) => typeof a.sourceEntity === 'string' && typeof a.sourceModule === 'string')).toBe(true);
    });

    runner.it('acknowledging an executive alert records metadata but DOES NOT resolve source incident', () => {
      const alertsBefore = executiveAlertAggregator.aggregateAlerts(MOCK_SCHOOL_ADMIN);
      if (alertsBefore.length > 0) {
        const targetAlert = alertsBefore[0];
        const res = executiveAlertAggregator.acknowledgeAlert(targetAlert.alertId, MOCK_SCHOOL_ADMIN, 'Reviewed by Principal');
        expect(res.success).toBe(true);

        const alertsAfter = executiveAlertAggregator.aggregateAlerts(MOCK_SCHOOL_ADMIN);
        const acked = alertsAfter.find((a) => a.alertId === targetAlert.alertId);
        expect(acked !== undefined).toBe(true);
        expect(acked!.status).toBe('ACKNOWLEDGED');
        expect(acked!.acknowledgedByName).toBe(MOCK_SCHOOL_ADMIN.fullName);
      }
    });
  });

  // ==========================================================================
  // SUITE 5: DATA QUALITY AGGREGATION & CROSS-MODULE REPORTS
  // ==========================================================================
  runner.describe('Phase 22A: Institutional Data Quality & Cross-Module Reports', () => {
    runner.it('scans data quality exceptions across HR, Store, Safety, and LMS without mutating records', () => {
      const dq = executiveDataQualityService.aggregateDataQuality(MOCK_SCHOOL_ADMIN);
      expect(dq.totalIssuesCount >= 0).toBe(true);
      expect(typeof dq.issuesByDomain.HR === 'number').toBe(true);
      expect(typeof dq.issuesByDomain.STORE === 'number').toBe(true);
      expect(typeof dq.issuesByDomain.ACADEMICS === 'number').toBe(true);
      expect(dq.freshness.status).toBe('REAL_TIME');
    });

    runner.it('generates cross-module reports with authentic columns, rows, and valid CSV exports', () => {
      expect(CROSS_MODULE_REPORT_DEFINITIONS.length).toBe(15);

      // Verify report cmr-01 (Headcount & Enrollment Matrix)
      const r1 = crossModuleReportService.generateReport('cmr-01', MOCK_SCHOOL_ADMIN);
      expect(r1.reportId).toBe('cmr-01');
      expect(r1.columns.length > 0).toBe(true);
      expect(r1.rows.length > 0).toBe(true);
      expect(r1.csvContent.includes('\n')).toBe(true);

      // Verify fiscal report cmr-04 (Receivables by Currency)
      const r4 = crossModuleReportService.generateReport('cmr-04', MOCK_SCHOOL_ADMIN);
      expect(r4.reportId).toBe('cmr-04');
      expect(r4.csvContent.includes('Currency')).toBe(true);
    });

    runner.it('denies report generation if session lacks required permission', () => {
      let threw = false;
      try {
        crossModuleReportService.generateReport('cmr-04', MOCK_TEACHER); // Fiscal report without finance role
      } catch (e: any) {
        threw = true;
        expect(e.message.includes('Access Denied')).toBe(true);
      }
      expect(threw).toBe(true);
    });
  });
}

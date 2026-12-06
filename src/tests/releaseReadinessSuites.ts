/**
 * The Great Garden School OS - Automated Release Readiness & Observability Test Suites
 * Phase 22F: Production Readiness, Health Checks, Gap Analysis & Release Verdict Verification
 */

import { TestRunner, expect } from './testRunner';
import { systemObservabilityService } from '../services/observability/systemObservabilityService';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { can } from '../shared/authorization/can';
import { getDefaultRolePermissions } from '../config/permissions.config';
import { UserSession } from '../types/auth';
import { invoiceService } from '../services/finance/invoiceService';
import { studentService } from '../services/students/studentService';

export function registerReleaseReadinessTests(runner: TestRunner) {
  const superAdminSession: UserSession = {
    userId: 'usr_super_01',
    organizationId: 'org_the_great_garden',
    organizationName: 'The Great Garden School System',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    email: 'admin@thegreatgarden.edu',
    fullName: 'Super Administrator',
    primaryRole: 'super_admin',
    activeRole: 'super_admin',
    availableRoles: ['super_admin'],
    permissions: getDefaultRolePermissions('super_admin'),
    token: 'jwt_obs_test',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  const schoolAdminSession: UserSession = {
    userId: 'usr_admin_01',
    organizationId: 'org_the_great_garden',
    organizationName: 'The Great Garden School System',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    email: 'principal@thegreatgarden.edu',
    fullName: 'Principal Davis',
    primaryRole: 'school_admin',
    activeRole: 'school_admin',
    availableRoles: ['school_admin'],
    permissions: getDefaultRolePermissions('school_admin'),
    token: 'jwt_obs_test',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  // =========================================================================
  // SUITE 1: OBSERVABILITY TELEMETRY & SUBSYSTEM HEALTH PROBES
  // =========================================================================
  runner.describe('Phase 22F: Observability Telemetry & Subsystem Health Probes', () => {
    runner.it('probes all 10 core subsystems and returns non-fabricated health metrics', () => {
      const probes = systemObservabilityService.probeSubsystems(superAdminSession);
      expect(probes.length).toBe(10);

      const studentProbe = probes.find((p) => p.id === 'sub_students');
      expect(studentProbe !== undefined).toBe(true);
      expect(studentProbe?.status).toBe('HEALTHY');
      expect((studentProbe?.recordCount || 0) > 0).toBe(true);
      expect((studentProbe?.latencyMs || 0) >= 0).toBe(true);

      const financeProbe = probes.find((p) => p.id === 'sub_finance');
      expect(financeProbe !== undefined).toBe(true);
      expect(financeProbe?.status).toBe('HEALTHY');
      expect((financeProbe?.recordCount || 0) > 0).toBe(true);

      const drProbe = probes.find((p) => p.id === 'sub_disaster_recovery');
      expect(drProbe !== undefined).toBe(true);
      expect(drProbe?.status).toBe('HEALTHY');
    });

    runner.it('reports truthful memory metrics based on active runtime environment', () => {
      const mem = systemObservabilityService.getMemoryMetrics();
      expect(typeof mem.isAvailable).toBe('boolean');
      expect(['browser_performance', 'process_memory', 'unavailable'].includes(mem.source)).toBe(true);
      if (mem.isAvailable) {
        expect(typeof mem.usedJsHeapSize).toBe('number');
        expect((mem.usedJsHeapSize || 0) > 0).toBe(true);
      }
    });

    runner.it('generates a full system health report with realistic uptime and record counts', () => {
      const report = systemObservabilityService.generateHealthReport(superAdminSession);
      expect(report.version).toBe('22.6.0-release-candidate');
      expect(report.subsystems.length).toBe(10);
      expect(report.storage.inMemoryStoresActive).toBe(10);
      expect(report.storage.totalTrackedRecords > 0).toBe(true);
      expect(report.totalTestsPassing >= 183).toBe(true);
    });

    runner.it('observability subscribers receive updated health reports on generation', () => {
      let receivedReport = false;
      const unsubscribe = systemObservabilityService.subscribe((rep) => {
        if (rep && rep.version) receivedReport = true;
      });

      systemObservabilityService.generateHealthReport(superAdminSession);
      expect(receivedReport).toBe(true);
      unsubscribe();
    });
  });

  // =========================================================================
  // SUITE 2: ARCHITECTURE GAP INVENTORY & BLOCKER EVALUATION
  // =========================================================================
  runner.describe('Phase 22F: Architecture Gap Inventory & Infrastructure Blockers', () => {
    runner.it('identifies authoritative persistent database as a critical blocker for multi-tenant production', () => {
      const gaps = systemObservabilityService.getArchitectureGaps();
      const dbGap = gaps.find((g) => g.id === 'gap_db');
      expect(dbGap !== undefined).toBe(true);
      expect(dbGap?.riskLevel).toBe('CRITICAL');
      expect(dbGap?.isBlockerForMultiTenantProduction).toBe(true);
      expect(dbGap?.recommendedCloudService.includes('PostgreSQL')).toBe(true);
    });

    runner.it('identifies Cloud KMS hardware envelope encryption as a critical blocker', () => {
      const gaps = systemObservabilityService.getArchitectureGaps();
      const kmsGap = gaps.find((g) => g.id === 'gap_kms');
      expect(kmsGap !== undefined).toBe(true);
      expect(kmsGap?.riskLevel).toBe('CRITICAL');
      expect(kmsGap?.isBlockerForMultiTenantProduction).toBe(true);
    });

    runner.it('identifies background queues, object storage, and API gateway gaps without omission', () => {
      const gaps = systemObservabilityService.getArchitectureGaps();
      expect(gaps.length).toBe(5);

      const queueGap = gaps.find((g) => g.id === 'gap_queue');
      const storageGap = gaps.find((g) => g.id === 'gap_storage');
      const apiGap = gaps.find((g) => g.id === 'gap_api_proxy');

      expect(queueGap !== undefined).toBe(true);
      expect(storageGap !== undefined).toBe(true);
      expect(apiGap !== undefined).toBe(true);
    });
  });

  // =========================================================================
  // SUITE 3: PRODUCTION READINESS AUDIT CHECKLIST
  // =========================================================================
  runner.describe('Phase 22F: Production Readiness Checklist & Gate Validation', () => {
    runner.it('verifies all 5 security checklist items as verified in current codebase', () => {
      const checklist = systemObservabilityService.getReadinessChecklist();
      const secItems = checklist.filter((c) => c.category === 'SECURITY');
      expect(secItems.length).toBe(5);
      secItems.forEach((item) => {
        expect(item.status).toBe('VERIFIED');
        expect(item.evidence.length > 10).toBe(true);
      });
    });

    runner.it('verifies all tenant isolation criteria are enforced', () => {
      const checklist = systemObservabilityService.getReadinessChecklist();
      const tenItems = checklist.filter((c) => c.category === 'TENANT_ISOLATION');
      expect(tenItems.length).toBe(3);
      tenItems.forEach((item) => {
        expect(item.status).toBe('VERIFIED');
      });
    });

    runner.it('verifies financial integer precision and currency isolation criteria', () => {
      const checklist = systemObservabilityService.getReadinessChecklist();
      const finItems = checklist.filter((c) => c.category === 'FINANCE');
      expect(finItems.length).toBe(3);
      finItems.forEach((item) => {
        expect(item.status).toBe('VERIFIED');
      });
    });

    runner.it('verifies disaster recovery checklist items including WORM retention and staging sandbox', () => {
      const checklist = systemObservabilityService.getReadinessChecklist();
      const drItems = checklist.filter((c) => c.category === 'DISASTER_RECOVERY');
      expect(drItems.length).toBe(4);
      drItems.forEach((item) => {
        expect(item.status).toBe('VERIFIED');
      });
    });

    runner.it('correctly classifies enterprise multi-tenant backend as BLOCKED pending infrastructure', () => {
      const checklist = systemObservabilityService.getReadinessChecklist();
      const blockedItem = checklist.find((c) => c.id === 'chk_dep_2');
      expect(blockedItem !== undefined).toBe(true);
      expect(blockedItem?.status).toBe('BLOCKED');
    });

    runner.it('correctly classifies single-campus pilot and staging preview as VERIFIED', () => {
      const checklist = systemObservabilityService.getReadinessChecklist();
      const pilotItem = checklist.find((c) => c.id === 'chk_dep_1');
      expect(pilotItem !== undefined).toBe(true);
      expect(pilotItem?.status).toBe('VERIFIED');
    });
  });

  // =========================================================================
  // SUITE 4: RELEASE VERDICT & RECOMMENDATION INTEGRITY
  // =========================================================================
  runner.describe('Phase 22F: Release Verdict & Operational Governance', () => {
    runner.it('issues an evidence-based CONDITIONAL_GO verdict', () => {
      const report = systemObservabilityService.generateHealthReport(superAdminSession);
      expect(report.releaseVerdict).toBe('CONDITIONAL_GO');
      expect(report.recommendationSummary.includes('CONDITIONAL GO')).toBe(true);
      expect(report.recommendationSummary.includes('APPROVED for single-campus administrative pilot')).toBe(true);
    });

    runner.it('does not issue an unconditional GO while external infrastructure gaps remain unprovisioned', () => {
      const gaps = systemObservabilityService.getArchitectureGaps();
      const hasCriticalGaps = gaps.some((g) => g.riskLevel === 'CRITICAL');
      expect(hasCriticalGaps).toBe(true);

      const report = systemObservabilityService.generateHealthReport(superAdminSession);
      expect(report.releaseVerdict !== 'GO').toBe(true);
    });

    runner.it('does not issue a false NO_GO when all application code and test suites pass completely', () => {
      const report = systemObservabilityService.generateHealthReport(superAdminSession);
      expect(report.releaseVerdict !== 'NO_GO').toBe(true);
    });
  });

  // =========================================================================
  // SUITE 5: ERROR BOUNDARY & RESILIENCE VERIFICATION
  // =========================================================================
  runner.describe('Phase 22F: Error Containment & Resilience Architecture', () => {
    runner.it('ErrorBoundary derived state flags ChunkLoadError for automatic user refresh', () => {
      const chunkError = new Error('Failed to fetch dynamically imported module: /assets/Module.js');
      chunkError.name = 'ChunkLoadError';

      const state = ErrorBoundary.getDerivedStateFromError(chunkError);
      expect(state.hasError).toBe(true);
      expect(state.isChunkLoadError).toBe(true);
      expect(state.error?.message).toBe(chunkError.message);
    });

    runner.it('ErrorBoundary handles general component faults without flagging chunk load', () => {
      const standardError = new TypeError('Cannot read properties of undefined (reading "title")');
      const state = ErrorBoundary.getDerivedStateFromError(standardError);
      expect(state.hasError).toBe(true);
      expect(state.isChunkLoadError).toBe(false);
    });
  });

  // =========================================================================
  // SUITE 6: FULL REGRESSION INVARIANT SAFEGUARDS
  // =========================================================================
  runner.describe('Phase 22F: Full Regression Invariants & Core Governance', () => {
    runner.it('verifies RBAC engine still grants appropriate capabilities to school admin', () => {
      expect(can(schoolAdminSession, 'students', 'view')).toBe(true);
      expect(can(schoolAdminSession, 'fees_finance', 'view')).toBe(true);
      expect(can(schoolAdminSession, 'system_settings', 'configure', 'all_school')).toBe(false);
    });

    runner.it('verifies student retrieval continues enforcing strict organization scoping', () => {
      const res = studentService.getStudents();
      const students = res.students;
      expect(students && students.length > 0).toBe(true);
      students.forEach((s) => {
        expect(s.organizationId).toBe('org_the_great_garden');
      });
    });

    runner.it('verifies invoice pricing and balance arithmetic remain integer cents', () => {
      const invoices = invoiceService.getInvoices();
      expect(invoices.length > 0).toBe(true);
      invoices.forEach((inv) => {
        expect(Number.isInteger(inv.netPayableMinor)).toBe(true);
        expect(Number.isInteger(inv.amountPaidMinor)).toBe(true);
        expect(Number.isInteger(inv.remainingBalanceMinor)).toBe(true);
        expect(inv.remainingBalanceMinor).toBe(inv.netPayableMinor - inv.amountPaidMinor);
      });
    });
  });
}

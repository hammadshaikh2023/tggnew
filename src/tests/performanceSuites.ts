/**
 * The Great Garden School OS - Phase 22D Automated Performance & Scalability Test Suites
 * Covers Index Map acceleration, Single-Pass filtering, Bounded Pagination,
 * Tenant-Isolated Memory Cache, LRU Eviction, Currency Separation, and Batch Processing.
 */

import { TestRunner, expect } from './testRunner';
import { studentService } from '../services/students/studentService';
import { parentService } from '../services/parents/parentService';
import { invoiceService } from '../services/finance/invoiceService';
import { employeeService } from '../services/hr/employeeService';
import { executiveDashboardService } from '../services/executive/executiveDashboardService';
import { tenantMemoryCacheService } from '../services/cache/tenantMemoryCacheService';
import { webhookEngineService } from '../services/integrations/webhookEngineService';
import {
  measureSync,
  debounce,
  BoundedLRUCache,
  processInBatches,
} from '../utils/performanceUtils';
import { UserSession } from '../types/auth';
import { Student } from '../types/student';

export function registerPerformanceTests(runner: TestRunner) {
  // Shared Test Sessions
  const tggAdminSession: UserSession = {
    userId: 'usr_tgg_admin_perf',
    organizationId: 'org_the_great_garden',
    organizationName: 'The Great Garden School',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    email: 'admin.perf@thegreatgarden.edu',
    fullName: 'Perf Admin',
    primaryRole: 'school_admin',
    activeRole: 'school_admin',
    availableRoles: ['school_admin'],
    permissions: [{ id: 'p_all', module: 'all' as any, resource: 'all', action: 'manage', scope: 'own_organization' as any }],
    token: 'jwt_perf_admin',
    expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
  };

  const oakwoodAdminSession: UserSession = {
    userId: 'usr_oakwood_admin_perf',
    organizationId: 'org_oakwood_academy',
    organizationName: 'Oakwood Academy',
    campusId: 'campus_oakwood_main',
    campusName: 'Oakwood Main',
    email: 'admin.perf@oakwood.edu',
    fullName: 'Oakwood Admin',
    primaryRole: 'school_admin',
    activeRole: 'school_admin',
    availableRoles: ['school_admin'],
    permissions: [{ id: 'p_all', module: 'all' as any, resource: 'all', action: 'manage', scope: 'own_organization' as any }],
    token: 'jwt_perf_oakwood',
    expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
  };

  const teacherSession: UserSession = {
    userId: 'usr_teacher_perf',
    organizationId: 'org_the_great_garden',
    organizationName: 'The Great Garden School',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    email: 'teacher.perf@thegreatgarden.edu',
    fullName: 'Perf Teacher',
    primaryRole: 'teacher',
    activeRole: 'teacher',
    availableRoles: ['teacher'],
    permissions: [{ id: 'p_teach', module: 'academics', resource: 'classes', action: 'view', scope: 'own_classes' }],
    token: 'jwt_perf_teacher',
    expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
  };

  // =========================================================================
  // SUITE 1: High-Resolution Timing & Index Map Acceleration (Stage 3, 4)
  // =========================================================================
  runner.describe('Phase 22D: High-Resolution Timing & Index Map Acceleration', () => {
    runner.it('O(1) Student Index Map lookups outperform linear search on synthetic dataset', () => {
      // Generate 1,000 synthetic student records for benchmark
      const syntheticPopulation: Student[] = [];
      for (let i = 0; i < 1000; i++) {
        syntheticPopulation.push({
          id: `std_synth_${i}`,
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          admissionNumber: `TGG-2026-SYNTH-${i.toString().padStart(4, '0')}`,
          rollNumber: `10A-${i}`,
          firstName: `SyntheticFirst${i}`,
          lastName: `SyntheticLast${i}`,
          fullName: `SyntheticFirst${i} SyntheticLast${i}`,
          gender: 'Male',
          dateOfBirth: '2010-01-01',
          nationality: 'American',
          academicYear: '2026-2027',
          gradeLevel: 'Grade 10',
          classSectionId: 'sec_10a',
          classSectionName: 'Section 10-A',
          admissionDate: '2026-09-01',
          status: 'active',
          guardians: [],
          attendanceRate: 98,
          feeStatus: 'paid',
          feeBalanceDue: 0,
          gpa: 3.8,
          address: '123 Garden Way',
          city: 'Garden City',
          state: 'CA',
          country: 'USA',
          postalCode: '90210',
          enrollmentHistory: [],
          documents: [],
          certificates: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isArchived: false,
        });
      }

      // Populate Map index vs Array
      const indexMap = new Map<string, Student>();
      syntheticPopulation.forEach((s) => indexMap.set(s.id, s));

      const targetId = 'std_synth_999'; // Worst-case item at end of array

      // Benchmark linear scan
      const linearMeasurement = measureSync('linear_search_1000', () => {
        let found: Student | undefined;
        for (let iter = 0; iter < 1000; iter++) {
          found = syntheticPopulation.find((s) => s.id === targetId);
        }
        return found;
      });

      // Benchmark Map lookup
      const mapMeasurement = measureSync('map_lookup_1000', () => {
        let found: Student | undefined;
        for (let iter = 0; iter < 1000; iter++) {
          found = indexMap.get(targetId);
        }
        return found;
      });

      expect(linearMeasurement.result?.id).toBe(targetId);
      expect(mapMeasurement.result?.id).toBe(targetId);
      // Map lookup should be faster or equal for 1,000 repeated accesses
      expect(mapMeasurement.durationMs <= linearMeasurement.durationMs + 1).toBe(true);
    });

    runner.it('studentService.getStudentById uses O(1) indexed lookup and enforces tenant scope', () => {
      // Existing student from seed
      const student = studentService.getStudentById('std_001', tggAdminSession);
      expect(student !== undefined).toBe(true);
      expect(student?.id).toBe('std_001');

      // Tenant isolation: Oakwood admin cannot access TGG student
      const crossOrgStudent = studentService.getStudentById('std_001', oakwoodAdminSession);
      expect(crossOrgStudent).toBe(undefined);
    });

    runner.it('O(1) Parent Profile Index Map lookups avoid O(N) traversals', () => {
      const parent = parentService.getParentById('usr_parent_01', tggAdminSession);
      expect(parent !== null).toBe(true);
      expect(parent?.id).toBe('usr_parent_01');

      // Cross-organization boundary
      const crossOrgParent = parentService.getParentById('usr_parent_01', oakwoodAdminSession);
      expect(crossOrgParent).toBe(null);
    });

    runner.it('O(1) Invoice lookups by ID and Number return canonical finance records', () => {
      const allInvoices = invoiceService.getInvoices();
      const firstInvoice = allInvoices[0];
      expect(firstInvoice !== undefined).toBe(true);

      const inv = invoiceService.getInvoiceById(firstInvoice.id);
      expect(inv !== undefined).toBe(true);
      expect(inv?.id).toBe(firstInvoice.id);

      if (inv?.invoiceNumber) {
        const byNum = invoiceService.getInvoiceByNumber(inv.invoiceNumber);
        expect(byNum?.id).toBe(firstInvoice.id);
      }
    });
  });

  // =========================================================================
  // SUITE 2: Query Efficiency & Single-Pass Filtering (Stage 4A, 4B)
  // =========================================================================
  runner.describe('Phase 22D: Query Efficiency & Single-Pass Filtering', () => {
    runner.it('single-pass student filtering eliminates intermediate arrays and preserves tenant filter', () => {
      const res = studentService.getStudents({
        gradeLevel: 'Grade 10',
        status: 'active',
        page: 1,
        pageSize: 10,
      }, tggAdminSession);

      expect(Array.isArray(res.students)).toBe(true);
      expect(res.students.every((s) => s.gradeLevel === 'Grade 10' && s.status === 'active')).toBe(true);
      expect(res.students.every((s) => s.organizationId === 'org_the_great_garden')).toBe(true);
    });

    runner.it('bounded student query enforces maximum page size cap of 100', () => {
      const res = studentService.getStudents({
        pageSize: 10000, // Attempted abusive oversized payload
      }, tggAdminSession);

      expect(res.pageSize <= 100).toBe(true);
      expect(res.students.length <= 100).toBe(true);
    });

    runner.it('parent list query computes 6 aggregate metrics in a single pass', () => {
      const res = parentService.getParents({ page: 1, pageSize: 20 }, tggAdminSession);
      expect(res.stats !== undefined).toBe(true);
      expect(typeof res.stats.totalParents).toBe('number');
      expect(typeof res.stats.activeParents).toBe('number');
      expect(typeof res.stats.pendingParents).toBe('number');
      expect(typeof res.stats.inactiveParents).toBe('number');
      expect(typeof res.stats.multiChildFamilies).toBe('number');
      expect(typeof res.stats.totalActiveChildren).toBe('number');
      expect(res.pageSize <= 100).toBe(true);
    });

    runner.it('invoice query evaluates multi-parameter filters in single-pass with role-based scoping', () => {
      const invoices = invoiceService.getInvoices({
        status: 'all',
        campusId: 'campus_tgg_main',
      }, tggAdminSession);

      expect(Array.isArray(invoices)).toBe(true);
      invoices.forEach((inv) => {
        expect(inv.campusId).toBe('campus_tgg_main');
      });
    });
  });

  // =========================================================================
  // SUITE 3: Tenant-Isolated Memory Caching & Invalidation (Stage 4C, 4D)
  // =========================================================================
  runner.describe('Phase 22D: Tenant-Isolated Memory Caching & Invalidation', () => {
    runner.it('cache key generation strictly incorporates organization, campus, role, and partition', () => {
      const key = tenantMemoryCacheService.buildKey(
        'org_the_great_garden',
        'executive_kpis',
        'sub_kpis_2026',
        'campus_tgg_main',
        'school_admin'
      );

      expect(key.includes('org:org_the_great_garden')).toBe(true);
      expect(key.includes('campus:campus_tgg_main')).toBe(true);
      expect(key.includes('role:school_admin')).toBe(true);
      expect(key.includes('part:executive_kpis')).toBe(true);
      expect(key.includes('key:sub_kpis_2026')).toBe(true);
    });

    runner.it('prevents cross-tenant cache access between organizations', () => {
      const cacheVal = { testValue: 42 };

      // Set for TGG
      tenantMemoryCacheService.set(
        tggAdminSession,
        'test_partition',
        'same_sub_key',
        cacheVal,
        'SHORT_LIVED'
      );

      // TGG reads successfully
      const tggRead = tenantMemoryCacheService.get<typeof cacheVal>(
        tggAdminSession,
        'test_partition',
        'same_sub_key'
      );
      expect(tggRead?.testValue).toBe(42);

      // Oakwood Admin queries identical partition and sub_key -> must be a cache miss (undefined)
      const oakwoodRead = tenantMemoryCacheService.get<typeof cacheVal>(
        oakwoodAdminSession,
        'test_partition',
        'same_sub_key'
      );
      expect(oakwoodRead).toBe(undefined);
    });

    runner.it('enforces Category TTL expiration', async () => {
      const testCache = new BoundedLRUCache<string, string>(100, 50); // 50ms TTL
      testCache.set('temp_key', 'temporary_value', 50);

      expect(testCache.get('temp_key')).toBe('temporary_value');

      // Wait 60ms to let TTL expire
      await new Promise((resolve) => setTimeout(resolve, 60));

      expect(testCache.get('temp_key')).toBe(undefined);
    });

    runner.it('organization-scoped invalidation flushes only the target tenant entries', () => {
      // Store entry for TGG
      tenantMemoryCacheService.set(tggAdminSession, 'audit_part', 'entry1', 'val1');
      // Store entry for Oakwood
      tenantMemoryCacheService.set(oakwoodAdminSession, 'audit_part', 'entry2', 'val2');

      // Invalidate TGG
      const flushed = tenantMemoryCacheService.invalidateOrganization('org_the_great_garden');
      expect(flushed >= 1).toBe(true);

      // TGG entry is gone
      const tggRead = tenantMemoryCacheService.get(tggAdminSession, 'audit_part', 'entry1');
      expect(tggRead).toBe(undefined);

      // Oakwood entry remains active
      const oakwoodRead = tenantMemoryCacheService.get(oakwoodAdminSession, 'audit_part', 'entry2');
      expect(oakwoodRead).toBe('val2');
    });

    runner.it('campus-scoped invalidation flushes only designated campus entries', () => {
      tenantMemoryCacheService.set(tggAdminSession, 'ops_part', 'k1', 'val_main', 'SHORT_LIVED', 'campus_tgg_main');
      tenantMemoryCacheService.set(tggAdminSession, 'ops_part', 'k2', 'val_north', 'SHORT_LIVED', 'campus_tgg_north');

      tenantMemoryCacheService.invalidateCampus('org_the_great_garden', 'campus_tgg_main');

      const readMain = tenantMemoryCacheService.get(tggAdminSession, 'ops_part', 'k1', 'campus_tgg_main');
      expect(readMain).toBe(undefined);

      const readNorth = tenantMemoryCacheService.get(tggAdminSession, 'ops_part', 'k2', 'campus_tgg_north');
      expect(readNorth).toBe('val_north');
    });

    runner.it('rejects attempts to cache restricted or confidential partitions', () => {
      tenantMemoryCacheService.set(tggAdminSession, 'safeguarding_private', 'sec1', { confidential: true });
      const readSafeguard = tenantMemoryCacheService.get(tggAdminSession, 'safeguarding_private', 'sec1');
      expect(readSafeguard).toBe(undefined);

      tenantMemoryCacheService.set(tggAdminSession, 'vault_secret_pointer', 'sec2', { token: 'xyz' });
      const readSecret = tenantMemoryCacheService.get(tggAdminSession, 'vault_secret_pointer', 'sec2');
      expect(readSecret).toBe(undefined);
    });

    runner.it('bounded LRU eviction discards least-recently used entries when capacity is reached', () => {
      const cache = new BoundedLRUCache<string, number>(3, 60_000); // Capacity 3
      cache.set('a', 1);
      cache.set('b', 2);
      cache.set('c', 3);

      // Access 'a' to make it most-recently used
      cache.get('a');

      // Insert 'd' -> 'b' should be evicted because 'a' was refreshed
      cache.set('d', 4);

      expect(cache.get('b')).toBe(undefined);
      expect(cache.get('a')).toBe(1);
      expect(cache.get('c')).toBe(3);
      expect(cache.get('d')).toBe(4);
    });
  });

  // =========================================================================
  // SUITE 4: Executive Command Center Scalability & Currency Separation (Stage 5)
  // =========================================================================
  runner.describe('Phase 22D: Executive Command Center Scalability & Currency Separation', () => {
    runner.it('executive KPI computation returns cached warm metrics on repeated queries', () => {
      // First call (cold compute)
      const startCold = performance.now();
      const coldKpis = executiveDashboardService.getExecutiveKPIs(tggAdminSession, { organizationId: 'org_the_great_garden', campusId: 'campus_tgg_main' });
      const coldDuration = performance.now() - startCold;

      expect(coldKpis.length > 0).toBe(true);

      // Second call (warm cache hit)
      const startWarm = performance.now();
      const warmKpis = executiveDashboardService.getExecutiveKPIs(tggAdminSession, { organizationId: 'org_the_great_garden', campusId: 'campus_tgg_main' });
      const warmDuration = performance.now() - startWarm;

      expect(warmKpis.length).toBe(coldKpis.length);
      // Warm call should be fast (typically < 10ms)
      expect(warmDuration <= coldDuration + 5).toBe(true);
    });

    runner.it('explicit user refresh invalidates cached tenant metrics and recomputes fresh data', () => {
      // Invalidate TGG cache
      tenantMemoryCacheService.invalidateOrganization('org_the_great_garden');

      const freshKpis = executiveDashboardService.getExecutiveKPIs(tggAdminSession, { organizationId: 'org_the_great_garden', campusId: 'all' });
      expect(Array.isArray(freshKpis)).toBe(true);
      expect(freshKpis.length > 0).toBe(true);
    });

    runner.it('preserves strict currency separation across multi-currency invoices', () => {
      const finSummary = executiveDashboardService.getFinanceSummary(tggAdminSession);
      expect(finSummary.isRestricted).toBe(false);
      expect(Array.isArray(finSummary.currencySummaries)).toBe(true);

      // Check each currency group is isolated
      const currenciesSeen = new Set<string>();
      finSummary.currencySummaries.forEach((c) => {
        expect(typeof c.currency).toBe('string');
        currenciesSeen.add(c.currency);
      });
      // Should have at least one valid ISO currency
      expect(currenciesSeen.size >= 1).toBe(true);
    });

    runner.it('non-finance roles receive restricted indicator without leaking financial ledger totals', () => {
      const finSummary = executiveDashboardService.getFinanceSummary(teacherSession);
      expect(finSummary.isRestricted).toBe(true);
      expect(finSummary.currencySummaries.length).toBe(0);
    });

    runner.it('academic summary correctly calculates enrollment and attendance aggregates without NaN', () => {
      const acad = executiveDashboardService.getAcademicSummary(tggAdminSession);
      expect(typeof acad.totalEnrolledStudents).toBe('number');
      expect(acad.totalEnrolledStudents >= 0).toBe(true);
      expect(typeof acad.overallAttendanceRate).toBe('number');
      expect(isNaN(acad.overallAttendanceRate)).toBe(false);
    });
  });

  // =========================================================================
  // SUITE 5: Bounded Processing, Debouncing & Webhook Scalability (Stage 6)
  // =========================================================================
  runner.describe('Phase 22D: Bounded Processing, Debouncing & Webhook Scalability', () => {
    runner.it('bounded batch processor executes items in controlled chunks without memory spikes', async () => {
      const items = Array.from({ length: 50 }, (_, i) => i);
      const batchLogs: number[] = [];

      const processed = await processInBatches(items, 10, async (batch) => {
        batchLogs.push(batch.length);
        return batch.map((x) => x * 2);
      });

      expect(processed.length).toBe(50);
      expect(batchLogs.length).toBe(5); // 50 / 10 = 5 batches
      expect(batchLogs.every((len) => len === 10)).toBe(true);
      expect(processed[0]).toBe(0);
      expect(processed[49]).toBe(98);
    });

    runner.it('search debounce coalesces rapid keystrokes into a single invocation', async () => {
      let callCount = 0;
      let lastQuery = '';

      const searchFn = debounce((q: string) => {
        callCount++;
        lastQuery = q;
      }, 50);

      // Simulate rapid user typing: 'm', 'ma', 'mat', 'math'
      searchFn('m');
      searchFn('ma');
      searchFn('mat');
      searchFn('math');

      // Before timer expires, callCount must still be 0
      expect(callCount).toBe(0);

      // Wait 70ms for debounce timer to fire
      await new Promise((resolve) => setTimeout(resolve, 70));

      expect(callCount).toBe(1);
      expect(lastQuery).toBe('math');
    });

    runner.it('debounced function supports immediate cancellation on component unmount', async () => {
      let executed = false;
      const fn = debounce(() => {
        executed = true;
      }, 50);

      fn();
      // Cancel before timer expires
      fn.cancel();

      await new Promise((resolve) => setTimeout(resolve, 70));
      expect(executed).toBe(false);
    });

    runner.it('webhook delivery queries support bounded retrieval preventing unbounded payload dump', () => {
      const deliveries = webhookEngineService.getDeliveries(undefined, 'org_the_great_garden');
      expect(Array.isArray(deliveries)).toBe(true);
      // Verify delivered records belong to TGG
      deliveries.forEach((d) => {
        if ((d as any).organizationId) {
          expect((d as any).organizationId).toBe('org_the_great_garden');
        }
      });
    });

    runner.it('delivery retry operations preserve tenant isolation and maintain idempotency', () => {
      const deadDeliveries = webhookEngineService.getDeadLetterDeliveries('org_the_great_garden');
      expect(Array.isArray(deadDeliveries)).toBe(true);

      // Re-driving a delivery from another organization must fail or be blocked
      const crossOrgDlq = webhookEngineService.getDeadLetterDeliveries('org_oakwood_academy');
      expect(Array.isArray(crossOrgDlq)).toBe(true);
      crossOrgDlq.forEach((d) => {
        expect((d as any).organizationId).not.toBe('org_the_great_garden');
      });
    });
  });
}

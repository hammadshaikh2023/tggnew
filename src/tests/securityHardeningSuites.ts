/**
 * The Great Garden School OS - Phase 22C Test Suites
 * Security, Privacy, Multi-Tenant Isolation & Authorization Hardening
 */

import { TestRunner, expect } from './testRunner';
import { authService } from '../services/auth/authService';
import { rolePermissionService } from '../services/auth/rolePermissionService';
import { studentService } from '../services/students/studentService';
import { parentService } from '../services/parents/parentService';
import { parentPortalService } from '../services/parents/parentPortalService';
import { studentSafeguardingService } from '../services/studentServices/studentSafeguardingService';
import { studentHealthService } from '../services/health/studentHealthService';
import { payrollService } from '../services/hr/payrollService';
import { auditService } from '../services/audit/auditService';
import { integrationRegistryService } from '../services/integrations/integrationRegistryService';
import { apiGovernanceService } from '../services/integrations/apiGovernanceService';
import { webhookEngineService } from '../services/integrations/webhookEngineService';
import {
  maskNationalId,
  maskEmail,
  maskPhone,
  maskBankAccount,
  maskSecretKey,
  sanitizeLogPayload,
  validateTenantAccess,
} from '../utils/privacyAndSecurityUtil';
import { UserSession } from '../types/auth';

export function registerSecurityHardeningTests(runner: TestRunner): void {
  // =========================================================================
  // SUITE 1: Authentication Hardening, Session Validation & Privilege Escalation
  // =========================================================================
  runner.describe('Phase 22C: Authentication Hardening & Privilege Escalation Defenses', () => {
    runner.it('blocks unauthorized role switching when target role is not in availableRoles', async () => {
      // Simulate standard teacher session
      const teacherSession: UserSession = {
        userId: 'usr_teacher_test_01',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'teacher.secure@thegreatgarden.edu',
        fullName: 'Test Teacher',
        primaryRole: 'teacher',
        activeRole: 'teacher',
        availableRoles: ['teacher'], // Only teacher role permitted
        permissions: [],
        token: `jwt_test_${Date.now()}`,
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      authService.loginAs(teacherSession);

      // Attempt privilege escalation to super_admin
      const switchResult = authService.switchRole('super_admin');
      expect(switchResult).toBe(false);

      // Verify activeRole was NOT escalated
      const current = authService.getSession();
      expect(current?.activeRole).toBe('teacher');
    });

    runner.it('blocks cross-organization campus hopping for non-super-admin users', async () => {
      const studentSession: UserSession = {
        userId: 'std_test_hopping',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'student.hopping@thegreatgarden.edu',
        fullName: 'Campus Bound Student',
        primaryRole: 'student',
        activeRole: 'student',
        availableRoles: ['student'],
        permissions: [],
        token: `jwt_test_${Date.now()}`,
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      authService.loginAs(studentSession);

      // Attempt to hop to another campus
      const hopResult = authService.switchCampus('campus_tgg_north');
      expect(hopResult).toBe(false);

      const current = authService.getSession();
      expect(current?.campusId).toBe('campus_tgg_main');
    });

    runner.it('detects and invalidates expired or corrupted user sessions', async () => {
      const expiredSession: UserSession = {
        userId: 'usr_expired_01',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'expired@thegreatgarden.edu',
        fullName: 'Expired User',
        primaryRole: 'teacher',
        activeRole: 'teacher',
        availableRoles: ['teacher'],
        permissions: [],
        token: 'jwt_expired_tok',
        expiresAt: new Date(Date.now() - 10000).toISOString(), // In the past
      };

      const validation = authService.validateSession(expiredSession);
      expect(validation.valid).toBe(false);
      expect(validation.reason?.includes('expired')).toBe(true);
    });
  });

  // =========================================================================
  // SUITE 2: Multi-Tenant & Campus Scope Boundary Isolation
  // =========================================================================
  runner.describe('Phase 22C: Multi-Tenant & Campus Scope Boundary Isolation', () => {
    runner.it('strictly confines student retrieval to the authenticated organization', async () => {
      const orgBSession: UserSession = {
        userId: 'usr_org_b_admin',
        organizationId: 'org_oakwood_academy', // External organization
        organizationName: 'Oakwood Academy',
        campusId: 'campus_oakwood_main',
        campusName: 'Oakwood Main',
        email: 'admin@oakwood.edu',
        fullName: 'Oakwood Admin',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'jwt_org_b_sec',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Query all students with Org B session
      const orgBStudents = studentService.getAllStudents(orgBSession);
      // All existing seed students belong to 'org_the_great_garden'
      const leakedSeeds = orgBStudents.filter((s) => s.organizationId === 'org_the_great_garden');
      expect(leakedSeeds.length).toBe(0);

      // Attempt single student query for org A student using org B session
      const orgAStudent = studentService.getStudentById('std_001', orgBSession);
      expect(orgAStudent).toBe(undefined);
    });

    runner.it('strictly confines parent retrieval to the authenticated organization', async () => {
      const orgBSession: UserSession = {
        userId: 'usr_org_b_admin',
        organizationId: 'org_oakwood_academy',
        organizationName: 'Oakwood Academy',
        campusId: 'campus_oakwood_main',
        campusName: 'Oakwood Main',
        email: 'admin@oakwood.edu',
        fullName: 'Oakwood Admin',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'jwt_org_b_sec',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      const orgBParents = parentService.getParents({ page: 1, pageSize: 50 }, orgBSession);
      const leakedParents = orgBParents.data.filter((p) => p.organizationId === 'org_the_great_garden');
      expect(leakedParents.length).toBe(0);

      const singleParent = parentService.getParentById('usr_parent_01', orgBSession);
      expect(singleParent).toBe(null);
    });
  });

  // =========================================================================
  // SUITE 3: Object-Level Authorization & IDOR / BOLA Mitigations
  // =========================================================================
  runner.describe('Phase 22C: Object-Level Authorization & IDOR / BOLA Mitigations', () => {
    runner.it('eliminates hardcoded stu_001 backdoors in student and parent permission rules', async () => {
      // Student session for student 99
      const student99Session: UserSession = {
        userId: 'std_099',
        studentId: 'std_099',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'student99@thegreatgarden.edu',
        fullName: 'Student 99',
        primaryRole: 'student',
        activeRole: 'student',
        availableRoles: ['student'],
        permissions: [{ id: 'p1', module: 'students', resource: 'students', action: 'view', scope: 'own_students' }],
        token: 'jwt_std_99',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Check permission for student 99 viewing their own record
      const canViewOwn = rolePermissionService.hasPermission(student99Session, 'students', 'view', {
        targetStudentId: 'std_099',
      });
      expect(canViewOwn).toBe(true);

      // Check permission for student 99 attempting to view stu_001 (should be blocked; no backdoor!)
      const canViewOther = rolePermissionService.hasPermission(student99Session, 'students', 'view', {
        targetStudentId: 'stu_001',
      });
      expect(canViewOther).toBe(false);
    });

    runner.it('eliminates usr_parent_01 fallback in parent portal preventing IDOR leakage', async () => {
      // Unlinked parent session
      const unlinkedParentSession: UserSession = {
        userId: 'usr_parent_unregistered_99',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'unlinked@gmail.com',
        fullName: 'Unlinked Parent',
        primaryRole: 'parent',
        activeRole: 'parent',
        availableRoles: ['parent'],
        linkedStudentIds: [], // Has NO linked students!
        permissions: [],
        token: 'jwt_par_unlinked',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Must return empty array and NOT fall back to usr_parent_01's children!
      const children = parentPortalService.getAuthorizedChildren(unlinkedParentSession);
      expect(children.length).toBe(0);

      // Verify child access verification blocks arbitrary student queries
      const hasAccessToStu1 = parentPortalService.verifyChildAccess('stu_001', unlinkedParentSession);
      expect(hasAccessToStu1).toBe(false);
    });

    runner.it('prevents IDOR in employee self-service payslip retrieval', async () => {
      // Ordinary teacher session
      const teacherSession: UserSession = {
        userId: 'usr_teacher_alice',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'alice.teacher@thegreatgarden.edu',
        fullName: 'Alice Teacher',
        primaryRole: 'teacher',
        activeRole: 'teacher',
        availableRoles: ['teacher'],
        permissions: [],
        token: 'jwt_tea_alice',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Alice requests another employee's payslips (e.g. employee 'emp_bob_02')
      const stolenPayslips = payrollService.getMyPayslips('emp_bob_02', teacherSession);
      expect(stolenPayslips.length).toBe(0);

      // Non-HR role querying all payslips receives only their own records
      const allPayslips = payrollService.getPayslips({}, teacherSession);
      const foreignPayslips = allPayslips.filter((p) => p.employeeId !== 'usr_teacher_alice');
      expect(foreignPayslips.length).toBe(0);
    });
  });

  // =========================================================================
  // SUITE 4: Safeguarding, Medical & Sensitive Health Record Confidentiality
  // =========================================================================
  runner.describe('Phase 22C: Safeguarding, Medical & Sensitive Health Record Confidentiality', () => {
    runner.it('strictly restricts safeguarding concerns from unauthorized roles', async () => {
      const teacherSession: UserSession = {
        userId: 'usr_teacher_01',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'teacher@thegreatgarden.edu',
        fullName: 'Teacher User',
        primaryRole: 'teacher',
        activeRole: 'teacher',
        availableRoles: ['teacher'],
        permissions: [],
        token: 'jwt_tea_01',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Teacher query for safeguarding concerns must return empty
      const teacherConcerns = studentSafeguardingService.getConcerns(teacherSession);
      expect(teacherConcerns.length).toBe(0);

      // Teacher direct ID query for concern must return undefined
      const singleConcern = studentSafeguardingService.getConcernById('safe_001', teacherSession);
      expect(singleConcern).toBe(undefined);
    });

    runner.it('enforces multi-tenant and campus isolation on safeguarding concerns for counselors', async () => {
      const counselorSession: UserSession = {
        userId: 'usr_counselor_01',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'counselor@thegreatgarden.edu',
        fullName: 'Campus Counselor',
        primaryRole: 'counselor',
        activeRole: 'counselor',
        availableRoles: ['counselor'],
        permissions: [],
        token: 'jwt_coun_01',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      const concerns = studentSafeguardingService.getConcerns(counselorSession);
      // All returned concerns must match counselor's organization and campus
      for (const c of concerns) {
        expect(c.organizationId).toBe('org_the_great_garden');
        expect(c.campusId).toBe('campus_tgg_main');
      }
    });

    runner.it('enforces multi-tenant isolation on student health profiles', async () => {
      const orgBSession: UserSession = {
        userId: 'usr_nurse_org_b',
        organizationId: 'org_oakwood_academy',
        organizationName: 'Oakwood Academy',
        campusId: 'campus_oakwood_main',
        campusName: 'Oakwood Main',
        email: 'nurse@oakwood.edu',
        fullName: 'Oakwood Nurse',
        primaryRole: 'medical_nurse',
        activeRole: 'medical_nurse',
        availableRoles: ['medical_nurse'],
        permissions: [],
        token: 'jwt_nurse_b',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      const profiles = studentHealthService.getHealthProfiles({}, orgBSession);
      const leakedProfiles = profiles.filter((p) => p.organizationId === 'org_the_great_garden');
      expect(leakedProfiles.length).toBe(0);
    });
  });

  // =========================================================================
  // SUITE 5: Integration Hub & API Governance Security Hardening
  // =========================================================================
  runner.describe('Phase 22C: Integration Hub & API Governance Security Hardening', () => {
    runner.it('isolates vault secret references by organization', async () => {
      const adminSession: UserSession = {
        userId: 'usr_admin_tgg',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'admin@thegreatgarden.edu',
        fullName: 'TGG Admin',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'jwt_admin_tgg',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Register secret under TGG organization
      const secret = integrationRegistryService.registerSecret(adminSession, {
        name: 'TGG S3 Master Key',
        providerKey: 'aws_s3',
        secretType: 'API_KEY',
        environment: 'PRODUCTION',
        maskedValue: 'AKIA••••••••789A',
        organizationId: 'org_the_great_garden',
      });

      // Verify retrieval within org
      const found = integrationRegistryService.getSecretById(secret.id, 'org_the_great_garden');
      expect(found?.name).toBe('TGG S3 Master Key');

      // Attempt retrieval from another organization (should return undefined)
      const leakedSecret = integrationRegistryService.getSecretById(secret.id, 'org_oakwood_academy');
      expect(leakedSecret).toBe(undefined);
    });

    runner.it('prevents cross-organization secret rotation for API clients and vault secrets', async () => {
      const intruderSession: UserSession = {
        userId: 'usr_intruder',
        organizationId: 'org_oakwood_academy',
        organizationName: 'Oakwood Academy',
        campusId: 'campus_oakwood_main',
        campusName: 'Oakwood Main',
        email: 'intruder@oakwood.edu',
        fullName: 'Intruder Admin',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'jwt_intruder',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Attempt to rotate a TGG API client
      const rotationResult = apiGovernanceService.rotateClientSecret(intruderSession, 'client_sis_core');
      expect(rotationResult.success).toBe(false);

      // Attempt to inspect TGG API client from external org
      const client = apiGovernanceService.getClientById('client_sis_core', 'org_oakwood_academy');
      expect(client).toBe(undefined);
    });

    runner.it('defends DLQ redrive and purge operations with multi-tenant authorization', async () => {
      const intruderSession: UserSession = {
        userId: 'usr_intruder',
        organizationId: 'org_oakwood_academy',
        organizationName: 'Oakwood Academy',
        campusId: 'campus_oakwood_main',
        campusName: 'Oakwood Main',
        email: 'intruder@oakwood.edu',
        fullName: 'Intruder Admin',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'jwt_intruder',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Disallow cross-tenant purge on delivery
      const purgeSuccess = webhookEngineService.purgeDeadLetterDelivery(intruderSession, 'del_dlq_001');
      // If delivery belongs to TGG, purge must be rejected or not found
      expect(purgeSuccess).toBe(false);
    });
  });

  // =========================================================================
  // SUITE 6: Data Privacy, PII Scrubbing & Audit Trail Sanitization
  // =========================================================================
  runner.describe('Phase 22C: Data Privacy, PII Scrubbing & Audit Trail Sanitization', () => {
    runner.it('accurately masks sensitive PII attributes including National IDs, emails, and cards', async () => {
      const maskedNatId = maskNationalId('NAT-ID-884920');
      expect(maskedNatId).toBe('***-**-4920');

      const maskedMail = maskEmail('amanda.lawrence@gmail.com');
      expect(maskedMail).toBe('a***e@gmail.com');

      const maskedBank = maskBankAccount('9876543210987654');
      expect(maskedBank).toBe('**** **** **** 7654');

      const maskedKey = maskSecretKey('sk_' + 'live_948f98a3b82193f9a');
      expect(maskedKey.includes('***...')).toBe(true);
    });

    runner.it('automatically sanitizes secrets, tokens, and credentials in the immutable audit log', async () => {
      const adminSession: UserSession = {
        userId: 'usr_admin_audit_test',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'admin.audit@thegreatgarden.edu',
        fullName: 'Admin Auditor',
        primaryRole: 'school_admin',
        activeRole: 'school_admin',
        availableRoles: ['school_admin'],
        permissions: [],
        token: 'jwt_audit_tok',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      // Attempt to log entry containing plaintext passwords and API keys
      const logEntry = auditService.log(
        adminSession,
        'SYSTEM_CONFIG_UPDATED' as any,
        'Integration' as any,
        'int_stripe',
        'Stripe Integration',
        {
          apiKey: 'sk_' + 'live_very_secret_key_12345',
          password: 'SuperSecretPassword123!',
          clientSecret: 'secret_abc_xyz',
          publicSetting: 'enabled',
        },
        undefined,
        'Updated configuration'
      );

      // Verify sanitized newState in the logged audit entry
      expect(logEntry.newState.apiKey.includes('very_secret')).toBe(false);
      expect(logEntry.newState.password.includes('SuperSecret')).toBe(false);
      expect(logEntry.newState.publicSetting).toBe('enabled');
    });

    runner.it('denies audit trail access to non-administrative / non-compliance roles', async () => {
      const studentSession: UserSession = {
        userId: 'std_audit_spy',
        organizationId: 'org_the_great_garden',
        organizationName: 'The Great Garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        email: 'student.spy@thegreatgarden.edu',
        fullName: 'Student Spy',
        primaryRole: 'student',
        activeRole: 'student',
        availableRoles: ['student'],
        permissions: [],
        token: 'jwt_spy_tok',
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
      };

      const auditLogs = auditService.getLogs({}, studentSession);
      expect(auditLogs.length).toBe(0);
    });
  });
}

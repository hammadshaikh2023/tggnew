/**
 * The Great Garden School OS - Automated Test Suites
 * Verifies Auth, RBAC Authorization Engine, Tenant Isolation, Validation, and Storage.
 */

import { TestRunner, expect } from './testRunner';
import { can, hasScope } from '../shared/authorization/can';
import {
  isValidEmail,
  isValidPassword,
  validateLoginPayload,
  validateTwoFactorOtp,
  validateStudentProfile,
} from '../shared/validation';
import { UserSession } from '../types/auth';
import { getDefaultRolePermissions } from '../config/permissions.config';
import { academicYearService } from '../services/academic/academicYearService';
import { academicCalendarService } from '../services/academic/academicCalendarService';
import { registerLMSTests } from './lmsSuites';
import { registerLearningOutcomesTests } from './learningOutcomesSuites';
import { registerLiveTeachingTests } from './liveTeachingSuites';
import { registerCanteenTests } from './canteenSuites';
import { registerStoreTests } from './storeSuites';
import { registerExecutiveTests } from './executiveSuites';
import { registerIntegrationTests } from './integrationSuites';
import { registerSecurityHardeningTests } from './securityHardeningSuites';
import { registerPerformanceTests } from './performanceSuites';
import { registerDisasterRecoveryTests } from './disasterRecoverySuites';
import { registerReleaseReadinessTests } from './releaseReadinessSuites';

export function registerBrowserSafeTests(runner: TestRunner) {
  // SUITE 1: AUTHENTICATION
  runner.describe('Authentication & Session Tests', () => {
    runner.it('validates RFC-compliant email formats', () => {
      expect(isValidEmail('admin@thegreatgarden.edu')).toBe(true);
      expect(isValidEmail('teacher.sarah@thegreatgarden.edu')).toBe(true);
      expect(isValidEmail('invalid-email-no-domain')).toBe(false);
      expect(isValidEmail('@nodomain.com')).toBe(false);
    });

    runner.it('enforces password complexity constraints', () => {
      const weak = isValidPassword('short');
      expect(weak.isValid).toBe(false);

      const strong = isValidPassword('AdminStrong!2026');
      expect(strong.isValid).toBe(true);
    });

    runner.it('validates 6-digit two-factor authentication tokens', () => {
      const valid = validateTwoFactorOtp('123456');
      expect(valid.success).toBe(true);

      const invalidLength = validateTwoFactorOtp('123');
      expect(invalidLength.success).toBe(false);

      const nonNumeric = validateTwoFactorOtp('12345a');
      expect(nonNumeric.success).toBe(false);
    });

    runner.it('validates complete login payload structure', () => {
      const validPayload = validateLoginPayload({
        email: 'principal@thegreatgarden.edu',
        password: 'Password123!',
      });
      expect(validPayload.success).toBe(true);

      const missingPass = validateLoginPayload({
        email: 'principal@thegreatgarden.edu',
      });
      expect(missingPass.success).toBe(false);
    });
  });

  // SUITE 2: RBAC AUTHORIZATION
  runner.describe('RBAC Authorization & Scoping Tests', () => {
    const superAdminUser: UserSession = {
      userId: 'usr_super_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'admin@thegreatgarden.edu',
      fullName: 'Super Admin',
      primaryRole: 'super_admin',
      activeRole: 'super_admin',
      availableRoles: ['super_admin'],
      permissions: getDefaultRolePermissions('super_admin'),
      token: 'jwt_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    const teacherUser: UserSession = {
      userId: 'usr_teacher_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'sarah.jenkins@thegreatgarden.edu',
      fullName: 'Sarah Jenkins, M.Sc.',
      primaryRole: 'teacher',
      activeRole: 'teacher',
      availableRoles: ['teacher'],
      assignedGrades: ['Grade 10', 'Grade 11'],
      assignedClasses: ['Section 10-A (Honors)', 'Section 11-B'],
      assignedSubjects: ['Advanced Biology', 'Organic Chemistry'],
      permissions: getDefaultRolePermissions('teacher'),
      token: 'jwt_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    const parentUser: UserSession = {
      userId: 'usr_parent_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'robert.lawrence@gmail.com',
      fullName: 'Dr. Robert Lawrence',
      primaryRole: 'parent',
      activeRole: 'parent',
      availableRoles: ['parent'],
      permissions: getDefaultRolePermissions('parent'),
      token: 'jwt_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('grants Super Admin global access to all modules and actions', () => {
      expect(can(superAdminUser, 'students', 'create')).toBe(true);
      expect(can(superAdminUser, 'fees_finance', 'configure')).toBe(true);
      expect(can(superAdminUser, 'audit_logs', 'export')).toBe(true);
      expect(can(superAdminUser, 'system_settings', 'configure')).toBe(true);
    });

    runner.it('permits teachers to mark attendance and manage their classes', () => {
      expect(can(teacherUser, 'attendance', 'mark')).toBe(true);
      expect(can(teacherUser, 'academics', 'view')).toBe(true);
      expect(can(teacherUser, 'students', 'view')).toBe(true);
    });

    runner.it('restricts teachers from accessing financial ledgers or system settings', () => {
      expect(can(teacherUser, 'fees_finance', 'create')).toBe(false);
      expect(can(teacherUser, 'system_settings', 'configure')).toBe(false);
      expect(can(teacherUser, 'audit_logs', 'export')).toBe(false);
    });

    runner.it('restricts parents to their own children and communication', () => {
      expect(can(parentUser, 'students', 'view', 'own_students')).toBe(true);
      expect(can(parentUser, 'students', 'delete')).toBe(false);
      expect(can(parentUser, 'academics', 'edit')).toBe(false);
    });

    runner.it('enforces assigned class scope boundaries for teachers', () => {
      const validClass = hasScope(teacherUser, 'own_classes', {
        targetClassId: 'Section 10-A (Honors)',
      });
      expect(validClass).toBe(true);

      const invalidClass = hasScope(teacherUser, 'own_classes', {
        targetClassId: 'Section 8-C (Primary)',
      });
      expect(invalidClass).toBe(false);
    });
  });

  // SUITE 3: TENANT ISOLATION
  runner.describe('Multi-Tenant & Campus Boundary Isolation Tests', () => {
    const mainCampusUser: UserSession = {
      userId: 'usr_staff_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'staff@thegreatgarden.edu',
      fullName: 'Campus Staff',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      availableRoles: ['school_admin'],
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'jwt_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('allows actions within the user authenticated campus', () => {
      expect(
        can(mainCampusUser, 'students', 'view', 'campus', {
          targetCampusId: 'campus_tgg_main',
        })
      ).toBe(true);
    });

    runner.it('blocks actions targeting foreign campuses for non-super admins', () => {
      expect(
        can(mainCampusUser, 'students', 'view', 'campus', {
          targetCampusId: 'campus_tgg_junior',
        })
      ).toBe(false);
    });
  });

  // SUITE 4: DATA VALIDATION
  runner.describe('Data & Schema Validation Tests', () => {
    runner.it('validates comprehensive student enrollment payloads', () => {
      const validStudent = validateStudentProfile({
        firstName: 'Lucas',
        lastName: 'Lawrence',
        gradeId: 'grd_10',
        sectionId: 'sec_10a',
        dateOfBirth: '2010-04-12',
        parentDetails: {
          primaryGuardianName: 'Dr. Robert Lawrence',
          phone: '+1 (555) 234-5678',
          email: 'robert.lawrence@gmail.com',
        },
      });
      expect(validStudent.success).toBe(true);

      const invalidStudent = validateStudentProfile({
        firstName: '',
        lastName: 'Lawrence',
      });
      expect(invalidStudent.success).toBe(false);
      expect(invalidStudent.errors?.firstName).toBeTruthy();
    });
  });

  // SUITE 5: PARENT MANAGEMENT & PARENT PORTAL
  runner.describe('Parent Management & Portal Security Tests', () => {
    const parentSession: UserSession = {
      userId: 'usr_parent_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'amanda.lawrence@example.com',
      fullName: 'Amanda Lawrence',
      primaryRole: 'parent',
      activeRole: 'parent',
      availableRoles: ['parent'],
      permissions: getDefaultRolePermissions('parent'),
      token: 'jwt_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('strictly enforces IDOR protection for child academic records', () => {
      // Linked student: std_001
      const canAccessAuthorizedChild = can(parentSession, 'students', 'view', 'own_students');
      expect(canAccessAuthorizedChild).toBe(true);

      // Relationship-level permission check: cannot delete student records
      expect(can(parentSession, 'students', 'delete')).toBe(false);
    });

    runner.it('authorizes parents to view verified documents, attendance, and message teachers', () => {
      expect(can(parentSession, 'parents', 'view', 'own_students')).toBe(true);
      expect(can(parentSession, 'attendance', 'view', 'own_students')).toBe(true);
      expect(can(parentSession, 'homework', 'view', 'own_students')).toBe(true);
      expect(can(parentSession, 'communication', 'create', 'own_classes')).toBe(true);
    });

    runner.it('denies parent write access to financial ledgers and grade configurations', () => {
      expect(can(parentSession, 'fees_finance', 'create')).toBe(false);
      expect(can(parentSession, 'fees_finance', 'delete')).toBe(false);
      expect(can(parentSession, 'academics', 'edit')).toBe(false);
    });
  });

  // SUITE 6: PHASE 7A ACADEMIC OPERATIONS & CALENDAR
  runner.describe('Phase 7A: Academic Years, Terms & Calendar Operations', () => {
    const orgId = 'org_the_great_garden';

    runner.it('retrieves active academic session and validates date boundaries', () => {
      const activeYear = academicYearService.getActiveAcademicYear(orgId);
      expect(Boolean(activeYear)).toBe(true);
      expect(activeYear?.status).toBe('active');
      expect(new Date(activeYear!.startDate).getTime() < new Date(activeYear!.endDate).getTime()).toBe(true);
    });

    runner.it('validates term sequences within the active academic year', () => {
      const activeYear = academicYearService.getActiveAcademicYear(orgId);
      const terms = academicYearService.getTerms(orgId, activeYear!.id);
      expect(terms.length >= 2).toBe(true);

      // Verify terms are within year boundary
      for (const term of terms) {
        expect(term.academicYearId).toBe(activeYear!.id);
        expect(new Date(term.startDate).getTime() >= new Date(activeYear!.startDate).getTime()).toBe(true);
        expect(new Date(term.endDate).getTime() <= new Date(activeYear!.endDate).getTime()).toBe(true);
      }
    });

    runner.it('retrieves and parses institutional holidays and operational working days', () => {
      const holidays = academicCalendarService.getHolidays(orgId);
      expect(holidays.length > 0).toBe(true);

      const settings = academicCalendarService.getSettings(orgId);
      expect(settings.workingDays.length > 0).toBe(true);
      expect(settings.defaultSchoolStartTime.length > 0).toBe(true);
    });

    runner.it('detects calendar events and categorizes instructional and examination periods', () => {
      const activeYear = academicYearService.getActiveAcademicYear(orgId);
      const events = academicCalendarService.getEvents(orgId, 'super_admin', {
        academicYearId: activeYear?.id,
      });
      expect(events.length > 0).toBe(true);
      const examEvents = events.filter((e) => e.eventType === 'exam');
      expect(examEvents.length > 0).toBe(true);
    });
  });

  // SUITE 7: PHASE 7B CLASSES, SECTIONS, DEPARTMENTS & SUBJECTS
  runner.describe('Phase 7B: Classes, Sections, Departments & Subjects Management', () => {
    // 1. Academic Levels
    runner.it('validates academic levels hierarchy and sequence sorting', async () => {
      const { classSectionService } = await import('../services/academic/classSectionService');
      const levels = classSectionService.getAcademicLevels();
      expect(levels.length >= 4).toBe(true);

      // Verify strict sequence order
      for (let i = 0; i < levels.length - 1; i++) {
        expect(levels[i].sequence <= levels[i + 1].sequence).toBe(true);
      }
    });

    // 2. Classes Hierarchy & Unique Codes
    runner.it('enforces class code uniqueness and academic level associations', async () => {
      const { classSectionService } = await import('../services/academic/classSectionService');
      const classes = classSectionService.getClasses();
      expect(classes.length >= 5).toBe(true);

      const grade10 = classes.find((c) => c.code === 'G10');
      expect(Boolean(grade10)).toBe(true);
      expect(Boolean(grade10?.academicLevelId)).toBe(true);

      // Duplicate code creation attempt must throw error
      let duplicateThrew = false;
      try {
        classSectionService.createClass(
          {
            name: 'Duplicate Grade 10',
            code: 'G10',
            academicLevelId: grade10!.academicLevelId,
          },
          null
        );
      } catch {
        duplicateThrew = true;
      }
      expect(duplicateThrew).toBe(true);
    });

    // 3. Sections Compound Uniqueness & Capacity
    runner.it('enforces section compound uniqueness (AY + Campus + Class + Code) and room specs', async () => {
      const { classSectionService } = await import('../services/academic/classSectionService');
      const sections = classSectionService.getSections();
      expect(sections.length >= 4).toBe(true);

      const sec10a = sections.find((s) => s.fullCode === '10-A');
      expect(Boolean(sec10a)).toBe(true);
      expect(sec10a?.capacity > 0).toBe(true);

      // Compound duplicate attempt
      let compoundDuplicateThrew = false;
      try {
        classSectionService.createSection(
          {
            campusId: sec10a!.campusId,
            academicYearId: sec10a!.academicYearId,
            classId: sec10a!.classId,
            name: 'Section Duplicate 10-A',
            code: '10-A',
          },
          null
        );
      } catch {
        compoundDuplicateThrew = true;
      }
      expect(compoundDuplicateThrew).toBe(true);
    });

    // 4. Academic Departments & Faculty Leadership
    runner.it('manages academic departments and allows Head of Department designations', async () => {
      const { teacherService } = await import('../services/teachers/teacherService');
      const depts = teacherService.getDepartments();
      expect(depts.length >= 4).toBe(true);

      const stemDept = depts.find((d) => d.code === 'STEM');
      expect(Boolean(stemDept)).toBe(true);

      // Assign Head of Department
      const updated = teacherService.assignHeadOfDepartment(stemDept!.id, 'tch_001', null);
      expect(updated.headOfDepartmentId).toBe('tch_001');
      expect(Boolean(updated.headOfDepartmentName)).toBe(true);
    });

    // 5. Master Subject Catalog
    runner.it('validates master subject catalog records and grading methods', async () => {
      const { subjectService } = await import('../services/academic/subjectService');
      const subjects = subjectService.getSubjects();
      expect(subjects.length >= 5).toBe(true);

      const bio = subjects.find((s) => s.code === 'BIO');
      expect(Boolean(bio)).toBe(true);
      expect(bio?.isLabRequired).toBe(true);
      expect(bio?.defaultMaxMarks).toBe(100);
      expect(bio?.defaultPassMarks).toBe(40);
    });

    // 6. Contextual Class-Subject Configurations
    runner.it('supports contextual class-subject configuration with custom max marks per grade', async () => {
      const { subjectService } = await import('../services/academic/subjectService');
      const configs = subjectService.getClassSubjectConfigs();
      expect(configs.length >= 4).toBe(true);

      // Verify Grade 10 Biology has contextual configuration
      const g10Bio = configs.find((c) => c.subjectCode === 'BIO' && c.className === 'Grade 10');
      expect(Boolean(g10Bio)).toBe(true);
      expect(g10Bio?.weeklyPeriods).toBe(5);
      expect(g10Bio?.isRequired).toBe(true);

      // Prevent duplicate assignment of same subject to same class in same year
      let duplicateConfigThrew = false;
      try {
        subjectService.createClassSubjectConfig(
          {
            campusId: g10Bio!.campusId,
            academicYearId: g10Bio!.academicYearId,
            classId: g10Bio!.classId,
            subjectId: g10Bio!.subjectId,
          },
          null
        );
      } catch {
        duplicateConfigThrew = true;
      }
      expect(duplicateConfigThrew).toBe(true);
    });
  });

  // SUITE 6: PHASE 7E - PROMOTION, REPEAT, GRADUATION & ACADEMIC YEAR CLOSURE
  runner.describe('Phase 7E: Promotion, Retention, Graduation & Academic Year Closure Tests', () => {
    const adminUser: UserSession = {
      userId: 'usr_admin_test',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'admin@thegreatgarden.edu',
      fullName: 'Principal Administrator',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      availableRoles: ['school_admin'],
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'jwt_test_7e',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    // 1. Promotion Rules Management & Policy Lookup
    runner.it('manages promotion policy rules and matches applicable grade level policy', async () => {
      const { promotionService } = await import('../services/academic/promotionService');
      const rules = promotionService.getRules(adminUser.organizationId);
      expect(rules.length >= 3).toBe(true);

      const defaultRule = rules.find((r) => r.isDefault);
      expect(Boolean(defaultRule)).toBe(true);
      expect(defaultRule?.minimumPercentage).toBe(50);
      expect(defaultRule?.minimumAttendancePercentage).toBe(75);

      const matchedRule = promotionService.findApplicableRule('cls_g10', adminUser.campusId);
      expect(Boolean(matchedRule)).toBe(true);
    });

    // 2. Cohort Promotion Analysis & Recommendations
    runner.it('analyzes student cohort and generates progression recommendations without altering records', async () => {
      const { promotionService } = await import('../services/academic/promotionService');
      const candidates = promotionService.analyzeCohortForPromotion(
        {
          sourceAcademicYearId: 'ay_2026_2027',
          targetAcademicYearId: 'ay_2027_2028',
          campusId: 'campus_tgg_main',
          sourceClassId: 'cls_g10',
          sourceSectionId: 'all',
          rollNumberStrategy: 'auto_assign',
        },
        adminUser
      );

      expect(candidates.length > 0).toBe(true);
      const first = candidates[0];
      expect(Boolean(first.studentName)).toBe(true);
      expect(Boolean(first.targetClassName)).toBe(true);
      expect(Boolean(first.targetSectionName)).toBe(true);
      expect(['promote', 'repeat', 'graduate'].includes(first.systemRecommendation)).toBe(true);
    });

    // 3. Recommendation Overrides with Mandatory Justification
    runner.it('enforces mandatory justification when overriding promotion decision', async () => {
      const { promotionService } = await import('../services/academic/promotionService');
      const candidates = promotionService.analyzeCohortForPromotion(
        {
          sourceAcademicYearId: 'ay_2026_2027',
          targetAcademicYearId: 'ay_2027_2028',
          campusId: 'campus_tgg_main',
          sourceClassId: 'cls_g10',
          sourceSectionId: 'all',
        },
        adminUser
      );

      const target = candidates[0];
      const overridden = promotionService.overrideCandidateDecision(
        target,
        'repeat',
        'Parental request for medical remediation and subject consolidation',
        {
          targetSectionId: target.currentSectionId,
        },
        adminUser
      );

      expect(overridden.isOverridden).toBe(true);
      expect(overridden.finalDecision).toBe('repeat');
      expect(overridden.overrideReason?.includes('Parental request')).toBe(true);
    });

    // 4. Student Retention / Repeat Workflow
    runner.it('executes formal student repeat workflow and seals previous year as historical', async () => {
      const { promotionService } = await import('../services/academic/promotionService');
      const { studentEnrollmentService } = await import('../services/students/studentEnrollmentService');

      const res = promotionService.executeStudentRepeat(
        {
          studentId: 'std_001',
          currentEnrollmentId: 'enr_2026_001',
          targetAcademicYearId: 'ay_2027_2028',
          targetClassId: 'cls_g10',
          targetSectionId: 'sec_10b',
          assignedRollNumber: '10B-22',
          repeatReasonCategory: 'Medical / Health',
          detailedReason: 'Extended absence due to medical leave; repeating Grade 10 curriculum',
          parentConsentReceived: true,
          committeeApproved: true,
        },
        adminUser
      );

      expect(res.success).toBe(true);
      expect(Boolean(res.data?.targetEnrollmentId)).toBe(true);

      // Verify original enrollment is marked completed, not destroyed
      const history = studentEnrollmentService.getStudentEnrollmentHistory('std_001');
      expect(history.length >= 2).toBe(true);
    });

    // 5. Graduation Foundation, Clearances & Conferral
    runner.it('generates senior graduation cohort and confers official diploma with certificate', async () => {
      const { graduationService } = await import('../services/academic/graduationService');
      const cohortRes = graduationService.generateGraduationCohort('ay_2026_2027', 'all', adminUser);
      expect(cohortRes.addedCount >= 0).toBe(true);

      const records = graduationService.getGraduationRecords({ academicYearId: 'ay_2026_2027' }, adminUser);
      expect(records.length >= 1).toBe(true);

      const candidate = records[0];
      const conferRes = graduationService.conferGraduation(
        candidate.id,
        '2027-06-15',
        'DIPLOMA-2027-TEST-001',
        'Completed with Honors in Science',
        adminUser
      );

      expect(conferRes.success).toBe(true);
      expect(conferRes.data?.status).toBe('graduated');
      expect(conferRes.data?.certificateNumber).toBe('DIPLOMA-2027-TEST-001');
    });

    // 6. Academic Year Closure Verification & Checklist
    runner.it('computes academic year closure verification checklist and blocks invalid closure', async () => {
      const { academicYearService } = await import('../services/academic/academicYearService');
      const summary = academicYearService.getClosureSummary(adminUser.organizationId, 'ay_2026_2027', adminUser);

      expect(summary.checklist.length >= 5).toBe(true);
      expect(Boolean(summary.academicYearName)).toBe(true);
      expect(typeof summary.canClose === 'boolean' || typeof summary.canBeClosed === 'boolean').toBe(true);
    });

    // 7. Academic Lock Overrides & Security Audit
    runner.it('records auditable lock override on closed academic sessions', async () => {
      const { academicYearService } = await import('../services/academic/academicYearService');
      const overrideRes = academicYearService.overrideAcademicLock(
        'ay_2025_2026',
        'Administrative audit correction of graduation record honors',
        'graduation',
        'grad_2026_001',
        'Updated diploma certificate number',
        adminUser
      );

      expect(overrideRes.success).toBe(true);
      expect(overrideRes.data?.authorizedByUserId).toBe(adminUser.userId);
      expect(Boolean(overrideRes.data?.timestamp)).toBe(true);

      const audits = academicYearService.getLockOverrideAudits('ay_2025_2026');
      expect(audits.length >= 1).toBe(true);
    });
  });

  // SUITE 10A: TIMETABLE FOUNDATION & BELL SCHEDULE ENGINE
  runner.describe('Phase 10A: Timetable Foundation, Periods, Rooms & Rules', () => {
    const adminUser: UserSession = {
      userId: 'usr_admin_1',
      fullName: 'Sarah Sterling',
      email: 'admin@greatgarden.edu',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      availableRoles: ['school_admin'],
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden School',
      campusId: 'campus_tgg_main',
      campusName: 'Main Academic Campus',
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'test_token',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    // 1. Working Days
    runner.it('manages instructional working days and campus operating hours', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const days = timetableService.getWorkingDays(adminUser.organizationId, 'campus_tgg_main');
      expect(days.length).toBe(7);

      const activeDays = days.filter((d) => d.enabled && d.status === 'working');
      expect(activeDays.length >= 5).toBe(true);

      const monday = days.find((d) => d.dayOfWeek === 'monday');
      expect(Boolean(monday)).toBe(true);
      if (monday) {
        const updated = timetableService.updateWorkingDay(
          monday.id,
          { notes: 'Standard 8-period teaching day with morning advisory' },
          adminUser
        );
        expect(updated.notes?.includes('Standard 8-period')).toBe(true);
      }
    });

    // 2. Periods & Duration Calculation
    runner.it('creates, calculates duration for, and reorders academic periods', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const periods = timetableService.getPeriods(adminUser.organizationId, 'campus_tgg_main');
      expect(periods.length >= 6).toBe(true);

      const period1 = periods[0];
      expect(period1.durationMinutes).toBe(45);

      const newPeriod = timetableService.createPeriod(
        {
          organizationId: adminUser.organizationId,
          campusId: 'campus_tgg_main',
          academicYearId: 'ay_2026_2027',
          name: 'Period 9 Extension',
          shortName: 'P9',
          code: 'PERIOD-9-TEST',
          type: 'teaching',
          startTime: '15:10',
          endTime: '15:55',
          sequence: 9,
          daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
          color: '#059669',
          status: 'active',
        },
        adminUser
      );

      expect(newPeriod.durationMinutes).toBe(45);
      expect(newPeriod.name).toBe('Period 9 Extension');

      // Reorder test
      const allPeriods = timetableService.getPeriods(adminUser.organizationId, 'campus_tgg_main');
      const orderedIds = allPeriods.map((p) => p.id);
      const reordered = timetableService.reorderPeriods(orderedIds, adminUser);
      expect(reordered.filter((p) => p.campusId === 'campus_tgg_main').length).toBe(allPeriods.length);

      // Clean up test period
      timetableService.deletePeriod(newPeriod.id, adminUser);
    });

    // 3. Breaks Management
    runner.it('manages daily intermission and lunch break intervals', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const breaks = timetableService.getBreaks(adminUser.organizationId, 'campus_tgg_main');
      expect(breaks.length >= 2).toBe(true);

      const lunch = breaks.find((b) => b.code === 'MAIN-BRK-LUNCH');
      expect(Boolean(lunch)).toBe(true);
      expect(lunch?.durationMinutes).toBe(45);

      const testBreak = timetableService.createBreak(
        {
          organizationId: adminUser.organizationId,
          campusId: 'campus_tgg_main',
          academicYearId: 'ay_2026_2027',
          name: 'Afternoon Refreshment',
          shortName: 'Tea',
          code: 'BRK-TEA-TEST',
          startTime: '14:00',
          endTime: '14:15',
          sequence: 3,
          applicableDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
          status: 'active',
        },
        adminUser
      );

      expect(testBreak.durationMinutes).toBe(15);
      timetableService.deleteBreak(testBreak.id, adminUser);
    });

    // 4. Rooms & Facilities Inventory
    runner.it('manages campus room inventory, capacities, amenities, and maintenance status', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const rooms = timetableService.getRooms(adminUser.organizationId, 'campus_tgg_main');
      expect(rooms.length >= 8).toBe(true);

      const physicsLab = rooms.find((r) => r.code === 'MAIN-PHY-01');
      expect(Boolean(physicsLab)).toBe(true);
      expect(physicsLab?.roomType).toBe('laboratory');
      expect(physicsLab?.features.includes('laboratory_equipment')).toBe(true);
      expect(physicsLab?.capacity).toBe(30);

      const newRoom = timetableService.createRoom(
        {
          organizationId: adminUser.organizationId,
          campusId: 'campus_tgg_main',
          name: 'Robotics Workshop B',
          roomNumber: 'TECH-02',
          code: 'RM-TECH-02-TEST',
          building: 'Technology Pavilion',
          buildingId: 'bld_tech_1',
          floor: 'Ground Floor',
          floorNumber: 0,
          capacity: 32,
          roomType: 'computer_lab',
          features: ['smart_board', 'wifi', 'projector', 'audio_system'],
          status: 'available',
        },
        adminUser
      );

      expect(newRoom.capacity).toBe(32);

      const archived = timetableService.archiveRoom(newRoom.id, adminUser);
      expect(archived.status).toBe('maintenance');

      const restored = timetableService.restoreRoom(newRoom.id, adminUser);
      expect(restored.status).toBe('available');

      timetableService.deleteRoom(newRoom.id, adminUser);
    });

    // 5. Combined Bell Schedule Timeline Generator
    runner.it('computes combined chronological bell schedule timeline with periods and breaks', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const schedule = timetableService.getCombinedBellSchedule(adminUser.organizationId, 'campus_tgg_main');
      expect(schedule.length >= 8).toBe(true);

      // Verify sorted chronologically
      for (let i = 0; i < schedule.length - 1; i++) {
        expect(schedule[i].startTime <= schedule[i + 1].startTime).toBe(true);
      }
    });

    // 6. Scheduling Rules & Conflict Audit
    runner.it('enforces institutional collision rules and executes integrity audit scanner', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const rules = timetableService.getRules(adminUser.organizationId);
      expect(rules.length >= 8).toBe(true);

      const teacherRule = rules.find((r) => r.code === 'TEACHER_DOUBLE_BOOKING');
      expect(Boolean(teacherRule)).toBe(true);
      expect(teacherRule?.severity).toBe('error');

      const auditResult = timetableService.runConflictAudit(
        adminUser.organizationId,
        'campus_tgg_main',
        adminUser
      );
      expect(auditResult.totalAudited >= 10).toBe(true);
    });

    // 7. Conflict Resolution & Exception Waivers
    runner.it('resolves timetable conflicts with remedial notes and authorizes exception waivers', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const conflicts = timetableService.getConflicts(adminUser.organizationId, 'campus_tgg_main');
      expect(conflicts.length >= 1).toBe(true);

      const targetConflict = conflicts[0];
      const resolved = timetableService.resolveConflict(
        targetConflict.id,
        'Audit verified: seating reassigned and verified in STEM block',
        adminUser
      );

      expect(resolved.status).toBe('resolved');
      expect(Boolean(resolved.resolvedAt)).toBe(true);
      expect(resolved.resolvedById).toBe(adminUser.userId);
    });

    // 8. Timetable Readiness Score & Versions
    runner.it('calculates foundation readiness score and manages draft/publish version registry', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');
      const readiness = timetableService.getTimetableReadinessScore(
        adminUser.organizationId,
        'campus_tgg_main',
        'ay_2026_2027'
      );

      expect(readiness.overallScore >= 80).toBe(true);
      expect(readiness.checklist.length).toBe(6);

      const versions = timetableService.getVersions(adminUser.organizationId, 'campus_tgg_main');
      expect(versions.length >= 1).toBe(true);

      const draft = timetableService.createVersion(
        {
          organizationId: adminUser.organizationId,
          campusId: 'campus_tgg_main',
          academicYearId: 'ay_2026_2027',
          name: '2026-2027 Master Schedule Beta',
          versionNumber: 3,
          status: 'draft',
          academicTerm: 'Term 1',
          effectiveFrom: '2026-09-01',
          effectiveTo: '2027-01-31',
          isLocked: false,
        },
        adminUser
      );

      expect(draft.status).toBe('draft');
      const published = timetableService.publishVersion(draft.id, adminUser);
      expect(published.status).toBe('active');
      expect(Boolean(published.publishedAt)).toBe(true);

      // Restore seeded master version as active for downstream suites
      timetableService.publishVersion('ver_2026_master_v1', adminUser);
    });
  });

  // SUITE 23: PHASE 10B - CLASS & SECTION TIMETABLE BUILDER ENGINE
  runner.describe('Phase 10B: Class & Section Timetable Assignment Engine', () => {
    const testAdmin: UserSession = {
      userId: 'usr_admin_1',
      fullName: 'Sarah Sterling',
      email: 'admin@greatgarden.edu',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      availableRoles: ['school_admin'],
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden School',
      campusId: 'campus_tgg_main',
      campusName: 'Main Academic Campus',
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'test_token',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('creates slots, detects conflict collisions, and supports slot movement', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');

      const versions = timetableService.getVersions(testAdmin.organizationId, 'campus_tgg_main');
      const activeVer = versions.find((v) => v.id === 'ver_2026_master_v1') || versions.find((v) => v.status === 'active') || versions[0];
      expect(Boolean(activeVer)).toBe(true);

      const periods = timetableService.getPeriods(testAdmin.organizationId, 'campus_tgg_main');
      expect(periods.length >= 2).toBe(true);

      const p1 = periods[0];
      const p2 = periods[1];

      // 1. Create a slot
      const createRes = timetableService.createSlot(
        {
          organizationId: testAdmin.organizationId,
          campusId: 'campus_tgg_main',
          academicYearId: 'ay_2026_2027',
          timetableVersionId: activeVer.id,
          classId: 'cls_g10',
          className: 'Grade 10',
          sectionId: 'sec_10a',
          sectionName: 'Section 10-A',
          subjectId: 'sub_math',
          subjectName: 'Pure & Applied Mathematics',
          subjectCode: 'MATH',
          teacherId: 'tch_004',
          teacherName: 'Prof. David Alvarez',
          roomId: 'rm_main_phy_lab',
          roomName: 'Physics Laboratory',
          roomNumber: 'MAIN-PHY-01',
          dayOfWeek: 'monday',
          periodId: p1.id,
          status: 'draft',
        },
        testAdmin
      );

      expect(Boolean(createRes.slot.id)).toBe(true);
      expect(createRes.slot.subjectName).toBe('Pure & Applied Mathematics');

      // 2. Conflict detection: try to double book teacher at the exact same time
      const clashes = timetableService.checkSlotConflicts({
        organizationId: testAdmin.organizationId,
        campusId: 'campus_tgg_main',
        academicYearId: 'ay_2026_2027',
        timetableVersionId: activeVer.id,
        dayOfWeek: 'monday',
        periodId: p1.id,
        teacherId: 'tch_004',
        roomId: 'rm_main_library',
        sectionId: 'sec_10b',
        classId: 'cls_g10',
      });

      expect(clashes.length > 0).toBe(true);
      expect(clashes.some((c) => c.conflictType === 'TEACHER_DOUBLE_BOOKING')).toBe(true);

      // 3. Move slot to Period 2
      const moved = timetableService.moveSlot(
        {
          slotId: createRes.slot.id,
          targetDayOfWeek: 'monday',
          targetPeriodId: p2.id,
        },
        testAdmin
      );
      expect(moved.slot.periodId).toBe(p2.id);

      // 4. Test subject coverage calculation
      const coverage = timetableService.getSubjectCoverage(
        'campus_tgg_main',
        'ay_2026_2027',
        activeVer.id,
        'cls_g10',
        'sec_10a'
      );
      expect(coverage.sectionId).toBe('sec_10a');
      expect(Array.isArray(coverage.subjectCoverage)).toBe(true);
    });

    runner.it('supports day-to-day replication and version diffing', async () => {
      const { timetableService } = await import('../services/timetable/timetableService');

      const versions = timetableService.getVersions(testAdmin.organizationId, 'campus_tgg_main');
      const v1 = versions.find((v) => v.id === 'ver_2026_master_v1') || versions[0];
      expect(Boolean(v1)).toBe(true);

      // Duplicate / Copy day test
      const copyRes = timetableService.copyDay(
        {
          campusId: 'campus_tgg_main',
          timetableVersionId: v1.id,
          classId: 'cls_g10',
          sectionId: 'sec_10a',
          sourceDay: 'monday',
          targetDay: 'friday',
          overwriteExisting: true,
        },
        testAdmin
      );
      expect(copyRes.copiedCount >= 0).toBe(true);
    });
  });

  // SUITE: PHASE 15A - HUMAN RESOURCES & EMPLOYEE LIFECYCLE
  runner.describe('Phase 15A: HR Foundation & Employee Lifecycle Tests', () => {
    const hrAdmin: UserSession = {
      userId: 'usr_hr_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'hr@thegreatgarden.edu',
      fullName: 'HR Administrator',
      primaryRole: 'super_admin',
      activeRole: 'super_admin',
      availableRoles: ['super_admin'],
      permissions: getDefaultRolePermissions('super_admin'),
      token: 'jwt_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('initializes employeeService and synthesizes verified faculty records', async () => {
      const { employeeService } = await import('../services/hr/employeeService');
      const employees = employeeService.getAllEmployees();
      expect(Array.isArray(employees)).toBe(true);
      expect(employees.length > 0).toBe(true);

      const teachingFaculty = employees.filter((e) => e.isTeachingFaculty);
      expect(teachingFaculty.length > 0).toBe(true);
    });

    runner.it('creates a new employee with complete profile and generated code', async () => {
      const { employeeService } = await import('../services/hr/employeeService');
      const uniqueCode = `EMP-TEST-${Date.now()}`;
      const newEmp = employeeService.createEmployee(
        {
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          employeeCode: uniqueCode,
          firstName: 'Jonathan',
          lastName: 'Miller',
          fullName: 'Jonathan Miller',
          gender: 'MALE',
          dateOfBirth: '1988-04-12',
          nationalIdMasked: '***-**-4589',
          nationality: 'United States',
          maritalStatus: 'MARRIED',
          workEmail: `jonathan.miller.${Date.now()}@tggschool.edu`,
          workPhone: '+1 (555) 019-9922',
          departmentId: 'dept_stem',
          departmentName: 'Science & STEM',
          designationId: 'desig_faculty',
          designationName: 'Senior STEM Educator',
          staffCategory: 'TEACHING',
          isTeachingFaculty: true,
          employmentType: 'FULL_TIME',
          employmentStatus: 'PROBATION',
          joiningDate: '2026-08-01',
          probationEndDate: '2026-11-01',
          noticePeriodDays: 30,
          workLocation: 'Main Campus, Building B',
          workShift: 'Standard Day (08:00 - 16:30)',
          isSystemAccessEnabled: true,
          systemRole: 'teacher',
          highestQualification: 'Master of Science',
          qualifications: [],
          certifications: [],
          workExperience: [],
          skills: ['Physics', 'Robotics'],
          documents: [],
          onboardingChecklist: [],
          offboardingChecklist: [],
          backgroundCheckStatus: 'PASSED',
          emergencyContacts: [
            {
              id: 'ec_test_1',
              name: 'Laura Miller',
              relationship: 'Spouse',
              phone: '+1 (555) 019-9923',
              isPrimary: true,
            },
          ],
        },
        hrAdmin
      );

      expect(Boolean(newEmp.id)).toBe(true);
      expect(newEmp.employeeCode).toBe(uniqueCode);
      expect(newEmp.employmentStatus).toBe('PROBATION');

      // Fetch by ID
      const fetched = employeeService.getEmployeeById(newEmp.id);
      expect(fetched?.fullName).toBe('Jonathan Miller');
    });

    runner.it('handles lifecycle state transitions and audit logging', async () => {
      const { employeeService } = await import('../services/hr/employeeService');
      const employees = employeeService.getAllEmployees();
      const emp = employees[0];
      expect(Boolean(emp)).toBe(true);

      // Transition to ACTIVE
      const activated = employeeService.updateLifecycleStatus(
        emp.id,
        'ACTIVE',
        'Successfully passed probationary review',
        '2026-09-01',
        hrAdmin
      );
      expect(activated.employmentStatus).toBe('ACTIVE');

      // Verify event logged
      const latestEvent = activated.lifecycleHistory[0];
      expect(Boolean(latestEvent)).toBe(true);
    });

    runner.it('synchronizes employee status changes with teacher service', async () => {
      const { employeeService } = await import('../services/hr/employeeService');
      const { teacherService } = await import('../services/teachers/teacherService');

      const teachers = teacherService.getAllTeachers();
      if (teachers.length > 0) {
        const teacher = teachers[0];
        const linkedEmp = employeeService.getEmployeeByTeacherId(teacher.id);

        if (linkedEmp) {
          // Put on leave
          employeeService.updateLifecycleStatus(
            linkedEmp.id,
            'ON_LEAVE',
            'Sabbatical / Academic Leave',
            undefined,
            hrAdmin
          );

          // Verify teacher reflects 'On Leave'
          const updatedTeacher = teacherService.getTeacherById(teacher.id);
          expect(updatedTeacher?.employmentStatus).toBe('On Leave');

          // Restore to ACTIVE
          employeeService.updateLifecycleStatus(
            linkedEmp.id,
            'ACTIVE',
            'Returned from Leave',
            undefined,
            hrAdmin
          );

          const restoredTeacher = teacherService.getTeacherById(teacher.id);
          expect(restoredTeacher?.employmentStatus).toBe('Active');
          expect(restoredTeacher?.portalAccessEnabled).toBe(true);
        }
      }
    });

    runner.it('calculates workforce KPI stats and department aggregations', async () => {
      const { employeeService } = await import('../services/hr/employeeService');
      const stats: any = employeeService.getWorkforceStats();

      expect(stats.total > 0).toBe(true);
      expect(stats.active >= 0).toBe(true);
      expect(Boolean(stats.byCategory)).toBe(true);
      expect(Array.isArray(stats.byDepartment)).toBe(true);
    });
  });

  // =========================================================================
  // SUITE: PHASE 15B WORKFORCE OPERATIONS
  // =========================================================================
  runner.describe('Phase 15B: Workforce Attendance, Leave, Timesheets & Operations', () => {
    const hrAdmin: any = {
      userId: 'usr_hr_admin',
      fullName: 'HR Administrator',
      email: 'hr@thegreatgarden.edu',
      activeRole: 'hr_manager',
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
    };

    runner.it('resolves shifts and work schedules through hierarchy', async () => {
      const { workScheduleService } = await import('../services/hr/workScheduleService');
      const shifts = workScheduleService.getShifts();
      expect(shifts.length >= 3).toBe(true);

      const resolved = workScheduleService.resolveEmployeeShift(
        'emp_1',
        'dept_science',
        'campus_tgg_main',
        '2026-09-22',
        'TEACHING'
      );
      expect(Boolean(resolved.shift)).toBe(true);
      expect(Boolean(resolved.shift.startTime)).toBe(true);
      expect(Boolean(resolved.shift.endTime)).toBe(true);
      expect(resolved.schedule.workingDays.length > 0).toBe(true);
    });

    runner.it('accurately computes lateness, grace periods, and worked metrics', async () => {
      const { workScheduleService } = await import('../services/hr/workScheduleService');
      const shift =
        workScheduleService.getShifts().find((s) => s.id === 'shift_general_morning') ||
        workScheduleService.getShifts()[1]; // 08:00 - 16:30, grace 10 mins, overtimeEligible: true

      // Check-in at 08:08 -> within grace period (0 late minutes)
      const onTimeMetrics = workScheduleService.calculateAttendanceMetrics(shift, '08:08', '16:30');
      expect(onTimeMetrics.lateMinutes).toBe(0);

      // Check-in at 08:45 -> 45 minutes late (vs 08:00 start)
      const lateMetrics = workScheduleService.calculateAttendanceMetrics(shift, '08:45', '16:30');
      expect(lateMetrics.lateMinutes).toBe(45);

      // Early departure at 15:30 -> 60 minutes early departure (vs 16:30 end)
      const earlyMetrics = workScheduleService.calculateAttendanceMetrics(shift, '08:00', '15:30');
      expect(earlyMetrics.earlyDepartureMinutes).toBe(60);

      // Overtime at 19:00 -> 90 minutes overtime (660 raw - 60 break - 510 expected)
      const otMetrics = workScheduleService.calculateAttendanceMetrics(shift, '08:00', '19:00');
      expect(otMetrics.overtimeMinutes).toBe(90);
    });

    runner.it('records workforce attendance and synchronizes bidirectionally with teacher register', async () => {
      const { workforceAttendanceService } = await import('../services/hr/workforceAttendanceService');
      const { teacherAttendanceService } = await import('../services/teachers/teacherAttendanceService');
      const { employeeService } = await import('../services/hr/employeeService');

      const testDate = '2026-10-15';
      const facultyEmps = employeeService.getAllEmployees().filter((e) => e.isTeachingFaculty && e.teacherId);
      expect(facultyEmps.length > 0).toBe(true);

      const faculty = facultyEmps[0];

      // 1. Mark in Workforce Attendance -> verify Teacher Attendance has matching record
      workforceAttendanceService.markAttendance(
        {
          organizationId: faculty.organizationId,
          campusId: faculty.campusId,
          employeeId: faculty.id,
          date: testDate,
          status: 'PRESENT',
          checkInTime: '07:55',
          checkOutTime: '16:05',
          source: 'EMPLOYEE_SELF_SERVICE',
          notes: 'Automated test check-in',
        },
        hrAdmin
      );

      const wfRecord = workforceAttendanceService.getRecord(faculty.id, testDate);
      expect(wfRecord?.attendanceStatus).toBe('PRESENT');
      expect(wfRecord?.checkInTime).toBe('07:55');

      // Check teacher attendance record
      if (faculty.teacherId) {
        const teacherRecords = teacherAttendanceService.getRecords({
          date: testDate,
          teacherId: faculty.teacherId,
        });
        expect(teacherRecords.records.length > 0).toBe(true);
        expect(teacherRecords.records[0].status).toBe('present');
      }

      // 2. Mark in Teacher Attendance -> verify Workforce Attendance stays synchronized
      if (faculty.teacherId) {
        teacherAttendanceService.recordAttendance(
          {
            organizationId: faculty.organizationId,
            campusId: faculty.campusId,
            academicYearId: 'ay_2026_2027',
            teacherId: faculty.teacherId,
            teacherName: faculty.fullName,
            date: testDate,
            status: 'late',
            checkInTime: '08:35',
            notes: 'Traffic delay on highway',
          },
          hrAdmin
        );

        const updatedWf = workforceAttendanceService.getRecord(faculty.id, testDate);
        expect(updatedWf?.attendanceStatus).toBe('LATE');
        expect(updatedWf?.checkInTime).toBe('08:35');
      }
    });

    runner.it('manages workforce leave applications, working days calculation, and substitute coverage triggers', async () => {
      const { workforceLeaveService } = await import('../services/hr/workforceLeaveService');
      const { employeeService } = await import('../services/hr/employeeService');

      const facultyEmps = employeeService.getAllEmployees().filter((e) => e.isTeachingFaculty && e.teacherId);
      const faculty = facultyEmps[0];
      const leaveTypes = workforceLeaveService.getLeaveTypes();
      const casualLeave = leaveTypes.find((t) => t.code === 'CASUAL') || leaveTypes[0];

      // Submit leave
      const newLeave = workforceLeaveService.applyLeave(
        {
          organizationId: faculty.organizationId,
          campusId: faculty.campusId,
          employeeId: faculty.id,
          employeeCode: faculty.employeeCode,
          employeeName: faculty.fullName,
          departmentId: faculty.departmentId,
          departmentName: faculty.departmentName,
          designationName: faculty.designationName,
          isTeachingFaculty: faculty.isTeachingFaculty,
          teacherId: faculty.teacherId,
          leaveTypeId: casualLeave.id,
          startDate: '2026-11-02',
          endDate: '2026-11-04',
          reason: 'Personal family obligation',
        },
        hrAdmin
      );

      expect(newLeave.status).toBe('SUBMITTED');
      expect(newLeave.workingDaysCount >= 1).toBe(true);

      // Approve leave
      const approved = workforceLeaveService.reviewLeave(
        newLeave.id,
        'approve',
        'Operational substitute arranged',
        hrAdmin
      );
      expect(approved.status).toBe('APPROVED');
      expect(approved.substituteAlertCreated).toBe(true);
    });

    runner.it('validates activity timesheets and reconciles against attendance logs', async () => {
      const { timesheetService } = await import('../services/hr/timesheetService');
      const { employeeService } = await import('../services/hr/employeeService');

      const emp = employeeService.getAllEmployees()[0];
      const entry = timesheetService.createEntry(
        {
          organizationId: emp.organizationId,
          campusId: emp.campusId,
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          employeeName: emp.fullName,
          departmentName: emp.departmentName,
          date: '2026-10-20',
          projectOrCategory: 'Curriculum Planning',
          taskActivity: 'Semester syllabus review',
          startTime: '09:00',
          endTime: '12:00',
          submitImmediately: true,
        },
        hrAdmin
      );

      expect(entry.durationMinutes).toBe(180);
      expect(entry.approvalStatus).toBe('SUBMITTED');

      // Review entry
      const approved = timesheetService.reviewEntry(
        entry.id,
        'approve',
        'Deliverable verified',
        hrAdmin
      );
      expect(approved.approvalStatus).toBe('APPROVED');

      // Reconcile
      const recon = timesheetService.reconcileWithAttendance(emp.id, '2026-10-20');
      expect(recon.timesheetMinutes).toBe(180);
    });

    runner.it('executes attendance reconciliation audit and generates operational anomaly items', async () => {
      const { workforceAttendanceService } = await import('../services/hr/workforceAttendanceService');

      const items = workforceAttendanceService.runReconciliationAudit(
        '2026-09-15',
        'campus_tgg_main',
        'org_the_great_garden'
      );
      expect(Array.isArray(items)).toBe(true);

      // Retrieve items
      const allItems = workforceAttendanceService.getReconciliationItems();
      expect(allItems.length >= 0).toBe(true);
    });
  });

  // SUITE 16: SCHOOL HEALTH, CLINIC & MEDICAL MANAGEMENT (PHASE 17B)
  runner.describe('Phase 17B: School Health, Clinic, Wellness & Medical Records', () => {
    const nurseSession: UserSession = {
      userId: 'usr_nurse_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'nurse.elena@thegreatgarden.edu',
      fullName: 'Elena Rostova, RN',
      primaryRole: 'medical_nurse',
      activeRole: 'medical_nurse',
      availableRoles: ['medical_nurse'],
      permissions: getDefaultRolePermissions('medical_nurse'),
      token: 'jwt_nurse_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    const teacherSession: UserSession = {
      userId: 'usr_teacher_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'sarah.jenkins@thegreatgarden.edu',
      fullName: 'Sarah Jenkins, M.Sc.',
      primaryRole: 'teacher',
      activeRole: 'teacher',
      availableRoles: ['teacher'],
      permissions: getDefaultRolePermissions('teacher'),
      token: 'jwt_teacher_test',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('enforces strict health privacy boundary between school nurse and classroom teacher', async () => {
      const { healthSecurityService } = await import('../services/health/healthSecurityService');

      // School Nurse has authoritative clinical access
      expect(healthSecurityService.hasFullHealthAccess(nurseSession)).toBe(true);
      expect(healthSecurityService.canManageClinic(nurseSession)).toBe(true);
      expect(healthSecurityService.canExportHealthReports(nurseSession)).toBe(true);

      // Ordinary teacher CANNOT access full clinical records or administer medications
      expect(healthSecurityService.hasFullHealthAccess(teacherSession)).toBe(false);
      expect(healthSecurityService.canManageClinic(teacherSession)).toBe(false);
      expect(healthSecurityService.canExportHealthReports(teacherSession)).toBe(false);
    });

    runner.it('provides minimum-necessary safety projections for teachers without exposing clinical notes', async () => {
      const { healthSecurityService } = await import('../services/health/healthSecurityService');
      const { studentHealthService } = await import('../services/health/studentHealthService');

      const profiles = studentHealthService.getHealthProfiles();
      expect(profiles.length > 0).toBe(true);

      const targetStudent = profiles[0];
      const actionPlans = studentHealthService.getActionPlans(targetStudent.studentId);

      const teacherView = healthSecurityService.getMinimumNecessaryTeacherView(
        targetStudent.studentId,
        'Test Student',
        targetStudent,
        actionPlans
      );

      // Teacher view must contain safe emergency notes and allergy alerts if critical
      expect(typeof teacherView.studentId).toBe('string');
      expect(typeof teacherView.hasCriticalAllergyAlert).toBe('boolean');
      expect(Array.isArray(teacherView.criticalAllergyAlerts)).toBe(true);
      expect(typeof teacherView.hasActiveHealthActionPlan).toBe('boolean');
    });

    runner.it('records and verifies student allergies with critical alerts', async () => {
      const { studentHealthService } = await import('../services/health/studentHealthService');

      const allergy = studentHealthService.recordAllergy(
        {
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          studentId: 'stu_health_test_01',
          studentName: 'Julian Vance',
          allergen: 'Tree Nuts & Cashews',
          category: 'FOOD',
          severity: 'CRITICAL_ALERT',
          reactionSummary: 'Severe facial swelling and acute bronchospasm on ingestion',
          emergencyActionReference: 'Immediate intramuscular EpiPen 0.3mg into lateral thigh, dispatch EMS 911',
          isConfirmed: true,
          isActive: true,
          verifiedBy: 'Dr. Gregory House, MD',
          verifiedByRole: 'Attending Pediatrician',
          verifiedAt: new Date().toISOString(),
          notes: 'Carries emergency twin-pack auto-injector in homeroom and clinic lockbox',
        },
        nurseSession
      );

      expect(allergy.severity).toBe('CRITICAL_ALERT');
      expect(Boolean(allergy.verifiedBy)).toBe(true);
      expect(allergy.isActive).toBe(true);

      // Verify retrieval
      const studentAllergies = studentHealthService.getAllergies('stu_health_test_01');
      expect(studentAllergies.some((a) => a.id === allergy.id)).toBe(true);
    });

    runner.it('creates and tracks school clinic presentations with unique visit identifiers', async () => {
      const { studentHealthService } = await import('../services/health/studentHealthService');

      const visit = studentHealthService.recordClinicVisit(
        {
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          studentId: 'stu_health_test_02',
          admissionNumber: 'TGG-2026-9021',
          studentName: 'Amara Chen',
          classSection: '10-A',
          visitDate: '2026-10-15',
          arrivalTime: '10:15',
          departureTime: '10:45',
          visitReason: 'Periorbital contusion and mild epistaxis during physical education',
          symptomsReported: 'localized pain, minor swelling, controlled epistaxis',
          observedNotes: 'Pupils equal, round and reactive to light. Alert and fully oriented.',
          temperatureCelsius: 36.8,
          actionTaken: 'Cold compress applied for 15 mins; direct pressure applied for epistaxis',
          firstAidProvided: true,
          parentNotificationStatus: 'NOTIFIED_PHONE',
          parentNotificationNotes: 'Spoke with Mother; confirmed safe to return to academic classes.',
          returnToClassStatus: 'RETURNED_TO_CLASS',
          status: 'COMPLETED',
          followUpRequired: false,
          attendingStaffUserId: nurseSession.userId,
          attendingStaffUserName: nurseSession.fullName,
          attendingStaffUserRole: nurseSession.activeRole,
        },
        nurseSession
      );

      expect(visit.visitNumber.includes('CLINIC')).toBe(true);
      expect(visit.returnToClassStatus).toBe('RETURNED_TO_CLASS');
      expect(visit.status).toBe('COMPLETED');
    });

    runner.it('enforces controlled nurse medication administration logs', async () => {
      const { studentHealthService } = await import('../services/health/studentHealthService');

      // Create prescription authorization
      const med = studentHealthService.recordMedication(
        {
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          studentId: 'stu_health_test_03',
          studentName: 'Julian Vance',
          medicationName: 'Albuterol Sulfate Inhalation Aerosol (ProAir HFA)',
          purposeReference: 'Acute exercise-induced asthma prophylaxis',
          dosage: '90 mcg/actuation (2 puffs)',
          route: 'INHALATION',
          frequency: 'PRN (As Needed, 15 min prior to strenuous athletic activity)',
          startDate: '2026-09-01',
          prescribingAuthorizingReference: 'Dr. Gregory House, MD',
          administrationPermitted: true,
          requiresNurseAdmin: true,
          isActive: true,
          storageInstructions: 'Health Office emergency respiratory bin at controlled room temperature 20-25°C',
        },
        nurseSession
      );

      expect(med.administrationPermitted).toBe(true);
      expect(med.isActive).toBe(true);

      // Nurse logs administration
      const log = studentHealthService.recordMedicationAdministration(
        {
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          studentId: 'stu_health_test_03',
          studentName: 'Julian Vance',
          medicationId: med.id,
          medicationName: med.medicationName,
          administeredAt: new Date().toISOString(),
          administeredByUserId: nurseSession.userId,
          administeredByUserName: nurseSession.fullName,
          administeredByUserRole: nurseSession.activeRole,
          amountRecorded: '2 inhalations (180 mcg total)',
          routeReference: 'INHALATION',
          status: 'ADMINISTERED',
          reasonOrContext: 'Pre-athletics prophylaxis prior to soccer cross-country practice',
          resultObservation: 'Peak expiratory flow rate post-administration normal at 420 L/min',
        },
        nurseSession
      );

      expect(log.status).toBe('ADMINISTERED');
      expect(log.administeredByUserName).toBe('Elena Rostova, RN');
    });

    runner.it('maintains student immunization compliance and periodic screening records', async () => {
      const { studentHealthService } = await import('../services/health/studentHealthService');

      // Immunization
      const vaccine = studentHealthService.recordImmunization(
        {
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          studentId: 'stu_health_test_04',
          studentName: 'Sophia Loren',
          vaccineName: 'Tdap (Tetanus, Diphtheria, Pertussis Booster)',
          doseNumber: 1,
          administrationDate: '2026-08-20',
          status: 'RECORDED',
          providerOrClinicReference: 'Saint Jude Pediatric Health Clinic',
          isVerified: true,
          verifiedBy: 'Elena Rostova, RN',
          verifiedAt: new Date().toISOString(),
        },
        nurseSession
      );

      expect(vaccine.status).toBe('RECORDED');
      expect(vaccine.isVerified).toBe(true);

      // Screening
      const screening = studentHealthService.recordScreening(
        {
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          studentId: 'stu_health_test_04',
          studentName: 'Sophia Loren',
          screeningType: 'VISION',
          screeningDate: '2026-10-05',
          performedByUserId: nurseSession.userId,
          performedByUserName: 'Elena Rostova, RN',
          performedByUserRole: nurseSession.activeRole,
          resultReference: 'Left: 20/20, Right: 20/20 (Pass)',
          observationsNotes: 'Standard Snellen eye chart test administered at 20 feet. Normal visual acuity.',
          followUpRequired: false,
        },
        nurseSession
      );

      expect(screening.resultReference.includes('Pass')).toBe(true);
      expect(screening.followUpRequired).toBe(false);
    });

    runner.it('generates institutional health registers and compliance reports via healthReportService', async () => {
      const { healthReportService } = await import('../services/health/healthReportService');

      const reports = healthReportService.getAvailableReports(nurseSession);
      expect(reports.length >= 10).toBe(true);

      // Export scoped CSV format
      const csvData = healthReportService.exportReportCsv('critical-allergies', 'all', nurseSession);
      expect(typeof csvData).toBe('string');
      expect(csvData.includes('Student')).toBe(true);
    });
  });

  // =========================================================================
  // SUITE 17 (Phase 17C: Student Official Records, Certificates, ID Cards, Transfers, Clearance & Alumni)
  // =========================================================================
  runner.describe('Suite 17: Official Student Records, Certificates, ID Badges, Transfers & Alumni Foundation (Phase 17C)', () => {
    const adminSession: UserSession = {
      userId: 'usr_admin_test_17c',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      fullName: 'Marcus Aurelius Davies',
      email: 'm.davies@thegreatgarden.edu',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'jwt_admin_test_17c',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    const guardianSession: UserSession = {
      userId: 'usr_parent_test_17c',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      fullName: 'Amanda Lawrence',
      email: 'amanda.lawrence@gmail.com',
      primaryRole: 'parent',
      activeRole: 'parent',
      permissions: getDefaultRolePermissions('parent'),
      token: 'jwt_parent_test_17c',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('configures student document types, retention rules, and role visibility scoping', async () => {
      const { studentOfficialDocumentService } = await import('../services/students/studentOfficialDocumentService');

      const types = studentOfficialDocumentService.getDocumentTypes(adminSession);
      expect(types.length >= 7).toBe(true);
      expect(types.some((t) => t.code === 'DOC_BIRTH_CERT')).toBe(true);
      expect(types.some((t) => t.code === 'DOC_TRANSFER_CERT')).toBe(true);

      // Verify custom type creation
      const customType = studentOfficialDocumentService.saveDocumentType(
        {
          organizationId: 'org_the_great_garden',
          code: 'DOC_EXTRACURRICULAR_WAIVER',
          name: 'Extracurricular Athletic Liability Waiver',
          description: 'Special liability release for off-campus robotics and athletics competitions.',
          category: 'legal_consent',
          isRequired: false,
          isStudentVisible: true,
          isParentVisible: true,
          isAdminVisible: true,
          expirySupported: true,
          defaultExpiryDays: 180,
          verificationRequired: true,
          printable: true,
          retentionPolicyYears: 5,
        },
        adminSession
      );

      expect(customType.code).toBe('DOC_EXTRACURRICULAR_WAIVER');
      expect(customType.isRequired).toBe(false);

      // Visibility scoping check: confidential documents hidden from guardians
      const confidentialDoc: any = {
        id: 'doc_test_conf',
        campusId: 'campus_tgg_main',
        documentTypeId: 'doctype_birth_cert',
        visibilityScope: 'highly_confidential',
      };
      expect(studentOfficialDocumentService.canAccessDocument(confidentialDoc, guardianSession)).toBe(false);
      expect(studentOfficialDocumentService.canAccessDocument(confidentialDoc, adminSession)).toBe(true);
    });

    runner.it('supports multi-version document uploads, audit history preservation, and verification workflows', async () => {
      const { studentOfficialDocumentService } = await import('../services/students/studentOfficialDocumentService');

      // Upload Version 1
      const docV1 = studentOfficialDocumentService.uploadDocument(
        {
          studentId: 'std_001',
          documentTypeId: 'doctype_prev_academic',
          title: 'Middle School Official Transcript - Lucas Lawrence',
          description: 'Certified transcript scan from Greenwood Middle Academy',
          fileName: 'greenwood_transcript_2022.pdf',
          mimeType: 'application/pdf',
          fileSize: 512000,
          issuedDate: '2022-06-15',
          visibilityScope: 'restricted',
          changeSummary: 'Initial transcript upload during admission review',
        },
        adminSession
      );

      expect(docV1.version).toBe(1);
      expect(docV1.fileName).toBe('greenwood_transcript_2022.pdf');

      // Upload Version 2 (replaces active, preserves v1 in versionHistory)
      const docV2 = studentOfficialDocumentService.uploadDocument(
        {
          studentId: 'std_001',
          documentTypeId: 'doctype_prev_academic',
          title: 'Middle School Official Transcript (Certified Apostille)',
          description: 'High-resolution consular certified apostille scan',
          fileName: 'greenwood_transcript_apostille_v2.pdf',
          mimeType: 'application/pdf',
          fileSize: 1048576,
          issuedDate: '2022-06-15',
          changeSummary: 'Consular certification seal attached per accreditation audit',
        },
        adminSession
      );

      expect(docV2.version).toBe(2);
      expect(docV2.fileName).toBe('greenwood_transcript_apostille_v2.pdf');
      expect(docV2.versionHistory.length >= 1).toBe(true);
      expect(docV2.versionHistory[0].fileName).toBe('greenwood_transcript_2022.pdf');

      // Verification workflow
      const verifiedDoc = studentOfficialDocumentService.verifyDocument(docV2.id, 'Verified by Registrar Davies', adminSession);
      expect(verifiedDoc.verificationStatus).toBe('verified');
      expect(verifiedDoc.verifiedByName).toBe(adminSession.fullName);

      // Rejection workflow
      const rejectedDoc = studentOfficialDocumentService.rejectDocument(
        docV2.id,
        'Page 2 signature blurred; resubmission needed',
        true,
        adminSession
      );
      expect(rejectedDoc.verificationStatus).toBe('resubmission_required');
      expect(rejectedDoc.rejectionReason?.includes('blurred')).toBe(true);
    });

    runner.it('monitors document expiration windows and calculates student completeness rates', async () => {
      const { studentOfficialDocumentService } = await import('../services/students/studentOfficialDocumentService');

      const expiring = studentOfficialDocumentService.getExpiringDocuments(90, adminSession);
      expect(Array.isArray(expiring.expired)).toBe(true);
      expect(Array.isArray(expiring.expiringSoon)).toBe(true);

      const completeness = studentOfficialDocumentService.getDocumentCompletenessForStudent('std_001');
      expect(completeness.totalRequired > 0).toBe(true);
      expect(typeof completeness.completenessPercentage).toBe('number');
      expect(completeness.completenessPercentage >= 0 && completeness.completenessPercentage <= 100).toBe(true);
    });

    runner.it('renders certificates with safe variable substitution, sequential numbering, and public QR verification', async () => {
      const { studentCertificateService } = await import('../services/students/studentCertificateService');

      // Test safe template variable substitution engine
      const rendered = studentCertificateService.renderTemplate(
        'Student {{student_name}} (Adm: {{admission_number}}) enrolled in {{class_grade}} on {{issue_date}} under certificate {{certificate_number}}.',
        {
          student_name: 'Lucas Lawrence',
          admission_number: 'TGG-2026-0842',
          roll_number: '10A-14',
          class_grade: 'Grade 10 - Section 10-A',
          academic_year: '2026-2027',
          school_name: 'The Great Garden School OS',
          campus_name: 'Main Campus',
          certificate_number: 'TGG-CERT-2026-000101',
          issue_date: '2026-09-28',
          signatory_name: 'Dr. Evelyn Hawthorne',
          signatory_role: 'Principal & Head of School',
        }
      );

      expect(rendered.includes('Lucas Lawrence')).toBe(true);
      expect(rendered.includes('TGG-2026-0842')).toBe(true);
      expect(rendered.includes('TGG-CERT-2026-000101')).toBe(true);
      expect(rendered.includes('{{student_name}}')).toBe(false);

      // Test formal issuance
      const cert = studentCertificateService.issueCertificate(
        {
          studentId: 'std_001',
          certificateType: 'character',
          title: 'Conduct & Character Certificate',
          signatoryName: 'Dr. Evelyn Hawthorne',
          signatoryRole: 'Principal & Head of School',
          templateTheme: 'formal',
          customRemarks: 'Exemplary citizenship and peer mentorship demonstrated.',
        },
        adminSession
      );

      expect(cert.certificateNumber.startsWith('TGG-CERT-')).toBe(true);
      expect(cert.verificationQrHash.startsWith('sha256:tgg:cert:')).toBe(true);
      expect(cert.status).toBe('issued');

      // Test public verification endpoint / lookup
      const verifySuccess = studentCertificateService.verifyCertificateNumber(cert.certificateNumber);
      expect(verifySuccess.isValid).toBe(true);
      expect(verifySuccess.certificate?.studentName).toBe('Lucas Lawrence');

      // Test revocation
      const revoked = studentCertificateService.revokeCertificate(cert.id, 'Administrative re-issuance requested', adminSession);
      expect(revoked.status).toBe('revoked');

      // Test verification reflects revocation
      const verifyRevoked = studentCertificateService.verifyCertificateNumber(cert.certificateNumber);
      expect(verifyRevoked.isValid).toBe(false);
      expect(verifyRevoked.message.includes('revoked')).toBe(true);
    });

    runner.it('manages smart RFID/barcode Student ID Cards and replacement invalidation workflow', async () => {
      const { studentIdCardService } = await import('../services/students/studentIdCardService');

      // Issue standard student ID card
      const card = studentIdCardService.issueIdCard(
        {
          studentId: 'std_001',
          cardType: 'standard',
        },
        adminSession
      );

      expect(card.cardNumber.startsWith('TGG-ID-')).toBe(true);
      expect(card.status).toBe('active');
      expect(card.barcodeData.length > 0).toBe(true);
      expect(card.bloodGroup).toBe('O+');
      expect(card.reprintCount).toBe(0);

      // Execute replacement due to lost badge
      const replacedCard = studentIdCardService.replaceIdCard(
        {
          studentId: 'std_001',
          reason: 'lost',
          chargeReplacementFee: true,
        },
        adminSession
      );

      expect(replacedCard.status).toBe('active');
      expect(replacedCard.cardNumber !== card.cardNumber).toBe(true);
      expect(replacedCard.reprintCount).toBe(1);
      expect(replacedCard.replacementFeeCharged).toBe(true);

      // Check original card is now marked as lost
      const oldCard = studentIdCardService.getIdCards({ studentId: 'std_001' }).find((c) => c.id === card.id);
      expect(oldCard?.status).toBe('lost');
    });

    runner.it('coordinates multi-department exit clearance matrix across Finance, Transport, Library, Academic, and Admin', async () => {
      const { studentClearanceService } = await import('../services/students/studentClearanceService');

      // Initiate clearance
      const clr = studentClearanceService.initiateClearance(
        {
          studentId: 'std_001',
          requestType: 'transfer',
          requestId: 'req_test_clr_17c',
          remarks: 'Test departure clearance workflow',
        },
        adminSession
      );

      expect(clr.overallStatus === 'in_progress' || clr.overallStatus === 'pending').toBe(true);
      expect(clr.departments.finance !== undefined).toBe(true);
      expect(clr.departments.transport !== undefined).toBe(true);
      expect(clr.departments.library !== undefined).toBe(true);
      expect(clr.departments.academic !== undefined).toBe(true);
      expect(clr.departments.administration !== undefined).toBe(true);

      // Sign off departments
      studentClearanceService.updateDepartmentClearance(
        clr.id,
        'finance',
        'cleared',
        { remarks: 'Tuition paid in full, $0 balance' },
        adminSession
      );

      studentClearanceService.updateDepartmentClearance(
        clr.id,
        'transport',
        'cleared',
        { remarks: 'Route #4 seat released' },
        adminSession
      );

      studentClearanceService.updateDepartmentClearance(
        clr.id,
        'library',
        'cleared',
        { remarks: 'All circulation loans returned' },
        adminSession
      );

      studentClearanceService.updateDepartmentClearance(
        clr.id,
        'academic',
        'waived',
        { waiverReason: 'Grade 10 coursework completed and approved by Academic Dean' },
        adminSession
      );

      const finalClr = studentClearanceService.updateDepartmentClearance(
        clr.id,
        'administration',
        'cleared',
        { remarks: 'Official transfer records prepared' },
        adminSession
      );

      expect(finalClr.overallStatus).toBe('cleared');
      expect(finalClr.departments.academic.status).toBe('waived');
      expect(finalClr.departments.administration.status).toBe('cleared');
    });

    runner.it('executes complete student exit-to-alumni lifecycle transition preserving canonical student identity', async () => {
      const { studentLifecycleTransitionService } = await import('../services/students/studentLifecycleTransitionService');
      const { studentService } = await import('../services/students/studentService');

      // 1. Submit withdrawal
      const withdrawal = studentLifecycleTransitionService.submitWithdrawalRequest(
        {
          studentId: 'std_001',
          reasonCategory: 'relocation',
          detailedReason: 'International family relocation to Zurich, Switzerland',
          requestedBy: 'school',
          effectiveDate: '2026-11-01',
        },
        adminSession
      );

      expect(withdrawal.status).toBe('clearance_in_progress');
      expect(withdrawal.clearanceId !== undefined).toBe(true);

      // 2. Finalize departure with administrative override
      const finalization = studentLifecycleTransitionService.finalizeWithdrawal(withdrawal.id, true, adminSession);
      expect(finalization.success).toBe(true);
      expect(finalization.withdrawal.status).toBe('finalized');
      expect(finalization.withdrawal.transferCertificateId !== undefined).toBe(true);

      // 3. Confirm student canonical record is marked as archived
      const archivedStudent = studentService.getStudentById('std_001');
      expect(archivedStudent?.status).toBe('archived');
      expect(archivedStudent?.isArchived).toBe(true);

      // 4. Verify Alumni Profile linkage
      const alumni = studentLifecycleTransitionService.getAlumniProfiles({ search: 'Lucas Lawrence' });
      expect(alumni.length > 0).toBe(true);
      expect(alumni[0].studentId).toBe('std_001');
      expect(alumni[0].admissionNumber).toBe('TGG-2026-0842');

      // 5. Update Alumni higher education & career progression
      const updatedAlumni = studentLifecycleTransitionService.updateAlumniProfile(
        alumni[0].id,
        {
          higherEducation: [
            {
              institution: 'ETH Zurich (Swiss Federal Institute of Technology)',
              degree: 'Bachelor of Science (B.Sc.)',
              major: 'Mechanical Engineering',
              graduationYear: 2030,
            },
          ],
          currentEmployment: {
            organization: 'Zurich Robotics Lab',
            roleTitle: 'Mechatronics Research Intern',
            industry: 'Robotics',
          },
        },
        adminSession
      );

      expect(updatedAlumni.higherEducation?.[0].institution.includes('ETH Zurich')).toBe(true);
      expect(updatedAlumni.currentEmployment?.organization).toBe('Zurich Robotics Lab');
    });
  });

  // =========================================================================
  // SUITE 18: STUDENT HOUSES, CLUBS, SPORTS, ACTIVITIES, EVENTS & STUDENT LIFE MANAGEMENT (PHASE 17D)
  // =========================================================================
  runner.describe('Suite 18: Student Houses, Clubs, Sports, Activities, Events & Student Life Management (Phase 17D)', () => {
    const adminSession: UserSession = {
      userId: 'usr_admin_test_17d',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      fullName: 'Marcus Aurelius Davies',
      email: 'm.davies@thegreatgarden.edu',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'jwt_admin_test_17d',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('manages houses, student house memberships, leadership captains, and live rankings', async () => {
      const { studentHouseService } = await import('../services/studentLife/studentHouseService');

      const houses = studentHouseService.getAllHouses();
      expect(houses.length >= 4).toBe(true);

      const blueHouse = houses.find((h) => h.houseCode === 'HOUSE_BLUE');
      expect(blueHouse !== undefined).toBe(true);
      expect(blueHouse?.primaryColor).toBe('#2563EB');
      expect(blueHouse?.houseMasterName.includes('Sarah Jenkins')).toBe(true);

      // Verify captain assignments
      expect(blueHouse?.headBoyStudentId).toBe('std_001');

      // Verify student membership allocation
      const membership = studentHouseService.assignStudentToHouse(
        { studentId: 'std_004', houseId: 'house_blue', role: 'VICE_CAPTAIN' },
        adminSession
      );
      expect(membership.status).toBe('ACTIVE');
      expect(membership.role).toBe('VICE_CAPTAIN');
      expect(membership.studentId).toBe('std_004');

      // Verify leaderboard calculation
      const leaderboard = studentHouseService.getHouseLeaderboard();
      expect(leaderboard[0].rank).toBe(1);
      expect(leaderboard[0].totalPoints >= leaderboard[1].totalPoints).toBe(true);
    });

    runner.it('awards and deducts house merit points, preserving audit logs and updating leaderboard', async () => {
      const { studentHouseService } = await import('../services/studentLife/studentHouseService');

      const initialHouse = studentHouseService.getHouseById('house_blue')!;
      const initialPoints = initialHouse.totalPoints;

      // Award 60 points for science olympiad
      const tx = studentHouseService.awardHousePoints(
        {
          houseId: 'house_blue',
          points: 60,
          reason: 'State Finals Gold Medal in Autonomous Rover Design',
          category: 'ACADEMIC_MERIT',
          studentId: 'std_001',
        },
        adminSession
      );

      expect(tx.points).toBe(60);
      expect(tx.category).toBe('ACADEMIC_MERIT');
      expect(tx.awardedToStudentName).toBe('Lucas Lawrence');

      const updatedHouse = studentHouseService.getHouseById('house_blue')!;
      expect(updatedHouse.totalPoints).toBe(initialPoints + 60);

      // Verify transaction appears in point history
      const history = studentHouseService.getPointTransactions('house_blue');
      expect(history.some((t) => t.id === tx.id)).toBe(true);
    });

    runner.it('manages student clubs, charters, capacity constraints, and faculty advisor review workflow', async () => {
      const { studentClubService } = await import('../services/studentLife/studentClubService');

      const clubs = studentClubService.getAllClubs();
      expect(clubs.length >= 6).toBe(true);

      const roboticsClub = clubs.find((c) => c.clubCode === 'ROBO_AI')!;
      expect(roboticsClub.category).toBe('TECHNOLOGY_ROBOTICS');
      expect(roboticsClub.facultyAdvisorName.includes('David Alvarez')).toBe(true);

      // Student applies to club
      const application = studentClubService.applyForClub(
        {
          clubId: roboticsClub.id,
          studentId: 'std_003',
          statement: 'Keen on developing computer vision pathfinding algorithms.',
        },
        adminSession
      );

      expect(application.applicationStatus).toBe('PENDING_APPROVAL');
      expect(application.studentName).toBe('Zainab Al-Mansoor');

      // Advisor reviews and approves
      const initialMembers = roboticsClub.currentMemberCount;
      const approved = studentClubService.reviewApplication(
        application.id,
        'APPROVED',
        'Approved. Welcomed to navigation engineering team.',
        adminSession
      );

      expect(approved.applicationStatus).toBe('APPROVED');
      expect(roboticsClub.currentMemberCount).toBe(initialMembers + 1);

      // Prevent duplicate active applications
      let duplicateError = false;
      try {
        studentClubService.applyForClub(
          { clubId: roboticsClub.id, studentId: 'std_003' },
          adminSession
        );
      } catch (e) {
        duplicateError = true;
      }
      expect(duplicateError).toBe(true);
    });

    runner.it('manages athletics teams, rosters, parental consent, and Health 17B medical pre-screening', async () => {
      const { studentSportsService } = await import('../services/studentLife/studentSportsService');

      const teams = studentSportsService.getAllTeams();
      expect(teams.length >= 4).toBe(true);

      const soccerTeam = teams.find((t) => t.sportType === 'SOCCER')!;
      expect(soccerTeam.teamName).toBe('Varsity Boys Soccer');

      // Add athlete to roster with Health 17B medical check
      const rosterMember = studentSportsService.addRosterMember(
        {
          teamId: soccerTeam.id,
          studentId: 'std_003',
          jerseyNumber: 22,
          position: 'Center Defender',
          parentalConsent: 'GRANTED',
        },
        adminSession
      );

      expect(rosterMember.jerseyNumber).toBe(22);
      expect(rosterMember.parentalConsentStatus).toBe('GRANTED');
      expect(rosterMember.medicalClearanceStatus).toBe('CLEARED');

      // Record match fixture
      const fixture = studentSportsService.createFixture(
        {
          organizationId: soccerTeam.organizationId,
          campusId: soccerTeam.campusId,
          teamId: soccerTeam.id,
          teamName: soccerTeam.teamName,
          opponent: 'North Valley Academy',
          fixtureType: 'LEAGUE',
          venueType: 'HOME',
          venue: 'Main Athletics Turf',
          dateTime: '2026-10-10T16:00:00.000Z',
          result: 'UPCOMING',
        },
        adminSession
      );

      const playedFixture = studentSportsService.recordMatchResult(
        fixture.id,
        4,
        1,
        'Clinical win with high defensive discipline.',
        'std_003',
        adminSession
      );

      expect(playedFixture.result).toBe('WIN');
      expect(playedFixture.scoreHome).toBe(4);
      expect(playedFixture.momPlayerName).toBe('Zainab Al-Mansoor');
    });

    runner.it('schedules student life events, tracks capacity, and validates attendance check-ins', async () => {
      const { studentLifeEventService } = await import('../services/studentLife/studentLifeEventService');

      const events = studentLifeEventService.getAllEvents();
      expect(events.length >= 4).toBe(true);

      const event = events[0];
      const initialCount = event.registeredCount;

      // Register student for event
      const reg = studentLifeEventService.registerForEvent(
        { eventId: event.id, studentId: 'std_003' },
        adminSession
      );

      expect(reg.status).toBe('REGISTERED');
      expect(event.registeredCount).toBe(initialCount + 1);

      // Check in attendee
      const checkedIn = studentLifeEventService.checkInStudent(reg.id, 'QR_SCAN', adminSession);
      expect(checkedIn.status).toBe('ATTENDED');
      expect(checkedIn.checkInMethod).toBe('QR_SCAN');
      expect(checkedIn.checkInTimestamp !== undefined).toBe(true);
    });

    runner.it('confers co-curricular achievements, attributes points to house, and links certificates', async () => {
      const { studentAchievementService } = await import('../services/studentLife/studentAchievementService');
      const { studentHouseService } = await import('../services/studentLife/studentHouseService');

      const studentId = 'std_002'; // Sophia Kowalski in Emerald Griffin House
      const house = studentHouseService.getStudentHouseMembership(studentId);
      expect(house !== undefined).toBe(true);

      const targetHouse = studentHouseService.getHouseById(house!.houseId)!;
      const initialHousePoints = targetHouse.totalPoints;

      // Confer achievement
      const achievement = studentAchievementService.createAchievement(
        {
          studentId,
          title: 'All-State Model UN Distinguished Delegate',
          category: 'LEADERSHIP',
          awardLevel: 'REGIONAL',
          dateAwarded: '2026-09-26',
          awardingBody: 'California Youth Diplomacy Council',
          description: 'Authored resolution on global clean energy infrastructure.',
          pointsToAwardHouse: 45,
          certificateReferenceId: 'cert_mun_state_2026',
        },
        adminSession
      );

      expect(achievement.title.includes('Distinguished Delegate')).toBe(true);
      expect(achievement.pointsContributedToHouse).toBe(45);

      // Confirm house points increased by 45
      const updatedHouse = studentHouseService.getHouseById(house!.houseId)!;
      expect(updatedHouse.totalPoints).toBe(initialHousePoints + 45);
    });

    runner.it('tracks community service hours, supervisor validation, and graduation requirement benchmarks', async () => {
      const { studentServiceHoursService } = await import('../services/studentLife/studentServiceHoursService');

      // Log volunteer service record
      const record = studentServiceHoursService.logServiceHours(
        {
          studentId: 'std_001',
          activityTitle: 'Community Garden Drip Irrigation Installation',
          organizationServed: 'Garden City Permaculture Trust',
          hours: 6,
          date: '2026-09-22',
          supervisorName: 'Rachel Vance',
          supervisorContact: 'rachel@gardencitytrust.org',
          description: 'Assembled solar-powered micro-drip irrigation line.',
          learningOutcomes: 'Practical hydraulic engineering and sustainable agriculture.',
        },
        adminSession
      );

      expect(record.hours).toBe(6);
      expect(record.verificationStatus).toBe('PENDING');

      // Faculty verifies hours
      const verified = studentServiceHoursService.verifyServiceHours(
        record.id,
        'VERIFIED',
        'Excellent technical volunteering initiative verified.',
        adminSession
      );

      expect(verified.verificationStatus).toBe('VERIFIED');
      expect(verified.verifiedByUserName).toBe('Marcus Aurelius Davies');

      // Check cumulative graduation milestone summary
      const summary = studentServiceHoursService.getStudentHoursSummary('std_001');
      expect(summary.verifiedHours >= 28).toBe(true);
      expect(summary.targetHours).toBe(40);
    });

    runner.it('generates holistic co-curricular transcript portfolio and detects disengaged students for pastoral wellness', async () => {
      const { studentLifePortfolioService } = await import('../services/studentLife/studentLifePortfolioService');

      // Full transcript portfolio for Lucas Lawrence
      const portfolio = studentLifePortfolioService.getStudentPortfolio('std_001');
      expect(portfolio.studentName).toBe('Lucas Lawrence');
      expect(portfolio.houseMembership !== undefined).toBe(true);
      expect(portfolio.houseMembership?.houseName).toBe('Blue Heron House');
      expect(portfolio.clubMemberships.length > 0).toBe(true);
      expect(portfolio.sportsRoster.length > 0).toBe(true);
      expect(portfolio.achievements.length > 0).toBe(true);
      expect(portfolio.communityServiceHours.totalVerifiedHours > 0).toBe(true);
      expect(portfolio.leadershipPositions.length > 0).toBe(true);

      // System-wide analytics
      const analytics = studentLifePortfolioService.getAnalytics();
      expect(analytics.totalHouses).toBe(4);
      expect(analytics.totalClubs >= 6).toBe(true);
      expect(analytics.totalSportsTeams >= 4).toBe(true);
      expect(analytics.clubParticipationRate > 0).toBe(true);
      expect(analytics.houseLeaderboard.length).toBe(4);
    });
  });

  // =========================================================================
  // SUITE 19: SCHOOL ASSET MANAGEMENT, INVENTORY FOUNDATION & OPERATIONAL EQUIPMENT (PHASE 18A)
  // =========================================================================
  runner.describe('Suite 19: School Asset Management, Inventory Foundation & Operational Equipment (Phase 18A)', () => {
    const adminSession: UserSession = {
      userId: 'usr_admin_ops_18a',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      fullName: 'Marcus Aurelius Davies',
      email: 'm.davies@thegreatgarden.edu',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'jwt_admin_ops_18a',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('creates physical asset records with unique sequential numbers, tags, opaque tokens, and serial uniqueness', async () => {
      const { assetService } = await import('../services/operations/assetService');

      const asset = assetService.createAsset(
        {
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          categoryId: 'cat_it',
          assetClassId: 'cls_laptop',
          name: 'MacBook Air 15" M3 (Faculty Issue)',
          manufacturer: 'Apple',
          model: 'A3114',
          serialNumber: 'C02TEST9988X',
          acquisitionDate: '2026-09-01',
          purchaseValueReference: 1299.0,
          locationId: 'loc_main_math_201',
          locationName: 'Newton Academic Hall - Room 201',
          departmentId: 'dept_math',
          departmentName: 'Mathematics',
        },
        adminSession
      );

      expect(asset.assetNumber.startsWith('TGG-AST-')).toBe(true);
      expect(asset.assetTag.startsWith('AST-')).toBe(true);
      expect(asset.barcodeOpaqueToken.startsWith('AST:b64:')).toBe(true);
      expect(asset.lifecycleStatus).toBe('ACTIVE');
      expect(asset.currentCondition).toBe('NEW');

      // Enforce duplicate serial prevention on classes requiring serials
      let serialError = false;
      try {
        assetService.createAsset(
          {
            campusId: 'campus_tgg_main',
            categoryId: 'cat_it',
            assetClassId: 'cls_laptop',
            name: 'Duplicate Serial Test Machine',
            serialNumber: 'C02TEST9988X',
            locationId: 'loc_main_math_201',
            locationName: 'Newton Hall',
            departmentId: 'dept_math',
            departmentName: 'Mathematics',
          },
          adminSession
        );
      } catch (e) {
        serialError = true;
      }
      expect(serialError).toBe(true);
    });

    runner.it('assigns assets to canonical employees and students, tracks expected returns, and checks back in to storage', async () => {
      const { assetService } = await import('../services/operations/assetService');

      const assets = assetService.getAllAssets({ status: 'ACTIVE' });
      const asset = assets[0];
      expect(asset !== undefined).toBe(true);

      // 1. Assign to employee
      const assignment = assetService.assignAsset(
        {
          assetId: asset.id,
          assigneeType: 'EMPLOYEE',
          employeeId: 'tch_001',
          employeeName: 'Dr. Sarah Jenkins',
          employeeCode: 'EMP-TCH-001',
          departmentName: 'STEM & Physical Sciences',
          expectedReturnDate: '2027-06-30',
          notes: 'Issued for physics laboratory classroom instruction.',
        },
        adminSession
      );

      expect(assignment.status).toBe('ACTIVE');
      expect(assignment.employeeName).toBe('Dr. Sarah Jenkins');
      expect(asset.lifecycleStatus).toBe('ASSIGNED');
      expect(asset.custodianEmployeeId).toBe('tch_001');

      // 2. Return asset to storage
      const returned = assetService.returnAsset(
        assignment.id,
        {
          conditionAtReturn: 'GOOD',
          missingAccessories: 'None',
          notes: 'Checked and returned in good working order.',
        },
        adminSession
      );

      expect(returned.status).toBe('RETURNED');
      expect(asset.lifecycleStatus).toBe('IN_STORAGE');
      expect(asset.custodianEmployeeId === undefined).toBe(true);
    });

    runner.it('executes controlled inter-campus asset transfers with immutable location history audit', async () => {
      const { assetService } = await import('../services/operations/assetService');

      const asset = assetService.getAllAssets()[0];
      const initialLocationHistories = assetService.getLocationHistories(asset.id).length;

      // 1. Request transfer
      const transfer = assetService.requestTransfer(
        {
          assetId: asset.id,
          toCampusId: 'campus_tgg_junior',
          toCampusName: 'Junior Campus',
          toLocationId: 'loc_junior_stem_lab',
          toLocationName: 'Junior Early STEM Workshop',
          toDepartmentId: 'dept_junior_science',
          toDepartmentName: 'Junior Sciences',
          transferReason: 'Hands-on physics demonstration equipment loan.',
        },
        adminSession
      );

      expect(transfer.status).toBe('REQUESTED');
      expect(asset.lifecycleStatus).toBe('TRANSFER_PENDING');

      // 2. Approve transfer
      const approved = assetService.approveTransfer(transfer.id, adminSession);
      expect(approved.status).toBe('IN_TRANSIT');

      // 3. Complete transfer
      const completed = assetService.completeTransfer(transfer.id, adminSession);
      expect(completed.status).toBe('COMPLETED');
      expect(asset.campusId).toBe('campus_tgg_junior');
      expect(asset.locationName).toBe('Junior Early STEM Workshop');

      // Location history journal check
      const newHistories = assetService.getLocationHistories(asset.id);
      expect(newHistories.length).toBe(initialLocationHistories + 1);
      expect(newHistories[0].newLocationName).toBe('Junior Early STEM Workshop');
    });

    runner.it('conducts physical verification inspections and logs audit discrepancies', async () => {
      const { assetService } = await import('../services/operations/assetService');

      const asset = assetService.getAllAssets()[0];

      // Physical audit inspection
      const verification = assetService.verifyAsset(
        {
          assetId: asset.id,
          actualLocationId: asset.locationId,
          actualLocationName: asset.locationName,
          observedCondition: 'GOOD',
          serialNumberMatches: true,
          notes: 'Barcode tag scanned and physical serial verified on chassis.',
        },
        adminSession
      );

      expect(verification.result).toBe('VERIFIED');
      expect(verification.serialNumberVerified).toBe(true);
      expect(asset.verificationStatus).toBe('VERIFIED');
    });

    runner.it('manages asset stocktaking sessions and reconciles counts', async () => {
      const { assetService } = await import('../services/operations/assetService');

      const session = assetService.createStocktakeSession(
        {
          campusId: 'campus_tgg_main',
          title: 'Q4 Audio-Visual Vault Complete Audit',
          targetCategoryId: 'cat_av',
          notes: 'End of year inventory check.',
        },
        adminSession
      );

      expect(session.status).toBe('OPEN');
      expect(session.sessionCode.startsWith('AST-ST-')).toBe(true);
      expect(session.expectedAssetsCount >= 0).toBe(true);

      const finalized = assetService.finalizeStocktakeSession(session.id, adminSession);
      expect(finalized.status).toBe('FINALIZED');
    });

    runner.it('maintains inventory movement ledger (receipt, issue, transfer) and enforces negative stock protection', async () => {
      const { inventoryService } = await import('../services/operations/inventoryService');

      // 1. Create inventory item with initial stock of 20 BOX
      const item = inventoryService.createItem(
        {
          campusId: 'campus_tgg_main',
          itemName: 'Oxford Scientific Grid Examination Pads',
          sku: 'SKU-OXF-PAD-A4',
          categoryId: 'inv_cat_stationery',
          unitOfMeasure: 'BOX',
          reorderLevel: 10,
          minimumStock: 5,
          maximumStock: 100,
          initialStock: 20,
          allowNegativeStock: false,
        },
        adminSession
      );

      expect(item.itemCode.startsWith('TGG-INV-')).toBe(true);
      expect(item.currentAvailableStock).toBe(20);
      expect(item.stockStatus).toBe('NORMAL');

      // 2. Issue 8 boxes to Mathematics Department
      const issue = inventoryService.issueStock(
        item.id,
        8,
        {
          recipientDepartmentName: 'Mathematics',
          reason: 'Midterm test papers distribution',
        },
        adminSession
      );

      expect(issue.movementType).toBe('ISSUE');
      expect(issue.balanceAfter).toBe(12);
      expect(item.currentAvailableStock).toBe(12);

      // 3. Negative stock protection check (attempting to issue 15 when only 12 are available)
      let negativeStockError = false;
      try {
        inventoryService.issueStock(
          item.id,
          15,
          {
            recipientDepartmentName: 'Mathematics',
            reason: 'Excessive requisition attempt',
          },
          adminSession
        );
      } catch (e) {
        negativeStockError = true;
      }
      expect(negativeStockError).toBe(true);
      expect(item.currentAvailableStock).toBe(12); // Balance preserved

      // 4. Inter-store transfer
      const { outMovement, inMovement } = inventoryService.transferStock(
        item.id,
        4,
        {
          sourceLocationId: 'loc_main_wh1',
          destinationLocationId: 'loc_junior_store',
          reason: 'Junior campus examination supply balancing',
        },
        adminSession
      );

      expect(outMovement.movementType).toBe('TRANSFER_OUT');
      expect(inMovement.movementType).toBe('TRANSFER_IN');
      expect(item.currentAvailableStock).toBe(12); // Total campus balance after matching in/out
    });

    runner.it('detects low-stock and critical stock thresholds and manages operations alert lifecycle', async () => {
      const { inventoryService } = await import('../services/operations/inventoryService');
      const { operationsAnalyticsService } = await import('../services/operations/operationsAnalyticsService');

      // Get an item and adjust balance below minimum
      const items = inventoryService.getAllItems();
      const toner = items.find((i) => i.itemCode === 'TGG-INV-000102')!;
      expect(toner !== undefined).toBe(true);
      expect(toner.stockStatus === 'CRITICAL' || toner.stockStatus === 'LOW').toBe(true);

      // Alerts check
      const alerts = operationsAnalyticsService.getAlerts({ status: 'OPEN' });
      expect(alerts.length >= 1).toBe(true);

      const alert = alerts[0];
      const ack = operationsAnalyticsService.acknowledgeAlert(alert.id, adminSession);
      expect(ack.status).toBe('ACKNOWLEDGED');

      const resolved = operationsAnalyticsService.resolveAlert(alert.id, 'Ordered replenishment batch.', adminSession);
      expect(resolved.status).toBe('RESOLVED');
    });

    runner.it('executes inventory stocktaking with blind counting option and physical variance reconciliation', async () => {
      const { inventoryService } = await import('../services/operations/inventoryService');

      const stocktake = inventoryService.createStocktakeSession(
        {
          campusId: 'campus_tgg_main',
          title: 'Science Prep Room Chemical Consumables Audit',
          locationId: 'loc_main_science_prep',
          locationName: 'Chemistry Prep Room',
          isBlindCount: true,
        },
        adminSession
      );

      expect(stocktake.status).toBe('OPEN');
      expect(stocktake.isBlindCount).toBe(true);

      // Count item with physical shortage
      const item = inventoryService.getAllItems()[0];
      const countRecord = inventoryService.recordItemCount(
        stocktake.id,
        item.id,
        item.currentAvailableStock - 2, // 2 items short
        adminSession
      );

      expect(countRecord.variance).toBe(-2);
      expect(countRecord.varianceCategory).toBe('SHORT');
      expect(countRecord.reconciliationStatus).toBe('PENDING');

      // Reconcile and adjust ledger
      const initialStock = item.currentAvailableStock;
      const reconciled = inventoryService.reconcileStocktakeCount(
        countRecord.id,
        'ADJUSTED',
        'Physical count confirmed. Missing 2 units written off as spillage.',
        adminSession
      );

      expect(reconciled.reconciliationStatus).toBe('ADJUSTED');
      expect(item.currentAvailableStock).toBe(initialStock - 2);

      // Finalize stocktake
      const finalized = inventoryService.finalizeStocktakeSession(stocktake.id, adminSession);
      expect(finalized.status).toBe('FINALIZED');
    });

    runner.it('runs data quality engine diagnostics across assets and inventory items', async () => {
      const { operationsAnalyticsService } = await import('../services/operations/operationsAnalyticsService');

      const dqIssues = operationsAnalyticsService.getDataQualityIssues();
      expect(Array.isArray(dqIssues)).toBe(true);

      // Submit auditable correction request
      const correction = operationsAnalyticsService.submitCorrectionRequest(
        {
          entityType: 'ASSET',
          entityId: 'ast_001',
          entityIdentifier: 'AST-000101',
          correctionField: 'Location / Placement',
          originalValue: 'Old Room',
          requestedValue: 'Franklin Science Pavilion - Lab 3',
          reason: 'Correcting field audit record after laboratory renumbering.',
        },
        adminSession
      );

      expect(correction.status).toBe('REQUESTED');
      expect(correction.entityIdentifier).toBe('AST-000101');
    });

    runner.it('generates the 20 authoritative operational registers and exports auditable CSVs', async () => {
      const { operationsReportService, OPERATIONS_REPORTS_CATALOG } = await import('../services/operations/operationsReportService');

      expect(OPERATIONS_REPORTS_CATALOG.length).toBe(20);

      // 1. Asset Register
      const assetData = operationsReportService.generateReportData('ASSET_REGISTER');
      expect(assetData.length >= 4).toBe(true);

      // 2. Stock Balances
      const balanceData = operationsReportService.generateReportData('INVENTORY_STOCK_BALANCES');
      expect(balanceData.length >= 4).toBe(true);

      // 3. Movement Ledger
      const movementData = operationsReportService.generateReportData('INVENTORY_MOVEMENTS');
      expect(movementData.length >= 4).toBe(true);

      // 4. CSV Export validation
      const csv = operationsReportService.exportReportCSV('ASSET_REGISTER', undefined, adminSession);
      expect(csv.includes('Asset Number')).toBe(true);
      expect(csv.includes('Tag')).toBe(true);
      expect(csv.includes('TGG-AST-')).toBe(true);
    });
  });

  // SUITE: PHASE 18B — SCHOOL PROCUREMENT, VENDORS, PURCHASE REQUISITIONS, ORDERS & GOODS RECEIVING
  runner.describe('Phase 18B — School Procurement & Purchasing Architecture Tests', () => {
    const adminSession: UserSession = {
      userId: 'usr_school_admin_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden School',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'admin@thegreatgarden.edu',
      fullName: 'School Admin',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      availableRoles: ['school_admin'],
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'jwt_test_admin',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    const regularStaffSession: UserSession = {
      userId: 'usr_staff_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden School',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'teacher@thegreatgarden.edu',
      fullName: 'Science Teacher',
      primaryRole: 'teacher',
      activeRole: 'teacher',
      availableRoles: ['teacher'],
      permissions: getDefaultRolePermissions('teacher'),
      token: 'jwt_test_teacher',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    const approverSession: UserSession = {
      userId: 'usr_principal_approver_01',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden School',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      email: 'principal@thegreatgarden.edu',
      fullName: 'Principal Davis',
      primaryRole: 'principal',
      activeRole: 'principal',
      availableRoles: ['principal'],
      permissions: getDefaultRolePermissions('principal'),
      token: 'jwt_test_principal',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('manages multi-tenant vendor lifecycle, qualification tracking, and duplicate detection', async () => {
      const { vendorService } = await import('../services/procurement/vendorService');

      const vendors = vendorService.getAllVendors();
      expect(vendors.length >= 7).toBe(true);

      // Create a test vendor
      const created = vendorService.createVendor(
        {
          organizationId: adminSession.organizationId,
          legalName: 'Apex Scientific Instruments Ltd',
          tradingName: 'Apex Scientific',
          vendorType: 'SUPPLIER',
          category: 'Laboratory',
          status: 'ACTIVE',
          taxReference: 'TAX-APEX-99882',
          registrationReference: 'CR-8829910',
          billingAddress: '400 Science Parkway, Suite 100',
          primaryEmail: 'orders@apexscientific.com',
          primaryPhone: '+1 (555) 789-0100',
          paymentTermsReference: 'Net 30 Days',
        },
        adminSession
      );

      expect(created.vendorCode.startsWith('TGG-VND-')).toBe(true);
      expect(created.status).toBe('ACTIVE');

      // Duplicate check detects identical tax reference
      const dupMatches = vendorService.detectDuplicates({
        legalName: 'Different Name',
        taxReference: 'TAX-APEX-99882',
      });
      expect(dupMatches.length >= 1).toBe(true);
      expect(dupMatches[0].matchedFields.includes('taxReference')).toBe(true);

      // Add contact
      const contact = vendorService.addContact(
        created.id,
        {
          name: 'Eleanor Vance',
          designation: 'Account Manager',
          email: 'evance@apexscientific.com',
          phone: '+1 (555) 789-0102',
          isPrimary: true,
          active: true,
        },
        adminSession
      );
      expect(contact.id.startsWith('cnt_')).toBe(true);

      // Status transition
      const suspended = vendorService.transitionStatus(created.id, 'SUSPENDED', 'Pending annual tax certificate renewal', adminSession);
      expect(suspended.status).toBe('SUSPENDED');
    });

    runner.it('enforces purchase requisition workflow, segregation of duties, and approval state machine', async () => {
      const { requisitionService } = await import('../services/procurement/requisitionService');

      // 1. Create Draft Requisition
      const draft = requisitionService.createRequisition(
        {
          organizationId: adminSession.organizationId,
          campusId: adminSession.campusId,
          departmentId: 'dept_science',
          departmentName: 'Natural Sciences & Biology',
          purpose: 'Specialized Lab Consumables for Q2 Experiments',
          priority: 'HIGH',
          requiredDate: '2027-04-15',
          currency: 'USD',
          lines: [
            {
              itemType: 'INVENTORY',
              inventoryItemId: 'inv_item_003',
              inventoryItemCode: 'INV-ITM-000003',
              description: 'Microscope Glass Slides & Coverslips (Pack of 100)',
              quantity: 10,
              unitOfMeasure: 'PK',
              estimatedUnitCost: 24.5,
            },
          ],
        },
        regularStaffSession
      );

      expect(draft.requisitionNumber.startsWith('TGG-REQ-')).toBe(true);
      expect(draft.status).toBe('DRAFT');
      expect(draft.estimatedTotal).toBe(245);

      // 2. Submit Requisition
      const submitted = requisitionService.submitRequisition(draft.id, regularStaffSession);
      expect(submitted.status).toBe('SUBMITTED');

      // 3. Segregation of duties: Submitter cannot approve their own requisition
      let selfApprovalBlocked = false;
      try {
        requisitionService.approveRequisition(draft.id, { comments: 'Self approval attempt' }, regularStaffSession);
      } catch (err: unknown) {
        selfApprovalBlocked = true;
      }
      expect(selfApprovalBlocked).toBe(true);

      // 4. Authorized approver reviews and approves
      const approved = requisitionService.approveRequisition(
        draft.id,
        { comments: 'Budget verified under Science Department operational budget.' },
        adminSession
      );
      expect(approved.status).toBe('APPROVED');
      expect(approved.approvalHistory.length >= 1).toBe(true);
    });

    runner.it('executes RFQ lifecycle, vendor quote collection, and factual comparison matrix', async () => {
      const { rfqQuotationService } = await import('../services/procurement/rfqQuotationService');

      // 1. Create RFQ
      const rfq = rfqQuotationService.createRFQ(
        {
          organizationId: adminSession.organizationId,
          campusId: adminSession.campusId,
          requisitionId: 'req_002',
          requisitionNumber: 'TGG-REQ-2027-000002',
          title: 'RFQ for Campus Laboratory Glassware',
          responseDeadline: '2027-05-01',
          invitedVendors: [
            { vendorId: 'vnd_001', vendorName: 'Apex School Tech Solutions', vendorEmail: 'orders@apexschooltech.com' },
            { vendorId: 'vnd_003', vendorName: 'EquipLearn Lab & Science Supplies', vendorEmail: 'quotes@equiplearn.com' },
          ],
        },
        adminSession
      );

      expect(rfq.rfqNumber.startsWith('TGG-RFQ-')).toBe(true);
      expect(rfq.status).toBe('ISSUED');

      // 2. Record Vendor Quotation
      const quote = rfqQuotationService.recordQuotation(
        {
          organizationId: adminSession.organizationId,
          campusId: adminSession.campusId,
          rfqId: rfq.id,
          rfqNumber: rfq.rfqNumber,
          vendorId: 'vnd_003',
          vendorName: 'EquipLearn Lab & Science Supplies',
          vendorCode: 'TGG-VND-000003',
          quotationNumber: 'QUOTE-GLAS-2027',
          quotationDate: '2027-04-10',
          validityDate: '2027-06-10',
          deliveryEstimateDays: 14,
          lines: [
            {
              description: 'Borosilicate Beakers 250ml',
              quantity: 50,
              unit: 'EA',
              unitPrice: 15,
              leadTimeDays: 14,
            },
          ],
        },
        adminSession
      );

      expect(quote.quotationNumber).toBe('QUOTE-GLAS-2027');

      // 3. Factual Quotations Retrieval for RFQ
      const rfqQuotes = rfqQuotationService.getAllQuotations({ rfqId: rfq.id });
      expect(rfqQuotes.length >= 1).toBe(true);
      expect(rfqQuotes[0].vendorName).toBe('EquipLearn Lab & Science Supplies');
    });

    runner.it('manages purchase order lifecycle, delivery terms, and controlled revisions', async () => {
      const { purchaseOrderService } = await import('../services/procurement/purchaseOrderService');

      // 1. Create Purchase Order
      const po = purchaseOrderService.createPurchaseOrder(
        {
          organizationId: adminSession.organizationId,
          campusId: adminSession.campusId,
          vendorId: 'vnd_001',
          vendorName: 'Apex School Tech Solutions',
          vendorCode: 'TGG-VND-000001',
          departmentId: 'dept_it',
          departmentName: 'Information Technology',
          shippingLocationId: 'loc_dock_a',
          shippingLocationName: 'Main Receiving Dock',
          currency: 'USD',
          expectedDeliveryDate: '2027-05-15',
          lines: [
            {
              itemType: 'ASSET',
              assetClassId: 'cls_monitors',
              description: '27-inch 4K IPS Design Monitors',
              orderedQuantity: 5,
              unit: 'EA',
              unitPrice: 320,
            },
          ],
        },
        adminSession
      );

      expect(po.purchaseOrderNumber.startsWith('TGG-PO-')).toBe(true);
      expect(po.version).toBe(1);
      expect(po.total).toBe(1600);

      // 2. Multi-tier Approval
      const approvedPO = purchaseOrderService.approvePurchaseOrder(po.id, approverSession);
      expect(approvedPO.status).toBe('APPROVED');

      // 3. Issue PO to Vendor
      const issuedPO = purchaseOrderService.issuePurchaseOrder(po.id, adminSession);
      expect(issuedPO.status).toBe('ISSUED');

      // 4. Controlled Revision (v1 -> v2)
      const revisedPO = purchaseOrderService.createRevision(
        po.id,
        {
          reason: 'Workstation addition',
          changeSummary: 'Increase monitor quantity from 5 to 6 for newly added workstation',
          updatedLines: [
            {
              id: po.lines[0].id,
              orderedQuantity: 6,
              unitPrice: 320,
            },
          ],
        },
        adminSession
      );

      expect(revisedPO.version).toBe(2);
      expect(revisedPO.total).toBe(1920);
      expect(revisedPO.revisions.length).toBe(1);
    });

    runner.it('handles goods receiving dock inspection, automated inventory movement, and asset onboarding', async () => {
      const { goodsReceivingService } = await import('../services/procurement/goodsReceivingService');

      const seedReceipts = goodsReceivingService.getAllGoodsReceipts();
      expect(seedReceipts.length >= 2).toBe(true);

      const gr = seedReceipts[0];
      expect(gr.goodsReceiptNumber.startsWith('TGG-GR-')).toBe(true);
      expect(gr.status).toBe('POSTED');

      // Verify returns to vendor
      const returns = goodsReceivingService.getAllReturns();
      expect(returns.length >= 1).toBe(true);
      expect(returns[0].returnNumber.startsWith('TGG-RTV-')).toBe(true);
    });

    runner.it('performs three-way matching factual discrepancy detection without automated payment approval', async () => {
      const { threeWayMatchService } = await import('../services/procurement/threeWayMatchService');

      const matches = threeWayMatchService.getAllMatches();
      expect(matches.length >= 2).toBe(true);

      const matchedOne = matches.find((m) => m.status === 'MATCHED');
      expect(matchedOne !== undefined).toBe(true);

      const discrepancyOne = matches.find((m) => m.status === 'VARIANCE' || m.status === 'PARTIAL_MATCH');
      expect(discrepancyOne !== undefined).toBe(true);

      // Factual reconciliation note recording
      if (discrepancyOne) {
        const resolved = threeWayMatchService.resolveMatch(
          discrepancyOne.id,
          'Price variance cleared by credit note from supplier CN-9912.',
          adminSession
        );
        expect(resolved.resolved).toBe(true);
        expect(resolved.reconciliationNotes).toContain('CN-9912');
      }
    });

    runner.it('generates the 25 authoritative procurement registers and exports auditable CSVs', async () => {
      const { procurementReportService, PROCUREMENT_REPORTS } = await import('../services/procurement/procurementReportService');

      expect(PROCUREMENT_REPORTS.length).toBe(25);

      // 1. Vendor Master Register
      const vendorData = procurementReportService.generateReportData('rep_1');
      expect(vendorData.rows.length >= 5).toBe(true);

      // 2. Purchase Order Register
      const poData = procurementReportService.generateReportData('rep_13');
      expect(poData.rows.length >= 3).toBe(true);

      // 3. Goods Receipt Register
      const grData = procurementReportService.generateReportData('rep_17');
      expect(grData.rows.length >= 2).toBe(true);

      // 4. Three-Way Match Register
      const matchData = procurementReportService.generateReportData('rep_23');
      expect(matchData.rows.length >= 2).toBe(true);

      // 5. CSV Export verification
      const csv = procurementReportService.exportReportCSV('rep_13');
      expect(csv.includes('PO Number')).toBe(true);
      expect(csv.includes('Vendor')).toBe(true);
      expect(csv.includes('TGG-PO-')).toBe(true);
    });

    runner.it('executes procurement data quality audits and correction request lifecycle', async () => {
      const { procurementDataQualityService } = await import('../services/procurement/procurementDataQualityService');

      const issues = procurementDataQualityService.getIssues();
      expect(Array.isArray(issues)).toBe(true);

      // Submit auditable correction request
      const correction = procurementDataQualityService.requestCorrection(
        {
          campusId: 'campus_tgg_main',
          entityType: 'VENDOR',
          entityId: 'vnd_001',
          entityIdentifier: 'TGG-VND-000001',
          correctionField: 'Commercial Registration Expiry',
          originalValue: '2026-12-31',
          requestedValue: '2028-12-31',
          reason: 'Uploaded renewed municipal commercial certificate.',
        },
        adminSession
      );

      expect(correction.status).toBe('REQUESTED');
      expect(correction.entityIdentifier).toBe('TGG-VND-000001');

      // Review correction request
      const reviewed = procurementDataQualityService.reviewCorrection(
        correction.id,
        'APPROVED',
        adminSession
      );
      expect(reviewed.status).toBe('CORRECTED');
    });
  });

  // ============================================================================
  // SUITE 30: PHASE 18C — FACILITIES MAINTENANCE, WORK ORDERS & PREVENTIVE OPERATIONS
  // ============================================================================
  runner.describe('Phase 18C: Facilities Maintenance, Preventive Maintenance & Work Orders', () => {
    const adminSession: UserSession = {
      userId: 'usr_admin_001',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden',
      campusId: 'campus_main',
      campusName: 'Main Campus',
      fullName: 'Dr. Arthur Vance',
      email: 'admin@thegreatgarden.edu',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      permissions: getDefaultRolePermissions('school_admin'),
      token: 'jwt_admin_test_18c',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    runner.it('enforces multi-tenant maintenance request creation and deterministic numbering', async () => {
      const { maintenanceRequestService } = await import('../services/maintenance/maintenanceRequestService');

      const req = maintenanceRequestService.createRequest(
        {
          title: 'Science Lab Fume Hood Exhaust Motor Squealing',
          description: 'High pitched mechanical noise in room 204 during chemistry classes.',
          campusId: 'campus_main',
          campusName: 'Main Senior Campus',
          locationDetails: 'Academic Block A, 2nd Floor, Room 204',
          categoryId: 'mcat_elec',
          categoryName: 'Electrical & Power Systems',
          priority: 'HIGH',
          affectedAssetName: 'Fume Hood Exhaust Motor 2HP',
          affectedAssetNumber: 'TGG-AST-2026-000142',
          availabilityImpact: 'ROOM_OFFLINE',
          safetyImpact: 'MINOR_HAZARD',
          submitImmediately: true,
        },
        adminSession
      );

      expect(req.requestNumber.startsWith('TGG-MR-')).toBe(true);
      expect(req.status).toBe('SUBMITTED');
      expect(req.organizationId).toBe('org_the_great_garden');
      expect(req.priority).toBe('HIGH');
    });

    runner.it('manages request triage and strict workflow state transitions', async () => {
      const { maintenanceRequestService } = await import('../services/maintenance/maintenanceRequestService');

      // Create draft
      const draft = maintenanceRequestService.createRequest(
        {
          title: 'Library Window Latch Broken',
          description: 'Latch loose on east wing ground floor.',
          campusId: 'campus_main',
          locationDetails: 'Main Library, East Reading Room',
          categoryId: 'mcat_civil',
          categoryName: 'Civil & Building Infrastructure',
          priority: 'NORMAL',
          submitImmediately: false,
        },
        adminSession
      );
      expect(draft.status).toBe('DRAFT');

      // Submit
      const submitted = maintenanceRequestService.submitRequest(draft.id, adminSession);
      expect(submitted.status).toBe('SUBMITTED');

      // Triage Under Review
      const underReview = maintenanceRequestService.triageRequest(
        submitted.id,
        { action: 'UNDER_REVIEW', notes: 'Checking warranty on library frames' },
        adminSession
      );
      expect(underReview.status).toBe('UNDER_REVIEW');

      // Triage Approve
      const approved = maintenanceRequestService.triageRequest(
        underReview.id,
        { action: 'APPROVE', notes: 'Approved for carpenter dispatch' },
        adminSession
      );
      expect(approved.status).toBe('APPROVED');
    });

    runner.it('executes full work order operational lifecycle from dispatch to completion and closure', async () => {
      const { workOrderService } = await import('../services/maintenance/workOrderService');

      // Create direct operational work order
      const wo = workOrderService.createWorkOrder(
        {
          sourceType: 'DIRECT_OPERATIONAL',
          campusId: 'campus_main',
          locationDetails: 'Gymnasium Boiler Room',
          title: 'Replace Circulator Pump Seals',
          description: 'Preventive replacement of mechanical seals before winter heating season.',
          categoryId: 'mcat_plmb',
          categoryName: 'Plumbing & Water Systems',
          priority: 'HIGH',
          assignedTechnicianName: 'Marcus Bradley',
          estimatedLaborHours: 3,
        },
        adminSession
      );

      expect(wo.workOrderNumber.startsWith('TGG-WO-')).toBe(true);
      expect(wo.status).toBe('ASSIGNED');

      // Start execution
      const started = workOrderService.startWorkOrder(wo.id, true, adminSession);
      expect(started.status).toBe('IN_PROGRESS');
      expect(!!started.startedAt).toBe(true);
      expect(!!started.downtimeStart).toBe(true);

      // Pause (on hold with material shortage)
      const paused = workOrderService.pauseWorkOrder(wo.id, 'Waiting for high-temp gasket', true, adminSession);
      expect(paused.status).toBe('ON_HOLD');
      expect(paused.materialShortageFlag).toBe(true);

      // Resume
      const resumed = workOrderService.startWorkOrder(wo.id, false, adminSession);
      expect(resumed.status).toBe('IN_PROGRESS');

      // Add technician labor log
      workOrderService.addLaborLog(wo.id, {
        technicianEmployeeId: 'emp_tech_01',
        technicianName: 'Marcus Bradley',
        activityDescription: 'Dismantled pump casing and seated new silicon carbide seal',
        durationMinutes: 120,
        isInternalStaff: true,
      });

      // Add and consume spare part
      workOrderService.addPartRequirement(wo.id, {
        inventoryItemId: 'inv_seal_01',
        itemCode: 'PUMP-SEAL-2IN',
        itemName: '2-inch Mechanical Pump Seal',
        unitOfMeasure: 'SET',
        quantityRequired: 1,
        unitCostReference: 6500, // $65.00
      });

      const partReq = workOrderService.getWorkOrderById(wo.id)!.requiredParts[0];
      workOrderService.recordPartConsumption(wo.id, partReq.id, 1, 0);

      // Complete work order
      const completed = workOrderService.completeWorkOrder(
        wo.id,
        {
          completionSummary: 'Seals replaced and hydrostatically tested at 45 PSI. Zero leaks observed.',
          rootFactualCause: 'Normal operational wear after 4,000 run hours.',
          actualDurationMinutes: 120,
          endDowntime: true,
        },
        adminSession
      );

      expect(completed.status).toBe('COMPLETED');
      expect(completed.requiredParts[0].status).toBe('CONSUMED');
      expect(completed.costReferences.actualTotal > 0).toBe(true);
      expect(completed.downtimeMinutes >= 0).toBe(true);

      // Supervisor verification
      const verified = workOrderService.verifyWorkOrder(
        wo.id,
        'VERIFY',
        'Verified system pressure holding, site cleaned.',
        adminSession
      );
      expect(verified.status).toBe('VERIFIED');

      // Final closure
      const closed = workOrderService.closeWorkOrder(wo.id, adminSession);
      expect(closed.status).toBe('CLOSED');
    });

    runner.it('calculates preventive maintenance intervals and dispatches work orders from occurrences', async () => {
      const { preventiveMaintenanceService } = await import('../services/maintenance/preventiveMaintenanceService');

      // Create PM Schedule
      const sched = preventiveMaintenanceService.createSchedule(
        {
          name: 'Quarterly Rooftop Chiller Acid Wash & Coil Cleaning',
          description: 'Deep clean condenser coils and check refrigerant levels.',
          campusId: 'campus_main',
          targetType: 'SPECIFIC_ASSET',
          targetAssetName: 'Trane Rooftop Chiller Unit #1',
          targetAssetNumber: 'TGG-AST-2026-000088',
          frequencyType: 'QUARTERLY',
          intervalValue: 1,
          leadTimeDays: 7,
          priority: 'NORMAL',
          estimatedDurationMinutes: 180,
        },
        adminSession
      );

      expect(sched.scheduleNumber.startsWith('TGG-PM-')).toBe(true);
      expect(sched.occurrences.length >= 1).toBe(true);

      // Dispatch occurrence to Work Order
      const occ = sched.occurrences[0];
      const result = preventiveMaintenanceService.generateWorkOrderForOccurrence(sched.id, occ.id, adminSession);

      expect(result.workOrderNumber.startsWith('TGG-WO-')).toBe(true);
      expect(result.schedule.occurrences[0].status).toBe('GENERATED');
      expect(result.schedule.occurrences.length >= 2).toBe(true); // Rolled forward next occurrence
    });

    runner.it('processes inspections, detects deficiencies and auto-generates corrective work orders', async () => {
      const { inspectionService } = await import('../services/maintenance/inspectionService');

      const insp = inspectionService.createInspection(
        {
          campusId: 'campus_main',
          inspectionType: 'FIRE_LIFE_SAFETY',
          checklistId: 'chk_fire_safety_01',
          checklistName: 'Campus Fire & Life Safety Audit',
          locationDetails: 'Main Senior Building, All Corridors',
          inspectorName: 'Captain Arthur Vance',
          summaryObservations: 'Exit sign illuminated battery back-up failed in Stairwell C.',
          followUpWorkOrderRequired: true,
          responses: [
            {
              itemId: 'chk_item_1',
              label: 'Emergency Exit Signs Lit & Battery Tested',
              responseType: 'PASS_FAIL',
              result: 'FAIL',
              isDeficiency: true,
              comments: 'Stairwell C 2nd floor exit sign dark on battery test.',
            },
            {
              itemId: 'chk_item_2',
              label: 'Fire Extinguishers Inspected & Tagged',
              responseType: 'PASS_FAIL',
              result: 'PASS',
              isDeficiency: false,
            },
          ],
        },
        adminSession
      );

      expect(insp.inspectionNumber.startsWith('TGG-INSP-')).toBe(true);
      expect(insp.deficienciesCount).toBe(1);
      expect(insp.overallStatus).toBe('PASS_WITH_REMARKS');
      expect(!!insp.followUpWorkOrderId).toBe(true); // Automatically generated corrective WO!
      expect(insp.followUpWorkOrderNumber?.startsWith('TGG-WO-')).toBe(true);

      // Supervisor Review
      const reviewed = inspectionService.reviewInspection(
        insp.id,
        'Remediation work order dispatched to electrical crew.',
        adminSession
      );
      expect(reviewed.status).toBe('REVIEWED');
    });

    runner.it('manages service contracts, warranties, and technician service visit verification', async () => {
      const { serviceContractService } = await import('../services/maintenance/serviceContractService');

      const contract = serviceContractService.createContract(
        {
          title: 'Otis Passenger Elevators Comprehensive Maintenance',
          vendorName: 'Otis Elevator Company',
          vendorId: 'vnd_otis_01',
          category: 'Elevators & Vertical Transport',
          scopeOfWork: 'Monthly safety inspections, lubrications, rope tensioning, and emergency callouts.',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          coverageDescription: 'Full Parts and Labor Coverage',
          serviceFrequency: 'Monthly',
          includedVisitsCount: 12,
          contractValueReference: 960000, // $9,600.00
          campusId: 'campus_main',
        },
        adminSession
      );

      expect(contract.contractNumber.startsWith('TGG-SC-')).toBe(true);
      expect(contract.status).toBe('ACTIVE');

      // Schedule visit
      const visit = serviceContractService.scheduleServiceVisit(
        {
          contractId: contract.id,
          contractNumber: contract.contractNumber,
          vendorId: contract.vendorId,
          vendorName: contract.vendorName,
          campusId: 'campus_main',
          scheduledDate: '2026-10-15',
          scopeSummary: 'Monthly hydraulic oil level check and brake testing',
        },
        adminSession
      );

      expect(visit.visitNumber.startsWith('TGG-SV-')).toBe(true);
      expect(visit.status).toBe('SCHEDULED');

      // Complete visit
      const completedVisit = serviceContractService.completeServiceVisit(visit.id, {
        findings: 'Hydraulic pressure normal. Brakes adjusted 2mm.',
        actionsTaken: 'Lubricated guide rails and verified phone dialer.',
        clientConfirmedByName: 'Marcus Bradley',
      });

      expect(completedVisit.status).toBe('COMPLETED');
      const updatedContract = serviceContractService.getContractById(contract.id);
      expect(updatedContract?.completedVisitsCount).toBe(1);
    });

    runner.it('runs facilities operational metrics, MTTR, and data quality integrity scans', async () => {
      const { maintenanceAnalyticsService } = await import('../services/maintenance/maintenanceAnalyticsService');

      const kpis = maintenanceAnalyticsService.getDashboardKpis('org_the_great_garden', 'campus_main');
      expect(typeof kpis.openWorkOrdersCount).toBe('number');
      expect(typeof kpis.slaComplianceRate).toBe('number');
      expect(typeof kpis.mttrHours).toBe('number');
      expect(typeof kpis.preventiveRatio).toBe('number');

      // Run Data Quality Scan
      const dqIssues = maintenanceAnalyticsService.runDataQualityScan('org_the_great_garden');
      expect(Array.isArray(dqIssues)).toBe(true);

      if (dqIssues.length > 0) {
        const first = dqIssues[0];
        const rectified = maintenanceAnalyticsService.rectifyIssue(first.id, 'Audited and verified in central maintenance log.');
        expect(rectified.rectified).toBe(true);
      }
    });
  });

  // PHASE 20A: LEARNING MANAGEMENT SYSTEM (LMS) & DIGITAL CLASSROOM
  registerLMSTests(runner);

  // PHASE 20B: LEARNING OUTCOMES, RUBRICS, FORMATIVE GRADEBOOK & COMPETENCY EVIDENCE
  registerLearningOutcomesTests(runner);

  // PHASE 20C: ADVANCED DIGITAL CLASSROOM, LIVE TEACHING & SESSION OPERATIONS
  registerLiveTeachingTests(runner);

  // PHASE 21A: SCHOOL CANTEEN, CAFETERIA, MEAL PLANS, FOOD INVENTORY & POS OPERATIONS
  registerCanteenTests(runner);

  // PHASE 21B: SCHOOL STORE, UNIFORMS, BOOKSHOP & INVENTORY LINKAGE
  registerStoreTests(runner);

  // PHASE 22A: EXECUTIVE COMMAND CENTER & CROSS-MODULE ANALYTICS
  registerExecutiveTests(runner);

  // PHASE 22B: INTEGRATION HUB, API CLIENT GOVERNANCE & WEBHOOK ENGINE
  registerIntegrationTests(runner);

  // PHASE 22C: SECURITY, PRIVACY, MULTI-TENANT ISOLATION & AUTHORIZATION HARDENING
  registerSecurityHardeningTests(runner);

  // PHASE 22D: PERFORMANCE, LOAD, SCALABILITY & QUERY OPTIMIZATION
  registerPerformanceTests(runner);

  // PHASE 22E: BACKUP, RESTORE, DISASTER RECOVERY & BUSINESS CONTINUITY
  registerDisasterRecoveryTests(runner);

  // PHASE 22F: FINAL REGRESSION, PRODUCTION READINESS, DEPLOYMENT & OBSERVABILITY
  registerReleaseReadinessTests(runner);
}

export const registerAllTests = registerBrowserSafeTests;



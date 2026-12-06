/**
 * The Great Garden School OS - Advanced Role & Permission Engine
 * Manages 21 Built-in Roles, Custom Roles, 21 Permission Resource Groups, 14 Actions, and 9 Scopes.
 */

import {
  RoleDefinition,
  RoleType,
  PermissionRule,
  PermissionResourceGroup,
  PermissionAction,
  PermissionScope,
  UserSession,
} from '../../types/auth';
import { auditService } from '../audit/auditService';

export interface PermissionGroupMeta {
  key: PermissionResourceGroup;
  label: string;
  description: string;
  iconName: string;
  actions: PermissionAction[];
  defaultScope: PermissionScope;
  allowedScopes: PermissionScope[];
}

export const PERMISSION_GROUPS_CATALOG: PermissionGroupMeta[] = [
  {
    key: 'students',
    label: 'Students',
    description: 'Student profiles, demographic records, admissions, guardian links, and medical files',
    iconName: 'GraduationCap',
    actions: ['view', 'create', 'edit', 'delete', 'archive', 'restore', 'export', 'import', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'class', 'section', 'own_students'],
  },
  {
    key: 'teachers',
    label: 'Teachers',
    description: 'Teacher profiles, subject assignments, timetables, and teacher performance records',
    iconName: 'UserCheck',
    actions: ['view', 'create', 'edit', 'delete', 'assign', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'own_department'],
  },
  {
    key: 'parents',
    label: 'Parents',
    description: 'Guardian directories, parent portal access, contact linkages, and communications',
    iconName: 'Users',
    actions: ['view', 'create', 'edit', 'delete', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'own_students'],
  },
  {
    key: 'classes',
    label: 'Classes & Sections',
    description: 'Grade levels, classrooms, homeroom teacher allocations, and student rosters',
    iconName: 'Layers',
    actions: ['view', 'create', 'edit', 'delete', 'assign', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'own_classes'],
  },
  {
    key: 'subjects',
    label: 'Subjects & Curriculum',
    description: 'Academic subjects, course credits, department syllabus, and curriculum guidelines',
    iconName: 'BookOpen',
    actions: ['view', 'create', 'edit', 'delete', 'assign', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'own_subjects', 'own_department'],
  },
  {
    key: 'attendance',
    label: 'Attendance',
    description: 'Daily roll call, subject attendance, biometric turnstile reconciliations, and lockouts',
    iconName: 'CheckSquare',
    actions: ['view', 'create', 'edit', 'approve', 'lock', 'unlock', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'class', 'section', 'own_classes', 'own_students'],
  },
  {
    key: 'homework',
    label: 'Homework & Assignments',
    description: 'Daily coursework, digital submissions, grading rubrics, and feedback',
    iconName: 'FileText',
    actions: ['view', 'create', 'edit', 'delete', 'publish', 'approve', 'manage'],
    defaultScope: 'own_classes',
    allowedScopes: ['all_school', 'campus', 'grade', 'class', 'own_classes', 'own_students'],
  },
  {
    key: 'exams',
    label: 'Tests & Exams',
    description: 'Exam scheduling, hall tickets, invigilator rosters, and exam configuration',
    iconName: 'CalendarCheck',
    actions: ['view', 'create', 'edit', 'delete', 'publish', 'lock', 'unlock', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'own_subjects'],
  },
  {
    key: 'results',
    label: 'Marks & Results',
    description: 'Score entry, verification, grading scales, report card generation, and publishing',
    iconName: 'Award',
    actions: ['view', 'create', 'edit', 'approve', 'publish', 'lock', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'class', 'own_subjects', 'own_students'],
  },
  {
    key: 'fees',
    label: 'Fees & Invoicing',
    description: 'Fee structures, student invoices, concessions, discounts, and payment receipts',
    iconName: 'DollarSign',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'own_students'],
  },
  {
    key: 'finance',
    label: 'Finance & Accounting',
    description: 'General ledger, expense tracking, bank reconciliations, refunds, and financial audits',
    iconName: 'Landmark',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus'],
  },
  {
    key: 'timetable',
    label: 'Timetable & Scheduling',
    description: 'Master schedules, bell timers, classroom allocations, and substitute teacher assignments',
    iconName: 'Calendar',
    actions: ['view', 'create', 'edit', 'delete', 'publish', 'assign', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'class', 'own_classes'],
  },
  {
    key: 'notices',
    label: 'Notice Board & Circulars',
    description: 'School-wide circulars, event banners, urgent broadcasts, and class notices',
    iconName: 'Bell',
    actions: ['view', 'create', 'edit', 'delete', 'publish', 'archive', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'class'],
  },
  {
    key: 'communication',
    label: 'Communication & Messaging',
    description: 'Parent-teacher messaging, SMS broadcasts, WhatsApp templates, and announcements',
    iconName: 'MessageSquare',
    actions: ['view', 'create', 'edit', 'delete', 'publish', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'own_classes', 'own_students'],
  },
  {
    key: 'library',
    label: 'Library Management',
    description: 'Book catalog, ISBN scan circulation, barcode loans, and overdue fines',
    iconName: 'Library',
    actions: ['view', 'create', 'edit', 'delete', 'export', 'import', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus'],
  },
  {
    key: 'transport',
    label: 'Transport & Fleet',
    description: 'Bus routes, vehicle fleet, driver licenses, student stops, and live GPS tracking',
    iconName: 'Bus',
    actions: ['view', 'create', 'edit', 'delete', 'assign', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus'],
  },
  {
    key: 'hostel',
    label: 'Hostel & Dormitories',
    description: 'Hostel buildings, room allocations, meal plans, night roll call, and gate passes',
    iconName: 'Home',
    actions: ['view', 'create', 'edit', 'delete', 'assign', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus'],
  },
  {
    key: 'hr',
    label: 'HR & Payroll',
    description: 'Employee directory, salary structures, leave approvals, and monthly payslips',
    iconName: 'Briefcase',
    actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'own_department'],
  },
  {
    key: 'reports',
    label: 'Reports & Analytics',
    description: 'Academic performance reports, attendance analytics, revenue projections, and exports',
    iconName: 'BarChart3',
    actions: ['view', 'export', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'grade', 'own_classes', 'own_department'],
  },
  {
    key: 'ai',
    label: 'AI Assistant & Gemini Tools',
    description: 'Gemini lesson generator, automated quiz maker, report summarizer, and AI tutor',
    iconName: 'Sparkles',
    actions: ['view', 'create', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus', 'own_classes', 'own_students'],
  },
  {
    key: 'settings',
    label: 'Settings & Security',
    description: 'School branding, academic year parameters, grading scales, and integration credentials',
    iconName: 'Settings',
    actions: ['view', 'edit', 'manage'],
    defaultScope: 'campus',
    allowedScopes: ['all_school', 'campus'],
  },
];

export const ALL_ACTION_TYPES: { key: PermissionAction; label: string }[] = [
  { key: 'view', label: 'View' },
  { key: 'create', label: 'Create' },
  { key: 'edit', label: 'Edit' },
  { key: 'delete', label: 'Delete' },
  { key: 'archive', label: 'Archive' },
  { key: 'restore', label: 'Restore' },
  { key: 'approve', label: 'Approve' },
  { key: 'export', label: 'Export' },
  { key: 'import', label: 'Import' },
  { key: 'publish', label: 'Publish' },
  { key: 'assign', label: 'Assign' },
  { key: 'lock', label: 'Lock' },
  { key: 'unlock', label: 'Unlock' },
  { key: 'manage', label: 'Manage' },
];

export const ALL_SCOPES: { key: PermissionScope; label: string }[] = [
  { key: 'all_school', label: 'All School' },
  { key: 'campus', label: 'Campus' },
  { key: 'grade', label: 'Grade' },
  { key: 'class', label: 'Class' },
  { key: 'section', label: 'Section' },
  { key: 'own_students', label: 'Own Students' },
  { key: 'own_classes', label: 'Own Classes' },
  { key: 'own_subjects', label: 'Own Subjects' },
  { key: 'own_department', label: 'Own Department' },
];

// Helper to generate full permission set for executive roles
function createAllPermissions(scope: PermissionScope = 'all_school'): PermissionRule[] {
  const rules: PermissionRule[] = [];
  PERMISSION_GROUPS_CATALOG.forEach((group) => {
    group.actions.forEach((action) => {
      rules.push({
        id: `perm_${group.key}_${action}_${scope}`,
        module: group.key,
        resource: group.key,
        action,
        scope,
      });
    });
  });
  return rules;
}

function createSelectivePermissions(
  spec: { group: PermissionResourceGroup; actions: PermissionAction[]; scope?: PermissionScope }[]
): PermissionRule[] {
  const rules: PermissionRule[] = [];
  spec.forEach(({ group, actions, scope }) => {
    const meta = PERMISSION_GROUPS_CATALOG.find((g) => g.key === group);
    const chosenScope = scope || meta?.defaultScope || 'campus';
    actions.forEach((act) => {
      rules.push({
        id: `perm_${group}_${act}_${chosenScope}`,
        module: group,
        resource: group,
        action: act,
        scope: chosenScope,
      });
    });
  });
  return rules;
}

export const INITIAL_BUILTIN_ROLES: RoleDefinition[] = [
  {
    id: 'role_school_admin',
    code: 'school_admin',
    name: 'School Admin',
    description: 'Full institutional administrative access across school campus operations and configurations',
    category: 'Executive',
    isSystem: true,
    userCount: 4,
    color: '#059669',
    badgeVariant: 'emerald',
    allowedDashboards: ['school_admin', 'academic', 'operations', 'financial'],
    permissions: createAllPermissions('campus'),
  },
  {
    id: 'role_principal',
    code: 'principal',
    name: 'Principal',
    description: 'Executive academic leader with full curriculum, staff oversight, and institutional approval authority',
    category: 'Executive',
    isSystem: true,
    userCount: 2,
    color: '#2563eb',
    badgeVariant: 'blue',
    allowedDashboards: ['principal', 'academic', 'reports'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'create', 'edit', 'export', 'manage'] },
      { group: 'teachers', actions: ['view', 'create', 'edit', 'assign', 'manage'] },
      { group: 'parents', actions: ['view', 'export', 'manage'] },
      { group: 'classes', actions: ['view', 'create', 'edit', 'assign', 'manage'] },
      { group: 'subjects', actions: ['view', 'create', 'edit', 'assign', 'manage'] },
      { group: 'attendance', actions: ['view', 'approve', 'lock', 'unlock', 'export', 'manage'] },
      { group: 'homework', actions: ['view', 'approve', 'manage'] },
      { group: 'exams', actions: ['view', 'create', 'edit', 'publish', 'lock', 'unlock', 'manage'] },
      { group: 'results', actions: ['view', 'approve', 'publish', 'lock', 'export', 'manage'] },
      { group: 'fees', actions: ['view', 'approve', 'export'] },
      { group: 'finance', actions: ['view', 'approve', 'export'] },
      { group: 'timetable', actions: ['view', 'create', 'edit', 'publish', 'assign', 'manage'] },
      { group: 'notices', actions: ['view', 'create', 'edit', 'publish', 'manage'] },
      { group: 'communication', actions: ['view', 'create', 'publish', 'manage'] },
      { group: 'library', actions: ['view', 'manage'] },
      { group: 'transport', actions: ['view', 'manage'] },
      { group: 'hostel', actions: ['view', 'manage'] },
      { group: 'hr', actions: ['view', 'approve', 'manage'] },
      { group: 'reports', actions: ['view', 'export', 'manage'] },
      { group: 'ai', actions: ['view', 'create', 'manage'] },
      { group: 'settings', actions: ['view', 'edit'] },
    ]),
  },
  {
    id: 'role_vice_principal',
    code: 'vice_principal',
    name: 'Vice Principal',
    description: 'Assists principal in academic administration, daily operations, and faculty scheduling',
    category: 'Executive',
    isSystem: true,
    userCount: 2,
    color: '#3b82f6',
    badgeVariant: 'blue',
    allowedDashboards: ['principal', 'academic'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'edit', 'export'] },
      { group: 'teachers', actions: ['view', 'assign'] },
      { group: 'classes', actions: ['view', 'assign'] },
      { group: 'subjects', actions: ['view', 'assign'] },
      { group: 'attendance', actions: ['view', 'approve', 'lock', 'export'] },
      { group: 'exams', actions: ['view', 'create', 'edit', 'publish'] },
      { group: 'results', actions: ['view', 'approve', 'publish', 'export'] },
      { group: 'timetable', actions: ['view', 'create', 'edit', 'publish', 'assign'] },
      { group: 'notices', actions: ['view', 'create', 'edit', 'publish'] },
      { group: 'communication', actions: ['view', 'create', 'publish'] },
      { group: 'reports', actions: ['view', 'export'] },
      { group: 'ai', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_academic_coordinator',
    code: 'academic_coordinator',
    name: 'Academic Coordinator',
    description: 'Oversees subject departments, lesson plan alignments, and instructional quality',
    category: 'Academic',
    isSystem: true,
    userCount: 5,
    color: '#0d9488',
    badgeVariant: 'teal',
    allowedDashboards: ['academic'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'export'] },
      { group: 'teachers', actions: ['view', 'assign'] },
      { group: 'classes', actions: ['view'] },
      { group: 'subjects', actions: ['view', 'create', 'edit', 'manage'] },
      { group: 'attendance', actions: ['view', 'export'] },
      { group: 'homework', actions: ['view', 'approve'] },
      { group: 'exams', actions: ['view', 'create', 'edit'] },
      { group: 'results', actions: ['view', 'approve', 'export'] },
      { group: 'timetable', actions: ['view', 'edit'] },
      { group: 'reports', actions: ['view', 'export'] },
      { group: 'ai', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_exam_controller',
    code: 'exam_controller',
    name: 'Exam Controller',
    description: 'Manages examination logistics, test paper security, seating rosters, and gradebook seals',
    category: 'Academic',
    isSystem: true,
    userCount: 3,
    color: '#6366f1',
    badgeVariant: 'indigo',
    allowedDashboards: ['examinations'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'export'] },
      { group: 'classes', actions: ['view'] },
      { group: 'subjects', actions: ['view'] },
      { group: 'exams', actions: ['view', 'create', 'edit', 'delete', 'publish', 'lock', 'unlock', 'manage'] },
      { group: 'results', actions: ['view', 'create', 'edit', 'approve', 'publish', 'lock', 'unlock', 'export', 'manage'] },
      { group: 'reports', actions: ['view', 'export'] },
      { group: 'ai', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_admission_officer',
    code: 'admission_officer',
    name: 'Admission Officer',
    description: 'Processes new student inquiries, entrance assessments, registrations, and onboarding files',
    category: 'Administrative',
    isSystem: true,
    userCount: 4,
    color: '#0284c7',
    badgeVariant: 'blue',
    allowedDashboards: ['admissions'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'create', 'edit', 'export', 'import', 'manage'] },
      { group: 'parents', actions: ['view', 'create', 'edit', 'export', 'manage'] },
      { group: 'classes', actions: ['view'] },
      { group: 'fees', actions: ['view', 'create'] },
      { group: 'reports', actions: ['view', 'export'] },
    ]),
  },
  {
    id: 'role_teacher',
    code: 'teacher',
    name: 'Teacher',
    description: 'Classroom instructor with access scoped strictly to assigned subjects, sections, and homerooms',
    category: 'Academic',
    isSystem: true,
    userCount: 88,
    color: '#10b981',
    badgeVariant: 'emerald',
    allowedDashboards: ['teacher', 'classroom'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'export'], scope: 'own_classes' },
      { group: 'parents', actions: ['view'], scope: 'own_classes' },
      { group: 'classes', actions: ['view'], scope: 'own_classes' },
      { group: 'subjects', actions: ['view'], scope: 'own_subjects' },
      { group: 'attendance', actions: ['view', 'create', 'edit'], scope: 'own_classes' },
      { group: 'homework', actions: ['view', 'create', 'edit', 'delete', 'publish'], scope: 'own_classes' },
      { group: 'exams', actions: ['view'], scope: 'own_subjects' },
      { group: 'results', actions: ['view', 'create', 'edit'], scope: 'own_subjects' },
      { group: 'timetable', actions: ['view'], scope: 'own_classes' },
      { group: 'notices', actions: ['view'] },
      { group: 'communication', actions: ['view', 'create'], scope: 'own_classes' },
      { group: 'library', actions: ['view'] },
      { group: 'reports', actions: ['view'], scope: 'own_classes' },
      { group: 'ai', actions: ['view', 'create'], scope: 'own_classes' },
    ]),
  },
  {
    id: 'role_accountant',
    code: 'accountant',
    name: 'Accountant',
    description: 'Manages student fee ledgers, fee collection receipts, outstanding arrears, and banking',
    category: 'Administrative',
    isSystem: true,
    userCount: 6,
    color: '#d97706',
    badgeVariant: 'amber',
    allowedDashboards: ['fees_finance'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'] },
      { group: 'parents', actions: ['view'] },
      { group: 'fees', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'] },
      { group: 'finance', actions: ['view', 'create', 'edit', 'approve', 'export', 'manage'] },
      { group: 'reports', actions: ['view', 'export'] },
    ]),
  },
  {
    id: 'role_hr_manager',
    code: 'hr_manager',
    name: 'HR Manager',
    description: 'Handles staff recruitment, employee contracts, leave requests, and monthly payroll processing',
    category: 'Administrative',
    isSystem: true,
    userCount: 3,
    color: '#7c3aed',
    badgeVariant: 'purple',
    allowedDashboards: ['hr_payroll'],
    permissions: createSelectivePermissions([
      { group: 'teachers', actions: ['view', 'create', 'edit', 'export', 'manage'] },
      { group: 'hr', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'] },
      { group: 'notices', actions: ['view', 'create', 'publish'] },
      { group: 'reports', actions: ['view', 'export'] },
    ]),
  },
  {
    id: 'role_receptionist',
    code: 'receptionist',
    name: 'Receptionist',
    description: 'Front desk visitor logs, student check-ins, incoming phone inquiries, and appointments',
    category: 'Administrative',
    isSystem: true,
    userCount: 4,
    color: '#64748b',
    badgeVariant: 'slate',
    allowedDashboards: ['reception'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'] },
      { group: 'parents', actions: ['view'] },
      { group: 'teachers', actions: ['view'] },
      { group: 'attendance', actions: ['view', 'edit'] },
      { group: 'notices', actions: ['view'] },
      { group: 'communication', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_counselor',
    code: 'counselor',
    name: 'Counselor',
    description: 'Provides student psychological guidance, wellness check-ins, and confidential behavioral notes',
    category: 'Specialist',
    isSystem: true,
    userCount: 2,
    color: '#06b6d4',
    badgeVariant: 'teal',
    allowedDashboards: ['counseling'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'edit'] },
      { group: 'parents', actions: ['view'] },
      { group: 'attendance', actions: ['view'] },
      { group: 'results', actions: ['view'] },
      { group: 'communication', actions: ['view', 'create'] },
      { group: 'reports', actions: ['view'] },
    ]),
  },
  {
    id: 'role_medical_staff',
    code: 'medical_staff',
    name: 'Medical Staff',
    description: 'Campus infirmary records, student allergies, vaccination files, and clinic visits',
    category: 'Specialist',
    isSystem: true,
    userCount: 2,
    color: '#e11d48',
    badgeVariant: 'rose',
    allowedDashboards: ['infirmary'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'edit'] },
      { group: 'parents', actions: ['view'] },
      { group: 'attendance', actions: ['view', 'edit'] },
      { group: 'communication', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_librarian',
    code: 'librarian',
    name: 'Librarian',
    description: 'Manages physical library catalog, book loans, digital textbooks, and late book return fees',
    category: 'Operations',
    isSystem: true,
    userCount: 3,
    color: '#8b5cf6',
    badgeVariant: 'purple',
    allowedDashboards: ['library'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'] },
      { group: 'teachers', actions: ['view'] },
      { group: 'library', actions: ['view', 'create', 'edit', 'delete', 'export', 'import', 'manage'] },
      { group: 'fees', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_transport_manager',
    code: 'transport_manager',
    name: 'Transport Manager',
    description: 'Oversees school bus fleet, student bus routes, stop manifests, driver rosters, and GPS tracking',
    category: 'Operations',
    isSystem: true,
    userCount: 2,
    color: '#f59e0b',
    badgeVariant: 'amber',
    allowedDashboards: ['transport'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'] },
      { group: 'transport', actions: ['view', 'create', 'edit', 'delete', 'assign', 'export', 'manage'] },
      { group: 'communication', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_hostel_warden',
    code: 'hostel_warden',
    name: 'Hostel Warden',
    description: 'Supervises residential student dormitories, room assignments, evening curfew, and meal schedules',
    category: 'Operations',
    isSystem: true,
    userCount: 2,
    color: '#b45309',
    badgeVariant: 'amber',
    allowedDashboards: ['hostel'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'] },
      { group: 'hostel', actions: ['view', 'create', 'edit', 'delete', 'assign', 'manage'] },
      { group: 'attendance', actions: ['view', 'create', 'edit'] },
      { group: 'communication', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_sports_coach',
    code: 'sports_coach',
    name: 'Sports Coach',
    description: 'Organizes athletic teams, training schedules, tournament matches, and sports equipment inventory',
    category: 'Specialist',
    isSystem: true,
    userCount: 4,
    color: '#16a34a',
    badgeVariant: 'emerald',
    allowedDashboards: ['sports'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'] },
      { group: 'attendance', actions: ['view', 'create'] },
      { group: 'timetable', actions: ['view'] },
      { group: 'communication', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_cafeteria_staff',
    code: 'cafeteria_staff',
    name: 'Cafeteria Staff',
    description: 'Manages cafeteria meal plans, daily nutrition menus, and student POS debit cards',
    category: 'Operations',
    isSystem: true,
    userCount: 5,
    color: '#ea580c',
    badgeVariant: 'amber',
    allowedDashboards: ['cafeteria'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'] },
      { group: 'fees', actions: ['view', 'create'] },
    ]),
  },
  {
    id: 'role_discipline_coordinator',
    code: 'discipline_coordinator',
    name: 'Discipline Coordinator',
    description: 'Maintains student behavioral records, incident logs, detentions, and commendations',
    category: 'Specialist',
    isSystem: true,
    userCount: 2,
    color: '#dc2626',
    badgeVariant: 'rose',
    allowedDashboards: ['discipline'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view', 'edit'] },
      { group: 'parents', actions: ['view'] },
      { group: 'attendance', actions: ['view'] },
      { group: 'communication', actions: ['view', 'create'] },
      { group: 'reports', actions: ['view', 'export'] },
    ]),
  },
  {
    id: 'role_maintenance_staff',
    code: 'maintenance_staff',
    name: 'Maintenance Staff',
    description: 'Tracks facilities work orders, classroom repairs, energy utilities, and preventive maintenance',
    category: 'Operations',
    isSystem: true,
    userCount: 6,
    color: '#475569',
    badgeVariant: 'slate',
    allowedDashboards: ['facilities'],
    permissions: createSelectivePermissions([
      { group: 'settings', actions: ['view'] },
      { group: 'notices', actions: ['view'] },
    ]),
  },
  {
    id: 'role_parent',
    code: 'parent',
    name: 'Parent',
    description: 'Guardian portal access strictly scoped to their own verified enrolled children',
    category: 'Stakeholder',
    isSystem: true,
    userCount: 1420,
    color: '#4f46e5',
    badgeVariant: 'indigo',
    allowedDashboards: ['parent_portal'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'], scope: 'own_students' },
      { group: 'attendance', actions: ['view'], scope: 'own_students' },
      { group: 'homework', actions: ['view'], scope: 'own_students' },
      { group: 'exams', actions: ['view'], scope: 'own_students' },
      { group: 'results', actions: ['view'], scope: 'own_students' },
      { group: 'fees', actions: ['view'], scope: 'own_students' },
      { group: 'timetable', actions: ['view'], scope: 'own_students' },
      { group: 'notices', actions: ['view'] },
      { group: 'communication', actions: ['view', 'create'], scope: 'own_students' },
      { group: 'transport', actions: ['view'], scope: 'own_students' },
    ]),
  },
  {
    id: 'role_student',
    code: 'student',
    name: 'Student',
    description: 'Student portal access strictly scoped to self enrollment, homework, grades, and schedule',
    category: 'Stakeholder',
    isSystem: true,
    userCount: 1840,
    color: '#0891b2',
    badgeVariant: 'teal',
    allowedDashboards: ['student_portal'],
    permissions: createSelectivePermissions([
      { group: 'students', actions: ['view'], scope: 'own_students' },
      { group: 'attendance', actions: ['view'], scope: 'own_students' },
      { group: 'homework', actions: ['view', 'create'], scope: 'own_students' },
      { group: 'exams', actions: ['view'], scope: 'own_students' },
      { group: 'results', actions: ['view'], scope: 'own_students' },
      { group: 'timetable', actions: ['view'], scope: 'own_students' },
      { group: 'notices', actions: ['view'] },
      { group: 'library', actions: ['view'] },
      { group: 'ai', actions: ['view', 'create'], scope: 'own_students' },
    ]),
  },
];

class RolePermissionService {
  private roles: RoleDefinition[] = [...INITIAL_BUILTIN_ROLES];
  private listeners: Array<() => void> = [];

  public getAllRoles(): RoleDefinition[] {
    return this.roles;
  }

  public getRoleById(roleId: string): RoleDefinition | undefined {
    return this.roles.find((r) => r.id === roleId);
  }

  public getRoleByCode(code: string): RoleDefinition | undefined {
    return this.roles.find((r) => r.code === code);
  }

  public createCustomRole(
    payload: {
      name: string;
      description: string;
      category?: RoleDefinition['category'];
      permissions?: PermissionRule[];
      color?: string;
    },
    actor?: UserSession | null
  ): RoleDefinition {
    const code = payload.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const newRole: RoleDefinition = {
      id: `role_custom_${Date.now().toString(36)}`,
      code,
      name: payload.name,
      description: payload.description,
      category: payload.category || 'Custom',
      isSystem: false,
      userCount: 0,
      color: payload.color || '#6366f1',
      badgeVariant: 'indigo',
      allowedDashboards: ['custom'],
      permissions: payload.permissions || createSelectivePermissions([{ group: 'students', actions: ['view'] }]),
    };

    this.roles.push(newRole);
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: actor.organizationId,
        campusId: actor.campusId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'PERMISSION_MODIFIED',
        entityType: 'Role',
        entityId: newRole.id,
        entityName: newRole.name,
        previousState: null,
        newState: newRole,
        changesSummary: `Created custom role "${newRole.name}" with ${newRole.permissions.length} permissions.`,
        status: 'SUCCESS',
      });
    }

    return newRole;
  }

  public cloneRole(sourceRoleId: string, newName: string, actor?: UserSession | null): RoleDefinition | undefined {
    const source = this.getRoleById(sourceRoleId);
    if (!source) return undefined;

    return this.createCustomRole(
      {
        name: newName,
        description: `Cloned from ${source.name}. ${source.description}`,
        category: 'Custom',
        permissions: JSON.parse(JSON.stringify(source.permissions)),
        color: source.color,
      },
      actor
    );
  }

  public updateRolePermissions(
    roleId: string,
    permissions: PermissionRule[],
    actor?: UserSession | null
  ): RoleDefinition | undefined {
    const role = this.getRoleById(roleId);
    if (!role) return undefined;

    const previousState = { permissions: [...role.permissions] };
    role.permissions = permissions;
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: actor.organizationId,
        campusId: actor.campusId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'PERMISSION_MODIFIED',
        entityType: 'Role',
        entityId: role.id,
        entityName: role.name,
        previousState,
        newState: { permissions: role.permissions },
        changesSummary: `Updated permissions for role "${role.name}" (${permissions.length} active rules).`,
        status: 'SUCCESS',
      });
    }

    return role;
  }

  public updateRoleMeta(
    roleId: string,
    meta: { name?: string; description?: string; color?: string },
    actor?: UserSession | null
  ): RoleDefinition | undefined {
    const role = this.getRoleById(roleId);
    if (!role) return undefined;

    if (meta.name) role.name = meta.name;
    if (meta.description) role.description = meta.description;
    if (meta.color) role.color = meta.color;

    this.notify();
    return role;
  }

  public deleteCustomRole(roleId: string, actor?: UserSession | null): boolean {
    const index = this.roles.findIndex((r) => r.id === roleId && !r.isSystem);
    if (index === -1) return false;

    const [deleted] = this.roles.splice(index, 1);
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: actor.organizationId,
        campusId: actor.campusId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'PERMISSION_MODIFIED',
        entityType: 'Role',
        entityId: deleted.id,
        entityName: deleted.name,
        previousState: deleted,
        newState: null,
        changesSummary: `Deleted custom role "${deleted.name}".`,
        status: 'SUCCESS',
      });
    }

    return true;
  }

  /**
   * Evaluates if a given session is authorized to perform an action on a resource group with target scope context
   */
  public hasPermission(
    session: UserSession | null,
    resourceGroup: PermissionResourceGroup,
    action: PermissionAction,
    context?: {
      targetCampusId?: string;
      targetGradeId?: string;
      targetClassId?: string;
      targetSectionId?: string;
      targetStudentId?: string;
      targetSubjectId?: string;
      targetDepartment?: string;
    }
  ): boolean {
    if (!session) return false;

    // Organization boundary check
    if (session.activeRole !== 'super_admin' && (context as any)?.targetOrganizationId) {
      if ((context as any).targetOrganizationId !== session.organizationId) {
        return false;
      }
    }

    // Super Admin has universal access
    if (session.activeRole === 'super_admin') return true;

    // School Admin has full access to their institution/campus
    if (session.activeRole === 'school_admin') {
      if (context?.targetCampusId && context.targetCampusId !== session.campusId) {
        return false;
      }
      return true;
    }

    // Look up effective role rules
    const roleDef = this.getRoleByCode(session.activeRole) || (session.customRoleId ? this.getRoleById(session.customRoleId) : undefined);
    const rules = roleDef?.permissions || session.permissions || [];

    // Find rule matching the module & action
    const matchingRule = rules.find(
      (r) =>
        (r.module === resourceGroup || (r.module as string) === '*') &&
        (r.action === action || (r.action as string) === 'manage' || (r.action as string) === '*')
    );

    if (!matchingRule) return false;

    // Evaluate Scope Constraints
    switch (matchingRule.scope) {
      case 'all_school':
        return true;

      case 'campus':
        if (!context?.targetCampusId) return true;
        return context.targetCampusId === session.campusId;

      case 'grade':
        if (!context?.targetGradeId) return true;
        return (session.assignedGrades || []).includes(context.targetGradeId);

      case 'class':
      case 'section':
      case 'own_classes':
        if (!context?.targetClassId && !context?.targetSectionId) return true;
        const matchesClass = context?.targetClassId && (session.assignedClasses || []).some((c) => c.includes(context.targetClassId!));
        const matchesSection = context?.targetSectionId && (session.assignedClasses || []).some((c) => c.includes(context.targetSectionId!));
        return Boolean(matchesClass || matchesSection);

      case 'own_students':
        if (!context?.targetStudentId) return true;
        // If parent, check linkedStudentIds
        if (session.activeRole === 'parent') {
          return (session.linkedStudentIds || []).includes(context.targetStudentId);
        }
        // If student, check own userId/studentId
        if (session.activeRole === 'student') {
          const studentIdentifier = (session as any).studentId || session.userId;
          return studentIdentifier === context.targetStudentId;
        }
        return true;

      case 'own_subjects':
        if (!context?.targetSubjectId) return true;
        return (session.assignedSubjects || []).some((s) => s.toLowerCase().includes(context.targetSubjectId!.toLowerCase()));

      case 'own_department':
        if (!context?.targetDepartment) return true;
        return session.assignedDepartment === context.targetDepartment;

      case 'self_only':
        if (!context?.targetStudentId) return true;
        return session.userId === context.targetStudentId;

      default:
        return true;
    }
  }

  /**
   * Throws an error or returns false if unauthorized
   */
  public assertPermission(
    session: UserSession | null,
    resourceGroup: PermissionResourceGroup,
    action: PermissionAction,
    context?: {
      targetCampusId?: string;
      targetGradeId?: string;
      targetClassId?: string;
      targetSectionId?: string;
      targetStudentId?: string;
      targetSubjectId?: string;
      targetDepartment?: string;
    }
  ): boolean {
    const granted = this.hasPermission(session, resourceGroup, action, context);
    if (!granted) {
      const errorMsg = `Access Denied: ${session?.fullName || 'User'} (${session?.activeRole}) lacks "${action}" permission on "${resourceGroup}".`;
      console.warn(`[Security Authorization Guard] ${errorMsg}`);
      return false;
    }
    return true;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const rolePermissionService = new RolePermissionService();

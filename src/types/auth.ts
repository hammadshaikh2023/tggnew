/**
 * The Great Garden School OS - Authentication & Advanced RBAC Types
 * Supports 22 enterprise standard built-in roles + custom roles with fine-grained scoping and actions.
 */

export type RoleType =
  | 'super_admin'
  | 'school_admin'
  | 'principal'
  | 'vice_principal'
  | 'academic_coordinator'
  | 'exam_controller'
  | 'admission_officer'
  | 'teacher'
  | 'accountant'
  | 'hr_manager'
  | 'hr_payroll_officer'
  | 'receptionist'
  | 'counselor'
  | 'medical_nurse'
  | 'medical_staff'
  | 'librarian'
  | 'transport_manager'
  | 'hostel_warden'
  | 'sports_coach'
  | 'cafeteria_staff'
  | 'discipline_coordinator'
  | 'maintenance_staff'
  | 'parent'
  | 'student'
  | 'custom';

export type PermissionResourceGroup =
  | 'students'
  | 'teachers'
  | 'parents'
  | 'classes'
  | 'subjects'
  | 'attendance'
  | 'homework'
  | 'exams'
  | 'results'
  | 'fees'
  | 'finance'
  | 'timetable'
  | 'notices'
  | 'communication'
  | 'library'
  | 'transport'
  | 'hostel'
  | 'hr'
  | 'reports'
  | 'ai'
  | 'settings'
  | 'operations'
  | 'procurement'
  | 'maintenance'
  | 'fixed_assets'
  | 'front_office'
  | 'safety'
  | 'it_service_desk'
  | 'lms'
  | 'canteen'
  | 'school_store'
  | 'store';

export type PermissionModule = PermissionResourceGroup | 'academics' | 'admissions' | 'examinations' | 'fees_finance' | 'hr_payroll' | 'audit_logs' | 'system_settings' | 'ai_assistant' | 'medical' | 'health' | 'cafeteria' | 'canteen' | 'discipline' | 'student_services' | 'safeguarding' | 'sports' | 'maintenance' | 'operations' | 'procurement' | 'fixed_assets' | 'front_office' | 'safety' | 'it_service_desk' | 'lms' | 'school_store' | 'store';

export type PermissionAction =
  | '*'
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'archive'
  | 'restore'
  | 'approve'
  | 'reject'
  | 'apply'
  | 'submit'
  | 'open'
  | 'export'
  | 'import'
  | 'publish'
  | 'assign'
  | 'transfer'
  | 'lock'
  | 'unlock'
  | 'manage'
  | 'mark'
  | 'refund'
  | 'record_payment'
  | 'configure'
  | 'activate'
  | 'suspend'
  | 'close'
  | 'resolve'
  | 'escalate'
  | 'analyze'
  | 'preview'
  | 'execute'
  | 'override'
  | 'adjust'
  | 'deduct'
  | 'review'
  | 'unlock_override'
  | 'send'
  | 'use'
  | 'cache_roster'
  | 'clear_cache'
  | 'retry'
  | 'conflicts_view'
  | 'conflicts_resolve'
  | 'schedule'
  | 'cancel'
  | 'duplicate'
  | 'resolve'
  | 'admin'
  | 'calculate'
  | 'recalculate'
  | 'withdraw'
  | 'generate'
  | 'print'
  | 'reprint'
  | 'download'
  | 'reconcile'
  | 'reverse'
  | 'allocate'
  | 'hold'
  | 'release'
  | 'complete'
  | 'monitor'
  | 'check_in'
  | 'check_out'
  | 'issue_pass'
  | 'revoke_pass'
  | 'authorize_pickup'
  | 'release_student'
  | 'manage_appointments'
  | 'deactivate'
  | 'start'
  | 'pause'
  | 'broadcast'
  | 'triage'
  | 'reopen'
  | 'unpublish'
  | 'enroll'
  | 'moderate';

export type PermissionScope =
  | 'all_school'
  | 'campus'
  | 'grade'
  | 'class'
  | 'section'
  | 'own_students'
  | 'own_classes'
  | 'own_subjects'
  | 'own_department'
  | 'self_only';

export interface PermissionRule {
  id: string;
  module: PermissionResourceGroup | PermissionModule;
  resource: string;
  action: PermissionAction;
  scope: PermissionScope;
  conditions?: Record<string, unknown>;
}

export type UserPermissionRule = PermissionRule;

export interface RoleDefinition {
  id: string;
  code: RoleType | string;
  name: string;
  description: string;
  category: 'Executive' | 'Academic' | 'Administrative' | 'Operations' | 'Specialist' | 'Stakeholder' | 'Custom';
  isSystem: boolean;
  userCount?: number;
  permissions: PermissionRule[];
  allowedDashboards: string[];
  color: string;
  badgeVariant: 'emerald' | 'blue' | 'indigo' | 'amber' | 'purple' | 'rose' | 'teal' | 'slate';
}

export interface UserSession {
  userId: string;
  id?: string; // convenience alias for userId
  email: string;
  fullName: string;
  name?: string; // convenience alias for fullName
  avatarUrl?: string;
  phone?: string;
  organizationId: string;
  organizationName: string;
  campusId: string;
  campusName: string;
  availableCampuses?: { id: string; name: string; code: string }[];
  primaryRole: RoleType;
  activeRole: RoleType;
  role?: RoleType; // convenience alias for activeRole
  availableRoles?: RoleType[];
  customRoleId?: string;
  customRoleName?: string;
  assignedGrades?: string[];
  assignedClasses?: string[];
  assignedSubjects?: string[];
  assignedDepartment?: string;
  linkedStudentIds?: string[]; // for parents
  studentId?: string; // for students
  permissions: PermissionRule[];
  token: string;
  refreshToken?: string;
  expiresAt: string;
  twoFactorEnabled?: boolean;
  isTwoFactorVerified?: boolean;
  deviceInfo?: {
    deviceId: string;
    browser: string;
    os: string;
    ip: string;
    lastActive: string;
  };
}

export interface NavigationItem {
  id: string;
  title: string;
  icon: string;
  href: string;
  badge?: string;
  requiredModule?: PermissionModule | PermissionResourceGroup;
  requiredAction?: PermissionAction;
  requiredScope?: PermissionScope;
}

export interface NavigationSection {
  title: string;
  items: NavigationItem[];
}

export interface AuthResponse {
  success: boolean;
  user?: UserSession;
  requiresTwoFactor?: boolean;
  twoFactorToken?: string;
  error?: string;
  message?: string;
}

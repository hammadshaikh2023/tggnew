/**
 * The Great Garden School OS - Reusable Authorization Engine
 * Enforces Module -> Resource -> Action -> Scope permissions across both Server & Client.
 */

import { PermissionAction, PermissionModule, PermissionScope, RoleType, UserSession } from '../../types/auth';
import { SYSTEM_ROLES } from '../../config/roles.config';
import { getDefaultRolePermissions } from '../../config/permissions.config';

export interface AuthorizationContext {
  targetOrganizationId?: string;
  allowCrossOrg?: boolean;
  targetCampusId?: string;
  targetGradeId?: string;
  targetClassId?: string;
  targetSectionId?: string;
  targetSubjectId?: string;
  targetDepartment?: string;
  targetStudentId?: string;
  targetUserId?: string;
}

/**
 * Universal Permission Check: can(user, module, action, [scope], [context])
 * Enforces server-side tenant isolation, campus boundaries, role permissions, and guardian relationships.
 */
export function can(
  user: UserSession | null | undefined,
  module: PermissionModule | string,
  action: PermissionAction | string,
  requiredScope?: PermissionScope,
  context?: AuthorizationContext
): boolean {
  if (!user) return false;

  // Strict Tenant Organization Boundary Check
  if (context?.targetOrganizationId && context.targetOrganizationId !== user.organizationId) {
    // Cross-organization access is strictly forbidden for normal roles
    if (user.primaryRole !== 'super_admin' && user.activeRole !== 'super_admin') {
      return false;
    }
    // Super Admin cross-organization access must be explicit and permission-gated
    if (!context.allowCrossOrg) {
      return false;
    }
  }

  // Super Admin has global root access within current tenant (or explicit cross-org)
  if (user.primaryRole === 'super_admin' || user.activeRole === 'super_admin') {
    return true;
  }

  // School Admin has full control within their assigned campus and organization
  if (user.activeRole === 'school_admin') {
    if (context?.targetCampusId && context.targetCampusId !== user.campusId) {
      return false;
    }
    // Can do all actions within campus except global super admin settings
    if (module === 'system_settings' && action === 'configure' && requiredScope === 'all_school') {
      return false;
    }
    return true;
  }

  // Retrieve user permissions
  const permissions = user.permissions && user.permissions.length > 0
    ? user.permissions
    : getDefaultRolePermissions(user.activeRole);

  // Check if any rule matches module and action
  const matchingRule = permissions.find((rule) => {
    const moduleMatch = rule.module === module || (rule.module as string) === '*';
    const actionMatch = rule.action === action || (rule.action as string) === '*';
    return moduleMatch && actionMatch;
  });

  if (!matchingRule) {
    return false;
  }

  // If no specific context or scope required, allow
  if (!requiredScope && !context) {
    return true;
  }

  // Validate Scope Bounds
  return hasScope(user, matchingRule.scope, context);
}

/**
 * Validates scope constraints against the user's assigned attributes
 */
export function hasScope(
  user: UserSession,
  ruleScope: PermissionScope,
  context?: AuthorizationContext
): boolean {
  if (user.activeRole === 'super_admin') return true;

  // 1. Campus Scope Check
  if (context?.targetCampusId && context.targetCampusId !== user.campusId) {
    if (ruleScope !== 'all_school') {
      return false;
    }
  }

  switch (ruleScope) {
    case 'all_school':
      return true;

    case 'campus':
      // Valid if user belongs to this campus
      return !context?.targetCampusId || context.targetCampusId === user.campusId;

    case 'own_classes':
      // Valid if target class is in user's assigned classes
      if (context?.targetClassId && user.assignedClasses) {
        return user.assignedClasses.some((c) => c.includes(context.targetClassId!) || context.targetClassId!.includes(c));
      }
      return true;

    case 'own_subjects':
      // Valid if target subject is in user's assigned subjects
      if (context?.targetSubjectId && user.assignedSubjects) {
        return user.assignedSubjects.some((s) => s.includes(context.targetSubjectId!) || context.targetSubjectId!.includes(s));
      }
      return true;

    case 'own_students':
      // Enforce verified guardian relationship: parent can only access their linked children
      if (user.activeRole === 'parent') {
        if (context?.targetStudentId) {
          return !!user.linkedStudentIds && user.linkedStudentIds.includes(context.targetStudentId);
        }
        return true;
      }
      // Student can only access their own student record
      if (user.activeRole === 'student') {
        if (context?.targetStudentId) {
          return context.targetStudentId === user.userId || context.targetStudentId === user.id;
        }
        return true;
      }
      // Teacher viewing assigned students
      if (user.activeRole === 'teacher' && context?.targetClassId && user.assignedClasses) {
        return user.assignedClasses.some((c) => c.includes(context.targetClassId!) || context.targetClassId!.includes(c));
      }
      return true;

    case 'self_only':
      if (context?.targetUserId) {
        return context.targetUserId === user.userId;
      }
      return true;

    default:
      return true;
  }
}

/**
 * Returns all permitted modules for a user session
 */
export function getPermittedModules(user: UserSession | null | undefined): PermissionModule[] {
  if (!user) return [];
  if (user.activeRole === 'super_admin') {
    return [
      'students',
      'academics',
      'admissions',
      'attendance',
      'examinations',
      'fees_finance',
      'hr_payroll',
      'timetable',
      'library',
      'transport',
      'hostel',
      'medical',
      'cafeteria',
      'discipline',
      'sports',
      'maintenance',
      'communication',
      'audit_logs',
      'system_settings',
      'ai_assistant',
    ];
  }

  const roleDef = SYSTEM_ROLES[user.activeRole];
  const permissions = user.permissions?.length ? user.permissions : getDefaultRolePermissions(user.activeRole);

  const modules = new Set<PermissionModule>();
  permissions.forEach((p) => {
    if (p.module !== ('*' as any)) {
      modules.add(p.module);
    }
  });

  return Array.from(modules);
}

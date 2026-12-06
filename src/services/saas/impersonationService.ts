/**
 * The Great Garden School OS - Super Admin Secure School Impersonation Service
 * Enables authorized Super Admins to audit/assist schools while preserving tamper-proof audit trails.
 */

import { ImpersonationSession } from '../../types/saas';
import { UserSession, RoleType } from '../../types/auth';
import { authService } from '../auth/authService';
import { auditService } from '../audit/auditService';
import { schoolService } from './schoolService';
import { campusService } from './campusService';
import { getDefaultRolePermissions } from '../../config/permissions.config';

const IMPERSONATION_STORAGE_KEY = 'tgg_impersonation_state_v1';

class ImpersonationService {
  private activeSession: ImpersonationSession | null = null;
  private savedSuperAdminSession: UserSession | null = null;
  private listeners: Array<(session: ImpersonationSession | null) => void> = [];

  constructor() {
    this.restore();
  }

  private restore() {
    try {
      const stored = localStorage.getItem(IMPERSONATION_STORAGE_KEY);
      if (stored) {
        this.activeSession = JSON.parse(stored);
      }
    } catch {
      this.activeSession = null;
    }
  }

  private persist() {
    if (this.activeSession) {
      localStorage.setItem(IMPERSONATION_STORAGE_KEY, JSON.stringify(this.activeSession));
    } else {
      localStorage.removeItem(IMPERSONATION_STORAGE_KEY);
    }
    this.notify();
  }

  private notify() {
    this.listeners.forEach((l) => l(this.activeSession));
  }

  public getSession(): ImpersonationSession | null {
    return this.activeSession;
  }

  public isImpersonating(): boolean {
    return !!this.activeSession?.isImpersonating;
  }

  /**
   * Start Impersonating a School Admin
   * Strictly logs an audit event and switches active context without exposing credentials.
   */
  public async startImpersonation(
    schoolId: string,
    reason: string,
    targetRole: RoleType = 'school_admin'
  ): Promise<{ success: boolean; error?: string }> {
    const currentSuperAdmin = authService.getSession();
    if (!currentSuperAdmin || currentSuperAdmin.activeRole !== 'super_admin') {
      return { success: false, error: 'Only Super Admins possess authorization to initiate school impersonation.' };
    }

    const school = schoolService.getById(schoolId);
    if (!school) {
      return { success: false, error: 'Target school not found.' };
    }

    const campuses = campusService.getBySchool(schoolId);
    const targetCampus = campuses[0] || {
      id: `campus_${school.code.toLowerCase()}_main`,
      name: `${school.name} (Main Campus)`,
      code: `${school.code}-MAIN`,
    };

    // 1. Record immutable audit log FIRST
    const auditEntry = auditService.log({
      organizationId: school.id,
      campusId: targetCampus.id,
      actorId: currentSuperAdmin.userId,
      actorName: currentSuperAdmin.fullName,
      actorEmail: currentSuperAdmin.email,
      actorRole: 'super_admin',
      action: 'SECURITY_POLICY_CHANGED' as any, // Impersonation security event
      entityType: 'UserSession',
      entityId: `impersonation_${school.id}`,
      entityName: `Impersonating Admin at ${school.name}`,
      previousState: { isImpersonating: false, activeRole: 'super_admin' },
      newState: { isImpersonating: true, targetSchool: school.name, targetRole, reason },
      changesSummary: `Super Admin ${currentSuperAdmin.fullName} initiated secure impersonation of ${school.name} as ${targetRole}. Reason: "${reason}".`,
      status: 'SUCCESS',
    });

    // 2. Save Super Admin original session for fast return
    this.savedSuperAdminSession = currentSuperAdmin;

    // 3. Create impersonated session state
    this.activeSession = {
      isImpersonating: true,
      originalAdminUserId: currentSuperAdmin.userId,
      originalAdminName: currentSuperAdmin.fullName,
      originalAdminEmail: currentSuperAdmin.email,
      targetSchoolId: school.id,
      targetSchoolName: school.name,
      targetCampusId: targetCampus.id,
      targetRole,
      impersonatedAt: new Date().toISOString(),
      reason,
      auditLogId: auditEntry.id,
    };

    this.persist();

    // 4. Update authService session to represent the School Admin context
    const impersonatedUserSession: UserSession = {
      userId: `imp_${currentSuperAdmin.userId}`,
      email: `${currentSuperAdmin.email} [via ${school.code}]`,
      fullName: `${currentSuperAdmin.fullName} (Super Admin Impersonation)`,
      avatarUrl: currentSuperAdmin.avatarUrl,
      organizationId: school.id,
      organizationName: school.name,
      campusId: targetCampus.id,
      campusName: targetCampus.name,
      availableCampuses: campuses.map((c) => ({ id: c.id, name: c.name, code: c.code })),
      primaryRole: 'super_admin',
      activeRole: targetRole,
      availableRoles: [targetRole, 'super_admin'],
      permissions: getDefaultRolePermissions(targetRole),
      token: `jwt_imp_${Date.now()}`,
      expiresAt: new Date(Date.now() + 2 * 3600 * 1000).toISOString(), // 2 hour max impersonation window
    };

    // Directly apply session to authService
    (authService as any).currentSession = impersonatedUserSession;
    (authService as any).persist();

    return { success: true };
  }

  /**
   * End Impersonation and restore Super Admin session
   */
  public stopImpersonation(): void {
    if (!this.activeSession) return;

    const schoolId = this.activeSession.targetSchoolId;
    const schoolName = this.activeSession.targetSchoolName;
    const adminName = this.activeSession.originalAdminName;

    // Log exit audit event
    auditService.log({
      organizationId: schoolId,
      actorId: this.activeSession.originalAdminUserId,
      actorName: adminName,
      actorEmail: this.activeSession.originalAdminEmail,
      actorRole: 'super_admin',
      action: 'SECURITY_POLICY_CHANGED' as any,
      entityType: 'UserSession',
      entityId: `impersonation_exit_${schoolId}`,
      entityName: `Exited Impersonation at ${schoolName}`,
      previousState: { isImpersonating: true },
      newState: { isImpersonating: false },
      changesSummary: `Super Admin ${adminName} terminated impersonation session for ${schoolName}.`,
      status: 'SUCCESS',
    });

    this.activeSession = null;
    this.persist();

    // Restore original Super Admin session
    authService.switchRole('super_admin');
    if (this.savedSuperAdminSession) {
      (authService as any).currentSession = this.savedSuperAdminSession;
      (authService as any).persist();
    }
  }

  public subscribe(listener: (session: ImpersonationSession | null) => void): () => void {
    this.listeners.push(listener);
    listener(this.activeSession);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }
}

export const impersonationService = new ImpersonationService();

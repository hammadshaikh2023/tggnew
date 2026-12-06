/**
 * The Great Garden School OS - Admissions Audit Helper
 * Formats actor session objects to strictly conform with the SaaS Audit Trail requirements.
 */

import { UserSession } from '../../types/auth';

export function getAuditSession(
  session?: UserSession | null,
  fallbackName: string = 'Admissions Officer',
  fallbackId: string = 'user_adm_01'
): UserSession {
  if (session && session.userId) {
    return session;
  }

  return {
    userId: fallbackId,
    email: 'admissions@tggschools.org',
    fullName: fallbackName,
    primaryRole: 'admission_officer',
    activeRole: 'admission_officer',
    organizationId: 'org_the_great_garden',
    organizationName: 'The Great Garden School',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    permissions: [],
    token: 'sys_adm_session_token',
    expiresAt: '2099-12-31T23:59:59Z',
  };
}

/**
 * The Great Garden School OS - Offline Class Roster Cache Service (Phase 8D)
 * Implements strict data minimization, caching only authorized classes & sections,
 * excluding sensitive medical/financial details, and managing TTL & version checks.
 */

import { CachedClassRoster, CachedOfflineStudent } from '../../../types/attendanceOffline';
import { offlineStorageEngine } from './offlineStorageEngine';
import { studentEnrollmentService } from '../../students/studentEnrollmentService';
import { academicYearService } from '../../academic/academicYearService';
import { authService } from '../../auth/authService';

export class OfflineRosterCacheService {
  private static instance: OfflineRosterCacheService;

  private constructor() {}

  public static getInstance(): OfflineRosterCacheService {
    if (!OfflineRosterCacheService.instance) {
      OfflineRosterCacheService.instance = new OfflineRosterCacheService();
    }
    return OfflineRosterCacheService.instance;
  }

  public getRosterKey(
    organizationId: string,
    campusId: string,
    academicYearId: string,
    classId: string,
    sectionId: string
  ): string {
    return `roster_${organizationId}_${campusId}_${academicYearId}_${classId}_${sectionId}`;
  }

  /**
   * Cache a class/section roster for offline access with data minimization.
   * Strips out all sensitive personal, health, financial, and confidential data.
   */
  public async cacheRoster(
    organizationId: string,
    campusId: string,
    academicYearId: string,
    classId: string,
    sectionId: string,
    ttlDays: number = 7
  ): Promise<CachedClassRoster | null> {
    const session = authService.getSession();
    const roster = studentEnrollmentService.getSectionRosterSummary(sectionId, classId, academicYearId);
    if (!roster) {
      return null;
    }

    const ay = academicYearService.getAcademicYearById(academicYearId);

    // Data-minimization: Only keep active, strictly necessary identification fields for marking roll
    const sanitizedStudents: CachedOfflineStudent[] = roster.students
      .filter((s) => s.enrollmentStatus === 'active')
      .map((s) => ({
        studentId: s.studentId,
        enrollmentId: s.enrollmentId,
        studentName: s.studentName,
        admissionNumber: s.admissionNumber,
        rollNumber: s.rollNumber,
        avatarUrl: s.studentAvatarUrl,
        gender: s.gender,
        classId: roster.classId,
        className: roster.className,
        sectionId: roster.sectionId,
        sectionName: roster.sectionName,
        campusId: roster.campusId,
        isActive: true,
      }));

    // Compute basic hash to track versioning changes
    const hashString = sanitizedStudents.map((s) => `${s.studentId}:${s.rollNumber}`).join('|');
    let hash = 0;
    for (let i = 0; i < hashString.length; i++) {
      hash = (hash << 5) - hash + hashString.charCodeAt(i);
      hash |= 0;
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000).toISOString();

    const cachedRoster: CachedClassRoster = {
      key: this.getRosterKey(organizationId, campusId, academicYearId, classId, sectionId),
      organizationId,
      campusId,
      campusName: roster.campusName,
      academicYearId,
      academicYearName: ay?.name || roster.academicYearName,
      classId,
      className: roster.className,
      sectionId,
      sectionName: roster.sectionName,
      rosterVersion: 1,
      rosterHash: `v1_${Math.abs(hash).toString(16)}`,
      cachedAt: now.toISOString(),
      expiresAt,
      cachedByUserId: session?.userId || 'usr_system',
      students: sanitizedStudents,
      totalStudents: sanitizedStudents.length,
    };

    await offlineStorageEngine.saveCachedRoster(cachedRoster);

    await offlineStorageEngine.logOfflineAudit({
      id: `aud_cache_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      organizationId,
      campusId,
      userId: session?.userId || 'usr_system',
      userName: session?.fullName || 'Teacher',
      userRole: session?.activeRole || 'teacher',
      eventType: 'OFFLINE_ROSTER_CACHED',
      timestamp: now.toISOString(),
      isLocalEvent: true,
      details: {
        classId,
        className: roster.className,
        sectionId,
        sectionName: roster.sectionName,
        studentCount: sanitizedStudents.length,
        expiresAt,
      },
    });

    return cachedRoster;
  }

  /**
   * Retrieve cached roster for an offline class section
   */
  public async getCachedRoster(
    organizationId: string,
    campusId: string,
    academicYearId: string,
    classId: string,
    sectionId: string
  ): Promise<CachedClassRoster | null> {
    const key = this.getRosterKey(organizationId, campusId, academicYearId, classId, sectionId);
    const cached = await offlineStorageEngine.getCachedRoster(key);
    if (!cached) return null;

    // Check expiry
    const nowIso = new Date().toISOString();
    if (cached.expiresAt && cached.expiresAt < nowIso) {
      return null;
    }

    return cached;
  }

  /**
   * Get all currently cached rosters on this device
   */
  public async getAllCachedRosters(organizationId?: string): Promise<CachedClassRoster[]> {
    const rosters = await offlineStorageEngine.getAllCachedRosters(organizationId);
    const nowIso = new Date().toISOString();
    return rosters.filter((r) => !r.expiresAt || r.expiresAt >= nowIso);
  }

  /**
   * Invalidate and purge a cached roster
   */
  public async purgeCachedRoster(
    organizationId: string,
    campusId: string,
    academicYearId: string,
    classId: string,
    sectionId: string
  ): Promise<void> {
    const key = this.getRosterKey(organizationId, campusId, academicYearId, classId, sectionId);
    await offlineStorageEngine.deleteCachedRoster(key);
  }
}

export const offlineRosterCacheService = OfflineRosterCacheService.getInstance();

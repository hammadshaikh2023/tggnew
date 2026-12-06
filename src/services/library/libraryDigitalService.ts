/**
 * The Great Garden School OS - Digital Library & E-Resources Service (Phase 14C)
 * Institutional Digital Library Engine, E-Books, PDFs, Audio/Video Metadata,
 * Collections, Access Policies, Licensing Compliance, Reader Sessions,
 * Reading History, Bookmarks, Favorites, Personal Library, and Analytics.
 */

import { RoleType } from '../../types/auth';
import {
  LibraryDigitalResource,
  LibraryDigitalCollection,
  LibraryDigitalAsset,
  LibraryDigitalLicense,
  DigitalResourceAccessPolicy,
  LibraryDigitalSession,
  LibraryDigitalAccessEvent,
  LibraryReadingHistory,
  LibraryDigitalBookmark,
  LibraryDigitalFavorite,
  DigitalLibraryMetrics,
  LicenseHealthSummary,
  DigitalDataQualityIssue,
  SecureDownloadAuthorization,
  SecureViewAuthorization,
  DigitalResourceType,
  DigitalResourceStatus,
} from '../../types/digitalLibrary';
import {
  SEED_DIGITAL_RESOURCES,
  SEED_DIGITAL_COLLECTIONS,
  SEED_DIGITAL_ASSETS,
  SEED_DIGITAL_LICENSES,
  SEED_ACCESS_POLICIES,
  SEED_READING_HISTORIES,
  SEED_BOOKMARKS,
  SEED_FAVORITES,
  SEED_ACCESS_EVENTS,
} from '../../db/digitalLibrarySeeds';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';

class LibraryDigitalService {
  private resources: LibraryDigitalResource[] = JSON.parse(JSON.stringify(SEED_DIGITAL_RESOURCES));
  private collections: LibraryDigitalCollection[] = JSON.parse(JSON.stringify(SEED_DIGITAL_COLLECTIONS));
  private assets: LibraryDigitalAsset[] = JSON.parse(JSON.stringify(SEED_DIGITAL_ASSETS));
  private licenses: LibraryDigitalLicense[] = JSON.parse(JSON.stringify(SEED_DIGITAL_LICENSES));
  private policies: DigitalResourceAccessPolicy[] = JSON.parse(JSON.stringify(SEED_ACCESS_POLICIES));
  private sessions: LibraryDigitalSession[] = [];
  private readingHistories: LibraryReadingHistory[] = JSON.parse(JSON.stringify(SEED_READING_HISTORIES));
  private bookmarks: LibraryDigitalBookmark[] = JSON.parse(JSON.stringify(SEED_BOOKMARKS));
  private favorites: LibraryDigitalFavorite[] = JSON.parse(JSON.stringify(SEED_FAVORITES));
  private accessEvents: LibraryDigitalAccessEvent[] = JSON.parse(JSON.stringify(SEED_ACCESS_EVENTS));

  constructor() {
    this.rebindRelations();
  }

  private rebindRelations() {
    this.resources.forEach((res) => {
      res.license = this.licenses.find((l) => l.resourceId === res.id);
      res.accessPolicy = this.policies.find((p) => p.resourceId === res.id);
      res.primaryAsset = this.assets.find((a) => a.resourceId === res.id && a.status === 'ACTIVE');
    });
  }

  // ==========================================
  // DIGITAL RESOURCES CRUD & CATALOG
  // ==========================================

  public getAllLicenses(): LibraryDigitalLicense[] {
    return [...this.licenses];
  }

  public getDigitalAnalytics(): DigitalLibraryMetrics {
    return this.getMetrics();
  }

  public getResources(filters?: {
    query?: string;
    resourceType?: DigitalResourceType | 'ALL';
    categoryId?: string;
    subjectId?: string;
    collectionId?: string;
    status?: DigitalResourceStatus | 'ALL';
    grade?: string;
    language?: string;
    licenseType?: string;
    audience?: 'ALL' | 'STUDENTS' | 'TEACHERS' | 'STAFF';
    featuredOnly?: boolean;
    campusId?: string;
    organizationId?: string;
    userRole?: RoleType;
    userMemberType?: 'STUDENT' | 'TEACHER' | 'STAFF' | 'ADMIN' | 'PARENT';
  }): LibraryDigitalResource[] {
    let result = [...this.resources];

    if (filters?.organizationId) {
      result = result.filter((r) => r.organizationId === filters.organizationId);
    }

    if (filters?.query) {
      const q = filters.query.toLowerCase().trim();
      result = result.filter((r) =>
        r.title.toLowerCase().includes(q) ||
        (r.subtitle && r.subtitle.toLowerCase().includes(q)) ||
        r.author.toLowerCase().includes(q) ||
        (r.publisher && r.publisher.toLowerCase().includes(q)) ||
        (r.isbn && r.isbn.toLowerCase().includes(q)) ||
        r.tags.some((t) => t.toLowerCase().includes(q)) ||
        r.subjectNames.some((s) => s.toLowerCase().includes(q)) ||
        (r.categoryName && r.categoryName.toLowerCase().includes(q))
      );
    }

    if (filters?.resourceType && filters.resourceType !== 'ALL') {
      result = result.filter((r) => r.resourceType === filters.resourceType);
    }

    if (filters?.status && filters.status !== 'ALL') {
      result = result.filter((r) => r.status === filters.status);
    }

    if (filters?.categoryId && filters.categoryId !== 'ALL') {
      result = result.filter((r) => r.categoryId === filters.categoryId);
    }

    if (filters?.subjectId && filters.subjectId !== 'ALL') {
      result = result.filter((r) => r.subjectIds.includes(filters.subjectId!));
    }

    if (filters?.collectionId && filters.collectionId !== 'ALL') {
      result = result.filter((r) => r.collectionIds.includes(filters.collectionId!));
    }

    if (filters?.grade && filters.grade !== 'ALL') {
      result = result.filter((r) => r.targetGrades.includes(filters.grade!) || r.targetGrades.includes('All Grades'));
    }

    if (filters?.language && filters.language !== 'ALL') {
      result = result.filter((r) => r.language.toLowerCase() === filters.language!.toLowerCase());
    }

    if (filters?.licenseType && filters.licenseType !== 'ALL') {
      result = result.filter((r) => r.license?.licenseType === filters.licenseType);
    }

    if (filters?.featuredOnly) {
      result = result.filter((r) => r.isFeatured);
    }

    // Role-based visibility scoping: students and parents only see PUBLISHED items allowed by policy
    if (filters?.userMemberType === 'STUDENT' || filters?.userRole === 'student') {
      result = result.filter((r) => {
        if (r.status !== 'PUBLISHED') return false;
        if (!r.accessPolicy) return true;
        return r.accessPolicy.allowedMemberTypes.includes('STUDENT');
      });
    } else if (filters?.userMemberType === 'TEACHER' || filters?.userRole === 'teacher') {
      result = result.filter((r) => {
        if (r.status === 'DRAFT' || r.status === 'ARCHIVED') return false;
        if (!r.accessPolicy) return true;
        return r.accessPolicy.allowedMemberTypes.includes('TEACHER');
      });
    }

    return result;
  }

  public getAllResources(filters?: Parameters<typeof this.getResources>[0]): LibraryDigitalResource[] {
    return this.getResources(filters);
  }

  public getResourceById(id: string): LibraryDigitalResource | undefined {
    return this.resources.find((r) => r.id === id);
  }

  public createResource(
    payload: Partial<LibraryDigitalResource>,
    actor: { id: string; name: string; role: RoleType }
  ): LibraryDigitalResource {
    const newId = `dig_res_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const resource: LibraryDigitalResource = {
      id: newId,
      organizationId: payload.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      linkedBookId: payload.linkedBookId,
      title: payload.title || 'Untitled Digital Resource',
      subtitle: payload.subtitle,
      description: payload.description || '',
      author: payload.author || 'Unknown Author',
      publisher: payload.publisher,
      isbn: payload.isbn,
      edition: payload.edition,
      language: payload.language || 'English',
      publicationYear: payload.publicationYear || new Date().getFullYear(),
      resourceType: payload.resourceType || 'PDF',
      categoryId: payload.categoryId,
      categoryName: payload.categoryName,
      subjectIds: payload.subjectIds || [],
      subjectNames: payload.subjectNames || [],
      curriculumRelevance: payload.curriculumRelevance,
      readingLevel: payload.readingLevel,
      ageRange: payload.ageRange,
      targetGrades: payload.targetGrades || ['All Grades'],
      tags: payload.tags || [],
      coverUrl: payload.coverUrl || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
      durationSeconds: payload.durationSeconds,
      pageCount: payload.pageCount,
      externalUrl: payload.externalUrl,
      isFeatured: !!payload.isFeatured,
      status: 'DRAFT',
      moderationStatus: 'DRAFT',
      version: 'v1.0',
      collectionIds: payload.collectionIds || [],
      createdAt: now,
      updatedAt: now,
    };

    // Default license creation if provided
    if (payload.license) {
      const newLicense: LibraryDigitalLicense = {
        ...payload.license,
        id: `lic_${Date.now()}`,
        resourceId: newId,
        createdAt: now,
        updatedAt: now,
      };
      this.licenses.push(newLicense);
      resource.license = newLicense;
    } else {
      const defaultLicense: LibraryDigitalLicense = {
        id: `lic_${Date.now()}`,
        resourceId: newId,
        licenseType: 'INSTITUTION_OWNED',
        licensor: 'The Great Garden School',
        licenseReference: `TGG-INT-${new Date().getFullYear()}`,
        startDate: now,
        endDate: new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000).toISOString(),
        downloadPermission: true,
        printPermission: true,
        offlinePermission: true,
        createdAt: now,
        updatedAt: now,
      };
      this.licenses.push(defaultLicense);
      resource.license = defaultLicense;
    }

    // Default access policy
    const defaultPolicy: DigitalResourceAccessPolicy = {
      id: `pol_${Date.now()}`,
      resourceId: newId,
      allowedMemberTypes: ['STUDENT', 'TEACHER', 'STAFF', 'ADMIN'],
      allowedClasses: ['ALL'],
      allowedAcademicLevels: ['ALL'],
      allowedCampuses: ['ALL'],
      allowedBranches: ['ALL'],
      allowedRoles: ['student', 'teacher', 'school_admin', 'librarian'],
      downloadAllowed: resource.license.downloadPermission,
      printAllowed: resource.license.printPermission,
      sharingAllowed: false,
      offlineAllowed: resource.license.offlinePermission,
      createdAt: now,
      updatedAt: now,
    };
    this.policies.push(defaultPolicy);
    resource.accessPolicy = defaultPolicy;

    this.resources.unshift(resource);

    auditService.log({
      organizationId: resource.organizationId,
      campusId: resource.campusId,
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: `${actor.id}@school.internal`,
      actorRole: actor.role,
      action: 'LIBRARY_DIGITAL_RESOURCE_CREATED',
      entityType: 'LibraryDigitalResource',
      entityId: resource.id,
      entityName: resource.title,
      changesSummary: `Created digital resource "${resource.title}" (${resource.resourceType})`,
      status: 'SUCCESS',
    });

    return resource;
  }

  public updateResource(
    id: string,
    updates: Partial<LibraryDigitalResource>,
    actor: { id: string; name: string; role: RoleType }
  ): LibraryDigitalResource {
    const idx = this.resources.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Resource ${id} not found.`);

    const existing = this.resources[idx];
    const updated: LibraryDigitalResource = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.resources[idx] = updated;

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: `${actor.id}@school.internal`,
      actorRole: actor.role,
      action: 'LIBRARY_DIGITAL_RESOURCE_UPDATED',
      entityType: 'LibraryDigitalResource',
      entityId: updated.id,
      entityName: updated.title,
      changesSummary: `Updated digital resource metadata for "${updated.title}"`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public publishResource(
    id: string,
    actor: { id: string; name: string; role: RoleType }
  ): { success: boolean; error?: string; resource?: LibraryDigitalResource } {
    const resource = this.getResourceById(id);
    if (!resource) return { success: false, error: 'Resource not found' };

    // Validation checks before publishing
    const hasAsset = !!this.assets.find((a) => a.resourceId === id && a.status === 'ACTIVE');
    const isExternal = resource.resourceType === 'EXTERNAL_RESOURCE' && !!resource.externalUrl;
    if (!hasAsset && !isExternal) {
      return {
        success: false,
        error: 'Cannot publish resource: missing active digital file asset or valid external URL.',
      };
    }

    if (resource.license) {
      const now = new Date();
      const end = new Date(resource.license.endDate);
      if (end < now) {
        return {
          success: false,
          error: `Cannot publish resource: associated license (${resource.license.licenseReference}) expired on ${end.toLocaleDateString()}.`,
        };
      }
    }

    resource.status = 'PUBLISHED';
    resource.moderationStatus = 'APPROVED';
    resource.publishedAt = new Date().toISOString();
    resource.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: resource.organizationId,
      campusId: resource.campusId,
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: `${actor.id}@school.internal`,
      actorRole: actor.role,
      action: 'LIBRARY_DIGITAL_RESOURCE_PUBLISHED',
      entityType: 'LibraryDigitalResource',
      entityId: resource.id,
      entityName: resource.title,
      changesSummary: `Published digital resource "${resource.title}"`,
      status: 'SUCCESS',
    });

    notificationService.send({
      campusId: resource.campusId,
      title: 'New Digital Resource Available',
      message: `"${resource.title}" (${resource.resourceType}) is now published and accessible in the library.`,
      channels: ['in_app'],
      priority: 'normal',
      category: 'academic',
    });

    return { success: true, resource };
  }

  public withdrawResource(
    id: string,
    reason: string,
    actor: { id: string; name: string; role: RoleType }
  ): { success: boolean; error?: string; resource?: LibraryDigitalResource } {
    const resource = this.getResourceById(id);
    if (!resource) return { success: false, error: 'Resource not found' };

    resource.status = 'WITHDRAWN';
    resource.moderationStatus = 'WITHDRAWN';
    resource.withdrawalReason = reason;
    resource.withdrawnAt = new Date().toISOString();
    resource.withdrawnBy = actor.name;
    resource.updatedAt = new Date().toISOString();

    // Terminate any active sessions for this resource
    this.sessions
      .filter((s) => s.resourceId === id && s.status === 'ACTIVE')
      .forEach((s) => {
        s.status = 'TERMINATED';
      });

    auditService.log({
      organizationId: resource.organizationId,
      campusId: resource.campusId,
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: `${actor.id}@school.internal`,
      actorRole: actor.role,
      action: 'LIBRARY_DIGITAL_RESOURCE_WITHDRAWN',
      entityType: 'LibraryDigitalResource',
      entityId: resource.id,
      entityName: resource.title,
      changesSummary: `Withdrew digital resource "${resource.title}". Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return { success: true, resource };
  }

  public archiveResource(
    id: string,
    actor: { id: string; name: string; role: RoleType }
  ): { success: boolean; error?: string; resource?: LibraryDigitalResource } {
    const resource = this.getResourceById(id);
    if (!resource) return { success: false, error: 'Resource not found' };

    resource.status = 'ARCHIVED';
    resource.updatedAt = new Date().toISOString();

    return { success: true, resource };
  }

  public deleteResource(
    id: string,
    actor: { id: string; name: string; role: RoleType }
  ): boolean {
    const idx = this.resources.findIndex((r) => r.id === id);
    if (idx === -1) return false;

    const resource = this.resources[idx];
    this.resources.splice(idx, 1);

    // Clean relations
    this.assets = this.assets.filter((a) => a.resourceId !== id);
    this.licenses = this.licenses.filter((l) => l.resourceId !== id);
    this.policies = this.policies.filter((p) => p.resourceId !== id);
    this.sessions = this.sessions.filter((s) => s.resourceId !== id);

    auditService.log({
      organizationId: resource.organizationId,
      campusId: resource.campusId,
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: `${actor.id}@school.internal`,
      actorRole: actor.role,
      action: 'LIBRARY_DIGITAL_RESOURCE_UPDATED',
      entityType: 'LibraryDigitalResource',
      entityId: id,
      entityName: resource.title,
      changesSummary: `Deleted digital resource "${resource.title}"`,
      status: 'SUCCESS',
    });

    return true;
  }

  // ==========================================
  // DIGITAL COLLECTIONS
  // ==========================================

  public getCollections(
    organizationId?: string,
    audience?: 'ALL' | 'STUDENTS' | 'TEACHERS' | 'STAFF'
  ): LibraryDigitalCollection[] {
    let list = [...this.collections];
    if (organizationId) {
      list = list.filter((c) => c.organizationId === organizationId);
    }
    if (audience && audience !== 'ALL') {
      list = list.filter((c) => c.audience === 'ALL' || c.audience === audience);
    }
    // Update resourceCount dynamically
    list.forEach((col) => {
      col.resourceCount = this.resources.filter((r) => r.collectionIds.includes(col.id)).length;
    });
    return list.sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public getAllCollections(audience?: 'ALL' | 'STUDENTS' | 'TEACHERS' | 'STAFF'): LibraryDigitalCollection[] {
    return this.getCollections(undefined, audience);
  }

  public getCollectionById(id: string): LibraryDigitalCollection | undefined {
    const col = this.collections.find((c) => c.id === id);
    if (col) {
      col.resourceCount = this.resources.filter((r) => r.collectionIds.includes(col.id)).length;
    }
    return col;
  }

  public createCollection(
    payload: Partial<LibraryDigitalCollection>,
    actor?: { id: string; name: string; role: RoleType }
  ): LibraryDigitalCollection {
    const now = new Date().toISOString();
    const col: LibraryDigitalCollection = {
      id: `col_${Date.now()}`,
      organizationId: payload.organizationId || 'org_the_great_garden',
      name: payload.name || 'New Collection',
      code: payload.code || `COL-${Math.floor(100 + Math.random() * 900)}`,
      description: payload.description || '',
      coverUrl: payload.coverUrl || 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&auto=format&fit=crop&q=80',
      status: payload.status || 'ACTIVE',
      audience: payload.audience || 'ALL',
      displayOrder: payload.displayOrder || this.collections.length + 1,
      featuredResourceIds: payload.featuredResourceIds || [],
      targetGrades: payload.targetGrades || ['All Grades'],
      resourceCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.collections.push(col);
    return col;
  }

  public updateCollection(
    id: string,
    updates: Partial<LibraryDigitalCollection>,
    actor?: { id: string; name: string; role: RoleType }
  ): LibraryDigitalCollection {
    const idx = this.collections.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Collection not found');

    const updated = {
      ...this.collections[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.collections[idx] = updated;
    return updated;
  }

  public deleteCollection(id: string): boolean {
    const idx = this.collections.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    this.collections.splice(idx, 1);
    // Remove collection ID from resources
    this.resources.forEach((r) => {
      r.collectionIds = r.collectionIds.filter((cid) => cid !== id);
    });
    return true;
  }

  // ==========================================
  // DIGITAL ASSETS & SECURE SIGNED TOKENS
  // ==========================================

  public uploadAsset(
    resourceId: string,
    fileData: {
      fileName: string;
      fileType: string;
      sizeBytes: number;
      storagePath?: string;
    },
    actor: { id: string; name: string; role: RoleType }
  ): LibraryDigitalAsset {
    const resource = this.getResourceById(resourceId);
    if (!resource) throw new Error('Resource not found');

    // Archive previous active assets
    this.assets
      .filter((a) => a.resourceId === resourceId && a.status === 'ACTIVE')
      .forEach((a) => {
        a.status = 'SUPERSEDED';
      });

    const now = new Date().toISOString();
    const assetId = `ast_${Date.now()}`;
    const newAsset: LibraryDigitalAsset = {
      id: assetId,
      organizationId: resource.organizationId,
      resourceId,
      fileName: fileData.fileName,
      fileType: fileData.fileType,
      sizeBytes: fileData.sizeBytes,
      checksum: `sha256_${Math.random().toString(36).substring(2)}${Date.now()}`,
      version: `v${(this.assets.filter((a) => a.resourceId === resourceId).length + 1).toFixed(1)}`,
      status: 'ACTIVE',
      scanStatus: 'PASSED',
      storagePath: fileData.storagePath || `secure://library/digital/resources/${assetId}_${fileData.fileName}`,
      uploadedBy: actor.id,
      uploadedByName: actor.name,
      createdAt: now,
    };

    this.assets.push(newAsset);
    resource.primaryAsset = newAsset;
    resource.updatedAt = now;

    auditService.log({
      organizationId: resource.organizationId,
      campusId: resource.campusId,
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: `${actor.id}@school.internal`,
      actorRole: actor.role,
      action: 'LIBRARY_DIGITAL_ASSET_UPLOADED',
      entityType: 'LibraryDigitalAsset',
      entityId: newAsset.id,
      entityName: newAsset.fileName,
      changesSummary: `Uploaded secure asset "${newAsset.fileName}" (${(newAsset.sizeBytes / 1024 / 1024).toFixed(2)} MB)`,
      status: 'SUCCESS',
    });

    return newAsset;
  }

  // ==========================================
  // ACCESS AUTHORIZATION & CONCURRENCY ENGINE
  // ==========================================

  public authorizeSecureView(
    resourceId: string,
    user: {
      id: string;
      name: string;
      role: RoleType;
      memberType?: 'STUDENT' | 'TEACHER' | 'STAFF' | 'ADMIN' | 'PARENT';
      campusId?: string;
      studentClassId?: string;
      parentOfStudentId?: string;
    }
  ): SecureViewAuthorization {
    const resource = this.getResourceById(resourceId);
    if (!resource) {
      this.logAccessEvent(resourceId, 'Unknown', user, 'ACCESS_DENIED', false, 'Resource does not exist');
      return { authorized: false, error: 'Digital resource not found.', readOnly: true, printAllowed: false, downloadAllowed: false };
    }

    const isPrivileged = ['super_admin', 'school_admin', 'librarian', 'principal'].includes(user.role);

    // 1. Status Check
    if (resource.status !== 'PUBLISHED' && !isPrivileged) {
      const reason = `Resource status is ${resource.status} and cannot be viewed by current user.`;
      this.logAccessEvent(resource.id, resource.title, user, 'ACCESS_DENIED', false, reason);
      return { authorized: false, error: reason, readOnly: true, printAllowed: false, downloadAllowed: false };
    }

    // 2. License Check
    if (resource.license) {
      const now = new Date();
      const end = new Date(resource.license.endDate);
      if (end < now && !isPrivileged) {
        const reason = `Institutional license expired on ${end.toLocaleDateString()}. View access restricted.`;
        this.logAccessEvent(resource.id, resource.title, user, 'ACCESS_DENIED', false, reason);
        return { authorized: false, error: reason, readOnly: true, printAllowed: false, downloadAllowed: false };
      }
    }

    // 3. Access Policy Check
    const policy = resource.accessPolicy;
    if (policy && !isPrivileged) {
      const effectiveMemberType = user.memberType || (user.role === 'student' ? 'STUDENT' : user.role === 'teacher' ? 'TEACHER' : 'STAFF');
      if (!policy.allowedMemberTypes.includes(effectiveMemberType as any)) {
        const reason = `Resource policy restricts access to ${policy.allowedMemberTypes.join(', ')} accounts.`;
        this.logAccessEvent(resource.id, resource.title, user, 'ACCESS_DENIED', false, reason);
        return { authorized: false, error: reason, readOnly: true, printAllowed: false, downloadAllowed: false };
      }

      // Campus restriction check
      if (policy.allowedCampuses && !policy.allowedCampuses.includes('ALL') && user.campusId) {
        if (!policy.allowedCampuses.includes(user.campusId)) {
          const reason = `Access is restricted to specific campuses only.`;
          this.logAccessEvent(resource.id, resource.title, user, 'ACCESS_DENIED', false, reason);
          return { authorized: false, error: reason, readOnly: true, printAllowed: false, downloadAllowed: false };
        }
      }

      // Class restriction check for students
      if (effectiveMemberType === 'STUDENT' && user.studentClassId && policy.allowedClasses && !policy.allowedClasses.includes('ALL')) {
        if (!policy.allowedClasses.includes(user.studentClassId)) {
          const reason = `Resource is restricted to specific enrolled classes.`;
          this.logAccessEvent(resource.id, resource.title, user, 'ACCESS_DENIED', false, reason);
          return { authorized: false, error: reason, readOnly: true, printAllowed: false, downloadAllowed: false };
        }
      }
    }

    // 4. Concurrent Seat Limit Check
    this.cleanupExpiredSessions();
    const seatLimit = resource.license?.seatLimit || policy?.maxConcurrentViewers;
    if (seatLimit && !isPrivileged) {
      const activeSessions = this.sessions.filter(
        (s) => s.resourceId === resourceId && s.status === 'ACTIVE' && s.userId !== user.id
      );
      if (activeSessions.length >= seatLimit) {
        const reason = `Maximum concurrent viewer limit (${seatLimit} active seats) has been reached. Please try again shortly.`;
        this.logAccessEvent(resource.id, resource.title, user, 'ACCESS_DENIED', false, reason);
        return {
          authorized: false,
          error: reason,
          readOnly: true,
          printAllowed: false,
          downloadAllowed: false,
        };
      }
    }

    // 5. Start or Refresh Session
    const sessionRes = this.startSession(resource.id, user);
    if (!sessionRes.success) {
      return { authorized: false, error: sessionRes.error, readOnly: true, printAllowed: false, downloadAllowed: false };
    }

    // 6. Resolve current reading progress
    const currentProgress = this.readingHistories.find(
      (h) => h.userId === user.id && h.resourceId === resourceId
    );

    this.logAccessEvent(resource.id, resource.title, user, 'OPENED', true);

    return {
      authorized: true,
      sessionId: sessionRes.session?.id,
      sessionToken: `sec_token_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      readOnly: true,
      printAllowed: !!(policy?.printAllowed && resource.license?.printPermission),
      downloadAllowed: !!(policy?.downloadAllowed && resource.license?.downloadPermission),
      resource,
      currentProgress: currentProgress || null,
    };
  }

  public authorizeSecureDownload(
    resourceId: string,
    user: {
      id: string;
      name: string;
      role: RoleType;
      memberType?: 'STUDENT' | 'TEACHER' | 'STAFF' | 'ADMIN' | 'PARENT';
      campusId?: string;
      studentClassId?: string;
    }
  ): SecureDownloadAuthorization {
    const resource = this.getResourceById(resourceId);
    if (!resource) return { authorized: false, error: 'Resource not found.' };

    const isPrivileged = ['super_admin', 'school_admin', 'librarian'].includes(user.role);

    // Check download permissions in policy and license
    const policy = resource.accessPolicy;
    const license = resource.license;

    if (!isPrivileged) {
      if (policy && !policy.downloadAllowed) {
        return { authorized: false, error: 'Downloads are disabled by institutional access policy for this resource.' };
      }
      if (license && !license.downloadPermission) {
        return { authorized: false, error: 'License terms do not permit digital downloading for offline use.' };
      }
      if (resource.status !== 'PUBLISHED') {
        return { authorized: false, error: 'Resource is not in a published status.' };
      }
    }

    const asset = resource.primaryAsset;
    if (!asset) {
      return { authorized: false, error: 'No downloadable file asset attached to this record.' };
    }

    this.logAccessEvent(resource.id, resource.title, user, 'DOWNLOADED', true);

    auditService.log({
      organizationId: resource.organizationId,
      campusId: resource.campusId,
      actorId: user.id,
      actorName: user.name,
      actorEmail: `${user.id}@school.internal`,
      actorRole: user.role,
      action: 'LIBRARY_DIGITAL_DOWNLOAD',
      entityType: 'LibraryDigitalAsset',
      entityId: asset.id,
      entityName: asset.fileName,
      changesSummary: `Authorized secure download of "${asset.fileName}" for user ${user.name}`,
      status: 'SUCCESS',
    });

    return {
      authorized: true,
      downloadToken: `dl_sig_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`,
      fileName: asset.fileName,
      fileType: asset.fileType,
      sizeBytes: asset.sizeBytes,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 min TTL
    };
  }

  // ==========================================
  // CONCURRENT DIGITAL SESSIONS
  // ==========================================

  public getActiveSessions(resourceId?: string): LibraryDigitalSession[] {
    this.cleanupExpiredSessions();
    if (resourceId) {
      return this.sessions.filter((s) => s.resourceId === resourceId && s.status === 'ACTIVE');
    }
    return this.sessions.filter((s) => s.status === 'ACTIVE');
  }

  public startSession(
    resourceId: string,
    user: { id: string; name: string; role: string; ipAddress?: string }
  ): { success: boolean; session?: LibraryDigitalSession; error?: string } {
    const resource = this.getResourceById(resourceId);
    if (!resource) return { success: false, error: 'Resource not found' };

    // Terminate existing session for this user if any
    const existing = this.sessions.find(
      (s) => s.resourceId === resourceId && s.userId === user.id && s.status === 'ACTIVE'
    );
    if (existing) {
      existing.lastActivityAt = new Date().toISOString();
      existing.expiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString();
      return { success: true, session: existing };
    }

    const now = new Date();
    const session: LibraryDigitalSession = {
      id: `ses_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: resource.organizationId,
      resourceId,
      resourceTitle: resource.title,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      ipAddress: user.ipAddress || '127.0.0.1',
      startedAt: now.toISOString(),
      lastActivityAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 20 * 60 * 1000).toISOString(), // 20 minute initial timeout
      status: 'ACTIVE',
    };

    this.sessions.push(session);
    return { success: true, session };
  }

  public heartbeatSession(sessionId: string): boolean {
    const s = this.sessions.find((sess) => sess.id === sessionId && sess.status === 'ACTIVE');
    if (!s) return false;
    const now = new Date();
    s.lastActivityAt = now.toISOString();
    s.expiresAt = new Date(now.getTime() + 20 * 60 * 1000).toISOString();
    return true;
  }

  public terminateSession(sessionId: string): boolean {
    const s = this.sessions.find((sess) => sess.id === sessionId);
    if (!s) return false;
    s.status = 'TERMINATED';
    return true;
  }

  public cleanupExpiredSessions(): number {
    const now = new Date();
    let cleaned = 0;
    this.sessions.forEach((s) => {
      if (s.status === 'ACTIVE' && new Date(s.expiresAt) < now) {
        s.status = 'EXPIRED';
        cleaned++;
      }
    });
    return cleaned;
  }

  // ==========================================
  // READING HISTORY & PROGRESS TRACKING
  // ==========================================

  public getReadingHistory(userId: string): LibraryReadingHistory[] {
    return this.readingHistories
      .filter((h) => h.userId === userId)
      .sort((a, b) => new Date(b.lastAccessedAt).getTime() - new Date(a.lastAccessedAt).getTime());
  }

  public getUserReadingHistory(userId: string): LibraryReadingHistory[] {
    return this.getReadingHistory(userId);
  }

  public getReadingProgress(userId: string, resourceId: string): LibraryReadingHistory | undefined {
    return this.readingHistories.find((h) => h.userId === userId && h.resourceId === resourceId);
  }

  public updateReadingProgress(
    userId: string,
    userName: string,
    userRole: string,
    resourceId: string,
    progress: {
      progressPercent: number;
      currentPage?: number;
      totalPages?: number;
      currentPositionSeconds?: number;
      totalDurationSeconds?: number;
      lastPosition?: string;
      durationMinutesRead?: number;
    }
  ): LibraryReadingHistory {
    const resource = this.getResourceById(resourceId);
    if (!resource) throw new Error('Resource not found');

    const now = new Date().toISOString();
    let entry = this.readingHistories.find((h) => h.userId === userId && h.resourceId === resourceId);

    const isCompleted = progress.progressPercent >= 95;

    if (entry) {
      entry.lastAccessedAt = now;
      entry.progressPercent = Math.min(100, Math.max(0, Math.round(progress.progressPercent)));
      if (progress.currentPage !== undefined) entry.currentPage = progress.currentPage;
      if (progress.totalPages !== undefined) entry.totalPages = progress.totalPages;
      if (progress.currentPositionSeconds !== undefined) entry.currentPositionSeconds = progress.currentPositionSeconds;
      if (progress.totalDurationSeconds !== undefined) entry.totalDurationSeconds = progress.totalDurationSeconds;
      if (progress.lastPosition) entry.lastPosition = progress.lastPosition;
      if (progress.durationMinutesRead) entry.durationMinutes += progress.durationMinutesRead;

      if (isCompleted && !entry.completed) {
        entry.completed = true;
        entry.completedAt = now;
        this.logAccessEvent(resourceId, resource.title, { id: userId, name: userName, role: userRole as RoleType }, 'COMPLETED', true);
      }
    } else {
      entry = {
        id: `rd_hist_${Date.now()}`,
        organizationId: resource.organizationId,
        userId,
        userName,
        userRole,
        resourceId,
        resourceTitle: resource.title,
        resourceType: resource.resourceType,
        coverUrl: resource.coverUrl,
        startedAt: now,
        lastAccessedAt: now,
        progressPercent: Math.min(100, Math.max(0, Math.round(progress.progressPercent))),
        progressUnit: resource.resourceType === 'AUDIOBOOK' || resource.resourceType === 'VIDEO' ? 'SECONDS' : 'PAGES',
        currentPage: progress.currentPage || 1,
        totalPages: progress.totalPages || resource.pageCount,
        currentPositionSeconds: progress.currentPositionSeconds,
        totalDurationSeconds: progress.totalDurationSeconds || resource.durationSeconds,
        lastPosition: progress.lastPosition || `Page ${progress.currentPage || 1}`,
        completed: isCompleted,
        completedAt: isCompleted ? now : undefined,
        durationMinutes: progress.durationMinutesRead || 5,
      };
      this.readingHistories.unshift(entry);
    }

    return entry;
  }

  // ==========================================
  // BOOKMARKS & FAVORITES
  // ==========================================

  public getBookmarks(userId: string, resourceId?: string): LibraryDigitalBookmark[] {
    let list = this.bookmarks.filter((b) => b.userId === userId);
    if (resourceId) list = list.filter((b) => b.resourceId === resourceId);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public addBookmark(
    userId: string,
    resourceId: string,
    pageOrPosition: number | string,
    note?: string
  ): LibraryDigitalBookmark {
    const resource = this.getResourceById(resourceId);
    const bmk: LibraryDigitalBookmark = {
      id: `bmk_${Date.now()}`,
      userId,
      resourceId,
      resourceTitle: resource?.title || 'Unknown Resource',
      pageOrPosition,
      note,
      createdAt: new Date().toISOString(),
    };
    this.bookmarks.unshift(bmk);
    return bmk;
  }

  public deleteBookmark(bookmarkId: string, userId: string): boolean {
    const idx = this.bookmarks.findIndex((b) => b.id === bookmarkId && b.userId === userId);
    if (idx === -1) return false;
    this.bookmarks.splice(idx, 1);
    return true;
  }

  public getFavorites(userId: string): LibraryDigitalFavorite[] {
    return this.favorites
      .filter((f) => f.userId === userId)
      .sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
  }

  public toggleFavorite(
    userId: string,
    resourceId: string
  ): { isFavorite: boolean; favorite?: LibraryDigitalFavorite } {
    const idx = this.favorites.findIndex((f) => f.userId === userId && f.resourceId === resourceId);
    if (idx !== -1) {
      this.favorites.splice(idx, 1);
      return { isFavorite: false };
    }

    const resource = this.getResourceById(resourceId);
    const fav: LibraryDigitalFavorite = {
      id: `fav_${Date.now()}`,
      userId,
      resourceId,
      resourceTitle: resource?.title || 'Unknown Resource',
      addedAt: new Date().toISOString(),
    };
    this.favorites.unshift(fav);
    return { isFavorite: true, favorite: fav };
  }

  public isFavorite(userId: string, resourceId: string): boolean {
    return this.favorites.some((f) => f.userId === userId && f.resourceId === resourceId);
  }

  public getMyLibrary(userId: string): {
    continueReading: LibraryReadingHistory[];
    completed: LibraryReadingHistory[];
    favorites: (LibraryDigitalFavorite & { resource?: LibraryDigitalResource })[];
    bookmarks: LibraryDigitalBookmark[];
  } {
    const history = this.getReadingHistory(userId);
    const continueReading = history.filter((h) => !h.completed);
    const completed = history.filter((h) => h.completed);

    const favs = this.getFavorites(userId).map((f) => ({
      ...f,
      resource: this.getResourceById(f.resourceId),
    }));

    const bmks = this.getBookmarks(userId);

    return {
      continueReading,
      completed,
      favorites: favs,
      bookmarks: bmks,
    };
  }

  // ==========================================
  // METRICS, LICENSE HEALTH & DATA QUALITY
  // ==========================================

  public getMetrics(organizationId?: string): DigitalLibraryMetrics {
    let list = this.resources;
    if (organizationId) list = list.filter((r) => r.organizationId === organizationId);

    const total = list.length;
    const published = list.filter((r) => r.status === 'PUBLISHED').length;
    const draft = list.filter((r) => r.status === 'DRAFT').length;
    const restricted = list.filter((r) => r.status === 'RESTRICTED').length;
    const expired = list.filter((r) => r.status === 'EXPIRED').length;

    const uniqueUsers = new Set(this.accessEvents.map((e) => e.userId)).size;
    const views = this.accessEvents.filter((e) => e.eventType === 'OPENED' || e.eventType === 'VIEWED').length;
    const downloads = this.accessEvents.filter((e) => e.eventType === 'DOWNLOADED').length;

    const completedHistories = this.readingHistories.filter((h) => h.completed).length;
    const completionRate = this.readingHistories.length > 0 ? Math.round((completedHistories / this.readingHistories.length) * 100) : 0;

    const totalMinutes = this.readingHistories.reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0);
    const avgDuration = this.readingHistories.length > 0 ? Math.round(totalMinutes / this.readingHistories.length) : 0;

    // License expiry within 30 days
    const now = new Date();
    const thirtyDaysAhead = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const expiringLicenses = this.licenses.filter((l) => {
      const end = new Date(l.endDate);
      return end > now && end <= thirtyDaysAhead;
    }).length;

    const activeSessions = this.getActiveSessions().length;

    return {
      totalResources: total,
      publishedCount: published,
      draftCount: draft,
      restrictedCount: restricted,
      expiredCount: expired,
      activeUsersCount: uniqueUsers,
      totalViewsCount: views,
      totalDownloadsCount: downloads,
      completionRatePercent: completionRate,
      averageDurationMinutes: avgDuration,
      expiringLicensesCount: expiringLicenses,
      activeConcurrentSessions: activeSessions,
    };
  }

  public getLicenseHealthSummary(organizationId?: string): LicenseHealthSummary {
    const now = new Date();
    const d7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const d30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const d60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const d90 = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    let valid = 0;
    let in7 = 0;
    let in30 = 0;
    let in60 = 0;
    let in90 = 0;
    let expired = 0;
    let missing = 0;

    this.resources.forEach((res) => {
      if (!res.license) {
        missing++;
        return;
      }
      const end = new Date(res.license.endDate);
      if (end < now) {
        expired++;
      } else {
        valid++;
        if (end <= d7) in7++;
        else if (end <= d30) in30++;
        else if (end <= d60) in60++;
        else if (end <= d90) in90++;
      }
    });

    return {
      validCount: valid,
      expiringIn7Days: in7,
      expiringIn30Days: in30,
      expiringIn60Days: in60,
      expiringIn90Days: in90,
      expiredCount: expired,
      missingLicenseCount: missing,
    };
  }

  public runDataQualityScan(organizationId?: string): DigitalDataQualityIssue[] {
    const issues: DigitalDataQualityIssue[] = [];
    const now = new Date();

    this.resources.forEach((res) => {
      // 1. Published resource without active asset or external URL
      const hasAsset = this.assets.some((a) => a.resourceId === res.id && a.status === 'ACTIVE');
      const hasUrl = !!res.externalUrl;
      if (res.status === 'PUBLISHED' && !hasAsset && !hasUrl) {
        issues.push({
          id: `dq_no_file_${res.id}`,
          resourceId: res.id,
          resourceTitle: res.title,
          severity: 'CRITICAL',
          category: 'ASSET',
          description: `Resource "${res.title}" is PUBLISHED but has no active file asset or valid external URL.`,
          recommendedAction: 'Upload primary file asset or switch resource status to DRAFT.',
        });
      }

      // 2. Expired license on published resource
      if (res.license) {
        const end = new Date(res.license.endDate);
        if (end < now && res.status === 'PUBLISHED') {
          issues.push({
            id: `dq_exp_lic_${res.id}`,
            resourceId: res.id,
            resourceTitle: res.title,
            severity: 'CRITICAL',
            category: 'LICENSE',
            description: `License ${res.license.licenseReference} expired on ${end.toLocaleDateString()}, but the resource remains PUBLISHED.`,
            recommendedAction: 'Renew license or restrict resource visibility immediately.',
          });
        }
      } else {
        issues.push({
          id: `dq_missing_lic_${res.id}`,
          resourceId: res.id,
          resourceTitle: res.title,
          severity: 'WARNING',
          category: 'LICENSE',
          description: `Resource "${res.title}" has no associated institutional license record.`,
          recommendedAction: 'Create institutional ownership or open-license metadata record.',
        });
      }

      // 3. Missing access policy
      if (!res.accessPolicy) {
        issues.push({
          id: `dq_no_policy_${res.id}`,
          resourceId: res.id,
          resourceTitle: res.title,
          severity: 'WARNING',
          category: 'POLICY',
          description: `Resource "${res.title}" lacks a defined Access Policy.`,
          recommendedAction: 'Generate default member and grade targeting policy.',
        });
      }

      // 4. External URL protocol validation
      if (res.externalUrl && !res.externalUrl.startsWith('https://')) {
        issues.push({
          id: `dq_insecure_url_${res.id}`,
          resourceId: res.id,
          resourceTitle: res.title,
          severity: 'CRITICAL',
          category: 'METADATA',
          description: `External URL "${res.externalUrl}" is not secured with HTTPS.`,
          recommendedAction: 'Update external URL to an authorized, encrypted HTTPS destination.',
        });
      }
    });

    return issues;
  }

  public getAccessEvents(filter?: {
    resourceId?: string;
    userId?: string;
    eventType?: string;
  }): LibraryDigitalAccessEvent[] {
    let list = [...this.accessEvents];
    if (filter?.resourceId) list = list.filter((e) => e.resourceId === filter.resourceId);
    if (filter?.userId) list = list.filter((e) => e.userId === filter.userId);
    if (filter?.eventType) list = list.filter((e) => e.eventType === filter.eventType);
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public logAccessEvent(
    resourceId: string,
    resourceTitle: string,
    user: { id: string; name: string; role: RoleType; campusId?: string },
    eventType: LibraryDigitalAccessEvent['eventType'],
    success: boolean,
    denialReason?: string
  ) {
    const evt: LibraryDigitalAccessEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: 'org_the_great_garden',
      resourceId,
      resourceTitle,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      campusId: user.campusId || 'campus_tgg_main',
      eventType,
      ipAddress: '127.0.0.1',
      deviceMetadata: 'Modern Browser / Institutional Client',
      success,
      denialReason,
      timestamp: new Date().toISOString(),
    };
    this.accessEvents.unshift(evt);
  }

  public exportReport(
    reportType: 'CATALOG_REGISTER' | 'ACCESS_AUDIT' | 'READING_HISTORY' | 'LICENSE_COMPLIANCE' | 'DOWNLOADS_SUMMARY',
    organizationId?: string
  ): { title: string; generatedAt: string; headers: string[]; rows: (string | number)[][] } {
    const now = new Date().toISOString();

    if (reportType === 'CATALOG_REGISTER') {
      const headers = ['Resource ID', 'Title', 'Author', 'Type', 'Category', 'Grades', 'Status', 'Language', 'Version', 'License Type'];
      const rows = this.resources.map((r) => [
        r.id,
        r.title,
        r.author,
        r.resourceType,
        r.categoryName || 'N/A',
        r.targetGrades.join(', '),
        r.status,
        r.language,
        r.version,
        r.license?.licenseType || 'MISSING',
      ]);
      return { title: 'Digital Library Resource Register', generatedAt: now, headers, rows };
    }

    if (reportType === 'ACCESS_AUDIT') {
      const headers = ['Event ID', 'Timestamp', 'User', 'Role', 'Resource Title', 'Action', 'Success', 'Denial Reason'];
      const rows = this.accessEvents.map((e) => [
        e.id,
        new Date(e.timestamp).toLocaleString(),
        e.userName,
        e.userRole,
        e.resourceTitle,
        e.eventType,
        e.success ? 'YES' : 'NO',
        e.denialReason || '-',
      ]);
      return { title: 'Digital Access & Security Audit Log', generatedAt: now, headers, rows };
    }

    if (reportType === 'READING_HISTORY') {
      const headers = ['Student / User', 'Role', 'Resource Title', 'Progress %', 'Last Position', 'Completed', 'Total Minutes', 'Last Accessed'];
      const rows = this.readingHistories.map((h) => [
        h.userName,
        h.userRole,
        h.resourceTitle,
        `${h.progressPercent}%`,
        h.lastPosition || '-',
        h.completed ? 'YES' : 'NO',
        h.durationMinutes,
        new Date(h.lastAccessedAt).toLocaleDateString(),
      ]);
      return { title: 'Student & Faculty Reading Activity Log', generatedAt: now, headers, rows };
    }

    if (reportType === 'LICENSE_COMPLIANCE') {
      const headers = ['Resource Title', 'License Type', 'Licensor', 'Reference', 'Start Date', 'End Date', 'Seat Limit', 'Downloads Allowed'];
      const rows = this.resources.map((r) => [
        r.title,
        r.license?.licenseType || 'UNLICENSED',
        r.license?.licensor || 'N/A',
        r.license?.licenseReference || 'N/A',
        r.license ? new Date(r.license.startDate).toLocaleDateString() : 'N/A',
        r.license ? new Date(r.license.endDate).toLocaleDateString() : 'N/A',
        r.license?.seatLimit ? `${r.license.seatLimit} seats` : 'Unlimited',
        r.license?.downloadPermission ? 'Allowed' : 'Prohibited',
      ]);
      return { title: 'Digital Library Institutional Licensing Compliance Audit', generatedAt: now, headers, rows };
    }

    // Default: DOWNLOADS_SUMMARY
    const downloadEvents = this.accessEvents.filter((e) => e.eventType === 'DOWNLOADED');
    const headers = ['Event ID', 'Date & Time', 'User', 'Role', 'Resource Title', 'IP Address'];
    const rows = downloadEvents.map((e) => [
      e.id,
      new Date(e.timestamp).toLocaleString(),
      e.userName,
      e.userRole,
      e.resourceTitle,
      e.ipAddress || '127.0.0.1',
    ]);
    return { title: 'Digital Asset Authorized Downloads Register', generatedAt: now, headers, rows };
  }
}

export const libraryDigitalService = new LibraryDigitalService();

/**
 * The Great Garden School OS - LMS Content Service
 * Phase 20A: Digital Content, Versioning, Safe URL Validation, Media & Offline Packs.
 */

import { LearningContentItem, LearningContentType, ContentVersion, ContentStatus } from '../../types/lms';
import { UserSession } from '../../types/auth';
import { lmsAuditService } from './lmsAuditService';

class LMSContentService {
  private contentItems: LearningContentItem[] = [];

  constructor() {
    this.loadFromStorage();
    if (this.contentItems.length === 0) {
      this.seedInitialContent();
    }
  }

  private loadFromStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem('tgg_lms_content_items');
        if (data) this.contentItems = JSON.parse(data);
      }
    } catch {
      // Memory fallback
    }
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('tgg_lms_content_items', JSON.stringify(this.contentItems));
      }
    } catch {
      // Memory fallback
    }
  }

  /**
   * Safe External URL Validation
   * Strict adherence: Only HTTPS protocol permitted.
   * Disallows javascript:, data:, file:, ftp:, and unencoded strings.
   */
  public validateSafeUrl(url?: string): { isValid: boolean; reason?: string } {
    if (!url) return { isValid: true };
    const trimmed = url.trim();
    if (!trimmed.startsWith('https://')) {
      return { isValid: false, reason: 'Security Policy: External resources must use secure HTTPS.' };
    }
    const lower = trimmed.toLowerCase();
    if (lower.includes('javascript:') || lower.includes('data:') || lower.includes('vbscript:')) {
      return { isValid: false, reason: 'Executable URI schemes are strictly prohibited.' };
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') {
        return { isValid: false, reason: 'Invalid protocol.' };
      }
    } catch {
      return { isValid: false, reason: 'Malformed URL format.' };
    }
    return { isValid: true };
  }

  public getContentByLesson(lessonId: string): LearningContentItem[] {
    return this.contentItems.filter((c) => c.lessonId === lessonId);
  }

  public getContentByCourse(courseId: string): LearningContentItem[] {
    return this.contentItems.filter((c) => c.courseId === courseId);
  }

  public getContentById(contentId: string): LearningContentItem | undefined {
    return this.contentItems.find((c) => c.id === contentId);
  }

  public createContentItem(
    payload: Omit<LearningContentItem, 'id' | 'version' | 'versions' | 'safeValidated' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LearningContentItem {
    const urlValidation = this.validateSafeUrl(payload.externalUrl);
    if (!urlValidation.isValid) {
      throw new Error(`Content URL validation failed: ${urlValidation.reason}`);
    }

    const newContent: LearningContentItem = {
      ...payload,
      id: `cnt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      safeValidated: true,
      version: 1,
      versions: [
        {
          versionNumber: 1,
          title: payload.title,
          fileReference: payload.fileReference,
          externalUrl: payload.externalUrl,
          changeSummary: 'Initial release version',
          createdBy: session?.fullName || payload.author || 'Author',
          createdAt: new Date().toISOString(),
          publishedAt: payload.status === 'PUBLISHED' ? new Date().toISOString() : undefined,
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.contentItems.push(newContent);
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: newContent.organizationId,
        campusId: newContent.campusId,
        action: 'CONTENT_CREATED',
        entity: 'CONTENT',
        entityId: newContent.id,
        after: newContent,
      },
      session
    );

    return newContent;
  }

  public updateContentItem(
    contentId: string,
    updates: Partial<LearningContentItem>,
    changeSummary?: string,
    session?: UserSession | null
  ): LearningContentItem | undefined {
    const idx = this.contentItems.findIndex((c) => c.id === contentId);
    if (idx === -1) return undefined;

    if (updates.externalUrl) {
      const check = this.validateSafeUrl(updates.externalUrl);
      if (!check.isValid) {
        throw new Error(`URL Error: ${check.reason}`);
      }
    }

    const current = this.contentItems[idx];
    const before = { ...current };

    // Version increment on modification of published content
    let newVersion = current.version;
    const history: ContentVersion[] = [...current.versions];

    if (current.status === 'PUBLISHED' && changeSummary) {
      newVersion += 1;
      history.push({
        versionNumber: newVersion,
        title: updates.title || current.title,
        fileReference: updates.fileReference || current.fileReference,
        externalUrl: updates.externalUrl || current.externalUrl,
        changeSummary: changeSummary || `Revision v${newVersion}`,
        createdBy: session?.fullName || current.author,
        createdAt: new Date().toISOString(),
        publishedAt: new Date().toISOString(),
      });
    }

    const updated: LearningContentItem = {
      ...current,
      ...updates,
      version: newVersion,
      versions: history,
      updatedAt: new Date().toISOString(),
    };

    this.contentItems[idx] = updated;
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: updated.organizationId,
        campusId: updated.campusId,
        action: 'CONTENT_UPDATED',
        entity: 'CONTENT',
        entityId: updated.id,
        before,
        after: updated,
        reason: changeSummary,
      },
      session
    );

    return updated;
  }

  public toggleOfflineAvailability(contentId: string, isAvailable: boolean, session?: UserSession | null): boolean {
    const item = this.getContentById(contentId);
    if (!item) return false;

    item.availableOffline = isAvailable;
    item.updatedAt = new Date().toISOString();
    this.saveToStorage();

    lmsAuditService.log(
      {
        organizationId: item.organizationId,
        campusId: item.campusId,
        action: isAvailable ? 'CONTENT_OFFLINE_PACK_ENABLED' : 'CONTENT_OFFLINE_PACK_DISABLED',
        entity: 'CONTENT',
        entityId: item.id,
      },
      session
    );

    return true;
  }

  public getOfflineAvailablePack(courseId: string): LearningContentItem[] {
    return this.contentItems.filter((c) => c.courseId === courseId && c.availableOffline && c.status === 'PUBLISHED');
  }

  // ==========================================================================
  // SEED CONTENT
  // ==========================================================================

  private seedInitialContent() {
    const orgId = 'org-main';
    const campusId = 'campus-main';

    const item1: LearningContentItem = {
      id: 'cnt-301',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      moduleId: 'mod-101',
      lessonId: 'les-201',
      title: 'High-Resolution Diagram: Chloroplast Ultrastructure',
      description: 'Labeled transmission electron microscopy micrograph identifying granum stacks and thylakoid lumens.',
      contentType: 'IMAGE',
      fileReference: 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&w=1200&q=80',
      fileSizeMb: 3.2,
      fileMimeType: 'image/jpeg',
      safeValidated: true,
      author: 'Dr. Evelyn Reed',
      version: 1,
      versions: [
        {
          versionNumber: 1,
          title: 'High-Resolution Diagram: Chloroplast Ultrastructure',
          fileReference: 'https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&w=1200&q=80',
          changeSummary: 'Original high-definition laboratory scan',
          createdBy: 'Dr. Evelyn Reed',
          createdAt: '2026-09-02T10:00:00Z',
          publishedAt: '2026-09-02T10:00:00Z',
        },
      ],
      visibility: 'ENROLLED_ONLY',
      status: 'PUBLISHED',
      availableOffline: true,
      createdAt: '2026-09-02T10:00:00Z',
      updatedAt: '2026-09-02T10:00:00Z',
    };

    const item2: LearningContentItem = {
      id: 'cnt-302',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      moduleId: 'mod-101',
      lessonId: 'les-201',
      title: 'Lecture Video: Photon Absorption & The Electron Cascade',
      description: '14-minute studio recorded breakdown of photosystem II reaction center (P680) and water photolysis.',
      contentType: 'VIDEO',
      externalUrl: 'https://education.thegreatgarden.edu/media/chloroplast-energetics.mp4',
      safeValidated: true,
      durationMinutes: 14,
      author: 'Dr. Evelyn Reed',
      version: 1,
      versions: [
        {
          versionNumber: 1,
          title: 'Lecture Video: Photon Absorption & The Electron Cascade',
          externalUrl: 'https://education.thegreatgarden.edu/media/chloroplast-energetics.mp4',
          changeSummary: 'Recorded high definition lesson',
          createdBy: 'Dr. Evelyn Reed',
          createdAt: '2026-09-02T10:15:00Z',
          publishedAt: '2026-09-02T10:15:00Z',
        },
      ],
      visibility: 'ENROLLED_ONLY',
      status: 'PUBLISHED',
      availableOffline: false,
      mediaDetails: {
        durationSeconds: 840,
        captionsUrl: 'https://education.thegreatgarden.edu/captions/chloroplast-en.vtt',
        transcript: 'Welcome class. Today we trace the path of a photon striking the chlorophyll antenna complex...',
        language: 'en',
      },
      createdAt: '2026-09-02T10:15:00Z',
      updatedAt: '2026-09-02T10:15:00Z',
    };

    const item3: LearningContentItem = {
      id: 'cnt-303',
      organizationId: orgId,
      campusId,
      courseId: 'crs-sci-8',
      moduleId: 'mod-101',
      lessonId: 'les-202',
      title: 'Interactive Molecular Simulation: The Calvin Cycle',
      description: 'Approved molecular simulation showing RuBisCO enzyme mechanics and 3-PGA reduction.',
      contentType: 'INTERACTIVE_REFERENCE',
      externalUrl: 'https://simulations.greatgarden.edu/biology/calvin-cycle',
      safeValidated: true,
      durationMinutes: 20,
      author: 'Dr. Evelyn Reed',
      version: 1,
      versions: [
        {
          versionNumber: 1,
          title: 'Interactive Molecular Simulation: The Calvin Cycle',
          externalUrl: 'https://simulations.greatgarden.edu/biology/calvin-cycle',
          changeSummary: 'Verified institutionally hosted HTML5 simulation',
          createdBy: 'Dr. Evelyn Reed',
          createdAt: '2026-09-03T11:00:00Z',
          publishedAt: '2026-09-03T11:00:00Z',
        },
      ],
      visibility: 'ENROLLED_ONLY',
      status: 'PUBLISHED',
      availableOffline: true,
      createdAt: '2026-09-03T11:00:00Z',
      updatedAt: '2026-09-03T11:00:00Z',
    };

    this.contentItems = [item1, item2, item3];
    this.saveToStorage();
  }
}

export const lmsContentService = new LMSContentService();

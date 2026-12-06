/**
 * The Great Garden School OS - Digital Library & E-Resources Types (Phase 14C)
 * Institutional Digital Library, E-Books, PDFs, Audio/Video Metadata, Collections,
 * Access Policies, Licensing Compliance, Digital Reader Sessions, Reading History,
 * Bookmarks, Favorites, Personal Library, and Student/Parent Experience.
 */

import { RoleType } from './auth';

export type DigitalResourceType =
  | 'EBOOK'
  | 'PDF'
  | 'DOCUMENT'
  | 'MAGAZINE'
  | 'JOURNAL'
  | 'AUDIOBOOK'
  | 'VIDEO'
  | 'INTERACTIVE'
  | 'EXTERNAL_RESOURCE'
  | 'OTHER';

export type DigitalResourceStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'RESTRICTED'
  | 'SCHEDULED'
  | 'EXPIRED'
  | 'ARCHIVED'
  | 'WITHDRAWN';

export type DigitalModerationStatus =
  | 'DRAFT'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PUBLISHED'
  | 'WITHDRAWN';

export type DigitalLicenseType =
  | 'INSTITUTION_OWNED'
  | 'OPEN_LICENSE'
  | 'PUBLISHER_LICENSE'
  | 'PURCHASED_LICENSE'
  | 'LINK_ONLY'
  | 'PUBLIC_DOMAIN'
  | 'OTHER';

export type DigitalScanStatus = 'PASSED' | 'SCAN_NOT_AVAILABLE' | 'FLAGGED';

export interface LibraryDigitalAsset {
  id: string;
  organizationId: string;
  resourceId: string;
  fileName: string;
  fileType: string; // MIME type e.g. application/pdf, text/markdown
  sizeBytes: number;
  checksum: string; // SHA-256 integrity hash
  version: string; // e.g. "v1.0"
  status: 'ACTIVE' | 'ARCHIVED' | 'SUPERSEDED';
  scanStatus: DigitalScanStatus;
  storagePath: string; // secure non-public storage reference
  uploadedBy: string;
  uploadedByName?: string;
  createdAt: string;
}

export interface LibraryDigitalLicense {
  id: string;
  resourceId: string;
  licenseType: DigitalLicenseType;
  licensor: string;
  licenseReference: string;
  licenseRefNumber?: string;
  startDate: string;
  endDate: string;
  seatLimit?: number; // Maximum concurrent active viewers (e.g. 5)
  maxConcurrentUsers?: number;
  downloadPermission: boolean;
  allowDownload?: boolean;
  printPermission: boolean;
  allowPrint?: boolean;
  offlinePermission: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DigitalResourceAccessPolicy {
  id: string;
  resourceId: string;
  allowedMemberTypes: ('STUDENT' | 'TEACHER' | 'STAFF' | 'ADMIN' | 'PARENT')[];
  allowedClasses: string[]; // class IDs or ['ALL']
  allowedAcademicLevels: string[]; // ['PRIMARY', 'MIDDLE', 'SECONDARY'] or ['ALL']
  allowedCampuses: string[]; // campus IDs or ['ALL']
  allowedBranches: string[]; // branch IDs or ['ALL']
  allowedRoles: (RoleType | string)[];
  startDate?: string;
  endDate?: string;
  maxConcurrentViewers?: number;
  downloadAllowed: boolean;
  allowDownload?: boolean;
  printAllowed: boolean;
  allowPrint?: boolean;
  sharingAllowed: boolean;
  offlineAllowed: boolean;
  watermarkEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryDigitalResource {
  id: string;
  organizationId: string;
  campusId?: string; // Optional campus affinity or undefined for all
  linkedBookId?: string; // Physical LibraryBook counterpart (avoids duplicating metadata)
  title: string;
  subtitle?: string;
  description: string;
  author: string;
  publisher?: string;
  isbn?: string;
  edition?: string;
  language: string;
  publicationYear?: number;
  resourceType: DigitalResourceType;
  categoryId?: string;
  categoryName?: string;
  subjectId?: string;
  subjectIds: string[];
  subjectNames: string[];
  viewCount?: number;
  downloadCount?: number;
  curriculumRelevance?: {
    curriculumId?: string;
    curriculumVersion?: string;
    learningObjectives?: string[];
    subjectUnit?: string;
  };
  readingLevel?: string; // e.g. "Intermediate", "Lexile 820L", "Grade 7-8"
  ageRange?: string; // e.g. "11-14 years"
  targetGrades: string[]; // e.g. ["Grade 6", "Grade 7", "Grade 8"]
  tags: string[];
  keywords?: string[];
  coverUrl?: string;
  durationSeconds?: number; // Applicable for audiobook/video metadata
  pageCount?: number; // Applicable for PDF/ebook/document
  externalUrl?: string; // Authorized external licensed link (HTTPS verified)
  isFeatured: boolean;
  status: DigitalResourceStatus;
  moderationStatus: DigitalModerationStatus;
  version: string;
  previousVersionId?: string;
  withdrawalReason?: string;
  withdrawnAt?: string;
  withdrawnBy?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  // Embedded or resolved relations
  accessPolicy?: DigitalResourceAccessPolicy;
  license?: LibraryDigitalLicense;
  primaryAsset?: LibraryDigitalAsset;
  collectionIds: string[];
}

export interface LibraryDigitalCollection {
  id: string;
  organizationId: string;
  name: string;
  title?: string;
  code: string;
  description: string;
  coverUrl?: string;
  status: 'ACTIVE' | 'INACTIVE';
  isFeatured?: boolean;
  audience: 'ALL' | 'STUDENTS' | 'TEACHERS' | 'STAFF';
  targetAudience?: 'ALL' | 'STUDENTS' | 'TEACHERS' | 'STAFF' | string;
  displayOrder: number;
  featuredResourceIds: string[];
  resourceIds?: string[];
  targetGrades: string[];
  resourceCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryDigitalSession {
  id: string;
  organizationId: string;
  resourceId: string;
  resourceTitle: string;
  userId: string;
  userName: string;
  userRole: string;
  ipAddress?: string;
  startedAt: string;
  lastActivityAt: string;
  expiresAt: string; // Session heartbeat expiration
  status: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
}

export type DigitalAccessEventType =
  | 'OPENED'
  | 'VIEWED'
  | 'DOWNLOADED'
  | 'BOOKMARKED'
  | 'FAVORITED'
  | 'COMPLETED'
  | 'ABANDONED'
  | 'ACCESS_DENIED';

export interface LibraryDigitalAccessEvent {
  id: string;
  organizationId: string;
  resourceId: string;
  resourceTitle: string;
  userId: string;
  userName: string;
  userRole: string;
  campusId?: string;
  eventType: DigitalAccessEventType;
  ipAddress?: string;
  deviceMetadata?: string;
  success: boolean;
  denialReason?: string;
  timestamp: string;
}

export interface LibraryReadingHistory {
  id: string;
  organizationId: string;
  userId: string;
  userName: string;
  userRole: string;
  resourceId: string;
  resourceTitle: string;
  resourceType: DigitalResourceType;
  coverUrl?: string;
  startedAt: string;
  lastAccessedAt: string;
  progressPercent: number; // 0 - 100
  progressUnit: 'PAGES' | 'PERCENT' | 'SECONDS';
  currentPage?: number;
  totalPages?: number;
  currentPositionSeconds?: number;
  totalDurationSeconds?: number;
  lastPosition?: string; // e.g. "Page 42" or "09:45"
  completed: boolean;
  completedAt?: string;
  durationMinutes: number;
  durationMinutesRead?: number;
}

export interface LibraryDigitalBookmark {
  id: string;
  userId: string;
  resourceId: string;
  resourceTitle?: string;
  pageOrPosition: number | string;
  note?: string;
  createdAt: string;
}

export interface LibraryDigitalFavorite {
  id: string;
  userId: string;
  resourceId: string;
  resourceTitle: string;
  addedAt: string;
}

export interface DigitalLibraryMetrics {
  totalResources: number;
  publishedCount: number;
  draftCount: number;
  restrictedCount: number;
  expiredCount: number;
  activeUsersCount: number;
  totalViewsCount: number;
  totalDownloadsCount: number;
  completionRatePercent: number;
  averageDurationMinutes: number;
  expiringLicensesCount: number;
  activeConcurrentSessions: number;
}

export interface LicenseHealthSummary {
  validCount: number;
  expiringIn7Days: number;
  expiringIn30Days: number;
  expiringIn60Days: number;
  expiringIn90Days: number;
  expiredCount: number;
  missingLicenseCount: number;
}

export interface DigitalDataQualityIssue {
  id: string;
  resourceId?: string;
  resourceTitle?: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  category: 'LICENSE' | 'ASSET' | 'POLICY' | 'METADATA' | 'SESSION' | 'ORPHAN';
  description: string;
  recommendedAction: string;
}

export interface SecureDownloadAuthorization {
  authorized: boolean;
  error?: string;
  downloadToken?: string;
  fileName?: string;
  fileType?: string;
  sizeBytes?: number;
  expiresAt?: string;
}

export interface SecureViewAuthorization {
  authorized: boolean;
  error?: string;
  sessionToken?: string;
  sessionId?: string;
  readOnly: boolean;
  printAllowed: boolean;
  downloadAllowed: boolean;
  streamUrl?: string;
  resource?: LibraryDigitalResource;
  currentProgress?: LibraryReadingHistory | null;
}

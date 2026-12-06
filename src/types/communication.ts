/**
 * The Great Garden School OS - School Communication & Engagement Types
 * Phase 19A: Production-grade institutional communication, announcements,
 * circulars, emergency broadcasts, direct/group messaging, audience snapshots,
 * delivery tracking, read receipts, acknowledgements, templates, and analytics.
 */

import { RoleType } from './auth';

// ============================================================================
// 1. ENUMS & CORE CONSTANTS
// ============================================================================

export type CommunicationType =
  | 'ANNOUNCEMENT'
  | 'CIRCULAR'
  | 'NOTICE'
  | 'NEWSLETTER'
  | 'BROADCAST'
  | 'DIRECT_MESSAGE'
  | 'GROUP_MESSAGE'
  | 'EVENT_COMMUNICATION'
  | 'EMERGENCY_ALERT';

export type CommunicationPriority =
  | 'LOW'
  | 'NORMAL'
  | 'HIGH'
  | 'URGENT'
  | 'EMERGENCY';

export type AnnouncementStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'EXPIRED'
  | 'ARCHIVED'
  | 'CANCELLED';

export type CircularStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'EXPIRED'
  | 'ARCHIVED'
  | 'CANCELLED';

export type EmergencyAlertStatus =
  | 'DRAFT'
  | 'AUTHORIZED'
  | 'DISPATCHED'
  | 'STAND_DOWN'
  | 'ARCHIVED';

export type CommunicationChannel =
  | 'IN_APP'
  | 'PUSH'
  | 'EMAIL'
  | 'SMS'
  | 'WHATSAPP'
  | 'PRINT';

export type DeliveryState =
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'OPENED'
  | 'FAILED'
  | 'READ';

export type ReadReceiptStatus =
  | 'UNREAD'
  | 'DELIVERED'
  | 'READ';

export type AcknowledgementType =
  | 'REQUIRED'
  | 'OPTIONAL';

export type AudienceScopeType =
  | 'ALL_ORGANIZATION'
  | 'CAMPUS'
  | 'GRADE'
  | 'CLASS'
  | 'SECTION'
  | 'DEPARTMENT'
  | 'SUBJECT'
  | 'TEACHER_GROUP'
  | 'PARENT_GROUP'
  | 'STUDENT_GROUP'
  | 'STAFF_GROUP'
  | 'TRANSPORT_GROUP'
  | 'CUSTOM';

export type LanguageCode = 'en' | 'ur' | 'ar';

// ============================================================================
// 2. ATTACHMENT & MULTILINGUAL MODELS
// ============================================================================

export interface CommunicationAttachment {
  id: string;
  name: string;
  fileType: 'PDF' | 'DOCX' | 'XLSX' | 'JPG' | 'PNG' | 'WEBP';
  fileSizeBytes: number;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
  checksum?: string;
}

export interface MultilingualVariant {
  language: LanguageCode;
  languageName: string;
  title: string;
  summary?: string;
  body: string;
  reviewStatus: 'DRAFT' | 'REVIEWED' | 'APPROVED';
  reviewedBy?: string;
}

// ============================================================================
// 3. AUDIENCE TARGETING & SNAPSHOTS
// ============================================================================

export interface CommunicationAudienceRule {
  scopeType: AudienceScopeType;
  campusId?: string;
  campusName?: string;
  gradeLevels?: string[];
  classIds?: string[];
  sectionIds?: string[];
  departmentIds?: string[];
  subjectIds?: string[];
  targetRoles: RoleType[];
  transportRouteIds?: string[];
  customRecipientIds?: string[];
}

export interface AudienceRecipient {
  recipientId: string;
  recipientName: string;
  recipientRole: RoleType;
  email?: string;
  phone?: string;
  pushTokenRegistered: boolean;
  campusId?: string;
  classSection?: string;
  relationship?: string; // e.g. "Father of Ali Khan (Grade 10-A)"
}

export interface ResolvedAudienceSnapshot {
  snapshotId: string;
  resolvedAt: string;
  totalRecipientCount: number;
  recipientSummaryByRole: Record<string, number>;
  recipients: AudienceRecipient[];
  resolutionPolicy: 'AT_SEND_TIME' | 'AT_SCHEDULE_TIME';
}

// ============================================================================
// 4. SCHOOL ANNOUNCEMENT (TGG-ANN-YYYY-NNNNNN)
// ============================================================================

export interface SchoolAnnouncement {
  id: string;
  announcementNumber: string; // TGG-ANN-YYYY-NNNNNN
  organizationId: string;
  campusId: string; // or "all"
  campusName: string;
  title: string;
  summary: string;
  body: string; // rich text/markdown
  category: 'GENERAL' | 'ACADEMIC' | 'OPERATIONAL' | 'EVENTS' | 'POLICY' | 'FACILITY';
  authorId: string;
  authorName: string;
  authorRole: RoleType;
  audienceRule: CommunicationAudienceRule;
  audienceSnapshot?: ResolvedAudienceSnapshot;
  priority: CommunicationPriority;
  status: AnnouncementStatus;
  channels: CommunicationChannel[];
  publishAt: string; // ISO date-time
  expiresAt?: string;
  attachments: CommunicationAttachment[];
  multilingualVariants: MultilingualVariant[];
  requiresAcknowledgement: boolean;
  acknowledgementDeadline?: string;
  allowReplies: boolean;
  approvalRequired: boolean;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  stats: {
    totalRecipients: number;
    deliveredCount: number;
    readCount: number;
    acknowledgedCount: number;
    failedCount: number;
  };
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. SCHOOL CIRCULAR (TGG-CIR-YYYY-NNNNNN)
// ============================================================================

export interface SchoolCircular {
  id: string;
  circularNumber: string; // TGG-CIR-YYYY-NNNNNN
  referenceCode: string; // e.g. "TGG/CIR/2026/ACAD-042"
  organizationId: string;
  campusId: string;
  campusName: string;
  subject: string;
  body: string;
  summary?: string;
  effectiveDate: string; // YYYY-MM-DD
  issueDate: string; // YYYY-MM-DD
  issuerName: string; // e.g. "Dr. Sarah Jenkins, Head of Academic Affairs"
  issuerTitle: string;
  issuerSignatureUrl?: string;
  approvalStatus: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  approvedAt?: string;
  audienceRule: CommunicationAudienceRule;
  audienceSnapshot?: ResolvedAudienceSnapshot;
  attachments: CommunicationAttachment[];
  requiresAcknowledgement: boolean;
  acknowledgementDeadline?: string;
  expiryDate?: string;
  status: CircularStatus;
  pdfUrl?: string;
  multilingualVariants: MultilingualVariant[];
  stats: {
    totalRecipients: number;
    acknowledgedCount: number;
    pendingCount: number;
    readCount: number;
  };
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. EMERGENCY ALERT (TGG-EMR-YYYY-NNNNNN)
// ============================================================================

export interface EmergencyAlert {
  id: string;
  alertNumber: string; // TGG-EMR-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  campusName: string;
  title: string;
  message: string;
  severity: 'CRITICAL' | 'HIGH';
  category: 'CAMPUS_CLOSURE' | 'WEATHER' | 'FACILITY_SAFETY' | 'TRANSPORT_DISRUPTION' | 'SECURITY';
  channels: CommunicationChannel[];
  targetAudience: CommunicationAudienceRule;
  authorizedBy: string; // Principal / Admin required
  authorizedRole: RoleType;
  authorizedAt: string;
  dispatchedAt: string;
  status: EmergencyAlertStatus;
  standDownAt?: string;
  standDownReason?: string;
  standDownBy?: string;
  deliveryStats: {
    totalTargeted: number;
    dispatchedInApp: number;
    dispatchedPush: number;
    dispatchedSms: number;
    dispatchedEmail: number;
    failures: number;
  };
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. DIRECT & GROUP MESSAGING
// ============================================================================

export interface MessageThread {
  id: string;
  organizationId: string;
  campusId: string;
  threadType: 'DIRECT' | 'GROUP';
  title?: string; // Group title
  groupId?: string;
  participantIds: string[];
  participants: {
    id: string;
    name: string;
    role: RoleType;
    avatarUrl?: string;
  }[];
  studentContext?: {
    studentId: string;
    studentName: string;
    gradeClass: string;
  };
  lastMessageSnippet: string;
  lastMessageAt: string;
  lastMessageSenderId: string;
  unreadCountByUser: Record<string, number>;
  isMutedByUser: Record<string, boolean>;
  isArchivedByUser: Record<string, boolean>;
  status: 'ACTIVE' | 'ARCHIVED' | 'LOCKED' | 'REPORTED';
  moderationFlags?: {
    isReported: boolean;
    reportedBy?: string;
    reportReason?: string;
    moderatedBy?: string;
    moderatedAt?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  organizationId: string;
  senderId: string;
  senderName: string;
  senderRole: RoleType;
  recipientId?: string; // For 1:1 messages
  body: string;
  attachments: CommunicationAttachment[];
  sentAt: string;
  deliveredAt?: string;
  readAt?: string;
  editedAt?: string;
  deletedAt?: string;
  isSoftDeleted?: boolean;
  status: 'SENT' | 'DELIVERED' | 'READ' | 'DELETED';
}

export interface GroupMessageGroup {
  id: string;
  organizationId: string;
  campusId: string;
  name: string;
  description: string;
  groupType: 'CLASS' | 'SECTION' | 'DEPARTMENT' | 'PARENT' | 'TEACHER' | 'ADMIN';
  ownerId: string;
  ownerName: string;
  participantIds: string[];
  moderatorIds: string[];
  isLockedForReplies: boolean; // announcement-only group mode
  createdAt: string;
  status: 'ACTIVE' | 'ARCHIVED';
}

// ============================================================================
// 8. DELIVERY TRACKING & READ RECEIPTS
// ============================================================================

export interface CommunicationDelivery {
  id: string;
  idempotencyKey: string; // `${communicationId}_${recipientId}_${channel}`
  communicationId: string;
  communicationNumber: string;
  communicationType: CommunicationType;
  organizationId: string;
  recipientId: string;
  recipientName: string;
  recipientRole: RoleType;
  channel: CommunicationChannel;
  state: DeliveryState;
  queuedAt: string;
  sentAt?: string;
  deliveredAt?: string;
  openedAt?: string;
  readAt?: string;
  failedAt?: string;
  failureReason?: string;
  providerReference?: string;
  retryCount: number;
}

// ============================================================================
// 9. ACKNOWLEDGEMENTS
// ============================================================================

export interface CommunicationAcknowledgement {
  id: string;
  communicationId: string;
  communicationNumber: string;
  communicationTitle: string;
  communicationType: CommunicationType;
  organizationId: string;
  recipientId: string;
  recipientName: string;
  recipientRole: RoleType;
  studentName?: string;
  isRequired: boolean;
  isAcknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  responseNote?: string;
  dueDate?: string;
  isOverdue: boolean;
  reminderSentCount: number;
  lastReminderSentAt?: string;
}

// ============================================================================
// 10. REUSABLE COMMUNICATION TEMPLATES
// ============================================================================

export interface CommunicationTemplate {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  category:
    | 'ABSENCE_NOTICE'
    | 'FEE_REMINDER'
    | 'EXAM_ANNOUNCEMENT'
    | 'HOLIDAY_NOTICE'
    | 'EVENT_INVITATION'
    | 'PARENT_MEETING'
    | 'POLICY_CIRCULAR'
    | 'TRANSPORT_DISRUPTION'
    | 'SCHOOL_CLOSURE'
    | 'NEWSLETTER';
  subjectTemplate: string;
  bodyTemplate: string;
  defaultPriority: CommunicationPriority;
  defaultChannels: CommunicationChannel[];
  allowedVariables: string[]; // e.g. ['studentName', 'parentName', 'eventDate']
  multilingualSupported: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 11. COMMUNICATION PREFERENCES & SETTINGS
// ============================================================================

export interface CommunicationPreference {
  userId: string;
  organizationId: string;
  emailEnabled: boolean;
  pushEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  digestEnabled: boolean;
  digestFrequency: 'DAILY' | 'WEEKLY' | 'NONE';
  marketingOptIn: boolean;
  // Emergency alerts CANNOT be disabled by policy
  emergencyAlwaysAllowed: true;
  updatedAt: string;
}

export interface CommunicationSettings {
  organizationId: string;
  requireApprovalForSchoolWide: boolean;
  requireDualApprovalForEmergency: boolean;
  minimumAudienceForApproval: number;
  rateLimitPerUserPerHour: number;
  broadcastHourlyCap: number;
  enableSmsChannel: boolean;
  enableWhatsAppChannel: boolean;
  enableEmailChannel: boolean;
  retentionDaysDirectMessages: number;
  retentionDaysAnnouncements: number;
  defaultSendTimeAudienceResolution: boolean;
  allowedLanguages: LanguageCode[];
  updatedAt: string;
  updatedBy: string;
}

// ============================================================================
// 12. REPORTING & DATA QUALITY
// ============================================================================

export interface CommunicationReportSummary {
  reportId: string;
  reportName: string;
  generatedAt: string;
  filtersApplied: Record<string, any>;
  totalRows: number;
  rows: any[];
}

export interface CommunicationDataQualityIssue {
  id: string;
  issueType:
    | 'MISSING_AUTHOR'
    | 'INVALID_AUDIENCE'
    | 'ORPHANED_RECIPIENT'
    | 'INVALID_CAMPUS'
    | 'MISSING_REQUIRED_SUBJECT'
    | 'INVALID_TEMPLATE_VARIABLE'
    | 'ATTACHMENT_REFERENCE_FAILURE'
    | 'DUPLICATE_BROADCAST'
    | 'DUPLICATE_RECIPIENT'
    | 'DELIVERY_RECORD_INCONSISTENCY'
    | 'ACKNOWLEDGEMENT_INCONSISTENCY'
    | 'EXPIRED_COMMUNICATION_STILL_ACTIVE'
    | 'SCHEDULED_INVALID_TIMEZONE';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  entityType: 'ANNOUNCEMENT' | 'CIRCULAR' | 'ALERT' | 'DELIVERY' | 'ACKNOWLEDGEMENT';
  entityId: string;
  entityNumber?: string;
  suggestedAction: string;
  detectedAt: string;
  isResolved: boolean;
}

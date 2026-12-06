/**
 * The Great Garden School OS - Complete Parent & Guardian Domain Types
 * Multi-tenant, campus-isolated, relational domain models for Parents, Guardians,
 * Parent-Child Relationships, Permissions, Requests, Documents, Pickup Authorizations,
 * and Portal Notifications/Sessions.
 */

import { Gender } from './student';

export type ParentAccountStatus = 'Active' | 'Pending' | 'Inactive' | 'Suspended';

export type ParentRelationshipType =
  | 'Father'
  | 'Mother'
  | 'Legal Guardian'
  | 'Grandparent'
  | 'Uncle/Aunt'
  | 'Foster Parent'
  | 'Sibling'
  | 'Other Authorized Guardian';

export type CommunicationChannelPreference = 'email' | 'sms' | 'whatsapp' | 'in_app';

export interface ParentAddress {
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

export interface ParentProfile {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  
  // Personal Info
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  fullName: string;
  gender?: Gender;
  avatarUrl?: string;
  
  // Contact
  email: string;
  phone: string;
  alternatePhone?: string;
  occupation?: string;
  employer?: string;
  nationalId?: string; // e.g. SSN or National ID
  
  // Address
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;

  // Account & Access
  userId?: string;
  status: ParentAccountStatus;
  primaryRelationship: ParentRelationshipType;
  communicationPreference: CommunicationChannelPreference;
  portalAccessEnabled: boolean;
  isTwoFactorEnabled: boolean;
  lastLoginAt?: string;
  invitationSentAt?: string;

  // Linked Children Relationships
  relationships: ParentChildRelationship[];
  linkedStudents?: StudentSummaryForParent[];

  // Meta & Timestamps
  createdAt: string;
  updatedAt: string;
  isArchived: boolean;
  archivedAt?: string;
  archivedReason?: string;
}

export interface StudentSummaryForParent {
  id: string;
  admissionNumber: string;
  rollNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: Gender;
  avatarUrl?: string;
  academicYear: string;
  gradeLevel: string;
  classSectionId: string;
  classSectionName: string;
  campusId: string;
  campusName: string;
  classTeacherName: string;
  attendanceRate: number;
  feeStatus: 'paid' | 'partial' | 'overdue' | 'waived';
  feeBalanceDue: number;
  gpa: number;
  upcomingExam?: string;
  pendingHomeworkCount?: number;
}

export interface ParentChildRelationship {
  id: string;
  organizationId: string;
  parentId: string;
  studentId: string;
  relationship: ParentRelationshipType;
  customRelationshipLabel?: string;
  
  // Granular relationship-level permissions
  isPrimaryGuardian: boolean;
  isEmergencyContact: boolean;
  canPickup: boolean;
  canReceiveNotifications: boolean;
  canViewAcademicInformation: boolean;
  canViewAttendance: boolean;
  canViewFees: boolean;
  canViewResults: boolean;
  canCommunicate: boolean;

  // Status & Timestamps
  status: 'active' | 'suspended' | 'pending_verification';
  createdAt: string;
  updatedAt: string;

  // Embedded student summary (populated when queried)
  student?: StudentSummaryForParent;
}

export type ParentDocumentType =
  | 'admission_document'
  | 'school_letter'
  | 'certificate'
  | 'report_card'
  | 'fee_invoice'
  | 'transfer_document'
  | 'custody_order'
  | 'national_id_copy'
  | 'other';

export interface ParentDocument {
  id: string;
  organizationId: string;
  campusId: string;
  parentId: string;
  studentId?: string;
  studentName?: string;
  title: string;
  documentType: ParentDocumentType;
  fileName: string;
  fileSize: number; // in bytes
  mimeType: string;
  uploadedByUserId: string;
  uploadedByUserName: string;
  uploadedAt: string;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  securityLevel: 'parent_student' | 'guardian_legal_only' | 'staff_only';
  downloadUrl: string;
}

export type ParentRequestCategory =
  | 'leave_request'
  | 'document_request'
  | 'certificate_request'
  | 'profile_correction'
  | 'contact_update'
  | 'transfer_request'
  | 'meeting_request'
  | 'fee_installment_plan'
  | 'general_inquiry';

export type ParentRequestStatus =
  | 'Submitted'
  | 'Under Review'
  | 'In Progress'
  | 'Waiting for Parent'
  | 'Approved'
  | 'Rejected'
  | 'Resolved'
  | 'Closed';

export type ParentRequestPriority = 'Normal' | 'Urgent' | 'Emergency';

export interface ParentRequestAttachment {
  fileName: string;
  fileUrl: string;
  fileSize: number;
}

export interface ParentRequest {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  parentId: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  studentId: string;
  studentName: string;
  category: ParentRequestCategory;
  subject: string;
  description: string;
  priority: ParentRequestPriority;
  attachments: ParentRequestAttachment[];
  status: ParentRequestStatus;
  assignedDepartment: string;
  staffAssigneeId?: string;
  staffAssigneeName?: string;
  staffResponse?: string;
  responseDate?: string;
  resolutionDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelAlertPreference {
  inApp: boolean;
  email: boolean;
  push: boolean;
  sms: boolean;
  whatsapp: boolean;
}

export interface ParentNotificationPreferences {
  id: string;
  parentId: string;
  organizationId: string;
  attendanceAlerts: ChannelAlertPreference;
  homeworkAlerts: ChannelAlertPreference;
  examResultAlerts: ChannelAlertPreference;
  feeDueAlerts: ChannelAlertPreference;
  schoolNotices: ChannelAlertPreference;
  timetableChanges: ChannelAlertPreference;
  emergencyAlerts: ChannelAlertPreference;
  updatedAt: string;
}

export interface ParentPickupAuthorization {
  id: string;
  organizationId: string;
  campusId: string;
  parentId: string;
  studentId: string;
  studentName: string;
  authorizedPersonName: string;
  relationship: string;
  phone: string;
  nationalId?: string;
  photoUrl?: string;
  authorizedByParentId: string;
  authorizationStatus: 'Active' | 'Pending Verification' | 'Expired' | 'Revoked';
  startDate: string;
  expiryDate?: string;
  notes?: string;
  createdAt: string;
}

export interface ParentDeviceSession {
  id: string;
  parentId: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  location: string;
  loginTime: string;
  lastActiveTime: string;
  isCurrentDevice: boolean;
}

export interface ParentFilterParams {
  search?: string;
  campusId?: string;
  childClass?: string;
  childSection?: string;
  academicYear?: string;
  relationship?: ParentRelationshipType | 'all';
  accountStatus?: ParentAccountStatus | 'all';
  communicationPreference?: CommunicationChannelPreference | 'all';
  page: number;
  pageSize: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface PaginatedParentResult {
  data: ParentProfile[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stats: {
    totalParents: number;
    activeParents: number;
    pendingParents: number;
    inactiveParents: number;
    multiChildFamilies: number;
    totalActiveChildren: number;
  };
}

export interface ParentCreatePayload {
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  fullName?: string;
  gender?: Gender;
  email: string;
  phone: string;
  alternatePhone?: string;
  occupation?: string;
  employer?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  relationship?: string;
  primaryRelationship?: ParentRelationshipType;
  customRelationshipLabel?: string;
  communicationPreference?: CommunicationChannelPreference;
  campusId?: string;
  linkedStudents?: {
    studentId: string;
    relationship: ParentRelationshipType;
    isPrimaryGuardian: boolean;
    isEmergencyContact: boolean;
    canPickup: boolean;
    canReceiveNotifications: boolean;
    canViewAcademicInformation: boolean;
    canViewAttendance: boolean;
    canViewFees: boolean;
    canViewResults: boolean;
    canCommunicate: boolean;
  }[];
}

export interface ParentUpdatePayload {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  preferredName?: string;
  gender?: Gender;
  email?: string;
  phone?: string;
  alternatePhone?: string;
  occupation?: string;
  employer?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  primaryRelationship?: ParentRelationshipType;
  communicationPreference?: CommunicationChannelPreference;
  status?: ParentAccountStatus;
  portalAccessEnabled?: boolean;
}

export interface ParentNoticeItem {
  id: string;
  title: string;
  message: string;
  category: 'Academic' | 'Administrative' | 'Event' | 'Emergency' | 'Holiday';
  publishDate: string;
  expiryDate?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  targetAudience: 'all' | 'campus' | 'grade' | 'section';
  campusName?: string;
  gradeLevel?: string;
  attachments?: { fileName: string; fileUrl: string; fileSize: string }[];
  isRead: boolean;
}

export interface ChildHomeworkItem {
  id: string;
  studentId: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  teacherAvatar?: string;
  title: string;
  description: string;
  assignedDate: string;
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Graded' | 'Overdue';
  maxMarks?: number;
  marksObtained?: number;
  grade?: string;
  feedback?: string;
  attachments?: { fileName: string; fileUrl: string; fileSize: string }[];
}

export interface ParentCommunicationMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderAvatar?: string;
  recipientId: string;
  recipientName: string;
  recipientRole: string;
  studentId?: string;
  studentName?: string;
  subject?: string;
  body: string;
  sentAt: string;
  isRead: boolean;
  isFromParent: boolean;
}

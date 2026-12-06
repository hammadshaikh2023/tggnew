/**
 * The Great Garden School OS - SaaS Multi-Tenant & Super Admin Control Center Types
 */

import { RoleType } from './auth';

export type SchoolStatus = 'active' | 'pending' | 'trial' | 'suspended' | 'expired' | 'archived';

export type SubscriptionTier = 'basic' | 'standard' | 'premium' | 'enterprise';

export type SubscriptionStatus = 'active' | 'trial' | 'past_due' | 'canceled' | 'expired';

export interface PlanLimits {
  studentLimit: number;
  teacherLimit: number;
  staffLimit: number;
  storageLimitGb: number;
  campusLimit: number;
  aiTokensMonthly: number;
  smsMonthly: number;
  emailMonthly: number;
  whatsappMonthly: number;
}

export interface PlanEntitlements {
  library: boolean;
  transport: boolean;
  hostel: boolean;
  payroll: boolean;
  customDomain: boolean;
  apiAccess: boolean;
  advancedReports: boolean;
  biometricAttendance: boolean;
  gpsTracking: boolean;
  geminiAi: boolean;
  pwaOffline: boolean;
  whatsappIntegration: boolean;
  twoFactorAuth: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tier: SubscriptionTier;
  description: string;
  priceMonthly: number;
  priceAnnually: number;
  currency: string;
  isPopular?: boolean;
  limits: PlanLimits;
  entitlements: PlanEntitlements;
  status: 'active' | 'archived';
}

export interface SchoolSubscription {
  id: string;
  schoolId: string;
  schoolName: string;
  planId: string;
  planName: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  billingCycle: 'monthly' | 'annually';
  amount: number;
  currency: string;
  startDate: string;
  endDate: string;
  trialEndsAt?: string;
  renewalDate: string;
  autoRenew: boolean;
  paymentMethod: string;
  couponCode?: string;
  discountPercent?: number;
}

export interface SchoolRecord {
  id: string;
  code: string;
  name: string;
  legalName: string;
  logoUrl: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  address: string;
  timezone: string;
  currency: string;
  academicYear: string;
  branding: {
    primaryColor: string;
    accentColor: string;
    domain?: string;
    customCrestUrl?: string;
  };
  subscriptionPlanId: string;
  subscriptionPlanName: string;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  status: SchoolStatus;
  campusCount: number;
  totalStudents: number;
  totalTeachers: number;
  totalStaff: number;
  storageUsedGb: number;
  createdAt: string;
  updatedAt: string;
}

export interface SaaSInvoice {
  id: string;
  invoiceNumber: string;
  schoolId: string;
  schoolName: string;
  planName: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'overdue' | 'canceled';
  issueDate: string;
  dueDate: string;
  paidAt?: string;
  paymentMethod?: string;
  transactionReference?: string;
  billingEmail: string;
}

export interface SaaSPayment {
  id: string;
  receiptNumber: string;
  invoiceId: string;
  schoolId: string;
  schoolName: string;
  amount: number;
  currency: string;
  paymentMethod: 'stripe_credit_card' | 'bank_wire' | 'paypal' | 'manual';
  transactionReference: string;
  status: 'success' | 'refunded' | 'failed';
  createdAt: string;
}

export interface SaaSCoupon {
  id: string;
  code: string;
  description: string;
  discountPercent?: number;
  discountAmount?: number;
  validUntil: string;
  maxRedemptions: number;
  timesRedeemed: number;
  isActive: boolean;
}

export interface SaaSStorageUsage {
  schoolId: string;
  schoolName: string;
  usedBytes: number;
  limitBytes: number;
  fileCount: number;
  breakdown: {
    documents: number;
    media: number;
    backups: number;
    databases: number;
  };
}

export interface SaaSNotificationUsage {
  schoolId: string;
  schoolName: string;
  emailSent: number;
  emailLimit: number;
  smsSent: number;
  smsLimit: number;
  whatsappSent: number;
  whatsappLimit: number;
  pushSent: number;
}

export interface SaaSApiKey {
  id: string;
  schoolId: string;
  schoolName: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  lastUsedAt?: string;
  createdAt: string;
  status: 'active' | 'revoked';
}

export interface SaaSBackupRecord {
  id: string;
  schoolId: string;
  schoolName: string;
  type: 'full' | 'incremental' | 'schema_only';
  backupType?: 'full' | 'incremental' | 'schema_only';
  sizeMb: number;
  checksum?: string;
  status: 'completed' | 'in_progress' | 'failed';
  storageLocation: string;
  createdAt: string;
}

export interface SaaSSystemLog {
  id: string;
  level: 'info' | 'warn' | 'error' | 'fatal';
  service: string;
  message: string;
  schoolId?: string;
  schoolName?: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export interface SaaSAnnouncement {
  id: string;
  title: string;
  content: string;
  targetAudience: 'all_schools' | 'selected_tiers' | 'selected_schools';
  targetTiers?: SubscriptionTier[];
  targetSchoolIds?: string[];
  priority: 'normal' | 'important' | 'urgent';
  isPublished: boolean;
  createdAt: string;
}

export interface SaaSSupportTicket {
  id: string;
  ticketNumber: string;
  schoolId: string;
  schoolName: string;
  contactName: string;
  contactEmail: string;
  subject: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  category: 'billing' | 'technical' | 'feature_request' | 'security' | 'general';
  createdAt: string;
  updatedAt: string;
  replies: Array<{
    id: string;
    sender: 'user' | 'support_admin';
    senderName: string;
    message: string;
    timestamp: string;
  }>;
}

export interface SaaSSecurityAlert {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: 'suspicious_login' | 'brute_force' | 'unusual_export' | 'rate_limit_exceeded' | 'geo_anomaly';
  schoolId?: string;
  schoolName?: string;
  actorEmail: string;
  ipAddress: string;
  userAgent: string;
  details: string;
  isResolved: boolean;
  timestamp: string;
}

export interface ImpersonationSession {
  isImpersonating: boolean;
  originalAdminUserId: string;
  originalAdminName: string;
  originalAdminEmail: string;
  targetSchoolId: string;
  targetSchoolName: string;
  targetCampusId?: string;
  targetRole: RoleType;
  impersonatedAt: string;
  reason: string;
  auditLogId: string;
}

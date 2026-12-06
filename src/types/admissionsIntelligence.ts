/**
 * The Great Garden School OS - Admissions Management Intelligence & Communication Automation Types
 * Phase 16D: Executive Dashboard, Funnels, Campaigns, SLA Engine, Automated Communications & Alerts.
 */

import { AdmissionSource } from './admissions';

// ============================================================================
// ADMISSIONS CAMPAIGN & ATTRIBUTION
// ============================================================================

export type CampaignStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';

export interface AdmissionCampaign {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  admissionCycleId: string;
  admissionCycleName: string;
  name: string;
  code: string; // e.g. "CMP-2027-SPRING-OPENHOUSE"
  description: string;
  source: AdmissionSource;
  medium: string; // e.g. 'Google Search Ads', 'Instagram Sponsored', 'Local Press', 'On-Campus Banner'
  startDate: string;
  endDate: string;
  budgetReference?: string;
  budgetAmountMinor?: number; // In cents/pennies
  actualSpendMinor?: number;
  currency?: string;
  status: CampaignStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttributionChangeHistory {
  previousSource?: string;
  newSource: string;
  previousCampaignId?: string;
  newCampaignId?: string;
  changedAt: string;
  changedByUserId: string;
  changedByUserName: string;
  reason: string;
}

export interface CampaignAttributionRecord {
  id: string;
  organizationId: string;
  campusId: string;
  prospectId?: string;
  applicantId?: string;
  applicationId?: string;
  applicantName: string;
  firstTouchSource: AdmissionSource;
  firstTouchCampaignId?: string;
  firstTouchCampaignCode?: string;
  firstTouchRecordedAt: string;
  latestTouchSource: AdmissionSource;
  latestTouchCampaignId?: string;
  latestTouchCampaignCode?: string;
  latestTouchRecordedAt: string;
  conversionMilestones: {
    prospectConvertedAt?: string;
    applicationSubmittedAt?: string;
    offerIssuedAt?: string;
    offerAcceptedAt?: string;
    enrollmentCompletedAt?: string;
  };
  attributionHistory: AttributionChangeHistory[];
}

export interface CampaignPerformanceStats {
  campaignId: string;
  campaignCode: string;
  campaignName: string;
  source: string;
  medium: string;
  status: CampaignStatus;
  prospectsCount: number;
  applicationsCount: number;
  completeApplicationsCount: number;
  offersIssuedCount: number;
  offersAcceptedCount: number;
  enrolledStudentsCount: number;
  budgetAmountMinor: number;
  actualSpendMinor: number;
  costPerApplicationMinor: number;
  costPerEnrollmentMinor: number;
  currency: string;
}

// ============================================================================
// COMMUNICATION TEMPLATES & CHANNELS
// ============================================================================

export type CommunicationChannelType =
  | 'in_app'
  | 'email'
  | 'sms'
  | 'whatsapp_ref'
  | 'portal_notice';

export type CommunicationTemplateCategory =
  | 'INQUIRY_ACKNOWLEDGEMENT'
  | 'APPLICATION_REMINDER'
  | 'INCOMPLETE_APPLICATION'
  | 'MISSING_DOCUMENT'
  | 'ASSESSMENT_REMINDER'
  | 'INTERVIEW_REMINDER'
  | 'DECISION_NOTIFICATION'
  | 'OFFER_NOTIFICATION'
  | 'OFFER_EXPIRY_REMINDER'
  | 'ENROLLMENT_CONFIRMATION'
  | 'ONBOARDING_REMINDER'
  | 'GENERAL';

export interface AdmissionCommunicationTemplate {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  category: CommunicationTemplateCategory;
  supportedChannels: CommunicationChannelType[];
  subjectTemplate: string;
  bodyTemplate: string;
  allowedVariables: string[]; // e.g. ['applicantName', 'applicationNumber', 'admissionCycle', 'offering', 'campusName', 'assessmentDate', 'interviewDate', 'offerExpiryDate', 'onboardingLink', 'parentName']
  isActive: boolean;
  isSystemDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// COMMUNICATION AUTOMATION RULES & EXECUTION
// ============================================================================

export type AutomationTriggerEvent =
  | 'PROSPECT_CREATED'
  | 'APPLICATION_STARTED_NOT_SUBMITTED'
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_MARKED_INCOMPLETE'
  | 'ASSESSMENT_SCHEDULED'
  | 'INTERVIEW_SCHEDULED'
  | 'DECISION_RECORDED'
  | 'OFFER_ISSUED'
  | 'OFFER_APPROACHING_EXPIRY'
  | 'OFFER_ACCEPTED'
  | 'ENROLLMENT_CONVERSION_COMPLETED'
  | 'ONBOARDING_ITEM_PENDING';

export interface AdmissionCommunicationRule {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  description: string;
  triggerEvent: AutomationTriggerEvent;
  applicableCycleId?: string;
  applicableOfferingId?: string;
  channel: CommunicationChannelType;
  templateId: string;
  templateName: string;
  delayHours: number; // 0 for immediate
  maxRepeatCount: number;
  quietPeriodHours: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CommunicationExecutionStatus =
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'FAILED'
  | 'CANCELLED';

export interface CommunicationExecutionRecord {
  id: string;
  organizationId: string;
  campusId: string;
  ruleId?: string;
  ruleName?: string;
  deduplicationKey: string;
  recipientType: 'PROSPECT_PARENT' | 'APPLICANT_GUARDIAN' | 'APPLICANT' | 'STAFF';
  recipientId: string;
  recipientName: string;
  recipientAddress: string; // email, phone, or portal ID
  channel: CommunicationChannelType;
  subject: string;
  renderedContent: string;
  status: CommunicationExecutionStatus;
  failureReason?: string;
  retryCount: number;
  scheduledFor: string;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  applicationId?: string;
  applicantNumber?: string;
  prospectId?: string;
  offerId?: string;
  createdAt: string;
}

// ============================================================================
// OPERATIONAL SLA ENGINE
// ============================================================================

export type SlaItemType =
  | 'PROSPECT_CONTACT'
  | 'APPLICATION_REVIEW'
  | 'DOCUMENT_VERIFICATION'
  | 'INTERVIEW_OUTCOME'
  | 'OFFER_RESPONSE'
  | 'ENROLLMENT_INTAKE';

export type SlaStatus =
  | 'ON_TRACK'
  | 'DUE_SOON'
  | 'OVERDUE'
  | 'COMPLETED'
  | 'PAUSED'
  | 'NOT_APPLICABLE';

export interface AdmissionSlaRule {
  id: string;
  organizationId: string;
  name: string;
  itemType: SlaItemType;
  targetHours: number;
  warningHours: number; // e.g. warn when 4 hours remain
  description: string;
  isActive: boolean;
}

export interface AdmissionSlaRecord {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  slaRuleId: string;
  slaRuleName: string;
  itemType: SlaItemType;
  entityType: 'PROSPECT' | 'APPLICATION' | 'DOCUMENT' | 'INTERVIEW' | 'OFFER' | 'CONVERSION';
  entityId: string;
  entityReference: string; // Application #, Prospect name, etc.
  assignedUserId?: string;
  assignedUserName?: string;
  startedAt: string;
  dueAt: string;
  warningAt: string;
  completedAt?: string;
  status: SlaStatus;
  elapsedHours: number;
  remainingHours: number;
  exactCause?: string; // Descriptive reason why overdue or pending
}

// ============================================================================
// ADMISSIONS ALERT CENTER
// ============================================================================

export type AlertCategory =
  | 'APPLICATION'
  | 'EVALUATION'
  | 'INTERVIEW'
  | 'DECISION'
  | 'OFFER'
  | 'ENROLLMENT'
  | 'FINANCE'
  | 'COMMUNICATION'
  | 'CAPACITY'
  | 'DATA_QUALITY'
  | 'SLA';

export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface AdmissionAlert {
  id: string;
  organizationId: string;
  campusId?: string;
  campusName?: string;
  category: AlertCategory;
  severity: AlertSeverity;
  title: string;
  reason: string;
  entityType: string;
  entityId: string;
  entityReference: string;
  actionRecommendation: string;
  isAcknowledged: boolean;
  acknowledgedByUserId?: string;
  acknowledgedByUserName?: string;
  acknowledgedAt?: string;
  isResolved: boolean;
  resolvedByUserId?: string;
  resolvedByUserName?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  createdAt: string;
}

// ============================================================================
// REPORT SCHEDULING & DISTRIBUTION
// ============================================================================

export type ReportFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'PER_CYCLE';

export interface ScheduledReportRecipient {
  userId: string;
  userName: string;
  email: string;
  role: string;
}

export interface ScheduledAdmissionsReport {
  id: string;
  organizationId: string;
  campusId?: string;
  reportId: string;
  reportTitle: string;
  reportCode: string;
  frequency: ReportFrequency;
  recipients: ScheduledReportRecipient[];
  format: 'CSV' | 'EXCEL' | 'PDF_SUMMARY';
  filters: {
    admissionCycleId?: string;
    campusId?: string;
    offeringId?: string;
    dateRange?: string;
  };
  lastRunAt?: string;
  nextRunAt: string;
  isActive: boolean;
  createdAt: string;
}

// ============================================================================
// FUNNEL & MANAGEMENT INTELLIGENCE ANALYTICS
// ============================================================================

export interface FunnelStageMetric {
  key: string;
  name: string;
  count: number;
  previousStagePct: number;
  totalPct: number;
  dropoffCount: number;
  dropoffPct: number;
  description: string;
  dateRange: string;
  color: string;
}

export interface QueueAgeMetric {
  queueName: string;
  itemCount: number;
  averageAgeHours: number;
  oldestItemHours: number;
  oldestItemReference: string;
  category: string;
}

export interface OfferingCapacityMetric {
  offeringId: string;
  offeringName: string;
  gradeLevelName: string;
  campusId: string;
  campusName: string;
  cycleId: string;
  cycleName: string;
  plannedCapacity: number;
  applicationCount: number;
  eligibleCount: number;
  offersCount: number;
  acceptedCount: number;
  enrolledCount: number;
  remainingCapacity: number;
  waitlistCount: number;
  utilizationRate: number; // percentage
}

export interface CycleHistoricalComparison {
  cycleId: string;
  cycleName: string;
  academicYearName: string;
  status: string;
  totalInquiries: number;
  totalApplications: number;
  completeApplications: number;
  evaluatedCount: number;
  interviewsCompleted: number;
  offersIssued: number;
  offersAccepted: number;
  enrolledStudents: number;
  totalBilledMinor: number;
  totalPaidMinor: number;
  capacityUtilizationPct: number;
}

export interface AdmissionsExecutiveSummary {
  activeCyclesCount: number;
  totalProspects: number;
  applicationsStarted: number;
  applicationsSubmitted: number;
  completeApplications: number;
  incompleteApplications: number;
  applicationsUnderReview: number;
  evaluationsPending: number;
  interviewsPending: number;
  decisionsPending: number;
  offersIssued: number;
  offersAccepted: number;
  offersDeclined: number;
  activeWaitlist: number;
  enrollmentsCompleted: number;
  onboardingIncomplete: number;
  admissionFeeBilledMinor: number;
  admissionFeePaidMinor: number;
  admissionFeeOutstandingMinor: number;
  totalCapacity: number;
  totalEnrolled: number;
  capacityUtilizationRate: number;
  criticalAlertsCount: number;
  overdueSlaCount: number;
}

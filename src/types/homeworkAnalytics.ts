/**
 * The Great Garden School OS - Homework Analytics, Monitoring, Reminders, Notifications & Intelligence Types (Phase 9C)
 * Multi-tenant, campus-isolated analytics engine supporting trend analytics, missing homework detection,
 * overdue tracking, late submission metrics, teacher grading backlog, reminder rules with deduplication,
 * alert center, report center with saved reports, data quality audits, and timeline events.
 */

import { HomeworkGradingMethod, HomeworkPriority, HomeworkStatus, HomeworkType } from './homework';
import { HomeworkSubmissionStatus, SubmissionLateStatus } from './homeworkSubmission';

export type AnalyticsTimeframe = 'daily' | 'weekly' | 'monthly' | 'term' | 'academic_year';
export type HomeworkAlertSeverity = 'info' | 'warning' | 'high';
export type HomeworkAlertStatus = 'active' | 'acknowledged' | 'resolved' | 'dismissed';

export type NotificationChannel = 'in_app' | 'push' | 'email' | 'sms' | 'whatsapp';
export type NotificationAudience = 'student' | 'parent' | 'teacher' | 'all';

/**
 * Global Multi-Dimensional Filter for Analytics & Reporting
 */
export interface HomeworkAnalyticsFilter {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  termId?: string;
  classId?: string;
  sectionId?: string;
  subjectId?: string;
  teacherId?: string;
  studentId?: string;
  homeworkType?: HomeworkType | 'all';
  priority?: HomeworkPriority | 'all';
  status?: HomeworkStatus | 'all';
  dateRange?: {
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
  };
  timeframe?: AnalyticsTimeframe;
  searchQuery?: string;
}

/**
 * Executive Homework KPI Metrics
 */
export interface HomeworkExecutiveKPIs {
  totalHomework: number;
  publishedCount: number;
  scheduledCount: number;
  draftCount: number;
  dueSoonCount: number;
  overdueCount: number;
  completedCount: number;
  cancelledCount: number;

  // Student Submissions KPIs
  totalExpectedSubmissions: number;
  totalSubmissionsReceived: number;
  submittedOnTimeCount: number;
  submittedLateCount: number;
  veryLateCount: number;
  missingCount: number;
  exemptedCount: number;

  // Grading KPIs
  gradedCount: number;
  awaitingReviewCount: number;
  returnedCount: number;
  resubmissionRequestedCount: number;

  // Calculated Rates
  averageSubmissionRate: number; // percentage 0-100
  missingRate: number; // percentage 0-100
  onTimeSubmissionRate: number; // percentage 0-100
  lateSubmissionRate: number; // percentage 0-100
  gradingCompletionRate: number; // percentage 0-100
  averageScorePercentage?: number;
}

/**
 * Trend Data Point for Homework Visualizations
 */
export interface HomeworkTrendPoint {
  periodKey: string; // e.g., "2026-08-25", "Week 34", "Sep 2026", "Term 1"
  label: string;
  assignedCount: number;
  submissionsCount: number;
  missingCount: number;
  gradedCount: number;
  lateCount: number;
  submissionRate: number; // %
  missingRate: number; // %
  gradingCompletionRate: number; // %
  lateRate: number; // %
}

/**
 * Class Performance Metrics
 */
export interface ClassHomeworkPerformance {
  classId: string;
  className: string;
  gradeLevel?: string;
  totalAssigned: number;
  totalExpectedSubmissions: number;
  totalSubmitted: number;
  missingCount: number;
  overdueCount: number;
  lateCount: number;
  gradedCount: number;
  awaitingReviewCount: number;
  exemptedCount: number;
  completionRate: number; // %
  averageScore?: number; // %
}

/**
 * Section Performance Metrics
 */
export interface SectionHomeworkPerformance {
  sectionId: string;
  sectionName: string;
  classId: string;
  className: string;
  totalAssigned: number;
  totalExpected: number;
  submittedCount: number;
  missingCount: number;
  overdueCount: number;
  lateCount: number;
  gradedCount: number;
  completionRate: number; // %
  averageScore?: number;
}

/**
 * Subject Performance Metrics
 */
export interface SubjectHomeworkPerformance {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  totalAssignments: number;
  totalExpected: number;
  submissionsCount: number;
  missingCount: number;
  averageScore?: number; // %
  gradingCompletionRate: number; // %
  lateRate: number; // %
}

/**
 * Teacher Grading Backlog Item
 */
export interface TeacherGradingBacklogItem {
  homeworkId: string;
  homeworkTitle: string;
  subjectName: string;
  className: string;
  sectionName: string;
  teacherId: string;
  teacherName: string;
  dueDate: string;
  submissionsWaiting: number;
  oldestSubmissionDate: string;
  daysWaiting: number;
  gradingMethod: HomeworkGradingMethod;
}

/**
 * Teacher Performance Dashboard Metrics
 */
export interface TeacherHomeworkPerformance {
  teacherId: string;
  teacherName: string;
  email?: string;
  assignedCount: number;
  activeCount: number;
  dueSoonCount: number;
  overdueCount: number;
  totalSubmissions: number;
  pendingReviews: number;
  gradedCount: number;
  submissionRate: number; // %
  gradingCompletionRate: number; // %
  backlogItems: TeacherGradingBacklogItem[];
  lowCompletionClasses: {
    classId: string;
    className: string;
    sectionName: string;
    subjectName: string;
    completionRate: number;
  }[];
}

/**
 * Principal / School-Wide Executive Summary
 */
export interface PrincipalHomeworkSummary {
  kpis: HomeworkExecutiveKPIs;
  totalActiveHomework: number;
  unreviewedSubmissions: number;
  classesWithHighMissing: {
    className: string;
    sectionName: string;
    missingCount: number;
    missingRate: number;
  }[];
  classesWithLowSubmission: {
    className: string;
    sectionName: string;
    submissionRate: number;
  }[];
  topGradingBacklogTeachers: {
    teacherName: string;
    pendingCount: number;
    oldestDaysWaiting: number;
  }[];
  upcomingDeadlinesSummary: {
    dueToday: number;
    dueTomorrow: number;
    dueThisWeek: number;
  };
}

/**
 * Student Homework Progress Overview
 */
export interface StudentHomeworkProgress {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  sectionName: string;
  timeframe: 'this_week' | 'this_month' | 'current_term' | 'all';
  totalAssigned: number;
  submittedCount: number;
  missingCount: number;
  overdueCount: number;
  gradedCount: number;
  exemptedCount: number;
  averageScorePercentage?: number;
  completionRate: number; // %
  recentHomework: {
    id: string;
    title: string;
    subjectName: string;
    dueDate: string;
    dueTime?: string;
    status: HomeworkSubmissionStatus | 'not_submitted';
    marks?: number;
    maxMarks?: number;
    grade?: string;
    isLate?: boolean;
  }[];
  upcomingDeadlines: {
    id: string;
    title: string;
    subjectName: string;
    dueDate: string;
    dueTime?: string;
    hoursRemaining: number;
    status: string;
  }[];
}

/**
 * Parent Child Homework Progress
 */
export interface ParentChildHomeworkProgress {
  childId: string;
  childName: string;
  admissionNumber: string;
  className: string;
  sectionName: string;
  avatarUrl?: string;
  progress: StudentHomeworkProgress;
}

/**
 * Homework Reminder Rule Configuration
 */
export type ReminderEventType =
  | 'due_soon_24h'
  | 'due_soon_12h'
  | 'due_soon_6h'
  | 'due_soon_1h'
  | 'due_today'
  | 'overdue_1d'
  | 'overdue_2d'
  | 'overdue_3d'
  | 'unsubmitted'
  | 'awaiting_teacher_review'
  | 'resubmission_requested'
  | 'grade_published';

export interface HomeworkReminderRule {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  eventType: ReminderEventType;
  timingOffsetMinutes: number; // negative for before due, positive for after due
  timingLabel: string; // e.g. "24 hours before due", "2 days after due"
  audience: NotificationAudience[];
  channels: NotificationChannel[];
  enabled: boolean;
  cooldownHours: number;
  priority: 'normal' | 'important' | 'urgent';
  templateTitle: string;
  templateMessage: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Notification Deduplication & Cooldown Tracking Record
 */
export interface NotificationDeduplicationRecord {
  id: string;
  ruleId: string;
  recipientId: string;
  recipientRole: string;
  homeworkId: string;
  eventType: ReminderEventType | string;
  sentAt: string;
  cooldownExpiresAt: string;
  channel: NotificationChannel;
  idempotencyKey: string; // ruleId:recipientId:homeworkId:eventType:timeWindow
}

/**
 * Homework Alert Rule & Alert Instances
 */
export interface HomeworkAlertRule {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  description: string;
  alertType:
    | 'high_missing_rate'
    | 'high_overdue_rate'
    | 'low_submission_class'
    | 'large_grading_backlog'
    | 'upcoming_deadline_heavy'
    | 'repeated_late_submissions';
  thresholdValue: number; // e.g. 25 for 25% missing rate, 50 for 50 pending grades
  comparisonOperator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq';
  severity: HomeworkAlertSeverity;
  enabled: boolean;
  audienceRoles: string[]; // e.g. ['school_admin', 'principal', 'academic_coordinator', 'teacher']
  createdAt: string;
  updatedAt: string;
}

export interface HomeworkAlert {
  id: string;
  organizationId: string;
  campusId?: string;
  ruleId?: string;
  title: string;
  message: string;
  severity: HomeworkAlertSeverity;
  status: HomeworkAlertStatus;
  entityType: 'class' | 'section' | 'teacher' | 'homework' | 'student' | 'subject';
  entityId: string;
  entityName: string;
  metricValue: number;
  thresholdValue: number;
  metricLabel: string;
  suggestedAction?: string;
  actionUrl?: string;
  actionTab?: string;
  detectedAt: string;
  acknowledgedAt?: string;
  acknowledgedById?: string;
  acknowledgedByName?: string;
  resolvedAt?: string;
  dismissedAt?: string;
  dismissedById?: string;
  dismissedByName?: string;
}

/**
 * Homework Data Quality Anomaly
 */
export type DataQualityCategory =
  | 'missing_academic_target'
  | 'invalid_class_section'
  | 'missing_subject'
  | 'submission_without_active_enrollment'
  | 'submission_invalid_student'
  | 'marks_above_maximum'
  | 'duplicate_attempts'
  | 'broken_attachment'
  | 'expired_scheduled_homework'
  | 'duplicate_notification'
  | 'orphan_record';

export interface HomeworkDataQualityIssue {
  id: string;
  organizationId: string;
  campusId?: string;
  category: DataQualityCategory;
  severity: 'info' | 'warning' | 'high';
  title: string;
  description: string;
  affectedEntityType: 'homework' | 'submission' | 'enrollment' | 'attachment' | 'notification';
  affectedEntityId: string;
  affectedEntityName: string;
  recommendedAction: string;
  isAutoRepairable: boolean;
  status: 'open' | 'resolved' | 'ignored';
  detectedAt: string;
  resolvedAt?: string;
  resolvedById?: string;
  resolvedByName?: string;
}

/**
 * Homework Activity Timeline Event
 */
export type HomeworkTimelineEventType =
  | 'created'
  | 'edited'
  | 'scheduled'
  | 'published'
  | 'viewed'
  | 'submission_received'
  | 'submission_draft_saved'
  | 'feedback_added'
  | 'grade_added'
  | 'resubmission_requested'
  | 'deadline_changed'
  | 'exemption_granted'
  | 'cancelled'
  | 'archived';

export interface HomeworkTimelineEvent {
  id: string;
  homeworkId: string;
  submissionId?: string;
  eventType: HomeworkTimelineEventType;
  title: string;
  description: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  timestamp: string;
  isInternalOnly?: boolean; // If true, stripped from student and parent views
  details?: Record<string, any>;
}

/**
 * Homework Reports & Saved Reports
 */
export type HomeworkReportType =
  | 'homework_activity'
  | 'submission_rate'
  | 'missing_homework'
  | 'overdue_homework'
  | 'late_submission'
  | 'grading_backlog'
  | 'class_completion'
  | 'section_completion'
  | 'subject_homework'
  | 'teacher_homework_activity'
  | 'student_homework_progress'
  | 'parent_child_progress';

export interface HomeworkReportConfig {
  reportType: HomeworkReportType;
  title: string;
  filters: HomeworkAnalyticsFilter;
  groupBy?: 'class' | 'section' | 'subject' | 'teacher' | 'date';
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface SavedHomeworkReport {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string;
  description?: string;
  reportType: HomeworkReportType;
  config: HomeworkReportConfig;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  isShared: boolean;
  isArchived: boolean;
}

export type ExportFormat = 'csv' | 'excel' | 'pdf';

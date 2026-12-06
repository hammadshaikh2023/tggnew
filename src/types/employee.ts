/**
 * The Great Garden School OS - Phase 15A Human Resources & Employee Lifecycle Types
 * Unified, enterprise-grade data models for:
 * All workforce categories (Teaching, Leadership, Admin, Finance, HR, IT, Transport, Library, Health, Operations),
 * Full employment lifecycle management, organizational placement, reporting hierarchy,
 * onboarding/offboarding workflows, credentials, HR documents, and data quality.
 */

import { RoleType } from './auth';

/**
 * High-level workforce functional classification
 */
export type StaffCategory =
  | 'TEACHING'
  | 'ACADEMIC_LEADERSHIP'
  | 'ADMINISTRATIVE'
  | 'FINANCE'
  | 'HR'
  | 'IT'
  | 'LIBRARY'
  | 'TRANSPORT'
  | 'HEALTH_WELLNESS'
  | 'FACILITIES_SECURITY'
  | 'EXECUTIVE'
  | 'TEACHING_FACULTY'
  | 'EXECUTIVE_LEADERSHIP'
  | 'FINANCE_ACCOUNTS'
  | 'HUMAN_RESOURCES'
  | 'IT_TECHNICAL'
  | 'OPERATIONS_MAINTENANCE'
  | 'HEALTH_COUNSELING'
  | 'SECURITY'
  | 'SUPPORT'
  | 'OPERATIONS'
  | 'HEALTHCARE';

/**
 * End-to-end employment lifecycle stages
 */
export type EmployeeLifecycleStatus =
  | 'DRAFT'
  | 'ONBOARDING'
  | 'PROBATION'
  | 'ACTIVE'
  | 'NOTICE_PERIOD'
  | 'SUSPENDED'
  | 'ON_LEAVE'
  | 'OFFBOARDING'
  | 'RESIGNED'
  | 'TERMINATED'
  | 'RETIRED'
  | 'ARCHIVED';

/**
 * Legal / Institutional contractual engagement types
 */
export type EmploymentType =
  | 'FULL_TIME'
  | 'PART_TIME'
  | 'CONTRACT'
  | 'PROBATIONARY'
  | 'VISITING_ADJUNCT'
  | 'INTERN'
  | 'VOLUNTEER';

export type Gender = 'MALE' | 'FEMALE' | 'NON_BINARY' | 'OTHER' | 'PREFER_NOT_TO_SAY';

export type MaritalStatus = 'SINGLE' | 'MARRIED' | 'DIVORCED' | 'WIDOWED' | 'OTHER';

export type BackgroundCheckStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'PASSED'
  | 'FLAGGED'
  | 'EXEMPT';

export type HRDocumentType =
  | 'OFFER_LETTER'
  | 'EMPLOYMENT_CONTRACT'
  | 'IDENTITY_PROOF'
  | 'DEGREE_CERTIFICATE'
  | 'TEACHING_LICENSE'
  | 'DRIVING_LICENSE'
  | 'POLICE_CLEARANCE'
  | 'MEDICAL_FITNESS'
  | 'RESUME'
  | 'RECOMMENDATION_LETTER'
  | 'RESIGNATION_LETTER'
  | 'EXIT_CLEARANCE'
  | 'OTHER';

export type HRDocumentStatus = 'VALID' | 'EXPIRED' | 'UNDER_REVIEW' | 'VERIFIED' | 'PENDING' | 'REJECTED';

/**
 * Residential & permanent address record
 */
export interface EmployeeAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

/**
 * Emergency contact record
 */
export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  address?: string;
  isPrimary: boolean;
}

/**
 * Educational degree / academic credential
 */
export interface EmployeeQualification {
  id: string;
  degree: string;
  institution: string;
  fieldOfStudy: string;
  yearCompleted: number;
  gradeOrGpa?: string;
}

/**
 * Professional certification, license, or endorsement
 */
export interface EmployeeCertification {
  id: string;
  title: string;
  issuingOrganization: string;
  issueDate: string;
  expiryDate?: string;
  credentialId?: string;
  isVerified: boolean;
}

/**
 * Prior career and institutional work history
 */
export interface EmployeeWorkExperience {
  id: string;
  organizationName: string;
  designation: string;
  startDate: string;
  endDate: string;
  responsibilities?: string;
}

/**
 * Verified HR and compliance document attachment
 */
export interface EmployeeDocument {
  id: string;
  documentType: HRDocumentType;
  title: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  uploadedBy?: string;
  status: HRDocumentStatus;
  expiryDate?: string;
  verificationNote?: string;
}

/**
 * Onboarding milestone / task item
 */
export interface OnboardingTask {
  id: string;
  title: string;
  description?: string;
  category:
    | 'DOCUMENTATION'
    | 'IT_PROVISIONING'
    | 'CAMPUS_ACCESS'
    | 'HR_ORIENTATION'
    | 'ACADEMIC_ONBOARDING'
    | 'COMPLIANCE';
  assignedToRole?: string;
  dueDate: string;
  isCompleted: boolean;
  completedAt?: string;
  completedByName?: string;
}

/**
 * Offboarding clearance task item
 */
export interface OffboardingTask {
  id: string;
  title: string;
  description?: string;
  category:
    | 'DEPARTMENTAL_HANDOVER'
    | 'IT_REVOCATION'
    | 'FINANCE_CLEARANCE'
    | 'LIBRARY_CLEARANCE'
    | 'FACILITY_KEY_RETURN'
    | 'EXIT_INTERVIEW';
  assignedToRole?: string;
  dueDate: string;
  isCompleted: boolean;
  completedAt?: string;
  completedByName?: string;
}

/**
 * Lifecycle event for audit trail
 */
export interface EmployeeLifecycleEvent {
  id: string;
  employeeId: string;
  eventType:
    | 'CREATED'
    | 'ONBOARDING_STARTED'
    | 'PROBATION_STARTED'
    | 'CONFIRMED'
    | 'PROBATION_EXTENDED'
    | 'STATUS_CHANGED'
    | 'PROMOTED'
    | 'TRANSFERRED'
    | 'DEPARTMENT_TRANSFERRED'
    | 'USER_LINKED'
    | 'USER_UNLINKED'
    | 'LEAVE_STARTED'
    | 'LEAVE_RETURNED'
    | 'RESIGNED'
    | 'TERMINATED'
    | 'RETIRED'
    | 'ON_LEAVE'
    | 'NOTICE_SUBMITTED'
    | 'OFFBOARDING_STARTED'
    | 'EXIT_COMPLETED'
    | 'ARCHIVED'
    | 'RESTORED';
  fromStatus?: EmployeeLifecycleStatus;
  toStatus?: EmployeeLifecycleStatus;
  effectiveDate: string;
  previousValue?: string;
  newValue?: string;
  reason?: string;
  notes?: string;
  actorId: string;
  actorName: string;
  timestamp: string;
}

/**
 * Core Unified Employee Entity
 */
export interface Employee {
  // Institutional Identification
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  employeeCode: string; // Unique, e.g. "EMP-2021-084", "EMP-ADM-002"

  // Personal Information
  firstName: string;
  middleName?: string;
  lastName: string;
  fullName: string;
  preferredName?: string;
  avatarUrl?: string;
  gender: Gender;
  dateOfBirth: string; // YYYY-MM-DD
  bloodGroup?: string;
  nationality: string;
  nationalIdMasked?: string; // e.g. "***-**-4589"
  nationalIdEncrypted?: string;
  maritalStatus: MaritalStatus;

  // Contact Information
  workEmail: string;
  personalEmail: string;
  workPhone?: string;
  personalPhone: string;
  address: EmployeeAddress;
  permanentAddress?: EmployeeAddress;
  emergencyContacts: EmergencyContact[];

  // Organization & Job Placement
  staffCategory: StaffCategory;
  departmentId: string;
  departmentName: string;
  designationId: string;
  designationName: string;
  designationTitle?: string;
  reportsToEmployeeId?: string;
  reportsToEmployeeName?: string;
  reportsToDesignation?: string;
  workLocation?: string; // e.g. "Main Academic Wing, Room 304"
  workShift?: string; // e.g. "Standard Academic (07:45 - 15:45)"

  // Employment Terms & Lifecycle
  employmentType: EmploymentType;
  employmentStatus: EmployeeLifecycleStatus;
  status?: EmployeeLifecycleStatus;
  joiningDate: string; // YYYY-MM-DD
  confirmationDate?: string; // YYYY-MM-DD
  probationEndDate?: string; // YYYY-MM-DD
  contractStartDate?: string; // YYYY-MM-DD
  contractEndDate?: string; // YYYY-MM-DD
  noticePeriodDays: number; // e.g. 30, 60
  lastWorkingDate?: string; // YYYY-MM-DD
  exitReason?: string;

  // Academic / Faculty Bridge (if category is TEACHING or ACADEMIC_LEADERSHIP)
  isTeachingFaculty: boolean;
  teacherId?: string; // Link to Teacher record in TeacherService
  subjectSpecializations?: string[];

  // Qualifications & Competencies
  highestQualification: string;
  qualifications: EmployeeQualification[];
  certifications: EmployeeCertification[];
  workExperience: EmployeeWorkExperience[];
  skills: string[];
  bio?: string;

  // Onboarding & Offboarding Workflows
  onboardingChecklist: OnboardingTask[];
  offboardingChecklist: OffboardingTask[];
  lifecycleHistory: EmployeeLifecycleEvent[];

  // Documents & Compliance
  documents: EmployeeDocument[];
  backgroundCheckStatus: BackgroundCheckStatus;
  backgroundCheckDate?: string;
  policeClearanceNumber?: string;

  // Identity & System Access Integration
  userId?: string; // Link to UserSession / authService
  systemRole?: RoleType;
  isSystemAccessEnabled: boolean;

  // Audit Metadata
  createdAt: string;
  updatedAt: string;
  createdById?: string;
  updatedById?: string;
}

/**
 * Filter parameters for Employee directory queries
 */
export interface EmployeeFilterParams {
  campusId?: string;
  staffCategory?: StaffCategory | 'ALL';
  category?: StaffCategory | 'ALL';
  departmentId?: string | 'ALL';
  designationId?: string | 'ALL';
  employmentStatus?: EmployeeLifecycleStatus | 'ALL';
  status?: EmployeeLifecycleStatus | 'ALL';
  employmentType?: EmploymentType | 'ALL';
  searchQuery?: string;
  search?: string;
  isTeachingFaculty?: boolean;
  hasSystemUser?: boolean;
  missingDocuments?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: keyof Employee;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Workforce summary KPIs and demographic statistics
 */
export interface HRAnalyticsSummary {
  totalEmployees: number;
  activeWorkforce: number;
  teachingCount: number;
  nonTeachingCount: number;
  teachingRatioPercentage: number;
  genderDistribution: {
    male: number;
    female: number;
    other: number;
  };
  employmentTypeDistribution: {
    fullTime: number;
    partTime: number;
    contract: number;
    probationary: number;
    visiting: number;
  };
  lifecycleCounts: {
    draft: number;
    onboarding: number;
    probation: number;
    active: number;
    noticePeriod: number;
    onLeave: number;
    offboarding: number;
    resigned: number;
    terminated: number;
    retired: number;
    archived: number;
  };
  departmentBreakdown: Array<{
    departmentId: string;
    departmentName: string;
    headcount: number;
    teachingCount: number;
    nonTeachingCount: number;
  }>;
  upcomingProbationCount: number;
  expiringContractsCount: number;
  activeOnboardingCount: number;
  activeOffboardingCount: number;
}

/**
 * Data Quality Issue Report
 */
export interface HRDataQualityIssue {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName?: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'WARNING' | 'INFO';
  issueType:
    | 'MISSING_EMERGENCY_CONTACT'
    | 'MISSING_NATIONAL_ID'
    | 'EXPIRED_CONTRACT'
    | 'OVERDUE_PROBATION_REVIEW'
    | 'UNASSIGNED_REPORTING_MANAGER'
    | 'MISSING_WORK_EMAIL'
    | 'UNLINKED_SYSTEM_USER'
    | 'PENDING_BACKGROUND_CHECK'
    | 'BACKGROUND_CHECK_PENDING'
    | 'PROBATION_OVERDUE'
    | 'ONBOARDING_INCOMPLETE';
  description: string;
  suggestedAction?: string;
  remedyActionUrl?: string;
  detectedAt?: string;
}

/**
 * Department type extension for HR
 */
export type DepartmentType = 'ACADEMIC' | 'ADMINISTRATIVE' | 'OPERATIONS' | 'SUPPORT';

export type LifecycleEvent = EmployeeLifecycleEvent;
export type HRDashboardStats = HRAnalyticsSummary;
export interface PaginatedEmployeesResponse {
  data: Employee[];
  employees?: Employee[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

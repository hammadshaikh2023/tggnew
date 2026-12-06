/**
 * The Great Garden School OS - Phase 7D: Student Academic Enrollment, Class Rosters,
 * Section Assignments, Roll Number Management & Transfer Models
 */

export type EnrollmentStatus =
  | 'draft'
  | 'pending'
  | 'active'
  | 'suspended'
  | 'transferred'
  | 'withdrawn'
  | 'completed'
  | 'cancelled'
  | 'archived';

export type EnrollmentType =
  | 'new_admission'
  | 'academic_promotion'
  | 'section_change'
  | 'class_transfer'
  | 'campus_transfer'
  | 'administrative_correction'
  | 'parent_request'
  | 'capacity_adjustment'
  | 'special_placement'
  | 're_enrollment'
  | 'other';

export type TransferType = 'section_transfer' | 'class_transfer' | 'campus_transfer';

export type EnrollmentChangeRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface StudentEnrollmentRecord {
  id: string; // e.g. "enr_2026_001"
  studentId: string;
  studentName: string;
  studentAvatarUrl?: string;
  admissionNumber: string;
  gender?: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  classId: string;
  className: string;
  classCode?: string;
  sectionId: string;
  sectionName: string;
  sectionCode?: string;
  rollNumber: string; // e.g. "01", "10A-14", "G7A-001"
  status: EnrollmentStatus;
  enrollmentDate: string; // YYYY-MM-DD
  effectiveStartDate: string; // YYYY-MM-DD
  effectiveEndDate?: string; // YYYY-MM-DD
  enrollmentType: EnrollmentType;
  reason?: string;
  notes?: string;
  house?: string;
  transportEnrolled?: boolean;
  hostelResident?: boolean;
  primaryGuardianName?: string;
  primaryGuardianPhone?: string;
  primaryGuardianEmail?: string;
  primaryGuardianRelationship?: string;
  primaryClassTeacherName?: string;
  createdBy: string;
  createdByName?: string;
  updatedBy?: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
  isArchived: boolean;
}

export interface EnrollmentTimelineEntry {
  id: string;
  enrollmentId: string;
  academicYear: string;
  academicYearId: string;
  campusName: string;
  campusId: string;
  className: string;
  classId: string;
  sectionName: string;
  sectionId: string;
  rollNumber: string;
  status: EnrollmentStatus;
  startDate: string;
  endDate?: string;
  reason?: string;
  notes?: string;
  isCurrent: boolean;
  enrollmentType?: EnrollmentType;
}

export interface EnrollmentChangeRequest {
  id: string; // "req_enr_001"
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  currentEnrollmentId: string;
  currentCampusId: string;
  currentCampusName: string;
  currentClassId: string;
  currentClassName: string;
  currentSectionId: string;
  currentSectionName: string;
  currentRollNumber: string;
  targetCampusId: string;
  targetCampusName: string;
  targetClassId: string;
  targetClassName: string;
  targetSectionId: string;
  targetSectionName: string;
  targetRollNumber?: string;
  transferType: TransferType;
  effectiveDate: string;
  reason: string;
  notes?: string;
  status: EnrollmentChangeRequestStatus;
  requestedByUserId: string;
  requestedByUserName: string;
  requestedByName?: string;
  requestedByRole: string;
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RollNumberHistory {
  id: string;
  organizationId: string;
  campusId: string;
  academicYearId: string;
  academicYearName: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  enrollmentId: string;
  oldRollNumber: string;
  newRollNumber: string;
  reason: string;
  changedByUserId: string;
  changedByUserName: string;
  changedAt: string;
}

export interface SectionRosterStudentItem {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  studentAvatarUrl?: string;
  gender?: string;
  admissionNumber: string;
  rollNumber: string;
  enrollmentStatus: EnrollmentStatus;
  enrollmentDate: string;
  effectiveStartDate: string;
  effectiveEndDate?: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  guardianRelationship: string;
  attendanceRate?: number;
  feeStatus?: string;
  gpa?: number;
  house?: string;
}

export interface SectionRosterSummary {
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  sectionCode: string;
  roomNumber?: string;
  capacity: number;
  enrolledCount: number;
  availableCapacity: number;
  capacityStatus: 'available' | 'full' | 'over_capacity';
  primaryTeacherName?: string;
  assistantTeacherName?: string;
  students: SectionRosterStudentItem[];
}

export interface CreateEnrollmentPayload {
  studentId: string;
  academicYearId: string;
  campusId: string;
  classId: string;
  sectionId: string;
  rollNumber?: string;
  status?: EnrollmentStatus;
  enrollmentDate?: string;
  effectiveStartDate?: string;
  effectiveEndDate?: string;
  enrollmentType?: EnrollmentType;
  reason?: string;
  notes?: string;
  house?: string;
  transportEnrolled?: boolean;
  hostelResident?: boolean;
}

export interface BulkEnrollPayload {
  studentIds: string[];
  academicYearId: string;
  campusId: string;
  classId: string;
  sectionId: string;
  status?: EnrollmentStatus;
  enrollmentDate?: string;
  effectiveStartDate?: string;
  enrollmentType?: EnrollmentType;
  autoAssignRollNumbers?: boolean;
  rollNumberPrefix?: string;
  startingRollNumber?: number;
  reason?: string;
  notes?: string;
}

export interface TransferStudentPayload {
  enrollmentId: string;
  targetCampusId: string;
  targetClassId: string;
  targetSectionId: string;
  targetRollNumber?: string;
  effectiveDate: string;
  transferType: TransferType;
  reason: string;
  notes?: string;
}

export interface AutoAssignRollNumbersPayload {
  academicYearId: string;
  campusId: string;
  classId: string;
  sectionId: string;
  mode: 'sequential_numeric' | 'custom_prefix' | 'preserve_and_fill';
  prefix?: string; // e.g. "G10A-" or "10A-"
  startingNumber?: number; // e.g. 1
  zeroPadding?: number; // e.g. 2 -> "01", 3 -> "001"
  sortBy: 'admission_number' | 'alphabetical' | 'current_roll';
  sortDirection?: 'asc' | 'desc';
}

export interface EnrollmentFilterParams {
  organizationId?: string;
  campusId?: string;
  academicYearId?: string;
  classId?: string;
  sectionId?: string;
  status?: EnrollmentStatus | 'all';
  search?: string;
  enrollmentType?: EnrollmentType | 'all';
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface PaginatedEnrollmentResult {
  enrollments: StudentEnrollmentRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface EnrollmentStatsSummary {
  totalStudents: number;
  totalEnrolled: number;
  activeEnrollments: number;
  pendingEnrollments: number;
  pendingRequests: number;
  unassignedStudents: number;
  unassignedCount: number;
  transferredCount: number;
  transferredEnrollments: number;
  withdrawnCount: number;
  fullSectionsCount: number;
  overCapacitySectionsCount: number;
  totalCapacity: number;
  occupancyPercentage: number;
  capacityWarnings: Array<{
    sectionId: string;
    sectionName: string;
    className: string;
    capacity: number;
    enrolledCount: number;
    type: 'full' | 'over_capacity';
  }>;
  studentsByCampus: Array<{ campusId: string; campusName: string; count: number }>;
  studentsByClass: Array<{ classId: string; className: string; count: number }>;
  recentChanges: Array<{
    id: string;
    studentName: string;
    action: string;
    details: string;
    timestamp: string;
  }>;
}

export interface EnrollmentImportRow {
  rowNumber: number;
  admissionNumber: string;
  studentName: string;
  academicYear: string;
  campus: string;
  className: string;
  sectionName: string;
  rollNumber: string;
  enrollmentDate: string;
  status: string;
  isValid: boolean;
  errors: string[];
  isDuplicate: boolean;
}

export interface EnrollmentImportPreview {
  totalRows: number;
  validRowsCount: number;
  invalidRowsCount: number;
  duplicateRowsCount: number;
  rows: EnrollmentImportRow[];
  validationErrors: string[];
}

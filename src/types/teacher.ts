/**
 * The Great Garden School OS - Complete Teacher & Faculty Management Types
 * Multi-tenant, campus-isolated relational domain models for teachers, departments,
 * designations, class/subject assignments, timetables, attendance, leave, performance,
 * documents, and teacher portal foundation.
 */

export type EmploymentType =
  | 'Full Time'
  | 'Part Time'
  | 'Contract'
  | 'Visiting'
  | 'Substitute'
  | 'Temporary';

export type EmploymentStatus =
  | 'Pending'
  | 'Active'
  | 'On Leave'
  | 'Suspended'
  | 'Inactive'
  | 'Resigned'
  | 'Terminated'
  | 'Retired';

export type TeacherRoleInClass =
  | 'Subject Teacher'
  | 'Class Teacher'
  | 'Assistant Teacher'
  | 'Substitute Teacher'
  | 'Coordinator';

export type TeacherDocumentType =
  | 'id_card'
  | 'passport'
  | 'degree'
  | 'certificate'
  | 'experience_letter'
  | 'contract'
  | 'resume'
  | 'other';

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';

export type TeacherAttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'Half Day'
  | 'Leave'
  | 'Excused';

export interface QualificationItem {
  id: string;
  degree: string;
  institution: string;
  fieldOfStudy: string;
  yearCompleted: number;
  gradeOrGpa?: string;
  documentUrl?: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuingOrganization: string;
  issueDate: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
}

export interface TeacherEmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  alternatePhone?: string;
  address?: string;
}

export interface TeacherDocument {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  title: string;
  documentType: TeacherDocumentType;
  fileName: string;
  fileSize: number; // in bytes
  fileUrl: string;
  mimeType: string;
  isVerified: boolean;
  uploadedAt: string;
  expiryDate?: string;
  uploadedById?: string;
  uploadedByName?: string;
}

export interface TeacherSubjectSpecialization {
  id: string;
  subjectName: string;
  subjectCode: string;
  category: 'Core' | 'Elective' | 'Science' | 'Language' | 'Arts' | 'Physical' | 'STEM';
  isPrimary: boolean;
  yearsTeaching: number;
}

export interface TeacherSubjectAssignment {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  teacherId: string;
  teacherName: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  academicYearId: string;
  academicYearName: string;
  gradeLevel: string; // e.g. "Grade 10"
  classSectionId: string;
  classSectionName: string; // e.g. "10-A"
  periodsPerWeek: number;
  assignedAt: string;
  assignedById: string;
  assignedByName: string;
}

export interface TeacherClassAssignment {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  teacherId: string;
  teacherName: string;
  classSectionId: string;
  classSectionName: string;
  gradeLevel: string;
  academicYearId: string;
  academicYearName: string;
  role: TeacherRoleInClass;
  isPrimaryClassTeacher: boolean;
  assignedAt: string;
  roomNumber?: string;
}

export interface TeacherTimetablePeriod {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  academicYearId: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  periodNumber: number;
  periodName: string; // e.g. "Period 1"
  startTime: string; // "08:30"
  endTime: string; // "09:20"
  classSectionId: string;
  classSectionName: string; // "10-A"
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  roomNumber: string;
}

export interface TeacherAttendanceRecord {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  date: string; // "YYYY-MM-DD"
  status: TeacherAttendanceStatus;
  checkInTime?: string; // "08:14"
  checkOutTime?: string; // "16:05"
  workingHours?: number;
  notes?: string;
  recordedById: string;
  recordedByName: string;
  recordedAt: string;
}

export interface TeacherLeaveType {
  id: string;
  organizationId: string;
  name: string; // "Annual", "Sick", "Casual", "Emergency", "Maternity", "Unpaid"
  code: string;
  daysAllowedPerYear: number;
  isPaid: boolean;
  description: string;
  status: 'Active' | 'Inactive';
}

export interface TeacherLeaveRequest {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  departmentName: string;
  leaveTypeId: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  appliedAt: string;
  reviewedById?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  attachmentUrl?: string;
}

export interface TeacherLeaveBalance {
  leaveTypeId: string;
  leaveTypeName: string;
  totalAllowed: number;
  used: number;
  pending: number;
  remaining: number;
}

export interface TeacherPerformanceReview {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  academicYear: string;
  period: string; // "Fall 2026", "Annual 2025-2026"
  reviewerId: string;
  reviewerName: string;
  attendanceScore: number; // out of 100
  punctualityScore: number; // out of 100
  classCompletionRate: number; // %
  homeworkCompletionRate: number; // %
  studentSatisfactionScore: number; // out of 10
  classroomObservationScore: number; // out of 100
  observationNotes: string;
  strengths: string[];
  areasForGrowth: string[];
  goals: string[];
  overallRating: number; // 1 to 5 stars
  reviewedAt: string;
}

export interface Department {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  name: string; // e.g. "Science & STEM", "Mathematics"
  code: string; // "STEM", "MATH"
  description: string;
  type?: 'ACADEMIC' | 'ADMINISTRATIVE' | 'OPERATIONS' | 'SUPPORT';
  headOfDepartmentId?: string;
  headOfDepartmentName?: string;
  status: 'Active' | 'Inactive';
  teacherCount?: number;
  staffCount?: number;
  subjectCount?: number;
  sequence?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Designation {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string; // e.g. "Senior Teacher", "Head of Department", "Principal"
  code: string; // "SNR_TCH", "HOD"
  description: string;
  departmentId?: string;
  departmentName?: string;
  staffCategory?: string;
  status: 'Active' | 'Inactive';
  teacherCount?: number;
  staffCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Teacher {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  employeeId: string; // e.g. "EMP-2021-084" (unique per org)

  // Personal Info
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  fullName: string;
  avatarUrl: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  nationality: string;
  email: string;
  phone: string;
  alternatePhone?: string;

  // Address
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };

  // Employment
  departmentId: string;
  departmentName: string;
  designationId: string;
  designationName: string;
  employmentType: EmploymentType;
  joiningDate: string;
  contractStartDate?: string;
  contractEndDate?: string;
  employmentStatus: EmploymentStatus;
  reportingManagerId?: string;
  reportingManagerName?: string;
  workEmail: string;

  // Academic / Professional
  highestQualification: string;
  qualifications: QualificationItem[];
  certifications: CertificationItem[];
  specialization: string;
  yearsOfExperience: number;
  previousInstitution?: string;
  bio: string;

  // Specializations & Assignments
  subjectSpecializations: TeacherSubjectSpecialization[];
  assignedSubjects: TeacherSubjectAssignment[];
  assignedClasses: TeacherClassAssignment[];

  // Documents
  documents: TeacherDocument[];

  // Emergency Contact
  emergencyContact: TeacherEmergencyContact;

  // Account / Portal Linkage
  userId?: string;
  portalAccessEnabled: boolean;
  inviteStatus: 'Active' | 'Invited' | 'Not Invited';
  lastLoginAt?: string;

  // Metrics Cache
  weeklyPeriodsCount: number;
  attendanceRate: number; // e.g. 97.5%
  pendingHomeworkReviews: number;
  upcomingExamsCount: number;

  createdAt: string;
  updatedAt: string;
}

export interface TeacherFilterParams {
  search?: string;
  campusId?: string;
  departmentId?: string;
  designationId?: string;
  employmentStatus?: EmploymentStatus | 'all';
  employmentType?: EmploymentType | 'all';
  subjectName?: string;
  assignedClass?: string;
  academicYear?: string;
  joiningDateStart?: string;
  joiningDateEnd?: string;
  page: number;
  pageSize: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface PaginatedTeachersResponse {
  teachers: Teacher[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    total: number;
    active: number;
    inactive: number;
    pending: number;
    onLeave: number;
  };
}

export interface TeacherStudyMaterial {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  title: string;
  description: string;
  subjectId: string;
  subjectName: string;
  classSectionId: string;
  classSectionName: string;
  materialType: 'pdf' | 'document' | 'presentation' | 'image' | 'video_link' | 'other';
  fileUrl: string;
  fileName?: string;
  fileSize?: number;
  publishedAt: string;
  isArchived: boolean;
  downloadsCount: number;
}

export interface TeacherHomeworkItem {
  id: string;
  organizationId: string;
  campusId: string;
  teacherId: string;
  teacherName: string;
  title: string;
  subjectName: string;
  classSectionName: string;
  description: string;
  instructions?: string;
  attachments?: { name: string; url: string; size: number }[];
  issueDate: string;
  dueDate: string;
  totalMarks: number;
  submissionsCount: number;
  totalStudents: number;
  status: 'Draft' | 'Published' | 'Graded' | 'Closed';
}

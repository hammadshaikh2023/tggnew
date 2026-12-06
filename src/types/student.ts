/**
 * The Great Garden School OS - Complete Student Management Types
 * Multi-tenant, campus-isolated, relational domain models for students, guardians,
 * enrollments, documents, certificates, promotions, transfers, and medical profiles.
 */

export type StudentStatus =
  | 'draft'
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'active'
  | 'inactive'
  | 'archived'
  | 'graduated'
  | 'transferred';

export type Gender = 'Male' | 'Female' | 'Other' | 'Prefer not to say';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';

export type GuardianRelationship =
  | 'Father'
  | 'Mother'
  | 'Legal Guardian'
  | 'Grandparent'
  | 'Uncle/Aunt'
  | 'Foster Parent'
  | 'Sibling'
  | 'Other';

export interface Guardian {
  id: string;
  organizationId: string;
  campusId: string;
  fullName: string;
  relationship: GuardianRelationship;
  email: string;
  phone: string;
  alternatePhone?: string;
  occupation?: string;
  employer?: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  isPrimary: boolean;
  isEmergencyContact: boolean;
  canPickup: boolean;
  portalAccessEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentGuardianRelation {
  id: string;
  studentId: string;
  guardianId: string;
  relationship: GuardianRelationship;
  isPrimary: boolean;
  isEmergencyContact: boolean;
  canPickup: boolean;
  guardian: Guardian;
}

export interface StudentEnrollmentHistory {
  id: string;
  studentId: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYear: string;
  gradeLevel: string;
  classSectionId: string;
  classSectionName: string;
  rollNumber: string;
  startDate: string;
  endDate?: string;
  promotionStatus: 'Promoted' | 'Retained' | 'In Progress' | 'Graduated' | 'Transferred';
  gpa?: number;
  attendanceRate?: number;
  remarks?: string;
}

export interface StudentDocument {
  id: string;
  organizationId: string;
  studentId: string;
  title: string;
  documentType:
    | 'birth_certificate'
    | 'previous_transcript'
    | 'transfer_certificate'
    | 'national_id'
    | 'immunization_record'
    | 'parent_id'
    | 'passport'
    | 'admission_form'
    | 'other';
  fileName: string;
  fileSize: number; // in bytes
  mimeType: string;
  uploadedByUserId: string;
  uploadedByUserName: string;
  uploadedAt: string;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  securityLevel: 'public' | 'staff_only' | 'admin_medical_only';
  downloadUrl: string;
}

export type CertificateType =
  | 'bonafide'
  | 'character'
  | 'enrollment'
  | 'transfer_certificate'
  | 'graduation'
  | 'achievement'
  | 'attendance_award';

export interface StudentCertificate {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  certificateNumber: string; // e.g. TGG-CERT-2026-0042
  certificateType: CertificateType;
  title: string;
  issuedDate: string;
  validUntil?: string;
  signatoryName: string;
  signatoryDesignation: string;
  templateTheme: 'classic' | 'modern' | 'formal' | 'gold_crest';
  customRemarks?: string;
  verificationQrHash: string; // cryptographically verifiable hash
  issuedByUserId: string;
  issuedByUserName: string;
  status: 'issued' | 'revoked' | 'draft';
}

export interface StudentMedicalProfile {
  id: string;
  studentId: string;
  organizationId: string;
  bloodGroup: BloodGroup;
  allergies: string[];
  chronicConditions: string[];
  dietaryRestrictions: string[];
  medications: {
    name: string;
    dosage: string;
    timing: string;
    administeredAtSchool: boolean;
  }[];
  emergencyInstructions: string;
  primaryPhysicianName?: string;
  primaryPhysicianPhone?: string;
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
  vaccinationRecords: {
    vaccineName: string;
    doseNumber: number;
    administeredDate: string;
    verified: boolean;
  }[];
  lastUpdated: string;
  updatedBy: string;
}

export interface StudentTransportAssignment {
  enrolled: boolean;
  routeId?: string;
  routeName?: string;
  vehicleNumber?: string;
  pickupStop?: string;
  pickupTime?: string;
  dropStop?: string;
  dropTime?: string;
  driverName?: string;
  driverPhone?: string;
}

export interface StudentHostelAssignment {
  resident: boolean;
  hostelBlockId?: string;
  hostelBlockName?: string;
  roomNumber?: string;
  bedNumber?: string;
  wardenName?: string;
  wardenPhone?: string;
  curfewTime?: string;
  mealPlanType?: string;
}

export interface Student {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  admissionNumber: string; // "TGG-2026-0842"
  rollNumber: string; // "10A-14"
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredName?: string;
  fullName: string;
  gender: Gender;
  dateOfBirth: string;
  bloodGroup?: BloodGroup;
  nationality: string;
  religion?: string; // Optional if school enabled
  avatarUrl?: string;
  
  // Contact
  email?: string;
  phone?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;

  // Academic Placement
  academicYear: string;
  gradeLevel: string; // e.g. "Grade 10"
  classSectionId: string;
  classSectionName: string; // e.g. "Section 10-A"
  currentClassId?: string;
  currentSectionId?: string;
  admissionDate: string;
  status: StudentStatus;
  previousSchool?: string;
  previousGrade?: string;
  previousAcademicPercentage?: number;

  // Relationships & Aux
  guardians: StudentGuardianRelation[];
  medicalProfile?: StudentMedicalProfile;
  transport?: StudentTransportAssignment;
  hostel?: StudentHostelAssignment;
  enrollmentHistory: StudentEnrollmentHistory[];
  documents: StudentDocument[];
  certificates: StudentCertificate[];

  // Quick stats
  attendanceRate: number; // e.g. 96.5%
  feeStatus: 'paid' | 'partial' | 'overdue' | 'waived';
  feeBalanceDue: number; // e.g. 0 or 450
  gpa: number; // e.g. 3.92
  
  // Timestamps & Soft-delete
  createdAt: string;
  updatedAt: string;
  isArchived: boolean;
  archivedAt?: string;
  archivedReason?: string;
}

export interface StudentFilterParams {
  search?: string;
  campusId?: string;
  academicYear?: string;
  gradeLevel?: string;
  classSectionId?: string;
  gender?: Gender;
  status?: StudentStatus | 'all';
  feeStatus?: 'paid' | 'partial' | 'overdue' | 'all';
  transportStatus?: 'enrolled' | 'none' | 'all';
  hostelStatus?: 'resident' | 'day_scholar' | 'all';
  minAttendance?: number;
  maxAttendance?: number;
  admissionDateFrom?: string;
  admissionDateTo?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface PaginatedStudentResult {
  students: Student[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface StudentPromotionPayload {
  studentIds: string[];
  targetAcademicYear: string;
  targetGradeLevel: string;
  targetClassSectionId: string;
  targetClassSectionName: string;
  promotionAction: 'Promote' | 'Retain' | 'Graduate';
  effectiveDate: string;
  remarks?: string;
}

export interface StudentTransferPayload {
  studentId: string;
  transferType: 'internal_campus' | 'class_section' | 'external_school';
  targetCampusId?: string;
  targetCampusName?: string;
  targetClassSectionId?: string;
  targetClassSectionName?: string;
  destinationSchoolName?: string;
  reason: string;
  effectiveDate: string;
  issueTransferCertificate: boolean;
}

export interface StudentImportRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  admissionNumber: string;
  rollNumber: string;
  gradeLevel: string;
  classSection: string;
  gender: string;
  dateOfBirth: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  address: string;
  campus: string;
  isValid: boolean;
  errors: string[];
  isDuplicate: boolean;
}

export interface StudentImportPreview {
  totalRows: number;
  validRowsCount: number;
  invalidRowsCount: number;
  duplicateRowsCount: number;
  rows: StudentImportRow[];
  validationErrors: string[];
}

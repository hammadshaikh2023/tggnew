/**
 * The Great Garden School OS - Student Official Records & Lifecycle Transitions (Phase 17C)
 * Multi-tenant, campus-isolated domain models for:
 * - Student Official Documents, Types, Verification & Versioning
 * - Official Certificates, Templates, Numbering & Public QR Verification
 * - Student ID Cards, Front/Back Printing, RFID/NFC/Barcode & Replacement
 * - Internal Campus Transfers & Inter-School Transfer-Out
 * - Exit & Multi-Department Clearance Matrix (Finance, Transport, Library, Academic, Admin)
 * - Withdrawal Workflow & Finalization
 * - Alumni Foundation & Linkage to Canonical Student Identity
 */

export type DocumentCategory =
  | 'identification'
  | 'academic_prior'
  | 'medical_clearance_ref'
  | 'legal_consent'
  | 'institutional'
  | 'transfer_exit'
  | 'other';

export type DocumentVerificationStatus =
  | 'uploaded'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'resubmission_required';

export type DocumentVisibilityScope =
  | 'public_internal'
  | 'restricted'
  | 'confidential'
  | 'highly_confidential';

export type DocumentSourceDomain =
  | 'ADMISSIONS'
  | 'STUDENT'
  | 'HEALTH'
  | 'STUDENT_SERVICES'
  | 'ACADEMIC'
  | 'FINANCE'
  | 'TRANSPORT'
  | 'LIBRARY'
  | 'EXTERNAL_UPLOAD'
  | 'OTHER';

export interface StudentDocumentTypeConfig {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string;
  category: DocumentCategory;
  isRequired: boolean;
  isStudentVisible: boolean;
  isParentVisible: boolean;
  isAdminVisible: boolean;
  expirySupported: boolean;
  defaultExpiryDays?: number;
  verificationRequired: boolean;
  printable: boolean;
  retentionPolicyYears: number;
  createdAt: string;
}

export interface DocumentVersionSnapshot {
  versionNumber: number;
  fileName: string;
  fileReference: string;
  fileSize: number;
  mimeType: string;
  uploadedByUserId: string;
  uploadedByUserName: string;
  uploadedAt: string;
  changeSummary?: string;
  verificationStatus: DocumentVerificationStatus;
}

export interface StudentOfficialDocument {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string; // Canonical studentId
  studentName: string;
  admissionNumber: string;
  academicYearId: string;
  classId?: string;
  sectionId?: string;
  documentTypeId: string;
  documentTypeCode: string;
  documentTypeName: string;
  title: string;
  description?: string;
  fileReference: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  version: number;
  versionHistory: DocumentVersionSnapshot[];
  issuedDate?: string;
  expiryDate?: string;
  verificationStatus: DocumentVerificationStatus;
  visibilityScope: DocumentVisibilityScope;
  verifiedByUserId?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  sourceDomain: DocumentSourceDomain;
  sourceReference?: string;
  uploadedByUserId: string;
  uploadedByUserName: string;
  uploadedByUserRole: string;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------
// Certificates
// ----------------------------------------------------------------------

export type OfficialCertificateType =
  | 'enrollment'
  | 'bonafide'
  | 'character'
  | 'transfer_certificate'
  | 'school_leaving'
  | 'attendance_award'
  | 'academic_completion'
  | 'participation'
  | 'custom';

export type CertificateTemplateTheme =
  | 'classic'
  | 'modern'
  | 'formal'
  | 'gold_crest'
  | 'academic';

export interface CertificateTemplate {
  id: string;
  organizationId: string;
  name: string;
  certificateType: OfficialCertificateType;
  theme: CertificateTemplateTheme;
  title: string;
  headerHtml?: string;
  bodyTemplate: string; // supports {{student_name}}, {{admission_number}}, {{class_grade}}, etc.
  signatoryName: string;
  signatoryRole: string;
  signatureUrl?: string;
  sealUrl?: string;
  watermarkText?: string;
  qrVerificationEnabled: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OfficialCertificate {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string; // Canonical student reference
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  classSectionName: string;
  academicYear: string;
  certificateNumber: string; // e.g. TGG-CERT-2026-000101
  certificateType: OfficialCertificateType;
  templateId?: string;
  title: string;
  bodyText: string;
  issuedDate: string;
  validUntil?: string;
  signatoryName: string;
  signatoryRole: string;
  templateTheme: CertificateTemplateTheme;
  customRemarks?: string;
  verificationQrHash: string; // Cryptographic hash
  verificationUrl: string;
  status: 'issued' | 'revoked' | 'draft';
  revokedAt?: string;
  revokedByUserId?: string;
  revokedByName?: string;
  revocationReason?: string;
  issuedByUserId: string;
  issuedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateVerificationResult {
  isValid: boolean;
  certificate?: OfficialCertificate;
  verifiedAt: string;
  message: string;
}

// ----------------------------------------------------------------------
// Student ID Cards
// ----------------------------------------------------------------------

export type IdCardType = 'standard' | 'library' | 'transport' | 'temporary';

export type IdCardStatus =
  | 'issued'
  | 'active'
  | 'expired'
  | 'lost'
  | 'damaged'
  | 'replaced'
  | 'revoked';

export interface StudentIdCard {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  classSectionName: string;
  academicYear: string;
  cardNumber: string; // e.g. TGG-ID-2026-0042
  cardType: IdCardType;
  issueDate: string;
  expiryDate: string;
  status: IdCardStatus;
  reprintCount: number;
  bloodGroup: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  photoUrl: string;
  barcodeData: string;
  qrData: string;
  nfcChipId?: string;
  replacementReason?: 'lost' | 'damaged' | 'photo_update' | 'grade_change';
  previousCardId?: string;
  replacementFeeCharged?: boolean;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------
// Transfers & Withdrawals
// ----------------------------------------------------------------------

export type TransferType = 'internal_campus' | 'class_section' | 'external_school';

export type TransferRequestStatus =
  | 'submitted'
  | 'under_review'
  | 'clearance_in_progress'
  | 'approved'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export interface StudentTransferRequest {
  id: string;
  organizationId: string;
  sourceCampusId: string;
  sourceCampusName: string;
  targetCampusId?: string;
  targetCampusName?: string;
  destinationSchoolName?: string;
  destinationSchoolCity?: string;
  destinationSchoolCountry?: string;
  transferType: TransferType;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  currentClassSectionName: string;
  targetClassSectionName?: string;
  reason: string;
  effectiveDate: string;
  status: TransferRequestStatus;
  issueTransferCertificate: boolean;
  transferCertificateId?: string;
  clearanceId?: string;
  requestedByUserId: string;
  requestedByName: string;
  reviewerNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ClearanceDepartment =
  | 'finance'
  | 'transport'
  | 'library'
  | 'academic'
  | 'administration';

export type ClearanceStatus = 'pending' | 'cleared' | 'waived' | 'blocked';

export interface DepartmentClearanceItem {
  department: ClearanceDepartment;
  status: ClearanceStatus;
  checkedAt?: string;
  checkedByUserId?: string;
  checkedByName?: string;
  itemsPending?: string[];
  remarks?: string;
  waiverReason?: string;
}

export interface ExitClearanceRecord {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  requestType: 'transfer' | 'withdrawal' | 'graduation';
  requestId: string;
  overallStatus: 'pending' | 'in_progress' | 'cleared' | 'blocked';
  departments: {
    finance: DepartmentClearanceItem;
    transport: DepartmentClearanceItem;
    library: DepartmentClearanceItem;
    academic: DepartmentClearanceItem;
    administration: DepartmentClearanceItem;
  };
  remarks?: string;
  finalClearedAt?: string;
  finalClearedByUserId?: string;
  finalClearedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export type WithdrawalReasonCategory =
  | 'relocation'
  | 'financial'
  | 'medical'
  | 'dissatisfaction'
  | 'other_school'
  | 'completed'
  | 'other';

export type WithdrawalStatus =
  | 'submitted'
  | 'under_review'
  | 'clearance_in_progress'
  | 'approved'
  | 'rejected'
  | 'finalized'
  | 'cancelled';

export interface StudentWithdrawalRequest {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classSectionName: string;
  academicYear: string;
  reasonCategory: WithdrawalReasonCategory;
  detailedReason: string;
  requestedBy: 'parent' | 'school';
  parentId?: string;
  parentName?: string;
  effectiveDate: string;
  status: WithdrawalStatus;
  clearanceId?: string;
  transferCertificateId?: string;
  archivedAt?: string;
  alumniId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------
// Alumni Foundation
// ----------------------------------------------------------------------

export type AlumniExitType = 'graduated' | 'transferred_out' | 'withdrawn';

export interface AlumniHigherEducation {
  institution: string;
  degree: string;
  major: string;
  graduationYear?: number;
}

export interface AlumniEmployment {
  organization: string;
  roleTitle: string;
  industry: string;
  location?: string;
}

export interface AlumniProfile {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  studentId: string; // Canonical linkage to original student
  admissionNumber: string;
  fullName: string;
  graduatingClass: string; // e.g. "Class of 2026"
  graduationYear: number;
  lastGradeLevel: string;
  exitType: AlumniExitType;
  email: string;
  phone: string;
  avatarUrl?: string;
  currentCity?: string;
  currentCountry?: string;
  higherEducation?: AlumniHigherEducation[];
  currentEmployment?: AlumniEmployment;
  achievements?: string[];
  directoryPrivacy: 'public' | 'alumni_only' | 'private';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------
// Dashboard & Analytics
// ----------------------------------------------------------------------

export interface Phase17cDashboardMetrics {
  totalOfficialDocuments: number;
  documentsPendingVerification: number;
  documentsExpiringIn30Days: number;
  documentsExpired: number;
  complianceRatePercentage: number;
  totalCertificatesIssued: number;
  certificatesRevoked: number;
  activeIdCards: number;
  idCardsReplaced: number;
  pendingTransfersCount: number;
  pendingWithdrawalsCount: number;
  activeClearanceCount: number;
  totalAlumniRegistered: number;
}

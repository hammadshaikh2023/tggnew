/**
 * The Great Garden School OS - Student Official Documents & Verification Engine (Phase 17C)
 * Multi-tenant, campus-isolated service managing:
 * - Configurable student document types & retention policies
 * - Versioned document uploads with audit preservation
 * - Strict verification workflows (Uploaded -> Under Review -> Verified / Rejected)
 * - Expiry warnings calculation (90, 60, 30, 14, 7 days, expired)
 * - Visibility scoping (Public Internal, Restricted, Confidential, Highly Confidential)
 * - Protection boundary preventing leakage into Health / Safeguarding
 */

import {
  StudentDocumentTypeConfig,
  StudentOfficialDocument,
  DocumentVerificationStatus,
  DocumentVisibilityScope,
  DocumentSourceDomain,
  DocumentVersionSnapshot,
} from '../../types/studentOfficialRecords';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from './studentService';
import {
  SEED_DOCUMENT_TYPES,
  SEED_OFFICIAL_DOCUMENTS,
} from '../../db/officialRecordsSeeds';

const STORAGE_KEYS = {
  DOCUMENT_TYPES: 'tgg_student_document_types_v1',
  DOCUMENTS: 'tgg_student_official_documents_v1',
};

export class StudentOfficialDocumentService {
  private static instance: StudentOfficialDocumentService;
  private documentTypes: StudentDocumentTypeConfig[] = [];
  private documents: StudentOfficialDocument[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadState();
  }

  public static getInstance(): StudentOfficialDocumentService {
    if (!StudentOfficialDocumentService.instance) {
      StudentOfficialDocumentService.instance = new StudentOfficialDocumentService();
    }
    return StudentOfficialDocumentService.instance;
  }

  private loadState(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const storedTypes = localStorage.getItem(STORAGE_KEYS.DOCUMENT_TYPES);
        this.documentTypes = storedTypes ? JSON.parse(storedTypes) : [...SEED_DOCUMENT_TYPES];

        const storedDocs = localStorage.getItem(STORAGE_KEYS.DOCUMENTS);
        this.documents = storedDocs ? JSON.parse(storedDocs) : [...SEED_OFFICIAL_DOCUMENTS];
      } else {
        this.documentTypes = [...SEED_DOCUMENT_TYPES];
        this.documents = [...SEED_OFFICIAL_DOCUMENTS];
      }
    } catch (e) {
      console.warn('Error reading from localStorage in StudentOfficialDocumentService, fallback to seeds:', e);
      this.documentTypes = [...SEED_DOCUMENT_TYPES];
      this.documents = [...SEED_OFFICIAL_DOCUMENTS];
    }
  }

  private persist(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(STORAGE_KEYS.DOCUMENT_TYPES, JSON.stringify(this.documentTypes));
        localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(this.documents));
      }
    } catch (e) {
      console.warn('Error persisting in StudentOfficialDocumentService:', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  // ====================================================================
  // Document Types Configuration
  // ====================================================================

  public getDocumentTypes(session?: UserSession | null): StudentDocumentTypeConfig[] {
    return [...this.documentTypes];
  }

  public getDocumentTypeById(id: string): StudentDocumentTypeConfig | undefined {
    return this.documentTypes.find((t) => t.id === id || t.code === id);
  }

  public saveDocumentType(
    payload: Omit<StudentDocumentTypeConfig, 'id' | 'createdAt'> & { id?: string },
    session?: UserSession | null
  ): StudentDocumentTypeConfig {
    const isNew = !payload.id;
    const typeId = payload.id || `doctype_${Date.now()}`;
    const newConfig: StudentDocumentTypeConfig = {
      ...payload,
      id: typeId,
      createdAt: isNew ? new Date().toISOString() : (this.getDocumentTypeById(typeId)?.createdAt || new Date().toISOString()),
    };

    if (isNew) {
      this.documentTypes.push(newConfig);
    } else {
      const idx = this.documentTypes.findIndex((t) => t.id === typeId);
      if (idx !== -1) {
        this.documentTypes[idx] = newConfig;
      } else {
        this.documentTypes.push(newConfig);
      }
    }

    auditService.log({
      organizationId: payload.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'all',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: isNew ? 'DOCUMENT_TYPE_CREATED' : 'DOCUMENT_TYPE_UPDATED',
      entityType: 'DocumentType',
      entityId: typeId,
      entityName: payload.name,
      changesSummary: `${isNew ? 'Created' : 'Updated'} document type configuration: ${payload.name} (${payload.code})`,
      status: 'SUCCESS',
    });

    this.persist();
    return newConfig;
  }

  // ====================================================================
  // Official Student Documents & Access Control
  // ====================================================================

  public canAccessDocument(doc: StudentOfficialDocument, session?: UserSession | null): boolean {
    if (!session) return false;
    const role: string = session.activeRole;
    if (role === 'super_admin') return true;

    // Campus isolation
    if (session.campusId && doc.campusId && doc.campusId !== 'all' && session.campusId !== doc.campusId) {
      return false;
    }

    // Role-based visibility scoping
    if (
      role === 'school_admin' ||
      role === 'principal' ||
      role === 'vice_principal' ||
      role === 'academic_coordinator' ||
      role === 'admission_officer'
    ) {
      return true;
    }

    if (doc.visibilityScope === 'highly_confidential') {
      return role === 'school_admin' || role === 'principal';
    }

    if (doc.visibilityScope === 'confidential') {
      return role === 'school_admin' || role === 'principal' || role === 'counselor';
    }

    if (doc.visibilityScope === 'restricted') {
      if (role === 'teacher') return true;
      if (role === 'parent' || role === 'guardian') {
        const typeConfig = this.getDocumentTypeById(doc.documentTypeId);
        return typeConfig ? typeConfig.isParentVisible : true;
      }
      if (role === 'student') {
        const typeConfig = this.getDocumentTypeById(doc.documentTypeId);
        return typeConfig ? typeConfig.isStudentVisible : true;
      }
    }

    return true; // public_internal
  }

  public getDocuments(
    filters?: {
      studentId?: string;
      campusId?: string;
      documentTypeId?: string;
      verificationStatus?: DocumentVerificationStatus | 'all';
      sourceDomain?: DocumentSourceDomain | 'all';
      search?: string;
    },
    session?: UserSession | null
  ): StudentOfficialDocument[] {
    let list = [...this.documents];

    if (filters?.studentId) {
      list = list.filter((d) => d.studentId === filters.studentId);
    }

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((d) => d.campusId === filters.campusId || !d.campusId);
    }

    if (filters?.documentTypeId && filters.documentTypeId !== 'all') {
      list = list.filter((d) => d.documentTypeId === filters.documentTypeId || d.documentTypeCode === filters.documentTypeId);
    }

    if (filters?.verificationStatus && filters.verificationStatus !== 'all') {
      list = list.filter((d) => d.verificationStatus === filters.verificationStatus);
    }

    if (filters?.sourceDomain && filters.sourceDomain !== 'all') {
      list = list.filter((d) => d.sourceDomain === filters.sourceDomain);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.studentName.toLowerCase().includes(q) ||
          d.admissionNumber.toLowerCase().includes(q) ||
          d.fileName.toLowerCase().includes(q)
      );
    }

    // Filter by user session security permissions
    return list.filter((d) => this.canAccessDocument(d, session));
  }

  public getDocumentById(id: string, session?: UserSession | null): StudentOfficialDocument | undefined {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) return undefined;
    if (!this.canAccessDocument(doc, session)) return undefined;
    return doc;
  }

  // ====================================================================
  // Document Upload & Versioning
  // ====================================================================

  public uploadDocument(
    payload: {
      studentId: string;
      documentTypeId: string;
      title: string;
      description?: string;
      fileName: string;
      mimeType: string;
      fileSize: number;
      issuedDate?: string;
      expiryDate?: string;
      visibilityScope?: DocumentVisibilityScope;
      sourceDomain?: DocumentSourceDomain;
      sourceReference?: string;
      changeSummary?: string;
    },
    session?: UserSession | null
  ): StudentOfficialDocument {
    const student = studentService.getStudentById(payload.studentId);
    if (!student) throw new Error(`Canonical student with ID "${payload.studentId}" not found.`);

    const typeConfig = this.getDocumentTypeById(payload.documentTypeId);
    const typeName = typeConfig ? typeConfig.name : 'Official Document';
    const typeCode = typeConfig ? typeConfig.code : 'DOC_OTHER';

    // Check if an existing active document of this type exists for versioning
    const existing = this.documents.find(
      (d) => d.studentId === student.id && (d.documentTypeId === payload.documentTypeId || d.documentTypeCode === typeCode)
    );

    const fileRef = `vault/students/${student.id}/${payload.fileName.replace(/\s+/g, '_')}`;
    const timestamp = new Date().toISOString();

    if (existing) {
      // Archive current version into history
      const currentSnapshot: DocumentVersionSnapshot = {
        versionNumber: existing.version,
        fileName: existing.fileName,
        fileReference: existing.fileReference,
        fileSize: existing.fileSize,
        mimeType: existing.mimeType,
        uploadedByUserId: existing.uploadedByUserId,
        uploadedByUserName: existing.uploadedByUserName,
        uploadedAt: existing.updatedAt || existing.createdAt,
        changeSummary: payload.changeSummary || `Updated to version ${existing.version + 1}`,
        verificationStatus: existing.verificationStatus,
      };

      existing.version += 1;
      existing.versionHistory = [currentSnapshot, ...(existing.versionHistory || [])];
      existing.fileName = payload.fileName;
      existing.fileReference = fileRef;
      existing.fileSize = payload.fileSize;
      existing.mimeType = payload.mimeType;
      existing.title = payload.title;
      existing.description = payload.description || existing.description;
      existing.issuedDate = payload.issuedDate || existing.issuedDate;
      existing.expiryDate = payload.expiryDate || existing.expiryDate;
      existing.visibilityScope = payload.visibilityScope || existing.visibilityScope;
      existing.verificationStatus = typeConfig?.verificationRequired ? 'under_review' : 'verified';
      existing.updatedAt = timestamp;
      existing.uploadedByUserId = session?.userId || 'usr_staff';
      existing.uploadedByUserName = session?.fullName || 'Staff User';
      existing.uploadedByUserRole = (session?.activeRole as string) || 'school_admin';

      auditService.log({
        organizationId: student.organizationId,
        campusId: student.campusId,
        actorId: session?.userId || 'usr_staff',
        actorName: session?.fullName || 'Staff User',
        actorEmail: session?.email || 'staff@thegreatgarden.edu',
        actorRole: (session?.activeRole as any) || 'school_admin',
        action: 'DOCUMENT_VERSION_UPLOADED',
        entityType: 'StudentDocument',
        entityId: existing.id,
        entityName: payload.title,
        changesSummary: `Uploaded Version ${existing.version} of "${payload.title}" for ${student.fullName}. Change note: ${payload.changeSummary || 'None'}`,
        status: 'SUCCESS',
      });

      this.syncStudentLegacyDocuments(student.id);
      this.persist();
      return existing;
    }

    const docId = `doc_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
    const newDoc: StudentOfficialDocument = {
      id: docId,
      organizationId: student.organizationId,
      campusId: student.campusId,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      academicYearId: student.academicYear,
      classId: student.currentClassId || student.gradeLevel,
      sectionId: student.classSectionId,
      documentTypeId: typeConfig?.id || payload.documentTypeId,
      documentTypeCode: typeCode,
      documentTypeName: typeName,
      title: payload.title,
      description: payload.description,
      fileReference: fileRef,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      fileSize: payload.fileSize,
      version: 1,
      versionHistory: [],
      issuedDate: payload.issuedDate,
      expiryDate: payload.expiryDate,
      verificationStatus: typeConfig?.verificationRequired ? 'under_review' : 'verified',
      visibilityScope: payload.visibilityScope || 'restricted',
      sourceDomain: payload.sourceDomain || 'STUDENT',
      sourceReference: payload.sourceReference,
      uploadedByUserId: session?.userId || 'usr_staff',
      uploadedByUserName: session?.fullName || 'Staff User',
      uploadedByUserRole: (session?.activeRole as string) || 'school_admin',
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    this.documents.unshift(newDoc);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff User',
      actorEmail: session?.email || 'staff@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'DOCUMENT_UPLOADED',
      entityType: 'StudentDocument',
      entityId: newDoc.id,
      entityName: payload.title,
      changesSummary: `Uploaded new official record "${payload.title}" (${payload.fileName}) for student ${student.fullName}`,
      status: 'SUCCESS',
    });

    this.syncStudentLegacyDocuments(student.id);
    this.persist();
    return newDoc;
  }

  // ====================================================================
  // Document Verification Workflow
  // ====================================================================

  public verifyDocument(
    documentId: string,
    remarks?: string,
    session?: UserSession | null
  ): StudentOfficialDocument {
    const doc = this.documents.find((d) => d.id === documentId);
    if (!doc) throw new Error(`Document ${documentId} not found.`);

    doc.verificationStatus = 'verified';
    doc.verifiedByUserId = session?.userId || 'usr_verifier';
    doc.verifiedByName = session?.fullName || 'Senior Registrar';
    doc.verifiedAt = new Date().toISOString();
    doc.rejectionReason = undefined;
    doc.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: doc.organizationId,
      campusId: doc.campusId,
      actorId: session?.userId || 'usr_verifier',
      actorName: session?.fullName || 'Senior Registrar',
      actorEmail: session?.email || 'registrar@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'DOCUMENT_VERIFIED',
      entityType: 'StudentDocument',
      entityId: doc.id,
      entityName: doc.title,
      changesSummary: `Verified student official document "${doc.title}" for ${doc.studentName}.${remarks ? ` Note: ${remarks}` : ''}`,
      status: 'SUCCESS',
    });

    this.syncStudentLegacyDocuments(doc.studentId);
    this.persist();
    return doc;
  }

  public rejectDocument(
    documentId: string,
    rejectionReason: string,
    requiresResubmission: boolean = true,
    session?: UserSession | null
  ): StudentOfficialDocument {
    const doc = this.documents.find((d) => d.id === documentId);
    if (!doc) throw new Error(`Document ${documentId} not found.`);

    doc.verificationStatus = requiresResubmission ? 'resubmission_required' : 'rejected';
    doc.rejectionReason = rejectionReason;
    doc.verifiedByUserId = session?.userId || 'usr_verifier';
    doc.verifiedByName = session?.fullName || 'Senior Registrar';
    doc.verifiedAt = new Date().toISOString();
    doc.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: doc.organizationId,
      campusId: doc.campusId,
      actorId: session?.userId || 'usr_verifier',
      actorName: session?.fullName || 'Senior Registrar',
      actorEmail: session?.email || 'registrar@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'DOCUMENT_REJECTED',
      entityType: 'StudentDocument',
      entityId: doc.id,
      entityName: doc.title,
      changesSummary: `Rejected document "${doc.title}" for ${doc.studentName}. Reason: ${rejectionReason}`,
      status: 'WARNING',
    });

    this.syncStudentLegacyDocuments(doc.studentId);
    this.persist();
    return doc;
  }

  // ====================================================================
  // Expiry Calculations & Compliance
  // ====================================================================

  public getExpiringDocuments(
    windowDays: 90 | 60 | 30 | 14 | 7 | 0 = 30,
    session?: UserSession | null
  ): {
    expired: StudentOfficialDocument[];
    expiringSoon: StudentOfficialDocument[];
  } {
    const now = new Date();
    const targetDate = new Date();
    targetDate.setDate(now.getDate() + windowDays);

    const accessible = this.documents.filter((d) => this.canAccessDocument(d, session) && d.expiryDate);

    const expired: StudentOfficialDocument[] = [];
    const expiringSoon: StudentOfficialDocument[] = [];

    accessible.forEach((d) => {
      const exp = new Date(d.expiryDate!);
      if (exp < now) {
        expired.push(d);
      } else if (exp <= targetDate) {
        expiringSoon.push(d);
      }
    });

    return { expired, expiringSoon };
  }

  public getDocumentCompletenessForStudent(studentId: string): {
    totalRequired: number;
    completedCount: number;
    completenessPercentage: number;
    missingRequiredTypes: StudentDocumentTypeConfig[];
  } {
    const requiredTypes = this.documentTypes.filter((t) => t.isRequired);
    const studentDocs = this.documents.filter((d) => d.studentId === studentId && d.verificationStatus === 'verified');

    const verifiedTypeIds = new Set(studentDocs.map((d) => d.documentTypeId));
    const verifiedTypeCodes = new Set(studentDocs.map((d) => d.documentTypeCode));

    const missing = requiredTypes.filter(
      (t) => !verifiedTypeIds.has(t.id) && !verifiedTypeCodes.has(t.code)
    );

    const completedCount = requiredTypes.length - missing.length;
    const completenessPercentage = requiredTypes.length > 0
      ? Math.round((completedCount / requiredTypes.length) * 100)
      : 100;

    return {
      totalRequired: requiredTypes.length,
      completedCount,
      completenessPercentage,
      missingRequiredTypes: missing,
    };
  }

  /**
   * Syncs verified documents back to the canonical Student.documents array
   * so that existing views and legacy integrations remain 100% in sync without duplication.
   */
  private syncStudentLegacyDocuments(studentId: string): void {
    const student = studentService.getStudentById(studentId);
    if (!student) return;

    const studentDocs = this.documents.filter((d) => d.studentId === studentId);
    const legacyDocs = studentDocs.map((d) => ({
      id: d.id,
      organizationId: d.organizationId,
      studentId: d.studentId,
      title: d.title,
      documentType: (d.documentTypeCode.toLowerCase().replace('doc_', '') || 'other') as any,
      fileName: d.fileName,
      fileSize: d.fileSize,
      mimeType: d.mimeType,
      uploadedByUserId: d.uploadedByUserId,
      uploadedByUserName: d.uploadedByUserName,
      uploadedAt: d.createdAt.split('T')[0],
      isVerified: d.verificationStatus === 'verified',
      verifiedBy: d.verifiedByName,
      verifiedAt: d.verifiedAt ? d.verifiedAt.split('T')[0] : undefined,
      securityLevel: d.visibilityScope === 'public_internal' ? 'public' : 'staff_only',
      downloadUrl: `/api/documents/vault/${d.id}`,
    }));

    studentService.updateStudent(studentId, { documents: legacyDocs as any });
  }
}

export const studentOfficialDocumentService = StudentOfficialDocumentService.getInstance();

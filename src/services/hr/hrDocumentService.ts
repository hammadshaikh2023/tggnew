/**
 * The Great Garden School OS - HR Document Management & Verification Service
 * Handles employee documents, document types, multi-version tracking,
 * verification workflow, expiry calculation, secure storage references,
 * qualifications, certifications, and licenses.
 */

import {
  DocumentTypeConfig,
  HRDocument,
  DocumentVersionRecord,
  DocumentExpiryItem,
  DetailedQualification,
  DetailedCertification,
  DetailedLicense,
  DocumentVerificationStatus,
  DocumentVisibilityScope,
  ExpiryAlertLevel,
} from '../../types/hrIntelligence';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { employeeService } from './employeeService';
import {
  SEED_DOCUMENT_TYPES,
  SEED_HR_DOCUMENTS,
  SEED_QUALIFICATIONS,
  SEED_CERTIFICATIONS,
  SEED_LICENSES,
} from '../../db/hrIntelligenceSeeds';

const STORAGE_KEYS = {
  DOC_TYPES: 'tgg_hr_doc_types_v1',
  DOCUMENTS: 'tgg_hr_documents_v1',
  QUALIFICATIONS: 'tgg_hr_qualifications_v1',
  CERTIFICATIONS: 'tgg_hr_certifications_v1',
  LICENSES: 'tgg_hr_licenses_v1',
};

class HrDocumentService {
  private docTypes: DocumentTypeConfig[] = [];
  private documents: HRDocument[] = [];
  private qualifications: DetailedQualification[] = [];
  private certifications: DetailedCertification[] = [];
  private licenses: DetailedLicense[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      // 1. Document Types
      const storedTypes = localStorage.getItem(STORAGE_KEYS.DOC_TYPES);
      this.docTypes = storedTypes ? JSON.parse(storedTypes) : [...SEED_DOCUMENT_TYPES];

      // 2. Documents
      const storedDocs = localStorage.getItem(STORAGE_KEYS.DOCUMENTS);
      this.documents = storedDocs ? JSON.parse(storedDocs) : [...SEED_HR_DOCUMENTS];

      // 3. Qualifications
      const storedQuals = localStorage.getItem(STORAGE_KEYS.QUALIFICATIONS);
      this.qualifications = storedQuals ? JSON.parse(storedQuals) : [...SEED_QUALIFICATIONS];

      // 4. Certifications
      const storedCerts = localStorage.getItem(STORAGE_KEYS.CERTIFICATIONS);
      this.certifications = storedCerts ? JSON.parse(storedCerts) : [...SEED_CERTIFICATIONS];

      // 5. Licenses
      const storedLicenses = localStorage.getItem(STORAGE_KEYS.LICENSES);
      this.licenses = storedLicenses ? JSON.parse(storedLicenses) : [...SEED_LICENSES];
    } catch (err) {
      console.error('[HrDocumentService] Error loading local storage state:', err);
      this.docTypes = [...SEED_DOCUMENT_TYPES];
      this.documents = [...SEED_HR_DOCUMENTS];
      this.qualifications = [...SEED_QUALIFICATIONS];
      this.certifications = [...SEED_CERTIFICATIONS];
      this.licenses = [...SEED_LICENSES];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DOC_TYPES, JSON.stringify(this.docTypes));
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(this.documents));
      localStorage.setItem(STORAGE_KEYS.QUALIFICATIONS, JSON.stringify(this.qualifications));
      localStorage.setItem(STORAGE_KEYS.CERTIFICATIONS, JSON.stringify(this.certifications));
      localStorage.setItem(STORAGE_KEYS.LICENSES, JSON.stringify(this.licenses));
      this.notifyListeners();
    } catch (err) {
      console.error('[HrDocumentService] Error saving state:', err);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (e) {
        console.error('[HrDocumentService] Listener error:', e);
      }
    });
  }

  // ==========================================================================
  // DOCUMENT TYPES
  // ==========================================================================

  public getDocumentTypes(): DocumentTypeConfig[] {
    return [...this.docTypes];
  }

  public getDocumentTypeById(id: string): DocumentTypeConfig | undefined {
    return this.docTypes.find((t) => t.id === id || t.code === id);
  }

  public saveDocumentType(config: DocumentTypeConfig, session?: UserSession | null): DocumentTypeConfig {
    const existingIndex = this.docTypes.findIndex((t) => t.id === config.id);
    if (existingIndex >= 0) {
      this.docTypes[existingIndex] = { ...config };
    } else {
      this.docTypes.push({ ...config });
    }
    this.saveState();

    auditService.log({
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DOCUMENT_TYPE_SAVED',
      entityType: 'DocumentTypeConfig',
      entityId: config.id,
      entityName: config.name,
      changesSummary: `Configured HR document type: ${config.name} (${config.category})`,
      status: 'SUCCESS',
    });

    return config;
  }

  // ==========================================================================
  // EMPLOYEE DOCUMENTS
  // ==========================================================================

  public getDocuments(params?: {
    employeeId?: string;
    campusId?: string;
    documentTypeId?: string;
    status?: DocumentVerificationStatus | 'ALL';
    includeArchived?: boolean;
    searchTerm?: string;
  }): HRDocument[] {
    let result = [...this.documents];

    if (params?.employeeId) {
      result = result.filter((d) => d.employeeId === params.employeeId);
    }
    if (params?.campusId) {
      result = result.filter((d) => d.campusId === params.campusId);
    }
    if (params?.documentTypeId && params.documentTypeId !== 'ALL') {
      result = result.filter((d) => d.documentTypeId === params.documentTypeId || d.documentTypeCode === params.documentTypeId);
    }
    if (params?.status && params.status !== 'ALL') {
      result = result.filter((d) => d.verificationStatus === params.status);
    }
    if (!params?.includeArchived) {
      result = result.filter((d) => d.archiveStatus !== 'ARCHIVED');
    }
    if (params?.searchTerm) {
      const q = params.searchTerm.toLowerCase();
      result = result.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.employeeName.toLowerCase().includes(q) ||
          d.employeeCode.toLowerCase().includes(q) ||
          d.fileName.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  public getDocumentById(id: string): HRDocument | undefined {
    return this.documents.find((d) => d.id === id);
  }

  public uploadDocument(
    payload: {
      employeeId: string;
      documentTypeId: string;
      title: string;
      description?: string;
      fileName: string;
      mimeType: string;
      fileSize: number;
      fileReference?: string;
      issuedDate?: string;
      expiryDate?: string;
      visibilityScope?: DocumentVisibilityScope;
      retentionCategory?: any;
    },
    session?: UserSession | null
  ): HRDocument {
    const employee = employeeService.getEmployeeById(payload.employeeId);
    if (!employee) {
      throw new Error(`Employee with ID ${payload.employeeId} not found.`);
    }

    const docType = this.getDocumentTypeById(payload.documentTypeId);
    if (!docType) {
      throw new Error(`Document Type with ID ${payload.documentTypeId} not found.`);
    }

    // Security & File constraints validation
    if (payload.fileSize > docType.maxSizeBytes) {
      throw new Error(
        `File size (${(payload.fileSize / 1024 / 1024).toFixed(1)}MB) exceeds maximum limit of ${(
          docType.maxSizeBytes /
          1024 /
          1024
        ).toFixed(1)}MB for ${docType.name}.`
      );
    }

    if (docType.allowedMimeTypes.length > 0 && !docType.allowedMimeTypes.includes(payload.mimeType)) {
      throw new Error(
        `File type (${payload.mimeType}) not permitted for ${docType.name}. Allowed: ${docType.allowedMimeTypes.join(', ')}`
      );
    }

    const timestamp = new Date().toISOString();
    const docId = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const initialVersion: DocumentVersionRecord = {
      version: 1,
      fileReference: payload.fileReference || `sec_storage/docs/${employee.id}/${payload.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      fileSize: payload.fileSize,
      uploadedBy: session?.userId || 'usr_hr_01',
      uploadedByName: session?.fullName || 'HR Administrator',
      uploadedAt: timestamp,
      verificationStatus: 'UNDER_REVIEW',
      effectiveDate: payload.issuedDate,
      expiryDate: payload.expiryDate,
    };

    const newDoc: HRDocument = {
      id: docId,
      organizationId: employee.organizationId,
      campusId: employee.campusId,
      employeeId: employee.id,
      employeeCode: employee.employeeCode,
      employeeName: employee.fullName,
      documentTypeId: docType.id,
      documentTypeCode: docType.code,
      title: payload.title.trim(),
      description: payload.description?.trim(),
      fileReference: initialVersion.fileReference,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      fileSize: payload.fileSize,
      currentVersion: 1,
      versions: [initialVersion],
      issuedDate: payload.issuedDate,
      expiryDate: payload.expiryDate,
      verificationStatus: 'UNDER_REVIEW',
      visibilityScope: payload.visibilityScope || docType.visibilityScope || 'EMPLOYEE',
      uploadedBy: session?.userId || 'usr_hr_01',
      uploadedByName: session?.fullName || 'HR Administrator',
      createdAt: timestamp,
      updatedAt: timestamp,
      retentionCategory: payload.retentionCategory || docType.retentionCategory || 'LEGAL_7_YEARS',
      archiveStatus: 'ACTIVE',
    };

    this.documents.unshift(newDoc);
    this.saveState();

    auditService.log({
      organizationId: employee.organizationId,
      campusId: employee.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DOCUMENT_UPLOADED',
      entityType: 'HRDocument',
      entityId: newDoc.id,
      entityName: newDoc.title,
      changesSummary: `Uploaded v1 for [${newDoc.title}] (${docType.name}) for employee ${employee.fullName}`,
      status: 'SUCCESS',
    });

    return newDoc;
  }

  public uploadNewVersion(
    documentId: string,
    payload: {
      fileName: string;
      mimeType: string;
      fileSize: number;
      fileReference?: string;
      notes?: string;
      effectiveDate?: string;
      expiryDate?: string;
    },
    session?: UserSession | null
  ): HRDocument {
    const doc = this.getDocumentById(documentId);
    if (!doc) throw new Error(`Document with ID ${documentId} not found.`);

    const docType = this.getDocumentTypeById(doc.documentTypeId);
    if (docType && payload.fileSize > docType.maxSizeBytes) {
      throw new Error(`File size exceeds maximum limit of ${(docType.maxSizeBytes / 1024 / 1024).toFixed(1)}MB.`);
    }

    const timestamp = new Date().toISOString();
    const newVersionNumber = doc.currentVersion + 1;
    const versionRecord: DocumentVersionRecord = {
      version: newVersionNumber,
      fileReference:
        payload.fileReference || `sec_storage/docs/${doc.employeeId}/v${newVersionNumber}_${payload.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      fileSize: payload.fileSize,
      uploadedBy: session?.userId || 'usr_hr_01',
      uploadedByName: session?.fullName || 'HR Administrator',
      uploadedAt: timestamp,
      verificationStatus: 'UNDER_REVIEW',
      notes: payload.notes,
      effectiveDate: payload.effectiveDate || doc.issuedDate,
      expiryDate: payload.expiryDate || doc.expiryDate,
    };

    doc.currentVersion = newVersionNumber;
    doc.fileReference = versionRecord.fileReference;
    doc.fileName = payload.fileName;
    doc.mimeType = payload.mimeType;
    doc.fileSize = payload.fileSize;
    doc.verificationStatus = 'UNDER_REVIEW';
    doc.verifiedBy = undefined;
    doc.verifiedByName = undefined;
    doc.verifiedAt = undefined;
    doc.verificationNote = undefined;
    doc.rejectionReason = undefined;
    if (payload.effectiveDate) doc.issuedDate = payload.effectiveDate;
    if (payload.expiryDate) doc.expiryDate = payload.expiryDate;
    doc.updatedAt = timestamp;
    doc.versions.unshift(versionRecord);

    this.saveState();

    auditService.log({
      organizationId: doc.organizationId,
      campusId: doc.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DOCUMENT_VERSION_UPLOADED',
      entityType: 'HRDocument',
      entityId: doc.id,
      entityName: doc.title,
      changesSummary: `Uploaded v${newVersionNumber} for [${doc.title}]. Previous versions preserved.`,
      status: 'SUCCESS',
    });

    return { ...doc };
  }

  public verifyDocument(
    documentId: string,
    action: 'VERIFY' | 'REJECT' | 'REQUEST_RESUBMISSION',
    payload: { notes?: string; rejectionReason?: string },
    session?: UserSession | null
  ): HRDocument {
    const doc = this.getDocumentById(documentId);
    if (!doc) throw new Error(`Document with ID ${documentId} not found.`);

    const timestamp = new Date().toISOString();
    const verifierId = session?.userId || 'usr_hr_01';
    const verifierName = session?.fullName || 'HR Administrator';

    let newStatus: DocumentVerificationStatus = 'VERIFIED';
    if (action === 'REJECT') newStatus = 'REJECTED';
    if (action === 'REQUEST_RESUBMISSION') newStatus = 'RESUBMISSION_REQUIRED';

    doc.verificationStatus = newStatus;
    doc.verifiedBy = verifierId;
    doc.verifiedByName = verifierName;
    doc.verifiedAt = timestamp;
    doc.verificationNote = payload.notes;
    doc.rejectionReason = payload.rejectionReason;
    doc.updatedAt = timestamp;

    // Update the latest version record
    if (doc.versions && doc.versions.length > 0) {
      doc.versions[0].verificationStatus = newStatus;
      doc.versions[0].verifiedBy = verifierId;
      doc.versions[0].verifiedByName = verifierName;
      doc.versions[0].verifiedAt = timestamp;
      doc.versions[0].verificationNote = payload.notes;
      doc.versions[0].rejectionReason = payload.rejectionReason;
    }

    this.saveState();

    auditService.log({
      organizationId: doc.organizationId,
      campusId: doc.campusId,
      actorId: verifierId,
      actorName: verifierName,
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DOCUMENT_VERIFIED',
      entityType: 'HRDocument',
      entityId: doc.id,
      entityName: doc.title,
      changesSummary: `Set verification status to ${newStatus} for [${doc.title}] (${doc.employeeName})`,
      status: 'SUCCESS',
    });

    return { ...doc };
  }

  public archiveDocument(documentId: string, reason: string, session?: UserSession | null): HRDocument {
    const doc = this.getDocumentById(documentId);
    if (!doc) throw new Error(`Document with ID ${documentId} not found.`);

    doc.archiveStatus = 'ARCHIVED';
    doc.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      organizationId: doc.organizationId,
      campusId: doc.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DOCUMENT_ARCHIVED',
      entityType: 'HRDocument',
      entityId: doc.id,
      entityName: doc.title,
      changesSummary: `Archived HR document [${doc.title}]. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return { ...doc };
  }

  // ==========================================================================
  // EXPIRATION ENGINE
  // ==========================================================================

  public getExpiringDocuments(windowDays: number = 30, campusId?: string): DocumentExpiryItem[] {
    const now = new Date();
    const expiryItems: DocumentExpiryItem[] = [];

    const activeDocs = this.documents.filter(
      (d) => d.archiveStatus !== 'ARCHIVED' && d.expiryDate && (!campusId || d.campusId === campusId)
    );

    for (const doc of activeDocs) {
      const expDate = new Date(doc.expiryDate!);
      const diffMs = expDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      let alertLevel: ExpiryAlertLevel | null = null;
      if (daysRemaining < 0) {
        alertLevel = 'EXPIRED';
      } else if (daysRemaining <= 7) {
        alertLevel = 'CRITICAL';
      } else if (daysRemaining <= 14) {
        alertLevel = 'URGENT';
      } else if (daysRemaining <= windowDays) {
        alertLevel = 'WARNING';
      }

      if (alertLevel) {
        const emp = employeeService.getEmployeeById(doc.employeeId);
        expiryItems.push({
          documentId: doc.id,
          employeeId: doc.employeeId,
          employeeCode: doc.employeeCode,
          employeeName: doc.employeeName,
          departmentName: emp?.departmentName || 'General Staff',
          staffCategory: emp?.staffCategory || 'TEACHING',
          title: doc.title,
          documentType: doc.documentTypeCode,
          expiryDate: doc.expiryDate!,
          daysRemaining,
          alertLevel,
          employeeVisible: doc.visibilityScope !== 'HR_ONLY',
        });
      }
    }

    return expiryItems.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }

  // ==========================================================================
  // SECURE STORAGE REFERENCE DOWNLOAD SIMULATION
  // ==========================================================================

  public getSecureFileUrl(
    documentId: string,
    versionNumber?: number,
    session?: UserSession | null
  ): { url: string; fileName: string; mimeType: string; expiresAt: string } {
    const doc = this.getDocumentById(documentId);
    if (!doc) throw new Error(`Document not found`);

    // Verify visibility permissions
    if (doc.visibilityScope === 'HR_ONLY') {
      const role = session?.activeRole;
      if (role !== 'super_admin' && role !== 'school_admin' && role !== 'hr_manager' && role !== 'principal') {
        throw new Error('Access denied: Confidential HR document.');
      }
    }

    const version = versionNumber
      ? doc.versions.find((v) => v.version === versionNumber) || doc.versions[0]
      : doc.versions[0];

    const expiryTime = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15-minute secure token
    return {
      url: `/api/secure-vault/download?ref=${encodeURIComponent(version.fileReference)}&token=auth_${Date.now()}`,
      fileName: version.fileName,
      mimeType: version.mimeType,
      expiresAt: expiryTime,
    };
  }

  // ==========================================================================
  // QUALIFICATIONS
  // ==========================================================================

  public getQualifications(employeeId?: string): DetailedQualification[] {
    if (!employeeId) return [...this.qualifications];
    return this.qualifications.filter((q) => q.employeeId === employeeId);
  }

  public addQualification(
    payload: Omit<DetailedQualification, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): DetailedQualification {
    const newQual: DetailedQualification = {
      ...payload,
      id: `qual_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.qualifications.unshift(newQual);
    this.saveState();

    auditService.log({
      organizationId: newQual.organizationId,
      campusId: newQual.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_QUALIFICATION_ADDED',
      entityType: 'DetailedQualification',
      entityId: newQual.id,
      entityName: newQual.degreeTitle,
      changesSummary: `Added qualification [${newQual.degreeTitle}] from ${newQual.institution}`,
      status: 'SUCCESS',
    });

    return newQual;
  }

  public verifyQualification(id: string, isVerified: boolean, session?: UserSession | null): DetailedQualification {
    const qual = this.qualifications.find((q) => q.id === id);
    if (!qual) throw new Error('Qualification not found');

    qual.verificationStatus = isVerified ? 'VERIFIED' : 'REJECTED';
    qual.verifiedAt = new Date().toISOString();
    qual.verifiedByName = session?.fullName || 'HR Administrator';
    this.saveState();

    return { ...qual };
  }

  public deleteQualification(id: string, session?: UserSession | null): boolean {
    const idx = this.qualifications.findIndex((q) => q.id === id);
    if (idx === -1) return false;
    const removed = this.qualifications.splice(idx, 1)[0];
    this.saveState();

    auditService.log({
      organizationId: removed.organizationId,
      campusId: removed.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_QUALIFICATION_DELETED',
      entityType: 'DetailedQualification',
      entityId: removed.id,
      entityName: removed.degreeTitle,
      changesSummary: `Deleted qualification [${removed.degreeTitle}]`,
      status: 'SUCCESS',
    });

    return true;
  }

  // ==========================================================================
  // CERTIFICATIONS
  // ==========================================================================

  public getCertifications(employeeId?: string): DetailedCertification[] {
    if (!employeeId) return [...this.certifications];
    return this.certifications.filter((c) => c.employeeId === employeeId);
  }

  public addCertification(
    payload: Omit<DetailedCertification, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): DetailedCertification {
    const newCert: DetailedCertification = {
      ...payload,
      id: `cert_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.certifications.unshift(newCert);
    this.saveState();

    auditService.log({
      organizationId: newCert.organizationId,
      campusId: newCert.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_CERTIFICATION_ADDED',
      entityType: 'DetailedCertification',
      entityId: newCert.id,
      entityName: newCert.certificationName,
      changesSummary: `Added certification [${newCert.certificationName}]`,
      status: 'SUCCESS',
    });

    return newCert;
  }

  public verifyCertification(id: string, isVerified: boolean, session?: UserSession | null): DetailedCertification {
    const cert = this.certifications.find((c) => c.id === id);
    if (!cert) throw new Error('Certification not found');

    cert.verificationStatus = isVerified ? 'VERIFIED' : 'REJECTED';
    this.saveState();
    return { ...cert };
  }

  public deleteCertification(id: string, session?: UserSession | null): boolean {
    const idx = this.certifications.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    const removed = this.certifications.splice(idx, 1)[0];
    this.saveState();
    return true;
  }

  // ==========================================================================
  // LICENSES
  // ==========================================================================

  public getLicenses(employeeId?: string): DetailedLicense[] {
    if (!employeeId) return [...this.licenses];
    return this.licenses.filter((l) => l.employeeId === employeeId);
  }

  public addLicense(
    payload: Omit<DetailedLicense, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): DetailedLicense {
    const newLicense: DetailedLicense = {
      ...payload,
      id: `lic_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.licenses.unshift(newLicense);
    this.saveState();

    auditService.log({
      organizationId: newLicense.organizationId,
      campusId: newLicense.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_LICENSE_ADDED',
      entityType: 'DetailedLicense',
      entityId: newLicense.id,
      entityName: newLicense.licenseTitle,
      changesSummary: `Added license [${newLicense.licenseTitle}] (${newLicense.licenseNumber})`,
      status: 'SUCCESS',
    });

    return newLicense;
  }

  public verifyLicense(id: string, isVerified: boolean, session?: UserSession | null): DetailedLicense {
    const license = this.licenses.find((l) => l.id === id);
    if (!license) throw new Error('License not found');

    license.verificationStatus = isVerified ? 'VERIFIED' : 'REJECTED';
    this.saveState();
    return { ...license };
  }

  public deleteLicense(id: string, session?: UserSession | null): boolean {
    const idx = this.licenses.findIndex((l) => l.id === id);
    if (idx === -1) return false;
    this.licenses.splice(idx, 1);
    this.saveState();
    return true;
  }
}

export const hrDocumentService = new HrDocumentService();

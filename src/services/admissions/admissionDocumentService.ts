/**
 * The Great Garden School OS - Admissions Documents Service
 * Manages document metadata, secure references, verification workflows, and compliance checks.
 */

import {
  AdmissionsDocument,
  DocumentVerificationStatus,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { admissionApplicationService } from './admissionApplicationService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_ADMISSIONS_DOCUMENTS } from './admissionsSeedData';

const STORAGE_KEY_DOCUMENTS = 'tgg_admission_documents';

class AdmissionDocumentService {
  private documents: AdmissionsDocument[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_DOCUMENTS);
      this.documents = stored ? JSON.parse(stored) : [...SEED_ADMISSIONS_DOCUMENTS];
    } catch {
      this.documents = [...SEED_ADMISSIONS_DOCUMENTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_DOCUMENTS, JSON.stringify(this.documents));
    } catch (e) {
      console.warn('Failed to persist admissions documents', e);
    }
  }

  public getDocuments(filter?: { applicationId?: string; applicantId?: string }): AdmissionsDocument[] {
    let result = [...this.documents];
    if (filter?.applicationId) {
      result = result.filter((d) => d.applicationId === filter.applicationId);
    }
    if (filter?.applicantId) {
      result = result.filter((d) => d.applicantId === filter.applicantId);
    }
    return result;
  }

  public getDocumentsForApplication(applicationId: string): AdmissionsDocument[] {
    return this.documents.filter((d) => d.applicationId === applicationId);
  }

  public getDocumentsForApplicant(applicantId: string): AdmissionsDocument[] {
    return this.documents.filter((d) => d.applicantId === applicantId);
  }

  public registerDocument(
    payload: Omit<AdmissionsDocument, 'id' | 'uploadedAt'>,
    session?: UserSession | null
  ): AdmissionsDocument {
    const newDoc: AdmissionsDocument = {
      ...payload,
      id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      uploadedAt: new Date().toISOString(),
    };

    this.documents.unshift(newDoc);
    this.persist();

    admissionApplicationService.incrementCounts(payload.applicationId, 'documentsCount', 1);

    auditService.log(
      getAuditSession(session, payload.uploadedByUserName, payload.uploadedByUserId),
      'ADMISSION_DOCUMENT_UPLOADED' as any,
      'AdmissionsDocument' as any,
      newDoc.id,
      newDoc.documentName,
      newDoc,
      null,
      `Uploaded admissions document: ${newDoc.documentName} (${newDoc.documentType})`
    );

    return newDoc;
  }

  public updateVerificationStatus(
    id: string,
    status: DocumentVerificationStatus,
    rejectionReason?: string,
    session?: UserSession | null
  ): AdmissionsDocument {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) throw new Error(`Document ${id} not found.`);

    const oldStatus = doc.verificationStatus;
    doc.verificationStatus = status;
    doc.verifiedAt = new Date().toISOString();
    doc.verifiedByUserId = session?.userId || 'system';
    doc.verifiedByUserName = session?.fullName || 'Admissions Officer';
    doc.rejectionReason = rejectionReason;

    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Officer'),
      'ADMISSION_DOCUMENT_VERIFIED' as any,
      'AdmissionsDocument' as any,
      doc.id,
      doc.documentName,
      { status, rejectionReason },
      { status: oldStatus },
      `Document ${doc.documentName} verification set to ${status}${rejectionReason ? `: ${rejectionReason}` : ''}`
    );

    return doc;
  }
}

export const admissionDocumentService = new AdmissionDocumentService();

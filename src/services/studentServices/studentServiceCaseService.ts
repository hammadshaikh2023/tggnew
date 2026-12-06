/**
 * The Great Garden School OS - Student Service Case Management Service
 * Multi-tenant, campus-isolated, lifecycle state-machine, deterministic case numbering,
 * case notes, documents, and audit logging.
 */

import {
  StudentServiceCase,
  StudentServiceCaseStatus,
  StudentServiceCaseType,
  CaseSeverity,
  StudentServiceCaseNote,
  StudentServiceCaseDocument,
} from '../../types/studentServices';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_STUDENT_SERVICE_CASES,
  SEED_CASE_NOTES,
  SEED_CASE_DOCUMENTS,
} from './studentServicesSeedData';

const CASES_STORAGE_KEY = 'tgg_student_service_cases_v1';
const NOTES_STORAGE_KEY = 'tgg_student_service_notes_v1';
const DOCS_STORAGE_KEY = 'tgg_student_service_docs_v1';

export class StudentServiceCaseService {
  private static instance: StudentServiceCaseService;
  private cases: StudentServiceCase[] = [];
  private notes: StudentServiceCaseNote[] = [];
  private documents: StudentServiceCaseDocument[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentServiceCaseService {
    if (!StudentServiceCaseService.instance) {
      StudentServiceCaseService.instance = new StudentServiceCaseService();
    }
    return StudentServiceCaseService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedCases = localStorage.getItem(CASES_STORAGE_KEY);
      this.cases = storedCases ? JSON.parse(storedCases) : [...SEED_STUDENT_SERVICE_CASES];

      const storedNotes = localStorage.getItem(NOTES_STORAGE_KEY);
      this.notes = storedNotes ? JSON.parse(storedNotes) : [...SEED_CASE_NOTES];

      const storedDocs = localStorage.getItem(DOCS_STORAGE_KEY);
      this.documents = storedDocs ? JSON.parse(storedDocs) : [...SEED_CASE_DOCUMENTS];
    } catch {
      this.cases = [...SEED_STUDENT_SERVICE_CASES];
      this.notes = [...SEED_CASE_NOTES];
      this.documents = [...SEED_CASE_DOCUMENTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(this.cases));
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(this.notes));
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(this.documents));
    } catch (err) {
      console.warn('Failed to persist student service cases:', err);
    }
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /**
   * Generates a deterministic, collision-safe case number.
   * Format: TGG-CASE-YYYY-XXXXXX
   */
  public generateCaseNumber(year = new Date().getFullYear()): string {
    const yearPrefix = `TGG-CASE-${year}-`;
    const yearCases = this.cases.filter((c) => c.caseNumber.startsWith(yearPrefix));
    let maxSeq = 100;
    yearCases.forEach((c) => {
      const seq = parseInt(c.caseNumber.replace(yearPrefix, ''), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    });
    return `${yearPrefix}${(maxSeq + 1).toString().padStart(6, '0')}`;
  }

  public getCases(filter?: {
    organizationId?: string;
    campusId?: string;
    studentId?: string;
    academicYearId?: string;
    caseType?: StudentServiceCaseType;
    status?: StudentServiceCaseStatus;
    severity?: CaseSeverity;
    searchQuery?: string;
    assignedUserId?: string;
  }): StudentServiceCase[] {
    let result = [...this.cases];

    if (filter?.organizationId) {
      result = result.filter((c) => c.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((c) => c.campusId === filter.campusId);
    }
    if (filter?.studentId) {
      result = result.filter((c) => c.studentId === filter.studentId);
    }
    if (filter?.academicYearId) {
      result = result.filter((c) => c.academicYearId === filter.academicYearId);
    }
    if (filter?.caseType) {
      result = result.filter((c) => c.caseType === filter.caseType);
    }
    if (filter?.status) {
      result = result.filter((c) => c.status === filter.status);
    }
    if (filter?.severity) {
      result = result.filter((c) => c.severity === filter.severity);
    }
    if (filter?.assignedUserId) {
      result = result.filter((c) => c.assignedUserId === filter.assignedUserId);
    }
    if (filter?.searchQuery) {
      const q = filter.searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.caseNumber.toLowerCase().includes(q) ||
          c.studentName.toLowerCase().includes(q) ||
          c.admissionNumber.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
  }

  public getCaseById(id: string): StudentServiceCase | undefined {
    return this.cases.find((c) => c.id === id);
  }

  public createCase(
    payload: Omit<StudentServiceCase, 'id' | 'caseNumber' | 'createdAt' | 'updatedAt' | 'createdByUserId' | 'createdByUserName'>,
    session: UserSession | null
  ): StudentServiceCase {
    const caseNumber = this.generateCaseNumber();
    const now = new Date().toISOString();

    const newCase: StudentServiceCase = {
      ...payload,
      id: `case_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      caseNumber,
      createdAt: now,
      updatedAt: now,
      createdByUserId: session?.userId || 'usr_staff',
      createdByUserName: session?.fullName || 'Staff Member',
    };

    this.cases.unshift(newCase);
    this.persist();

    auditService.log({
      organizationId: newCase.organizationId,
      campusId: newCase.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Staff Member',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'CREATE' as any,
      entityType: 'Student' as any,
      entityId: newCase.id,
      entityName: `${newCase.caseNumber} - ${newCase.studentName}`,
      changesSummary: `Created student service case #${newCase.caseNumber} (${newCase.caseType}: ${newCase.category}) for ${newCase.studentName}`,
      status: 'SUCCESS',
    });

    return newCase;
  }

  public updateCaseStatus(
    id: string,
    newStatus: StudentServiceCaseStatus,
    resolutionSummary?: string,
    session?: UserSession | null
  ): StudentServiceCase {
    const targetCase = this.getCaseById(id);
    if (!targetCase) throw new Error('Student Service Case not found');

    const previousStatus = targetCase.status;
    targetCase.status = newStatus;
    targetCase.updatedAt = new Date().toISOString();
    targetCase.updatedByUserId = session?.userId;
    targetCase.updatedByUserName = session?.fullName;

    if (newStatus === 'RESOLVED' || newStatus === 'CLOSED') {
      targetCase.closedAt = new Date().toISOString();
      targetCase.closedByUserId = session?.userId || 'usr_staff';
      targetCase.closedByUserName = session?.fullName || 'Authorized Staff';
      if (resolutionSummary) {
        targetCase.resolutionSummary = resolutionSummary;
      }
    }

    this.persist();

    auditService.log({
      organizationId: targetCase.organizationId,
      campusId: targetCase.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Authorized Staff',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: targetCase.id,
      entityName: targetCase.caseNumber,
      previousState: { status: previousStatus },
      newState: { status: newStatus },
      changesSummary: `Transitioned case #${targetCase.caseNumber} status from ${previousStatus} to ${newStatus}`,
      status: 'SUCCESS',
    });

    return targetCase;
  }

  public assignCase(
    id: string,
    assignedUserId: string,
    assignedUserName: string,
    assignedRole: string,
    assignedDepartment: string,
    session?: UserSession | null
  ): StudentServiceCase {
    const targetCase = this.getCaseById(id);
    if (!targetCase) throw new Error('Student Service Case not found');

    const prevAssignee = targetCase.assignedUserName || 'Unassigned';
    targetCase.assignedUserId = assignedUserId;
    targetCase.assignedUserName = assignedUserName;
    targetCase.assignedRole = assignedRole;
    targetCase.assignedDepartment = assignedDepartment;
    targetCase.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      organizationId: targetCase.organizationId,
      campusId: targetCase.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Authorized Staff',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: targetCase.id,
      entityName: targetCase.caseNumber,
      changesSummary: `Reassigned case #${targetCase.caseNumber} from ${prevAssignee} to ${assignedUserName} (${assignedRole})`,
      status: 'SUCCESS',
    });

    return targetCase;
  }

  public reopenCase(id: string, reason: string, session?: UserSession | null): StudentServiceCase {
    const targetCase = this.getCaseById(id);
    if (!targetCase) throw new Error('Case not found');
    if (!targetCase.reopeningEligibility) {
      throw new Error('This case is not marked as eligible for reopening.');
    }

    targetCase.status = 'OPEN';
    targetCase.reopenedAt = new Date().toISOString();
    targetCase.reopenedReason = reason;
    targetCase.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      organizationId: targetCase.organizationId,
      campusId: targetCase.campusId,
      actorId: session?.userId || 'usr_staff',
      actorName: session?.fullName || 'Authorized Staff',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'discipline_coordinator',
      action: 'UPDATE' as any,
      entityType: 'Student' as any,
      entityId: targetCase.id,
      entityName: targetCase.caseNumber,
      changesSummary: `Reopened case #${targetCase.caseNumber}. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return targetCase;
  }

  // ==========================================
  // CASE INTERNAL NOTES
  // ==========================================
  public getNotesForCase(caseId: string): StudentServiceCaseNote[] {
    return this.notes
      .filter((n) => n.caseId === caseId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public addNote(
    caseId: string,
    noteText: string,
    visibilityScope: StudentServiceCaseNote['visibilityScope'] = 'CASE_TEAM_ONLY',
    session?: UserSession | null
  ): StudentServiceCaseNote {
    if (!noteText.trim()) throw new Error('Note text cannot be empty');

    const note: StudentServiceCaseNote = {
      id: `note_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      caseId,
      authorUserId: session?.userId || 'usr_staff',
      authorUserName: session?.fullName || 'Staff Member',
      authorRole: session?.activeRole || 'discipline_coordinator',
      noteText: noteText.trim(),
      visibilityScope,
      createdAt: new Date().toISOString(),
    };

    this.notes.unshift(note);
    this.persist();
    return note;
  }

  // ==========================================
  // CASE DOCUMENTS
  // ==========================================
  public getDocumentsForCase(caseId: string): StudentServiceCaseDocument[] {
    return this.documents.filter((d) => d.caseId === caseId);
  }

  public attachDocument(
    caseId: string,
    studentId: string,
    title: string,
    fileName: string,
    fileSize: number,
    mimeType: string,
    documentType: StudentServiceCaseDocument['documentType'],
    confidentialityLevel: StudentServiceCaseDocument['confidentialityLevel'] = 'RESTRICTED',
    session?: UserSession | null
  ): StudentServiceCaseDocument {
    const doc: StudentServiceCaseDocument = {
      id: `sdoc_${Date.now()}`,
      caseId,
      studentId,
      documentType,
      title,
      fileName,
      fileSize,
      mimeType,
      uploadedByUserId: session?.userId || 'usr_staff',
      uploadedByUserName: session?.fullName || 'Staff Member',
      confidentialityLevel,
      uploadedAt: new Date().toISOString(),
    };

    this.documents.unshift(doc);
    this.persist();
    return doc;
  }
}

export const studentServiceCaseService = StudentServiceCaseService.getInstance();

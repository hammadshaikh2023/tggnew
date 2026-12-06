/**
 * The Great Garden School OS - Admissions Internal Notes Service
 * Confidential, staff-only notes engine with strict role-based visibility scopes.
 * Absolutely hidden from Applicant and Parent self-service interfaces.
 */

import { AdmissionsNote, NoteVisibilityScope } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { admissionApplicationService } from './admissionApplicationService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_ADMISSIONS_NOTES } from './admissionsSeedData';

const STORAGE_KEY_NOTES = 'tgg_admission_internal_notes';

class AdmissionNoteService {
  private notes: AdmissionsNote[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_NOTES);
      this.notes = stored ? JSON.parse(stored) : [...SEED_ADMISSIONS_NOTES];
    } catch {
      this.notes = [...SEED_ADMISSIONS_NOTES];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(this.notes));
    } catch (e) {
      console.warn('Failed to persist admissions notes', e);
    }
  }

  public getNotesForApplication(
    applicationId: string,
    currentUserRole: string = 'admission_officer'
  ): AdmissionsNote[] {
    return this.notes.filter((n) => {
      if (n.applicationId !== applicationId) return false;

      // Restrict confidential admin notes to super_admin / school_admin
      if (n.visibilityScope === 'CONFIDENTIAL_ADMIN') {
        return ['super_admin', 'school_admin', 'principal'].includes(currentUserRole);
      }
      return true;
    });
  }

  public addNote(
    payload: Omit<AdmissionsNote, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): AdmissionsNote {
    const newNote: AdmissionsNote = {
      ...payload,
      id: `note_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.notes.unshift(newNote);
    this.persist();

    // Increment notes counter on application
    admissionApplicationService.incrementCounts(payload.applicationId, 'internalNotesCount', 1);

    auditService.log(
      getAuditSession(session, payload.authorName, payload.authorId),
      'ADMISSION_NOTE_ADDED' as any,
      'AdmissionsNote' as any,
      newNote.id,
      `Internal Note for App ${newNote.applicationId}`,
      { category: newNote.category, scope: newNote.visibilityScope },
      null,
      `Added internal ${newNote.category} note (Visibility: ${newNote.visibilityScope})`
    );

    return newNote;
  }
}

export const admissionNoteService = new AdmissionNoteService();

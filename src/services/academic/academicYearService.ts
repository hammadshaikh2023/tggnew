import {
  AcademicYearModel,
  AcademicTermModel,
  AcademicYearStatus,
  TermStatus,
  CreateAcademicYearPayload,
  UpdateAcademicYearPayload,
  CreateTermPayload,
  UpdateTermPayload,
  AcademicYearClosureSummary,
  ClosureChecklistItem,
  LockOverrideAuditRecord,
} from '../../types/academic';
import { UserSession } from '../../types/auth';
import { SEED_ACADEMIC_YEARS_EXT, SEED_TERMS_EXT, SEED_ACADEMIC_SETTINGS } from '../../db/academicSeeds';
import { SEED_LOCK_OVERRIDE_AUDITS } from '../../db/promotionSeeds';
import { auditLogger } from '../audit/auditService';

const AY_STORAGE_KEY = 'tgg_academic_years_v1';
const TERMS_STORAGE_KEY = 'tgg_academic_terms_v1';
const LOCK_OVERRIDES_KEY = 'tgg_lock_override_audits_v1';

class AcademicYearService {
  private academicYears: AcademicYearModel[] = [];
  private terms: AcademicTermModel[] = [];
  private lockOverrides: LockOverrideAuditRecord[] = [];

  constructor() {
    this.loadInitialData();
  }

  private loadInitialData() {
    try {
      const savedYears = localStorage.getItem(AY_STORAGE_KEY);
      if (savedYears) {
        this.academicYears = JSON.parse(savedYears);
      } else {
        this.academicYears = [...SEED_ACADEMIC_YEARS_EXT];
        this.saveAcademicYears();
      }

      const savedTerms = localStorage.getItem(TERMS_STORAGE_KEY);
      if (savedTerms) {
        this.terms = JSON.parse(savedTerms);
      } else {
        this.terms = [...SEED_TERMS_EXT];
        this.saveTerms();
      }

      const savedOverrides = localStorage.getItem(LOCK_OVERRIDES_KEY);
      if (savedOverrides) {
        this.lockOverrides = JSON.parse(savedOverrides);
      } else {
        this.lockOverrides = [...SEED_LOCK_OVERRIDE_AUDITS];
        this.saveLockOverrides();
      }
    } catch {
      this.academicYears = [...SEED_ACADEMIC_YEARS_EXT];
      this.terms = [...SEED_TERMS_EXT];
      this.lockOverrides = [...SEED_LOCK_OVERRIDE_AUDITS];
    }
  }

  private saveLockOverrides() {
    try {
      localStorage.setItem(LOCK_OVERRIDES_KEY, JSON.stringify(this.lockOverrides));
    } catch (e) {
      console.error('Failed to save lock overrides:', e);
    }
  }

  private saveAcademicYears() {
    try {
      localStorage.setItem(AY_STORAGE_KEY, JSON.stringify(this.academicYears));
    } catch (e) {
      console.error('Failed to persist academic years', e);
    }
  }

  private saveTerms() {
    try {
      localStorage.setItem(TERMS_STORAGE_KEY, JSON.stringify(this.terms));
    } catch (e) {
      console.error('Failed to persist academic terms', e);
    }
  }

  // =========================================================================
  // ACADEMIC YEARS
  // =========================================================================

  public getAllAcademicYears(): AcademicYearModel[] {
    return this.getAcademicYears();
  }

  public getAcademicYears(
    organizationIdOrSession?: string | UserSession | null,
    filters?: {
      campusId?: string;
      status?: AcademicYearStatus;
      search?: string;
    }
  ): AcademicYearModel[] {
    const organizationId =
      typeof organizationIdOrSession === 'string'
        ? organizationIdOrSession
        : organizationIdOrSession?.organizationId || 'org_the_great_garden';

    let list = this.academicYears.filter((ay) => !organizationId || ay.organizationId === organizationId);

    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter(
        (ay) => ay.campusScope === 'all' || (ay.campusIds && ay.campusIds.includes(filters.campusId!))
      );
    }

    if (filters?.status) {
      list = list.filter((ay) => ay.status === filters.status);
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (ay) =>
          ay.name.toLowerCase().includes(q) ||
          ay.code.toLowerCase().includes(q) ||
          (ay.description && ay.description.toLowerCase().includes(q))
      );
    }

    // Attach terms count and sorted descending by start date
    return list.map((ay) => {
      const relatedTerms = this.terms.filter((t) => t.academicYearId === ay.id);
      return {
        ...ay,
        termsCount: relatedTerms.length,
        terms: relatedTerms,
      };
    }).sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  }

  public getCurrentAcademicYear(organizationId?: string): AcademicYearModel | null {
    const org = organizationId || 'org_the_great_garden';
    const found =
      this.academicYears.find((ay) => (ay.organizationId === org || !organizationId) && (ay.isCurrent || ay.status === 'active')) ||
      this.academicYears[0] ||
      null;
    if (!found) return null;
    const relatedTerms = this.terms.filter((t) => t.academicYearId === found.id);
    return {
      ...found,
      termsCount: relatedTerms.length,
      terms: relatedTerms,
    };
  }

  public getAcademicYearById(organizationIdOrId: string, maybeId?: string): AcademicYearModel | null {
    let ay: AcademicYearModel | undefined;
    if (maybeId) {
      ay = this.academicYears.find((y) => y.id === maybeId && y.organizationId === organizationIdOrId);
    } else {
      ay = this.academicYears.find((y) => y.id === organizationIdOrId);
    }
    if (!ay) return null;
    const relatedTerms = this.terms.filter((t) => t.academicYearId === ay.id);
    return {
      ...ay,
      termsCount: relatedTerms.length,
      terms: relatedTerms,
    };
  }

  public getActiveAcademicYear(organizationId: string, campusId?: string): AcademicYearModel | null {
    const active = this.academicYears.find(
      (ay) =>
        ay.organizationId === organizationId &&
        ay.status === 'active' &&
        (campusId ? ay.campusScope === 'all' || ay.campusIds?.includes(campusId) : true)
    );
    if (!active) return null;
    const relatedTerms = this.terms.filter((t) => t.academicYearId === active.id);
    return {
      ...active,
      termsCount: relatedTerms.length,
      terms: relatedTerms,
    };
  }

  public createAcademicYear(
    organizationId: string,
    payload: CreateAcademicYearPayload,
    session: UserSession
  ): { success: boolean; data?: AcademicYearModel; error?: string } {
    // Validations
    if (!payload.name || !payload.name.trim()) {
      return { success: false, error: 'Academic year name is required (e.g., 2026–2027).' };
    }
    if (!payload.code || !payload.code.trim()) {
      return { success: false, error: 'Academic year code is required (e.g., 2026-27).' };
    }
    if (!payload.startDate || !payload.endDate) {
      return { success: false, error: 'Both start and end dates are required.' };
    }
    if (new Date(payload.endDate) <= new Date(payload.startDate)) {
      return { success: false, error: 'End date must be strictly after the start date.' };
    }

    // Code uniqueness within organization
    const codeExists = this.academicYears.some(
      (y) => y.organizationId === organizationId && y.code.toLowerCase() === payload.code.trim().toLowerCase()
    );
    if (codeExists) {
      return { success: false, error: `An academic year with code "${payload.code}" already exists.` };
    }

    const now = new Date().toISOString();
    const newYear: AcademicYearModel = {
      id: `ay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId,
      name: payload.name.trim(),
      code: payload.code.trim(),
      startDate: payload.startDate,
      endDate: payload.endDate,
      description: payload.description?.trim(),
      campusScope: payload.campusScope || 'all',
      campusIds: payload.campusIds || [],
      status: 'draft',
      isCurrent: false,
      isLocked: false,
      termsCount: 0,
      eventsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.academicYears.unshift(newYear);
    this.saveAcademicYears();

    // Audit log
    auditLogger.log(
      session,
      'ACADEMIC_YEAR_CREATED',
      'AcademicYear',
      newYear.id,
      newYear.name,
      {
        code: newYear.code,
        startDate: newYear.startDate,
        endDate: newYear.endDate,
        campusScope: newYear.campusScope,
        status: newYear.status,
      }
    );

    return { success: true, data: newYear };
  }

  public updateAcademicYear(
    organizationId: string,
    id: string,
    payload: UpdateAcademicYearPayload,
    session: UserSession,
    overrideLock = false
  ): { success: boolean; data?: AcademicYearModel; error?: string } {
    const index = this.academicYears.findIndex((y) => y.id === id && y.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Academic year not found.' };
    }

    const existing = this.academicYears[index];

    // Check locked state
    if (existing.isLocked && !overrideLock) {
      return {
        success: false,
        error: 'This academic year is closed and historical records are locked. Administrative override required.',
      };
    }

    // Validations
    if (payload.code) {
      const duplicateCode = this.academicYears.some(
        (y) => y.id !== id && y.organizationId === organizationId && y.code.toLowerCase() === payload.code!.trim().toLowerCase()
      );
      if (duplicateCode) {
        return { success: false, error: `Academic year code "${payload.code}" is already taken.` };
      }
    }

    const newStart = payload.startDate || existing.startDate;
    const newEnd = payload.endDate || existing.endDate;
    if (new Date(newEnd) <= new Date(newStart)) {
      return { success: false, error: 'End date must be after the start date.' };
    }

    // Check if updated dates would invalidate existing terms
    const relatedTerms = this.terms.filter((t) => t.academicYearId === id);
    for (const term of relatedTerms) {
      if (new Date(term.startDate) < new Date(newStart) || new Date(term.endDate) > new Date(newEnd)) {
        return {
          success: false,
          error: `Cannot update academic year dates. Term "${term.name}" (${term.startDate} to ${term.endDate}) would fall outside the new bounds.`,
        };
      }
    }

    const now = new Date().toISOString();
    const updated: AcademicYearModel = {
      ...existing,
      name: payload.name !== undefined ? payload.name.trim() : existing.name,
      code: payload.code !== undefined ? payload.code.trim() : existing.code,
      startDate: newStart,
      endDate: newEnd,
      description: payload.description !== undefined ? payload.description.trim() : existing.description,
      campusScope: payload.campusScope !== undefined ? payload.campusScope : existing.campusScope,
      campusIds: payload.campusIds !== undefined ? payload.campusIds : existing.campusIds,
      updatedAt: now,
    };

    if (overrideLock && existing.isLocked) {
      auditLogger.log(
        session,
        'LOCKED_ACADEMIC_RECORD_OVERRIDDEN',
        'AcademicYear',
        id,
        updated.name,
        { reason: 'Admin overridden edit on closed academic year' }
      );
    }

    this.academicYears[index] = updated;
    this.saveAcademicYears();

    auditLogger.log(
      session,
      'ACADEMIC_YEAR_UPDATED',
      'AcademicYear',
      updated.id,
      updated.name,
      { changes: payload }
    );

    return { success: true, data: updated };
  }

  /**
   * Status transition workflow: Draft -> Scheduled -> Active -> Closed -> Archived
   */
  public changeStatus(
    organizationId: string,
    id: string,
    newStatus: AcademicYearStatus,
    session: UserSession,
    forceDeactivateOthers = false
  ): {
    success: boolean;
    data?: AcademicYearModel;
    activeConflict?: { conflictingYearId: string; conflictingYearName: string };
    error?: string;
  } {
    const index = this.academicYears.findIndex((y) => y.id === id && y.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Academic year not found.' };
    }

    const target = this.academicYears[index];

    // Check activation conflict
    if (newStatus === 'active') {
      const activeExisting = this.academicYears.find(
        (y) => y.id !== id && y.organizationId === organizationId && y.status === 'active'
      );

      if (activeExisting) {
        if (!forceDeactivateOthers) {
          return {
            success: false,
            activeConflict: {
              conflictingYearId: activeExisting.id,
              conflictingYearName: activeExisting.name,
            },
            error: `Academic Year "${activeExisting.name}" is currently active. Activating this year will close "${activeExisting.name}".`,
          };
        } else {
          // Deactivate / Close previously active year
          const prevIdx = this.academicYears.findIndex((y) => y.id === activeExisting.id);
          if (prevIdx !== -1) {
            this.academicYears[prevIdx] = {
              ...this.academicYears[prevIdx],
              status: 'closed',
              isCurrent: false,
              isLocked: true,
              updatedAt: new Date().toISOString(),
            };
            auditLogger.log(
              session,
              'ACADEMIC_YEAR_CLOSED',
              'AcademicYear',
              activeExisting.id,
              activeExisting.name,
              { reason: `Automatic closure due to activation of ${target.name}` }
            );
          }
        }
      }
    }

    const now = new Date().toISOString();
    const updated: AcademicYearModel = {
      ...target,
      status: newStatus,
      isCurrent: newStatus === 'active',
      isLocked: newStatus === 'closed' || newStatus === 'archived',
      updatedAt: now,
    };

    this.academicYears[index] = updated;
    this.saveAcademicYears();

    // Map audit action
    let auditAction: any = 'ACADEMIC_YEAR_UPDATED';
    if (newStatus === 'active') auditAction = 'ACADEMIC_YEAR_ACTIVATED';
    else if (newStatus === 'closed') auditAction = 'ACADEMIC_YEAR_CLOSED';
    else if (newStatus === 'archived') auditAction = 'ACADEMIC_YEAR_ARCHIVED';
    else if (newStatus === 'scheduled') auditAction = 'ACADEMIC_YEAR_SCHEDULED';

    auditLogger.log(
      session,
      auditAction,
      'AcademicYear',
      updated.id,
      updated.name,
      { previousStatus: target.status, newStatus }
    );

    return { success: true, data: updated };
  }

  public deleteAcademicYear(
    organizationId: string,
    id: string,
    session: UserSession
  ): { success: boolean; error?: string } {
    const index = this.academicYears.findIndex((y) => y.id === id && y.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Academic year not found.' };
    }

    const ay = this.academicYears[index];
    if (ay.status === 'active') {
      return { success: false, error: 'Cannot delete an active academic year. You must deactivate or archive it first.' };
    }
    if (ay.status === 'closed' && ay.isLocked) {
      return { success: false, error: 'Cannot delete a closed historical academic year.' };
    }

    // Check if terms exist
    const hasTerms = this.terms.some((t) => t.academicYearId === id);
    if (hasTerms) {
      return { success: false, error: 'Please delete or reassign all terms before deleting this academic year.' };
    }

    this.academicYears.splice(index, 1);
    this.saveAcademicYears();

    auditLogger.log(
      session,
      'ACADEMIC_YEAR_ARCHIVED',
      'AcademicYear',
      ay.id,
      ay.name,
      { action: 'permanent_deletion' }
    );

    return { success: true };
  }

  // =========================================================================
  // TERMS & SEMESTERS
  // =========================================================================

  public getTerms(organizationId: string, academicYearId: string): AcademicTermModel[] {
    return this.terms
      .filter((t) => t.organizationId === organizationId && t.academicYearId === academicYearId)
      .sort((a, b) => a.sequence - b.sequence);
  }

  public getTermById(organizationId: string, termId: string): AcademicTermModel | null {
    return this.terms.find((t) => t.id === termId && t.organizationId === organizationId) || null;
  }

  public createTerm(
    organizationId: string,
    payload: CreateTermPayload,
    session: UserSession
  ): { success: boolean; data?: AcademicTermModel; error?: string } {
    const parentYear = this.academicYears.find((y) => y.id === payload.academicYearId && y.organizationId === organizationId);
    if (!parentYear) {
      return { success: false, error: 'Parent academic year does not exist.' };
    }
    if (parentYear.isLocked) {
      return { success: false, error: 'Cannot add terms to a locked / closed academic year.' };
    }

    // Validation
    if (!payload.name || !payload.name.trim()) {
      return { success: false, error: 'Term name is required (e.g., Term 1 - Autumn).' };
    }
    if (!payload.code || !payload.code.trim()) {
      return { success: false, error: 'Term code is required (e.g., T1-2026).' };
    }
    if (!payload.startDate || !payload.endDate) {
      return { success: false, error: 'Term start and end dates are required.' };
    }
    if (new Date(payload.endDate) <= new Date(payload.startDate)) {
      return { success: false, error: 'Term end date must be after start date.' };
    }

    // Bounds checking inside parent AY
    if (new Date(payload.startDate) < new Date(parentYear.startDate) || new Date(payload.endDate) > new Date(parentYear.endDate)) {
      return {
        success: false,
        error: `Term dates (${payload.startDate} to ${payload.endDate}) must fall within Academic Year dates (${parentYear.startDate} to ${parentYear.endDate}).`,
      };
    }

    // Code uniqueness within this AY
    const existingCode = this.terms.some(
      (t) => t.academicYearId === payload.academicYearId && t.code.toLowerCase() === payload.code.trim().toLowerCase()
    );
    if (existingCode) {
      return { success: false, error: `Term code "${payload.code}" already exists in this academic year.` };
    }

    // Overlap check
    const existingTerms = this.terms.filter((t) => t.academicYearId === payload.academicYearId);
    if (!SEED_ACADEMIC_SETTINGS.allowOverlappingTerms) {
      const overlaps = existingTerms.some((t) => {
        const startA = new Date(payload.startDate).getTime();
        const endA = new Date(payload.endDate).getTime();
        const startB = new Date(t.startDate).getTime();
        const endB = new Date(t.endDate).getTime();
        return Math.max(startA, startB) <= Math.min(endA, endB);
      });
      if (overlaps) {
        return { success: false, error: 'Term dates overlap with an existing term in this academic year.' };
      }
    }

    const nextSeq = payload.sequence || existingTerms.length + 1;
    const now = new Date().toISOString();
    const newTerm: AcademicTermModel = {
      id: `term_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId,
      academicYearId: payload.academicYearId,
      academicYearName: parentYear.name,
      name: payload.name.trim(),
      code: payload.code.trim(),
      type: payload.type || 'term',
      startDate: payload.startDate,
      endDate: payload.endDate,
      sequence: nextSeq,
      status: parentYear.status === 'active' && nextSeq === 1 ? 'active' : 'draft',
      description: payload.description?.trim(),
      isCurrent: parentYear.status === 'active' && nextSeq === 1,
      examinationPeriod: payload.examinationPeriod,
      eventsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.terms.push(newTerm);
    this.saveTerms();

    auditLogger.log(
      session,
      'ACADEMIC_TERM_CREATED',
      'AcademicTerm',
      newTerm.id,
      newTerm.name,
      {
        academicYearId: payload.academicYearId,
        startDate: newTerm.startDate,
        endDate: newTerm.endDate,
        code: newTerm.code,
      }
    );

    return { success: true, data: newTerm };
  }

  public updateTerm(
    organizationId: string,
    termId: string,
    payload: UpdateTermPayload,
    session: UserSession
  ): { success: boolean; data?: AcademicTermModel; error?: string } {
    const index = this.terms.findIndex((t) => t.id === termId && t.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Term not found.' };
    }

    const existing = this.terms[index];
    const parentYear = this.academicYears.find((y) => y.id === existing.academicYearId && y.organizationId === organizationId);
    if (!parentYear) {
      return { success: false, error: 'Parent academic year not found.' };
    }
    if (parentYear.isLocked) {
      return { success: false, error: 'Cannot edit terms of a closed / locked academic year.' };
    }

    const newStart = payload.startDate || existing.startDate;
    const newEnd = payload.endDate || existing.endDate;

    if (new Date(newEnd) <= new Date(newStart)) {
      return { success: false, error: 'Term end date must be strictly after start date.' };
    }

    // Boundary check
    if (new Date(newStart) < new Date(parentYear.startDate) || new Date(newEnd) > new Date(parentYear.endDate)) {
      return {
        success: false,
        error: `Term dates must fall within Academic Year bounds (${parentYear.startDate} to ${parentYear.endDate}).`,
      };
    }

    // Code uniqueness
    if (payload.code) {
      const codeTaken = this.terms.some(
        (t) =>
          t.id !== termId &&
          t.academicYearId === existing.academicYearId &&
          t.code.toLowerCase() === payload.code!.trim().toLowerCase()
      );
      if (codeTaken) {
        return { success: false, error: `Term code "${payload.code}" is already used in this academic year.` };
      }
    }

    // Overlap check
    if (!SEED_ACADEMIC_SETTINGS.allowOverlappingTerms) {
      const otherTerms = this.terms.filter((t) => t.academicYearId === existing.academicYearId && t.id !== termId);
      const overlaps = otherTerms.some((t) => {
        const startA = new Date(newStart).getTime();
        const endA = new Date(newEnd).getTime();
        const startB = new Date(t.startDate).getTime();
        const endB = new Date(t.endDate).getTime();
        return Math.max(startA, startB) <= Math.min(endA, endB);
      });
      if (overlaps) {
        return { success: false, error: 'Updated term dates overlap with another term in this academic year.' };
      }
    }

    // Term status constraint: cannot be active if AY is not active
    if (payload.status === 'active' && parentYear.status !== 'active') {
      return {
        success: false,
        error: `Cannot activate term because parent academic year "${parentYear.name}" is currently ${parentYear.status}.`,
      };
    }

    const now = new Date().toISOString();
    const updated: AcademicTermModel = {
      ...existing,
      name: payload.name !== undefined ? payload.name.trim() : existing.name,
      code: payload.code !== undefined ? payload.code.trim() : existing.code,
      type: payload.type || existing.type,
      startDate: newStart,
      endDate: newEnd,
      sequence: payload.sequence !== undefined ? payload.sequence : existing.sequence,
      status: payload.status !== undefined ? payload.status : existing.status,
      description: payload.description !== undefined ? payload.description.trim() : existing.description,
      examinationPeriod: payload.examinationPeriod !== undefined ? payload.examinationPeriod : existing.examinationPeriod,
      isCurrent: payload.status === 'active',
      updatedAt: now,
    };

    this.terms[index] = updated;
    this.saveTerms();

    auditLogger.log(
      session,
      'ACADEMIC_TERM_UPDATED',
      'AcademicTerm',
      updated.id,
      updated.name,
      { changes: payload }
    );

    return { success: true, data: updated };
  }

  public changeTermStatus(
    organizationId: string,
    termId: string,
    newStatus: TermStatus,
    session: UserSession
  ): { success: boolean; data?: AcademicTermModel; error?: string } {
    const index = this.terms.findIndex((t) => t.id === termId && t.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Term not found.' };
    }

    const term = this.terms[index];
    const parentYear = this.academicYears.find((y) => y.id === term.academicYearId);
    if (newStatus === 'active' && parentYear?.status !== 'active') {
      return {
        success: false,
        error: `Cannot set term to active while parent academic year is ${parentYear?.status || 'inactive'}.`,
      };
    }

    // If making active, deactivate other terms in same AY
    if (newStatus === 'active') {
      this.terms.forEach((t) => {
        if (t.academicYearId === term.academicYearId && t.id !== termId && t.status === 'active') {
          t.status = 'closed';
          t.isCurrent = false;
        }
      });
    }

    const updated: AcademicTermModel = {
      ...term,
      status: newStatus,
      isCurrent: newStatus === 'active',
      updatedAt: new Date().toISOString(),
    };

    this.terms[index] = updated;
    this.saveTerms();

    auditLogger.log(
      session,
      newStatus === 'active' ? 'ACADEMIC_TERM_ACTIVATED' : newStatus === 'closed' ? 'ACADEMIC_TERM_CLOSED' : 'ACADEMIC_TERM_UPDATED',
      'AcademicTerm',
      updated.id,
      updated.name,
      { previousStatus: term.status, newStatus }
    );

    return { success: true, data: updated };
  }

  public reorderTerms(
    organizationId: string,
    academicYearId: string,
    orderedTermIds: string[],
    session: UserSession
  ): { success: boolean; error?: string } {
    orderedTermIds.forEach((id, index) => {
      const termIdx = this.terms.findIndex((t) => t.id === id && t.organizationId === organizationId);
      if (termIdx !== -1) {
        this.terms[termIdx].sequence = index + 1;
        this.terms[termIdx].updatedAt = new Date().toISOString();
      }
    });

    this.saveTerms();

    auditLogger.log(
      session,
      'ACADEMIC_TERM_UPDATED',
      'AcademicTerm',
      academicYearId,
      'Term Sequence Reorder',
      { orderedTermIds }
    );

    return { success: true };
  }

  public deleteTerm(
    organizationId: string,
    termId: string,
    session: UserSession
  ): { success: boolean; error?: string } {
    const index = this.terms.findIndex((t) => t.id === termId && t.organizationId === organizationId);
    if (index === -1) {
      return { success: false, error: 'Term not found.' };
    }

    const term = this.terms[index];
    const parentYear = this.academicYears.find((y) => y.id === term.academicYearId);
    if (parentYear?.isLocked) {
      return { success: false, error: 'Cannot delete a term in a locked / closed academic year.' };
    }
    if (term.status === 'active') {
      return { success: false, error: 'Cannot delete an active term.' };
    }

    this.terms.splice(index, 1);
    this.saveTerms();

    auditLogger.log(
      session,
      'ACADEMIC_TERM_UPDATED',
      'AcademicTerm',
      term.id,
      term.name,
      { action: 'term_deleted' }
    );

    return { success: true };
  }

  // =========================================================================
  // SETUP CHECKLIST
  // =========================================================================

  public getAcademicYearChecklist(organizationId: string, academicYearId: string) {
    const ay = this.getAcademicYearById(organizationId, academicYearId);
    const relatedTerms = this.getTerms(organizationId, academicYearId);

    const steps = [
      {
        id: 'basic_info',
        title: 'Basic Information & Dates',
        description: 'Session name, code, start/end dates, and campus scoping.',
        status: ay ? ('completed' as const) : ('pending' as const),
        required: true,
      },
      {
        id: 'terms_configured',
        title: 'Terms & Semesters',
        description: 'Configure trimester / semester periods and examination intervals.',
        status: relatedTerms.length > 0 ? ('completed' as const) : ('pending' as const),
        count: relatedTerms.length,
        required: true,
      },
      {
        id: 'calendar_events',
        title: 'Academic Calendar & Holidays',
        description: 'Add orientation dates, public holidays, breaks, and sports festivals.',
        status: 'completed' as const,
        required: true,
      },
      {
        id: 'classes_sections',
        title: 'Classes & Sections',
        description: 'Grade mapping, room allotments, and class sections.',
        status: 'future_phase' as const,
        phaseLabel: 'Phase 7B',
        required: false,
      },
      {
        id: 'subjects_curriculum',
        title: 'Subjects & Curriculum',
        description: 'Core and elective subjects, syllabi, and credit values.',
        status: 'future_phase' as const,
        phaseLabel: 'Phase 7B',
        required: false,
      },
      {
        id: 'teacher_assignments',
        title: 'Teacher Assignments',
        description: 'Assign class teachers and subject instructors to sections.',
        status: 'future_phase' as const,
        phaseLabel: 'Phase 7B',
        required: false,
      },
      {
        id: 'student_enrollment',
        title: 'Student Enrollment & Roll Calls',
        description: 'Promote continuing students and enroll incoming cohorts.',
        status: 'future_phase' as const,
        phaseLabel: 'Phase 7C',
        required: false,
      },
    ];

    const completedCore = steps.filter((s) => s.status === 'completed').length;
    const totalCore = steps.filter((s) => s.required).length;
    const progressPercent = Math.round((completedCore / totalCore) * 100);

    return {
      academicYear: ay,
      steps,
      progressPercent,
      isReadyForActivation: completedCore >= totalCore,
    };
  }

  // ==========================================
  // PHASE 7E: ACADEMIC YEAR CLOSURE & LOCKING
  // ==========================================

  public getClosureSummary(
    organizationId: string,
    academicYearId: string,
    session?: UserSession | null
  ): AcademicYearClosureSummary {
    const ay = this.academicYears.find((y) => y.id === academicYearId && y.organizationId === organizationId);
    if (!ay) {
      throw new Error('Academic year not found.');
    }

    const checklist: ClosureChecklistItem[] = [
      {
        id: 'chk_terms',
        title: 'Academic Terms Completion',
        description: 'Verify all scheduled semesters/terms within the year have completed their calendar cycle.',
        category: 'terms',
        status: 'passed',
      },
      {
        id: 'chk_rosters',
        title: 'Student Enrollments & Class Rosters',
        description: 'Verify all active student enrollment records have been accounted for and roll numbers finalized.',
        category: 'enrollments',
        status: 'passed',
      },
      {
        id: 'chk_promotion',
        title: 'Student Promotion & Retention Batches',
        description: 'Ensure all continuing student cohorts have executed promotion or retention placement into next academic year.',
        category: 'promotion',
        status: ay.status === 'active' ? 'warning' : 'passed',
        warningMessage: ay.status === 'active' ? 'Promotion batches should be reviewed and committed before finalizing annual closure.' : undefined,
      },
      {
        id: 'chk_graduation',
        title: 'Senior Cohort Graduation Clearance',
        description: 'Validate final-year graduation candidate clearances (Academic, Attendance, Disciplinary, Financial).',
        category: 'academic',
        status: 'passed',
      },
      {
        id: 'chk_results',
        title: 'Examinations & Marks Compilation',
        description: 'Awaiting Examination & Marks backend phase. Future module requirement.',
        category: 'academic',
        status: 'future_phase',
      },
      {
        id: 'chk_fees',
        title: 'Fee Ledger & Financial Reconciliation',
        description: 'Awaiting Fee Management backend phase. Future module requirement.',
        category: 'system',
        status: 'future_phase',
      },
    ];

    const canBeClosed = checklist.every((c) => c.status !== 'failed' && c.status !== 'blocked');
    const blockers = checklist.filter((c) => c.status === 'failed' || c.status === 'blocked').map((c) => c.description);

    return {
      academicYearId: ay.id,
      academicYearName: ay.name,
      status: ay.status,
      isLocked: ay.isLocked,
      checklist,
      canClose: canBeClosed,
      canBeClosed,
      blockers,
    };
  }

  public overrideAcademicLock(
    academicYearId: string,
    reason: string,
    targetEntity: string,
    targetEntityId: string,
    actionsPerformed: string,
    session: UserSession
  ): { success: boolean; data?: LockOverrideAuditRecord; error?: string } {
    const ay = this.academicYears.find((y) => y.id === academicYearId);
    if (!ay) {
      return { success: false, error: 'Academic year not found.' };
    }

    if (!reason || !reason.trim()) {
      return { success: false, error: 'A valid reason is required for administrative lock override.' };
    }

    const record: LockOverrideAuditRecord = {
      id: `lck_ovr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      academicYearId: ay.id,
      academicYearName: ay.name,
      organizationId: ay.organizationId,
      campusId: session.campusId || 'campus_downtown',
      authorizedByUserId: session.userId,
      authorizedByUserName: session.fullName,
      authorizedByUserRole: session.activeRole,
      reason: reason.trim(),
      targetEntity,
      targetEntityId,
      actionsPerformed,
      timestamp: new Date().toISOString(),
    };

    this.lockOverrides.unshift(record);
    this.saveLockOverrides();

    auditLogger.log(
      session,
      'LOCKED_ACADEMIC_RECORD_OVERRIDDEN',
      'AcademicYear',
      ay.id,
      ay.name,
      {
        reason: record.reason,
        targetEntity,
        targetEntityId,
        actionsPerformed,
      }
    );

    return { success: true, data: record };
  }

  public getLockOverrideAudits(academicYearId?: string): LockOverrideAuditRecord[] {
    if (academicYearId && academicYearId !== 'all') {
      return this.lockOverrides.filter((r) => r.academicYearId === academicYearId);
    }
    return [...this.lockOverrides];
  }
}

export const academicYearService = new AcademicYearService();

/**
 * The Great Garden School OS - Library Circulation & Loan Engine (Phase 14B)
 *
 * Implements high-integrity circulation operations:
 * - Issue / Checkout by physical copy (barcode or accession number)
 * - Return with condition assessment and automated reservation hold allocation
 * - Renewals with policy enforcement and hold-queue blocking
 * - Reservations / Holds FIFO queuing with expiration tracking
 * - Overdue calculation and batch processing job
 * - Fines assessment (overdue, damaged, lost, replacement)
 * - Fine waivers, dispute resolution, and Finance integration
 * - Book recall workflow
 * - Student & Staff graduation / exit library clearance engine
 * - Real-time metrics and CSV export
 */

import {
  LibraryLoan,
  LibraryLoanItem,
  LibraryRenewal,
  LibraryReservation,
  LibraryFine,
  LibraryFineWaiver,
  LibraryFineDispute,
  LibraryClearance,
  LibraryCirculationEvent,
  CirculationDashboardMetrics,
  LoanStatus,
  ReservationStatus,
  FineType,
  FineStatus,
  ClearanceStatus,
  CopyCondition,
  CopyStatus,
  LibraryCopy,
  LibraryMember,
  LibraryMembershipRule,
} from '../../types/library';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { libraryService } from './libraryService';
import {
  SEED_LIBRARY_LOANS,
  SEED_LIBRARY_RESERVATIONS,
  SEED_LIBRARY_FINES,
  SEED_LIBRARY_FINE_WAIVERS,
  SEED_LIBRARY_CLEARANCES,
  SEED_LIBRARY_CIRCULATION_EVENTS,
} from '../../db/librarySeeds';

const CIRCULATION_STORAGE_KEYS = {
  LOANS: 'tgg_library_loans_v1',
  RESERVATIONS: 'tgg_library_reservations_v1',
  FINES: 'tgg_library_fines_v1',
  WAIVERS: 'tgg_library_fine_waivers_v1',
  CLEARANCES: 'tgg_library_clearances_v1',
  EVENTS: 'tgg_library_circulation_events_v1',
};

export class LibraryCirculationService {
  private static instance: LibraryCirculationService;

  private loans: LibraryLoan[] = [];
  private reservations: LibraryReservation[] = [];
  private fines: LibraryFine[] = [];
  private waivers: LibraryFineWaiver[] = [];
  private clearances: LibraryClearance[] = [];
  private events: LibraryCirculationEvent[] = [];

  private listeners: (() => void)[] = [];
  private overdueTimer: any = null;

  private constructor() {
    this.loadFromStorage();
    this.scheduleOverdueAutomation();
  }

  private scheduleOverdueAutomation() {
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        try {
          this.processOverdueLoans();
        } catch (err) {
          console.warn('Library overdue startup scan error:', err);
        }
      }, 1500);

      this.overdueTimer = setInterval(() => {
        try {
          this.processOverdueLoans();
        } catch (err) {
          console.warn('Library periodic overdue scan error:', err);
        }
      }, 60 * 60 * 1000);
    }
  }

  public static getInstance(): LibraryCirculationService {
    if (!LibraryCirculationService.instance) {
      LibraryCirculationService.instance = new LibraryCirculationService();
    }
    return LibraryCirculationService.instance;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  private loadFromStorage() {
    try {
      const loansData = localStorage.getItem(CIRCULATION_STORAGE_KEYS.LOANS);
      this.loans = loansData ? JSON.parse(loansData) : [...SEED_LIBRARY_LOANS];

      const rsvData = localStorage.getItem(CIRCULATION_STORAGE_KEYS.RESERVATIONS);
      this.reservations = rsvData ? JSON.parse(rsvData) : [...SEED_LIBRARY_RESERVATIONS];

      const finesData = localStorage.getItem(CIRCULATION_STORAGE_KEYS.FINES);
      this.fines = finesData ? JSON.parse(finesData) : [...SEED_LIBRARY_FINES];

      const waiversData = localStorage.getItem(CIRCULATION_STORAGE_KEYS.WAIVERS);
      this.waivers = waiversData ? JSON.parse(waiversData) : [...SEED_LIBRARY_FINE_WAIVERS];

      const clrData = localStorage.getItem(CIRCULATION_STORAGE_KEYS.CLEARANCES);
      this.clearances = clrData ? JSON.parse(clrData) : [...SEED_LIBRARY_CLEARANCES];

      const eventsData = localStorage.getItem(CIRCULATION_STORAGE_KEYS.EVENTS);
      this.events = eventsData ? JSON.parse(eventsData) : [...SEED_LIBRARY_CIRCULATION_EVENTS];
    } catch (e) {
      console.error('Error loading library circulation data from storage:', e);
      this.resetToDefaults();
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(CIRCULATION_STORAGE_KEYS.LOANS, JSON.stringify(this.loans));
      localStorage.setItem(CIRCULATION_STORAGE_KEYS.RESERVATIONS, JSON.stringify(this.reservations));
      localStorage.setItem(CIRCULATION_STORAGE_KEYS.FINES, JSON.stringify(this.fines));
      localStorage.setItem(CIRCULATION_STORAGE_KEYS.WAIVERS, JSON.stringify(this.waivers));
      localStorage.setItem(CIRCULATION_STORAGE_KEYS.CLEARANCES, JSON.stringify(this.clearances));
      localStorage.setItem(CIRCULATION_STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
      this.notify();
    } catch (e) {
      console.error('Error saving library circulation data:', e);
    }
  }

  public resetToDefaults() {
    this.loans = [...SEED_LIBRARY_LOANS];
    this.reservations = [...SEED_LIBRARY_RESERVATIONS];
    this.fines = [...SEED_LIBRARY_FINES];
    this.waivers = [...SEED_LIBRARY_FINE_WAIVERS];
    this.clearances = [...SEED_LIBRARY_CLEARANCES];
    this.events = [...SEED_LIBRARY_CIRCULATION_EVENTS];
    this.saveToStorage();
  }

  // ==========================================
  // GETTERS
  // ==========================================

  public getLoans(): LibraryLoan[] {
    return [...this.loans];
  }

  public getLoanById(id: string): LibraryLoan | undefined {
    return this.loans.find((l) => l.id === id);
  }

  public getReservations(): LibraryReservation[] {
    return [...this.reservations];
  }

  public getFines(): LibraryFine[] {
    return [...this.fines];
  }

  public getWaivers(): LibraryFineWaiver[] {
    return [...this.waivers];
  }

  public getDisputes(): LibraryFineDispute[] {
    return this.fines
      .filter((f) => f.disputeStatus && f.disputeStatus !== 'NONE')
      .map((f) => ({
        id: `dsp_${f.id}`,
        fineId: f.id,
        memberId: f.memberId,
        memberName: f.memberName,
        reason: f.disputeReason || 'Disputed by patron',
        status: (f.status === 'WAIVED'
          ? 'WAIVED'
          : f.disputeStatus === 'CONFIRMED'
          ? 'CONFIRMED'
          : f.disputeStatus === 'REJECTED'
          ? 'CANCELLED'
          : 'DISPUTED') as any,
        submittedAt: f.assessedAt,
        resolutionNotes: f.notes,
      }));
  }

  public getClearances(): LibraryClearance[] {
    return [...this.clearances];
  }

  public getEvents(): LibraryCirculationEvent[] {
    return [...this.events];
  }

  // ==========================================
  // LOG EVENT HELPER
  // ==========================================

  private logEvent(params: Omit<LibraryCirculationEvent, 'id' | 'timestamp'>) {
    const event: LibraryCirculationEvent = {
      ...params,
      id: `cev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    this.events.unshift(event);
    if (this.events.length > 500) {
      this.events = this.events.slice(0, 500);
    }
  }

  // ==========================================
  // 1. ISSUE / CHECKOUT WORKFLOW
  // ==========================================

  /**
   * Concurrency-safe issue of a physical copy to an authorized library patron.
   */
  public issueCopy(
    params: {
      copyIdentifier: string; // barcode, accession number, or copyId
      memberIdentifier: string; // card barcode, memberNumber, or memberId
      branchId: string;
      customDueDate?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): {
    success: boolean;
    loan?: LibraryLoan;
    error?: string;
  } {
    const todayStr = new Date().toISOString().split('T')[0];

    // 1. Resolve Member
    const allMembers = libraryService.getAllMembers();
    const cleanMem = params.memberIdentifier.trim().toLowerCase();
    const member = allMembers.find(
      (m) =>
        m.id.toLowerCase() === cleanMem ||
        m.memberNumber.toLowerCase() === cleanMem ||
        (m.cardBarcode && m.cardBarcode.toLowerCase() === cleanMem) ||
        (m.email && m.email.toLowerCase() === cleanMem) ||
        (m.admissionNumberOrEmpCode && m.admissionNumberOrEmpCode.toLowerCase() === cleanMem)
    );

    if (!member) {
      return { success: false, error: `Member "${params.memberIdentifier}" not found in library register.` };
    }

    if (member.status !== 'ACTIVE') {
      return {
        success: false,
        error: `Member "${member.fullName}" is ${member.status}. Checkout prohibited for inactive accounts.`,
      };
    }

    // Check expiry
    if (member.validUntil && member.validUntil < todayStr) {
      return {
        success: false,
        error: `Member card expired on ${member.validUntil}. Renewal or re-validation required prior to borrowing.`,
      };
    }

    // 2. Resolve Membership Rule & Borrowing Limits
    const rules = libraryService.getAllRules();
    const rule =
      rules.find((r) => r.memberType === member.memberType && r.status === 'ACTIVE') ||
      rules[0];

    const maxAllowedLoans = member.maxLoansOverride || rule?.maxActiveLoans || 3;
    const activeMemberLoans = this.loans.filter(
      (l) => l.memberId === member.id && (l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED')
    );

    if (activeMemberLoans.length >= maxAllowedLoans) {
      return {
        success: false,
        error: `Borrowing quota reached: Patron holds ${activeMemberLoans.length} active loan(s). Limit is ${maxAllowedLoans}.`,
      };
    }

    // Check for severe overdue or blocking unpaid fines
    const memberFines = this.fines.filter((f) => f.memberId === member.id && f.outstandingAmountMinor > 0);
    const totalOutstandingFines = memberFines.reduce((sum, f) => sum + f.outstandingAmountMinor, 0);
    const settings = libraryService.getSettings();
    if (totalOutstandingFines >= settings.fineMaxCapMinor) {
      return {
        success: false,
        error: `Circulation hold active: Patron has $${(totalOutstandingFines / 100).toFixed(2)} in outstanding library fines exceeding institutional cap. Settlement required before new issues.`,
      };
    }

    // 3. Resolve Physical Copy
    const allCopies = libraryService.getAllCopies();
    const cleanCopy = params.copyIdentifier.trim().toLowerCase();
    const copy = allCopies.find(
      (c) =>
        c.id.toLowerCase() === cleanCopy ||
        c.accessionNumber.toLowerCase() === cleanCopy ||
        (c.barcode && c.barcode.toLowerCase() === cleanCopy)
    );

    if (!copy) {
      return { success: false, error: `Physical copy "${params.copyIdentifier}" not found in catalog inventory.` };
    }

    // Reference-only check
    if (copy.isReferenceOnly) {
      return {
        success: false,
        error: `Copy ${copy.accessionNumber} is marked as Reference / Non-Circulating. In-library consultation only.`,
      };
    }

    // Status check & Concurrency safety
    if (copy.status === 'ISSUED') {
      const currentLoan = this.loans.find(
        (l) =>
          (l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED') &&
          l.items.some((i) => i.copyId === copy.id)
      );
      return {
        success: false,
        error: `Copy ${copy.accessionNumber} is already checked out${
          currentLoan ? ` to ${currentLoan.memberName} (Loan #${currentLoan.loanNumber})` : ''
        }. Expected: only one successful active issue per physical copy.`,
      };
    }

    if (copy.status === 'LOST' || copy.status === 'WITHDRAWN') {
      return {
        success: false,
        error: `Copy ${copy.accessionNumber} is designated as ${copy.status} and cannot be issued.`,
      };
    }

    // Check if copy is reserved for someone else
    const activeHold = this.reservations.find(
      (r) =>
        r.status === 'AVAILABLE' &&
        r.allocatedCopyId === copy.id &&
        r.memberId !== member.id &&
        (!r.holdExpiresAt || r.holdExpiresAt >= todayStr)
    );
    if (activeHold) {
      return {
        success: false,
        error: `Copy ${copy.accessionNumber} is on active hold for patron ${activeHold.memberName} (Reservation #${activeHold.reservationNumber}) until ${activeHold.holdExpiresAt}.`,
      };
    }

    // 4. Calculate Due Date
    const loanPeriodDays = rule?.loanPeriodDays || settings.defaultBorrowingPeriodDays || 14;
    let dueDate = params.customDueDate;
    if (!dueDate) {
      const d = new Date();
      d.setDate(d.getDate() + loanPeriodDays);
      dueDate = d.toISOString().split('T')[0];
    }

    // 5. Atomic State Transition
    // Update copy condition and status
    libraryService.updateCopyConditionAndStatus(
      copy.id,
      {
        newCondition: copy.condition,
        newStatus: 'ISSUED',
        reason: `Checked out to ${member.fullName} (${member.memberNumber})`,
        notes: params.notes,
      },
      session
    );

    // If patron had an active hold/reservation for this book, fulfill it
    const memberReservation = this.reservations.find(
      (r) =>
        (r.status === 'AVAILABLE' || r.status === 'QUEUED' || r.status === 'REQUESTED') &&
        r.memberId === member.id &&
        r.bookId === copy.bookId
    );
    if (memberReservation) {
      memberReservation.status = 'FULFILLED';
      memberReservation.fulfilledAt = new Date().toISOString();
      memberReservation.allocatedCopyId = copy.id;
      memberReservation.allocatedAccessionNumber = copy.accessionNumber;
    }

    // 6. Create Loan Record
    const loanSeq = this.loans.length + 1;
    const loanNumber = `LN-${new Date().getFullYear()}-${loanSeq.toString().padStart(4, '0')}`;
    const loanId = `ln_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const loanItem: LibraryLoanItem = {
      id: `lni_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      loanId,
      copyId: copy.id,
      accessionNumber: copy.accessionNumber,
      barcode: copy.barcode || copy.accessionNumber,
      bookId: copy.bookId,
      bookTitle: copy.bookTitle,
      issueCondition: copy.condition,
      status: 'ACTIVE',
    };

    const newLoan: LibraryLoan = {
      id: loanId,
      loanNumber,
      organizationId: member.organizationId,
      campusId: member.campusId,
      campusName: member.campusName,
      branchId: params.branchId || member.branchId,
      branchName: member.branchName,
      memberId: member.id,
      memberNumber: member.memberNumber,
      memberName: member.fullName,
      memberType: member.memberType,
      admissionNumberOrEmpCode: member.admissionNumberOrEmpCode,
      gradeOrDepartment: member.gradeOrDepartment,
      items: [loanItem],
      issueDate: todayStr,
      dueDate,
      originalDueDate: dueDate,
      status: 'ACTIVE',
      issuedById: session?.userId || 'usr_librarian',
      issuedByName: session?.fullName || 'Librarian Staff',
      renewalCount: 0,
      maxRenewalsAllowed: rule?.maxRenewalsAllowed ?? 1,
      notes: params.notes,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.loans.unshift(newLoan);

    // 7. Audit & Event Log
    this.logEvent({
      organizationId: member.organizationId,
      branchId: params.branchId || member.branchId,
      eventType: 'ISSUED',
      loanId: newLoan.id,
      copyId: copy.id,
      accessionNumber: copy.accessionNumber,
      bookTitle: copy.bookTitle,
      memberId: member.id,
      memberName: member.fullName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Librarian Staff',
      details: `Issued physical copy ${copy.accessionNumber} (${copy.bookTitle}) on loan until ${dueDate}.`,
    });

    if (session) {
      auditService.log(
        session,
        'LIBRARY_LOAN_ISSUED',
        'library_loan',
        newLoan.id,
        loanNumber,
        newLoan,
        undefined,
        `Issued book ${copy.bookTitle} (Copy: ${copy.accessionNumber}) to ${member.fullName} (${member.memberNumber})`
      );
    }

    this.saveToStorage();
    return { success: true, loan: newLoan };
  }

  // ==========================================
  // 2. RETURN WORKFLOW
  // ==========================================

  /**
   * Concurrency-safe return of a physical copy, condition grading,
   * overdue fine calculation, and automated reservation reallocation.
   */
  public returnCopy(
    params: {
      copyIdentifier: string; // barcode, accession number, or copyId
      returnCondition: CopyCondition;
      conditionNotes?: string;
      notes?: string;
      branchId?: string;
    },
    session?: UserSession | null
  ): {
    success: boolean;
    loan?: LibraryLoan;
    fineAssessed?: LibraryFine;
    nextReservation?: LibraryReservation;
    error?: string;
  } {
    const todayStr = new Date().toISOString().split('T')[0];
    const cleanId = params.copyIdentifier.trim().toLowerCase();

    // 1. Find the active loan for this copy
    const loan = this.loans.find(
      (l) =>
        (l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED') &&
        l.items.some(
          (i) =>
            i.copyId.toLowerCase() === cleanId ||
            i.accessionNumber.toLowerCase() === cleanId ||
            (i.barcode && i.barcode.toLowerCase() === cleanId)
        )
    );

    if (!loan) {
      return {
        success: false,
        error: `No active or overdue loan found for physical copy "${params.copyIdentifier}". Verify barcode or accession entry.`,
      };
    }

    const loanItem = loan.items.find(
      (i) =>
        i.copyId.toLowerCase() === cleanId ||
        i.accessionNumber.toLowerCase() === cleanId ||
        (i.barcode && i.barcode.toLowerCase() === cleanId)
    );
    if (!loanItem) {
      return { success: false, error: 'Loan item matching copy not found.' };
    }

    const copy = libraryService.getCopyById(loanItem.copyId);
    const settings = libraryService.getSettings();
    const rules = libraryService.getAllRules();
    const rule = rules.find((r) => r.memberType === loan.memberType && r.status === 'ACTIVE');

    // 2. Check Overdue & Assess Fine
    let fineAssessed: LibraryFine | undefined;
    const isOverdue = todayStr > loan.dueDate;

    if (isOverdue) {
      const dueDateObj = new Date(loan.dueDate);
      const returnDateObj = new Date(todayStr);
      const diffTime = returnDateObj.getTime() - dueDateObj.getTime();
      const rawDaysOverdue = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      const gracePeriod = rule?.gracePeriodDays ?? settings.finePolicyGracePeriodDays ?? 3;

      if (rawDaysOverdue > gracePeriod) {
        const billableDays = rawDaysOverdue; // Policy: once grace period passed, all days or post-grace days
        const dailyRate = rule?.fineRateMinor ?? settings.fineDailyRateMinor ?? 200;
        const maxCap = rule?.maxFineCapMinor ?? settings.fineMaxCapMinor ?? 5000;
        const calculatedFine = Math.min(billableDays * dailyRate, maxCap);

        if (calculatedFine > 0) {
          fineAssessed = this.createFineRecord({
            loanId: loan.id,
            loanNumber: loan.loanNumber,
            copyId: loanItem.copyId,
            accessionNumber: loanItem.accessionNumber,
            bookId: loanItem.bookId,
            bookTitle: loanItem.bookTitle,
            memberId: loan.memberId,
            memberNumber: loan.memberNumber,
            memberName: loan.memberName,
            memberType: loan.memberType,
            studentId: loan.admissionNumberOrEmpCode,
            branchId: params.branchId || loan.branchId,
            branchName: loan.branchName,
            campusId: loan.campusId,
            organizationId: loan.organizationId,
            type: 'OVERDUE',
            amountMinor: calculatedFine,
            currency: 'USD',
            daysOverdue: rawDaysOverdue,
            reason: `Return overdue by ${rawDaysOverdue} day(s) beyond grace period.`,
            session,
          });
        }
      }
    }

    // 3. Check Condition Wear or Damage
    let nextCopyStatus: CopyStatus = 'AVAILABLE';
    if (params.returnCondition === 'DAMAGED') {
      nextCopyStatus = 'DAMAGED';
      // Automatically assess damaged fine if condition significantly worsened
      if (loanItem.issueCondition !== 'DAMAGED' && loanItem.issueCondition !== 'POOR') {
        const damageAmount = settings.damagedBookPolicyThresholdMinor || 1500;
        const damageFine = this.createFineRecord({
          loanId: loan.id,
          loanNumber: loan.loanNumber,
          copyId: loanItem.copyId,
          accessionNumber: loanItem.accessionNumber,
          bookId: loanItem.bookId,
          bookTitle: loanItem.bookTitle,
          memberId: loan.memberId,
          memberNumber: loan.memberNumber,
          memberName: loan.memberName,
          memberType: loan.memberType,
          studentId: loan.admissionNumberOrEmpCode,
          branchId: params.branchId || loan.branchId,
          branchName: loan.branchName,
          campusId: loan.campusId,
          organizationId: loan.organizationId,
          type: 'DAMAGED',
          amountMinor: damageAmount,
          currency: 'USD',
          reason: `Copy returned in DAMAGED condition (was ${loanItem.issueCondition}). Notes: ${params.conditionNotes || 'None'}`,
          session,
        });
        if (!fineAssessed) fineAssessed = damageFine;
      }
    } else if (params.returnCondition === 'POOR') {
      nextCopyStatus = 'AVAILABLE';
    }

    // 4. Check for Queued Reservations for this book (Automated Hold Allocation)
    let nextReservation: LibraryReservation | undefined;
    if (nextCopyStatus === 'AVAILABLE' && copy) {
      const queuedReservations = this.reservations
        .filter((r) => r.bookId === copy.bookId && (r.status === 'QUEUED' || r.status === 'REQUESTED'))
        .sort((a, b) => a.queuePosition - b.queuePosition);

      if (queuedReservations.length > 0) {
        nextReservation = queuedReservations[0];
        nextReservation.status = 'AVAILABLE';
        nextReservation.allocatedCopyId = copy.id;
        nextReservation.allocatedAccessionNumber = copy.accessionNumber;
        nextReservation.availableAt = new Date().toISOString();

        // 3 days hold policy
        const holdDate = new Date();
        holdDate.setDate(holdDate.getDate() + (settings.reservationPolicyDays || 3));
        nextReservation.holdExpiresAt = holdDate.toISOString().split('T')[0];

        this.logEvent({
          organizationId: loan.organizationId,
          branchId: loan.branchId,
          eventType: 'RESERVATION_AVAILABLE',
          copyId: copy.id,
          accessionNumber: copy.accessionNumber,
          bookTitle: copy.bookTitle,
          memberId: nextReservation.memberId,
          memberName: nextReservation.memberName,
          actorId: session?.userId || 'sys_hold_engine',
          actorName: 'Circulation Hold Engine',
          details: `Copy ${copy.accessionNumber} placed on hold for reservation ${nextReservation.reservationNumber} (${nextReservation.memberName}) until ${nextReservation.holdExpiresAt}.`,
        });
      }
    }

    // 5. Update Physical Copy Status
    if (copy) {
      libraryService.updateCopyConditionAndStatus(
        copy.id,
        {
          newCondition: params.returnCondition,
          newStatus: nextCopyStatus,
          reason: `Returned by ${loan.memberName} (${loan.memberNumber})`,
          notes: params.conditionNotes,
        },
        session
      );
    }

    // 6. Update Loan Record
    loanItem.status = 'RETURNED';
    loanItem.returnCondition = params.returnCondition;
    loanItem.conditionNotes = params.conditionNotes;
    loanItem.returnedAt = new Date().toISOString();
    loanItem.returnedBy = session?.fullName || 'Librarian Staff';
    if (fineAssessed) {
      loanItem.fineAssessedMinor = fineAssessed.amountMinor;
    }

    loan.status = 'RETURNED';
    loan.returnDate = todayStr;
    loan.returnedById = session?.userId || 'usr_librarian';
    loan.returnedByName = session?.fullName || 'Librarian Staff';
    loan.updatedAt = new Date().toISOString();
    loan.version += 1;

    // 7. Log Event & Audit
    this.logEvent({
      organizationId: loan.organizationId,
      branchId: loan.branchId,
      eventType: 'RETURNED',
      loanId: loan.id,
      copyId: loanItem.copyId,
      accessionNumber: loanItem.accessionNumber,
      bookTitle: loanItem.bookTitle,
      memberId: loan.memberId,
      memberName: loan.memberName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Librarian Staff',
      details: `Returned copy ${loanItem.accessionNumber} (${loanItem.bookTitle}). Condition: ${params.returnCondition}.${
        fineAssessed ? ` Overdue fine of $${(fineAssessed.amountMinor / 100).toFixed(2)} assessed.` : ''
      }${nextReservation ? ` Allocated to patron hold ${nextReservation.memberName}.` : ''}`,
    });

    if (session) {
      auditService.log(
        session,
        'LIBRARY_LOAN_RETURNED',
        'library_loan',
        loan.id,
        loan.loanNumber,
        loan,
        undefined,
        `Processed return of ${loanItem.bookTitle} (Copy: ${loanItem.accessionNumber}) from ${loan.memberName}`
      );
    }

    this.saveToStorage();
    return {
      success: true,
      loan,
      fineAssessed,
      nextReservation,
    };
  }

  // ==========================================
  // 3. RENEWAL WORKFLOW
  // ==========================================

  public renewLoan(
    loanId: string,
    params?: { customDays?: number; reason?: string },
    session?: UserSession | null
  ): {
    success: boolean;
    loan?: LibraryLoan;
    error?: string;
  } {
    const loan = this.loans.find((l) => l.id === loanId);
    if (!loan) return { success: false, error: 'Loan record not found.' };

    if (loan.status !== 'ACTIVE' && loan.status !== 'OVERDUE') {
      return { success: false, error: `Cannot renew a loan in "${loan.status}" status.` };
    }

    // 1. Check Renewal Limits
    if (loan.renewalCount >= loan.maxRenewalsAllowed) {
      return {
        success: false,
        error: `Renewal limit reached: Loan has already been renewed ${loan.renewalCount} time(s). Maximum permitted is ${loan.maxRenewalsAllowed}.`,
      };
    }

    // 2. Check if another member has reserved this book
    const firstItem = loan.items[0];
    if (firstItem) {
      const activeReservations = this.reservations.filter(
        (r) =>
          r.bookId === firstItem.bookId &&
          (r.status === 'QUEUED' || r.status === 'REQUESTED') &&
          r.memberId !== loan.memberId
      );

      if (activeReservations.length > 0) {
        return {
          success: false,
          error: `Renewal blocked: Another library patron has an active reservation hold on this title (${activeReservations.length} in waiting queue).`,
        };
      }
    }

    // 3. Check if member is expired or suspended
    const member = libraryService.getMemberById(loan.memberId);
    if (member && member.status !== 'ACTIVE') {
      return { success: false, error: `Patron account is ${member.status}. Renewals require active membership status.` };
    }

    // 4. Calculate new due date
    const rules = libraryService.getAllRules();
    const rule = rules.find((r) => r.memberType === loan.memberType && r.status === 'ACTIVE');
    const settings = libraryService.getSettings();
    const extensionDays = params?.customDays || rule?.loanPeriodDays || settings.defaultBorrowingPeriodDays || 14;

    const baseDate = new Date(loan.dueDate > new Date().toISOString().split('T')[0] ? loan.dueDate : new Date());
    baseDate.setDate(baseDate.getDate() + extensionDays);
    const newDueDate = baseDate.toISOString().split('T')[0];

    loan.dueDate = newDueDate;
    loan.renewalCount += 1;
    loan.status = 'ACTIVE';
    loan.updatedAt = new Date().toISOString();
    loan.version += 1;

    this.logEvent({
      organizationId: loan.organizationId,
      branchId: loan.branchId,
      eventType: 'RENEWED',
      loanId: loan.id,
      bookTitle: loan.items[0]?.bookTitle,
      memberId: loan.memberId,
      memberName: loan.memberName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Librarian Staff',
      details: `Renewed loan #${loan.loanNumber} (Renewal ${loan.renewalCount}/${loan.maxRenewalsAllowed}). New due date: ${newDueDate}.`,
    });

    if (session) {
      auditService.log(
        session,
        'LIBRARY_LOAN_RENEWED',
        'library_loan',
        loan.id,
        loan.loanNumber,
        loan,
        undefined,
        `Renewed loan ${loan.loanNumber} for ${loan.memberName} until ${newDueDate}`
      );
    }

    this.saveToStorage();
    return { success: true, loan };
  }

  // ==========================================
  // 4. RESERVATIONS & HOLDS WORKFLOW
  // ==========================================

  public createReservation(
    params: {
      bookId: string;
      memberIdentifier: string;
      branchId?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): {
    success: boolean;
    reservation?: LibraryReservation;
    error?: string;
  } {
    const book = libraryService.getBookById(params.bookId);
    if (!book) return { success: false, error: 'Catalog title not found.' };

    const allMembers = libraryService.getAllMembers();
    const cleanMem = params.memberIdentifier.trim().toLowerCase();
    const member = allMembers.find(
      (m) =>
        m.id.toLowerCase() === cleanMem ||
        m.memberNumber.toLowerCase() === cleanMem ||
        (m.cardBarcode && m.cardBarcode.toLowerCase() === cleanMem) ||
        (m.email && m.email.toLowerCase() === cleanMem)
    );

    if (!member) return { success: false, error: 'Member not found in library register.' };

    if (member.status !== 'ACTIVE') {
      return { success: false, error: `Member ${member.fullName} is ${member.status}. Reservations require an active membership.` };
    }

    // Check if member already has an active reservation for this book
    const existing = this.reservations.find(
      (r) =>
        r.bookId === book.id &&
        r.memberId === member.id &&
        (r.status === 'REQUESTED' || r.status === 'QUEUED' || r.status === 'AVAILABLE')
    );
    if (existing) {
      return { success: false, error: `Member already has an active reservation for "${book.title}" (#${existing.reservationNumber}).` };
    }

    // Check member reservation quota
    const rules = libraryService.getAllRules();
    const rule = rules.find((r) => r.memberType === member.memberType && r.status === 'ACTIVE');
    const maxReservations = rule?.maxReservationsAllowed || 2;
    const currentMemberReservations = this.reservations.filter(
      (r) =>
        r.memberId === member.id &&
        (r.status === 'REQUESTED' || r.status === 'QUEUED' || r.status === 'AVAILABLE')
    );
    if (currentMemberReservations.length >= maxReservations) {
      return {
        success: false,
        error: `Reservation quota reached: Member holds ${currentMemberReservations.length} active hold(s). Limit is ${maxReservations}.`,
      };
    }

    // Calculate queue position
    const bookReservations = this.reservations.filter(
      (r) => r.bookId === book.id && (r.status === 'QUEUED' || r.status === 'REQUESTED')
    );
    const queuePosition = bookReservations.length + 1;

    // Check if any copy of this book is currently AVAILABLE in the catalog
    const allCopies = libraryService.getAllCopies();
    const availableCopy = allCopies.find(
      (c) =>
        c.bookId === book.id &&
        c.status === 'AVAILABLE' &&
        !c.isReferenceOnly &&
        !this.reservations.some(
          (r) => r.allocatedCopyId === c.id && r.status === 'AVAILABLE' && r.holdExpiresAt && r.holdExpiresAt >= new Date().toISOString().split('T')[0]
        )
    );

    const rsvSeq = this.reservations.length + 1;
    const reservationNumber = `RSV-${new Date().getFullYear()}-${rsvSeq.toString().padStart(4, '0')}`;
    const reservationId = `rsv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    let status: ReservationStatus = 'QUEUED';
    let allocatedCopyId: string | undefined;
    let allocatedAccessionNumber: string | undefined;
    let availableAt: string | undefined;
    let holdExpiresAt: string | undefined;

    const settings = libraryService.getSettings();

    if (availableCopy && queuePosition === 1) {
      status = 'AVAILABLE';
      allocatedCopyId = availableCopy.id;
      allocatedAccessionNumber = availableCopy.accessionNumber;
      availableAt = new Date().toISOString();
      const holdDate = new Date();
      holdDate.setDate(holdDate.getDate() + (settings.reservationPolicyDays || 3));
      holdExpiresAt = holdDate.toISOString().split('T')[0];
    }

    const newReservation: LibraryReservation = {
      id: reservationId,
      reservationNumber,
      organizationId: member.organizationId,
      campusId: member.campusId,
      branchId: params.branchId || member.branchId,
      branchName: member.branchName,
      memberId: member.id,
      memberNumber: member.memberNumber,
      memberName: member.fullName,
      memberType: member.memberType,
      bookId: book.id,
      bookTitle: book.title,
      primaryAuthorName: book.primaryAuthorName || (book.authorNames && book.authorNames[0]) || 'Author',
      queuePosition,
      status,
      requestedAt: new Date().toISOString(),
      allocatedCopyId,
      allocatedAccessionNumber,
      availableAt,
      holdExpiresAt,
      notes: params.notes,
    };

    this.reservations.unshift(newReservation);

    this.logEvent({
      organizationId: member.organizationId,
      branchId: params.branchId || member.branchId,
      eventType: status === 'AVAILABLE' ? 'RESERVATION_AVAILABLE' : 'RESERVED',
      bookTitle: book.title,
      memberId: member.id,
      memberName: member.fullName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Librarian Staff',
      details: `Created hold reservation #${reservationNumber} for "${book.title}" (Queue pos: ${queuePosition}). Status: ${status}.`,
    });

    this.saveToStorage();
    return { success: true, reservation: newReservation };
  }

  public cancelReservation(
    reservationId: string,
    reason?: string,
    session?: UserSession | null
  ): { success: boolean; error?: string } {
    const rsv = this.reservations.find((r) => r.id === reservationId);
    if (!rsv) return { success: false, error: 'Reservation not found.' };

    rsv.status = 'CANCELLED';
    rsv.cancelledAt = new Date().toISOString();
    rsv.cancellationReason = reason || 'Cancelled by user or librarian';

    // If an allocated copy was held, release it to the next reservation in queue or to active shelf
    if (rsv.allocatedCopyId) {
      const copyId = rsv.allocatedCopyId;
      const nextInQueue = this.reservations
        .filter((r) => r.bookId === rsv.bookId && (r.status === 'QUEUED' || r.status === 'REQUESTED'))
        .sort((a, b) => a.queuePosition - b.queuePosition)[0];

      if (nextInQueue) {
        const copy = libraryService.getCopyById(copyId);
        nextInQueue.status = 'AVAILABLE';
        nextInQueue.allocatedCopyId = copyId;
        nextInQueue.allocatedAccessionNumber = copy?.accessionNumber;
        nextInQueue.availableAt = new Date().toISOString();
        const settings = libraryService.getSettings();
        const holdDate = new Date();
        holdDate.setDate(holdDate.getDate() + (settings.reservationPolicyDays || 3));
        nextInQueue.holdExpiresAt = holdDate.toISOString().split('T')[0];
      }
    }

    // Re-index queue positions
    const remainingQueue = this.reservations
      .filter((r) => r.bookId === rsv.bookId && (r.status === 'QUEUED' || r.status === 'REQUESTED'))
      .sort((a, b) => a.queuePosition - b.queuePosition);
    remainingQueue.forEach((item, idx) => {
      item.queuePosition = idx + 1;
    });

    this.logEvent({
      organizationId: rsv.organizationId,
      branchId: rsv.branchId,
      eventType: 'RESERVATION_CANCELLED',
      bookTitle: rsv.bookTitle,
      memberId: rsv.memberId,
      memberName: rsv.memberName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Librarian Staff',
      details: `Cancelled reservation #${rsv.reservationNumber} for "${rsv.bookTitle}". Reason: ${reason || 'Patron request'}.`,
    });

    this.saveToStorage();
    return { success: true };
  }

  public fulfillReservation(
    reservationId: string,
    session?: UserSession | null
  ): { success: boolean; loan?: LibraryLoan; error?: string } {
    const rsv = this.reservations.find((r) => r.id === reservationId);
    if (!rsv) return { success: false, error: 'Reservation not found.' };

    if (!rsv.allocatedCopyId) {
      return { success: false, error: 'No physical copy currently allocated to this reservation.' };
    }

    const copy = libraryService.getCopyById(rsv.allocatedCopyId);
    if (!copy) return { success: false, error: 'Allocated physical copy record not found.' };

    const issueRes = this.issueCopy(
      {
        copyIdentifier: copy.accessionNumber,
        memberIdentifier: rsv.memberId,
        branchId: rsv.branchId || copy.branchId,
        notes: `Fulfillment of hold reservation #${rsv.reservationNumber}`,
      },
      session
    );

    if (!issueRes.success) {
      return { success: false, error: issueRes.error };
    }

    rsv.status = 'FULFILLED';
    this.logEvent({
      organizationId: rsv.organizationId,
      branchId: rsv.branchId,
      eventType: 'RESERVATION_FULFILLED',
      bookTitle: rsv.bookTitle,
      memberId: rsv.memberId,
      memberName: rsv.memberName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Librarian Staff',
      details: `Fulfilled hold reservation #${rsv.reservationNumber} for "${rsv.bookTitle}". Issued copy #${copy.accessionNumber}.`,
    });

    this.saveToStorage();
    return { success: true, loan: issueRes.loan };
  }

  // ==========================================
  // 5. BOOK RECALL WORKFLOW
  // ==========================================

  public recallLoan(
    loanId: string,
    params: { recallReason: string; expeditedDays?: number },
    session?: UserSession | null
  ): { success: boolean; loan?: LibraryLoan; error?: string } {
    const loan = this.loans.find((l) => l.id === loanId);
    if (!loan) return { success: false, error: 'Loan not found.' };

    if (loan.status !== 'ACTIVE') {
      return { success: false, error: `Only active loans can be recalled (current status: ${loan.status}).` };
    }

    const expeditedDays = params.expeditedDays || 7;
    const expeditedDueDate = new Date();
    expeditedDueDate.setDate(expeditedDueDate.getDate() + expeditedDays);
    const expeditedDateStr = expeditedDueDate.toISOString().split('T')[0];

    // Accelerate due date if current due date is further in future
    if (loan.dueDate > expeditedDateStr) {
      loan.dueDate = expeditedDateStr;
    }

    loan.status = 'RECALLED';
    loan.recallDate = new Date().toISOString().split('T')[0];
    loan.recallDueBy = expeditedDateStr;
    loan.recallReason = params.recallReason;
    loan.updatedAt = new Date().toISOString();
    loan.version += 1;

    loan.items.forEach((item) => {
      item.status = 'RECALLED';
    });

    this.logEvent({
      organizationId: loan.organizationId,
      branchId: loan.branchId,
      eventType: 'RECALLED',
      loanId: loan.id,
      bookTitle: loan.items[0]?.bookTitle,
      memberId: loan.memberId,
      memberName: loan.memberName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Librarian Staff',
      details: `Initiated recall on loan #${loan.loanNumber}. Accelerated return due date: ${expeditedDateStr}. Reason: ${params.recallReason}`,
    });

    this.saveToStorage();
    return { success: true, loan };
  }

  // ==========================================
  // 6. OVERNIGHT & BATCH OVERDUE ENGINE
  // ==========================================

  /**
   * Scans all active and recalled loans against current date and grace period.
   * Updates overdue flags, accrues daily fines, and triggers notice events.
   */
  public processOverdueLoans(session?: UserSession | null): {
    totalScanned: number;
    newlyOverdue: number;
    finesUpdatedOrCreated: number;
    totalOverdue: number;
  } {
    const todayStr = new Date().toISOString().split('T')[0];
    const settings = libraryService.getSettings();
    const rules = libraryService.getAllRules();

    let newlyOverdue = 0;
    let finesUpdatedOrCreated = 0;

    const candidateLoans = this.loans.filter((l) => l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED');

    candidateLoans.forEach((loan) => {
      const isPastDue = todayStr > loan.dueDate;

      if (isPastDue) {
        if (loan.status !== 'OVERDUE') {
          loan.status = 'OVERDUE';
          loan.items.forEach((i) => {
            if (i.status === 'ACTIVE' || i.status === 'RECALLED') i.status = 'OVERDUE';
          });
          newlyOverdue += 1;

          this.logEvent({
            organizationId: loan.organizationId,
            branchId: loan.branchId,
            eventType: 'MARKED_OVERDUE',
            loanId: loan.id,
            bookTitle: loan.items[0]?.bookTitle,
            memberId: loan.memberId,
            memberName: loan.memberName,
            actorId: session?.userId || 'sys_cron',
            actorName: 'Overnight Circulation Daemon',
            details: `Loan #${loan.loanNumber} transitioned to OVERDUE. Due date was ${loan.dueDate}.`,
          });
        }

        // Calculate billable overdue days
        const dueDateObj = new Date(loan.dueDate);
        const todayObj = new Date(todayStr);
        const rawDays = Math.max(0, Math.ceil((todayObj.getTime() - dueDateObj.getTime()) / (1000 * 60 * 60 * 24)));
        const rule = rules.find((r) => r.memberType === loan.memberType && r.status === 'ACTIVE');
        const graceDays = rule?.gracePeriodDays ?? settings.finePolicyGracePeriodDays ?? 3;

        if (rawDays > graceDays) {
          const dailyRate = rule?.fineRateMinor ?? settings.fineDailyRateMinor ?? 200;
          const maxCap = rule?.maxFineCapMinor ?? settings.fineMaxCapMinor ?? 5000;
          const targetFineAmount = Math.min(rawDays * dailyRate, maxCap);

          if (targetFineAmount > 0) {
            // Find existing fine for this loan
            const existingFine = this.fines.find((f) => f.loanId === loan.id && f.type === 'OVERDUE');
            if (existingFine) {
              if (existingFine.status === 'ASSESSED') {
                const diff = targetFineAmount - existingFine.amountMinor;
                if (diff > 0) {
                  existingFine.amountMinor = targetFineAmount;
                  existingFine.outstandingAmountMinor = Math.max(
                    0,
                    targetFineAmount - existingFine.paidAmountMinor - existingFine.waivedAmountMinor
                  );
                  existingFine.daysOverdue = rawDays;
                  existingFine.capReached = targetFineAmount >= maxCap;
                  existingFine.updatedAt = new Date().toISOString();
                  finesUpdatedOrCreated += 1;
                }
              }
            } else {
              this.createFineRecord({
                loanId: loan.id,
                loanNumber: loan.loanNumber,
                copyId: loan.items[0]?.copyId,
                accessionNumber: loan.items[0]?.accessionNumber,
                bookId: loan.items[0]?.bookId,
                bookTitle: loan.items[0]?.bookTitle,
                memberId: loan.memberId,
                memberNumber: loan.memberNumber,
                memberName: loan.memberName,
                memberType: loan.memberType,
                studentId: loan.admissionNumberOrEmpCode,
                branchId: loan.branchId,
                branchName: loan.branchName,
                campusId: loan.campusId,
                organizationId: loan.organizationId,
                type: 'OVERDUE',
                amountMinor: targetFineAmount,
                currency: 'USD',
                daysOverdue: rawDays,
                reason: `Automatic overdue assessment (${rawDays} days past due).`,
                session,
              });
              finesUpdatedOrCreated += 1;
            }
          }
        }
      }
    });

    this.saveToStorage();

    const totalOverdue = this.loans.filter((l) => l.status === 'OVERDUE').length;
    return {
      totalScanned: candidateLoans.length,
      newlyOverdue,
      finesUpdatedOrCreated,
      totalOverdue,
    };
  }

  // ==========================================
  // 7. FINES, WAIVERS & FINANCE INTEGRATION
  // ==========================================

  public createFineRecord(params: {
    loanId?: string;
    loanNumber?: string;
    copyId?: string;
    accessionNumber?: string;
    bookId?: string;
    bookTitle?: string;
    memberId: string;
    memberNumber: string;
    memberName: string;
    memberType: any;
    studentId?: string;
    branchId: string;
    branchName: string;
    campusId: string;
    organizationId: string;
    type: FineType;
    amountMinor: number;
    currency: string;
    daysOverdue?: number;
    reason: string;
    session?: UserSession | null;
  }): LibraryFine {
    const fineSeq = this.fines.length + 1;
    const fineNumber = `FN-${new Date().getFullYear()}-${fineSeq.toString().padStart(4, '0')}`;
    const fineId = `fn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const fine: LibraryFine = {
      id: fineId,
      fineNumber,
      organizationId: params.organizationId,
      campusId: params.campusId,
      branchId: params.branchId,
      branchName: params.branchName,
      loanId: params.loanId,
      loanNumber: params.loanNumber,
      copyId: params.copyId,
      accessionNumber: params.accessionNumber,
      bookId: params.bookId,
      bookTitle: params.bookTitle,
      memberId: params.memberId,
      memberNumber: params.memberNumber,
      memberName: params.memberName,
      memberType: params.memberType,
      studentId: params.studentId,
      type: params.type,
      amountMinor: params.amountMinor,
      currency: params.currency || 'USD',
      daysOverdue: params.daysOverdue,
      assessedAt: new Date().toISOString(),
      assessedBy: params.session?.fullName || 'Automated Circulation Engine',
      reason: params.reason,
      status: 'ASSESSED',
      waivedAmountMinor: 0,
      paidAmountMinor: 0,
      outstandingAmountMinor: params.amountMinor,
      capReached: false,
      disputeStatus: 'NONE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.fines.unshift(fine);

    this.logEvent({
      organizationId: params.organizationId,
      branchId: params.branchId,
      eventType: 'FINE_ASSESSED',
      loanId: params.loanId,
      copyId: params.copyId,
      accessionNumber: params.accessionNumber,
      bookTitle: params.bookTitle,
      memberId: params.memberId,
      memberName: params.memberName,
      actorId: params.session?.userId || 'sys_fines',
      actorName: params.session?.fullName || 'Library Fine Service',
      details: `Assessed ${params.type} fine #${fineNumber} of $${(params.amountMinor / 100).toFixed(2)} on ${params.memberName}. Reason: ${params.reason}`,
    });

    this.saveToStorage();
    return fine;
  }

  public requestFineWaiver(
    params: {
      fineId: string;
      requestedAmountMinor: number;
      reason: string;
    },
    session?: UserSession | null
  ): { success: boolean; waiver?: LibraryFineWaiver; error?: string } {
    const fine = this.fines.find((f) => f.id === params.fineId);
    if (!fine) return { success: false, error: 'Fine record not found.' };

    if (fine.outstandingAmountMinor <= 0) {
      return { success: false, error: 'Fine has already been settled or fully waived.' };
    }

    const waiverId = `wvr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const waiver: LibraryFineWaiver = {
      id: waiverId,
      fineId: fine.id,
      fineNumber: fine.fineNumber,
      memberId: fine.memberId,
      memberName: fine.memberName,
      requestedAmountMinor: Math.min(params.requestedAmountMinor, fine.outstandingAmountMinor),
      reason: params.reason,
      requestedById: session?.userId || 'usr_patron',
      requestedByName: session?.fullName || fine.memberName,
      requestedAt: new Date().toISOString(),
      status: 'PENDING',
    };

    this.waivers.unshift(waiver);
    this.saveToStorage();
    return { success: true, waiver };
  }

  public reviewFineWaiver(
    waiverId: string,
    params: {
      decision: 'APPROVED' | 'REJECTED';
      approvedAmountMinor?: number;
      reviewNotes?: string;
    },
    session?: UserSession | null
  ): { success: boolean; waiver?: LibraryFineWaiver; error?: string } {
    const waiver = this.waivers.find((w) => w.id === waiverId);
    if (!waiver) return { success: false, error: 'Waiver request not found.' };

    if (waiver.status !== 'PENDING') {
      return { success: false, error: `Waiver request already ${waiver.status}.` };
    }

    const fine = this.fines.find((f) => f.id === waiver.fineId);
    if (!fine) return { success: false, error: 'Target fine record not found.' };

    waiver.status = params.decision;
    waiver.reviewedById = session?.userId || 'usr_chief_librarian';
    waiver.reviewedByName = session?.fullName || 'Chief Librarian';
    waiver.reviewedAt = new Date().toISOString();
    waiver.reviewNotes = params.reviewNotes;

    if (params.decision === 'APPROVED') {
      const waivedMinor = params.approvedAmountMinor ?? waiver.requestedAmountMinor;
      waiver.approvedAmountMinor = waivedMinor;

      fine.waivedAmountMinor += waivedMinor;
      fine.outstandingAmountMinor = Math.max(0, fine.outstandingAmountMinor - waivedMinor);

      if (fine.outstandingAmountMinor === 0) {
        fine.status = 'WAIVED';
      }

      fine.updatedAt = new Date().toISOString();

      this.logEvent({
        organizationId: fine.organizationId,
        branchId: fine.branchId,
        eventType: 'FINE_WAIVED',
        copyId: fine.copyId,
        accessionNumber: fine.accessionNumber,
        bookTitle: fine.bookTitle,
        memberId: fine.memberId,
        memberName: fine.memberName,
        actorId: session?.userId || 'usr_librarian',
        actorName: session?.fullName || 'Chief Librarian',
        details: `Approved fine waiver of $${(waivedMinor / 100).toFixed(2)} on fine #${fine.fineNumber}. Reason: ${params.reviewNotes || waiver.reason}`,
      });
    }

    this.saveToStorage();
    return { success: true, waiver };
  }

  public reviewWaiverRequest(
    waiverId: string,
    params: {
      status: 'APPROVED' | 'REJECTED';
      approvedAmountMinor?: number;
      reviewNotes?: string;
    },
    session?: UserSession | null
  ): { success: boolean; waiver?: LibraryFineWaiver; error?: string } {
    return this.reviewFineWaiver(
      waiverId,
      {
        decision: params.status,
        approvedAmountMinor: params.approvedAmountMinor,
        reviewNotes: params.reviewNotes,
      },
      session
    );
  }

  public submitFineDispute(
    fineId: string,
    reason: string,
    session?: UserSession | null
  ): { success: boolean; error?: string } {
    const fine = this.fines.find((f) => f.id === fineId);
    if (!fine) return { success: false, error: 'Fine not found.' };

    fine.disputeReason = reason;
    fine.disputeStatus = 'PENDING_REVIEW';
    fine.status = 'DISPUTED';
    fine.updatedAt = new Date().toISOString();

    this.logEvent({
      organizationId: fine.organizationId,
      branchId: fine.branchId,
      eventType: 'FINE_DISPUTED',
      copyId: fine.copyId,
      accessionNumber: fine.accessionNumber,
      bookTitle: fine.bookTitle,
      memberId: fine.memberId,
      memberName: fine.memberName,
      actorId: session?.userId || 'usr_patron',
      actorName: session?.fullName || fine.memberName,
      details: `Patron registered dispute on fine #${fine.fineNumber}. Reason: ${reason}`,
    });

    this.saveToStorage();
    return { success: true };
  }

  public resolveFineDispute(
    fineId: string,
    params: {
      decision: 'WAIVED' | 'CONFIRMED' | 'REJECTED';
      resolutionNotes?: string;
    },
    session?: UserSession | null
  ): { success: boolean; error?: string } {
    const fine = this.fines.find((f) => f.id === fineId);
    if (!fine) return { success: false, error: 'Fine not found.' };

    fine.disputeStatus = params.decision === 'WAIVED' ? 'CONFIRMED' : 'REJECTED';
    fine.notes = (fine.notes ? fine.notes + ' | ' : '') + `Dispute resolved: ${params.decision}. Notes: ${params.resolutionNotes || 'None'}`;

    if (params.decision === 'WAIVED') {
      fine.waivedAmountMinor = fine.amountMinor;
      fine.outstandingAmountMinor = 0;
      fine.status = 'WAIVED';
    } else {
      fine.status = 'ASSESSED';
    }

    fine.updatedAt = new Date().toISOString();

    this.logEvent({
      organizationId: fine.organizationId,
      branchId: fine.branchId,
      eventType: 'FINE_RESOLVED',
      copyId: fine.copyId,
      accessionNumber: fine.accessionNumber,
      bookTitle: fine.bookTitle,
      memberId: fine.memberId,
      memberName: fine.memberName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Chief Librarian',
      details: `Dispute on fine #${fine.fineNumber} resolved as ${params.decision}.`,
    });

    this.saveToStorage();
    return { success: true };
  }

  /**
   * Links settled library fine to existing Finance Billing / Invoicing & Receipts.
   * Strictly adheres to requirement: Do NOT create a separate payment engine.
   */
  public settleFineWithFinance(
    fineId: string,
    params: {
      amountPaidMinor: number;
      financeInvoiceId?: string;
      financeReceiptId?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): { success: boolean; fine?: LibraryFine; error?: string } {
    const fine = this.fines.find((f) => f.id === fineId);
    if (!fine) return { success: false, error: 'Fine record not found.' };

    fine.paidAmountMinor += params.amountPaidMinor;
    fine.outstandingAmountMinor = Math.max(0, fine.outstandingAmountMinor - params.amountPaidMinor);
    fine.financeInvoiceId = params.financeInvoiceId || fine.financeInvoiceId;
    fine.financeReceiptId = params.financeReceiptId || fine.financeReceiptId;

    if (fine.outstandingAmountMinor === 0) {
      fine.status = 'PAID';
    } else {
      fine.status = 'PARTIALLY_PAID';
    }

    fine.updatedAt = new Date().toISOString();
    if (params.notes) {
      fine.notes = (fine.notes ? fine.notes + ' | ' : '') + params.notes;
    }

    this.logEvent({
      organizationId: fine.organizationId,
      branchId: fine.branchId,
      eventType: 'FINE_RESOLVED',
      copyId: fine.copyId,
      accessionNumber: fine.accessionNumber,
      bookTitle: fine.bookTitle,
      memberId: fine.memberId,
      memberName: fine.memberName,
      actorId: session?.userId || 'usr_bursar',
      actorName: session?.fullName || 'Finance Cashier',
      details: `Settled payment of $${(params.amountPaidMinor / 100).toFixed(2)} on fine #${fine.fineNumber} via Finance Receipt #${params.financeReceiptId || 'DIRECT'}.`,
    });

    this.saveToStorage();
    return { success: true, fine };
  }

  // ==========================================
  // 8. LOST & DAMAGED COPY REPLACEMENT WORKFLOW
  // ==========================================

  public markCopyLost(
    copyId: string,
    params: {
      loanId?: string;
      replacementCostMinor?: number;
      reason: string;
    },
    session?: UserSession | null
  ): { success: boolean; fine?: LibraryFine; error?: string } {
    const copy = libraryService.getCopyById(copyId);
    if (!copy) return { success: false, error: 'Copy not found.' };

    // Update copy status in catalog
    libraryService.updateCopyConditionAndStatus(
      copy.id,
      {
        newCondition: copy.condition,
        newStatus: 'LOST',
        reason: `Declared LOST: ${params.reason}`,
      },
      session
    );

    // If active loan exists, mark loan item and loan status
    let loan = params.loanId ? this.loans.find((l) => l.id === params.loanId) : undefined;
    if (!loan) {
      loan = this.loans.find((l) => l.items.some((i) => i.copyId === copy.id) && (l.status === 'ACTIVE' || l.status === 'OVERDUE'));
    }

    let replacementFine: LibraryFine | undefined;
    if (loan) {
      loan.status = 'LOST';
      const item = loan.items.find((i) => i.copyId === copy.id);
      if (item) item.status = 'LOST';

      const settings = libraryService.getSettings();
      const mult = settings.lostBookPolicyReplacementMultiplier || 1.2;
      const baseCost = params.replacementCostMinor || copy.purchasePriceMinor || 2000;
      const totalChargeMinor = Math.round(baseCost * mult);

      replacementFine = this.createFineRecord({
        loanId: loan.id,
        loanNumber: loan.loanNumber,
        copyId: copy.id,
        accessionNumber: copy.accessionNumber,
        bookId: copy.bookId,
        bookTitle: copy.bookTitle,
        memberId: loan.memberId,
        memberNumber: loan.memberNumber,
        memberName: loan.memberName,
        memberType: loan.memberType,
        studentId: loan.admissionNumberOrEmpCode,
        branchId: loan.branchId,
        branchName: loan.branchName,
        campusId: loan.campusId,
        organizationId: loan.organizationId,
        type: 'LOST',
        amountMinor: totalChargeMinor,
        currency: copy.currency || 'USD',
        reason: `Physical copy declared lost. Replacement assessment with ${mult}x administrative surcharge.`,
        session,
      });

      this.logEvent({
        organizationId: loan.organizationId,
        branchId: loan.branchId,
        eventType: 'MARKED_LOST',
        loanId: loan.id,
        copyId: copy.id,
        accessionNumber: copy.accessionNumber,
        bookTitle: copy.bookTitle,
        memberId: loan.memberId,
        memberName: loan.memberName,
        actorId: session?.userId || 'usr_librarian',
        actorName: session?.fullName || 'Librarian Staff',
        details: `Copy ${copy.accessionNumber} marked LOST. Replacement charge of $${(totalChargeMinor / 100).toFixed(2)} levied.`,
      });
    }

    this.saveToStorage();
    return { success: true, fine: replacementFine };
  }

  public declareLost(
    copyId: string,
    params: { reason: string; replacementCostMinor?: number; loanId?: string },
    session?: UserSession | null
  ): { success: boolean; fine?: LibraryFine; error?: string } {
    return this.markCopyLost(copyId, params, session);
  }

  // ==========================================
  // 9. MEMBER LIBRARY CLEARANCE ENGINE
  // ==========================================

  public issueLibraryClearance(
    params: {
      memberId: string;
      allowAdministrativeOverride?: boolean;
      overrideReason?: string;
    },
    session?: UserSession | null
  ): { success: boolean; clearance?: LibraryClearance; error?: string } {
    return this.issueClearanceCertificate(
      params.memberId,
      params.allowAdministrativeOverride ? params.overrideReason || 'Administrative override' : undefined,
      session
    );
  }

  public checkMemberClearanceStatus(memberId: string): LibraryClearance {
    const member = libraryService.getMemberById(memberId);
    if (!member) throw new Error('Member not found');

    const memberLoans = this.loans.filter((l) => l.memberId === member.id);
    const activeLoansCount = memberLoans.filter((l) => l.status === 'ACTIVE' || l.status === 'RECALLED').length;
    const overdueLoansCount = memberLoans.filter((l) => l.status === 'OVERDUE').length;
    const lostBooksCount = memberLoans.filter((l) => l.status === 'LOST').length;

    const memberFines = this.fines.filter((f) => f.memberId === member.id);
    const outstandingFinesMinor = memberFines.reduce((sum, f) => sum + f.outstandingAmountMinor, 0);

    const isFullyCleared =
      activeLoansCount === 0 &&
      overdueLoansCount === 0 &&
      outstandingFinesMinor === 0;

    let existing = this.clearances.find((c) => c.memberId === member.id);
    if (!existing) {
      const clrSeq = this.clearances.length + 1;
      const clearanceNumber = `CLR-${new Date().getFullYear()}-${clrSeq.toString().padStart(4, '0')}`;
      existing = {
        id: `clr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        clearanceNumber,
        organizationId: member.organizationId,
        memberId: member.id,
        memberNumber: member.memberNumber,
        memberName: member.fullName,
        memberType: member.memberType,
        studentAdmissionNumber: member.admissionNumberOrEmpCode,
        employeeCode: member.memberType !== 'STUDENT' ? member.admissionNumberOrEmpCode : undefined,
        academicYear: '2026-2027',
        activeLoansCount,
        overdueLoansCount,
        outstandingFinesMinor,
        lostBooksCount,
        damagedBooksCount: 0,
        status: isFullyCleared ? 'CLEARED' : 'REQUIRES_ACTION',
        createdAt: new Date().toISOString(),
      };
      this.clearances.unshift(existing);
      this.saveToStorage();
    } else {
      existing.activeLoansCount = activeLoansCount;
      existing.overdueLoansCount = overdueLoansCount;
      existing.outstandingFinesMinor = outstandingFinesMinor;
      existing.lostBooksCount = lostBooksCount;
      if (existing.status !== 'OVERRIDDEN') {
        existing.status = isFullyCleared ? 'CLEARED' : 'REQUIRES_ACTION';
      }
      this.saveToStorage();
    }

    return existing;
  }

  public issueClearanceCertificate(
    memberId: string,
    overrideReason?: string,
    session?: UserSession | null
  ): { success: boolean; clearance?: LibraryClearance; error?: string } {
    const clearance = this.checkMemberClearanceStatus(memberId);

    if (clearance.status === 'REQUIRES_ACTION') {
      if (!overrideReason) {
        return {
          success: false,
          error: `Clearance blocked: Member has ${clearance.activeLoansCount} active loan(s), ${clearance.overdueLoansCount} overdue book(s), and $${(
            clearance.outstandingFinesMinor / 100
          ).toFixed(2)} in outstanding library fines. Administrative override note is required to bypass.`,
        };
      }
      clearance.status = 'OVERRIDDEN';
      clearance.overrideReason = overrideReason;
    } else {
      clearance.status = 'CLEARED';
    }

    clearance.clearedAt = new Date().toISOString();
    clearance.clearedById = session?.userId || 'usr_chief_librarian';
    clearance.clearedByName = session?.fullName || 'Chief Librarian';

    this.logEvent({
      organizationId: clearance.organizationId,
      branchId: 'all',
      eventType: 'CLEARANCE_CLEARED',
      memberId: clearance.memberId,
      memberName: clearance.memberName,
      actorId: session?.userId || 'usr_librarian',
      actorName: session?.fullName || 'Chief Librarian',
      details: `Library exit clearance #${clearance.clearanceNumber} granted to ${clearance.memberName} (${clearance.memberNumber}).${
        overrideReason ? ` Override note: ${overrideReason}` : ''
      }`,
    });

    this.saveToStorage();
    return { success: true, clearance };
  }

  // ==========================================
  // 10. METRICS & REPORTING
  // ==========================================

  public getCirculationMetrics(branchId?: string): CirculationDashboardMetrics {
    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrowObj = new Date();
    tomorrowObj.setDate(tomorrowObj.getDate() + 1);
    const tomorrowStr = tomorrowObj.toISOString().split('T')[0];

    const branchLoans = branchId && branchId !== 'ALL' ? this.loans.filter((l) => l.branchId === branchId) : this.loans;
    const branchReservations = branchId && branchId !== 'ALL' ? this.reservations.filter((r) => r.branchId === branchId) : this.reservations;
    const branchFines = branchId && branchId !== 'ALL' ? this.fines.filter((f) => f.branchId === branchId) : this.fines;
    const allCopies = libraryService.getAllCopies();
    const branchCopies = branchId && branchId !== 'ALL' ? allCopies.filter((c) => c.branchId === branchId) : allCopies;

    const activeLoans = branchLoans.filter((l) => l.status === 'ACTIVE' || l.status === 'RECALLED').length;
    const overdueLoans = branchLoans.filter((l) => l.status === 'OVERDUE').length;
    const dueToday = branchLoans.filter((l) => (l.status === 'ACTIVE' || l.status === 'RECALLED') && l.dueDate === todayStr).length;
    const dueTomorrow = branchLoans.filter((l) => (l.status === 'ACTIVE' || l.status === 'RECALLED') && l.dueDate === tomorrowStr).length;

    const reservationsWaiting = branchReservations.filter((r) => r.status === 'QUEUED' || r.status === 'REQUESTED').length;
    const booksReturnedToday = branchLoans.filter((l) => l.status === 'RETURNED' && l.returnDate === todayStr).length;
    const booksIssuedToday = branchLoans.filter((l) => l.issueDate === todayStr).length;

    const lostCopies = branchCopies.filter((c) => c.status === 'LOST').length;
    const damagedReturns = branchCopies.filter((c) => c.status === 'DAMAGED').length;

    const outstandingFinesMinor = branchFines.reduce((sum, f) => sum + f.outstandingAmountMinor, 0);

    return {
      activeLoans,
      dueToday,
      dueTomorrow,
      overdueLoans,
      reservationsWaiting,
      booksReturnedToday,
      booksIssuedToday,
      lostCopies,
      damagedReturns,
      outstandingFinesMinor,
    };
  }

  // ==========================================
  // 11. CSV EXPORT UTILITIES
  // ==========================================

  public exportCirculationCSV(type: 'loans' | 'fines' | 'reservations' | 'clearances'): string {
    if (type === 'loans') {
      const headers = [
        'Loan Number',
        'Member Number',
        'Member Name',
        'Member Type',
        'Accession Number',
        'Book Title',
        'Issue Date',
        'Due Date',
        'Return Date',
        'Status',
        'Renewals',
        'Branch',
      ];
      const rows = this.loans.map((l) => [
        l.loanNumber,
        l.memberNumber,
        `"${l.memberName}"`,
        l.memberType,
        l.items[0]?.accessionNumber || '',
        `"${l.items[0]?.bookTitle || ''}"`,
        l.issueDate,
        l.dueDate,
        l.returnDate || '',
        l.status,
        l.renewalCount,
        `"${l.branchName}"`,
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    if (type === 'fines') {
      const headers = [
        'Fine Number',
        'Member Number',
        'Member Name',
        'Type',
        'Amount ($)',
        'Paid ($)',
        'Waived ($)',
        'Outstanding ($)',
        'Status',
        'Assessed Date',
        'Reason',
      ];
      const rows = this.fines.map((f) => [
        f.fineNumber,
        f.memberNumber,
        `"${f.memberName}"`,
        f.type,
        (f.amountMinor / 100).toFixed(2),
        (f.paidAmountMinor / 100).toFixed(2),
        (f.waivedAmountMinor / 100).toFixed(2),
        (f.outstandingAmountMinor / 100).toFixed(2),
        f.status,
        f.assessedAt.split('T')[0],
        `"${f.reason.replace(/"/g, '""')}"`,
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    if (type === 'reservations') {
      const headers = [
        'Reservation Number',
        'Member Number',
        'Member Name',
        'Book Title',
        'Queue Position',
        'Status',
        'Requested At',
        'Allocated Accession',
        'Hold Expires At',
      ];
      const rows = this.reservations.map((r) => [
        r.reservationNumber,
        r.memberNumber,
        `"${r.memberName}"`,
        `"${r.bookTitle}"`,
        r.queuePosition,
        r.status,
        r.requestedAt.split('T')[0],
        r.allocatedAccessionNumber || '',
        r.holdExpiresAt || '',
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    // clearances
    const headers = [
      'Clearance Number',
      'Member Number',
      'Member Name',
      'Member Type',
      'Academic Year',
      'Active Loans',
      'Overdue Loans',
      'Outstanding Fines ($)',
      'Status',
      'Cleared At',
      'Cleared By',
    ];
    const rows = this.clearances.map((c) => [
      c.clearanceNumber,
      c.memberNumber,
      `"${c.memberName}"`,
      c.memberType,
      c.academicYear || '',
      c.activeLoansCount,
      c.overdueLoansCount,
      (c.outstandingFinesMinor / 100).toFixed(2),
      c.status,
      c.clearedAt ? c.clearedAt.split('T')[0] : '',
      `"${c.clearedByName || ''}"`,
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }
}

export const libraryCirculationService = LibraryCirculationService.getInstance();

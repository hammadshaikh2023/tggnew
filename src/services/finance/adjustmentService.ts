/**
 * The Great Garden School OS - Adjustment & Non-Mutating Financial Services
 * Handles Credit Notes, Debit Notes, Late Fines, and Accounts Receivable Write-Offs.
 * 
 * Strict Financial Principle:
 * Directly modifying historical invoices is forbidden.
 * All balance corrections MUST flow through an auditable Credit Note, Debit Note, or Write-Off.
 */

import {
  CreditNote,
  DebitNote,
  LateFine,
  WriteOff,
} from '../../types/finance';
import {
  SEED_CREDIT_NOTES,
  SEED_DEBIT_NOTES,
  SEED_LATE_FINES,
  SEED_WRITE_OFFS,
} from '../../db/billingSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { invoiceService } from './invoiceService';

const STORAGE_CN_KEY = 'tgg_credit_notes_v1';
const STORAGE_DN_KEY = 'tgg_debit_notes_v1';
const STORAGE_FINE_KEY = 'tgg_late_fines_v1';
const STORAGE_WO_KEY = 'tgg_write_offs_v1';

export class AdjustmentService {
  private static instance: AdjustmentService;
  private creditNotes: CreditNote[] = [];
  private debitNotes: DebitNote[] = [];
  private lateFines: LateFine[] = [];
  private writeOffs: WriteOff[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AdjustmentService {
    if (!AdjustmentService.instance) {
      AdjustmentService.instance = new AdjustmentService();
    }
    return AdjustmentService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedCN = localStorage.getItem(STORAGE_CN_KEY);
      this.creditNotes = storedCN ? JSON.parse(storedCN) : [...SEED_CREDIT_NOTES];

      const storedDN = localStorage.getItem(STORAGE_DN_KEY);
      this.debitNotes = storedDN ? JSON.parse(storedDN) : [...SEED_DEBIT_NOTES];

      const storedFine = localStorage.getItem(STORAGE_FINE_KEY);
      this.lateFines = storedFine ? JSON.parse(storedFine) : [...SEED_LATE_FINES];

      const storedWO = localStorage.getItem(STORAGE_WO_KEY);
      this.writeOffs = storedWO ? JSON.parse(storedWO) : [...SEED_WRITE_OFFS];
    } catch (e) {
      console.error('Failed to load adjustments:', e);
      this.creditNotes = [...SEED_CREDIT_NOTES];
      this.debitNotes = [...SEED_DEBIT_NOTES];
      this.lateFines = [...SEED_LATE_FINES];
      this.writeOffs = [...SEED_WRITE_OFFS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_CN_KEY, JSON.stringify(this.creditNotes));
      localStorage.setItem(STORAGE_DN_KEY, JSON.stringify(this.debitNotes));
      localStorage.setItem(STORAGE_FINE_KEY, JSON.stringify(this.lateFines));
      localStorage.setItem(STORAGE_WO_KEY, JSON.stringify(this.writeOffs));
      this.notify();
    } catch (error) {
      console.error('Failed to persist adjustments:', error);
    }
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

  // ====================================================
  // CREDIT NOTES
  // ====================================================
  public getAllCreditNotes(): CreditNote[] {
    return [...this.creditNotes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public getCreditNotesForInvoice(invoiceId: string): CreditNote[] {
    return this.creditNotes.filter((cn) => cn.invoiceId === invoiceId);
  }

  public createCreditNote(
    params: {
      invoiceId: string;
      amountMinor: number;
      reason: string;
      category: CreditNote['category'];
      autoApprove?: boolean;
    },
    session: UserSession | null
  ): CreditNote {
    const invoice = invoiceService.getInvoiceById(params.invoiceId);
    if (!invoice) throw new Error('Invoice not found');
    if (invoice.status === 'cancelled') throw new Error('Cannot issue Credit Note against a cancelled invoice');
    if (params.amountMinor <= 0) throw new Error('Credit Note amount must be greater than zero');
    if (params.amountMinor > invoice.remainingBalanceMinor && invoice.remainingBalanceMinor > 0) {
      // In our institutional model, credit notes can reduce up to remaining balance
    }

    const seq = (this.creditNotes.length + 1).toString().padStart(4, '0');
    const creditNoteNumber = `CN-2026-${seq}`;
    const isApproved = params.autoApprove ?? true;

    const newCN: CreditNote = {
      id: `cn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: invoice.organizationId,
      campusId: invoice.campusId,
      creditNoteNumber,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      admissionNumber: invoice.admissionNumber,
      amountMinor: params.amountMinor,
      currency: invoice.currency,
      reason: params.reason,
      category: params.category,
      status: isApproved ? 'approved' : 'draft',
      approvedById: isApproved ? (session?.userId || 'usr_accountant') : undefined,
      approvedByName: isApproved ? (session?.fullName || 'Finance Accountant') : undefined,
      approvedAt: isApproved ? new Date().toISOString() : undefined,
      createdById: session?.userId || 'usr_accountant',
      createdByName: session?.fullName || 'Finance Accountant',
      createdAt: new Date().toISOString(),
    };

    this.creditNotes = [newCN, ...this.creditNotes];

    if (isApproved) {
      invoice.totalCreditNotesMinor = (invoice.totalCreditNotesMinor || 0) + params.amountMinor;
      invoiceService.recalculateInvoice(invoice.id);
    }

    this.persist();

    if (session) {
      auditService.log(
        session,
        'CREDIT_NOTE_CREATED',
        'credit_note',
        newCN.id,
        newCN.creditNoteNumber,
        newCN,
        undefined,
        `Created Credit Note ${newCN.creditNoteNumber} for ${invoice.invoiceNumber} (${params.amountMinor} minor units)`
      );
    }

    return newCN;
  }

  public approveCreditNote(id: string, session: UserSession | null): CreditNote {
    const cn = this.creditNotes.find((c) => c.id === id);
    if (!cn) throw new Error('Credit note not found');
    if (cn.status !== 'draft') throw new Error(`Cannot approve credit note in '${cn.status}' status`);

    const invoice = invoiceService.getInvoiceById(cn.invoiceId);
    if (!invoice) throw new Error('Target invoice not found');

    cn.status = 'approved';
    cn.approvedById = session?.userId || 'usr_accountant';
    cn.approvedByName = session?.fullName || 'Finance Accountant';
    cn.approvedAt = new Date().toISOString();

    invoice.totalCreditNotesMinor = (invoice.totalCreditNotesMinor || 0) + cn.amountMinor;
    invoiceService.recalculateInvoice(invoice.id);

    this.persist();

    if (session) {
      auditService.log(
        session,
        'CREDIT_NOTE_APPROVED',
        'credit_note',
        cn.id,
        cn.creditNoteNumber,
        cn,
        undefined,
        `Approved Credit Note ${cn.creditNoteNumber} for invoice ${invoice.invoiceNumber}`
      );
    }

    return cn;
  }

  public voidCreditNote(id: string, reason: string, session: UserSession | null): CreditNote {
    const cn = this.creditNotes.find((c) => c.id === id);
    if (!cn) throw new Error('Credit note not found');
    if (cn.status === 'voided') throw new Error('Credit note is already voided');

    const wasApproved = cn.status === 'approved';
    cn.status = 'voided';
    cn.voidedById = session?.userId || 'usr_accountant';
    cn.voidedByName = session?.fullName || 'Finance Accountant';
    cn.voidedAt = new Date().toISOString();
    cn.voidReason = reason;

    if (wasApproved) {
      const invoice = invoiceService.getInvoiceById(cn.invoiceId);
      if (invoice) {
        invoice.totalCreditNotesMinor = Math.max(0, (invoice.totalCreditNotesMinor || 0) - cn.amountMinor);
        invoiceService.recalculateInvoice(invoice.id);
      }
    }

    this.persist();

    if (session) {
      auditService.log(
        session,
        'CREDIT_NOTE_VOIDED',
        'credit_note',
        cn.id,
        cn.creditNoteNumber,
        cn,
        undefined,
        `Voided Credit Note ${cn.creditNoteNumber}: ${reason}`
      );
    }

    return cn;
  }

  // ====================================================
  // DEBIT NOTES
  // ====================================================
  public getAllDebitNotes(): DebitNote[] {
    return [...this.debitNotes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public getDebitNotesForInvoice(invoiceId: string): DebitNote[] {
    return this.debitNotes.filter((dn) => dn.invoiceId === invoiceId);
  }

  public createDebitNote(
    params: {
      invoiceId: string;
      amountMinor: number;
      reason: string;
      category: DebitNote['category'];
      autoApprove?: boolean;
    },
    session: UserSession | null
  ): DebitNote {
    const invoice = invoiceService.getInvoiceById(params.invoiceId);
    if (!invoice) throw new Error('Invoice not found');
    if (invoice.status === 'cancelled') throw new Error('Cannot issue Debit Note against a cancelled invoice');
    if (params.amountMinor <= 0) throw new Error('Debit Note amount must be positive');

    const seq = (this.debitNotes.length + 1).toString().padStart(4, '0');
    const debitNoteNumber = `DN-2026-${seq}`;
    const isApproved = params.autoApprove ?? true;

    const newDN: DebitNote = {
      id: `dn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: invoice.organizationId,
      campusId: invoice.campusId,
      debitNoteNumber,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      admissionNumber: invoice.admissionNumber,
      amountMinor: params.amountMinor,
      currency: invoice.currency,
      reason: params.reason,
      category: params.category,
      status: isApproved ? 'approved' : 'draft',
      approvedById: isApproved ? (session?.userId || 'usr_accountant') : undefined,
      approvedByName: isApproved ? (session?.fullName || 'Finance Accountant') : undefined,
      approvedAt: isApproved ? new Date().toISOString() : undefined,
      createdById: session?.userId || 'usr_accountant',
      createdByName: session?.fullName || 'Finance Accountant',
      createdAt: new Date().toISOString(),
    };

    this.debitNotes = [newDN, ...this.debitNotes];

    if (isApproved) {
      invoice.totalDebitNotesMinor = (invoice.totalDebitNotesMinor || 0) + params.amountMinor;
      invoiceService.recalculateInvoice(invoice.id);
    }

    this.persist();

    if (session) {
      auditService.log(
        session,
        'DEBIT_NOTE_CREATED',
        'debit_note',
        newDN.id,
        newDN.debitNoteNumber,
        newDN,
        undefined,
        `Created Debit Note ${newDN.debitNoteNumber} for ${invoice.invoiceNumber} (+${params.amountMinor} minor units)`
      );
    }

    return newDN;
  }

  public approveDebitNote(id: string, session: UserSession | null): DebitNote {
    const dn = this.debitNotes.find((d) => d.id === id);
    if (!dn) throw new Error('Debit note not found');
    if (dn.status !== 'draft') throw new Error(`Cannot approve debit note in '${dn.status}' status`);

    const invoice = invoiceService.getInvoiceById(dn.invoiceId);
    if (!invoice) throw new Error('Target invoice not found');

    dn.status = 'approved';
    dn.approvedById = session?.userId || 'usr_accountant';
    dn.approvedByName = session?.fullName || 'Finance Accountant';
    dn.approvedAt = new Date().toISOString();

    invoice.totalDebitNotesMinor = (invoice.totalDebitNotesMinor || 0) + dn.amountMinor;
    invoiceService.recalculateInvoice(invoice.id);

    this.persist();

    if (session) {
      auditService.log(
        session,
        'DEBIT_NOTE_APPROVED',
        'debit_note',
        dn.id,
        dn.debitNoteNumber,
        dn,
        undefined,
        `Approved Debit Note ${dn.debitNoteNumber} for invoice ${invoice.invoiceNumber}`
      );
    }

    return dn;
  }

  // ====================================================
  // LATE FINES & PENALTIES
  // ====================================================
  public getAllFines(): LateFine[] {
    return [...this.lateFines].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }

  public applyLateFine(
    params: {
      invoiceId: string;
      amountMinor: number;
      calculationType?: LateFine['calculationType'];
      daysOverdue?: number;
    },
    session: UserSession | null
  ): LateFine {
    const invoice = invoiceService.getInvoiceById(params.invoiceId);
    if (!invoice) throw new Error('Invoice not found');
    if (invoice.remainingBalanceMinor <= 0) {
      throw new Error('Cannot apply late fine to an invoice with zero balance');
    }

    const newFine: LateFine = {
      id: `fine_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: invoice.organizationId,
      campusId: invoice.campusId,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      amountMinor: params.amountMinor,
      currency: invoice.currency,
      calculationType: params.calculationType || 'rule_based',
      daysOverdue: params.daysOverdue || 5,
      appliedAt: new Date().toISOString(),
      appliedById: session?.userId || 'usr_accountant',
      appliedByName: session?.fullName || 'Finance Accountant',
      status: 'applied',
    };

    this.lateFines = [newFine, ...this.lateFines];
    invoice.totalLateFinesMinor = (invoice.totalLateFinesMinor || 0) + params.amountMinor;
    invoiceService.recalculateInvoice(invoice.id);

    this.persist();

    if (session) {
      auditService.log(
        session,
        'LATE_FINE_APPLIED',
        'late_fine',
        newFine.id,
        `Fine on ${invoice.invoiceNumber}`,
        newFine,
        undefined,
        `Applied Late Fine of ${params.amountMinor} minor units on ${invoice.invoiceNumber}`
      );
    }

    return newFine;
  }

  public waiveLateFine(fineId: string, reason: string, session: UserSession | null): LateFine {
    const fine = this.lateFines.find((f) => f.id === fineId);
    if (!fine) throw new Error('Fine record not found');
    if (fine.status === 'waived') throw new Error('Fine has already been waived');

    const invoice = invoiceService.getInvoiceById(fine.invoiceId);
    if (!invoice) throw new Error('Associated invoice not found');

    fine.status = 'waived';
    fine.waiverReason = reason;
    fine.waivedById = session?.userId || 'usr_accountant';
    fine.waivedByName = session?.fullName || 'Finance Accountant';
    fine.waivedAt = new Date().toISOString();

    invoice.totalLateFinesMinor = Math.max(0, (invoice.totalLateFinesMinor || 0) - fine.amountMinor);
    invoiceService.recalculateInvoice(invoice.id);

    this.persist();

    if (session) {
      auditService.log(
        session,
        'LATE_FINE_WAIVED',
        'late_fine',
        fine.id,
        `Waived Fine on ${invoice.invoiceNumber}`,
        fine,
        undefined,
        `Waived late fine on ${invoice.invoiceNumber} (${fine.amountMinor} minor units). Reason: ${reason}`
      );
    }

    return fine;
  }

  // ====================================================
  // WRITE-OFFS (BAD DEBTS)
  // ====================================================
  public getAllWriteOffs(): WriteOff[] {
    return [...this.writeOffs].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }

  public createWriteOff(
    params: {
      invoiceId: string;
      amountMinor: number;
      reason: string;
      category: WriteOff['category'];
      autoApprove?: boolean;
    },
    session: UserSession | null
  ): WriteOff {
    const invoice = invoiceService.getInvoiceById(params.invoiceId);
    if (!invoice) throw new Error('Invoice not found');
    if (params.amountMinor <= 0) throw new Error('Write-off amount must be greater than zero');
    if (params.amountMinor > invoice.remainingBalanceMinor) {
      throw new Error(`Write-off amount (${params.amountMinor}) exceeds remaining balance (${invoice.remainingBalanceMinor})`);
    }

    const seq = (this.writeOffs.length + 1).toString().padStart(4, '0');
    const writeOffNumber = `WO-2026-${seq}`;
    const isApproved = params.autoApprove ?? false;

    const newWO: WriteOff = {
      id: `wo_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: invoice.organizationId,
      campusId: invoice.campusId,
      writeOffNumber,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      admissionNumber: invoice.admissionNumber,
      amountMinor: params.amountMinor,
      currency: invoice.currency,
      reason: params.reason,
      category: params.category,
      status: isApproved ? 'approved' : 'pending_approval',
      requestedById: session?.userId || 'usr_accountant',
      requestedByName: session?.fullName || 'Finance Accountant',
      requestedAt: new Date().toISOString(),
      approvedById: isApproved ? (session?.userId || 'usr_super_admin') : undefined,
      approvedByName: isApproved ? (session?.fullName || 'School Admin') : undefined,
      approvedAt: isApproved ? new Date().toISOString() : undefined,
    };

    this.writeOffs = [newWO, ...this.writeOffs];

    if (isApproved) {
      invoice.totalWriteOffsMinor = (invoice.totalWriteOffsMinor || 0) + params.amountMinor;
      invoiceService.recalculateInvoice(invoice.id);
    }

    this.persist();

    if (session) {
      auditService.log(
        session,
        isApproved ? 'WRITE_OFF_APPROVED' : 'WRITE_OFF_REQUESTED',
        'write_off',
        newWO.id,
        newWO.writeOffNumber,
        newWO,
        undefined,
        `Recorded ${isApproved ? 'APPROVED' : 'PENDING'} Write-Off ${newWO.writeOffNumber} for ${invoice.invoiceNumber} (${params.amountMinor} minor units)`
      );
    }

    return newWO;
  }

  public approveWriteOff(writeOffId: string, session: UserSession | null): WriteOff {
    const wo = this.writeOffs.find((w) => w.id === writeOffId);
    if (!wo) throw new Error('Write-off record not found');
    if (wo.status !== 'pending_approval') throw new Error(`Cannot approve write-off in '${wo.status}' status`);

    const invoice = invoiceService.getInvoiceById(wo.invoiceId);
    if (!invoice) throw new Error('Target invoice not found');

    wo.status = 'approved';
    wo.approvedById = session?.userId || 'usr_super_admin';
    wo.approvedByName = session?.fullName || 'School Admin';
    wo.approvedAt = new Date().toISOString();

    invoice.totalWriteOffsMinor = (invoice.totalWriteOffsMinor || 0) + wo.amountMinor;
    invoiceService.recalculateInvoice(invoice.id);

    this.persist();

    if (session) {
      auditService.log(
        session,
        'WRITE_OFF_APPROVED',
        'write_off',
        wo.id,
        wo.writeOffNumber,
        wo,
        undefined,
        `Approved Write-Off ${wo.writeOffNumber} for invoice ${invoice.invoiceNumber} (${wo.amountMinor} minor units)`
      );
    }

    return wo;
  }

  public rejectWriteOff(writeOffId: string, reason: string, session: UserSession | null): WriteOff {
    const wo = this.writeOffs.find((w) => w.id === writeOffId);
    if (!wo) throw new Error('Write-off record not found');
    if (wo.status !== 'pending_approval') throw new Error(`Cannot reject write-off in '${wo.status}' status`);

    wo.status = 'rejected';
    wo.rejectionReason = reason;

    this.persist();

    if (session) {
      auditService.log(
        session,
        'WRITE_OFF_REJECTED',
        'write_off',
        wo.id,
        wo.writeOffNumber,
        wo,
        undefined,
        `Rejected Write-Off ${wo.writeOffNumber}: ${reason}`
      );
    }

    return wo;
  }
}

export const adjustmentService = AdjustmentService.getInstance();

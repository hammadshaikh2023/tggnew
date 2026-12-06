/**
 * The Great Garden School OS - Central Payment & Financial Reconciliation Service
 * Phase 12C - Payments, Allocations, Receipts, Refunds, Reversals & Student Ledgers
 * 
 * CRITICAL FINANCIAL INTEGRITY RULES:
 * - Pure integer minor units (paise/cents). No floating point division for money.
 * - Payments are IMMUTABLE once confirmed. No silent editing or deletion.
 * - Reversals & refunds must restore invoice remaining balances via controlled mechanisms.
 * - Segregation of duties on refunds & cheque reversals.
 */

import {
  Payment,
  PaymentAllocation,
  OfficialReceipt,
  PaymentRefund,
  PaymentReversal,
  ReconciliationRecord,
  SettlementBatch,
  CashCollectionSession,
  LedgerEntry,
  PaymentStatus,
  PaymentMethodType,
  PaymentChannel,
  PaymentProvider,
  BankTransferVerificationStatus,
  ChequeStatus,
} from '../../types/finance';
import {
  SEED_PAYMENTS,
  SEED_ALLOCATIONS,
  SEED_OFFICIAL_RECEIPTS,
  SEED_REFUNDS,
  SEED_REVERSALS,
  SEED_RECONCILIATION_RECORDS,
  SEED_SETTLEMENT_BATCHES,
  SEED_CASH_SESSIONS,
} from '../../db/paymentSeeds';
import { invoiceService } from './invoiceService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';
import { MoneyUtil } from '../../utils/money';

const PAYMENTS_STORAGE_KEY = 'tgg_payments_phase12c';
const ALLOCATIONS_STORAGE_KEY = 'tgg_allocations_phase12c';
const RECEIPTS_STORAGE_KEY = 'tgg_receipts_phase12c';
const REFUNDS_STORAGE_KEY = 'tgg_refunds_phase12c';
const REVERSALS_STORAGE_KEY = 'tgg_reversals_phase12c';
const RECON_STORAGE_KEY = 'tgg_recon_phase12c';
const SETTLEMENT_STORAGE_KEY = 'tgg_settlements_phase12c';
const CASH_SESSION_STORAGE_KEY = 'tgg_cash_sessions_phase12c';

export interface CreatePaymentParams {
  studentId: string;
  payerName: string;
  payerRelationship: 'parent' | 'guardian' | 'student' | 'sponsor' | 'other';
  payerContact?: {
    email?: string;
    phone?: string;
  };
  paymentDate: string;
  amountMinor: number;
  currency: string;
  method: PaymentMethodType;
  channel: PaymentChannel;
  provider: PaymentProvider;
  providerTransactionId?: string;
  externalReference?: string;
  internalReference?: string;
  notes?: string;
  allocations?: {
    invoiceId: string;
    amountMinor: number;
  }[];
  bankDetails?: {
    bankName: string;
    accountTitle?: string;
    accountNumberMasked?: string;
    depositSlipNumber?: string;
    transferDate?: string;
    supportingDocUrl?: string;
    verificationStatus?: BankTransferVerificationStatus;
  };
  chequeDetails?: {
    chequeNumber: string;
    bankName: string;
    chequeDate: string;
    drawerName?: string;
  };
}

export class PaymentService {
  private static instance: PaymentService;

  private payments: Payment[] = [];
  private allocations: PaymentAllocation[] = [];
  private receipts: OfficialReceipt[] = [];
  private refunds: PaymentRefund[] = [];
  private reversals: PaymentReversal[] = [];
  private reconciliationRecords: ReconciliationRecord[] = [];
  private settlementBatches: SettlementBatch[] = [];
  private cashSessions: CashCollectionSession[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined') {
      this.payments = [...SEED_PAYMENTS];
      this.allocations = [...SEED_ALLOCATIONS];
      this.receipts = [...SEED_OFFICIAL_RECEIPTS];
      this.refunds = [...SEED_REFUNDS];
      this.reversals = [...SEED_REVERSALS];
      this.reconciliationRecords = [...SEED_RECONCILIATION_RECORDS];
      this.settlementBatches = [...SEED_SETTLEMENT_BATCHES];
      this.cashSessions = [...SEED_CASH_SESSIONS];
      return;
    }
    try {
      const storedPayments = localStorage.getItem(PAYMENTS_STORAGE_KEY);
      this.payments = storedPayments ? JSON.parse(storedPayments) : [...SEED_PAYMENTS];

      const storedAlloc = localStorage.getItem(ALLOCATIONS_STORAGE_KEY);
      this.allocations = storedAlloc ? JSON.parse(storedAlloc) : [...SEED_ALLOCATIONS];

      const storedRec = localStorage.getItem(RECEIPTS_STORAGE_KEY);
      this.receipts = storedRec ? JSON.parse(storedRec) : [...SEED_OFFICIAL_RECEIPTS];

      const storedRef = localStorage.getItem(REFUNDS_STORAGE_KEY);
      this.refunds = storedRef ? JSON.parse(storedRef) : [...SEED_REFUNDS];

      const storedRev = localStorage.getItem(REVERSALS_STORAGE_KEY);
      this.reversals = storedRev ? JSON.parse(storedRev) : [...SEED_REVERSALS];

      const storedRecon = localStorage.getItem(RECON_STORAGE_KEY);
      this.reconciliationRecords = storedRecon ? JSON.parse(storedRecon) : [...SEED_RECONCILIATION_RECORDS];

      const storedSettlement = localStorage.getItem(SETTLEMENT_STORAGE_KEY);
      this.settlementBatches = storedSettlement ? JSON.parse(storedSettlement) : [...SEED_SETTLEMENT_BATCHES];

      const storedCash = localStorage.getItem(CASH_SESSION_STORAGE_KEY);
      this.cashSessions = storedCash ? JSON.parse(storedCash) : [...SEED_CASH_SESSIONS];
    } catch (e) {
      console.warn('Failed to parse financial payment data from storage, defaulting to seed records:', e);
      this.payments = [...SEED_PAYMENTS];
      this.allocations = [...SEED_ALLOCATIONS];
      this.receipts = [...SEED_OFFICIAL_RECEIPTS];
      this.refunds = [...SEED_REFUNDS];
      this.reversals = [...SEED_REVERSALS];
      this.reconciliationRecords = [...SEED_RECONCILIATION_RECORDS];
      this.settlementBatches = [...SEED_SETTLEMENT_BATCHES];
      this.cashSessions = [...SEED_CASH_SESSIONS];
    }
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(PAYMENTS_STORAGE_KEY, JSON.stringify(this.payments));
      localStorage.setItem(ALLOCATIONS_STORAGE_KEY, JSON.stringify(this.allocations));
      localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(this.receipts));
      localStorage.setItem(REFUNDS_STORAGE_KEY, JSON.stringify(this.refunds));
      localStorage.setItem(REVERSALS_STORAGE_KEY, JSON.stringify(this.reversals));
      localStorage.setItem(RECON_STORAGE_KEY, JSON.stringify(this.reconciliationRecords));
      localStorage.setItem(SETTLEMENT_STORAGE_KEY, JSON.stringify(this.settlementBatches));
      localStorage.setItem(CASH_SESSION_STORAGE_KEY, JSON.stringify(this.cashSessions));
    } catch (e) {
      console.error('Failed to persist payment data:', e);
    }
  }

  // ----------------------------------------------------
  // Sequential Number Generators
  // ----------------------------------------------------
  private generatePaymentNumber(): string {
    const year = new Date().getFullYear();
    const count = this.payments.length + 1;
    return `PAY-${year}-${count.toString().padStart(6, '0')}`;
  }

  private generateReceiptNumber(): string {
    const year = new Date().getFullYear();
    const count = this.receipts.length + 1;
    return `REC-${year}-${count.toString().padStart(6, '0')}`;
  }

  private generateRefundNumber(): string {
    const year = new Date().getFullYear();
    const count = this.refunds.length + 1;
    return `REF-${year}-${count.toString().padStart(6, '0')}`;
  }

  private generateReversalNumber(): string {
    const year = new Date().getFullYear();
    const count = this.reversals.length + 1;
    return `REV-${year}-${count.toString().padStart(6, '0')}`;
  }

  // ----------------------------------------------------
  // Query Methods
  // ----------------------------------------------------
  public getPayments(): Payment[] {
    return [...this.payments].sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }

  public getPaymentById(paymentId: string): Payment | undefined {
    return this.payments.find((p) => p.id === paymentId);
  }

  public getPaymentsForStudent(studentId: string): Payment[] {
    return this.payments
      .filter((p) => p.studentId === studentId)
      .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
  }

  public getAllocations(): PaymentAllocation[] {
    return [...this.allocations];
  }

  public getAllocationsForPayment(paymentId: string): PaymentAllocation[] {
    return this.allocations.filter((a) => a.paymentId === paymentId);
  }

  public getAllocationsForInvoice(invoiceId: string): PaymentAllocation[] {
    return this.allocations.filter((a) => a.invoiceId === invoiceId && a.status === 'active');
  }

  public getReceipts(): OfficialReceipt[] {
    return [...this.receipts].sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime());
  }

  public getReceiptById(receiptId: string): OfficialReceipt | undefined {
    return this.receipts.find((r) => r.id === receiptId);
  }

  public getReceiptByPaymentId(paymentId: string): OfficialReceipt | undefined {
    return this.receipts.find((r) => r.paymentId === paymentId);
  }

  public getRefunds(): PaymentRefund[] {
    return [...this.refunds].sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
  }

  public getReversals(): PaymentReversal[] {
    return [...this.reversals].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getReconciliationRecords(): ReconciliationRecord[] {
    return [...this.reconciliationRecords];
  }

  public getSettlementBatches(): SettlementBatch[] {
    return [...this.settlementBatches];
  }

  public getCashSessions(): CashCollectionSession[] {
    return [...this.cashSessions];
  }

  // ----------------------------------------------------
  // Core Action: Record Payment
  // ----------------------------------------------------
  public recordPayment(params: CreatePaymentParams, session: UserSession | null): { payment: Payment; receipt?: OfficialReceipt } {
    if (params.amountMinor <= 0) {
      throw new Error('Payment amount must be greater than zero.');
    }

    const studentInvoices = invoiceService.getInvoicesForStudent(params.studentId);
    const firstInvoice = studentInvoices[0];

    const studentName = firstInvoice ? firstInvoice.studentName : 'Student Account';
    const admissionNumber = firstInvoice ? firstInvoice.admissionNumber : 'TGG-PENDING';
    const className = firstInvoice ? firstInvoice.className : undefined;
    const sectionName = firstInvoice ? firstInvoice.sectionName : undefined;
    const campusId = firstInvoice?.campusId || 'campus_tgg_main';
    const campusName = firstInvoice?.campusName || 'Main Campus';

    // Calculate sum of proposed allocations
    const proposedAllocations = params.allocations || [];
    const totalAllocated = proposedAllocations.reduce((sum, item) => sum + item.amountMinor, 0);

    if (totalAllocated > params.amountMinor) {
      throw new Error(`Allocated total (${totalAllocated / 100}) cannot exceed payment amount (${params.amountMinor / 100}).`);
    }

    // Determine initial status based on method & verification
    let initialStatus: PaymentStatus = 'confirmed';
    if (params.method === 'cheque') {
      initialStatus = 'pending'; // Cheques are pending clearing
    } else if (params.method === 'bank_transfer' && params.bankDetails?.verificationStatus === 'unverified') {
      initialStatus = 'pending';
    }

    const paymentId = `pay_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const paymentNumber = this.generatePaymentNumber();
    const unappliedMinor = params.amountMinor - totalAllocated;

    const newPayment: Payment = {
      id: paymentId,
      organizationId: firstInvoice?.organizationId || 'org_the_great_garden',
      campusId,
      campusName,
      paymentNumber,
      studentId: params.studentId,
      studentName,
      admissionNumber,
      className,
      sectionName,
      payerName: params.payerName,
      payerRelationship: params.payerRelationship,
      payerContact: params.payerContact,
      paymentDate: params.paymentDate,
      amountMinor: params.amountMinor,
      currency: params.currency,
      method: params.method,
      channel: params.channel,
      provider: params.provider,
      providerTransactionId: params.providerTransactionId,
      externalReference: params.externalReference,
      internalReference: params.internalReference,
      status: initialStatus,
      allocatedAmountMinor: totalAllocated,
      unappliedAmountMinor: unappliedMinor,
      refundedAmountMinor: 0,
      notes: params.notes,
      isImmutable: initialStatus === 'confirmed',
      createdById: session?.userId || 'usr_accountant',
      createdByName: session?.fullName || 'Finance Cashier',
      createdAt: new Date().toISOString(),
      finalizedAt: initialStatus === 'confirmed' ? new Date().toISOString() : undefined,
      updatedAt: new Date().toISOString(),
    };

    if (params.bankDetails) {
      newPayment.bankDetails = {
        bankName: params.bankDetails.bankName,
        accountTitle: params.bankDetails.accountTitle,
        accountNumberMasked: params.bankDetails.accountNumberMasked,
        depositSlipNumber: params.bankDetails.depositSlipNumber,
        transferDate: params.bankDetails.transferDate || params.paymentDate.split('T')[0],
        verificationStatus: params.bankDetails.verificationStatus || 'verified',
        verifiedById: session?.userId,
        verifiedByName: session?.fullName,
        verifiedAt: new Date().toISOString(),
      };
    }

    if (params.chequeDetails) {
      newPayment.chequeDetails = {
        chequeNumber: params.chequeDetails.chequeNumber,
        bankName: params.chequeDetails.bankName,
        chequeDate: params.chequeDetails.chequeDate,
        drawerName: params.chequeDetails.drawerName,
        clearanceStatus: 'received',
      };
    }

    this.payments.push(newPayment);

    // If confirmed, process allocations and create official receipt
    let receipt: OfficialReceipt | undefined;

    if (initialStatus === 'confirmed') {
      const receiptAllocations: OfficialReceipt['allocations'] = [];

      for (const alloc of proposedAllocations) {
        if (alloc.amountMinor <= 0) continue;

        const targetInvoice = invoiceService.getInvoiceById(alloc.invoiceId);
        if (!targetInvoice) {
          throw new Error(`Target invoice ${alloc.invoiceId} not found.`);
        }

        // Apply allocation to invoice
        invoiceService.applyPaymentAllocation(alloc.invoiceId, alloc.amountMinor);

        const newAlloc: PaymentAllocation = {
          id: `alloc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          paymentId,
          paymentNumber,
          invoiceId: alloc.invoiceId,
          invoiceNumber: targetInvoice.invoiceNumber,
          studentId: params.studentId,
          studentName,
          allocatedAmountMinor: alloc.amountMinor,
          currency: params.currency,
          allocationDate: params.paymentDate,
          status: 'active',
          allocatedById: session?.userId || 'usr_accountant',
          allocatedByName: session?.fullName || 'Finance Cashier',
          createdAt: new Date().toISOString(),
        };

        this.allocations.push(newAlloc);

        receiptAllocations.push({
          invoiceId: targetInvoice.id,
          invoiceNumber: targetInvoice.invoiceNumber,
          amountMinor: alloc.amountMinor,
          billingPeriodName: targetInvoice.billingPeriodName,
          invoiceDueDate: targetInvoice.dueDate,
        });

        if (session) {
          auditService.log(
            session,
            'PAYMENT_ALLOCATED',
            'payment_allocation',
            newAlloc.id,
            newAlloc.paymentNumber,
            newAlloc,
            null,
            `Allocated ${MoneyUtil.format(alloc.amountMinor, params.currency)} of payment ${paymentNumber} to invoice ${targetInvoice.invoiceNumber}`
          );
        }
      }

      // Generate Official Receipt
      receipt = this.generateOfficialReceipt(newPayment, receiptAllocations, session);
      newPayment.receiptId = receipt.id;
      newPayment.receiptNumber = receipt.receiptNumber;

      // Also record in cash session if channel is cash desk
      if (params.channel === 'cash_desk' || params.method === 'cash') {
        this.recordCashInActiveSession(params.amountMinor);
      }
    }

    this.persist();

    if (session) {
      auditService.log(
        session,
        'PAYMENT_CREATED',
        'payment',
        newPayment.id,
        newPayment.paymentNumber,
        newPayment,
        null,
        `Recorded payment ${paymentNumber} of ${MoneyUtil.format(newPayment.amountMinor, newPayment.currency)} via ${newPayment.method}`
      );

      if (initialStatus === 'confirmed') {
        auditService.log(
          session,
          'PAYMENT_CONFIRMED',
          'payment',
          newPayment.id,
          newPayment.paymentNumber,
          newPayment,
          null,
          `Payment ${paymentNumber} confirmed and finalized`
        );
      }
    }

    return { payment: newPayment, receipt };
  }

  // ----------------------------------------------------
  // Allocate Existing Payment Unapplied Balance
  // ----------------------------------------------------
  public allocatePayment(
    paymentId: string,
    allocationsToMake: { invoiceId: string; amountMinor: number }[],
    session: UserSession | null
  ): Payment {
    const payment = this.getPaymentById(paymentId);
    if (!payment) throw new Error(`Payment with ID ${paymentId} not found.`);
    if (payment.status !== 'confirmed') {
      throw new Error(`Cannot allocate payment with status "${payment.status}". Payment must be confirmed.`);
    }

    const totalToAllocate = allocationsToMake.reduce((sum, item) => sum + item.amountMinor, 0);
    if (totalToAllocate > payment.unappliedAmountMinor) {
      throw new Error(
        `Total allocation (${totalToAllocate / 100}) exceeds available unapplied balance (${payment.unappliedAmountMinor / 100}).`
      );
    }

    for (const item of allocationsToMake) {
      if (item.amountMinor <= 0) continue;

      const invoice = invoiceService.getInvoiceById(item.invoiceId);
      if (!invoice) throw new Error(`Invoice ${item.invoiceId} not found.`);
      if (item.amountMinor > invoice.remainingBalanceMinor) {
        throw new Error(
          `Allocation of ${item.amountMinor / 100} exceeds invoice ${invoice.invoiceNumber} remaining balance of ${invoice.remainingBalanceMinor / 100}.`
        );
      }

      // Apply to invoice
      invoiceService.applyPaymentAllocation(item.invoiceId, item.amountMinor);

      const newAlloc: PaymentAllocation = {
        id: `alloc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        paymentId: payment.id,
        paymentNumber: payment.paymentNumber,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        studentId: payment.studentId,
        studentName: payment.studentName,
        allocatedAmountMinor: item.amountMinor,
        currency: payment.currency,
        allocationDate: new Date().toISOString(),
        status: 'active',
        allocatedById: session?.userId || 'usr_accountant',
        allocatedByName: session?.fullName || 'Finance Cashier',
        createdAt: new Date().toISOString(),
      };

      this.allocations.push(newAlloc);

      if (session) {
        auditService.log(
          session,
          'PAYMENT_ALLOCATED',
          'payment_allocation',
          newAlloc.id,
          payment.paymentNumber,
          newAlloc,
          null,
          `Allocated ${MoneyUtil.format(item.amountMinor, payment.currency)} from unapplied credit to invoice ${invoice.invoiceNumber}`
        );
      }
    }

    payment.allocatedAmountMinor += totalToAllocate;
    payment.unappliedAmountMinor -= totalToAllocate;
    payment.updatedAt = new Date().toISOString();

    // Update existing receipt if present
    const existingReceipt = this.getReceiptByPaymentId(payment.id);
    if (existingReceipt) {
      for (const item of allocationsToMake) {
        const inv = invoiceService.getInvoiceById(item.invoiceId);
        if (inv) {
          existingReceipt.allocations.push({
            invoiceId: inv.id,
            invoiceNumber: inv.invoiceNumber,
            amountMinor: item.amountMinor,
            billingPeriodName: inv.billingPeriodName,
            invoiceDueDate: inv.dueDate,
          });
        }
      }
      existingReceipt.unappliedCreditMinor = payment.unappliedAmountMinor;
    }

    this.persist();
    return payment;
  }

  // ----------------------------------------------------
  // Bank Transfer Verification
  // ----------------------------------------------------
  public verifyBankTransfer(
    paymentId: string,
    action: 'verify' | 'reject',
    notes: string,
    session: UserSession | null
  ): Payment {
    const payment = this.getPaymentById(paymentId);
    if (!payment) throw new Error('Payment not found');
    if (payment.method !== 'bank_transfer') {
      throw new Error('Payment is not a bank transfer');
    }

    if (!payment.bankDetails) {
      payment.bankDetails = {
        bankName: 'Direct Bank Settlement',
        verificationStatus: 'unverified',
      };
    }

    if (action === 'verify') {
      payment.status = 'confirmed';
      payment.isImmutable = true;
      payment.bankDetails.verificationStatus = 'verified';
      payment.bankDetails.verifiedById = session?.userId;
      payment.bankDetails.verifiedByName = session?.fullName;
      payment.bankDetails.verifiedAt = new Date().toISOString();
      payment.finalizedAt = new Date().toISOString();

      // If allocations were pending, apply them now
      const existingAllocations = this.getAllocationsForPayment(payment.id);
      for (const alloc of existingAllocations) {
        invoiceService.applyPaymentAllocation(alloc.invoiceId, alloc.allocatedAmountMinor);
      }

      // Generate Receipt if missing
      if (!payment.receiptId) {
        const receipt = this.generateOfficialReceipt(
          payment,
          existingAllocations.map((a) => ({
            invoiceId: a.invoiceId,
            invoiceNumber: a.invoiceNumber,
            amountMinor: a.allocatedAmountMinor,
          })),
          session
        );
        payment.receiptId = receipt.id;
        payment.receiptNumber = receipt.receiptNumber;
      }

      if (session) {
        auditService.log(
          session,
          'PAYMENT_CONFIRMED',
          'payment',
          payment.id,
          payment.paymentNumber,
          payment,
          null,
          `Bank deposit slip verified by ${session.fullName}. Status set to confirmed.`
        );
      }
    } else {
      payment.status = 'failed';
      payment.bankDetails.verificationStatus = 'rejected';
      payment.bankDetails.rejectionReason = notes;

      if (session) {
        auditService.log(
          session,
          'PAYMENT_FAILED',
          'payment',
          payment.id,
          payment.paymentNumber,
          payment,
          null,
          `Bank deposit slip rejected. Reason: ${notes}`
        );
      }
    }

    payment.updatedAt = new Date().toISOString();
    this.persist();
    return payment;
  }

  // ----------------------------------------------------
  // Cheque Processing: Clear or Bounce
  // ----------------------------------------------------
  public processChequeStatus(
    paymentId: string,
    action: 'clear' | 'bounce',
    bounceReason?: string,
    session?: UserSession | null
  ): Payment {
    const payment = this.getPaymentById(paymentId);
    if (!payment) throw new Error('Payment not found');
    if (payment.method !== 'cheque' || !payment.chequeDetails) {
      throw new Error('Payment is not a cheque transaction');
    }

    if (action === 'clear') {
      payment.status = 'confirmed';
      payment.isImmutable = true;
      payment.chequeDetails.clearanceStatus = 'cleared';
      payment.chequeDetails.clearedAt = new Date().toISOString();
      payment.finalizedAt = new Date().toISOString();

      // Generate receipt
      const allocs = this.getAllocationsForPayment(payment.id);
      if (!payment.receiptId) {
        const rec = this.generateOfficialReceipt(
          payment,
          allocs.map((a) => ({
            invoiceId: a.invoiceId,
            invoiceNumber: a.invoiceNumber,
            amountMinor: a.allocatedAmountMinor,
          })),
          session || null
        );
        payment.receiptId = rec.id;
        payment.receiptNumber = rec.receiptNumber;
      }

      if (session) {
        auditService.log(
          session,
          'PAYMENT_CONFIRMED',
          'payment',
          payment.id,
          payment.paymentNumber,
          payment,
          null,
          `Cheque #${payment.chequeDetails.chequeNumber} successfully cleared and confirmed.`
        );
      }
    } else {
      // Cheque bounced! Execute full reversal
      payment.status = 'reversed';
      payment.chequeDetails.clearanceStatus = 'bounced';
      payment.chequeDetails.bouncedAt = new Date().toISOString();
      payment.chequeDetails.bounceReason = bounceReason || 'Dishonored by clearing bank';

      // Revert any invoice allocations that were applied
      const allocs = this.getAllocationsForPayment(payment.id);
      for (const a of allocs) {
        if (a.status === 'active') {
          invoiceService.revertPaymentAllocation(a.invoiceId, a.allocatedAmountMinor);
          a.status = 'reversed';
        }
      }

      // Record Reversal
      const reversalNumber = this.generateReversalNumber();
      const reversal: PaymentReversal = {
        id: `rev_${Date.now()}`,
        organizationId: payment.organizationId,
        campusId: payment.campusId,
        reversalNumber,
        paymentId: payment.id,
        paymentNumber: payment.paymentNumber,
        reversedAmountMinor: payment.amountMinor,
        currency: payment.currency,
        reason: bounceReason || 'Cheque dishonored by bank',
        category: 'bounced_cheque',
        authorizedById: session?.userId || 'usr_accountant',
        authorizedByName: session?.fullName || 'Finance Accountant',
        reversalDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      this.reversals.push(reversal);

      // Invalidate receipt if any
      const rec = this.getReceiptByPaymentId(payment.id);
      if (rec) {
        rec.status = 'reversed';
      }

      if (session) {
        auditService.log(
          session,
          'PAYMENT_REVERSED',
          'payment',
          payment.id,
          payment.paymentNumber,
          payment,
          null,
          `Cheque #${payment.chequeDetails.chequeNumber} bounced. Reversal ${reversalNumber} executed, restoring invoice balance.`
        );
      }
    }

    payment.updatedAt = new Date().toISOString();
    this.persist();
    return payment;
  }

  // ----------------------------------------------------
  // Controlled Payment Reversal (Administrative)
  // ----------------------------------------------------
  public executeAdministrativeReversal(
    paymentId: string,
    reason: string,
    category: PaymentReversal['category'],
    session: UserSession | null
  ): PaymentReversal {
    const payment = this.getPaymentById(paymentId);
    if (!payment) throw new Error('Payment not found');
    if (payment.status === 'reversed') {
      throw new Error('Payment has already been reversed.');
    }

    // Revert all active allocations
    const allocs = this.getAllocationsForPayment(payment.id);
    for (const a of allocs) {
      if (a.status === 'active') {
        invoiceService.revertPaymentAllocation(a.invoiceId, a.allocatedAmountMinor);
        a.status = 'reversed';
      }
    }

    payment.status = 'reversed';
    payment.allocatedAmountMinor = 0;
    payment.unappliedAmountMinor = 0;
    payment.updatedAt = new Date().toISOString();

    // Invalidate receipt
    const rec = this.getReceiptByPaymentId(payment.id);
    if (rec) {
      rec.status = 'reversed';
    }

    const reversalNumber = this.generateReversalNumber();
    const reversal: PaymentReversal = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: payment.organizationId,
      campusId: payment.campusId,
      reversalNumber,
      paymentId: payment.id,
      paymentNumber: payment.paymentNumber,
      reversedAmountMinor: payment.amountMinor,
      currency: payment.currency,
      reason,
      category,
      authorizedById: session?.userId || 'usr_accountant',
      authorizedByName: session?.fullName || 'Finance Accountant',
      reversalDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    this.reversals.push(reversal);
    this.persist();

    if (session) {
      auditService.log(
        session,
        'PAYMENT_REVERSED',
        'reversal',
        reversal.id,
        reversal.reversalNumber,
        reversal,
        null,
        `Payment ${payment.paymentNumber} reversed by ${session.fullName}. Reason: ${reason}`
      );
    }

    return reversal;
  }

  // ----------------------------------------------------
  // Refunds Engine with Dual Approval Workflow
  // ----------------------------------------------------
  public requestRefund(
    params: {
      paymentId: string;
      amountMinor: number;
      reason: string;
      category: PaymentRefund['category'];
      method: PaymentRefund['method'];
      destinationDetails?: PaymentRefund['destinationDetails'];
    },
    session: UserSession | null
  ): PaymentRefund {
    const payment = this.getPaymentById(params.paymentId);
    if (!payment) throw new Error('Payment not found');
    if (payment.status !== 'confirmed' && payment.status !== 'partially_refunded') {
      throw new Error(`Cannot refund payment with status "${payment.status}". Must be confirmed.`);
    }

    const maxRefundable = payment.amountMinor - payment.refundedAmountMinor;
    if (params.amountMinor <= 0 || params.amountMinor > maxRefundable) {
      throw new Error(
        `Refund amount (${params.amountMinor / 100}) cannot exceed refundable balance (${maxRefundable / 100}).`
      );
    }

    // Dual approval rule: if refund exceeds 25,000 PKR, dual approval is mandatory
    const requiresDualApproval = params.amountMinor >= 2500000;

    const refundNumber = this.generateRefundNumber();
    const newRefund: PaymentRefund = {
      id: `ref_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: payment.organizationId,
      campusId: payment.campusId,
      refundNumber,
      paymentId: payment.id,
      paymentNumber: payment.paymentNumber,
      studentId: payment.studentId,
      studentName: payment.studentName,
      admissionNumber: payment.admissionNumber,
      amountMinor: params.amountMinor,
      currency: payment.currency,
      reason: params.reason,
      category: params.category,
      method: params.method,
      destinationDetails: params.destinationDetails,
      status: 'requested',
      requestedById: session?.userId || 'usr_accountant',
      requestedByName: session?.fullName || 'Finance Accountant',
      requestedAt: new Date().toISOString(),
      requiresDualApproval,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.refunds.push(newRefund);
    this.persist();

    if (session) {
      auditService.log(
        session,
        'REFUND_REQUESTED',
        'refund',
        newRefund.id,
        newRefund.refundNumber,
        newRefund,
        null,
        `Refund ${refundNumber} requested for ${MoneyUtil.format(params.amountMinor, payment.currency)} on payment ${payment.paymentNumber}`
      );
    }

    return newRefund;
  }

  public approveRefund(
    refundId: string,
    action: 'primary_approve' | 'dual_approve' | 'reject',
    rejectionReason?: string,
    session?: UserSession | null
  ): PaymentRefund {
    const refund = this.refunds.find((r) => r.id === refundId);
    if (!refund) throw new Error('Refund not found');

    const payment = this.getPaymentById(refund.paymentId);
    if (!payment) throw new Error('Associated payment not found');

    if (action === 'reject') {
      refund.status = 'rejected';
      refund.rejectionReason = rejectionReason || 'Rejected by finance management';
      refund.updatedAt = new Date().toISOString();

      if (session) {
        auditService.log(
          session,
          'REFUND_REJECTED',
          'refund',
          refund.id,
          refund.refundNumber,
          refund,
          null,
          `Refund ${refund.refundNumber} was rejected. Reason: ${rejectionReason}`
        );
      }
    } else if (action === 'primary_approve') {
      // Ensure segregation of duties: approver cannot be the requester
      const isSuperAdmin = session?.activeRole === 'super_admin' || session?.primaryRole === 'super_admin';
      if (session && session.userId === refund.requestedById && !isSuperAdmin) {
        throw new Error('Segregation of duties violation: approver cannot be the same user who requested the refund.');
      }

      refund.approvedById = session?.userId || 'usr_principal';
      refund.approvedByName = session?.fullName || 'School Principal';
      refund.approvedAt = new Date().toISOString();

      if (refund.requiresDualApproval && !refund.dualApprovedById) {
        refund.status = 'under_review'; // Needs secondary approval
      } else {
        // Complete the refund
        this.finalizeRefundExecution(refund, payment, session);
      }
    } else if (action === 'dual_approve') {
      if (!refund.requiresDualApproval) {
        throw new Error('This refund does not require dual approval.');
      }
      if (session && session.userId === refund.approvedById) {
        throw new Error('Dual approval must be provided by a different secondary authorized official.');
      }

      refund.dualApprovedById = session?.userId || 'usr_superadmin';
      refund.dualApprovedByName = session?.fullName || 'Super Administrator';
      refund.dualApprovedAt = new Date().toISOString();

      if (refund.approvedById) {
        this.finalizeRefundExecution(refund, payment, session);
      }
    }

    refund.updatedAt = new Date().toISOString();
    this.persist();
    return refund;
  }

  private finalizeRefundExecution(refund: PaymentRefund, payment: Payment, session?: UserSession | null): void {
    refund.status = 'completed';
    refund.completedAt = new Date().toISOString();

    payment.refundedAmountMinor += refund.amountMinor;
    if (payment.refundedAmountMinor >= payment.amountMinor) {
      payment.status = 'refunded';
    } else {
      payment.status = 'partially_refunded';
    }
    payment.updatedAt = new Date().toISOString();

    if (session) {
      auditService.log(
        session,
        'REFUND_COMPLETED',
        'refund',
        refund.id,
        refund.refundNumber,
        refund,
        null,
        `Refund ${refund.refundNumber} of ${MoneyUtil.format(refund.amountMinor, refund.currency)} completed successfully.`
      );
    }
  }

  // ----------------------------------------------------
  // Official Receipts & Reprints
  // ----------------------------------------------------
  private generateOfficialReceipt(
    payment: Payment,
    allocations: OfficialReceipt['allocations'],
    session: UserSession | null
  ): OfficialReceipt {
    const receiptNumber = this.generateReceiptNumber();
    const receipt: OfficialReceipt = {
      id: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: payment.organizationId,
      campusId: payment.campusId,
      receiptNumber,
      paymentId: payment.id,
      paymentNumber: payment.paymentNumber,
      studentId: payment.studentId,
      studentName: payment.studentName,
      admissionNumber: payment.admissionNumber,
      classSectionName: `${payment.className || 'General'} - ${payment.sectionName || 'Section A'}`,
      payerName: payment.payerName,
      payerRelationship: payment.payerRelationship,
      paymentDate: payment.paymentDate,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      paymentMethod: payment.method,
      paymentChannel: payment.channel,
      reference: payment.externalReference || payment.providerTransactionId,
      allocations,
      unappliedCreditMinor: payment.unappliedAmountMinor,
      cashierName: session?.fullName || payment.createdByName,
      cashierId: session?.userId || payment.createdById,
      institutionalSnapshot: {
        schoolName: 'The Great Garden School OS',
        campusName: payment.campusName || 'Main Campus - Academic Block A',
        address: 'Plot 12, Sector F-8/2, Garden Avenue',
        phone: '+92 (51) 849-2001',
        email: 'finance@thegreatgarden.edu.pk',
        taxId: 'NTN-8819204-7',
      },
      isReprint: false,
      reprintCount: 0,
      status: 'valid',
      issuedAt: new Date().toISOString(),
    };

    this.receipts.push(receipt);

    if (session) {
      auditService.log(
        session,
        'RECEIPT_GENERATED',
        'receipt',
        receipt.id,
        receipt.receiptNumber,
        receipt,
        null,
        `Official Receipt ${receiptNumber} generated for payment ${payment.paymentNumber}`
      );
    }

    return receipt;
  }

  public reprintReceipt(receiptId: string, reason: string, session: UserSession | null): OfficialReceipt {
    const receipt = this.getReceiptById(receiptId);
    if (!receipt) throw new Error('Receipt not found');

    receipt.isReprint = true;
    receipt.reprintCount += 1;
    receipt.lastReprintedAt = new Date().toISOString();
    receipt.lastReprintedByName = session?.fullName || 'Finance Staff';

    this.persist();

    if (session) {
      auditService.log(
        session,
        'RECEIPT_REPRINTED',
        'receipt',
        receipt.id,
        receipt.receiptNumber,
        receipt,
        null,
        `Official Receipt ${receipt.receiptNumber} reprinted (Reprint #${receipt.reprintCount}). Reason: ${reason}`
      );
    }

    return receipt;
  }

  // ----------------------------------------------------
  // Cash Desk Session Management
  // ----------------------------------------------------
  public openCashSession(openingFloatMinor: number, session: UserSession | null): CashCollectionSession {
    const active = this.cashSessions.find((s) => s.status === 'open');
    if (active) {
      throw new Error(`A cash counter session (${active.sessionNumber}) is already open.`);
    }

    const sessionNumber = `CS-${new Date().getFullYear()}-${(this.cashSessions.length + 1).toString().padStart(3, '0')}`;
    const newSession: CashCollectionSession = {
      id: `cs_${Date.now()}`,
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      sessionNumber,
      cashierId: session?.userId || 'usr_accountant',
      cashierName: session?.fullName || 'Finance Cashier',
      openedAt: new Date().toISOString(),
      openingFloatMinor,
      totalCashCollectedMinor: 0,
      expectedClosingMinor: openingFloatMinor,
      status: 'open',
    };

    this.cashSessions.push(newSession);
    this.persist();

    if (session) {
      auditService.log(
        session,
        'CASH_SESSION_OPENED',
        'cash_session',
        newSession.id,
        newSession.sessionNumber,
        newSession,
        null,
        `Cash counter session ${sessionNumber} opened with opening float of ${MoneyUtil.format(openingFloatMinor, 'PKR')}`
      );
    }

    return newSession;
  }

  public closeCashSession(sessionId: string, actualClosingCountMinor: number, notes?: string, session?: UserSession | null): CashCollectionSession {
    const cashSession = this.cashSessions.find((s) => s.id === sessionId);
    if (!cashSession) throw new Error('Session not found');
    if (cashSession.status !== 'open') throw new Error('Session is already closed');

    cashSession.closedAt = new Date().toISOString();
    cashSession.actualClosingCountMinor = actualClosingCountMinor;
    cashSession.cashVarianceMinor = actualClosingCountMinor - cashSession.expectedClosingMinor;
    cashSession.status = cashSession.cashVarianceMinor === 0 ? 'reconciled' : 'discrepancy';
    cashSession.notes = notes;

    this.persist();

    if (session) {
      auditService.log(
        session,
        'CASH_SESSION_CLOSED',
        'cash_session',
        cashSession.id,
        cashSession.sessionNumber,
        cashSession,
        null,
        `Cash session ${cashSession.sessionNumber} closed. Variance: ${MoneyUtil.format(cashSession.cashVarianceMinor || 0, 'PKR')}`
      );
    }

    return cashSession;
  }

  private recordCashInActiveSession(amountMinor: number): void {
    const active = this.cashSessions.find((s) => s.status === 'open');
    if (active) {
      active.totalCashCollectedMinor += amountMinor;
      active.expectedClosingMinor += amountMinor;
    }
  }

  // ----------------------------------------------------
  // Reconciliation Action
  // ----------------------------------------------------
  public updateReconciliationStatus(
    recordId: string,
    status: ReconciliationRecord['status'],
    actualSettledMinor: number,
    notes?: string,
    session?: UserSession | null
  ): ReconciliationRecord {
    const record = this.reconciliationRecords.find((r) => r.id === recordId);
    if (!record) throw new Error('Reconciliation record not found');

    record.status = status;
    record.actualSettledMinor = actualSettledMinor;
    record.discrepancyMinor = record.expectedAmountMinor - actualSettledMinor;
    record.matchedById = session?.userId;
    record.matchedByName = session?.fullName;
    record.matchedAt = new Date().toISOString();
    if (notes) record.notes = notes;

    this.persist();

    if (session) {
      auditService.log(
        session,
        status === 'disputed' ? 'RECONCILIATION_DISPUTED' : 'RECONCILIATION_MATCHED',
        'reconciliation',
        record.id,
        record.paymentNumber,
        record,
        null,
        `Reconciliation record for ${record.paymentNumber} updated to status "${status}" with settled amount of ${MoneyUtil.format(actualSettledMinor, 'PKR')}`
      );
    }

    return record;
  }

  // ----------------------------------------------------
  // Unified Student Ledger
  // ----------------------------------------------------
  public getStudentLedger(studentId: string): LedgerEntry[] {
    const entries: {
      date: string;
      entry: Omit<LedgerEntry, 'runningBalanceMinor'>;
    }[] = [];

    // 1. Invoices (Debits to receivables)
    const invoices = invoiceService.getInvoicesForStudent(studentId);
    for (const inv of invoices) {
      if (inv.status !== 'draft' && inv.status !== 'cancelled') {
        entries.push({
          date: inv.issueDate,
          entry: {
            id: `led_inv_${inv.id}`,
            studentId,
            entryDate: inv.issueDate,
            type: 'invoice',
            referenceNumber: inv.invoiceNumber,
            description: `Invoice: ${inv.billingPeriodName || 'Term Dues'}`,
            debitMinor: inv.netPayableMinor,
            creditMinor: 0,
            sourceEntityId: inv.id,
          },
        });
      }
    }

    // 2. Payments (Credits reducing receivables)
    const studentPayments = this.getPaymentsForStudent(studentId);
    for (const p of studentPayments) {
      if (p.status === 'confirmed' || p.status === 'partially_refunded') {
        entries.push({
          date: p.paymentDate,
          entry: {
            id: `led_pay_${p.id}`,
            studentId,
            entryDate: p.paymentDate,
            type: 'payment',
            referenceNumber: p.paymentNumber,
            description: `Payment received via ${p.method.toUpperCase()} (${p.payerName})`,
            debitMinor: 0,
            creditMinor: p.amountMinor,
            sourceEntityId: p.id,
          },
        });
      }
    }

    // 3. Refunds (Debits returning cash to payer / increasing net balance)
    const studentRefunds = this.refunds.filter((r) => r.studentId === studentId && r.status === 'completed');
    for (const r of studentRefunds) {
      entries.push({
        date: r.completedAt || r.requestedAt,
        entry: {
          id: `led_ref_${r.id}`,
          studentId,
          entryDate: r.completedAt || r.requestedAt,
          type: 'refund',
          referenceNumber: r.refundNumber,
          description: `Refund payout: ${r.reason}`,
          debitMinor: r.amountMinor,
          creditMinor: 0,
          sourceEntityId: r.id,
        },
      });
    }

    // 4. Reversals
    const studentReversals = this.reversals.filter((rev) => {
      const p = this.getPaymentById(rev.paymentId);
      return p?.studentId === studentId;
    });
    for (const rev of studentReversals) {
      entries.push({
        date: rev.reversalDate,
        entry: {
          id: `led_rev_${rev.id}`,
          studentId,
          entryDate: rev.reversalDate,
          type: 'reversal',
          referenceNumber: rev.reversalNumber,
          description: `Payment reversed: ${rev.reason}`,
          debitMinor: rev.reversedAmountMinor,
          creditMinor: 0,
          sourceEntityId: rev.id,
        },
      });
    }

    // Sort chronologically
    entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let runningBalance = 0;
    const ledger: LedgerEntry[] = [];

    for (const item of entries) {
      runningBalance = runningBalance + item.entry.debitMinor - item.entry.creditMinor;
      ledger.push({
        ...item.entry,
        runningBalanceMinor: runningBalance,
      });
    }

    return ledger;
  }

  // ----------------------------------------------------
  // Summary Metrics
  // ----------------------------------------------------
  public getPaymentMetrics(): {
    totalCollectedMinor: number;
    todayCollectedMinor: number;
    unappliedAdvancesMinor: number;
    pendingVerificationsCount: number;
    totalRefundsMinor: number;
    confirmedCount: number;
  } {
    const todayStr = new Date().toISOString().split('T')[0];

    let totalCollectedMinor = 0;
    let todayCollectedMinor = 0;
    let unappliedAdvancesMinor = 0;
    let pendingVerificationsCount = 0;
    let totalRefundsMinor = 0;
    let confirmedCount = 0;

    for (const p of this.payments) {
      if (p.status === 'confirmed' || p.status === 'partially_refunded') {
        totalCollectedMinor += p.amountMinor;
        unappliedAdvancesMinor += p.unappliedAmountMinor;
        totalRefundsMinor += p.refundedAmountMinor;
        confirmedCount++;

        if (p.paymentDate.startsWith(todayStr)) {
          todayCollectedMinor += p.amountMinor;
        }
      } else if (p.status === 'pending') {
        pendingVerificationsCount++;
      }
    }

    return {
      totalCollectedMinor,
      todayCollectedMinor,
      unappliedAdvancesMinor,
      pendingVerificationsCount,
      totalRefundsMinor,
      confirmedCount,
    };
  }
}

export const paymentService = PaymentService.getInstance();

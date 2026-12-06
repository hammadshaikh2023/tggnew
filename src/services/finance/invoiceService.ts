/**
 * The Great Garden School OS - Canonical Invoicing & Accounts Receivable Service
 * Phase 12B - Complete Invoicing, Billing, Aging & AR Foundation.
 * 
 * Strict Financial Principle:
 * - Operates purely on integer minor units (paise/cents).
 * - Invoices are canonical financial records; cannot silently mutate historical numbers.
 * - Changes to issued invoices are mediated via Credit Notes, Debit Notes, Fines, or Formal Cancellation.
 */

import {
  Invoice,
  InvoiceStatus,
  InvoiceLineItem,
  StudentArSummary,
  AgingBucketSummary,
} from '../../types/finance';
import { SEED_CANONICAL_INVOICES } from '../../db/billingSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { studentService } from '../students/studentService';

export type { StudentArSummary, AgingBucketSummary };

const STORAGE_KEY = 'tgg_canonical_invoices_v1';

export interface InvoiceFilterParams {
  search?: string;
  status?: InvoiceStatus | 'all';
  studentId?: string;
  classId?: string;
  campusId?: string;
  billingPeriodId?: string;
  academicYearId?: string;
  overdueOnly?: boolean;
}

export class InvoiceService {
  private static instance: InvoiceService;
  private invoices: Invoice[] = [];
  private invoicesById: Map<string, Invoice> = new Map();
  private invoicesByNumber: Map<string, Invoice> = new Map();
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
    this.autoCheckOverdue();
  }

  public static getInstance(): InvoiceService {
    if (!InvoiceService.instance) {
      InvoiceService.instance = new InvoiceService();
    }
    return InvoiceService.instance;
  }

  private rebuildIndexes(): void {
    this.invoicesById.clear();
    this.invoicesByNumber.clear();
    for (let i = 0; i < this.invoices.length; i++) {
      const inv = this.invoices[i];
      this.invoicesById.set(inv.id, inv);
      if (inv.invoiceNumber) {
        this.invoicesByNumber.set(inv.invoiceNumber, inv);
      }
    }
  }

  private loadFromStorage(): void {
    try {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      this.invoices = stored ? JSON.parse(stored) : [...SEED_CANONICAL_INVOICES];
    } catch (e) {
      console.error('Failed to load canonical invoices:', e);
      this.invoices = [...SEED_CANONICAL_INVOICES];
    }
    this.rebuildIndexes();
  }

  private persist(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.invoices));
      }
    } catch (error) {
      console.error('Failed to persist canonical invoices:', error);
    }
    this.rebuildIndexes();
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

  // ----------------------------------------------------
  // Sequential Numbering
  // ----------------------------------------------------
  public generateNextInvoiceNumber(year: number = 2026): string {
    const prefix = `INV-${year}-`;
    const matching = this.invoices
      .map((inv) => inv.invoiceNumber)
      .filter((num) => num.startsWith(prefix))
      .map((num) => {
        const parts = num.split('-');
        return parseInt(parts[2], 10) || 0;
      });

    const nextSeq = matching.length > 0 ? Math.max(...matching) + 1 : this.invoices.length + 1;
    return `${prefix}${nextSeq.toString().padStart(4, '0')}`;
  }

  // ----------------------------------------------------
  // Queries
  // ----------------------------------------------------
  public getInvoices(filters?: InvoiceFilterParams, session?: UserSession | null): Invoice[] {
    const isParent = session && session.activeRole !== 'parent' ? false : Boolean(session && session.activeRole === 'parent');
    const linkedIds = isParent && session ? (session.linkedStudentIds || []) : null;
    const isStudent = session && session.activeRole === 'student';
    const studentSessionId = isStudent && session ? ((session as any).studentId || session.userId) : null;
    const hasCampusScope = Boolean(session && session.activeRole !== 'super_admin' && session.campusId && !['school_admin', 'director'].includes(session.activeRole));
    const sessionCampusId = session?.campusId;

    const studentFilter = filters?.studentId || null;
    const statusFilter = filters?.status && filters.status !== 'all' ? filters.status : null;
    const classFilter = filters?.classId || null;
    const campusFilter = filters?.campusId || null;
    const billingFilter = filters?.billingPeriodId || null;
    const academicFilter = filters?.academicYearId || null;
    const overdueOnly = Boolean(filters?.overdueOnly);
    const now = new Date();
    const q = filters?.search?.toLowerCase().trim() || null;

    const result: Invoice[] = [];

    for (let i = 0; i < this.invoices.length; i++) {
      const inv = this.invoices[i];

      // Role and tenant scoping
      if (isParent && (!linkedIds || !linkedIds.includes(inv.studentId))) continue;
      if (isStudent && inv.studentId !== studentSessionId) continue;
      if (hasCampusScope && inv.campusId !== sessionCampusId) continue;

      // Filter params
      if (studentFilter && inv.studentId !== studentFilter) continue;
      if (statusFilter && inv.status !== statusFilter) continue;
      if (classFilter && inv.classId !== classFilter) continue;
      if (campusFilter && inv.campusId !== campusFilter) continue;
      if (billingFilter && inv.billingPeriodId !== billingFilter) continue;
      if (academicFilter && inv.academicYearId !== academicFilter) continue;
      if (overdueOnly && !(inv.status === 'overdue' || (inv.remainingBalanceMinor > 0 && new Date(inv.dueDate) < now))) continue;

      if (q) {
        const match =
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.studentName.toLowerCase().includes(q) ||
          inv.admissionNumber.toLowerCase().includes(q) ||
          (inv.parentGuardianName && inv.parentGuardianName.toLowerCase().includes(q)) ||
          (inv.parentEmail && inv.parentEmail.toLowerCase().includes(q));
        if (!match) continue;
      }

      result.push(inv);
    }

    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public getInvoiceById(id: string): Invoice | undefined {
    return this.invoicesById.get(id);
  }

  public getInvoiceByNumber(invoiceNumber: string): Invoice | undefined {
    return this.invoicesByNumber.get(invoiceNumber);
  }

  public getInvoicesForStudent(studentId: string): Invoice[] {
    return this.invoices
      .filter((i) => i.studentId === studentId)
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }

  // ----------------------------------------------------
  // Overdue Check & Lifecycle Automation
  // ----------------------------------------------------
  public autoCheckOverdue(): void {
    const todayStr = new Date().toISOString().split('T')[0];
    let changed = false;

    this.invoices = this.invoices.map((inv) => {
      if (
        (inv.status === 'issued' || inv.status === 'partially_paid') &&
        inv.remainingBalanceMinor > 0
      ) {
        const thresholdDate = inv.gracePeriodEndDate || inv.dueDate;
        if (thresholdDate < todayStr) {
          changed = true;
          return { ...inv, status: 'overdue' as InvoiceStatus };
        }
      }
      return inv;
    });

    if (changed) {
      this.persist();
    }
  }

  // ----------------------------------------------------
  // Creation & Ingestion
  // ----------------------------------------------------
  public createAdHocInvoice(
    params: {
      studentId: string;
      billingPeriodId: string;
      billingPeriodName: string;
      academicYearId: string;
      academicYearName: string;
      campusId: string;
      campusName: string;
      lineItems: Omit<InvoiceLineItem, 'id' | 'grossAmountMinor' | 'netAmountMinor' | 'taxAmountMinor' | 'totalLineMinor'>[];
      currency: string;
      issueDate: string;
      dueDate: string;
      gracePeriodDays?: number;
      autoIssue?: boolean;
      notes?: string;
      paymentInstructions?: string;
    },
    session: UserSession | null
  ): Invoice {
    const student = studentService.getStudentById(params.studentId);
    if (!student) {
      throw new Error(`Student not found with ID: ${params.studentId}`);
    }

    const graceDays = params.gracePeriodDays ?? 7;
    const dueDateObj = new Date(params.dueDate);
    const graceDateObj = new Date(dueDateObj.getTime() + graceDays * 24 * 60 * 60 * 1000);
    const gracePeriodEndDate = graceDateObj.toISOString().split('T')[0];

    // Compute Line items safely in minor units
    let grossSubtotalMinor = 0;
    let totalDiscountsMinor = 0;
    let totalTaxMinor = 0;

    const computedLineItems: InvoiceLineItem[] = params.lineItems.map((item, idx) => {
      const gross = Math.round(item.unitAmountMinor * item.quantity);
      const discount = Math.round(item.discountDeductionMinor || 0);
      const net = Math.max(0, gross - discount);
      const tax = item.isTaxable ? Math.round((net * (item.taxPercentage || 0)) / 100) : 0;
      const total = net + tax;

      grossSubtotalMinor += gross;
      totalDiscountsMinor += discount;
      totalTaxMinor += tax;

      return {
        ...item,
        id: `ili_${Date.now()}_${idx}`,
        grossAmountMinor: gross,
        discountDeductionMinor: discount,
        netAmountMinor: net,
        taxAmountMinor: tax,
        totalLineMinor: total,
      };
    });

    const netPayableMinor = Math.max(0, grossSubtotalMinor - totalDiscountsMinor + totalTaxMinor);
    const invoiceNumber = this.generateNextInvoiceNumber();
    const isIssued = params.autoIssue ?? true;

    const newInvoice: Invoice = {
      id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: student.organizationId || 'org_the_great_garden',
      campusId: params.campusId,
      campusName: params.campusName,
      academicYearId: params.academicYearId,
      academicYearName: params.academicYearName,
      billingPeriodId: params.billingPeriodId,
      billingPeriodName: params.billingPeriodName,
      invoiceNumber,
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      classId: student.currentClassId || 'cls_standard',
      className: student.gradeLevel || 'Standard',
      sectionId: student.currentSectionId || 'sec_a',
      sectionName: student.classSectionName || 'Section A',
      parentGuardianName: student.guardians?.find((g) => g.isPrimary)?.guardian.fullName || student.guardians?.[0]?.guardian.fullName || 'Parent / Guardian',
      parentEmail: student.guardians?.find((g) => g.isPrimary)?.guardian.email || student.guardians?.[0]?.guardian.email,
      parentPhone: student.guardians?.find((g) => g.isPrimary)?.guardian.phone || student.guardians?.[0]?.guardian.phone,
      currency: params.currency || 'PKR',
      issueDate: params.issueDate,
      dueDate: params.dueDate,
      gracePeriodEndDate,
      status: isIssued ? 'issued' : 'draft',
      lineItems: computedLineItems,
      grossSubtotalMinor,
      totalDiscountsMinor,
      totalTaxMinor,
      totalLateFinesMinor: 0,
      totalDebitNotesMinor: 0,
      totalCreditNotesMinor: 0,
      totalWriteOffsMinor: 0,
      netPayableMinor,
      amountPaidMinor: 0,
      remainingBalanceMinor: netPayableMinor,
      notes: params.notes,
      paymentInstructions: params.paymentInstructions || 'Standard school bank transfer or cashier counter.',
      isAdHoc: true,
      createdById: session?.userId || 'usr_accountant',
      createdByName: session?.fullName || 'Finance Accountant',
      issuedById: isIssued ? (session?.userId || 'usr_accountant') : undefined,
      issuedByName: isIssued ? (session?.fullName || 'Finance Accountant') : undefined,
      issuedAt: isIssued ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.invoices = [newInvoice, ...this.invoices];
    this.persist();

    if (session) {
      auditService.log(
        session,
        'INVOICE_CREATED',
        'invoice',
        newInvoice.id,
        newInvoice.invoiceNumber,
        newInvoice,
        undefined,
        `Created ${isIssued ? 'ISSUED' : 'DRAFT'} ad-hoc invoice ${newInvoice.invoiceNumber} for ${newInvoice.studentName}`
      );
    }

    if (isIssued) {
      notificationService.send({
        title: `Invoice ${newInvoice.invoiceNumber} Issued`,
        message: `New fee invoice ${newInvoice.invoiceNumber} has been issued for ${newInvoice.studentName} with due date ${newInvoice.dueDate}.`,
        category: 'finance',
        priority: 'high',
        campusId: newInvoice.campusId,
      });
    }

    return newInvoice;
  }

  // ----------------------------------------------------
  // Ingest batch invoices (from BillingRun)
  // ----------------------------------------------------
  public ingestInvoicesBatch(newInvoices: Invoice[], session: UserSession | null): void {
    this.invoices = [...newInvoices, ...this.invoices];
    this.persist();

    if (session) {
      auditService.log(
        session,
        'INVOICE_CREATED',
        'invoice',
        `batch_${Date.now()}`,
        `Batch Invoicing (${newInvoices.length} invoices)`,
        { count: newInvoices.length },
        undefined,
        `Generated ${newInvoices.length} invoices in bulk billing run`
      );
    }
  }

  // ----------------------------------------------------
  // Status Transitions
  // ----------------------------------------------------
  public issueInvoice(id: string, session: UserSession | null): Invoice {
    const invoice = this.invoices.find((i) => i.id === id);
    if (!invoice) throw new Error('Invoice not found');
    if (invoice.status !== 'draft') {
      throw new Error(`Cannot issue invoice in '${invoice.status}' status`);
    }

    const previous = { ...invoice };
    invoice.status = 'issued';
    invoice.issuedById = session?.userId || 'usr_accountant';
    invoice.issuedByName = session?.fullName || 'Finance Accountant';
    invoice.issuedAt = new Date().toISOString();
    invoice.updatedAt = new Date().toISOString();

    this.persist();

    if (session) {
      auditService.log(
        session,
        'INVOICE_ISSUED',
        'invoice',
        invoice.id,
        invoice.invoiceNumber,
        invoice,
        previous,
        `Officially issued invoice ${invoice.invoiceNumber} for ${invoice.studentName}`
      );
    }

    notificationService.send({
      title: `Invoice ${invoice.invoiceNumber} Dispatched`,
      message: `Invoice ${invoice.invoiceNumber} for ${invoice.studentName} has been officially issued.`,
      category: 'finance',
      campusId: invoice.campusId,
    });

    return invoice;
  }

  public cancelInvoice(id: string, reason: string, session: UserSession | null): Invoice {
    const invoice = this.invoices.find((i) => i.id === id);
    if (!invoice) throw new Error('Invoice not found');
    if (invoice.status === 'cancelled') {
      throw new Error('Invoice is already cancelled');
    }
    if (invoice.amountPaidMinor > 0) {
      throw new Error('Cannot directly cancel an invoice with recorded payments. Use Credit Notes or formal refunds.');
    }

    const previous = { ...invoice };
    invoice.status = 'cancelled';
    invoice.cancellationReason = reason;
    invoice.cancelledById = session?.userId || 'usr_accountant';
    invoice.cancelledByName = session?.fullName || 'Finance Accountant';
    invoice.cancelledAt = new Date().toISOString();
    invoice.remainingBalanceMinor = 0;
    invoice.updatedAt = new Date().toISOString();

    this.persist();

    if (session) {
      auditService.log(
        session,
        'INVOICE_CANCELLED',
        'invoice',
        invoice.id,
        invoice.invoiceNumber,
        invoice,
        previous,
        `Cancelled invoice ${invoice.invoiceNumber} (Reason: ${reason})`
      );
    }

    return invoice;
  }

  // ----------------------------------------------------
  // Recalculate Invoice Balance (invoked by adjustments)
  // ----------------------------------------------------
  public recalculateInvoice(invoiceId: string): Invoice | undefined {
    const invoice = this.invoices.find((i) => i.id === invoiceId);
    if (!invoice) return undefined;

    // Recalculate line totals
    let grossSubtotalMinor = 0;
    let totalDiscountsMinor = 0;
    let totalTaxMinor = 0;

    for (const item of invoice.lineItems) {
      grossSubtotalMinor += item.grossAmountMinor;
      totalDiscountsMinor += item.discountDeductionMinor;
      totalTaxMinor += item.taxAmountMinor;
    }

    invoice.grossSubtotalMinor = grossSubtotalMinor;
    invoice.totalDiscountsMinor = totalDiscountsMinor;
    invoice.totalTaxMinor = totalTaxMinor;

    const netPayableMinor = Math.max(
      0,
      grossSubtotalMinor -
        totalDiscountsMinor +
        totalTaxMinor +
        invoice.totalLateFinesMinor +
        invoice.totalDebitNotesMinor -
        invoice.totalCreditNotesMinor -
        invoice.totalWriteOffsMinor
    );

    invoice.netPayableMinor = netPayableMinor;
    invoice.remainingBalanceMinor = Math.max(0, netPayableMinor - invoice.amountPaidMinor);

    // Update status if applicable
    if (invoice.status !== 'cancelled' && invoice.status !== 'draft') {
      if (invoice.totalWriteOffsMinor > 0 && invoice.remainingBalanceMinor === 0 && invoice.amountPaidMinor === 0) {
        invoice.status = 'written_off';
      } else if (invoice.remainingBalanceMinor === 0 && invoice.amountPaidMinor > 0) {
        invoice.status = 'paid';
      } else if (invoice.amountPaidMinor > 0 && invoice.remainingBalanceMinor > 0) {
        invoice.status = 'partially_paid';
      } else if (new Date(invoice.dueDate) < new Date() && invoice.remainingBalanceMinor > 0) {
        invoice.status = 'overdue';
      } else if (invoice.amountPaidMinor === 0 && invoice.remainingBalanceMinor > 0) {
        invoice.status = 'issued';
      }
    }

    invoice.updatedAt = new Date().toISOString();
    this.persist();
    return invoice;
  }

  // ----------------------------------------------------
  // Apply / Revert Payment Allocation to Invoice
  // ----------------------------------------------------
  public applyPaymentAllocation(invoiceId: string, amountMinor: number): Invoice {
    const invoice = this.invoices.find((i) => i.id === invoiceId);
    if (!invoice) throw new Error(`Invoice with ID "${invoiceId}" not found.`);
    if (invoice.status === 'cancelled') {
      throw new Error('Cannot allocate payments to a cancelled invoice.');
    }

    invoice.amountPaidMinor = Math.max(0, invoice.amountPaidMinor + amountMinor);
    this.recalculateInvoice(invoiceId);
    return invoice;
  }

  public revertPaymentAllocation(invoiceId: string, amountMinor: number): Invoice {
    const invoice = this.invoices.find((i) => i.id === invoiceId);
    if (!invoice) throw new Error(`Invoice with ID "${invoiceId}" not found.`);

    invoice.amountPaidMinor = Math.max(0, invoice.amountPaidMinor - amountMinor);
    this.recalculateInvoice(invoiceId);
    return invoice;
  }

  // ----------------------------------------------------
  // Accounts Receivable (AR) & Aging Analysis Engine
  // ----------------------------------------------------
  public getArMetrics(): {
    totalBilledMinor: number;
    totalCollectedMinor: number;
    totalOutstandingMinor: number;
    totalOverdueMinor: number;
    totalWrittenOffMinor: number;
    totalCreditNotesMinor: number;
    collectionRatePercentage: number;
    activeInvoicesCount: number;
    agingBuckets: AgingBucketSummary[];
  } {
    const activeInvoices = this.invoices.filter((i) => i.status !== 'cancelled' && i.status !== 'draft');

    let totalBilledMinor = 0;
    let totalCollectedMinor = 0;
    let totalOutstandingMinor = 0;
    let totalOverdueMinor = 0;
    let totalWrittenOffMinor = 0;
    let totalCreditNotesMinor = 0;

    let bucketCurrentMinor = 0;
    let bucketCurrentCount = 0;
    let bucketCurrentStudents = new Set<string>();

    let bucket31To60Minor = 0;
    let bucket31To60Count = 0;
    let bucket31To60Students = new Set<string>();

    let bucket61To90Minor = 0;
    let bucket61To90Count = 0;
    let bucket61To90Students = new Set<string>();

    let bucketOver90Minor = 0;
    let bucketOver90Count = 0;
    let bucketOver90Students = new Set<string>();

    const today = new Date();

    for (const inv of activeInvoices) {
      totalBilledMinor += inv.netPayableMinor;
      totalCollectedMinor += inv.amountPaidMinor;
      totalOutstandingMinor += inv.remainingBalanceMinor;
      totalWrittenOffMinor += inv.totalWriteOffsMinor;
      totalCreditNotesMinor += inv.totalCreditNotesMinor;

      if (inv.remainingBalanceMinor > 0) {
        const dueDate = new Date(inv.dueDate);
        const diffDays = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays > 0) {
          totalOverdueMinor += inv.remainingBalanceMinor;
        }

        if (diffDays <= 30) {
          bucketCurrentMinor += inv.remainingBalanceMinor;
          bucketCurrentCount++;
          bucketCurrentStudents.add(inv.studentId);
        } else if (diffDays <= 60) {
          bucket31To60Minor += inv.remainingBalanceMinor;
          bucket31To60Count++;
          bucket31To60Students.add(inv.studentId);
        } else if (diffDays <= 90) {
          bucket61To90Minor += inv.remainingBalanceMinor;
          bucket61To90Count++;
          bucket61To90Students.add(inv.studentId);
        } else {
          bucketOver90Minor += inv.remainingBalanceMinor;
          bucketOver90Count++;
          bucketOver90Students.add(inv.studentId);
        }
      }
    }

    const collectionRatePercentage =
      totalBilledMinor > 0 ? Math.round((totalCollectedMinor / totalBilledMinor) * 1000) / 10 : 100;

    const agingBuckets: AgingBucketSummary[] = [
      {
        bucket: 'current',
        label: 'Current (0 - 30 Days)',
        totalAmountMinor: bucketCurrentMinor,
        invoicesCount: bucketCurrentCount,
        studentsCount: bucketCurrentStudents.size,
        percentageOfTotal: totalOutstandingMinor > 0 ? Math.round((bucketCurrentMinor / totalOutstandingMinor) * 100) : 0,
      },
      {
        bucket: '31_60',
        label: '31 - 60 Days Overdue',
        totalAmountMinor: bucket31To60Minor,
        invoicesCount: bucket31To60Count,
        studentsCount: bucket31To60Students.size,
        percentageOfTotal: totalOutstandingMinor > 0 ? Math.round((bucket31To60Minor / totalOutstandingMinor) * 100) : 0,
      },
      {
        bucket: '61_90',
        label: '61 - 90 Days Overdue',
        totalAmountMinor: bucket61To90Minor,
        invoicesCount: bucket61To90Count,
        studentsCount: bucket61To90Students.size,
        percentageOfTotal: totalOutstandingMinor > 0 ? Math.round((bucket61To90Minor / totalOutstandingMinor) * 100) : 0,
      },
      {
        bucket: 'over_90',
        label: '90+ Days Overdue (Critical)',
        totalAmountMinor: bucketOver90Minor,
        invoicesCount: bucketOver90Count,
        studentsCount: bucketOver90Students.size,
        percentageOfTotal: totalOutstandingMinor > 0 ? Math.round((bucketOver90Minor / totalOutstandingMinor) * 100) : 0,
      },
    ];

    return {
      totalBilledMinor,
      totalCollectedMinor,
      totalOutstandingMinor,
      totalOverdueMinor,
      totalWrittenOffMinor,
      totalCreditNotesMinor,
      collectionRatePercentage,
      activeInvoicesCount: activeInvoices.length,
      agingBuckets,
    };
  }

  public getStudentArSummaries(): StudentArSummary[] {
    const studentMap = new Map<string, StudentArSummary>();
    const today = new Date();

    const nonCancelled = this.invoices.filter((i) => i.status !== 'cancelled');

    for (const inv of nonCancelled) {
      if (!studentMap.has(inv.studentId)) {
        studentMap.set(inv.studentId, {
          studentId: inv.studentId,
          studentName: inv.studentName,
          admissionNumber: inv.admissionNumber,
          className: inv.className,
          totalInvoicedMinor: 0,
          totalPaidMinor: 0,
          totalOutstandingMinor: 0,
          currentMinor: 0,
          days31To60Minor: 0,
          days61To90Minor: 0,
          daysOver90Minor: 0,
          overdueInvoicesCount: 0,
        });
      }

      const summary = studentMap.get(inv.studentId)!;
      summary.totalInvoicedMinor += inv.netPayableMinor;
      summary.totalPaidMinor += inv.amountPaidMinor;
      summary.totalOutstandingMinor += inv.remainingBalanceMinor;

      if (inv.remainingBalanceMinor > 0) {
        const dueDate = new Date(inv.dueDate);
        const diffDays = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays > 0) {
          summary.overdueInvoicesCount++;
        }

        if (diffDays <= 30) {
          summary.currentMinor += inv.remainingBalanceMinor;
        } else if (diffDays <= 60) {
          summary.days31To60Minor += inv.remainingBalanceMinor;
        } else if (diffDays <= 90) {
          summary.days61To90Minor += inv.remainingBalanceMinor;
        } else {
          summary.daysOver90Minor += inv.remainingBalanceMinor;
        }

        if (!summary.oldestDueDate || inv.dueDate < summary.oldestDueDate) {
          summary.oldestDueDate = inv.dueDate;
        }
      }
    }

    return Array.from(studentMap.values()).sort((a, b) => b.totalOutstandingMinor - a.totalOutstandingMinor);
  }
}

export const invoiceService = InvoiceService.getInstance();

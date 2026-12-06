/**
 * The Great Garden School OS - Bulk Billing Run Engine
 * Phase 12B - Complete Invoicing & Billing Foundation
 * 
 * Supports 3-step bulk generation:
 * 1. Pre-validation & Preview (fee plan validation, duplicate detection, minor unit calculations)
 * 2. Execution (canonical invoice emission, sequential numbering, audit logs)
 * 3. Batch Monitoring & History
 */

import {
  BillingRun,
  BillingPeriod,
  BillingFrequency,
  Invoice,
  InvoiceLineItem,
} from '../../types/finance';
import { SEED_BILLING_RUNS } from '../../db/billingSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { studentService } from '../students/studentService';
import { studentFeePlanService } from './studentFeePlanService';
import { billingPeriodService } from './billingPeriodService';
import { invoiceService } from './invoiceService';

const STORAGE_KEY = 'tgg_billing_runs_v1';

export interface BillingRunPreviewParams {
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  billingPeriodId: string;
  targetScope: 'all_campus' | 'grade' | 'class' | 'section';
  targetClassId?: string;
  targetClassName?: string;
  targetSectionId?: string;
  frequencyFilter: BillingFrequency[];
  autoIssue?: boolean;
  sendNotifications?: boolean;
}

export interface StudentBillingPreviewItem {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  sectionName: string;
  hasFeePlan: boolean;
  feePlanId?: string;
  existingInvoiceFound: boolean;
  validationStatus: 'ready' | 'missing_plan' | 'duplicate_warning';
  lineItemsCount: number;
  grossMinor: number;
  discountsMinor: number;
  netPayableMinor: number;
  notes?: string;
}

export interface BillingRunPreviewResult {
  billingPeriod: BillingPeriod;
  totalStudentsScanned: number;
  readyCount: number;
  missingPlanCount: number;
  duplicateWarningCount: number;
  totalEstimatedGrossMinor: number;
  totalEstimatedDiscountsMinor: number;
  totalEstimatedNetMinor: number;
  students: StudentBillingPreviewItem[];
}

export class BillingRunService {
  private static instance: BillingRunService;
  private runs: BillingRun[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): BillingRunService {
    if (!BillingRunService.instance) {
      BillingRunService.instance = new BillingRunService();
    }
    return BillingRunService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.runs = stored ? JSON.parse(stored) : [...SEED_BILLING_RUNS];
    } catch (e) {
      console.error('Failed to load billing runs:', e);
      this.runs = [...SEED_BILLING_RUNS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.runs));
      this.notify();
    } catch (error) {
      console.error('Failed to persist billing runs:', error);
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

  public getAllRuns(): BillingRun[] {
    return [...this.runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public getRunById(id: string): BillingRun | undefined {
    return this.runs.find((r) => r.id === id);
  }

  // ----------------------------------------------------
  // STEP 1: PREVIEW & PRE-VALIDATION
  // ----------------------------------------------------
  public previewBillingRun(params: BillingRunPreviewParams): BillingRunPreviewResult {
    const period = billingPeriodService.getById(params.billingPeriodId);
    if (!period) {
      throw new Error(`Billing Period not found: ${params.billingPeriodId}`);
    }

    // 1. Fetch targeted students
    const allStudents = studentService.getAllStudents();
    let eligibleStudents = allStudents.filter((s) => s.status === 'active');

    if (params.targetScope === 'class' && params.targetClassId) {
      eligibleStudents = eligibleStudents.filter((s) => s.currentClassId === params.targetClassId);
    } else if (params.targetScope === 'section' && params.targetSectionId) {
      eligibleStudents = eligibleStudents.filter((s) => s.currentSectionId === params.targetSectionId);
    } else if (params.targetScope === 'grade' && params.targetClassName) {
      eligibleStudents = eligibleStudents.filter(
        (s) => (s.gradeLevel || '').toLowerCase().includes(params.targetClassName!.toLowerCase())
      );
    }

    const existingInvoices = invoiceService.getInvoices({
      billingPeriodId: params.billingPeriodId,
    });

    let readyCount = 0;
    let missingPlanCount = 0;
    let duplicateWarningCount = 0;
    let totalEstimatedGrossMinor = 0;
    let totalEstimatedDiscountsMinor = 0;
    let totalEstimatedNetMinor = 0;

    const studentPreviews: StudentBillingPreviewItem[] = [];

    for (const student of eligibleStudents) {
      // Find active fee plan for this academic year
      const plan = studentFeePlanService.getPlanByStudent(student.id, params.academicYearId);
      const duplicateInvoice = existingInvoices.find((inv) => inv.studentId === student.id);

      if (!plan || plan.status !== 'ACTIVE') {
        missingPlanCount++;
        studentPreviews.push({
          studentId: student.id,
          studentName: student.fullName,
          admissionNumber: student.admissionNumber,
          className: student.gradeLevel || 'Standard',
          sectionName: student.classSectionName || 'A',
          hasFeePlan: false,
          existingInvoiceFound: !!duplicateInvoice,
          validationStatus: 'missing_plan',
          lineItemsCount: 0,
          grossMinor: 0,
          discountsMinor: 0,
          netPayableMinor: 0,
          notes: 'No active student fee plan configured. Must assign fee plan before billing.',
        });
        continue;
      }

      if (duplicateInvoice) {
        duplicateWarningCount++;
      }

      // Filter lines matching frequency filter
      const applicableLines = plan.lineItems.filter((item) => {
        if (params.frequencyFilter.includes(item.frequency)) return true;
        // If billing period is termly, we also bill monthly dues for the term duration if configured
        if (period.frequency === 'termly' && item.frequency === 'monthly') return true;
        return false;
      });

      let studentGrossMinor = 0;
      let studentDiscountsMinor = 0;

      for (const item of applicableLines) {
        let lineGross = item.amountMinor;
        // If monthly item in termly period, default to 3 or 4 months
        if (period.frequency === 'termly' && item.frequency === 'monthly') {
          lineGross = item.amountMinor * 3;
        }
        studentGrossMinor += lineGross;
      }

      // Deductions from fee plan breakdown proportional to period
      const totalPlannedAnnual = plan.netPlannedTotalMinor || studentGrossMinor;
      const baseAnnual = (plan.baseMandatoryTotalMinor + plan.optionalAddonsTotalMinor) || studentGrossMinor;
      const annualDeductions = plan.totalAdjustmentsDeductionMinor || 0;

      const deductionRatio = baseAnnual > 0 ? annualDeductions / baseAnnual : 0;
      studentDiscountsMinor = Math.round(studentGrossMinor * deductionRatio);
      const studentNetMinor = Math.max(0, studentGrossMinor - studentDiscountsMinor);

      if (!duplicateInvoice) {
        readyCount++;
      }

      totalEstimatedGrossMinor += studentGrossMinor;
      totalEstimatedDiscountsMinor += studentDiscountsMinor;
      totalEstimatedNetMinor += studentNetMinor;

      studentPreviews.push({
        studentId: student.id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        className: student.gradeLevel || 'Standard',
        sectionName: student.classSectionName || 'A',
        hasFeePlan: true,
        feePlanId: plan.id,
        existingInvoiceFound: !!duplicateInvoice,
        validationStatus: duplicateInvoice ? 'duplicate_warning' : 'ready',
        lineItemsCount: applicableLines.length,
        grossMinor: studentGrossMinor,
        discountsMinor: studentDiscountsMinor,
        netPayableMinor: studentNetMinor,
        notes: duplicateInvoice
          ? `Invoice ${duplicateInvoice.invoiceNumber} already exists for this period.`
          : 'Ready for invoice generation.',
      });
    }

    return {
      billingPeriod: period,
      totalStudentsScanned: eligibleStudents.length,
      readyCount,
      missingPlanCount,
      duplicateWarningCount,
      totalEstimatedGrossMinor,
      totalEstimatedDiscountsMinor,
      totalEstimatedNetMinor,
      students: studentPreviews,
    };
  }

  // ----------------------------------------------------
  // STEP 2: EXECUTE BILLING RUN
  // ----------------------------------------------------
  public executeBillingRun(
    params: BillingRunPreviewParams & {
      skipDuplicates?: boolean;
    },
    session: UserSession | null
  ): BillingRun {
    const preview = this.previewBillingRun(params);
    const period = preview.billingPeriod;
    const isAutoIssue = params.autoIssue ?? true;

    const runSeq = (this.runs.length + 1).toString().padStart(3, '0');
    const runNumber = `BR-2026-${runSeq}`;
    const runId = `brun_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const generatedInvoices: Invoice[] = [];
    const logs: BillingRun['generationLogs'] = [
      {
        timestamp: new Date().toISOString(),
        level: 'info',
        message: `Started Billing Run ${runNumber} for period ${period.name}. Scanned ${preview.totalStudentsScanned} students.`,
      },
    ];

    let successCount = 0;
    let skippedCount = 0;
    let totalGrossBilledMinor = 0;
    let totalDiscountsMinor = 0;
    let totalNetBilledMinor = 0;

    for (const item of preview.students) {
      if (item.validationStatus === 'missing_plan') {
        skippedCount++;
        logs.push({
          timestamp: new Date().toISOString(),
          level: 'warn',
          message: `Skipped ${item.studentName} (${item.admissionNumber}): Missing active fee plan.`,
          studentId: item.studentId,
        });
        continue;
      }

      if (item.existingInvoiceFound && params.skipDuplicates !== false) {
        skippedCount++;
        logs.push({
          timestamp: new Date().toISOString(),
          level: 'warn',
          message: `Skipped ${item.studentName} (${item.admissionNumber}): Duplicate invoice already exists for ${period.name}.`,
          studentId: item.studentId,
        });
        continue;
      }

      // Generate invoice
      const student = studentService.getStudentById(item.studentId);
      const plan = studentFeePlanService.getPlanByStudent(item.studentId, params.academicYearId);
      if (!student || !plan) continue;

      const applicableLines = plan.lineItems.filter((line) => {
        if (params.frequencyFilter.includes(line.frequency)) return true;
        if (period.frequency === 'termly' && line.frequency === 'monthly') return true;
        return false;
      });

      const invoiceNumber = invoiceService.generateNextInvoiceNumber();
      const invoiceLineItems: InvoiceLineItem[] = applicableLines.map((line, idx) => {
        let quantity = 1;
        if (period.frequency === 'termly' && line.frequency === 'monthly') {
          quantity = 3;
        }
        const gross = line.amountMinor * quantity;
        const baseSubtotal = plan.baseMandatoryTotalMinor + plan.optionalAddonsTotalMinor;
        const discountRatio =
          baseSubtotal > 0
            ? plan.totalAdjustmentsDeductionMinor / baseSubtotal
            : 0;
        const lineDiscount = Math.round(gross * discountRatio);
        const net = Math.max(0, gross - lineDiscount);

        return {
          id: `ili_${Date.now()}_${idx}`,
          feeTypeId: line.feeTypeId,
          feeTypeName: line.feeTypeName,
          feeTypeCode: line.feeTypeCode,
          categoryName: 'Tuition & Academic',
          unitAmountMinor: line.amountMinor,
          quantity,
          grossAmountMinor: gross,
          discountDeductionMinor: lineDiscount,
          discountDescription: lineDiscount > 0 ? 'Plan Fee Concession/Scholarship' : undefined,
          netAmountMinor: net,
          taxPercentage: 0,
          taxAmountMinor: 0,
          totalLineMinor: net,
          isTaxable: false,
          frequency: line.frequency,
          displayOrder: idx + 1,
        };
      });

      const invGross = invoiceLineItems.reduce((acc, l) => acc + l.grossAmountMinor, 0);
      const invDisc = invoiceLineItems.reduce((acc, l) => acc + l.discountDeductionMinor, 0);
      const invNet = Math.max(0, invGross - invDisc);

      const newInvoice: Invoice = {
        id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        organizationId: student.organizationId || 'org_the_great_garden',
        campusId: params.campusId,
        campusName: params.campusName,
        academicYearId: params.academicYearId,
        academicYearName: params.academicYearName,
        billingPeriodId: period.id,
        billingPeriodName: period.name,
        billingRunId: runId,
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
        currency: 'PKR',
        issueDate: period.startDate,
        dueDate: period.dueDate,
        gracePeriodEndDate: new Date(
          new Date(period.dueDate).getTime() + period.gracePeriodDays * 24 * 60 * 60 * 1000
        )
          .toISOString()
          .split('T')[0],
        status: isAutoIssue ? 'issued' : 'draft',
        lineItems: invoiceLineItems,
        grossSubtotalMinor: invGross,
        totalDiscountsMinor: invDisc,
        totalTaxMinor: 0,
        totalLateFinesMinor: 0,
        totalDebitNotesMinor: 0,
        totalCreditNotesMinor: 0,
        totalWriteOffsMinor: 0,
        netPayableMinor: invNet,
        amountPaidMinor: 0,
        remainingBalanceMinor: invNet,
        notes: `Auto-generated via Billing Run ${runNumber} (${period.name}).`,
        paymentInstructions: 'Please settle dues via bank transfer or cashier counter.',
        isAdHoc: false,
        createdById: session?.userId || 'usr_accountant',
        createdByName: session?.fullName || 'Finance Accountant',
        issuedById: isAutoIssue ? (session?.userId || 'usr_accountant') : undefined,
        issuedByName: isAutoIssue ? (session?.fullName || 'Finance Accountant') : undefined,
        issuedAt: isAutoIssue ? new Date().toISOString() : undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      generatedInvoices.push(newInvoice);
      successCount++;
      totalGrossBilledMinor += invGross;
      totalDiscountsMinor += invDisc;
      totalNetBilledMinor += invNet;
    }

    // Ingest all invoices
    invoiceService.ingestInvoicesBatch(generatedInvoices, session);

    logs.push({
      timestamp: new Date().toISOString(),
      level: 'info',
      message: `Completed Billing Run: ${successCount} invoices generated, ${skippedCount} skipped. Status: ${isAutoIssue ? 'ISSUED' : 'DRAFT'}.`,
    });

    const billingRunRecord: BillingRun = {
      id: runId,
      organizationId: 'org_the_great_garden',
      campusId: params.campusId,
      campusName: params.campusName,
      runNumber,
      name: `${period.name} Run (${params.targetClassName || 'Campus Wide'})`,
      academicYearId: params.academicYearId,
      academicYearName: params.academicYearName,
      billingPeriodId: period.id,
      billingPeriodName: period.name,
      targetScope: params.targetScope,
      targetClassId: params.targetClassId,
      targetClassName: params.targetClassName,
      targetSectionId: params.targetSectionId,
      frequencyFilter: params.frequencyFilter,
      status: 'completed',
      totalEligibleStudents: preview.totalStudentsScanned,
      invoicesGeneratedCount: successCount,
      skippedCount,
      failedCount: 0,
      totalGrossBilledMinor,
      totalDiscountsMinor,
      totalNetBilledMinor,
      currency: 'PKR',
      autoIssue: isAutoIssue,
      sendNotifications: params.sendNotifications ?? true,
      generationLogs: logs,
      createdById: session?.userId || 'usr_accountant',
      createdByName: session?.fullName || 'Finance Accountant',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    };

    this.runs = [billingRunRecord, ...this.runs];
    this.persist();

    if (session) {
      auditService.log(
        session,
        'BILLING_RUN_EXECUTED',
        'billing_run',
        billingRunRecord.id,
        billingRunRecord.runNumber,
        billingRunRecord,
        undefined,
        `Executed Billing Run ${billingRunRecord.runNumber}: Generated ${successCount} invoices (${totalNetBilledMinor} minor units total)`
      );
    }

    if (params.sendNotifications) {
      notificationService.send({
        title: `Billing Run ${billingRunRecord.runNumber} Complete`,
        message: `Generated ${successCount} ${isAutoIssue ? 'issued' : 'draft'} invoices for ${period.name}. Total: ₨ ${(totalNetBilledMinor / 100).toLocaleString()}.`,
        category: 'finance',
        priority: 'high',
        campusId: params.campusId,
      });
    }

    return billingRunRecord;
  }
}

export const billingRunService = BillingRunService.getInstance();

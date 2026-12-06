/**
 * The Great Garden School OS - Phase 16C Admission Billing & Fee Integration Service
 * Manages configurable admission fee policies, generates canonical invoices via invoiceService,
 * evaluates real-time payment status, and supports authorized financial exceptions.
 */

import {
  AdmissionFeeBillingPolicy,
  AdmissionBillingEnforcement,
  AdmissionApplication,
  AdmissionOffer,
} from '../../types/admissions';
import { invoiceService } from '../finance/invoiceService';
import { paymentService } from '../finance/paymentService';
import { Invoice } from '../../types/finance';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const POLICIES_STORAGE_KEY = 'tgg_admission_fee_policies_v1';
const EXCEPTIONS_STORAGE_KEY = 'tgg_admission_finance_exceptions_v1';

const INITIAL_POLICIES: AdmissionFeeBillingPolicy[] = [
  {
    id: 'pol_adm_standard',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    feeType: 'ADMISSION_FEE',
    name: 'Standard New Student Admission & Enrollment Fee',
    description: 'One-time formal admission registration, orientation, and student kit deposit.',
    amountMinor: 2500000, // PKR 25,000.00
    currency: 'PKR',
    dueDaysAfterOffer: 14,
    enforcement: 'PAYMENT_REQUIRED',
    isActive: true,
  },
  {
    id: 'pol_adm_stem',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_north',
    feeType: 'ENROLLMENT_DEPOSIT',
    name: 'North Campus STEM Academy Lab & Enrollment Fee',
    description: 'Specialized lab access and technology licensing fee for STEM students.',
    amountMinor: 3500000, // PKR 35,000.00
    currency: 'PKR',
    dueDaysAfterOffer: 10,
    enforcement: 'PAYMENT_THRESHOLD_REQUIRED',
    minimumPaymentPercentage: 50,
    isActive: true,
  },
];

export interface AdmissionFinanceException {
  applicationId: string;
  offerId: string;
  authorizedByUserId: string;
  authorizedByUserName: string;
  reason: string;
  exceptionType: 'FULL_WAIVER' | 'PAYMENT_DEFERRAL' | 'CUSTOM_PLAN';
  authorizedAt: string;
}

export class AdmissionBillingIntegrationService {
  private static instance: AdmissionBillingIntegrationService;
  private policies: AdmissionFeeBillingPolicy[] = [];
  private exceptions: Record<string, AdmissionFinanceException> = {};
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AdmissionBillingIntegrationService {
    if (!AdmissionBillingIntegrationService.instance) {
      AdmissionBillingIntegrationService.instance = new AdmissionBillingIntegrationService();
    }
    return AdmissionBillingIntegrationService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedPol = localStorage.getItem(POLICIES_STORAGE_KEY);
      this.policies = storedPol ? JSON.parse(storedPol) : [...INITIAL_POLICIES];

      const storedExc = localStorage.getItem(EXCEPTIONS_STORAGE_KEY);
      this.exceptions = storedExc ? JSON.parse(storedExc) : {};
    } catch {
      this.policies = [...INITIAL_POLICIES];
      this.exceptions = {};
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(POLICIES_STORAGE_KEY, JSON.stringify(this.policies));
      localStorage.setItem(EXCEPTIONS_STORAGE_KEY, JSON.stringify(this.exceptions));
    } catch (err) {
      console.warn('Failed to persist admission fee billing policies:', err);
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

  public getPolicies(campusId?: string): AdmissionFeeBillingPolicy[] {
    if (!campusId || campusId === 'all') return this.policies.filter((p) => p.isActive);
    return this.policies.filter((p) => p.isActive && (p.campusId === campusId || !p.campusId));
  }

  public getPolicyForOffering(campusId?: string): AdmissionFeeBillingPolicy {
    const list = this.getPolicies(campusId);
    return list[0] || this.policies[0];
  }

  public getException(applicationId: string): AdmissionFinanceException | undefined {
    return this.exceptions[applicationId];
  }

  public authorizeException(
    applicationId: string,
    offerId: string,
    exceptionType: 'FULL_WAIVER' | 'PAYMENT_DEFERRAL' | 'CUSTOM_PLAN',
    reason: string,
    session?: UserSession | null
  ): AdmissionFinanceException {
    if (!reason?.trim()) {
      throw new Error('A detailed reason is required to authorize an admission billing exception.');
    }

    const exception: AdmissionFinanceException = {
      applicationId,
      offerId,
      authorizedByUserId: session?.userId || 'usr_finance_admin',
      authorizedByUserName: session?.fullName || 'Finance Director',
      reason: reason.trim(),
      exceptionType,
      authorizedAt: new Date().toISOString(),
    };

    this.exceptions[applicationId] = exception;
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_finance_admin',
      actorName: session?.fullName || 'Finance Director',
      actorEmail: session?.email || 'finance@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'finance_officer',
      action: 'ADMISSION_FEE_EXCEPTION_AUTHORIZED',
      entityType: 'AdmissionApplication',
      entityId: applicationId,
      entityName: `Offer: ${offerId}`,
      changesSummary: `Authorized admission billing exception: ${exceptionType}. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return exception;
  }

  /**
   * Idempotently create an admission fee invoice for a converted or converting student.
   * If an invoice already exists for this application / student admission fee, return the existing invoice.
   */
  public generateAdmissionInvoice(
    studentId: string,
    application: AdmissionApplication,
    offer: AdmissionOffer,
    policy: AdmissionFeeBillingPolicy,
    session?: UserSession | null
  ): Invoice {
    // Check if an invoice was already generated for this student's admission
    const existingInvoices = invoiceService.getInvoices({ studentId });
    const existingAdmissionInvoice = existingInvoices.find(
      (inv) =>
        inv.notes?.includes(application.applicationNumber) ||
        inv.notes?.includes(offer.offerNumber) ||
        inv.lineItems.some((li) => li.feeTypeName.toLowerCase().includes('admission') || li.feeTypeName.toLowerCase().includes('enrollment'))
    );

    if (existingAdmissionInvoice) {
      return existingAdmissionInvoice;
    }

    const today = new Date().toISOString().split('T')[0];
    const dueDate = new Date(Date.now() + (policy.dueDaysAfterOffer || 14) * 86400000).toISOString().split('T')[0];

    const newInvoice = invoiceService.createAdHocInvoice(
      {
        studentId,
        billingPeriodId: 'bp_2026_q1',
        billingPeriodName: 'Academic Year 2026-27 Enrollment',
        academicYearId: 'ay_2026_27',
        academicYearName: '2026-2027',
        campusId: offer.campusId || 'campus_tgg_main',
        campusName: offer.campusName || 'Main Campus',
        currency: policy.currency || 'PKR',
        issueDate: today,
        dueDate,
        autoIssue: true,
        notes: `Admission & Enrollment Fee for Application #${application.applicationNumber} (Offer #${offer.offerNumber}). Policy: ${policy.name}`,
        paymentInstructions: 'Please pay online via Parent Portal or visit school finance bursary.',
        lineItems: [
          {
            feeTypeId: 'ft_admission_fee',
            feeTypeName: policy.name,
            feeTypeCode: 'ADM-FEE',
            categoryName: 'Admission & Registration',
            description: policy.description,
            unitAmountMinor: policy.amountMinor,
            quantity: 1,
            discountDeductionMinor: 0,
            taxPercentage: 0,
            isTaxable: false,
            frequency: 'one_time',
            displayOrder: 1,
          },
        ],
      },
      session || null
    );

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: offer.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_finance_admin',
      actorName: session?.fullName || 'Finance Lead',
      actorEmail: session?.email || 'finance@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'finance_officer',
      action: 'ADMISSION_INVOICE_GENERATED',
      entityType: 'Invoice',
      entityId: newInvoice.id,
      entityName: newInvoice.invoiceNumber,
      changesSummary: `Generated admission invoice ${newInvoice.invoiceNumber} for Student ${newInvoice.studentName} (${policy.currency} ${(policy.amountMinor / 100).toFixed(2)})`,
      status: 'SUCCESS',
    });

    return newInvoice;
  }

  /**
   * Check financial readiness for conversion.
   */
  public evaluateFinancialEligibility(
    applicationId: string,
    offerId: string,
    invoiceId?: string
  ): {
    satisfied: boolean;
    status: 'PAID' | 'PARTIALLY_PAID' | 'PENDING' | 'EXCEPTION_GRANTED' | 'NOT_REQUIRED';
    details: string;
    invoice?: Invoice;
  } {
    // 1. Check for authorized exception
    const exception = this.getException(applicationId);
    if (exception) {
      return {
        satisfied: true,
        status: 'EXCEPTION_GRANTED',
        details: `Authorized financial exception: ${exception.exceptionType}. Reason: ${exception.reason}`,
      };
    }

    // 2. If no invoice exists yet, return pending status
    if (!invoiceId) {
      return {
        satisfied: true, // In many schools invoice is issued upon or after conversion
        status: 'PENDING',
        details: 'Invoice pending generation upon conversion initiation.',
      };
    }

    const invoice = invoiceService.getInvoiceById(invoiceId);
    if (!invoice) {
      return {
        satisfied: false,
        status: 'PENDING',
        details: `Invoice ID ${invoiceId} not found in finance records.`,
      };
    }

    if (invoice.status === 'paid') {
      return {
        satisfied: true,
        status: 'PAID',
        details: `Invoice ${invoice.invoiceNumber} fully settled (${invoice.currency} ${(invoice.amountPaidMinor / 100).toFixed(2)} paid).`,
        invoice,
      };
    }

    if (invoice.status === 'partially_paid') {
      return {
        satisfied: true,
        status: 'PARTIALLY_PAID',
        details: `Invoice ${invoice.invoiceNumber} partially paid (${invoice.currency} ${(invoice.amountPaidMinor / 100).toFixed(2)} / ${(invoice.netPayableMinor / 100).toFixed(2)}).`,
        invoice,
      };
    }

    return {
      satisfied: false,
      status: 'PENDING',
      details: `Invoice ${invoice.invoiceNumber} outstanding balance: ${invoice.currency} ${(invoice.remainingBalanceMinor / 100).toFixed(2)}.`,
      invoice,
    };
  }
}

export const admissionBillingIntegrationService = AdmissionBillingIntegrationService.getInstance();

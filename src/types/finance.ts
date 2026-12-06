/**
 * The Great Garden School OS - Immutable & Auditable Finance Types
 * Phase 12A - Complete Fee Structure, Fee Types, Billing Rules & Student Fee Plan Engine
 */

export type InvoiceStatus = 'draft' | 'issued' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled' | 'refunded' | 'written_off';
export type PaymentMethod = 'bank_transfer' | 'credit_card' | 'debit_card' | 'cheque' | 'cash' | 'stripe' | 'wire';

export type BillingFrequency =
  | 'one_time'
  | 'monthly'
  | 'quarterly'
  | 'termly'
  | 'semester'
  | 'annual'
  | 'custom_period';

export type FeeStructureStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED';
export type StudentFeePlanStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED' | 'ARCHIVED';
export type ProRataPolicy = 'no_proration' | 'calendar_day' | 'working_day' | 'fixed_50_percent';
export type WithdrawalPolicy = 'no_refund' | 'prorated_by_month' | 'term_lock';

/**
 * ====================================================
 * PHASE 12B - BILLING PERIODS & CANONICAL INVOICING
 * ====================================================
 */

export interface BillingPeriod {
  id: string;
  organizationId: string;
  campusId?: string;
  academicYearId: string;
  academicYearName: string;
  termId?: string;
  termName?: string;
  name: string; // e.g. "Autumn Term 1 (2026)", "September 2026"
  code: string; // e.g. "BP-2026-T1", "BP-2026-M09"
  frequency: BillingFrequency;
  startDate: string;
  endDate: string;
  dueDate: string;
  gracePeriodDays: number;
  status: 'upcoming' | 'active' | 'closed' | 'locked';
  createdAt: string;
}

export interface InvoiceLineItem {
  id: string;
  feeTypeId: string;
  feeTypeName: string;
  feeTypeCode: string;
  categoryName: string;
  description?: string;
  unitAmountMinor: number;
  quantity: number;
  grossAmountMinor: number; // unitAmountMinor * quantity
  discountDeductionMinor: number;
  discountDescription?: string;
  netAmountMinor: number; // grossAmountMinor - discountDeductionMinor
  taxPercentage: number;
  taxAmountMinor: number;
  totalLineMinor: number; // netAmountMinor + taxAmountMinor
  isTaxable: boolean;
  frequency: BillingFrequency;
  displayOrder: number;
}

export interface Invoice {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  billingPeriodId: string;
  billingPeriodName: string;
  billingRunId?: string; // Links to bulk generation run if applicable
  invoiceNumber: string; // e.g. "INV-2026-0001"
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  parentGuardianName?: string;
  parentEmail?: string;
  parentPhone?: string;
  currency: string; // e.g. 'AED', 'PKR', 'USD'
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  gracePeriodEndDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  // Safe integer minor amounts
  grossSubtotalMinor: number;
  totalDiscountsMinor: number;
  totalTaxMinor: number;
  totalLateFinesMinor: number;
  totalDebitNotesMinor: number;
  totalCreditNotesMinor: number;
  totalWriteOffsMinor: number;
  netPayableMinor: number;
  amountPaidMinor: number;
  remainingBalanceMinor: number;
  notes?: string;
  internalRemarks?: string;
  paymentInstructions?: string;
  isAdHoc: boolean;
  cancellationReason?: string;
  cancelledById?: string;
  cancelledByName?: string;
  cancelledAt?: string;
  createdById: string;
  createdByName: string;
  issuedById?: string;
  issuedByName?: string;
  issuedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BillingRun {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  runNumber: string; // e.g. "BR-2026-001"
  name: string;
  academicYearId: string;
  academicYearName: string;
  billingPeriodId: string;
  billingPeriodName: string;
  targetScope: 'all_campus' | 'grade' | 'class' | 'section';
  targetGradeId?: string;
  targetClassId?: string;
  targetClassName?: string;
  targetSectionId?: string;
  frequencyFilter: BillingFrequency[];
  status: 'previewed' | 'generating' | 'completed' | 'cancelled' | 'partially_failed';
  totalEligibleStudents: number;
  invoicesGeneratedCount: number;
  skippedCount: number;
  failedCount: number;
  totalGrossBilledMinor: number;
  totalDiscountsMinor: number;
  totalNetBilledMinor: number;
  currency: string;
  autoIssue: boolean;
  sendNotifications: boolean;
  generationLogs: { timestamp: string; level: 'info' | 'warn' | 'error'; message: string; studentId?: string }[];
  createdById: string;
  createdByName: string;
  createdAt: string;
  completedAt?: string;
}

export interface CreditNote {
  id: string;
  organizationId: string;
  campusId: string;
  creditNoteNumber: string; // "CN-2026-0001"
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  amountMinor: number;
  currency: string;
  reason: string;
  category: 'fee_correction' | 'scholarship_backdate' | 'concession' | 'withdrawal_adjustment' | 'duplicate_billing' | 'other';
  status: 'draft' | 'approved' | 'voided';
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  voidedById?: string;
  voidedByName?: string;
  voidedAt?: string;
  voidReason?: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface DebitNote {
  id: string;
  organizationId: string;
  campusId: string;
  debitNoteNumber: string; // "DN-2026-0001"
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  amountMinor: number;
  currency: string;
  reason: string;
  category: 'underbilled_fee' | 'additional_facility' | 'late_penalty' | 'damage_levy' | 'other';
  status: 'draft' | 'approved' | 'voided';
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface LateFine {
  id: string;
  organizationId: string;
  campusId: string;
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  amountMinor: number;
  currency: string;
  calculationType: 'fixed' | 'per_day' | 'rule_based';
  daysOverdue: number;
  appliedAt: string;
  appliedById: string;
  appliedByName: string;
  status: 'applied' | 'waived';
  waiverReason?: string;
  waivedById?: string;
  waivedByName?: string;
  waivedAt?: string;
}

export interface WriteOff {
  id: string;
  organizationId: string;
  campusId: string;
  writeOffNumber: string; // "WO-2026-0001"
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  amountMinor: number;
  currency: string;
  reason: string;
  category: 'uncollectible' | 'student_departed' | 'compassionate' | 'dispute_settlement' | 'other';
  status: 'pending_approval' | 'approved' | 'rejected';
  requestedById: string;
  requestedByName: string;
  requestedAt: string;
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export interface StudentArSummary {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  totalInvoicedMinor: number;
  totalPaidMinor: number;
  totalOutstandingMinor: number;
  currentMinor: number; // 0-30 days
  days31To60Minor: number;
  days61To90Minor: number;
  daysOver90Minor: number;
  overdueInvoicesCount: number;
  oldestDueDate?: string;
}

export interface AgingBucketSummary {
  bucket: 'current' | '31_60' | '61_90' | 'over_90';
  label: string;
  totalAmountMinor: number;
  invoicesCount: number;
  studentsCount: number;
  percentageOfTotal: number;
}

/**
 * ====================================================
 * PHASE 12C - PAYMENTS, RECEIPTS, ALLOCATIONS & RECONCILIATION
 * ====================================================
 */

export type PaymentStatus =
  | 'draft'
  | 'pending'
  | 'authorized'
  | 'confirmed'
  | 'failed'
  | 'cancelled'
  | 'reversed'
  | 'refunded'
  | 'partially_refunded'
  | 'requires_review';

export type PaymentMethodType =
  | 'cash'
  | 'bank_transfer'
  | 'cheque'
  | 'card'
  | 'online'
  | 'wallet'
  | 'onebill'
  | 'kuickpay'
  | 'other';

export type PaymentChannel =
  | 'bank_transfer'
  | 'cash_desk'
  | 'pos'
  | 'online_gateway'
  | 'mobile_app'
  | 'portal'
  | 'admin_entry';

export type PaymentProvider =
  | 'jazzcash'
  | 'easypaisa'
  | 'payfast'
  | 'onebill'
  | 'kuickpay'
  | 'stripe'
  | 'bank'
  | 'manual'
  | 'dev_provider'
  | 'other';

export type BankTransferVerificationStatus =
  | 'unverified'
  | 'under_review'
  | 'verified'
  | 'rejected';

export type ChequeStatus =
  | 'received'
  | 'deposited'
  | 'cleared'
  | 'bounced'
  | 'cancelled';

export interface PaymentBankDetails {
  bankName: string;
  accountTitle?: string;
  accountNumberMasked?: string;
  depositSlipNumber?: string;
  transferDate?: string;
  supportingDocUrl?: string;
  verificationStatus: BankTransferVerificationStatus;
  verifiedById?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
}

export interface PaymentChequeDetails {
  chequeNumber: string;
  bankName: string;
  chequeDate: string;
  drawerName?: string;
  clearanceStatus: ChequeStatus;
  depositedAt?: string;
  clearedAt?: string;
  bouncedAt?: string;
  bounceReason?: string;
  cancelledAt?: string;
}

export interface Payment {
  id: string;
  organizationId: string;
  campusId: string;
  campusName?: string;
  paymentNumber: string; // e.g. "PAY-2026-000001"
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  payerName: string;
  payerRelationship: 'parent' | 'guardian' | 'student' | 'sponsor' | 'other';
  payerContact?: {
    email?: string;
    phone?: string;
  };
  paymentDate: string; // ISO string
  amountMinor: number;
  currency: string; // 'PKR', 'AED', 'USD'
  method: PaymentMethodType;
  channel: PaymentChannel;
  provider: PaymentProvider;
  providerTransactionId?: string;
  externalReference?: string;
  internalReference?: string;
  status: PaymentStatus;
  allocatedAmountMinor: number;
  unappliedAmountMinor: number;
  refundedAmountMinor: number;
  receiptId?: string;
  receiptNumber?: string;
  bankDetails?: PaymentBankDetails;
  chequeDetails?: PaymentChequeDetails;
  notes?: string;
  idempotencyKey?: string;
  isImmutable: boolean;
  createdById: string;
  createdByName: string;
  createdAt: string;
  finalizedAt?: string;
  updatedAt: string;
}

export interface PaymentAllocation {
  id: string;
  paymentId: string;
  paymentNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  allocatedAmountMinor: number;
  currency: string;
  allocationDate: string;
  status: 'active' | 'reversed' | 'reallocated';
  allocatedById: string;
  allocatedByName: string;
  notes?: string;
  createdAt: string;
}

export interface PaymentIntent {
  id: string; // e.g. "pi_..."
  organizationId: string;
  campusId: string;
  studentId: string;
  invoiceId?: string;
  invoiceNumber?: string;
  amountMinor: number;
  currency: string;
  provider: PaymentProvider;
  payerEmail?: string;
  payerName?: string;
  status: 'pending' | 'authorized' | 'completed' | 'expired' | 'failed' | 'cancelled';
  expiresAt: string;
  clientSecret?: string;
  metadata?: Record<string, string>;
  createdAt: string;
  completedAt?: string;
}

export interface OfficialReceipt {
  id: string;
  organizationId: string;
  campusId: string;
  receiptNumber: string; // "REC-2026-000001"
  paymentId: string;
  paymentNumber: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classSectionName: string;
  payerName: string;
  payerRelationship: string;
  paymentDate: string;
  amountMinor: number;
  currency: string;
  paymentMethod: PaymentMethodType;
  paymentChannel: PaymentChannel;
  reference?: string;
  allocations: {
    invoiceId: string;
    invoiceNumber: string;
    amountMinor: number;
    billingPeriodName?: string;
    invoiceDueDate?: string;
  }[];
  unappliedCreditMinor: number;
  cashierName: string;
  cashierId: string;
  institutionalSnapshot: {
    schoolName: string;
    campusName: string;
    logoUrl?: string;
    address: string;
    phone: string;
    email: string;
    taxId?: string;
  };
  isReprint: boolean;
  reprintCount: number;
  lastReprintedAt?: string;
  lastReprintedByName?: string;
  status: 'valid' | 'reversed' | 'cancelled';
  issuedAt: string;
}

export interface PaymentRefund {
  id: string;
  organizationId: string;
  campusId: string;
  refundNumber: string; // "REF-2026-000001"
  paymentId: string;
  paymentNumber: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  invoiceId?: string;
  invoiceNumber?: string;
  amountMinor: number;
  currency: string;
  reason: string;
  category: 'overpayment_return' | 'withdrawal_refund' | 'duplicate_payment' | 'concession_rebate' | 'other';
  method: 'bank_transfer' | 'cash' | 'cheque' | 'original_method';
  destinationDetails?: {
    bankName?: string;
    accountTitle?: string;
    accountNumber?: string;
    accountNumberMasked?: string;
  };
  status: 'requested' | 'under_review' | 'approved' | 'processing' | 'completed' | 'rejected' | 'cancelled' | 'failed';
  requestedById: string;
  requestedByName: string;
  requestedAt: string;
  requiresDualApproval: boolean;
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  dualApprovedById?: string;
  dualApprovedByName?: string;
  dualApprovedAt?: string;
  rejectionReason?: string;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentReversal {
  id: string;
  organizationId: string;
  campusId: string;
  reversalNumber: string; // "REV-2026-000001"
  paymentId: string;
  paymentNumber: string;
  reversedAmountMinor: number;
  currency: string;
  reason: string;
  category: 'bounced_cheque' | 'incorrect_manual_entry' | 'failed_settlement' | 'administrative_correction';
  authorizedById: string;
  authorizedByName: string;
  reversalDate: string;
  createdAt: string;
}

export interface ReconciliationRecord {
  id: string;
  paymentId: string;
  paymentNumber: string;
  provider: PaymentProvider;
  externalReference: string;
  expectedAmountMinor: number;
  actualSettledMinor: number;
  discrepancyMinor: number;
  settlementDate: string;
  status: 'unmatched' | 'matched' | 'partially_matched' | 'reconciled' | 'disputed' | 'reversed';
  matchedById?: string;
  matchedByName?: string;
  matchedAt?: string;
  disputeReason?: string;
  notes?: string;
}

export interface SettlementBatch {
  id: string;
  organizationId: string;
  campusId: string;
  batchNumber: string; // "SB-2026-001"
  provider: PaymentProvider;
  periodStart: string;
  periodEnd: string;
  totalTransactions: number;
  grossAmountMinor: number;
  feeDeductionsMinor: number;
  netSettledMinor: number;
  currency: string;
  status: 'open' | 'reconciled' | 'disputed' | 'closed';
  createdById: string;
  createdByName: string;
  createdAt: string;
  closedAt?: string;
}

export interface CashCollectionSession {
  id: string;
  organizationId: string;
  campusId: string;
  sessionNumber: string; // "CS-2026-001"
  cashierId: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingFloatMinor: number;
  totalCashCollectedMinor: number;
  expectedClosingMinor: number;
  actualClosingCountMinor?: number;
  cashVarianceMinor?: number;
  status: 'open' | 'closed' | 'reconciled' | 'discrepancy';
  notes?: string;
}

export interface LedgerEntry {
  id: string;
  studentId: string;
  entryDate: string;
  type: 'invoice' | 'credit_note' | 'debit_note' | 'late_fine' | 'payment' | 'refund' | 'write_off' | 'reversal';
  referenceNumber: string;
  description: string;
  debitMinor: number; // Increases receivable (e.g. invoice, debit note, late fine, refund)
  creditMinor: number; // Decreases receivable (e.g. payment, credit note, write-off, reversal of charge)
  runningBalanceMinor: number;
  sourceEntityId: string;
}

export type ProviderOperationalStatus =
  | 'not_configured'
  | 'configured'
  | 'test_mode'
  | 'live_mode'
  | 'disabled'
  | 'error'
  | 'degraded';

export type PaymentProviderCapability =
  | 'intent'
  | 'verify'
  | 'capture'
  | 'refund'
  | 'webhook'
  | 'bill_reference'
  | 'tokenization'
  | 'qr_code';

export interface PaymentProviderHealth {
  status: 'healthy' | 'degraded' | 'down' | 'untested';
  lastCheckedAt?: string;
  lastSuccessfulRequest?: string;
  lastFailedRequest?: string;
  successRatePercent?: number;
  recentErrors?: string[];
  latencyMs?: number;
}

export interface PaymentProviderConfig {
  provider: PaymentProvider;
  name: string;
  enabled: boolean;
  environment: 'sandbox' | 'production';
  supportedCurrencies: string[];
  supportedMethods: PaymentMethodType[];
  configured: boolean;
  status: ProviderOperationalStatus;
  isDevSimulation?: boolean;
  merchantIdMasked?: string;
  apiKeyMasked?: string;
  secretConfigured?: boolean;
  webhookSecretConfigured?: boolean;
  callbackUrl?: string;
  webhookUrl?: string;
  feePolicy: 'school_absorbs' | 'parent_pays' | 'split';
  feePercentage?: number;
  feeFixedMinor?: number;
  health: PaymentProviderHealth;
  capabilities: PaymentProviderCapability[];
}

export interface BankTransferProof {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  invoiceId?: string;
  invoiceNumber?: string;
  amountMinor: number;
  currency: string;
  bankName: string;
  accountNumberMasked: string;
  depositSlipNumber: string;
  transactionDate: string;
  proofDocumentUrl: string;
  proofDocumentName: string;
  proofDocumentSize: number;
  proofDocumentType: string;
  status: 'submitted' | 'under_review' | 'verified' | 'rejected';
  submittedAt: string;
  submittedByParentId: string;
  submittedByParentName: string;
  reviewedById?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  paymentId?: string;
}

export interface FinanceAlert {
  id: string;
  type:
    | 'large_overdue'
    | 'failure_spike'
    | 'provider_degraded'
    | 'reconciliation_discrepancy'
    | 'high_refund_volume'
    | 'cash_variance'
    | 'pending_timeout'
    | 'webhook_error';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  createdAt: string;
  resolved: boolean;
  resolvedAt?: string;
}

export interface ScheduledReport {
  id: string;
  organizationId: string;
  campusId: string;
  title: string;
  category: 'collections' | 'aging' | 'reconciliation' | 'summary' | 'discounts' | 'cashier';
  frequency: 'daily' | 'weekly' | 'monthly';
  format: 'pdf' | 'csv' | 'excel';
  recipients: string[];
  enabled: boolean;
  lastRunAt?: string;
  nextRunAt?: string;
}

export interface ParentPaymentSession {
  sessionId: string;
  parentId: string;
  parentName: string;
  studentIds: string[];
  invoiceIds: string[];
  totalAmountMinor: number;
  currency: string;
  createdAt: string;
  expiresAt: string;
  status: 'active' | 'completed' | 'expired';
}

export interface PaymentProviderEvent {
  id: string;
  provider: PaymentProvider;
  eventId: string;
  receivedAt: string;
  verified: boolean;
  processed: boolean;
  processingError?: string;
  processedAt?: string;
  payloadSummary?: string;
}

/**
 * Fee Categories - Grouping for financial reporting and heads
 */
export interface FeeCategory {
  id: string;
  organizationId: string;
  name: string; // e.g. "Tuition", "Admission", "Academic", "Transport", "Activities", "Facilities", "Miscellaneous"
  code: string; // "TUIT", "ADM", "ACAD", "TRN", "ACT", "FAC", "MISC"
  description: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
}

/**
 * Fee Types - Configurable fee heads
 */
export interface FeeType {
  id: string;
  organizationId: string;
  name: string; // e.g. "Tuition Fee", "Registration Fee", "Examination Fee", "Lab Fee", "Transport Fee"
  code: string; // e.g. "FT-TUIT-01", "FT-EXAM-01"
  description: string;
  categoryId: string;
  categoryName: string;
  isMandatory: boolean;
  isRecurring: boolean;
  defaultBillingFrequency: BillingFrequency;
  isTaxable: boolean;
  taxRatePercentage: number;
  isRefundable: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

/**
 * Fee Structure Line Item
 */
export interface FeeStructureLineItem {
  id: string;
  feeTypeId: string;
  feeTypeName: string;
  feeTypeCode: string;
  categoryName: string;
  amountMinor: number; // Stored in integer minor units (paise/cents)
  frequency: BillingFrequency;
  isMandatory: boolean; // Mandatory vs Optional
  isTaxable: boolean;
  taxRatePercentage: number;
  isRefundable: boolean;
  effectiveFrom?: string;
  effectiveUntil?: string;
  notes?: string;
  displayOrder: number;
}

/**
 * Billing Rules for Fee Structures
 */
export interface BillingRules {
  dueDayOfMonth: number; // e.g. 5 (5th of the month/term)
  gracePeriodDays: number; // e.g. 5 days after due date
  billingCycle: BillingFrequency;
  proRataPolicy: ProRataPolicy;
  withdrawalPolicy: WithdrawalPolicy;
  billingLeadDays: number; // Days before due date invoice is scheduled
}

export type DiscountStackingPolicy =
  | 'allow_all'
  | 'highest_priority_only'
  | 'cap_percentage'
  | 'best_only'
  | 'stack_additive'
  | 'stack_compound';

/**
 * Fee Structure Version History
 */
export interface FeeStructureVersion {
  version: number;
  createdAt: string;
  createdById: string;
  createdByName: string;
  reason: string;
  totalAnnualMandatoryMinor: number;
  lineItemsCount: number;
}

/**
 * Fee Structure - Belongs to organization, campus, academic year, class/level
 */
export interface FeeStructure {
  id: string;
  organizationId: string;
  campusId?: string; // Optional: all campuses if empty, or specific campus
  campusName?: string;
  academicYearId: string;
  academicYearName: string;
  termId?: string;
  termName?: string;
  name: string; // e.g. "Senior Secondary Grade 10 - Academic Year 2026-27"
  code: string; // e.g. "FS-G10-2026-01"
  description?: string;
  applicableLevel: 'all' | 'grade' | 'class' | 'section';
  gradeId?: string;
  gradeName?: string;
  gradeLevel?: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  currency: string; // e.g. "PKR", "AED", "USD"
  billingCycle: BillingFrequency;
  billingRules: BillingRules;
  lineItems: FeeStructureLineItem[];
  status: FeeStructureStatus;
  version: number;
  previousVersionId?: string;
  versionReason?: string;
  versionHistory: FeeStructureVersion[];
  isLocked: boolean; // Locked after official activation / student fee plans linked
  effectiveFrom: string;
  effectiveUntil: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Discount Policy Definition
 */
export type DiscountType = 'fixed_amount' | 'percentage' | 'full_waiver';

export interface DiscountPolicy {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string; // e.g. "Early Bird Enrollment", "Staff Ward Discount"
  code: string; // e.g. "DISC-EARLY-10"
  description?: string;
  discountType: DiscountType;
  value: number; // e.g. 10 (for 10%) or 500000 (for 5,000 minor units)
  appliesTo: 'all_fees' | 'specific_fee_types';
  feeTypeIds: string[];
  priority: number; // Stacking priority (1 = highest)
  canStack: boolean;
  stackingGroup?: string;
  status: 'active' | 'inactive';
  validFrom: string;
  validUntil: string;
  createdAt: string;
}

/**
 * Scholarship Foundation
 */
export type ScholarshipType = 'percentage' | 'fixed_amount' | 'full_waiver' | 'custom';

export interface Scholarship {
  id: string;
  organizationId: string;
  name: string; // e.g. "Founders Academic Merit Scholarship", "Need-Based Aid"
  code: string; // "SCH-MERIT-50"
  description: string;
  type: ScholarshipType;
  value: number; // e.g. 50 (50% tuition)
  applicableFeeTypeIds: string[]; // e.g. Tuition fee head only
  eligibilityCriteria: string;
  requiresApproval: boolean;
  status: 'active' | 'inactive';
  validFrom: string;
  validUntil: string;
  createdAt: string;
}

export interface ScholarshipAssignment {
  id: string;
  scholarshipId: string;
  scholarshipName: string;
  scholarshipCode: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  academicYearId: string;
  termId?: string;
  value: number;
  type: ScholarshipType;
  status: 'pending' | 'approved' | 'rejected' | 'revoked';
  justification: string;
  notes?: string;
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  rejectionReason?: string;
  assignedAt: string;
}

/**
 * Fee Waiver Foundation
 */
export interface FeeWaiver {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  feeTypeId: string;
  feeTypeName: string;
  waiverType: 'percentage' | 'fixed_amount' | 'full';
  value: number; // percentage or minor units
  duration: 'one_time' | 'term' | 'academic_year';
  academicYearId?: string;
  reason: string;
  requestedById: string;
  requestedByName: string;
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  approvalNotes?: string;
  createdAt: string;
}

/**
 * Sibling Discount Tier Definition
 */
export interface SiblingDiscountTier {
  childOrder: number; // 1 = Eldest, 2 = Second child, 3 = Third child+
  discountPercentage: number; // e.g. 0% for 1st child, 10% for 2nd, 20% for 3rd
  description: string;
}

export interface SiblingDiscountPolicy {
  id: string;
  organizationId: string;
  name: string;
  isEnabled: boolean;
  verificationMethod: 'verified_guardian_link'; // strictly checks guardian links, not simple surname matching
  tiers: SiblingDiscountTier[];
  applicableFeeTypeIds: string[]; // typically Tuition
  applyToYoungestFirst: boolean;
  status: 'active' | 'inactive';
}

/**
 * Late Fee Rule Foundation
 */
export interface LateFeeRule {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string; // e.g. "Standard Late Charge"
  code: string;
  chargeType: 'fixed_amount' | 'percentage';
  value: number; // e.g. 50000 (500 minor units) or 2 (2%)
  frequency: 'one_time' | 'daily' | 'weekly';
  gracePeriodDays: number;
  maximumCapMinor?: number; // e.g. 200000 (max 2,000 minor units)
  appliesToFeeTypeIds: string[];
  isActive: boolean;
  createdAt: string;
}

/**
 * Student Fee Plan Line Item (Derived from Fee Structure with opt-in status)
 */
export interface StudentFeePlanLineItem {
  lineItemId: string;
  feeTypeId: string;
  feeTypeName: string;
  feeTypeCode: string;
  categoryName: string;
  amountMinor: number;
  frequency: BillingFrequency;
  isMandatory: boolean;
  isOptedIn: boolean; // Mandatory is always true; optional can be toggled
  isTaxable: boolean;
  taxRatePercentage: number;
  displayOrder: number;
}

/**
 * Student Fee Plan Adjustment (Scholarship, Sibling, Waiver, Custom)
 */
export interface StudentFeePlanAdjustment {
  id: string;
  type: 'sibling_discount' | 'scholarship' | 'fee_waiver' | 'custom_discount' | 'optional_addon';
  name: string;
  sourceId: string;
  feeTypeId?: string;
  feeTypeName?: string;
  amountMinor: number; // Deduction or addition in minor units
  percentage?: number;
  isDeduction: boolean; // true = reduces fee; false = extra charge
  reason?: string;
  approvedBy?: string;
  approvedAt?: string;
}

/**
 * Student Fee Plan - Assigned fee configuration per student per academic year
 */
export interface StudentFeePlan {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  academicYearId: string;
  academicYearName: string;
  termId?: string;
  termName?: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  enrollmentId?: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  feeStructureId: string;
  feeStructureName: string;
  feeStructureVersion: number;
  currency: string;
  lineItems: StudentFeePlanLineItem[];
  adjustments: StudentFeePlanAdjustment[];
  baseMandatoryTotalMinor: number;
  optionalAddonsTotalMinor: number;
  totalAdjustmentsDeductionMinor: number;
  netPlannedTotalMinor: number;
  status: StudentFeePlanStatus;
  notes?: string;
  assignedById: string;
  assignedByName: string;
  assignedAt: string;
  effectiveFrom: string;
  effectiveUntil: string;
  updatedAt: string;
}

/**
 * Calculation Breakdown for Fee Plan Preview
 */
export interface FeePlanPreviewResult {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  feeStructureName: string;
  currency: string;
  baseLines: {
    feeTypeId: string;
    feeTypeName: string;
    amountMinor: number;
    frequency: BillingFrequency;
    isMandatory: boolean;
    isSelected: boolean;
  }[];
  breakdown: {
    baseMandatoryMinor: number;
    optionalSelectedMinor: number;
    subtotalBaseMinor: number;
    siblingDiscountMinor: number;
    siblingDetails?: {
      siblingCount: number;
      birthOrder: number;
      discountPercentage: number;
      siblings: { id: string; name: string; admissionNumber: string; className: string }[];
    };
    scholarshipDiscountMinor: number;
    scholarshipDetails?: {
      name: string;
      code: string;
      percentage?: number;
      amountMinor: number;
    };
    waiverDiscountMinor: number;
    waiverDetails?: {
      feeTypeName: string;
      reason: string;
      amountMinor: number;
    };
    totalDeductionsMinor: number;
    finalPlannedAnnualMinor: number;
    finalPlannedTermlyMinor: number;
    finalPlannedMonthlyMinor: number;
  };
}

/**
 * Finance Settings
 */
export interface FinanceSettings {
  organizationId: string;
  defaultCurrency: string; // 'PKR', 'AED', 'USD'
  baseCurrency?: string;
  currencySymbol?: string;
  allowedCurrencies: string[];
  discountStackingPolicy: DiscountStackingPolicy;
  maxTotalDiscountPercentage: number; // e.g. 75%
  requireWaiverApproval: boolean;
  requireScholarshipApproval: boolean;
  roundingMode: 'half_up' | 'floor' | 'ceiling';
  academicYearId: string;
  lateFeeGracePeriodDays?: number;
  lateFeeDailyRateMinor?: number;
  requireDualApprovalForWaivers?: boolean;
  waiverApprovalThresholdMinor?: number;
  requireDualApprovalForScholarships?: boolean;
  // Phase 12C Payment Configuration
  enabledPaymentMethods?: PaymentMethodType[];
  defaultPaymentMethod?: PaymentMethodType;
  receiptNumberPrefix?: string;
  paymentNumberPrefix?: string;
  requireRefundApproval?: boolean;
  refundDualApprovalThresholdMinor?: number;
  requireReconciliation?: boolean;
  overpaymentBehavior?: 'keep_unapplied' | 'auto_allocate_oldest' | 'reject';
  paymentToleranceMinor?: number;
  autoAllocateOnPayment?: boolean;
  updatedAt: string;
  updatedById: string;
}

// ----------------------------------------------------
// Existing Seed / Legacy Model Compatibility
// ----------------------------------------------------
export interface FeeHead {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  description: string;
  isRecurring: boolean;
  frequency: 'one_time' | 'monthly' | 'termly' | 'annual';
  taxPercentage: number;
}

export interface FeeInvoiceItem {
  id: string;
  feeHeadId: string;
  feeHeadName: string;
  amount: number;
  discountAmount: number;
  discountReason?: string;
  netAmount: number;
}

export interface FeeInvoice {
  id: string;
  organizationId: string;
  campusId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  studentAdmissionNo: string;
  gradeName: string;
  sectionName: string;
  academicYearId: string;
  termId?: string;
  issueDate: string;
  dueDate: string;
  items: FeeInvoiceItem[];
  subtotalAmount: number;
  totalDiscount: number;
  totalTax: number;
  totalPayable: number;
  totalPaid: number;
  remainingBalance: number;
  status: InvoiceStatus;
  notes?: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeePayment {
  id: string;
  organizationId: string;
  campusId: string;
  receiptNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  amountPaid: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  transactionReference: string;
  recordedById: string;
  recordedByName: string;
  notes?: string;
  isImmutable: boolean;
  refundStatus?: 'none' | 'partial_refund' | 'fully_refunded';
  refundAmount?: number;
  createdAt: string;
}

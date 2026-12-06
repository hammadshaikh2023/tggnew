/**
 * The Great Garden School OS - Library Management Types (Phase 14A)
 * Complete Library Foundation: Multi-Campus Branches, Catalog, Editions, Authors,
 * Publishers, Categories, Series, Physical Copies, Accessioning, Barcoding,
 * Locations, Acquisition Foundation, Members, Member Cards, and Data Quality.
 */

export type LibraryBranchStatus = 'ACTIVE' | 'INACTIVE' | 'TEMPORARILY_CLOSED' | 'ARCHIVED';

export interface LibraryBranch {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  name: string;
  code: string;
  description?: string;
  location: string;
  buildingName?: string;
  roomNumber?: string;
  headLibrarianName?: string;
  contactEmail: string;
  contactPhone: string;
  openingHours: string;
  status: LibraryBranchStatus;
  createdAt: string;
  updatedAt: string;
}

export type BookFormat =
  | 'HARDCOVER'
  | 'PAPERBACK'
  | 'TEXTBOOK'
  | 'REFERENCE'
  | 'WORKBOOK'
  | 'MAGAZINE'
  | 'JOURNAL'
  | 'OTHER';

export type BookStatus =
  | 'DRAFT'
  | 'CATALOGED'
  | 'ACTIVE'
  | 'RESTRICTED'
  | 'ARCHIVED';

export interface LibraryAuthor {
  id: string;
  organizationId: string;
  name: string;
  displayName: string;
  biography?: string;
  country?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface LibraryPublisher {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  country?: string;
  website?: string;
  contact?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface LibraryCategory {
  id: string;
  organizationId: string;
  parentCategoryId?: string | null;
  name: string;
  code: string;
  description?: string;
  displayOrder: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface LibrarySeries {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  description?: string;
  publisherId?: string;
  publisherName?: string;
  totalExpectedVolumes?: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface LibraryBook {
  id: string;
  organizationId: string;
  title: string;
  subtitle?: string;
  normalizedTitle: string;
  isbn10?: string;
  isbn13?: string;
  language: string;
  edition?: string;
  publicationYear?: number;
  publisherId?: string;
  publisherName?: string;
  authorIds: string[];
  authorNames: string[];
  primaryAuthorName: string;
  seriesId?: string;
  seriesName?: string;
  volumeNumber?: string;
  description?: string;
  coverImageUrl?: string;
  pages?: number;
  format: BookFormat;
  readingLevel?: string;
  curriculumRelevance?: string;
  callNumber?: string;
  deweyDecimal?: string;
  pageCount?: number;
  subjectId?: string;
  subjectName?: string;
  categoryId: string;
  categoryName: string;
  tags: string[];
  targetGradeLevels?: string[];
  status: BookStatus;
  isReferenceOnly: boolean;
  possibleDuplicateOfId?: string;
  createdAt: string;
  updatedAt: string;
  createdById: string;
  createdByName: string;
}

export type CopyStatus =
  | 'AVAILABLE'
  | 'PROCESSING'
  | 'DAMAGED'
  | 'UNDER_REPAIR'
  | 'LOST'
  | 'MISSING'
  | 'WITHDRAWN'
  | 'ARCHIVED'
  | 'ISSUED'
  | 'RESERVED';

export type CopyCondition =
  | 'NEW'
  | 'EXCELLENT'
  | 'GOOD'
  | 'FAIR'
  | 'POOR'
  | 'DAMAGED'
  | 'UNUSABLE';

export type AcquisitionSource =
  | 'PURCHASED'
  | 'DONATED'
  | 'TRANSFERRED'
  | 'GRANT'
  | 'OTHER';

export interface LibraryLocation {
  id: string;
  organizationId: string;
  branchId: string;
  branchName: string;
  section: string;
  rack: string;
  shelf: string;
  position?: string;
  code: string;
  capacity?: number;
  displayOrder: number;
  status: 'ACTIVE' | 'INACTIVE';
  notes?: string;
}

export interface CopyConditionHistoryEntry {
  id: string;
  copyId: string;
  previousCondition: CopyCondition;
  newCondition: CopyCondition;
  previousStatus: CopyStatus;
  newStatus: CopyStatus;
  changedBy: string;
  changedAt: string;
  reason: string;
  notes?: string;
}

export interface CopyLocationHistoryEntry {
  id: string;
  copyId: string;
  oldLocationSummary?: string;
  newLocationSummary: string;
  changedBy: string;
  changedAt: string;
  reason?: string;
}

export interface LibraryCopy {
  id: string;
  organizationId: string;
  bookId: string;
  bookTitle: string;
  branchId: string;
  branchName: string;
  locationId?: string;
  locationCode?: string;
  locationSummary?: string;
  accessionNumber: string;
  barcode: string;
  rfidTag?: string;
  acquisitionSource: AcquisitionSource;
  acquisitionDate: string;
  donorName?: string;
  supplierReference?: string;
  invoiceReference?: string;
  purchasePriceMinor?: number;
  currency: string;
  condition: CopyCondition;
  status: CopyStatus;
  isReferenceOnly: boolean;
  notes?: string;
  receivedDate: string;
  receivedBy: string;
  conditionHistory?: CopyConditionHistoryEntry[];
  locationHistory?: CopyLocationHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export type TransferStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'IN_TRANSIT'
  | 'RECEIVED'
  | 'CANCELLED';

export interface LibraryTransfer {
  id: string;
  organizationId: string;
  copyId: string;
  bookTitle: string;
  accessionNumber: string;
  fromBranchId: string;
  fromBranchName: string;
  toBranchId: string;
  toBranchName: string;
  status: TransferStatus;
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  receivedBy?: string;
  receivedAt?: string;
  reason: string;
  notes?: string;
}

export type MemberType = 'STUDENT' | 'TEACHER' | 'STAFF' | 'ADMIN';

export type MembershipStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'ARCHIVED';

export type ExpiryType = 'ACADEMIC_YEAR' | 'FIXED_DATE' | 'CUSTOM_DURATION';

export interface LibraryMember {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  branchId: string;
  branchName: string;
  memberType: MemberType;
  memberNumber: string;
  userId?: string;
  studentId?: string;
  teacherId?: string;
  staffId?: string;
  fullName: string;
  email?: string;
  admissionNumberOrEmpCode?: string;
  gradeOrDepartment?: string;
  status: MembershipStatus;
  statusReason?: string;
  validFrom: string;
  validUntil: string;
  expiryType: ExpiryType;
  cardBarcode: string;
  cardQrPayload: string;
  cardIssuedDate?: string;
  maxLoansOverride?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryMembershipRule {
  id: string;
  organizationId: string;
  memberType: MemberType;
  name: string;
  maxActiveLoans: number;
  loanPeriodDays: number;
  maxRenewalsAllowed: number;
  maxReservationsAllowed: number;
  gracePeriodDays: number;
  fineRateMinor: number;
  maxFineCapMinor: number;
  canBorrowReference?: boolean;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface LibrarySettings {
  id: string;
  organizationId: string;
  defaultBorrowingPeriodDays: number;
  maxActiveLoansPerStudent: number;
  maxActiveLoansPerTeacher: number;
  maxActiveLoansPerStaff: number;
  reservationPolicyDays: number;
  lostBookPolicyReplacementMultiplier: number;
  damagedBookPolicyThresholdMinor: number;
  defaultMembershipDurationMonths: number;
  memberNumberPrefixStudent: string;
  memberNumberPrefixTeacher: string;
  memberNumberPrefixStaff: string;
  barcodePrefix: string;
  accessionNumberPrefix: string;
  catalogVisibility: 'ALL_CAMPUSES' | 'OWN_CAMPUS_ONLY';
  allowCrossCampusSearch: boolean;
  allowCrossCampusReservations: boolean;
  finePolicyGracePeriodDays: number;
  fineDailyRateMinor: number;
  fineMaxCapMinor: number;
  accessionPrefix?: string;
  memberCardPrefix?: string;
  barcodeFormat?: 'CODE128' | 'CODE39' | 'EAN13';
  enableInterBranchLoans?: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface LibraryAcquisition {
  id: string;
  organizationId: string;
  branchId: string;
  bookId: string;
  bookTitle: string;
  source: AcquisitionSource;
  date: string;
  supplierOrDonorRef: string;
  quantity: number;
  unitCostMinor?: number;
  currency: string;
  invoiceReference?: string;
  notes?: string;
  receivedBy: string;
}

export interface LibraryDataQualityIssue {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  category: 'CATALOG' | 'COPY' | 'MEMBER' | 'LOCATION' | 'BRANCH';
  entityType: 'BOOK' | 'COPY' | 'MEMBER' | 'LOCATION';
  entityId: string;
  entityLabel: string;
  issueCode: string;
  message: string;
  remediationHint: string;
}

export interface LibraryInventorySummary {
  totalTitles: number;
  totalCopies: number;
  availableCopies: number;
  issuedCopies: number;
  damagedCopies: number;
  lostCopies: number;
  underRepairCopies: number;
  withdrawnCopies: number;
  processingCopies: number;
  totalMembers: number;
  activeMembers: number;
  suspendedMembers: number;
  expiredMembers: number;
  uncataloguedOrMissingLocationCount: number;
  dataQualityIssuesCount: number;
}

// ==========================================
// PHASE 14B: CIRCULATION & LOAN ENGINE TYPES
// ==========================================

export type LoanStatus =
  | 'ACTIVE'
  | 'RETURNED'
  | 'OVERDUE'
  | 'LOST'
  | 'CANCELLED'
  | 'RECALLED'
  | 'CLOSED';

export interface LibraryLoanItem {
  id: string;
  loanId: string;
  copyId: string;
  accessionNumber: string;
  barcode: string;
  bookId: string;
  bookTitle: string;
  primaryAuthorName?: string;
  issueCondition: CopyCondition;
  returnCondition?: CopyCondition;
  conditionNotes?: string;
  status: 'ACTIVE' | 'RETURNED' | 'OVERDUE' | 'LOST' | 'RECALLED';
  returnedAt?: string;
  returnedBy?: string;
  fineAssessedMinor?: number;
}

export interface LibraryLoan {
  id: string;
  loanNumber: string; // e.g. LN-2026-0001
  organizationId: string;
  campusId: string;
  campusName: string;
  branchId: string;
  branchName: string;
  memberId: string;
  memberNumber: string;
  memberName: string;
  memberType: MemberType;
  admissionNumberOrEmpCode?: string;
  gradeOrDepartment?: string;
  items: LibraryLoanItem[];
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  originalDueDate: string; // YYYY-MM-DD
  returnDate?: string; // YYYY-MM-DD
  status: LoanStatus;
  issuedById: string;
  issuedByName: string;
  returnedById?: string;
  returnedByName?: string;
  renewalCount: number;
  maxRenewalsAllowed: number;
  recallDate?: string;
  recallDueBy?: string;
  recallReason?: string;
  notes?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryRenewal {
  id: string;
  loanId: string;
  loanItemId?: string;
  memberId: string;
  previousDueDate: string;
  newDueDate: string;
  requestedAt: string;
  requestedBy: string;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  reason?: string;
  rejectionReason?: string;
}

export type ReservationStatus =
  | 'REQUESTED'
  | 'QUEUED'
  | 'AVAILABLE'
  | 'FULFILLED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REJECTED';

export interface LibraryReservation {
  id: string;
  reservationNumber: string; // e.g. RSV-2026-0001
  organizationId: string;
  campusId: string;
  branchId: string;
  branchName: string;
  memberId: string;
  memberNumber: string;
  memberName: string;
  memberType: MemberType;
  bookId: string;
  bookTitle: string;
  primaryAuthorName?: string;
  queuePosition: number;
  status: ReservationStatus;
  requestedAt: string;
  allocatedCopyId?: string;
  allocatedAccessionNumber?: string;
  availableAt?: string;
  holdExpiresAt?: string; // YYYY-MM-DD
  fulfilledAt?: string;
  fulfilledLoanId?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  notes?: string;
  priority?: number;
}

export type FineType =
  | 'OVERDUE'
  | 'LOST'
  | 'DAMAGED'
  | 'REPLACEMENT'
  | 'ADMINISTRATIVE';

export type FineStatus =
  | 'ASSESSED'
  | 'WAIVED'
  | 'PAID'
  | 'PARTIALLY_PAID'
  | 'CANCELLED'
  | 'WRITTEN_OFF'
  | 'DISPUTED';

export interface LibraryFine {
  id: string;
  fineNumber: string; // e.g. FN-2026-0001
  organizationId: string;
  campusId: string;
  branchId: string;
  branchName: string;
  loanId?: string;
  loanNumber?: string;
  copyId?: string;
  accessionNumber?: string;
  bookId?: string;
  bookTitle?: string;
  memberId: string;
  memberNumber: string;
  memberName: string;
  memberType: MemberType;
  studentId?: string;
  type: FineType;
  amountMinor: number;
  currency: string;
  daysOverdue?: number;
  assessedAt: string;
  assessedBy: string;
  reason: string;
  status: FineStatus;
  waivedAmountMinor: number;
  paidAmountMinor: number;
  outstandingAmountMinor: number;
  capReached: boolean;
  financeInvoiceId?: string;
  financeReceiptId?: string;
  disputeReason?: string;
  disputeStatus?: 'NONE' | 'PENDING_REVIEW' | 'CONFIRMED' | 'REJECTED';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryFineWaiver {
  id: string;
  fineId: string;
  fineNumber: string;
  memberId: string;
  memberName: string;
  requestedAmountMinor: number;
  approvedAmountMinor?: number;
  reason: string;
  requestedById: string;
  requestedByName: string;
  requestedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedById?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

export interface LibraryFineDispute {
  id: string;
  fineId: string;
  memberId: string;
  memberName: string;
  reason: string;
  status: 'DISPUTED' | 'UNDER_REVIEW' | 'CONFIRMED' | 'WAIVED' | 'CANCELLED';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  resolutionNotes?: string;
}

export type ClearanceStatus =
  | 'PENDING'
  | 'CLEARED'
  | 'REQUIRES_ACTION'
  | 'OVERRIDDEN';

export interface LibraryClearance {
  id: string;
  clearanceNumber: string; // e.g. CLR-2026-0001
  organizationId: string;
  memberId: string;
  memberNumber: string;
  memberName: string;
  memberType: MemberType;
  studentAdmissionNumber?: string;
  employeeCode?: string;
  academicYear?: string;
  activeLoansCount: number;
  overdueLoansCount: number;
  outstandingFinesMinor: number;
  lostBooksCount: number;
  damagedBooksCount: number;
  status: ClearanceStatus;
  clearedAt?: string;
  clearedById?: string;
  clearedByName?: string;
  overrideReason?: string;
  notes?: string;
  createdAt: string;
}

export type CirculationEventType =
  | 'ISSUED'
  | 'RETURNED'
  | 'RENEWED'
  | 'RENEWAL_REQUESTED'
  | 'RENEWAL_APPROVED'
  | 'RENEWAL_REJECTED'
  | 'RESERVED'
  | 'RESERVATION_CANCELLED'
  | 'RESERVATION_FULFILLED'
  | 'RESERVATION_AVAILABLE'
  | 'RECALLED'
  | 'MARKED_OVERDUE'
  | 'MARKED_LOST'
  | 'MARKED_DAMAGED'
  | 'FINE_ASSESSED'
  | 'FINE_WAIVED'
  | 'FINE_DISPUTED'
  | 'FINE_RESOLVED'
  | 'CLEARANCE_ISSUED'
  | 'CLEARANCE_CLEARED';

export interface LibraryCirculationEvent {
  id: string;
  organizationId: string;
  branchId: string;
  eventType: CirculationEventType;
  loanId?: string;
  copyId?: string;
  accessionNumber?: string;
  bookTitle?: string;
  memberId: string;
  memberName: string;
  actorId: string;
  actorName: string;
  timestamp: string;
  details: string;
  reason?: string;
}

export interface CirculationDashboardMetrics {
  activeLoans: number;
  dueToday: number;
  dueTomorrow: number;
  overdueLoans: number;
  reservationsWaiting: number;
  booksReturnedToday: number;
  booksIssuedToday: number;
  lostCopies: number;
  damagedReturns: number;
  outstandingFinesMinor: number;
}

export * from './digitalLibrary';
export * from './libraryAudit';

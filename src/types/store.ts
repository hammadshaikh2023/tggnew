/**
 * The Great Garden School OS - Phase 21B
 * School Store, Uniform Shop, Bookshop, Stationery & Student Supplies Types
 * Multi-tenant, campus-isolated enterprise retail and fulfillment data models.
 */

export const DEFAULT_ORG_ID = 'org_the_great_garden';
export const DEFAULT_CAMPUS_ID = 'campus_main';

// ============================================================================
// 1. OUTLETS
// ============================================================================

export type OutletType =
  | 'UNIFORM_SHOP'
  | 'BOOKSHOP'
  | 'STATIONERY_COUNTER'
  | 'GENERAL_STORE'
  | 'ONLINE_FULFILLMENT';

export type OutletStatus = 'DRAFT' | 'ACTIVE' | 'TEMPORARILY_CLOSED' | 'INACTIVE';

export interface CollectionWindow {
  id: string;
  dayOfWeek: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  label: string; // e.g. "Morning Drop-off (07:30 - 08:30)"
  maxCapacityPerWindow: number;
}

export interface SchoolStoreOutlet {
  id: string;
  outletNumber: string; // TGG-STR-OUT-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletCode: string;
  name: string;
  outletType: OutletType;
  locationReference: string;
  operatingHours: string;
  collectionWindows: CollectionWindow[];
  currency: string;
  status: OutletStatus;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 2. PRODUCT CATALOG & TYPES
// ============================================================================

export type ProductType =
  | 'UNIFORM'
  | 'TEXTBOOK'
  | 'WORKBOOK'
  | 'STATIONERY'
  | 'SCHOOL_BAG'
  | 'SHOES'
  | 'SPORTSWEAR'
  | 'ACCESSORY'
  | 'EDUCATIONAL_SUPPLY'
  | 'SCHOOL_MERCHANDISE'
  | 'OTHER';

export type PublicationState = 'DRAFT' | 'REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export type ProductStatus = 'ACTIVE' | 'DISCONTINUED' | 'SUSPENDED';

export interface UniformSpecifications {
  uniformType: 'DAILY' | 'SUMMER' | 'WINTER' | 'SPORTS' | 'FORMAL' | 'EVENT';
  genderCategory: 'UNISEX' | 'BOYS' | 'GIRLS';
  gradeLevels: string[];
  fabricComposition: string;
  fabricCareInstructions: string;
  sizeChartId?: string;
  embroideryDetails?: string;
}

export interface TextbookSpecifications {
  isbn10?: string;
  isbn13?: string;
  title: string;
  author: string;
  publisher: string;
  edition: string;
  language: string;
  gradeLevel: string;
  subjectId?: string;
  subjectName?: string;
  curriculumReference?: string;
  academicYearId?: string;
}

export interface StationerySpecifications {
  specifications: string;
  approvedCalculatorModel?: string;
  packSize: number;
  packagingUnit: string;
}

export interface SchoolStoreProduct {
  id: string;
  productNumber: string; // TGG-STR-PRD-YYYY-NNNNNN
  organizationId: string;
  campusApplicability: string[]; // empty or ['all'] means all campuses
  productCode: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  images: string[];
  productType: ProductType;
  publicationState: PublicationState;
  status: ProductStatus;
  uniformDetails?: UniformSpecifications;
  bookDetails?: TextbookSpecifications;
  stationeryDetails?: StationerySpecifications;
  approvedForAdmissionsPack?: boolean;
  isEmployeeEligible?: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  approvedBy?: string;
}

// ============================================================================
// 3. PRODUCT VARIANTS & INVENTORY LINKAGE
// ============================================================================

export type VariantStatus = 'ACTIVE' | 'DISCONTINUED' | 'INACTIVE';

export interface SchoolStoreProductVariant {
  id: string;
  productId: string;
  organizationId: string;
  sku: string; // Must be unique per organization
  barcode: string; // EAN-13 or Code-128 barcode reference
  variantName: string; // e.g. "Size 32 - Navy Blue"
  size?: string;
  color?: string;
  style?: string;
  edition?: string;
  academicYearId?: string;
  unitOfMeasure: string;
  canonicalInventoryId: string; // MUST link to canonical InventoryItem
  status: VariantStatus;
  standardPriceMinor: number; // Integer minor units (e.g. cents/paise)
  studentPriceMinor?: number;
  staffPriceMinor?: number;
  campusSpecificPriceMinor?: Record<string, number>;
  reorderPoint?: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 4. UNIFORM SIZE CHARTS
// ============================================================================

export interface SizeChartRow {
  sizeLabel: string; // e.g. "Size 28", "Size 30", "S", "M"
  chest?: number;
  waist?: number;
  hips?: number;
  length?: number;
  heightMin?: number;
  heightMax?: number;
  ageGuide?: string;
}

export interface UniformSizeChart {
  id: string;
  organizationId: string;
  name: string;
  uniformType: string;
  version: number;
  unit: 'CM' | 'INCHES';
  gender: 'UNISEX' | 'BOYS' | 'GIRLS';
  sizeRows: SizeChartRow[];
  measurementGuideNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentSavedSizePreference {
  id: string;
  studentId: string;
  parentId: string;
  organizationId: string;
  category: 'SHIRT' | 'TROUSERS' | 'SKIRT' | 'SHOES' | 'SPORTSWEAR' | 'OTHER';
  size: string;
  updatedAt: string;
}

// ============================================================================
// 5. ACADEMIC SUPPLY BUNDLES
// ============================================================================

export type BundleType = 'REQUIRED' | 'RECOMMENDED' | 'OPTIONAL';

export interface BundleItem {
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  sku: string;
  quantity: number;
  isOptionalInBundle: boolean;
  unitPriceSnapshotMinor: number;
}

export interface SchoolStoreBundle {
  id: string;
  bundleNumber: string; // TGG-STR-BND-YYYY-NNNNNN
  organizationId: string;
  campusId?: string;
  name: string;
  description: string;
  gradeLevel: string;
  academicYearId: string;
  term?: string;
  bundleType: BundleType;
  version: number;
  publicationState: PublicationState;
  items: BundleItem[];
  bundlePriceMinor: number; // Combined or discounted bundle total in minor units
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

// ============================================================================
// 6. ORDERS & FULFILLMENT
// ============================================================================

export type OrderSource =
  | 'PARENT_PORTAL'
  | 'STUDENT_PORTAL'
  | 'STAFF_PORTAL'
  | 'COUNTER_POS'
  | 'ADMIN_CONSOLE';

export type CustomerType = 'PARENT' | 'STUDENT' | 'STAFF' | 'GUEST';

export type StoreOrderStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'AWAITING_PAYMENT'
  | 'CONFIRMED'
  | 'PICKING'
  | 'PACKED'
  | 'READY_FOR_COLLECTION'
  | 'COLLECTED'
  | 'CANCEL_REQUESTED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'PARTIALLY_RETURNED'
  | 'RETURNED'
  | 'CLOSED';

export type StorePaymentStatus =
  | 'PENDING'
  | 'AUTHORIZED'
  | 'PAID'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'VOID';

export interface StoreOrderLineItem {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  canonicalInventoryId: string;
  quantity: number;
  pickedQuantity: number;
  packedQuantity: number;
  collectedQuantity: number;
  unitPriceMinor: number; // Exact historical price snapshot
  discountMinor: number;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
}

export interface SchoolStoreOrder {
  id: string;
  orderNumber: string; // TGG-STR-ORD-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletId: string;
  orderSource: OrderSource;
  customerId: string;
  customerName: string;
  customerType: CustomerType;
  beneficiaryStudentId?: string;
  beneficiaryStudentName?: string;
  gradeLevel?: string;
  items: StoreOrderLineItem[];
  subtotalMinor: number;
  discountTotalMinor: number;
  taxTotalMinor: number;
  totalMinor: number;
  currency: string;
  orderStatus: StoreOrderStatus;
  paymentStatus: StorePaymentStatus;
  paymentMethod?: string;
  financeInvoiceId?: string;
  financeReceiptId?: string;
  collectionWindow?: {
    date: string;
    windowLabel: string;
  };
  verificationToken: string; // Non-guessable opaque token (e.g. TK-492817)
  idempotencyKey?: string;
  notes?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  collectedAt?: string;
}

// ============================================================================
// 7. PICKING, PACKING & COLLECTION FULFILLMENT TASKS
// ============================================================================

export type FulfillmentTaskStatus =
  | 'OPEN'
  | 'PICKING'
  | 'PICKED'
  | 'PACKING'
  | 'PACKED'
  | 'EXCEPTION'
  | 'COMPLETED'
  | 'CANCELLED';

export interface StoreFulfillmentShortage {
  variantId: string;
  missingQuantity: number;
  note: string;
  procurementRequisitionId?: string;
}

export interface StoreFulfillmentTask {
  id: string;
  taskNumber: string; // TGG-STR-FUL-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  orderId: string;
  orderNumber: string;
  status: FulfillmentTaskStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  shortages: StoreFulfillmentShortage[];
  pickedAt?: string;
  packedAt?: string;
  collectedAt?: string;
  collectionVerifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 8. RETURNS, EXCHANGES & REFUNDS
// ============================================================================

export type ReturnReason =
  | 'INCORRECT_SIZE'
  | 'DAMAGED_PRODUCT'
  | 'WRONG_ITEM'
  | 'DEFECTIVE_ITEM'
  | 'UNUSED_STATIONERY'
  | 'EDITION_MISMATCH'
  | 'OTHER';

export type ReturnRequestStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'RECEIVED'
  | 'INSPECTED'
  | 'REJECTED'
  | 'CLOSED';

export type ReturnStockDisposition =
  | 'RESTOCKED'
  | 'QUARANTINED'
  | 'REFUND_PENDING'
  | 'DISPOSED'
  | 'REJECTED';

export interface ReturnLineItem {
  orderLineId: string;
  variantId: string;
  productName: string;
  quantity: number;
  refundAmountMinor: number;
}

export interface SchoolStoreReturnRequest {
  id: string;
  returnNumber: string; // TGG-STR-RET-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  reason: ReturnReason;
  description: string;
  items: ReturnLineItem[];
  status: ReturnRequestStatus;
  disposition?: ReturnStockDisposition;
  financeRefundId?: string;
  inventoryMovementId?: string;
  inspectedBy?: string;
  inspectionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ExchangeRequestStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'INSPECTED'
  | 'REPLACEMENT_DISPATCHED'
  | 'COMPLETED'
  | 'REJECTED';

export interface SchoolStoreExchangeRequest {
  id: string;
  exchangeNumber: string; // TGG-STR-EXC-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  returnLineId: string;
  originalVariantId: string;
  replacementVariantId: string;
  quantity: number;
  priceDifferenceMinor: number;
  status: ExchangeRequestStatus;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 9. DATA QUALITY
// ============================================================================

export type DataQualitySeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface StoreDataQualityIssue {
  id: string;
  code: string;
  entityType: 'PRODUCT' | 'VARIANT' | 'BUNDLE' | 'ORDER' | 'SIZE_CHART' | 'INVENTORY' | 'FINANCE';
  entityId: string;
  severity: DataQualitySeverity;
  description: string;
  remediationAction: string;
  isRectified: boolean;
  rectifiedAt?: string;
}

// ============================================================================
// 10. DASHBOARD SUMMARY & REPORT TYPES
// ============================================================================

export interface StoreDashboardMetrics {
  ordersToday: number;
  awaitingPayment: number;
  readyForCollection: number;
  collectedOrdersToday: number;
  outstandingFulfillment: number;
  stockShortagesCount: number;
  uniformShortagesCount: number;
  returnsAwaitingReview: number;
  exchangeRequestsPending: number;
  upcomingCampaignsCount: number;
  totalRevenueTodayMinor: number;
}

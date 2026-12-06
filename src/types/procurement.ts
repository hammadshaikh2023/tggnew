/**
 * The Great Garden School OS - School Procurement & Purchasing Architecture
 * Phase 18B: Production-grade multi-tenant vendor master, purchase requisitions,
 * quotation management, RFQs, purchase orders, revisions, goods receiving,
 * inspection, returns, three-way matching, inventory & asset integration,
 * alerts, data quality, and procurement reporting.
 */

import { AssetCondition, InventoryUnitOfMeasure } from './assetInventory';
import { RoleType } from './auth';

// ============================================================================
// 1. VENDOR MASTER & QUALIFICATION
// ============================================================================

export type VendorType =
  | 'SUPPLIER'
  | 'SERVICE_PROVIDER'
  | 'CONTRACTOR'
  | 'MANUFACTURER'
  | 'DISTRIBUTOR'
  | 'OTHER';

export type VendorStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'INACTIVE'
  | 'BLOCKED'
  | 'ARCHIVED';

export type VendorCategory =
  | 'IT'
  | 'Stationery'
  | 'Furniture'
  | 'Laboratory'
  | 'Sports'
  | 'Cleaning'
  | 'Facilities'
  | 'Food/Catering'
  | 'Uniforms'
  | 'Transport Equipment'
  | 'Books/Academic Supplies'
  | 'Construction/Maintenance'
  | 'Professional Services'
  | 'Other';

export interface VendorContact {
  id: string;
  vendorId: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
  isPrimary: boolean;
  active: boolean;
}

export type VendorDocumentType =
  | 'REGISTRATION_CERTIFICATE'
  | 'TAX_DOCUMENT'
  | 'QUOTATION'
  | 'CERTIFICATION'
  | 'COMPLIANCE_EVIDENCE'
  | 'BANK_REFERENCE'
  | 'CONTRACT_REFERENCE'
  | 'INSURANCE_EVIDENCE'
  | 'PRODUCT_CATALOG'
  | 'OTHER';

export interface VendorDocument {
  id: string;
  vendorId: string;
  documentType: VendorDocumentType;
  title: string;
  fileName: string;
  fileSize: number; // bytes
  mimeType: string;
  fileReference: string; // Secure token / key, no public URL
  expiryDate?: string; // YYYY-MM-DD
  isConfidential: boolean;
  uploadedAt: string;
  uploadedBy: string;
}

export type VendorQualificationType =
  | 'APPROVED_SUPPLIER'
  | 'TAX_VERIFIED'
  | 'DOCUMENTATION_COMPLETE'
  | 'CERTIFICATION_VERIFIED'
  | 'CONTRACT_AVAILABLE';

export type VendorQualificationStatus =
  | 'PENDING'
  | 'QUALIFIED'
  | 'CONDITIONALLY_QUALIFIED'
  | 'NOT_QUALIFIED'
  | 'EXPIRED';

export interface VendorQualification {
  id: string;
  vendorId: string;
  qualificationType: VendorQualificationType;
  status: VendorQualificationStatus;
  expiryDate?: string;
  remarks?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface ProcurementVendor {
  id: string;
  organizationId: string;
  vendorCode: string; // e.g. "TGG-VND-000001" (unique, concurrency-safe)
  legalName: string;
  tradingName?: string;
  vendorType: VendorType;
  category: VendorCategory;
  status: VendorStatus;
  taxReference?: string; // Masked on read for non-finance roles
  registrationReference?: string;
  billingAddress: string;
  website?: string;
  primaryEmail: string;
  primaryPhone: string;
  notes?: string;
  paymentTermsReference?: string; // e.g. "Net 30 Days"
  currencyPreference: string; // e.g. "PKR", "AED", "USD"
  preferredPaymentMethodReference?: string; // e.g. "Bank Transfer"
  contacts: VendorContact[];
  documents: VendorDocument[];
  qualifications: VendorQualification[];
  mergedIntoVendorId?: string; // If merged
  isDuplicateFlagged?: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export type DuplicateMatchLevel =
  | 'EXACT_MATCH'
  | 'LIKELY_MATCH'
  | 'POSSIBLE_MATCH'
  | 'NO_MATCH';

export interface VendorDuplicateResult {
  vendorId: string;
  candidateId: string;
  candidateName: string;
  candidateCode: string;
  matchLevel: DuplicateMatchLevel;
  matchedFields: string[];
  reasons: string[];
}

// ============================================================================
// 2. PURCHASE REQUISITIONS
// ============================================================================

export type RequisitionPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type RequisitionStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'SOURCING'
  | 'ORDERED'
  | 'PARTIALLY_RECEIVED'
  | 'COMPLETED'
  | 'RETURNED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'ON_HOLD';

export type BudgetStatus =
  | 'AVAILABLE'
  | 'INSUFFICIENT'
  | 'NOT_CONFIGURED'
  | 'REQUIRES_REVIEW';

export interface PurchaseRequisitionLine {
  id: string;
  requisitionId: string;
  itemType: 'INVENTORY' | 'ASSET' | 'SERVICE' | 'NEW_ITEM_REQUESTED';
  inventoryItemId?: string; // Canonical InventoryItem if known
  inventoryItemCode?: string;
  assetClassId?: string; // Asset class for future asset registration
  assetClassName?: string;
  description: string;
  quantity: number;
  unitOfMeasure: InventoryUnitOfMeasure | string;
  estimatedUnitCost: number; // Integer minor units (MoneyUtil)
  estimatedTotal: number; // Integer minor units (quantity * unitCost)
  requiredDate: string;
  preferredVendorId?: string;
  preferredVendorName?: string;
  destinationLocationId?: string;
  destinationLocationName?: string;
  notes?: string;
  orderedQuantity?: number;
  receivedQuantity?: number;
}

export interface RequisitionApprovalRecord {
  id: string;
  requisitionId: string;
  stageName: string;
  actorUserId: string;
  actorUserName: string;
  actorRole: RoleType | string;
  decision: 'APPROVED' | 'REJECTED' | 'RETURNED';
  comments?: string;
  timestamp: string;
}

export interface PurchaseRequisition {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  departmentId: string;
  departmentName: string;
  requesterId: string;
  requesterName: string;
  requesterRole: RoleType | string;
  requisitionNumber: string; // e.g. "TGG-REQ-2027-000001"
  requestDate: string;
  requiredDate: string;
  purpose: string;
  priority: RequisitionPriority;
  status: RequisitionStatus;
  estimatedTotal: number; // Integer minor units
  currency: string;
  budgetCode?: string;
  costCenter?: string;
  departmentBudgetReference?: string;
  fiscalPeriod?: string;
  budgetStatus: BudgetStatus;
  notes?: string;
  rejectionReason?: string;
  returnedReason?: string;
  lines: PurchaseRequisitionLine[];
  approvalHistory: RequisitionApprovalRecord[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 3. REQUEST FOR QUOTATION (RFQ) & QUOTATIONS
// ============================================================================

export type RFQStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'RESPONSES_RECEIVED'
  | 'CLOSED'
  | 'CANCELLED';

export interface RFQVendorInvitation {
  id: string;
  rfqId: string;
  vendorId: string;
  vendorName: string;
  vendorEmail: string;
  invitedAt: string;
  responseStatus: 'INVITED' | 'SUBMITTED' | 'DECLINED' | 'EXPIRED';
  responseDate?: string;
  quotationId?: string;
}

export interface RequestForQuotation {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  rfqNumber: string; // e.g. "TGG-RFQ-2027-000001"
  requisitionId: string;
  requisitionNumber: string;
  title: string;
  issueDate: string;
  responseDeadline: string;
  status: RFQStatus;
  notes?: string;
  invitedVendors: RFQVendorInvitation[];
  createdAt: string;
  updatedAt: string;
}

export type QuotationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'SELECTED'
  | 'REJECTED'
  | 'EXPIRED';

export interface VendorQuotationLine {
  id: string;
  quotationId: string;
  requisitionLineId?: string;
  itemReference?: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number; // Integer minor units
  discountAmount: number; // Integer minor units
  taxAmount: number; // Integer minor units
  total: number; // Integer minor units: (quantity * unitPrice) - discount + tax
  leadTimeDays: number;
  warrantyMonths?: number;
  notes?: string;
}

export interface VendorQuotation {
  id: string;
  organizationId: string;
  campusId: string;
  rfqId?: string;
  rfqNumber?: string;
  requisitionId?: string;
  requisitionNumber?: string;
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  quotationNumber: string; // Vendor's quote reference
  quotationDate: string;
  validityDate: string;
  currency: string;
  subtotal: number; // Minor units
  taxAmount: number; // Minor units
  shippingAmount: number; // Minor units
  otherCharges: number; // Minor units
  grandTotal: number; // Minor units
  deliveryEstimateDays: number;
  paymentTermsReference?: string;
  attachedDocumentRef?: string;
  status: QuotationStatus;
  selectionReason?: string;
  selectedByUserId?: string;
  selectedByUserName?: string;
  selectedAt?: string;
  lines: VendorQuotationLine[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 4. PURCHASE ORDERS (PO)
// ============================================================================

export type PurchaseOrderStatus =
  | 'DRAFT'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'ISSUED'
  | 'ACKNOWLEDGED'
  | 'PARTIALLY_RECEIVED'
  | 'FULLY_RECEIVED'
  | 'CLOSED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'ON_HOLD';

export type AcknowledgementStatus =
  | 'PENDING'
  | 'ACKNOWLEDGED'
  | 'DECLINED'
  | 'NOT_REQUIRED';

export interface PurchaseOrderLine {
  id: string;
  purchaseOrderId: string;
  requisitionLineId?: string;
  requisitionNumber?: string;
  itemType: 'INVENTORY' | 'ASSET' | 'SERVICE';
  inventoryItemId?: string;
  inventoryItemCode?: string;
  assetClassId?: string;
  assetClassName?: string;
  description: string;
  orderedQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  backorderedQuantity: number;
  remainingQuantity: number;
  unit: string;
  unitPrice: number; // Minor units
  discountAmount: number; // Minor units
  taxAmount: number; // Minor units
  lineTotal: number; // Minor units
  expectedDeliveryDate: string;
  destinationLocationId?: string;
  destinationLocationName?: string;
}

export interface PurchaseOrderRevision {
  id: string;
  purchaseOrderId: string;
  version: number;
  changedAt: string;
  changedByUserId: string;
  changedByUserName: string;
  reason: string;
  changeSummary: string;
  snapshotLines: PurchaseOrderLine[];
}

export interface PurchaseOrderCloseoutChecklist {
  quantitiesResolved: boolean;
  discrepanciesResolved: boolean;
  returnsResolved: boolean;
  vendorDocumentsValid: boolean;
  financeInvoiceReferencePresent: boolean;
  openBackorderResolved: boolean;
  approvalsComplete: boolean;
  notes?: string;
}

export interface PurchaseOrder {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  purchaseOrderNumber: string; // e.g. "TGG-PO-2027-000001"
  version: number; // 1, 2, 3...
  issueDate: string;
  expectedDeliveryDate: string;
  status: PurchaseOrderStatus;
  currency: string;
  subtotal: number; // Minor units
  discounts: number; // Minor units
  tax: number; // Minor units
  shipping: number; // Minor units
  total: number; // Minor units
  billingReference?: string;
  shippingLocationId: string;
  shippingLocationName: string;
  requesterId?: string;
  requesterName?: string;
  departmentId?: string;
  departmentName?: string;
  buyerUserId: string;
  buyerUserName: string;
  paymentTermsReference: string;
  acknowledgementStatus: AcknowledgementStatus;
  acknowledgedAt?: string;
  lines: PurchaseOrderLine[];
  revisions: PurchaseOrderRevision[];
  closeoutChecklist?: PurchaseOrderCloseoutChecklist;
  notes?: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  approvedAt?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. GOODS RECEIPT & INSPECTION
// ============================================================================

export type GoodsReceiptStatus =
  | 'DRAFT'
  | 'RECEIVING'
  | 'INSPECTION'
  | 'ACCEPTED'
  | 'POSTED'
  | 'PARTIALLY_ACCEPTED'
  | 'REJECTED'
  | 'ON_HOLD'
  | 'CANCELLED';

export type GoodsInspectionResult =
  | 'ACCEPTED'
  | 'PARTIALLY_ACCEPTED'
  | 'REJECTED'
  | 'REVIEW_REQUIRED';

export interface GoodsReceiptLine {
  id: string;
  goodsReceiptId: string;
  purchaseOrderLineId: string;
  itemType: 'INVENTORY' | 'ASSET' | 'SERVICE';
  inventoryItemId?: string;
  assetClassId?: string;
  description: string;
  orderedQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  unit: string;
  condition: AssetCondition;
  serialNumbers?: string[];
  discrepancyReason?: string;
  inventoryMovementId?: string; // Pointer to canonical InventoryMovement
  createdAssetIds?: string[]; // Pointers to created SchoolAsset records
  notes?: string;
}

export interface GoodsReceipt {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  purchaseOrderId: string;
  purchaseOrderNumber: string;
  goodsReceiptNumber: string; // e.g. "TGG-GR-2027-000001"
  receivedDate: string;
  receivingLocationId: string;
  receivingLocationName: string;
  receivedByUserId: string;
  receivedByUserName: string;
  vendorDeliveryReference?: string; // Delivery note / airway bill #
  status: GoodsReceiptStatus;
  inspectionStatus: GoodsInspectionResult;
  inspectionNotes?: string;
  lines: GoodsReceiptLine[];
  postedToInventoryAt?: string;
  postedAssetsAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. RETURN TO VENDOR
// ============================================================================

export type ReturnToVendorStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'RETURNED'
  | 'COMPLETED'
  | 'REJECTED';

export interface ReturnToVendorLine {
  id: string;
  returnId: string;
  goodsReceiptLineId: string;
  inventoryItemId?: string;
  description: string;
  quantity: number;
  unit: string;
  reason: string;
  condition: AssetCondition;
}

export interface ReturnToVendor {
  id: string;
  organizationId: string;
  campusId: string;
  campusName: string;
  goodsReceiptId: string;
  goodsReceiptNumber: string;
  purchaseOrderId: string;
  purchaseOrderNumber: string;
  vendorId: string;
  vendorName: string;
  returnNumber: string; // e.g. "TGG-RTV-2027-000001"
  returnDate: string;
  carrierReference?: string;
  trackingNumber?: string;
  status: ReturnToVendorStatus;
  reasonSummary: string;
  lines: ReturnToVendorLine[];
  requestedByUserId: string;
  requestedByUserName: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. THREE-WAY MATCHING FOUNDATION
// ============================================================================

export type ThreeWayMatchStatus =
  | 'MATCHED'
  | 'PARTIAL_MATCH'
  | 'VARIANCE'
  | 'MISSING_RECEIPT'
  | 'MISSING_INVOICE';

export interface ThreeWayMatchLineComparison {
  poLineId: string;
  itemDescription: string;
  poQuantity: number;
  poUnitPrice: number; // Minor units
  poTotal: number; // Minor units
  grQuantity: number;
  invoiceQuantity?: number;
  invoiceUnitPrice?: number; // Minor units
  invoiceTotal?: number; // Minor units
  quantityVariance: number;
  priceVariance: number; // Minor units
  status: 'MATCHED' | 'QUANTITY_VARIANCE' | 'PRICE_VARIANCE' | 'NOT_RECEIVED' | 'NOT_INVOICED';
}

export interface ThreeWayMatchRecord {
  id: string;
  organizationId: string;
  campusId: string;
  purchaseOrderId: string;
  purchaseOrderNumber: string;
  vendorId: string;
  vendorName: string;
  goodsReceiptId?: string;
  goodsReceiptNumber?: string;
  financeInvoiceReference?: string; // Reference to Finance invoice
  financeInvoiceDate?: string;
  currency: string;
  poTotal: number; // Minor units
  receivedTotal: number; // Minor units
  invoicedTotal?: number; // Minor units
  status: ThreeWayMatchStatus;
  lines: ThreeWayMatchLineComparison[];
  varianceSummary?: string;
  reconciliationNotes?: string;
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  reviewedAt?: string;
  resolved: boolean;
}

// ============================================================================
// 8. PROCUREMENT ALERTS & DATA QUALITY
// ============================================================================

export type ProcurementAlertCategory =
  | 'REQUISITION'
  | 'PO'
  | 'DELIVERY'
  | 'RECEIPT'
  | 'INSPECTION'
  | 'VENDOR_QUALIFICATION'
  | 'THREE_WAY_MATCH'
  | 'BUDGET';

export type ProcurementAlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface ProcurementAlert {
  id: string;
  organizationId: string;
  campusId: string;
  category: ProcurementAlertCategory;
  severity: ProcurementAlertSeverity;
  title: string;
  message: string;
  referenceId: string;
  referenceType: 'REQUISITION' | 'PO' | 'GOODS_RECEIPT' | 'VENDOR' | 'MATCH';
  referenceNumber?: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  createdAt: string;
  resolvedAt?: string;
  resolvedByUserId?: string;
}

export interface ProcurementDataQualityIssue {
  id: string;
  domain: 'VENDOR' | 'REQUISITION' | 'RFQ' | 'QUOTATION' | 'PO' | 'GOODS_RECEIPT' | 'FINANCE';
  issueType:
    | 'DUPLICATE_VENDOR'
    | 'DUPLICATE_VENDOR_CODE'
    | 'INACTIVE_VENDOR_ON_PO'
    | 'EXPIRED_QUALIFICATION'
    | 'MISSING_DOCUMENT'
    | 'INVALID_CONTACT'
    | 'MISSING_REQUESTER'
    | 'MISSING_BUDGET_REF'
    | 'INVALID_LINE_QUANTITY'
    | 'UNAPPROVED_PO_ISSUED'
    | 'OVER_RECEIPT_UNAUTHORIZED'
    | 'RECEIPT_WITHOUT_PO'
    | 'UNPOSTED_RECEIPT_STOCK'
    | 'UNPOSTED_ASSET'
    | 'MATCH_VARIANCE_UNRESOLVED'
    | 'CURRENCY_MISMATCH';
  severity: 'WARNING' | 'ERROR';
  recordId: string;
  recordIdentifier: string;
  description: string;
  suggestedAction: string;
  detectedAt: string;
  status: 'OPEN' | 'RESOLVED' | 'SUPPRESSED';
}

export interface ProcurementCorrectionRequest {
  id: string;
  organizationId: string;
  campusId: string;
  entityType: 'REQUISITION' | 'VENDOR' | 'QUOTATION' | 'PO' | 'GOODS_RECEIPT';
  entityId: string;
  entityIdentifier: string;
  correctionField: string;
  originalValue: any;
  requestedValue: any;
  reason: string;
  status: 'REQUESTED' | 'REVIEW' | 'APPROVED' | 'CORRECTED' | 'REJECTED';
  requestedByUserId: string;
  requestedByUserName: string;
  requestedAt: string;
  reviewedByUserId?: string;
  reviewedByUserName?: string;
  reviewedAt?: string;
}

// ============================================================================
// 9. SETTINGS & KPIS
// ============================================================================

export interface ProcurementSettings {
  vendorNumberPrefix: string; // e.g. "TGG-VND"
  requisitionNumberPrefix: string; // e.g. "TGG-REQ"
  rfqNumberPrefix: string; // e.g. "TGG-RFQ"
  poNumberPrefix: string; // e.g. "TGG-PO"
  goodsReceiptNumberPrefix: string; // e.g. "TGG-GR"
  returnNumberPrefix: string; // e.g. "TGG-RTV"
  approvalThresholdSingleApproval: number; // Minor units e.g. 500000 ($5,000)
  approvalThresholdDepartmentHead: number; // Minor units e.g. 2000000 ($20,000)
  approvalThresholdExecutiveBoard: number; // Minor units e.g. 10000000 ($100,000)
  enforceSegregationOfDuties: boolean; // Requester != Approver != Receiver
  allowUnauthorizedOverReceipt: boolean; // Default false
  overReceiptTolerancePercent: number; // e.g. 5%
  requireBudgetReferenceForRequisition: boolean;
  vendorExpiryWarningDays: number; // e.g. 30 days
  defaultPaymentTerms: string; // "Net 30 Days"
}

export interface ProcurementKPIs {
  openRequisitionsCount: number;
  pendingApprovalsCount: number;
  approvedRequisitionsCount: number;
  activeRFQsCount: number;
  quotationsReceivedCount: number;
  openPOsCount: number;
  overdueDeliveriesCount: number;
  partialReceiptsCount: number;
  goodsAwaitingInspectionCount: number;
  unmatchedInvoicesCount: number;
  totalProcurementValueMinor: number; // Minor units
  totalReceivedValueMinor: number; // Minor units
  openAlertsCount: number;
  dataQualityIssuesCount: number;
}

export interface VendorPerformanceFact {
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  totalPurchaseOrders: number;
  deliveredOrders: number;
  onTimeDeliveries: number;
  lateDeliveries: number;
  shortReceipts: number;
  rejectedQuantities: number;
  damagedQuantities: number;
  averageDeliveryDurationDays: number;
  totalPurchaseValueMinor: number; // Minor units
  activeContractsCount: number;
  qualificationStatus: VendorQualificationStatus;
}

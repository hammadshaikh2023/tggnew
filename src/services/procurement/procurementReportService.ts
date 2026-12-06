/**
 * The Great Garden School OS - Procurement Report & Register Center
 * Phase 18B: Production-grade institutional registers, compliance reports,
 * and reconciliation matrices with CSV export and role-based data projection.
 */

import { vendorService } from './vendorService';
import { requisitionService } from './requisitionService';
import { rfqQuotationService } from './rfqQuotationService';
import { purchaseOrderService } from './purchaseOrderService';
import { goodsReceivingService } from './goodsReceivingService';
import { threeWayMatchService } from './threeWayMatchService';
import { MoneyUtil } from '../../utils/money';

export interface ProcurementReportDefinition {
  id: string;
  name: string;
  category: 'VENDORS' | 'REQUISITIONS' | 'SOURCING' | 'ORDERS' | 'RECEIVING' | 'FINANCE_MATCH';
  description: string;
  columns: string[];
}

export const PROCUREMENT_REPORTS: ProcurementReportDefinition[] = [
  { id: 'rep_1', name: 'Vendor Master Register', category: 'VENDORS', description: 'Complete register of registered suppliers, legal names, categories, and operational statuses.', columns: ['Code', 'Legal Name', 'Trading Name', 'Category', 'Type', 'Status', 'Email', 'Phone', 'Created Date'] },
  { id: 'rep_2', name: 'Vendor Contact Register', category: 'VENDORS', description: 'Directory of vendor contacts, commercial representatives, and designations.', columns: ['Vendor Code', 'Vendor Name', 'Contact Name', 'Designation', 'Email', 'Phone', 'Primary'] },
  { id: 'rep_3', name: 'Vendor Qualification Register', category: 'VENDORS', description: 'Verified accreditations, approved supplier statuses, and expiration timelines.', columns: ['Vendor Code', 'Vendor Name', 'Qualification Type', 'Status', 'Expiry Date', 'Verified By'] },
  { id: 'rep_4', name: 'Vendor Document Register', category: 'VENDORS', description: 'Repository of uploaded commercial licenses, VAT certs, and compliance evidence.', columns: ['Vendor Code', 'Vendor Name', 'Doc Title', 'Doc Type', 'File Name', 'Expiry Date', 'Uploaded At'] },
  { id: 'rep_5', name: 'Vendor Expiry Report', category: 'VENDORS', description: 'Impending and expired vendor licenses, qualifications, and insurances.', columns: ['Vendor Code', 'Vendor Name', 'Item Type', 'Title', 'Expiry Date', 'Days Until Expiry', 'Status'] },
  { id: 'rep_6', name: 'Purchase Requisition Register', category: 'REQUISITIONS', description: 'Audit trail of departmental procurement requisitions, budgets, and priority levels.', columns: ['Req Number', 'Date', 'Requester', 'Department', 'Priority', 'Status', 'Budget Code', 'Est. Total'] },
  { id: 'rep_7', name: 'Requisition Approval Report', category: 'REQUISITIONS', description: 'Sign-off audit chain recording approvers, timestamps, and stage remarks.', columns: ['Req Number', 'Stage', 'Approver', 'Role', 'Decision', 'Timestamp', 'Comments'] },
  { id: 'rep_8', name: 'Requisition Aging Report', category: 'REQUISITIONS', description: 'Turnaround duration from draft submission to formal order placement.', columns: ['Req Number', 'Department', 'Submission Date', 'Current Status', 'Days In Process', 'Priority'] },
  { id: 'rep_9', name: 'RFQ Register', category: 'SOURCING', description: 'Requests for quotations issued for institutional tenders and high-value sourcing.', columns: ['RFQ Number', 'Requisition', 'Title', 'Issue Date', 'Deadline', 'Status', 'Vendors Invited'] },
  { id: 'rep_10', name: 'RFQ Vendor Invitation Register', category: 'SOURCING', description: 'Detailed log of invited vendors, response times, and bid submissions.', columns: ['RFQ Number', 'Vendor Name', 'Vendor Email', 'Invited At', 'Response Status', 'Response Date'] },
  { id: 'rep_11', name: 'Vendor Quotation Register', category: 'SOURCING', description: 'Commercial bids received, subtotal values, lead times, and selection states.', columns: ['Quote Number', 'Vendor Code', 'Vendor Name', 'RFQ Number', 'Subtotal', 'Tax', 'Grand Total', 'Lead Time (Days)', 'Status'] },
  { id: 'rep_12', name: 'Quotation Comparison Report', category: 'SOURCING', description: 'Side-by-side factual evaluation matrix for competing academic hardware and supplier bids.', columns: ['RFQ Number', 'Vendor A Quote', 'Vendor A Price', 'Vendor B Quote', 'Vendor B Price', 'Variance', 'Selected Quote'] },
  { id: 'rep_13', name: 'Purchase Order Register', category: 'ORDERS', description: 'Authoritative register of issued purchase orders, committed values, and versions.', columns: ['PO Number', 'Version', 'Vendor', 'Issue Date', 'Delivery Due', 'Status', 'Total Value', 'Buyer'] },
  { id: 'rep_14', name: 'Purchase Order Line Register', category: 'ORDERS', description: 'Itemized line breakdown of ordered, received, accepted, and remaining quantities.', columns: ['PO Number', 'Item Description', 'Type', 'Ordered Qty', 'Received Qty', 'Accepted Qty', 'Unit Price', 'Line Total'] },
  { id: 'rep_15', name: 'Open Purchase Order Report', category: 'ORDERS', description: 'Active orders pending physical delivery fulfillment and warehouse intake.', columns: ['PO Number', 'Vendor', 'Issue Date', 'Expected Delivery', 'Ordered Value', 'Accepted Value', 'Open Balance'] },
  { id: 'rep_16', name: 'Overdue Delivery Report', category: 'ORDERS', description: 'Committed orders exceeding expected delivery dates requiring supplier expedition.', columns: ['PO Number', 'Vendor Name', 'Expected Delivery', 'Days Overdue', 'Remaining Qty', 'Total Value'] },
  { id: 'rep_17', name: 'Goods Receipt Register', category: 'RECEIVING', description: 'Warehouse receiving entries, intake dates, receiving docks, and inspectors.', columns: ['GR Number', 'PO Number', 'Vendor', 'Received Date', 'Location', 'Received By', 'Status', 'Inspection Result'] },
  { id: 'rep_18', name: 'Goods Receipt Discrepancy Report', category: 'RECEIVING', description: 'Delivery exceptions, damaged consignments, packaging failures, and rejections.', columns: ['GR Number', 'PO Number', 'Item Description', 'Delivered Qty', 'Damaged Qty', 'Rejected Qty', 'Condition', 'Discrepancy Reason'] },
  { id: 'rep_19', name: 'Short Receipt Report', category: 'RECEIVING', description: 'Deliveries arriving with fewer quantities than invoiced or ordered.', columns: ['GR Number', 'PO Number', 'Item Description', 'Ordered Qty', 'Delivered Qty', 'Shortfall', 'Unit'] },
  { id: 'rep_20', name: 'Over Receipt Report', category: 'RECEIVING', description: 'Shipments exceeding authorized PO line limits for review and acceptance.', columns: ['GR Number', 'PO Number', 'Item Description', 'Ordered Qty', 'Received Qty', 'Excess Qty', 'Status'] },
  { id: 'rep_21', name: 'Returned Goods Register', category: 'RECEIVING', description: 'RMA returns shipped back to suppliers for repair, replacement, or credit note.', columns: ['Return Number', 'GR Number', 'Vendor', 'Date', 'Carrier / RMA', 'Tracking Ref', 'Status', 'Reason'] },
  { id: 'rep_22', name: 'Backorder Report', category: 'ORDERS', description: 'Unfulfilled line balances awaiting subsequent consignments from vendors.', columns: ['PO Number', 'Vendor', 'Item Description', 'Ordered Qty', 'Delivered Qty', 'Backorder Qty', 'Due Date'] },
  { id: 'rep_23', name: 'Three-Way Match Report', category: 'FINANCE_MATCH', description: 'Factual matching matrix between PO commitments, goods receipts, and finance invoices.', columns: ['PO Number', 'Vendor', 'PO Value', 'Receipt Value', 'Invoice Value', 'Match Status', 'Variance Summary'] },
  { id: 'rep_24', name: 'Procurement Finance Reference Report', category: 'FINANCE_MATCH', description: 'Cross-reference index linking procurement commitments to Finance invoice ledgers.', columns: ['PO Number', 'Vendor Code', 'Finance Invoice Ref', 'Invoice Date', 'Currency', 'Invoiced Total', 'Reconciled'] },
  { id: 'rep_25', name: 'Procurement Summary Report', category: 'FINANCE_MATCH', description: 'Executive consolidation of requisitions, commitments, receipts, and outstanding obligations.', columns: ['Campus', 'Total Requisitions', 'Total POs', 'Committed Spend', 'Goods Received Value', 'Open Backorders', 'Unmatched Invoices'] },
];

class ProcurementReportService {
  public generateReportData(reportId: string, campusId?: string): { columns: string[]; rows: (string | number)[][] } {
    const reportDef = PROCUREMENT_REPORTS.find((r) => r.id === reportId);
    if (!reportDef) throw new Error(`Report ${reportId} not found.`);

    const vendors = vendorService.getAllVendors();
    const requisitions = requisitionService.getAllRequisitions(campusId ? { campusId } : undefined);
    const rfqs = rfqQuotationService.getAllRFQs(campusId ? { campusId } : undefined);
    const quotations = rfqQuotationService.getAllQuotations();
    const purchaseOrders = purchaseOrderService.getAllPurchaseOrders(campusId ? { campusId } : undefined);
    const goodsReceipts = goodsReceivingService.getAllGoodsReceipts(campusId ? { campusId } : undefined);
    const returns = goodsReceivingService.getAllReturns(campusId ? { campusId } : undefined);
    const matches = threeWayMatchService.getAllMatches(campusId ? { campusId } : undefined);

    let rows: (string | number)[][] = [];

    switch (reportId) {
      case 'rep_1': // Vendor Master Register
        rows = vendors.map((v) => [
          v.vendorCode,
          v.legalName,
          v.tradingName || '—',
          v.category,
          v.vendorType,
          v.status,
          v.primaryEmail,
          v.primaryPhone,
          v.createdAt.split('T')[0],
        ]);
        break;

      case 'rep_2': // Vendor Contact Register
        rows = vendors.flatMap((v) =>
          v.contacts.map((c) => [
            v.vendorCode,
            v.legalName,
            c.name,
            c.designation,
            c.email,
            c.phone,
            c.isPrimary ? 'YES' : 'NO',
          ])
        );
        break;

      case 'rep_3': // Vendor Qualification Register
        rows = vendors.flatMap((v) =>
          v.qualifications.map((q) => [
            v.vendorCode,
            v.legalName,
            q.qualificationType,
            q.status,
            q.expiryDate || 'PERPETUAL',
            q.verifiedBy || 'System Admin',
          ])
        );
        break;

      case 'rep_4': // Vendor Document Register
        rows = vendors.flatMap((v) =>
          v.documents.map((d) => [
            v.vendorCode,
            v.legalName,
            d.title,
            d.documentType,
            d.fileName,
            d.expiryDate || 'N/A',
            d.uploadedAt.split('T')[0],
          ])
        );
        break;

      case 'rep_5': // Vendor Expiry Report
        const todayStr = new Date().toISOString().split('T')[0];
        rows = vendors.flatMap((v) => {
          const list: (string | number)[][] = [];
          v.qualifications.forEach((q) => {
            if (q.expiryDate) {
              const diffDays = Math.round(
                (new Date(q.expiryDate).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24)
              );
              list.push([
                v.vendorCode,
                v.legalName,
                'Qualification',
                q.qualificationType,
                q.expiryDate,
                diffDays,
                diffDays < 0 ? 'EXPIRED' : diffDays <= 30 ? 'EXPIRING_SOON' : 'ACTIVE',
              ]);
            }
          });
          v.documents.forEach((d) => {
            if (d.expiryDate) {
              const diffDays = Math.round(
                (new Date(d.expiryDate).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24)
              );
              list.push([
                v.vendorCode,
                v.legalName,
                'Document',
                d.title,
                d.expiryDate,
                diffDays,
                diffDays < 0 ? 'EXPIRED' : diffDays <= 30 ? 'EXPIRING_SOON' : 'ACTIVE',
              ]);
            }
          });
          return list;
        });
        break;

      case 'rep_6': // Purchase Requisition Register
        rows = requisitions.map((r) => [
          r.requisitionNumber,
          r.requestDate,
          r.requesterName,
          r.departmentName,
          r.priority,
          r.status,
          r.budgetCode || 'UNLINKED',
          MoneyUtil.format(r.estimatedTotal, r.currency),
        ]);
        break;

      case 'rep_7': // Requisition Approval Report
        rows = requisitions.flatMap((r) =>
          r.approvalHistory.map((a) => [
            r.requisitionNumber,
            a.stageName,
            a.actorUserName,
            String(a.actorRole),
            a.decision,
            a.timestamp.replace('T', ' ').substring(0, 16),
            a.comments || '—',
          ])
        );
        break;

      case 'rep_8': // Requisition Aging Report
        const nowMs = Date.now();
        rows = requisitions.map((r) => {
          const reqMs = new Date(r.requestDate).getTime();
          const days = Math.round((nowMs - reqMs) / (1000 * 3600 * 24));
          return [r.requisitionNumber, r.departmentName, r.requestDate, r.status, days, r.priority];
        });
        break;

      case 'rep_9': // RFQ Register
        rows = rfqs.map((rfq) => [
          rfq.rfqNumber,
          rfq.requisitionNumber,
          rfq.title,
          rfq.issueDate,
          rfq.responseDeadline,
          rfq.status,
          rfq.invitedVendors.length,
        ]);
        break;

      case 'rep_10': // RFQ Vendor Invitation Register
        rows = rfqs.flatMap((rfq) =>
          rfq.invitedVendors.map((inv) => [
            rfq.rfqNumber,
            inv.vendorName,
            inv.vendorEmail,
            inv.invitedAt.split('T')[0],
            inv.responseStatus,
            inv.responseDate ? inv.responseDate.split('T')[0] : 'PENDING',
          ])
        );
        break;

      case 'rep_11': // Vendor Quotation Register
        rows = quotations.map((q) => [
          q.quotationNumber,
          q.vendorCode,
          q.vendorName,
          q.rfqNumber || 'Direct Quote',
          MoneyUtil.format(q.subtotal, q.currency),
          MoneyUtil.format(q.taxAmount, q.currency),
          MoneyUtil.format(q.grandTotal, q.currency),
          q.deliveryEstimateDays,
          q.status,
        ]);
        break;

      case 'rep_12': // Quotation Comparison Report
        rows = rfqs.flatMap((rfq) => {
          const relatedQuotes = quotations.filter((q) => q.rfqId === rfq.id);
          if (relatedQuotes.length < 2) return [];
          const q1 = relatedQuotes[0];
          const q2 = relatedQuotes[1];
          const selected = relatedQuotes.find((q) => q.status === 'SELECTED');
          const variance = Math.abs(q1.grandTotal - q2.grandTotal);
          return [
            [
              rfq.rfqNumber,
              `${q1.vendorName} (${q1.quotationNumber})`,
              MoneyUtil.format(q1.grandTotal, q1.currency),
              `${q2.vendorName} (${q2.quotationNumber})`,
              MoneyUtil.format(q2.grandTotal, q2.currency),
              MoneyUtil.format(variance, q1.currency),
              selected ? `${selected.vendorName} (${selected.quotationNumber})` : 'UNSELECTED',
            ],
          ];
        });
        break;

      case 'rep_13': // Purchase Order Register
        rows = purchaseOrders.map((po) => [
          po.purchaseOrderNumber,
          `v${po.version}`,
          po.vendorName,
          po.issueDate,
          po.expectedDeliveryDate,
          po.status,
          MoneyUtil.format(po.total, po.currency),
          po.buyerUserName,
        ]);
        break;

      case 'rep_14': // Purchase Order Line Register
        rows = purchaseOrders.flatMap((po) =>
          po.lines.map((l) => [
            po.purchaseOrderNumber,
            l.description,
            l.itemType,
            l.orderedQuantity,
            l.receivedQuantity,
            l.acceptedQuantity,
            MoneyUtil.format(l.unitPrice, po.currency),
            MoneyUtil.format(l.lineTotal, po.currency),
          ])
        );
        break;

      case 'rep_15': // Open Purchase Order Report
        rows = purchaseOrders
          .filter(
            (po) =>
              po.status === 'APPROVED' ||
              po.status === 'ISSUED' ||
              po.status === 'ACKNOWLEDGED' ||
              po.status === 'PARTIALLY_RECEIVED'
          )
          .map((po) => {
            const acceptedVal = po.lines.reduce((acc, curr) => acc + Math.round(curr.acceptedQuantity * curr.unitPrice), 0);
            const openBal = po.total - acceptedVal;
            return [
              po.purchaseOrderNumber,
              po.vendorName,
              po.issueDate,
              po.expectedDeliveryDate,
              MoneyUtil.format(po.total, po.currency),
              MoneyUtil.format(acceptedVal, po.currency),
              MoneyUtil.format(Math.max(0, openBal), po.currency),
            ];
          });
        break;

      case 'rep_16': // Overdue Delivery Report
        const today = new Date().toISOString().split('T')[0];
        rows = purchaseOrders
          .filter(
            (po) =>
              (po.status === 'ISSUED' || po.status === 'ACKNOWLEDGED' || po.status === 'PARTIALLY_RECEIVED') &&
              po.expectedDeliveryDate < today
          )
          .map((po) => {
            const days = Math.round(
              (new Date(today).getTime() - new Date(po.expectedDeliveryDate).getTime()) / (1000 * 3600 * 24)
            );
            const remQty = po.lines.reduce((acc, curr) => acc + curr.remainingQuantity, 0);
            return [po.purchaseOrderNumber, po.vendorName, po.expectedDeliveryDate, days, remQty, MoneyUtil.format(po.total, po.currency)];
          });
        break;

      case 'rep_17': // Goods Receipt Register
        rows = goodsReceipts.map((gr) => [
          gr.goodsReceiptNumber,
          gr.purchaseOrderNumber,
          purchaseOrders.find((p) => p.id === gr.purchaseOrderId)?.vendorName || 'Vendor',
          gr.receivedDate,
          gr.receivingLocationName,
          gr.receivedByUserName,
          gr.status,
          gr.inspectionStatus,
        ]);
        break;

      case 'rep_18': // Goods Receipt Discrepancy Report
        rows = goodsReceipts.flatMap((gr) =>
          gr.lines
            .filter((l) => l.damagedQuantity > 0 || l.rejectedQuantity > 0 || l.discrepancyReason)
            .map((l) => [
              gr.goodsReceiptNumber,
              gr.purchaseOrderNumber,
              l.description,
              l.receivedQuantity,
              l.damagedQuantity,
              l.rejectedQuantity,
              l.condition,
              l.discrepancyReason || 'Condition issue observed',
            ])
        );
        break;

      case 'rep_19': // Short Receipt Report
        rows = goodsReceipts.flatMap((gr) =>
          gr.lines
            .filter((l) => l.receivedQuantity < l.orderedQuantity)
            .map((l) => [
              gr.goodsReceiptNumber,
              gr.purchaseOrderNumber,
              l.description,
              l.orderedQuantity,
              l.receivedQuantity,
              l.orderedQuantity - l.receivedQuantity,
              l.unit,
            ])
        );
        break;

      case 'rep_20': // Over Receipt Report
        rows = goodsReceipts.flatMap((gr) =>
          gr.lines
            .filter((l) => l.receivedQuantity > l.orderedQuantity)
            .map((l) => [
              gr.goodsReceiptNumber,
              gr.purchaseOrderNumber,
              l.description,
              l.orderedQuantity,
              l.receivedQuantity,
              l.receivedQuantity - l.orderedQuantity,
              'FLAGGED_FOR_REVIEW',
            ])
        );
        break;

      case 'rep_21': // Returned Goods Register
        rows = returns.map((r) => [
          r.returnNumber,
          r.goodsReceiptNumber,
          r.vendorName,
          r.returnDate,
          r.carrierReference || 'Internal Transport',
          r.trackingNumber || 'N/A',
          r.status,
          r.reasonSummary,
        ]);
        break;

      case 'rep_22': // Backorder Report
        rows = purchaseOrders.flatMap((po) =>
          po.lines
            .filter((l) => l.backorderedQuantity > 0)
            .map((l) => [
              po.purchaseOrderNumber,
              po.vendorName,
              l.description,
              l.orderedQuantity,
              l.acceptedQuantity,
              l.backorderedQuantity,
              l.expectedDeliveryDate,
            ])
        );
        break;

      case 'rep_23': // Three-Way Match Report
        rows = matches.map((m) => [
          m.purchaseOrderNumber,
          m.vendorName,
          MoneyUtil.format(m.poTotal, m.currency),
          MoneyUtil.format(m.receivedTotal, m.currency),
          m.invoicedTotal !== undefined ? MoneyUtil.format(m.invoicedTotal, m.currency) : 'UNINVOICED',
          m.status,
          m.varianceSummary || '—',
        ]);
        break;

      case 'rep_24': // Procurement Finance Reference Report
        rows = matches.map((m) => [
          m.purchaseOrderNumber,
          m.vendorId,
          m.financeInvoiceReference || 'PENDING_ENTRY',
          m.financeInvoiceDate || 'N/A',
          m.currency,
          m.invoicedTotal !== undefined ? MoneyUtil.format(m.invoicedTotal, m.currency) : '—',
          m.resolved ? 'YES' : 'NO',
        ]);
        break;

      case 'rep_25': // Procurement Summary Report
        const totalReqs = requisitions.length;
        const totalPOs = purchaseOrders.length;
        const committedSpend = purchaseOrders.reduce((acc, curr) => acc + curr.total, 0);
        const grVal = matches.reduce((acc, curr) => acc + curr.receivedTotal, 0);
        const openBackordersCount = purchaseOrders.reduce(
          (acc, po) => acc + po.lines.filter((l) => l.backorderedQuantity > 0).length,
          0
        );
        const unmatchedCount = matches.filter((m) => m.status === 'VARIANCE' || m.status === 'MISSING_RECEIPT').length;

        rows = [
          [
            campusId || 'Main Campus',
            totalReqs,
            totalPOs,
            MoneyUtil.format(committedSpend, 'USD'),
            MoneyUtil.format(grVal, 'USD'),
            openBackordersCount,
            unmatchedCount,
          ],
        ];
        break;
    }

    return { columns: reportDef.columns, rows };
  }

  public exportReportCSV(reportId: string, campusId?: string): string {
    const data = this.generateReportData(reportId, campusId);
    const headerLine = data.columns.map((c) => `"${c.replace(/"/g, '""')}"`).join(',');
    const rowLines = data.rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    );
    return [headerLine, ...rowLines].join('\n');
  }
}

export const procurementReportService = new ProcurementReportService();

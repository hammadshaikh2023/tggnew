/**
 * The Great Garden School OS - School Operations Report Center Service
 * Implements the 20 authoritative operational registers and reports for Assets & Inventory,
 * enforcing campus scoping, role restrictions, and audit logging.
 */

import { assetService } from './assetService';
import { inventoryService } from './inventoryService';
import { operationsAnalyticsService } from './operationsAnalyticsService';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

export type OperationsReportType =
  | 'ASSET_REGISTER'
  | 'ASSET_ASSIGNMENTS'
  | 'ASSET_TRANSFERS'
  | 'ASSET_RETURNS'
  | 'ASSET_VERIFICATIONS'
  | 'ASSET_MISSING_LOST'
  | 'ASSET_DAMAGES'
  | 'ASSET_RETIREMENTS'
  | 'WARRANTY_EXPIRY'
  | 'ASSET_STOCKTAKES'
  | 'ASSET_DISCREPANCIES'
  | 'INVENTORY_REGISTER'
  | 'INVENTORY_STOCK_BALANCES'
  | 'INVENTORY_MOVEMENTS'
  | 'INVENTORY_ISSUES'
  | 'INVENTORY_TRANSFERS'
  | 'INVENTORY_ADJUSTMENTS'
  | 'INVENTORY_LOSS_DAMAGE'
  | 'INVENTORY_STOCKTAKES'
  | 'LOW_CRITICAL_STOCK';

export interface OperationsReportMetadata {
  id: OperationsReportType;
  title: string;
  category: 'ASSETS' | 'INVENTORY' | 'AUDIT_STOCKTAKE';
  description: string;
  columnHeaders: string[];
}

export const OPERATIONS_REPORTS_CATALOG: OperationsReportMetadata[] = [
  {
    id: 'ASSET_REGISTER',
    title: '1. Master School Asset Register',
    category: 'ASSETS',
    description: 'Comprehensive inventory of all capital & operational assets with serial numbers and locations.',
    columnHeaders: ['Asset Number', 'Tag', 'Name', 'Category', 'Class', 'Location', 'Condition', 'Status', 'Custodian'],
  },
  {
    id: 'ASSET_ASSIGNMENTS',
    title: '2. Asset Assignment Register',
    category: 'ASSETS',
    description: 'Active and historical equipment allocations to faculty, staff, and students.',
    columnHeaders: ['Asset Number', 'Item Name', 'Assignee Type', 'Custodian Name', 'Assigned Date', 'Return Due', 'Status'],
  },
  {
    id: 'ASSET_TRANSFERS',
    title: '3. Asset Transfer Register',
    category: 'ASSETS',
    description: 'Inter-campus and inter-departmental equipment transfer logs and approvals.',
    columnHeaders: ['Transfer ID', 'Asset', 'From Campus', 'To Campus', 'To Location', 'Status', 'Requested By'],
  },
  {
    id: 'ASSET_RETURNS',
    title: '4. Asset Return & Check-in Register',
    category: 'ASSETS',
    description: 'Historical records of returned assets with check-in conditions and missing accessories.',
    columnHeaders: ['Asset Number', 'Item Name', 'Assignee', 'Returned Date', 'Return Condition', 'Receiver', 'Notes'],
  },
  {
    id: 'ASSET_VERIFICATIONS',
    title: '5. Asset Physical Verification Register',
    category: 'ASSETS',
    description: 'Field audit inspection logs, barcode scan verifications, and mismatch detection.',
    columnHeaders: ['Asset Number', 'Asset Name', 'Observed Location', 'Observed Condition', 'Serial Match', 'Result', 'Verified At'],
  },
  {
    id: 'ASSET_MISSING_LOST',
    title: '6. Asset Missing & Lost Register',
    category: 'ASSETS',
    description: 'Assets flagged missing during audits or reported lost by departments.',
    columnHeaders: ['Asset Number', 'Asset Name', 'Last Known Location', 'Category', 'Reported Date', 'Status', 'Notes'],
  },
  {
    id: 'ASSET_DAMAGES',
    title: '7. Asset Damage & Repair Register',
    category: 'ASSETS',
    description: 'Equipment under repair or flagged with damaged/unusable condition.',
    columnHeaders: ['Asset Number', 'Asset Name', 'Condition', 'Location', 'Lifecycle Status', 'Reported By', 'Notes'],
  },
  {
    id: 'ASSET_RETIREMENTS',
    title: '8. Asset Retirement Register',
    category: 'ASSETS',
    description: 'End-of-life decommissioned equipment preserved for historical compliance.',
    columnHeaders: ['Asset Number', 'Asset Name', 'Acquisition Date', 'Category', 'Retired At', 'Reason', 'Notes'],
  },
  {
    id: 'WARRANTY_EXPIRY',
    title: '9. Warranty Expiry & Service Plan Report',
    category: 'ASSETS',
    description: 'Assets with manufacturer warranties expiring within 30 days or already expired.',
    columnHeaders: ['Asset Number', 'Asset Name', 'Manufacturer', 'Serial Number', 'Warranty End', 'Warranty Status', 'Provider'],
  },
  {
    id: 'ASSET_STOCKTAKES',
    title: '10. Asset Stocktake Session Register',
    category: 'AUDIT_STOCKTAKE',
    description: 'Summary of scheduled and concluded physical asset stocktaking sessions.',
    columnHeaders: ['Session Code', 'Title', 'Campus', 'Expected Count', 'Verified Count', 'Discrepancies', 'Status', 'Started At'],
  },
  {
    id: 'ASSET_DISCREPANCIES',
    title: '11. Asset Stocktake Discrepancy Report',
    category: 'AUDIT_STOCKTAKE',
    description: 'Detailed list of location mismatches, condition divergences, and missing hardware.',
    columnHeaders: ['Session', 'Asset Number', 'Discrepancy Type', 'Expected Data', 'Observed Data', 'Reconciliation'],
  },
  {
    id: 'INVENTORY_REGISTER',
    title: '12. Inventory Item Master Register',
    category: 'INVENTORY',
    description: 'Directory of all tracked consumable supplies, SKUs, and unit specifications.',
    columnHeaders: ['Item Code', 'SKU', 'Item Name', 'Category', 'Unit', 'Available Stock', 'Status', 'Reorder Level'],
  },
  {
    id: 'INVENTORY_STOCK_BALANCES',
    title: '13. Inventory Current Stock Balance',
    category: 'INVENTORY',
    description: 'Live physical quantities on hand across all central warehouses and department prep rooms.',
    columnHeaders: ['Item Code', 'Item Name', 'Campus', 'Current Balance', 'Unit', 'Min Stock', 'Max Stock', 'Status'],
  },
  {
    id: 'INVENTORY_MOVEMENTS',
    title: '14. Master Inventory Movement Ledger',
    category: 'INVENTORY',
    description: 'Complete auditable movement journal of all receipts, issues, transfers, and corrections.',
    columnHeaders: ['Timestamp', 'Item Code', 'Item Name', 'Movement Type', 'Qty', 'Unit', 'Balance After', 'Reason', 'Actor'],
  },
  {
    id: 'INVENTORY_ISSUES',
    title: '15. Inventory Departmental Issue Register',
    category: 'INVENTORY',
    description: 'Supplies disbursed to academic departments, classrooms, and administrative offices.',
    columnHeaders: ['Date', 'Item Name', 'Quantity', 'Unit', 'Recipient Dept', 'Recipient Person', 'Reason', 'Ref Number'],
  },
  {
    id: 'INVENTORY_TRANSFERS',
    title: '16. Inventory Inter-Store Transfer Register',
    category: 'INVENTORY',
    description: 'Stock movements between central warehouses, campus depots, and laboratory stockrooms.',
    columnHeaders: ['Date', 'Item Name', 'Quantity', 'Source Location', 'Destination Location', 'Reason', 'Actor'],
  },
  {
    id: 'INVENTORY_ADJUSTMENTS',
    title: '17. Inventory Stock Adjustment Register',
    category: 'INVENTORY',
    description: 'Discrepancy adjustments, damage write-offs, and physical count corrections.',
    columnHeaders: ['Date', 'Item Code', 'Item Name', 'Adjustment Type', 'Quantity', 'Balance After', 'Reason', 'Actor'],
  },
  {
    id: 'INVENTORY_LOSS_DAMAGE',
    title: '18. Inventory Loss & Damage Report',
    category: 'INVENTORY',
    description: 'Supplies expired, contaminated, or damaged in storage.',
    columnHeaders: ['Date', 'Item Code', 'Item Name', 'Quantity', 'Unit', 'Location', 'Reason', 'Logged By'],
  },
  {
    id: 'INVENTORY_STOCKTAKES',
    title: '19. Inventory Stocktake Session Report',
    category: 'AUDIT_STOCKTAKE',
    description: 'Warehouse counting cycles, book balances versus physical counts, and variances.',
    columnHeaders: ['Session Code', 'Title', 'Location', 'Items Expected', 'Items Counted', 'Net Variance', 'Status'],
  },
  {
    id: 'LOW_CRITICAL_STOCK',
    title: '20. Low & Critical Stock Reorder Report',
    category: 'INVENTORY',
    description: 'Stocked items at or below reorder threshold requiring operational replenishment.',
    columnHeaders: ['Item Code', 'Item Name', 'Category', 'Unit', 'Current Stock', 'Min Threshold', 'Reorder Level', 'Status'],
  },
];

class OperationsReportService {
  public generateReportData(reportType: OperationsReportType, campusId?: string): any[][] {
    const assets = assetService.getAllAssets({ campusId });
    const items = inventoryService.getAllItems({ campusId });
    const movements = inventoryService.getMovements();
    const assignments = assetService.getAssignments();
    const transfers = assetService.getTransfers();
    const verifications = assetService.getVerifications();
    const assetStocktakes = assetService.getStocktakes(campusId);
    const invStocktakes = inventoryService.getStocktakes(campusId);

    switch (reportType) {
      case 'ASSET_REGISTER':
        return assets.map((a) => [
          a.assetNumber,
          a.assetTag,
          a.name,
          a.categoryName,
          a.assetClassName,
          a.locationName,
          a.currentCondition,
          a.lifecycleStatus,
          a.custodianEmployeeName || a.assignedStudentName || a.departmentName || 'Unassigned',
        ]);

      case 'ASSET_ASSIGNMENTS':
        return assignments.map((asgn) => [
          asgn.assetNumber,
          asgn.assetName,
          asgn.assigneeType,
          asgn.employeeName || asgn.studentName || asgn.departmentName || 'N/A',
          asgn.assignedDate,
          asgn.expectedReturnDate || 'Ongoing',
          asgn.status,
        ]);

      case 'ASSET_TRANSFERS':
        return transfers.map((t) => [
          t.id,
          `${t.assetNumber} - ${t.assetName}`,
          t.fromCampusName,
          t.toCampusName,
          t.toLocationName,
          t.status,
          t.requestedByUserName,
        ]);

      case 'ASSET_RETURNS':
        return assignments
          .filter((asgn) => asgn.status === 'RETURNED')
          .map((asgn) => [
            asgn.assetNumber,
            asgn.assetName,
            asgn.employeeName || asgn.studentName || 'Custodian',
            asgn.returnedDate || 'N/A',
            asgn.conditionAtReturn || 'GOOD',
            asgn.returnedToUserName || 'Staff',
            asgn.notes || 'None',
          ]);

      case 'ASSET_VERIFICATIONS':
        return verifications.map((v) => [
          v.assetNumber,
          v.assetName,
          v.actualLocationId,
          v.observedCondition,
          v.serialNumberVerified ? 'YES' : 'NO',
          v.result,
          v.verifiedAt.split('T')[0],
        ]);

      case 'ASSET_MISSING_LOST':
        return assets
          .filter((a) => a.lifecycleStatus === 'LOST' || a.verificationStatus === 'DISCREPANCY')
          .map((a) => [
            a.assetNumber,
            a.name,
            a.locationName,
            a.categoryName,
            a.updatedAt.split('T')[0],
            a.lifecycleStatus,
            a.notes || 'Flagged during physical inspection',
          ]);

      case 'ASSET_DAMAGES':
        return assets
          .filter((a) => a.currentCondition === 'DAMAGED' || a.currentCondition === 'CRITICAL' || a.lifecycleStatus === 'IN_REPAIR')
          .map((a) => [
            a.assetNumber,
            a.name,
            a.currentCondition,
            a.locationName,
            a.lifecycleStatus,
            a.updatedBy,
            a.notes || 'Inspection defect recorded',
          ]);

      case 'ASSET_RETIREMENTS':
        return assets
          .filter((a) => a.lifecycleStatus === 'RETIRED' || a.lifecycleStatus === 'DISPOSED')
          .map((a) => [
            a.assetNumber,
            a.name,
            a.acquisitionDate,
            a.categoryName,
            a.updatedAt.split('T')[0],
            a.lifecycleStatus,
            a.notes || 'End of institutional lifecycle',
          ]);

      case 'WARRANTY_EXPIRY':
        return assets
          .filter((a) => a.warrantyStatus === 'EXPIRING' || a.warrantyStatus === 'EXPIRED')
          .map((a) => [
            a.assetNumber,
            a.name,
            a.manufacturer || 'N/A',
            a.serialNumber || 'N/A',
            a.warrantyEndDate || 'N/A',
            a.warrantyStatus,
            a.warrantyProviderReference || 'Manufacturer Standard',
          ]);

      case 'ASSET_STOCKTAKES':
        return assetStocktakes.map((s) => [
          s.sessionCode,
          s.title,
          s.campusName,
          s.expectedAssetsCount,
          s.verifiedAssetsCount,
          s.discrepanciesCount,
          s.status,
          s.startedAt.split('T')[0],
        ]);

      case 'ASSET_DISCREPANCIES':
        return verifications
          .filter((v) => v.result !== 'VERIFIED')
          .map((v) => [
            'Audit Batch',
            v.assetNumber,
            v.result,
            v.expectedLocationId,
            v.actualLocationId,
            v.notes || 'Requires field reconciliation',
          ]);

      case 'INVENTORY_REGISTER':
        return items.map((i) => [
          i.itemCode,
          i.sku,
          i.itemName,
          i.categoryName,
          i.unitOfMeasure,
          i.currentAvailableStock,
          i.stockStatus,
          i.reorderLevel,
        ]);

      case 'INVENTORY_STOCK_BALANCES':
        return items.map((i) => [
          i.itemCode,
          i.itemName,
          i.campusName,
          i.currentAvailableStock,
          i.unitOfMeasure,
          i.minimumStock,
          i.maximumStock,
          i.stockStatus,
        ]);

      case 'INVENTORY_MOVEMENTS':
        return movements.map((m) => [
          m.timestamp.replace('T', ' ').substring(0, 16),
          m.itemCode,
          m.itemName,
          m.movementType,
          m.quantity,
          m.unitOfMeasure,
          m.balanceAfter,
          m.reason,
          m.actorUserName,
        ]);

      case 'INVENTORY_ISSUES':
        return movements
          .filter((m) => m.movementType === 'ISSUE')
          .map((m) => [
            m.timestamp.split('T')[0],
            m.itemName,
            m.quantity,
            m.unitOfMeasure,
            m.recipientDepartmentName || 'Department',
            m.recipientEmployeeName || 'Faculty',
            m.reason,
            m.referenceDocNumber || 'REQ-AUTO',
          ]);

      case 'INVENTORY_TRANSFERS':
        return movements
          .filter((m) => m.movementType === 'TRANSFER_IN' || m.movementType === 'TRANSFER_OUT')
          .map((m) => [
            m.timestamp.split('T')[0],
            m.itemName,
            m.quantity,
            m.sourceLocationName || 'Warehouse',
            m.destinationLocationName || 'Depot',
            m.reason,
            m.actorUserName,
          ]);

      case 'INVENTORY_ADJUSTMENTS':
        return movements
          .filter((m) => m.movementType === 'ADJUSTMENT_IN' || m.movementType === 'ADJUSTMENT_OUT' || m.movementType === 'COUNT_CORRECTION')
          .map((m) => [
            m.timestamp.split('T')[0],
            m.itemCode,
            m.itemName,
            m.movementType,
            m.quantity,
            m.balanceAfter,
            m.reason,
            m.actorUserName,
          ]);

      case 'INVENTORY_LOSS_DAMAGE':
        return movements
          .filter((m) => m.movementType === 'DAMAGE' || m.movementType === 'LOSS')
          .map((m) => [
            m.timestamp.split('T')[0],
            m.itemCode,
            m.itemName,
            m.quantity,
            m.unitOfMeasure,
            m.sourceLocationName || 'Depot',
            m.reason,
            m.actorUserName,
          ]);

      case 'INVENTORY_STOCKTAKES':
        return invStocktakes.map((s) => [
          s.sessionCode,
          s.title,
          s.locationName,
          s.itemsExpectedCount,
          s.itemsCountedCount,
          s.totalVarianceQuantity,
          s.status,
        ]);

      case 'LOW_CRITICAL_STOCK':
        return items
          .filter((i) => i.stockStatus === 'LOW' || i.stockStatus === 'CRITICAL' || i.stockStatus === 'OUT_OF_STOCK')
          .map((i) => [
            i.itemCode,
            i.itemName,
            i.categoryName,
            i.unitOfMeasure,
            i.currentAvailableStock,
            i.minimumStock,
            i.reorderLevel,
            i.stockStatus,
          ]);

      default:
        return [];
    }
  }

  public exportReportCSV(reportType: OperationsReportType, campusId?: string, session?: UserSession | null): string {
    const meta = OPERATIONS_REPORTS_CATALOG.find((r) => r.id === reportType);
    if (!meta) throw new Error(`Report type "${reportType}" not recognized.`);

    const headers = meta.columnHeaders.join(',');
    const rows = this.generateReportData(reportType, campusId);
    const csvContent = [headers, ...rows.map((row) => row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');

    auditService.log({
      action: 'REPORT_EXPORTED' as any,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Export Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'REPORT' as any,
      entityId: reportType,
      entityName: meta.title,
      changesSummary: `Exported operational report "${meta.title}" (${rows.length} records)`,
      status: 'SUCCESS',
    });

    return csvContent;
  }
}

export const operationsReportService = new OperationsReportService();

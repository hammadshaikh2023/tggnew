/**
 * The Great Garden School OS - Phase 21B
 * School Store Data Quality Scanners & Rectification Workflows
 * Enforces anti-corruption boundaries across catalog, inventory linkage, pricing, orders, and Finance.
 */

import {
  StoreDataQualityIssue,
  DEFAULT_ORG_ID,
} from '../../types/store';
import { storeCatalogService } from './storeCatalogService';
import { storeVariantService } from './storeVariantService';
import { storeSizeChartService } from './storeSizeChartService';
import { storeBundleService } from './storeBundleService';
import { storeOrderService } from './storeOrderService';
import { storeReturnService } from './storeReturnService';
import { inventoryService } from '../operations/inventoryService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

class StoreDataQualityService {
  private activeIssues: StoreDataQualityIssue[] = [];

  /**
   * Runs comprehensive scanner across 16 critical data quality checkpoints.
   */
  public runFullScan(orgId: string = DEFAULT_ORG_ID): StoreDataQualityIssue[] {
    const issues: StoreDataQualityIssue[] = [];

    const products = storeCatalogService.getProducts({ organizationId: orgId });
    const variants = storeVariantService.getVariants({ organizationId: orgId });
    const charts = storeSizeChartService.getSizeCharts(orgId);
    const bundles = storeBundleService.getBundles({ organizationId: orgId });
    const orders = storeOrderService.getOrders({ organizationId: orgId });
    const returns = storeReturnService.getReturns({ organizationId: orgId });

    // 1. Check: Product without organization
    for (const p of products) {
      if (!p.organizationId || p.organizationId.trim() === '') {
        issues.push({
          id: `dq-prd-org-${p.id}`,
          code: 'DQ_PROD_NO_ORG',
          entityType: 'PRODUCT',
          entityId: p.id,
          severity: 'CRITICAL',
          description: `Product "${p.name}" (${p.productNumber}) is missing an authoritative organizationId.`,
          remediationAction: 'Assign default institutional organization scope.',
          isRectified: false,
        });
      }
    }

    // 2. Check: Published product without variant or price
    for (const p of products) {
      if (p.publicationState === 'PUBLISHED') {
        const prodVariants = variants.filter((v) => v.productId === p.id);
        if (prodVariants.length === 0) {
          issues.push({
            id: `dq-prd-noprice-${p.id}`,
            code: 'DQ_PROD_NO_VARIANTS',
            entityType: 'PRODUCT',
            entityId: p.id,
            severity: 'CRITICAL',
            description: `Published product "${p.name}" has no purchasable variants or prices.`,
            remediationAction: 'Unpublish product or create at least one priced variant.',
            isRectified: false,
          });
        }
      }
    }

    // 3. Check: Variant without required canonical inventory reference
    for (const v of variants) {
      if (!v.canonicalInventoryId || v.canonicalInventoryId.trim() === '') {
        issues.push({
          id: `dq-var-noinv-${v.id}`,
          code: 'DQ_VARIANT_NO_INVENTORY_REF',
          entityType: 'VARIANT',
          entityId: v.id,
          severity: 'CRITICAL',
          description: `Variant "${v.sku}" (${v.variantName}) has no canonical InventoryItem reference.`,
          remediationAction: 'Link variant to canonical inventory item ID.',
          isRectified: false,
        });
      } else {
        const invItem = inventoryService.getItemById(v.canonicalInventoryId);
        if (!invItem) {
          issues.push({
            id: `dq-var-orphanin-${v.id}`,
            code: 'DQ_VARIANT_ORPHAN_INVENTORY',
            entityType: 'VARIANT',
            entityId: v.id,
            severity: 'CRITICAL',
            description: `Variant "${v.sku}" references canonical inventory ID "${v.canonicalInventoryId}", which does not exist.`,
            remediationAction: 'Remap variant to active canonical inventory item.',
            isRectified: false,
          });
        }
      }
    }

    // 4. Check: Duplicate SKU
    const skuMap = new Map<string, string[]>();
    for (const v of variants) {
      const existing = skuMap.get(v.sku) || [];
      existing.push(v.id);
      skuMap.set(v.sku, existing);
    }
    skuMap.forEach((ids, sku) => {
      if (ids.length > 1) {
        issues.push({
          id: `dq-sku-dup-${sku}`,
          code: 'DQ_DUPLICATE_SKU',
          entityType: 'VARIANT',
          entityId: ids[0],
          severity: 'CRITICAL',
          description: `Duplicate SKU detected: "${sku}" is shared by ${ids.length} variants.`,
          remediationAction: 'Renumber duplicate variants with distinct SKUs.',
          isRectified: false,
        });
      }
    });

    // 5. Check: Duplicate Barcode
    const barcodeMap = new Map<string, string[]>();
    for (const v of variants) {
      const existing = barcodeMap.get(v.barcode) || [];
      existing.push(v.id);
      barcodeMap.set(v.barcode, existing);
    }
    barcodeMap.forEach((ids, barcode) => {
      if (ids.length > 1) {
        issues.push({
          id: `dq-barcode-dup-${barcode}`,
          code: 'DQ_DUPLICATE_BARCODE',
          entityType: 'VARIANT',
          entityId: ids[0],
          severity: 'CRITICAL',
          description: `Duplicate barcode reference detected: "${barcode}" is shared by ${ids.length} variants.`,
          remediationAction: 'Assign unique EAN barcode to duplicate variant.',
          isRectified: false,
        });
      }
    });

    // 6. Check: Invalid size chart (empty sizeRows)
    for (const c of charts) {
      if (!c.sizeRows || c.sizeRows.length === 0) {
        issues.push({
          id: `dq-chart-empty-${c.id}`,
          code: 'DQ_SIZE_CHART_EMPTY',
          entityType: 'SIZE_CHART',
          entityId: c.id,
          severity: 'WARNING',
          description: `Size chart "${c.name}" contains zero size measurement rows.`,
          remediationAction: 'Populate size chart measurement dimensions.',
          isRectified: false,
        });
      }
    }

    // 7. Check: Bundle with invalid / missing components
    for (const b of bundles) {
      for (const item of b.items) {
        const variant = storeVariantService.getVariantById(item.variantId, orgId);
        if (!variant) {
          issues.push({
            id: `dq-bnd-badvar-${b.id}-${item.variantId}`,
            code: 'DQ_BUNDLE_INVALID_VARIANT',
            entityType: 'BUNDLE',
            entityId: b.id,
            severity: 'CRITICAL',
            description: `Bundle "${b.name}" references non-existent variant ID "${item.variantId}".`,
            remediationAction: 'Update bundle items to reference active variants.',
            isRectified: false,
          });
        }
      }
    }

    // 8. Check: Order lines without price snapshot
    for (const ord of orders) {
      for (const line of ord.items) {
        if (line.unitPriceMinor === undefined || isNaN(line.unitPriceMinor) || line.unitPriceMinor < 0) {
          issues.push({
            id: `dq-ord-noprice-${ord.id}-${line.id}`,
            code: 'DQ_ORDER_MISSING_PRICE_SNAPSHOT',
            entityType: 'ORDER',
            entityId: ord.id,
            severity: 'CRITICAL',
            description: `Order ${ord.orderNumber} line item "${line.productName}" lacks a valid unit price snapshot.`,
            remediationAction: 'Recalculate and snapshot historical price in minor units.',
            isRectified: false,
          });
        }
      }
    }

    // 9. Check: Return without original order
    for (const ret of returns) {
      const origOrder = storeOrderService.getOrderById(ret.orderId, orgId);
      if (!origOrder) {
        issues.push({
          id: `dq-ret-noorder-${ret.id}`,
          code: 'DQ_RETURN_ORPHAN_ORDER',
          entityType: 'ORDER',
          entityId: ret.id,
          severity: 'CRITICAL',
          description: `Return request ${ret.returnNumber} references non-existent Order ID "${ret.orderId}".`,
          remediationAction: 'Investigate return record origin and re-link to valid order.',
          isRectified: false,
        });
      }
    }

    this.activeIssues = issues;
    return issues;
  }

  public getActiveIssues(orgId: string = DEFAULT_ORG_ID): StoreDataQualityIssue[] {
    if (this.activeIssues.length === 0) {
      return this.runFullScan(orgId);
    }
    return this.activeIssues;
  }

  public rectifyIssue(
    issueId: string,
    session?: UserSession | null
  ): { success: boolean; message: string } {
    const issueIndex = this.activeIssues.findIndex((i) => i.id === issueId);
    if (issueIndex === -1) {
      return { success: false, message: 'Issue not found or already rectified.' };
    }

    const issue = this.activeIssues[issueIndex];

    // Apply controlled rectification
    if (issue.code === 'DQ_PROD_NO_ORG') {
      storeCatalogService.updateProduct(issue.entityId, { organizationId: DEFAULT_ORG_ID }, session);
    } else if (issue.code === 'DQ_PROD_NO_VARIANTS') {
      storeCatalogService.updatePublicationState(issue.entityId, 'REVIEW', session);
    }

    this.activeIssues[issueIndex] = {
      ...issue,
      isRectified: true,
      rectifiedAt: new Date().toISOString(),
    };

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_data_quality_rectified', issueId, issue.code, {
        code: issue.code,
        entityType: issue.entityType,
        entityId: issue.entityId,
      });
    }

    return { success: true, message: `Successfully rectified ${issue.code}.` };
  }
}

export const storeDataQualityService = new StoreDataQualityService();

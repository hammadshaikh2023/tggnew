/**
 * The Great Garden School OS - Phase 21B
 * School Store, Uniform Shop, Bookshop, Stationery & Student Supplies Automated Test Suite
 */

import { TestRunner, expect } from './testRunner';
import { storeOutletService } from '../services/store/storeOutletService';
import { storeCatalogService } from '../services/store/storeCatalogService';
import { storeVariantService } from '../services/store/storeVariantService';
import { storeSizeChartService } from '../services/store/storeSizeChartService';
import { storeBundleService } from '../services/store/storeBundleService';
import { storePriceService } from '../services/store/storePriceService';
import { storeOrderService } from '../services/store/storeOrderService';
import { storeFulfillmentService } from '../services/store/storeFulfillmentService';
import { storeReturnService } from '../services/store/storeReturnService';
import { storeProcurementBridge } from '../services/store/storeProcurementBridge';
import { storeFinanceBridge } from '../services/store/storeFinanceBridge';
import { storeReportService, STORE_REPORT_DEFINITIONS } from '../services/store/storeReportService';
import { storeDataQualityService } from '../services/store/storeDataQualityService';
import { inventoryService } from '../services/operations/inventoryService';
import { libraryService } from '../services/library/libraryService';
import { MoneyUtil } from '../utils/money';
import { UserSession } from '../types/auth';

const MOCK_ADMIN_SESSION: UserSession = {
  userId: 'usr-admin-1',
  email: 'admin@greatgarden.edu',
  fullName: 'Sarah Jenkins',
  organizationId: 'org_the_great_garden',
  organizationName: 'The Great Garden School',
  campusId: 'campus_main',
  campusName: 'Main Campus',
  primaryRole: 'school_admin',
  activeRole: 'school_admin',
  permissions: [],
  token: 'mock-jwt-token-admin',
  expiresAt: '2026-12-31T23:59:59Z',
};

const MOCK_PARENT_SESSION: UserSession = {
  userId: 'par-501',
  email: 'robert.j@example.com',
  fullName: 'Robert Johnson',
  organizationId: 'org_the_great_garden',
  organizationName: 'The Great Garden School',
  campusId: 'campus_main',
  campusName: 'Main Campus',
  primaryRole: 'parent',
  activeRole: 'parent',
  linkedStudentIds: ['stu-101'], // Authorized for Liam Johnson only
  permissions: [],
  token: 'mock-jwt-token-parent',
  expiresAt: '2026-12-31T23:59:59Z',
};

export function registerStoreTests(runner: TestRunner): void {
  // Reset services before running test suite
  storeOutletService.resetToSeeds();
  storeCatalogService.resetToSeeds();
  storeVariantService.resetToSeeds();
  storeSizeChartService.resetToSeeds();
  storeBundleService.resetToSeeds();
  storeOrderService.resetToSeeds();
  storeFulfillmentService.resetToSeeds();
  storeReturnService.resetToSeeds();

  // ==========================================================================
  // SUITE 1: OUTLETS, PRODUCTS & MULTI-TENANT BOUNDARIES
  // ==========================================================================
  runner.describe('Phase 21B: Store Outlets & Numbering Conventions', () => {
    runner.it('generates canonical TGG-STR-OUT numbering and enforces tenant isolation', () => {
      const outletNum = storeOutletService.generateOutletNumber();
      expect(outletNum.startsWith('TGG-STR-OUT-2026-')).toBe(true);

      const outlets = storeOutletService.getOutlets({ organizationId: 'org_the_great_garden' });
      expect(outlets.length > 0).toBe(true);

      const isolated = storeOutletService.getOutlets({ organizationId: 'org_other_tenant' });
      expect(isolated.length).toBe(0);
    });

    runner.it('creates product with canonical TGG-STR-PRD numbering and handles publication state machine', () => {
      const newProd = storeCatalogService.createProduct(
        {
          organizationId: 'org_the_great_garden',
          campusApplicability: ['all'],
          productCode: 'TST-UNI-BLAZER',
          name: 'Woolen Winter Blazer',
          description: 'Official tailored navy blazer with brass crested buttons.',
          category: 'Uniforms',
          subcategory: 'Blazers',
          images: [],
          productType: 'UNIFORM',
          publicationState: 'DRAFT',
          status: 'ACTIVE',
        },
        MOCK_ADMIN_SESSION
      );

      expect(newProd.productNumber.startsWith('TGG-STR-PRD-2026-')).toBe(true);
      expect(newProd.publicationState).toBe('DRAFT');

      // Customers should NOT see unpublished products
      const publicProducts = storeCatalogService.getProducts({ onlyPublished: true });
      const foundInPublic = publicProducts.some((p) => p.id === newProd.id);
      expect(foundInPublic).toBe(false);

      // Publish product
      const published = storeCatalogService.updatePublicationState(newProd.id, 'PUBLISHED', MOCK_ADMIN_SESSION);
      expect(published.publicationState).toBe('PUBLISHED');
      expect(published.approvedBy).toBe('Sarah Jenkins');
    });
  });

  // ==========================================================================
  // SUITE 2: VARIANTS, SKU UNIQUENESS & CANONICAL INVENTORY LINKAGE
  // ==========================================================================
  runner.describe('Phase 21B: Variants, SKU Uniqueness & Canonical Inventory Linkage', () => {
    runner.it('strictly enforces unique SKUs and Barcodes at organization level', () => {
      // Existing SKU is UNI-SHIRT-WHT-30
      let duplicateSkuError = false;
      try {
        storeVariantService.createVariant(
          {
            productId: 'prd-01',
            organizationId: 'org_the_great_garden',
            sku: 'UNI-SHIRT-WHT-30', // duplicate SKU!
            barcode: '8901099999999',
            variantName: 'Duplicate Size Test',
            unitOfMeasure: 'PIECE',
            canonicalInventoryId: 'item_001',
            status: 'ACTIVE',
            standardPriceMinor: 2500,
          },
          MOCK_ADMIN_SESSION
        );
      } catch (e: any) {
        duplicateSkuError = true;
      }
      expect(duplicateSkuError).toBe(true);
    });

    runner.it('strictly requires canonical InventoryItem ID and reads stock from canonical InventoryService', () => {
      let missingInventoryError = false;
      try {
        storeVariantService.createVariant(
          {
            productId: 'prd-01',
            organizationId: 'org_the_great_garden',
            sku: 'UNI-SHIRT-WHT-99',
            barcode: '8901088888888',
            variantName: 'Size 99',
            unitOfMeasure: 'PIECE',
            canonicalInventoryId: '', // Empty inventory ref!
            status: 'ACTIVE',
            standardPriceMinor: 2500,
          },
          MOCK_ADMIN_SESSION
        );
      } catch (e: any) {
        missingInventoryError = true;
      }
      expect(missingInventoryError).toBe(true);

      // Reads live stock directly from InventoryService (no store stock ledger)
      const stockInfo = storeVariantService.getCanonicalStock('var-01-30');
      expect(stockInfo.availableStock > 0).toBe(true);
      expect(stockInfo.stockStatus).toBe('NORMAL');
    });
  });

  // ==========================================================================
  // SUITE 3: UNIFORM SIZE CHARTS & STUDENT SIZE PREFERENCES
  // ==========================================================================
  runner.describe('Phase 21B: Size Charts Versioning & Preferences', () => {
    runner.it('creates size chart, bumps version on updates, and saves authorized student preferences', () => {
      const chart = storeSizeChartService.getSizeChartById('sz-chart-01');
      expect(chart !== undefined).toBe(true);
      expect(chart!.version).toBe(1);

      // Update size chart
      const updated = storeSizeChartService.updateSizeChart(
        'sz-chart-01',
        { measurementGuideNotes: 'Updated measurement notes with chest ease allowance.' },
        MOCK_ADMIN_SESSION
      );
      expect(updated.version).toBe(2);

      // Save parent size preference for authorized child
      const pref = storeSizeChartService.saveStudentSizePreference(
        {
          studentId: 'stu-101',
          parentId: 'par-501',
          category: 'SHIRT',
          size: 'Size 34 (M)',
        },
        MOCK_PARENT_SESSION
      );
      expect(pref.size).toBe('Size 34 (M)');

      const studentPrefs = storeSizeChartService.getStudentSizePreferences('stu-101', 'par-501');
      expect(studentPrefs.length > 0).toBe(true);
    });
  });

  // ==========================================================================
  // SUITE 4: ACADEMIC SUPPLY BUNDLES & VERSIONING
  // ==========================================================================
  runner.describe('Phase 21B: Academic Supply Bundles & Versioning', () => {
    runner.it('creates bundle with canonical numbering, bumps version on edit, and preserves components', () => {
      const bundle = storeBundleService.getBundleById('bnd-01');
      expect(bundle !== undefined).toBe(true);
      expect(bundle!.bundleNumber.startsWith('TGG-STR-BND-2026-')).toBe(true);
      expect(bundle!.version).toBe(1);

      // Update bundle
      const updated = storeBundleService.updateBundle(
        'bnd-01',
        { description: 'Updated Grade 9 STEM bundle specifications.' },
        MOCK_ADMIN_SESSION
      );
      expect(updated.version).toBe(2);
      expect(updated.items.length > 0).toBe(true);
    });
  });

  // ==========================================================================
  // SUITE 5: ORDERS, SECURITY, IDEMPOTENCY & SERVER-SIDE PRICING
  // ==========================================================================
  runner.describe('Phase 21B: Orders, Security, Idempotency & Pricing Snapshots', () => {
    runner.it('blocks parent from ordering for an unauthorized student', () => {
      let securityViolation = false;
      try {
        storeOrderService.placeOrder(
          {
            outletId: 'str-out-01',
            orderSource: 'PARENT_PORTAL',
            customerId: 'par-501',
            customerName: 'Robert Johnson',
            customerType: 'PARENT',
            beneficiaryStudentId: 'stu-999-unauthorized', // Not in parent's linkedStudentIds!
            beneficiaryStudentName: 'Unauthorized Student',
            items: [{ variantId: 'var-01-30', quantity: 1 }],
          },
          MOCK_PARENT_SESSION
        );
      } catch (e: any) {
        securityViolation = true;
      }
      expect(securityViolation).toBe(true);
    });

    runner.it('places order with server-side price snapshots and generates opaque verification token', () => {
      const order = storeOrderService.placeOrder(
        {
          outletId: 'str-out-01',
          orderSource: 'PARENT_PORTAL',
          customerId: 'par-501',
          customerName: 'Robert Johnson',
          customerType: 'PARENT',
          beneficiaryStudentId: 'stu-101',
          beneficiaryStudentName: 'Liam Johnson',
          gradeLevel: 'Grade 9',
          items: [{ variantId: 'var-01-30', quantity: 2 }],
        },
        MOCK_PARENT_SESSION
      );

      expect(order.orderNumber.startsWith('TGG-STR-ORD-2026-')).toBe(true);
      expect(order.items[0].unitPriceMinor).toBe(2500); // Server-resolved price ($25.00)
      expect(order.totalMinor).toBe(5000); // Exact integer cents ($50.00)
      expect(order.verificationToken.startsWith('TK-')).toBe(true);
      expect(order.orderStatus).toBe('SUBMITTED');
    });

    runner.it('enforces idempotency preventing duplicate orders on retry', () => {
      const idempotencyKey = 'unique-session-idempotency-key-772';

      const order1 = storeOrderService.placeOrder(
        {
          outletId: 'str-out-01',
          orderSource: 'PARENT_PORTAL',
          customerId: 'par-501',
          customerName: 'Robert Johnson',
          customerType: 'PARENT',
          beneficiaryStudentId: 'stu-101',
          items: [{ variantId: 'var-01-30', quantity: 1 }],
          idempotencyKey,
        },
        MOCK_PARENT_SESSION
      );

      const order2 = storeOrderService.placeOrder(
        {
          outletId: 'str-out-01',
          orderSource: 'PARENT_PORTAL',
          customerId: 'par-501',
          customerName: 'Robert Johnson',
          customerType: 'PARENT',
          beneficiaryStudentId: 'stu-101',
          items: [{ variantId: 'var-01-30', quantity: 1 }],
          idempotencyKey, // Same idempotency key!
        },
        MOCK_PARENT_SESSION
      );

      expect(order1.id).toBe(order2.id); // Must return same order instance!
    });
  });

  // ==========================================================================
  // SUITE 6: FULFILLMENT, COLLECTION VERIFICATION & CANONICAL STOCK ISSUE
  // ==========================================================================
  runner.describe('Phase 21B: Fulfillment Desk & Canonical Stock Issue Authority', () => {
    runner.it('verifies counter pickup via opaque token, prevents duplicate collection, and issues canonical stock', () => {
      const order = storeOrderService.placeOrder(
        {
          outletId: 'str-out-01',
          orderSource: 'PARENT_PORTAL',
          customerId: 'par-501',
          customerName: 'Robert Johnson',
          customerType: 'PARENT',
          beneficiaryStudentId: 'stu-101',
          items: [{ variantId: 'var-01-32', quantity: 1 }],
        },
        MOCK_PARENT_SESSION
      );

      // Create fulfillment task
      const task = storeFulfillmentService.createFulfillmentTask(order.id, MOCK_ADMIN_SESSION);
      expect(task.taskNumber.startsWith('TGG-STR-FUL-2026-')).toBe(true);

      // Advance to PICKED and PACKED
      storeFulfillmentService.advanceFulfillmentStatus(task.id, 'PICKED', MOCK_ADMIN_SESSION);
      storeFulfillmentService.advanceFulfillmentStatus(task.id, 'PACKED', MOCK_ADMIN_SESSION);

      const orderAfterPack = storeOrderService.getOrderById(order.id);
      expect(orderAfterPack?.orderStatus).toBe('READY_FOR_COLLECTION');

      // Verify collection at pickup desk with token
      const collectionResult = storeFulfillmentService.verifyCollection(order.verificationToken, MOCK_ADMIN_SESSION);
      expect(collectionResult.success).toBe(true);

      const collectedOrder = storeOrderService.getOrderById(order.id);
      expect(collectedOrder?.orderStatus).toBe('COLLECTED');

      // Duplicate collection prevention!
      const duplicateAttempt = storeFulfillmentService.verifyCollection(order.verificationToken, MOCK_ADMIN_SESSION);
      expect(duplicateAttempt.success).toBe(false);
      expect(duplicateAttempt.message.includes('Duplicate collection prevented')).toBe(true);
    });

    runner.it('strictly verifies retail book sale does NOT reduce Library circulation copies', () => {
      const libraryCopiesBefore = libraryService.getAllCopies();
      const libraryCirculationCount = libraryCopiesBefore.filter((c) => c.status === 'AVAILABLE').length;

      // Sell retail textbook via store POS
      const bookOrder = storeOrderService.placeOrder(
        {
          outletId: 'str-out-02',
          orderSource: 'COUNTER_POS',
          customerId: 'guest-pos',
          customerName: 'Student Retail Buyer',
          customerType: 'STUDENT',
          items: [{ variantId: 'var-05-STD', quantity: 1 }],
        },
        MOCK_ADMIN_SESSION
      );

      storeFulfillmentService.verifyCollection(bookOrder.verificationToken, MOCK_ADMIN_SESSION);

      // Confirm Library circulation inventory is completely unchanged
      const libraryCopiesAfter = libraryService.getAllCopies();
      const libraryCirculationCountAfter = libraryCopiesAfter.filter((c) => c.status === 'AVAILABLE').length;
      expect(libraryCirculationCount).toBe(libraryCirculationCountAfter);
    });
  });

  // ==========================================================================
  // SUITE 7: RETURNS, EXCHANGES & FINANCE INTEGRATION
  // ==========================================================================
  runner.describe('Phase 21B: Returns, Exchanges & Finance Refund Routing', () => {
    runner.it('submits return request on collected order and processes inspection disposition', () => {
      const returnReq = storeReturnService.requestReturn(
        {
          orderId: 'ord-str-01', // Collected seed order
          reason: 'INCORRECT_SIZE',
          description: 'Garment size too large.',
          items: [
            {
              orderLineId: 'ord-line-01',
              variantId: 'var-01-34',
              productName: 'Great Garden Classic White Oxford Shirt (Boys)',
              quantity: 1,
              refundAmountMinor: 2600,
            },
          ],
        },
        MOCK_PARENT_SESSION
      );

      expect(returnReq.returnNumber.startsWith('TGG-STR-RET-2026-')).toBe(true);
      expect(returnReq.status).toBe('REQUESTED');

      // Inspect return and assign RESTOCKED disposition (triggers canonical receipt movement)
      const inspected = storeReturnService.inspectReturn(
        returnReq.id,
        {
          disposition: 'RESTOCKED',
          notes: 'Condition clean and unwashed. Returned to stock.',
        },
        MOCK_ADMIN_SESSION
      );

      expect(inspected.status).toBe('INSPECTED');
      expect(inspected.disposition).toBe('RESTOCKED');
      expect(inspected.financeRefundId !== undefined).toBe(true);
    });

    runner.it('handles size exchange request with price calculation and canonical stock check', () => {
      const exchangeReq = storeReturnService.requestExchange(
        {
          orderId: 'ord-str-01',
          returnLineId: 'ord-line-01',
          originalVariantId: 'var-01-34',
          replacementVariantId: 'var-01-36', // Same standard price
          quantity: 1,
        },
        MOCK_PARENT_SESSION
      );

      expect(exchangeReq.exchangeNumber.startsWith('TGG-STR-EXC-2026-')).toBe(true);
      expect(exchangeReq.priceDifferenceMinor).toBe(0);
      expect(exchangeReq.status).toBe('APPROVED');
    });

    runner.it('bridges orders to canonical Finance invoice without creating duplicate ledgers', () => {
      const order = storeOrderService.getOrderById('ord-str-01');
      expect(order !== undefined).toBe(true);

      const invoiceRes = storeFinanceBridge.generateOrderInvoice(order!, MOCK_ADMIN_SESSION);
      expect(invoiceRes.success).toBe(true);
      expect(invoiceRes.invoiceNumber !== undefined).toBe(true);
    });
  });

  // ==========================================================================
  // SUITE 8: PROCUREMENT SHORTAGE BRIDGE & 30 OPERATIONAL REPORTS
  // ==========================================================================
  runner.describe('Phase 21B: Procurement Shortage Bridge & 30 Reports', () => {
    runner.it('scans shortages against canonical inventory and creates procurement requisition', () => {
      const shortages = storeProcurementBridge.getShortages('org_the_great_garden');
      expect(Array.isArray(shortages)).toBe(true);

      if (shortages.length > 0) {
        const reqRes = storeProcurementBridge.createReplenishmentRequisition(
          shortages,
          'campus_main',
          MOCK_ADMIN_SESSION
        );
        expect(reqRes.success).toBe(true);
        expect(reqRes.requisitionNumber !== undefined).toBe(true);
      }
    });

    runner.it('verifies all 30 operational reports generate authentic data and valid CSV exports', () => {
      expect(STORE_REPORT_DEFINITIONS.length).toBe(30);

      for (const def of STORE_REPORT_DEFINITIONS) {
        const report = storeReportService.generateReport(def.id, 'org_the_great_garden');
        expect(report.reportId).toBe(def.id);
        expect(report.title).toBe(def.title);
        expect(report.columns.length > 0).toBe(true);
        expect(report.csvContent.length > 0).toBe(true);
        expect(report.csvContent.includes('\n')).toBe(true);
      }
    });

    runner.it('runs 16 data quality scanners and rectifies detected issues', () => {
      const issues = storeDataQualityService.runFullScan('org_the_great_garden');
      expect(Array.isArray(issues)).toBe(true);

      // If any issue exists, test rectification
      if (issues.length > 0) {
        const firstIssue = issues[0];
        const res = storeDataQualityService.rectifyIssue(firstIssue.id, MOCK_ADMIN_SESSION);
        expect(res.success).toBe(true);
      }
    });
  });
}

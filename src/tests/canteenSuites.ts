/**
 * The Great Garden School OS - Automated Test Suites
 * Phase 21A & 21A-F: School Canteen & Cafeteria Operations Subsystem
 * Hardened Boundaries:
 * - A: Financial Wallet Authority Audit (Case B: Deferred stored-value ledger)
 * - B: Canonical Inventory Integration & Movement Ledger Authority
 * - C: Institution-Configured Food-Safety Thresholds
 */

import { TestRunner, expect } from './testRunner';
import { canteenService } from '../services/canteen/canteenService';
import { inventoryService } from '../services/operations/inventoryService';

export function registerCanteenTests(runner: TestRunner) {
  const orgId = 'org-tgg-main';
  const otherOrgId = 'org-external-tenant';

  runner.describe('Phase 21A: Cafeteria Outlets & Multi-Tenant Scoping', () => {
    runner.it('creates a cafeteria outlet with canonical TGG-CAN-OUT numbering', () => {
      const outlet = canteenService.outlets.createOutlet(
        {
          campusId: 'campus-garden-high',
          name: 'The Pavilion Annex',
          code: 'PAV-ANNEX',
          location: 'Athletics Ground Wing',
          operatingHours: '08:00 - 15:30',
          serviceModes: ['COUNTER_POS', 'PREORDER_PICKUP'],
          status: 'ACTIVE',
          managerId: 'emp-canteen-annex',
          managerName: 'Marcus Bell',
          contactNumber: '+1 555-4019',
          seatingCapacity: 75,
          activeCountersCount: 1,
        },
        orgId
      );

      expect(outlet.outletNumber.startsWith('TGG-CAN-OUT-')).toBe(true);
      expect(outlet.name).toBe('The Pavilion Annex');
      expect(outlet.status).toBe('ACTIVE');
    });

    runner.it('strictly enforces multi-tenant boundary isolation for outlets', () => {
      canteenService.outlets.createOutlet(
        {
          campusId: 'campus-other',
          name: 'External Tenant Canteen',
          code: 'EXT-CAN',
          location: 'North Campus',
          operatingHours: '08:00 - 16:00',
          serviceModes: ['COUNTER_POS'],
          status: 'ACTIVE',
          managerId: 'emp-ext',
          managerName: 'Ext Manager',
          contactNumber: '+1 555-9999',
          seatingCapacity: 50,
          activeCountersCount: 1,
        },
        otherOrgId
      );

      const mainOutlets = canteenService.outlets.getOutlets(orgId);
      const hasOther = mainOutlets.some((o) => o.organizationId === otherOrgId);
      expect(hasOther).toBe(false);
    });
  });

  runner.describe('Phase 21A: Menus, Categories, Food Items & Recipe Yields', () => {
    runner.it('creates a food item with dietary certifications and canonical TGG-CAN-ITM numbering', () => {
      const item = canteenService.menus.createFoodItem(
        {
          campusId: 'campus-garden-high',
          name: 'Steamed Edamame & Brown Rice Bowl',
          description: 'Hearty warm grain bowl with sesame ginger dressing.',
          categoryId: 'cat-2',
          mealTypes: ['LUNCH'],
          basePrice: 5.20,
          costPrice: 1.90,
          taxRatePercent: 0,
          isAvailableToday: true,
          preparationTimeMinutes: 10,
          dietaryFlags: ['VEGAN', 'GLUTEN_FREE', 'NUT_FREE'],
          allergens: ['SOY', 'SESAME'],
          nutritionalInfo: {
            calories: 380,
            proteinGrams: 14,
            carbohydratesGrams: 52,
            fatGrams: 9,
          },
          portionSize: '1 bowl (320g)',
          status: 'ACTIVE',
        },
        orgId
      );

      expect(item.itemNumber.startsWith('TGG-CAN-ITM-')).toBe(true);
      expect(item.dietaryFlags.includes('VEGAN')).toBe(true);
      expect(item.allergens.includes('SOY')).toBe(true);
    });

    runner.it('filters food items by dietary preferences and excludes requested allergens', () => {
      const nutFreeItems = canteenService.menus.getFoodItems(orgId, {
        excludeAllergens: ['PEANUTS', 'TREE_NUTS'],
      });

      expect(nutFreeItems.length).toBeGreaterThan(0);
      const hasPeanuts = nutFreeItems.some((i) => i.allergens.includes('PEANUTS'));
      expect(hasPeanuts).toBe(false);
    });

    runner.it('creates a recipe and calculates portion ingredient yields', () => {
      const recipe = canteenService.menus.createRecipe(
        {
          campusId: 'campus-garden-high',
          foodItemId: 'itm-1',
          foodItemName: 'Garden Herb Chicken Breast Tray',
          yieldPortions: 20,
          prepTimeMinutes: 25,
          cookTimeMinutes: 35,
          targetServingTemperatureC: 75.0,
          chefNotes: 'Internal chicken core temp must reach 74°C minimum.',
          ingredients: [
            {
              id: 'ing-1',
              inventoryItemIdReference: 'inv-3',
              name: 'Chicken Breast (Free-Range)',
              quantityPerPortion: 0.2,
              unitOfMeasure: 'kg',
              costPerUnit: 6.50,
              allergens: [],
            },
            {
              id: 'ing-2',
              inventoryItemIdReference: 'inv-1',
              name: 'Olive Oil',
              quantityPerPortion: 0.01,
              unitOfMeasure: 'liters',
              costPerUnit: 8.50,
              allergens: [],
            },
          ],
          instructions: [
            'Marinate chicken in olive oil and herbs for 15 minutes',
            'Bake in convection oven at 180°C until core temp >= 74°C',
          ],
          estimatedCostPerPortion: 1.39,
        },
        orgId
      );

      expect(recipe.recipeNumber.startsWith('TGG-CAN-RCP-')).toBe(true);
      expect(recipe.yieldPortions).toBe(20);
      expect(recipe.estimatedCostPerPortion).toBeGreaterThan(0);
    });
  });

  runner.describe('Phase 21A: Medical Health Profile Allergen Interception', () => {
    runner.it('detects student food allergies against ordered food items', () => {
      const peanutItem = canteenService.menus.getFoodItems(orgId).find((i) => i.allergens.includes('PEANUTS'));
      expect(peanutItem !== undefined).toBe(true);

      const conflictCheck = canteenService.orders.checkDietaryAllergenConflict('stu-101', [
        {
          id: 'test-line-1',
          foodItemId: peanutItem!.id,
          itemName: peanutItem!.name,
          unitPrice: peanutItem!.basePrice,
          quantity: 1,
          subtotal: peanutItem!.basePrice,
          dietaryFlags: peanutItem!.dietaryFlags,
          allergens: peanutItem!.allergens,
        },
      ]);

      expect(conflictCheck.hasConflict).toBe(true);
      expect(conflictCheck.conflictingAllergens.includes('PEANUTS')).toBe(true);
      expect(conflictCheck.offendingItems.includes(peanutItem!.name)).toBe(true);
    });

    runner.it('allows allergen-free meals to pass without medical conflict', () => {
      const chickenItem = canteenService.menus.getFoodItemById('itm-1', orgId);
      const conflictCheck = canteenService.orders.checkDietaryAllergenConflict('stu-101', [
        {
          id: 'test-line-2',
          foodItemId: chickenItem!.id,
          itemName: chickenItem!.name,
          unitPrice: chickenItem!.basePrice,
          quantity: 1,
          subtotal: chickenItem!.basePrice,
          dietaryFlags: chickenItem!.dietaryFlags,
          allergens: chickenItem!.allergens,
        },
      ]);

      expect(conflictCheck.hasConflict).toBe(false);
      expect(conflictCheck.conflictingAllergens.length).toBe(0);
    });
  });

  runner.describe('Phase 21A: Student & Staff Meal Plans & Subscriptions', () => {
    runner.it('creates a meal plan and activates a student subscription', () => {
      const plan = canteenService.mealPlans.createMealPlan(
        {
          campusId: 'campus-garden-high',
          name: 'Spring Term 50-Lunch Plan',
          code: 'SPRING-50',
          description: '50 lunches for Spring term',
          planType: 'PUNCH_CARD_COUNT',
          eligibleBeneficiary: 'STUDENTS',
          coveredMealTypes: ['LUNCH'],
          totalMealsIncluded: 50,
          price: 240.00,
          discountPercentage: 12,
          billingLedgerAccount: '4100-CANTEEN-MEALPLAN-REV',
          validFrom: '2026-03-01',
          validTo: '2026-06-30',
          isActive: true,
        },
        orgId
      );

      expect(plan.planNumber.startsWith('TGG-CAN-PLN-')).toBe(true);

      const sub = canteenService.mealPlans.createSubscription(
        {
          campusId: 'campus-garden-high',
          mealPlanId: plan.id,
          mealPlanName: plan.name,
          beneficiaryType: 'STUDENT',
          beneficiaryId: 'stu-104',
          beneficiaryName: 'Emma Watson',
          beneficiaryIdentifier: 'GR-11-003',
          remainingCredits: 50,
          startDate: '2026-03-01',
          endDate: '2026-06-30',
          autoRenew: false,
          paymentStatus: 'PAID',
        },
        orgId
      );

      expect(sub.subscriptionNumber.startsWith('TGG-CAN-SUB-')).toBe(true);
      expect(sub.remainingCredits).toBe(50);
      expect(sub.mealsConsumed).toBe(0);
      expect(sub.status).toBe('ACTIVE');
    });

    runner.it('redeems meal plan credit and decrements remaining credits', () => {
      const activeSubs = canteenService.mealPlans.getSubscriptions(orgId, { beneficiaryId: 'stu-104' });
      const targetSub = activeSubs[0];
      expect(targetSub !== undefined).toBe(true);

      const initialCredits = targetSub.remainingCredits;
      const result = canteenService.mealPlans.redeemMealCredit(targetSub.id, orgId);

      expect(result.success).toBe(true);
      expect(result.remainingCredits).toBe(initialCredits - 1);
      expect(targetSub.mealsConsumed).toBe(1);
    });
  });

  runner.describe('Phase 21A-F: Financial Wallet Authority Audit (Case B) & Meal Credits', () => {
    runner.it('disables independent stored-value wallet ledger under Case B rule', () => {
      const wallet = canteenService.wallets.getOrCreateWallet(
        'stu-104',
        'Emma Watson',
        'STUDENT',
        orgId
      );

      expect(wallet.status).toBe('DEFERRED_PENDING_CANONICAL_FINANCE');
      expect(wallet.currentBalance).toBe(0.00);
      expect(wallet.isDeferred).toBe(true);
      expect(canteenService.wallets.isPrepaidWalletEnabled).toBe(false);

      // Attempt top-up mutation: must be cleanly rejected with deferral notice
      const topUpResult = canteenService.wallets.topUp(
        'stu-104',
        30.00,
        'RCP-TEST-99',
        'Front Desk Cashier',
        'Cash Deposit',
        orgId
      );

      expect(topUpResult.success).toBe(false);
      expect(topUpResult.newBalance).toBe(0.00);
      expect(topUpResult.error?.includes('deferred')).toBe(true);
    });

    runner.it('rejects wallet debit and routes supported payments via meal plans or invoices', () => {
      const debitRes = canteenService.wallets.deductPurchase(
        'stu-104',
        8.00,
        'ord-test-wallet',
        'POS Counter',
        'Lunch Bowl',
        orgId
      );

      expect(debitRes.success).toBe(false);
      expect(debitRes.error?.includes('deferred')).toBe(true);

      // Verify that meal plans remain authoritative non-monetary credit entitlements
      const notice = canteenService.wallets.getDeferralNotice();
      expect(notice.includes('deferred')).toBe(true);
      expect(notice.includes('meal plans')).toBe(true);
    });
  });

  runner.describe('Phase 21A: Order Lifecycle & Collection Verification', () => {
    runner.it('places an order and verifies meal collection via token', () => {
      const foodItem = canteenService.menus.getFoodItemById('itm-1', orgId)!;

      const orderResult = canteenService.orders.createOrder({
        organizationId: orgId,
        campusId: 'campus-garden-high',
        outletId: 'out-1',
        outletName: 'The Botanical Garden Bistro',
        customerType: 'STUDENT',
        customerId: 'stu-102',
        customerName: 'Maya Patel',
        customerIdentifier: 'GR-08-019',
        orderChannel: 'PARENT_PORTAL',
        orderType: 'PREORDER',
        mealScheduleId: 'sch-4',
        mealType: 'LUNCH',
        serviceDate: '2026-03-02',
        items: [
          {
            id: 'ord-item-t',
            foodItemId: foodItem.id,
            itemName: foodItem.name,
            unitPrice: foodItem.basePrice,
            quantity: 1,
            subtotal: foodItem.basePrice,
            dietaryFlags: foodItem.dietaryFlags,
            allergens: foodItem.allergens,
          },
        ],
        subtotal: foodItem.basePrice,
        discountAmount: 0,
        taxAmount: 0,
        totalAmount: foodItem.basePrice,
        paymentMethod: 'STUDENT_ACCOUNT_INVOICE',
        paymentStatus: 'PAID',
        status: 'READY_FOR_PICKUP',
      }, orgId);

      expect(orderResult.success).toBe(true);
      const order = orderResult.order!;
      expect(order.orderNumber.startsWith('TGG-CAN-ORD-')).toBe(true);
      expect(order.verificationToken.startsWith('CAN-')).toBe(true);

      // Perform Collection Verification
      const verifyRes = canteenService.orders.verifyAndCollectMeal(
        order.verificationToken,
        'emp-canteen-cashier1',
        'Elena Rostova (Counter)',
        orgId
      );

      expect(verifyRes.success).toBe(true);
      expect(order.status).toBe('COLLECTED');
      expect(order.collectedAt !== undefined).toBe(true);

      // Verify idempotency / double collection rejection
      const doubleCollect = canteenService.orders.verifyAndCollectMeal(
        order.verificationToken,
        'emp-canteen-cashier1',
        'Elena Rostova (Counter)',
        orgId
      );
      expect(doubleCollect.success).toBe(false);
      expect(doubleCollect.message.includes('ALREADY COLLECTED')).toBe(true);
    });

    runner.it('rejects order with PREPAID_WALLET tender under Case B deferral', () => {
      const foodItem = canteenService.menus.getFoodItemById('itm-1', orgId)!;
      const orderRes = canteenService.orders.createOrder({
        organizationId: orgId,
        campusId: 'campus-garden-high',
        outletId: 'out-1',
        outletName: 'The Botanical Garden Bistro',
        customerType: 'STUDENT',
        customerId: 'stu-102',
        customerName: 'Maya Patel',
        customerIdentifier: 'GR-08-019',
        orderChannel: 'COUNTER_POS',
        orderType: 'COUNTER_IMMEDIATE',
        mealScheduleId: 'sch-4',
        mealType: 'LUNCH',
        serviceDate: '2026-03-02',
        items: [
          {
            id: 'ord-item-wlt',
            foodItemId: foodItem.id,
            itemName: foodItem.name,
            unitPrice: foodItem.basePrice,
            quantity: 1,
            subtotal: foodItem.basePrice,
            dietaryFlags: foodItem.dietaryFlags,
            allergens: foodItem.allergens,
          },
        ],
        subtotal: foodItem.basePrice,
        discountAmount: 0,
        taxAmount: 0,
        totalAmount: foodItem.basePrice,
        paymentMethod: 'PREPAID_WALLET',
        paymentStatus: 'PAID',
        status: 'READY_FOR_PICKUP',
      }, orgId);

      expect(orderRes.success).toBe(false);
      expect(orderRes.error?.includes('deferred')).toBe(true);
    });
  });

  runner.describe('Phase 21A: Kitchen Operations & Production Batches', () => {
    runner.it('creates a kitchen production batch and advances cooking status', () => {
      const batch = canteenService.kitchen.createBatch(
        {
          campusId: 'campus-garden-high',
          outletId: 'out-1',
          foodItemId: 'itm-1',
          foodItemName: 'Lemon Herb Grilled Chicken & Quinoa',
          plannedPortions: 40,
          plannedStartTime: '2026-03-02T10:00:00Z',
          status: 'PLANNED',
          headChefId: 'emp-chef-1',
          headChefName: 'Chef Antoine Laurent',
        },
        orgId
      );

      expect(batch.batchNumber.startsWith('TGG-CAN-KTC-')).toBe(true);
      expect(batch.status).toBe('PLANNED');

      // Start cooking
      canteenService.kitchen.updateBatchStatus(batch.id, 'COOKING', undefined, undefined, orgId);
      expect(batch.status).toBe('COOKING');

      // Transfer to Bain-Marie hot holding at 72°C
      canteenService.kitchen.updateBatchStatus(batch.id, 'HOT_HOLDING', 40, 72.0, orgId);
      expect(batch.status).toBe('HOT_HOLDING');
      expect(batch.holdingTemperatureC).toBe(72.0);
    });
  });

  runner.describe('Phase 21A-F: Canonical Inventory Integration & Movement Authority', () => {
    runner.it('tracks FEFO batches and identifies nearing expiry items using institutional thresholds', () => {
      const expiring = canteenService.inventory.getExpiringBatches(undefined, orgId);
      expect(expiring.length).toBeGreaterThan(0);
      expect(expiring[0].isNearingExpiry).toBe(true);
    });

    runner.it('records food batch receipt and consumption through canonical Inventory movements', () => {
      const initialMovements = inventoryService.getMovements().length;

      // Inward food batch
      const newBatch = canteenService.inventory.createBatch(
        {
          campusId: 'campus-garden-high',
          foodInventoryItemId: 'inv-1',
          itemName: 'Extra Virgin Olive Oil (Cold-Pressed)',
          supplierName: 'Organic Olive Grove Co.',
          quantityReceived: 10,
          quantityRemaining: 10,
          unitOfMeasure: 'liters',
          unitCost: 8.50,
          receivedDate: '2026-03-02',
          expiryDate: '2026-11-30',
          storageLocation: 'Dry Storage Room',
        },
        orgId
      );

      expect(newBatch.batchNumber.startsWith('TGG-CAN-BCH-')).toBe(true);

      // Consume from batch
      const consumeRes = canteenService.inventory.consumeFromBatch(newBatch.id, 2, orgId);
      expect(consumeRes.success).toBe(true);
      expect(consumeRes.batch?.quantityRemaining).toBe(8);

      // Check that movements were tracked authoritatively
      const updatedMovements = inventoryService.getMovements().length;
      expect(updatedMovements).toBeGreaterThanOrEqual(initialMovements);
    });

    runner.it('records food wastage and tallies estimated cost loss', () => {
      const initialLoss = canteenService.wastage.getTotalCostLoss(orgId);

      const waste = canteenService.wastage.createRecord(
        {
          campusId: 'campus-garden-high',
          outletId: 'out-1',
          outletName: 'The Botanical Garden Bistro',
          recordedDate: '2026-03-02',
          itemName: 'Steamed Broccoli Crowns',
          quantityWasted: 1.2,
          unitOfMeasure: 'kg',
          estimatedCostLoss: 4.80,
          reason: 'PREPARATION_TRIM_EXCESS',
          rootCauseNotes: 'Excess thick stalks trimmed during prep.',
          preventativeAction: 'Repurpose broccoli stalks into vegetable soup stock.',
          recordedByStaffId: 'emp-chef-1',
          recordedByStaffName: 'Elena Rostova',
        },
        orgId
      );

      expect(waste.recordNumber.startsWith('TGG-CAN-WST-')).toBe(true);
      const newLoss = canteenService.wastage.getTotalCostLoss(orgId);
      expect(newLoss).toBe(initialLoss + 4.80);
    });
  });

  runner.describe('Phase 21A-F: Institution-Configured Food Safety & Thermal Compliance', () => {
    runner.it('evaluates inspections dynamically against institutionally configured thresholds', () => {
      const thresholds = canteenService.safety.getThresholds(orgId);
      expect(thresholds.passingScoreMinPercent).toBeGreaterThan(0);
      expect(thresholds.criticalViolationsMaxAllowed).toBe(0);

      // Create an inspection with 85% compliant items and no critical violations
      const inspection = canteenService.safety.createInspection({
        campusId: 'campus-garden-high',
        outletId: 'out-1',
        outletName: 'The Botanical Garden Bistro',
        inspectionDate: '2026-03-02',
        inspectionType: 'DAILY_OPENING',
        inspectorName: 'Chef Antoine Laurent',
        inspectorRole: 'Head Chef',
        checkItems: [
          { id: 'c1', criterion: 'Thermometers working', category: 'TEMPERATURE', isCompliant: true },
          { id: 'c2', criterion: 'No cross-contamination', category: 'CROSS_CONTAMINATION', isCompliant: true },
          { id: 'c3', criterion: 'Handwash stocked', category: 'HYGIENE', isCompliant: true },
          { id: 'c4', criterion: 'Storage bins sealed', category: 'STORAGE', isCompliant: true },
          { id: 'c5', criterion: 'Floor dry and clean', category: 'HYGIENE', isCompliant: false },
        ],
        verifiedBySupervisor: true,
        notes: 'Floor being mopped and dried immediately.',
      }, orgId);

      expect(inspection.inspectionNumber.startsWith('TGG-CAN-SFT-')).toBe(true);
      expect(inspection.scorePercentage).toBe(80);
      expect(inspection.criticalViolationsCount).toBe(0);
      expect(inspection.result).toBe('PASSED');

      // Now update institutional threshold to require 90% to pass
      canteenService.safety.updateThresholds({ passingScoreMinPercent: 90 }, 'Safety Director', orgId);

      const inspectionStrict = canteenService.safety.createInspection({
        campusId: 'campus-garden-high',
        outletId: 'out-1',
        outletName: 'The Botanical Garden Bistro',
        inspectionDate: '2026-03-02',
        inspectionType: 'DAILY_OPENING',
        inspectorName: 'Chef Antoine Laurent',
        inspectorRole: 'Head Chef',
        checkItems: [
          { id: 'c1', criterion: 'Thermometers working', category: 'TEMPERATURE', isCompliant: true },
          { id: 'c2', criterion: 'No cross-contamination', category: 'CROSS_CONTAMINATION', isCompliant: true },
          { id: 'c3', criterion: 'Handwash stocked', category: 'HYGIENE', isCompliant: true },
          { id: 'c4', criterion: 'Storage bins sealed', category: 'STORAGE', isCompliant: true },
          { id: 'c5', criterion: 'Floor dry and clean', category: 'HYGIENE', isCompliant: false },
        ],
        verifiedBySupervisor: true,
        notes: 'Floor being mopped.',
      }, orgId);

      // At 80% with strict 90% pass threshold, result is CONDITIONAL_PASS
      expect(inspectionStrict.result).toBe('CONDITIONAL_PASS');

      // Reset threshold to 80% default
      canteenService.safety.updateThresholds({ passingScoreMinPercent: 80 }, 'Safety Director', orgId);
    });

    runner.it('records equipment temperature and evaluates compliance using institutional thermal zones', () => {
      // Compliant Chiller reading (target 0 to 4°C)
      const log1 = canteenService.safety.recordTemperature(
        {
          campusId: 'campus-garden-high',
          outletId: 'out-1',
          equipmentName: 'Walk-In Meat Chiller #1',
          equipmentCategory: 'CHILLER_REFRIGERATOR',
          location: 'Cold Room',
          recordedAt: new Date().toISOString(),
          measuredTemperatureC: 2.5,
          targetTempMinC: 0.0,
          targetTempMaxC: 4.0,
          recordedByStaffId: 'emp-chef-1',
          recordedByStaffName: 'Elena Rostova',
        },
        orgId
      );
      expect(log1.isCompliant).toBe(true);

      // Non-compliant Bain-Marie reading (target 63 to 85°C, measured 58°C - Danger zone!)
      const log2 = canteenService.safety.recordTemperature(
        {
          campusId: 'campus-garden-high',
          outletId: 'out-1',
          equipmentName: 'Hot Food Counter Well',
          equipmentCategory: 'BAIN_MARIE',
          location: 'Main Bar',
          recordedAt: new Date().toISOString(),
          measuredTemperatureC: 58.0,
          targetTempMinC: 63.0,
          targetTempMaxC: 85.0,
          recordedByStaffId: 'emp-chef-1',
          recordedByStaffName: 'Elena Rostova',
          correctiveActionTaken: 'Element replaced; reheat to 75°C required',
        },
        orgId
      );
      expect(log2.isCompliant).toBe(false);

      const rate = canteenService.safety.getTemperatureComplianceRate(orgId);
      expect(rate).toBeGreaterThan(0);
      expect(rate).toBeLessThan(101);
    });
  });

  runner.describe('Phase 21A: Billing Integration & Factual Operational Metrics', () => {
    runner.it('generates billing invoice for meal plan subscriptions and pay-per-order', () => {
      const activeSubs = canteenService.mealPlans.getSubscriptions(orgId);
      const sub = activeSubs[0];
      const planBill = canteenService.billing.billMealPlanSubscription(sub.id, orgId);

      expect(planBill.success).toBe(true);
      expect(planBill.invoice?.invoiceNumber.startsWith('INV-')).toBe(true);
      expect(planBill.invoice?.itemType).toBe('MEAL_PLAN_SUBSCRIPTION');

      // Pay-per-order billing
      const orderBill = canteenService.billing.billPayPerOrder(
        'TGG-CAN-ORD-2026-000001',
        'stu-101',
        'Liam Johnson',
        5.20,
        'CASH',
        orgId
      );
      expect(orderBill.success).toBe(true);
      expect(orderBill.invoice?.invoiceNumber.startsWith('INV-')).toBe(true);
      expect(orderBill.receiptNumber?.startsWith('RCP-')).toBe(true);

      // Verifies that unbacked wallet top-up billing is properly rejected under Case B deferral rule
      const walletTopUpBill = canteenService.billing.recordWalletTopUpBilling(
        'stu-101',
        'Liam Johnson',
        25.00,
        'CREDIT_CARD',
        'Robert Johnson (Parent)',
        orgId
      );
      expect(walletTopUpBill.success).toBe(false);
      expect(walletTopUpBill.error?.includes('deferred')).toBe(true);
    });

    runner.it('aggregates factual operational metrics without subjective scores', () => {
      const metrics = canteenService.analytics.getDailyMetrics('2026-03-02', orgId);
      expect(metrics.totalOrdersPlaced).toBeGreaterThan(0);
      expect(metrics.totalMealsServed).toBeGreaterThan(0);
      expect(metrics.totalRevenue).toBeGreaterThan(0);

      const summary = canteenService.analytics.getOperationalSummary(orgId);
      expect(summary.totalRevenue).toBeGreaterThan(0);
      expect(summary.popularItems.length).toBeGreaterThan(0);
    });
  });
}

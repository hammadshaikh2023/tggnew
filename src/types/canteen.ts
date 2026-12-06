/**
 * The Great Garden School OS - School Canteen & Cafeteria Operations
 * Phase 21A: Cafeteria Outlets, Menus & Categories, Food Items, Recipes,
 * Meal Schedules, Student & Staff Meal Plans, Prepaid Wallets & Credit,
 * Daily Orders & Preordering, Counter POS & Collection Verification,
 * Kitchen Operations & Production Batches, Dietary & Allergen Safety,
 * Food Inventory & FEFO Expiry Tracking, Wastage Recording,
 * Food Safety Checks & Temperature Logs, Procurement & Billing Integration.
 */

// ============================================================================
// 1. MEAL TYPES & DIETARY / ALLERGEN CLASSIFICATIONS
// ============================================================================

export type MealType =
  | 'BREAKFAST'
  | 'MORNING_SNACK'
  | 'LUNCH'
  | 'AFTERNOON_SNACK'
  | 'DINNER';

export type DietaryFlag =
  | 'VEGETARIAN'
  | 'VEGAN'
  | 'GLUTEN_FREE'
  | 'DAIRY_FREE'
  | 'NUT_FREE'
  | 'HALAL'
  | 'KOSHER'
  | 'EGG_FREE'
  | 'LOW_SUGAR'
  | 'DIABETIC_FRIENDLY';

export type CommonAllergen =
  | 'PEANUTS'
  | 'TREE_NUTS'
  | 'MILK'
  | 'EGGS'
  | 'FISH'
  | 'SHELLFISH'
  | 'SOY'
  | 'WHEAT'
  | 'SESAME'
  | 'MUSTARD'
  | 'CELERY'
  | 'SULFITES'
  | 'LUPIN'
  | 'MOLLUSCS';

export type FoodItemStatus = 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK' | 'DISCONTINUED';

// ============================================================================
// 2. CAFETERIA OUTLETS & FACILITIES
// ============================================================================

export type OutletServiceMode =
  | 'COUNTER_POS'
  | 'PREORDER_PICKUP'
  | 'DINE_IN'
  | 'KIOSK_EXPRESS'
  | 'STAFF_LOUNGE_DELIVERY';

export type OutletStatus = 'ACTIVE' | 'TEMPORARILY_CLOSED' | 'MAINTENANCE' | 'ARCHIVED';

export interface CafeteriaOutlet {
  id: string;
  outletNumber: string; // TGG-CAN-OUT-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  name: string;
  code: string;
  location: string;
  operatingHours: string;
  serviceModes: OutletServiceMode[];
  status: OutletStatus;
  managerId: string;
  managerName: string;
  contactNumber: string;
  seatingCapacity: number;
  activeCountersCount: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 3. MENU CATEGORIES & FOOD ITEMS
// ============================================================================

export interface MenuCategory {
  id: string;
  organizationId: string;
  campusId: string;
  name: string;
  code: string;
  description?: string;
  sortOrder: number;
  allowedMealTypes: MealType[];
  colorHex?: string;
  isActive: boolean;
}

export interface NutritionalInfo {
  calories: number; // kcal
  proteinGrams: number;
  carbohydratesGrams: number;
  fatGrams: number;
  fiberGrams?: number;
  sodiumMg?: number;
  sugarGrams?: number;
}

export interface FoodItem {
  id: string;
  itemNumber: string; // TGG-CAN-ITM-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  mealTypes: MealType[];
  basePrice: number; // Currency units (e.g. $4.50)
  costPrice: number;
  taxRatePercent: number; // e.g. 0 or 5
  isAvailableToday: boolean;
  preparationTimeMinutes: number;
  dietaryFlags: DietaryFlag[];
  allergens: CommonAllergen[];
  nutritionalInfo: NutritionalInfo;
  portionSize: string; // e.g., '1 bowl (300g)'
  recipeId?: string;
  inventoryItemIdReference?: string; // Link to canonical InventoryService item
  imageUrl?: string;
  status: FoodItemStatus;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 4. RECIPES & INGREDIENTS
// ============================================================================

export interface RecipeIngredient {
  id: string;
  inventoryItemIdReference: string;
  name: string;
  quantityPerPortion: number;
  unitOfMeasure: string; // 'kg', 'g', 'ml', 'pcs'
  costPerUnit: number;
  allergens: CommonAllergen[];
  notes?: string;
}

export interface Recipe {
  id: string;
  recipeNumber: string; // TGG-CAN-RCP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  foodItemId: string;
  foodItemName: string;
  yieldPortions: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  targetServingTemperatureC: number; // e.g., 68°C for hot food, 4°C for salad
  instructions: string[];
  ingredients: RecipeIngredient[];
  estimatedCostPerPortion: number;
  chefNotes?: string;
  lastAuditedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. MEAL SCHEDULES & ROTATIONAL MENUS
// ============================================================================

export interface MealSchedule {
  id: string;
  organizationId: string;
  campusId: string;
  name: string;
  mealType: MealType;
  startTime: string; // HH:mm format e.g. '12:00'
  endTime: string; // HH:mm format e.g. '13:30'
  orderCutoffTime: string; // HH:mm on day-of or day-before
  targetAudience: 'ALL' | 'STUDENTS_ONLY' | 'STAFF_ONLY';
  isActive: boolean;
}

export type MenuCycleType = 'DAILY' | 'WEEKLY_ROTATION' | 'SEASONAL' | 'SPECIAL_EVENT';
export type MenuStatus = 'DRAFT' | 'PUBLISHED' | 'EXPIRED' | 'ARCHIVED';

export interface CanteenMenu {
  id: string;
  menuNumber: string; // TGG-CAN-MNU-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletId: string;
  title: string;
  cycleType: MenuCycleType;
  validFrom: string; // YYYY-MM-DD
  validTo: string; // YYYY-MM-DD
  dayOfWeek?: number; // 0=Sunday, 1=Monday...
  mealScheduleId: string;
  mealType: MealType;
  foodItemIds: string[];
  status: MenuStatus;
  notes?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. MEAL PLANS & BENEFICIARY SUBSCRIPTIONS
// ============================================================================

export type MealPlanType =
  | 'TERM_SUBSCRIPTION' // All lunches for the school term
  | 'MONTHLY_UNLIMITED'
  | 'WEEKLY_PASS'
  | 'PUNCH_CARD_COUNT' // 20 meals prepaid
  | 'PREPAID_CREDIT_WALLET'; // Funds in digital wallet

export interface MealPlan {
  id: string;
  planNumber: string; // TGG-CAN-PLN-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  name: string;
  code: string;
  description: string;
  planType: MealPlanType;
  eligibleBeneficiary: 'STUDENTS' | 'STAFF' | 'ALL';
  coveredMealTypes: MealType[];
  totalMealsIncluded?: number; // For punch card / term count
  price: number;
  discountPercentage: number;
  billingLedgerAccount: string; // Finance chart of account reference
  validFrom: string;
  validTo: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionPaymentStatus = 'PAID' | 'PENDING' | 'BILLED_TO_ACCOUNT' | 'WAIVED';
export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'EXHAUSTED' | 'CANCELLED';

export interface MealPlanSubscription {
  id: string;
  subscriptionNumber: string; // TGG-CAN-SUB-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  mealPlanId: string;
  mealPlanName: string;
  beneficiaryType: 'STUDENT' | 'STAFF';
  beneficiaryId: string;
  beneficiaryName: string;
  beneficiaryIdentifier: string; // Student roll number / staff ID
  guardianId?: string; // If student
  guardianName?: string;
  remainingCredits: number;
  mealsConsumed: number;
  startDate: string;
  endDate: string;
  autoRenew: boolean;
  paymentStatus: SubscriptionPaymentStatus;
  financeInvoiceId?: string; // Canonical Finance invoice reference
  status: SubscriptionStatus;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. PREPAID WALLETS & DIGITAL ACCOUNTS
// ============================================================================

export type WalletStatus = 'ACTIVE' | 'SUSPENDED' | 'FROZEN' | 'CLOSED' | 'DEFERRED_PENDING_CANONICAL_FINANCE';

export interface CanteenWallet {
  id: string;
  walletNumber: string; // TGG-CAN-WLT-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  beneficiaryType: 'STUDENT' | 'STAFF';
  beneficiaryId: string;
  beneficiaryName: string;
  currentBalance: number;
  dailySpendLimit: number;
  todaySpent: number;
  overdraftAllowed: boolean;
  overdraftLimit: number;
  lowBalanceAlertThreshold: number;
  status: WalletStatus;
  isDeferred?: boolean;
  lastTransactionAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type WalletTransactionType =
  | 'TOP_UP'
  | 'MEAL_PURCHASE'
  | 'REFUND'
  | 'FEE_ADJUSTMENT'
  | 'OVERDRAFT_PAYBACK';

export interface WalletTransaction {
  id: string;
  transactionNumber: string; // TGG-CAN-TXN-YYYY-NNNNNN
  walletId: string;
  organizationId: string;
  campusId: string;
  beneficiaryId: string;
  type: WalletTransactionType;
  amount: number; // positive for top-up/refund, negative for spend
  balanceAfter: number;
  referenceType: 'ORDER' | 'FINANCE_PAYMENT' | 'ADMIN_OVERRIDE' | 'REFUND';
  referenceId: string;
  description: string;
  performedBy: string;
  createdAt: string;
}

// ============================================================================
// 8. ORDERS & POINT OF SALE (POS)
// ============================================================================

export type OrderChannel = 'COUNTER_POS' | 'PARENT_PORTAL' | 'STUDENT_APP' | 'KIOSK';
export type OrderType = 'PREORDER' | 'COUNTER_IMMEDIATE' | 'CATERING_EVENT';
export type OrderPaymentMethod =
  | 'PREPAID_WALLET'
  | 'MEAL_PLAN_CREDIT'
  | 'CASH'
  | 'CREDIT_CARD'
  | 'STUDENT_ACCOUNT_INVOICE';

export type OrderStatus =
  | 'PLACED'
  | 'KITCHEN_QUEUED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'COLLECTED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED' | 'PARTIALLY_REFUNDED';

export interface CanteenOrderItem {
  id: string;
  foodItemId: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  specialInstructions?: string;
  dietaryFlags: DietaryFlag[];
  allergens: CommonAllergen[];
  allergenWarningAcknowledged?: boolean;
}

export interface CanteenOrder {
  id: string;
  orderNumber: string; // TGG-CAN-ORD-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletId: string;
  outletName: string;
  customerType: 'STUDENT' | 'STAFF' | 'VISITOR';
  customerId: string;
  customerName: string;
  customerIdentifier?: string; // Roll / Emp number
  guardianId?: string; // For parent preorders
  guardianName?: string;
  orderChannel: OrderChannel;
  orderType: OrderType;
  mealScheduleId: string;
  mealType: MealType;
  serviceDate: string; // YYYY-MM-DD
  pickupTimeWindow?: string;
  items: CanteenOrderItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  verificationToken: string; // 6-digit or alpha token e.g. 'CAN-7842'
  collectedAt?: string;
  collectedByStaffId?: string;
  collectedByStaffName?: string;
  allergenAlertTriggered: boolean;
  detectedStudentAllergens?: CommonAllergen[];
  cancellationReason?: string;
  kitchenNotes?: string;
  financeReceiptReference?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 9. KITCHEN OPERATIONS & PRODUCTION BATCHES
// ============================================================================

export type KitchenBatchStatus =
  | 'PLANNED'
  | 'PREPPING'
  | 'COOKING'
  | 'HOT_HOLDING'
  | 'COMPLETED'
  | 'SHORTAGE_FLAGGED'
  | 'DISCARDED';

export interface KitchenProductionBatch {
  id: string;
  batchNumber: string; // TGG-CAN-KTC-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletId: string;
  foodItemId: string;
  foodItemName: string;
  recipeId?: string;
  plannedPortions: number;
  preparedPortions: number;
  servedPortions: number;
  wastedPortions: number;
  plannedStartTime: string;
  actualStartTime?: string;
  completionTime?: string;
  holdingTemperatureC?: number;
  status: KitchenBatchStatus;
  headChefId: string;
  headChefName: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 10. FOOD INVENTORY, BATCHES & EXPIRY TRACKING (FEFO)
// ============================================================================

export type FoodStorageType = 'DRY_STORAGE' | 'REFRIGERATED_CHILLER' | 'DEEP_FREEZE';
export type FoodBatchStatus = 'IN_USE' | 'RESERVED' | 'DEPLETED' | 'EXPIRED' | 'DISPOSED';

export interface FoodInventoryItem {
  id: string;
  itemNumber: string; // TGG-CAN-INV-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  name: string;
  category: 'DAIRY' | 'PRODUCE' | 'MEAT_POULTRY' | 'DRY_GOODS' | 'BAKERY' | 'BEVERAGES' | 'CONDIMENTS';
  canonicalInventoryId?: string; // Link to canonical InventoryService
  unitOfMeasure: string; // 'kg', 'liters', 'packs', 'cans'
  currentStock: number;
  minimumSafetyStock: number;
  reorderPoint: number;
  costPerUnit: number;
  storageType: FoodStorageType;
  preferredSupplierId?: string;
  preferredSupplierName?: string;
  allergensContained: CommonAllergen[];
  createdAt: string;
  updatedAt: string;
}

export interface FoodInventoryBatch {
  id: string;
  batchNumber: string; // TGG-CAN-BCH-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  foodInventoryItemId: string;
  itemName: string;
  supplierId?: string;
  supplierName?: string;
  procurementOrderId?: string; // Link to canonical PurchaseOrder
  quantityReceived: number;
  quantityRemaining: number;
  unitOfMeasure: string;
  unitCost: number;
  receivedDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  temperatureAtReceivingC?: number;
  storageLocation: string;
  status: FoodBatchStatus;
  isNearingExpiry: boolean; // Flagged when <= 3 days to expiry
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 11. FOOD WASTAGE RECORDING
// ============================================================================

export type WastageReason =
  | 'SPOILED_OR_EXPIRED'
  | 'PREPARATION_TRIM_EXCESS'
  | 'COOKING_OVERDONE'
  | 'OVERPRODUCTION_UNSERVED'
  | 'PLATE_SCRAP_STUDENT'
  | 'EQUIPMENT_FAILURE'
  | 'CONTAMINATION_RISK';

export interface FoodWastageRecord {
  id: string;
  recordNumber: string; // TGG-CAN-WST-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletId: string;
  outletName: string;
  recordedDate: string; // YYYY-MM-DD
  foodItemId?: string;
  foodInventoryItemId?: string;
  itemName: string;
  quantityWasted: number;
  unitOfMeasure: string;
  estimatedCostLoss: number;
  reason: WastageReason;
  rootCauseNotes: string;
  preventativeAction: string;
  recordedByStaffId: string;
  recordedByStaffName: string;
  authorizedByStaffId?: string;
  authorizedByStaffName?: string;
  status: 'PENDING_REVIEW' | 'VERIFIED' | 'DISPOSED';
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 12. FOOD SAFETY, HACCP CHECKS & TEMPERATURE LOGS
// ============================================================================

export type InspectionType = 'DAILY_OPENING' | 'DAILY_CLOSING' | 'WEEKLY_HACCP' | 'HEALTH_AUTHORITY';
export type InspectionResult = 'PASSED' | 'CONDITIONAL_PASS' | 'FAILED';

export interface SafetyCheckItem {
  id: string;
  criterion: string;
  category: 'HYGIENE' | 'TEMPERATURE' | 'CROSS_CONTAMINATION' | 'STORAGE' | 'PEST_CONTROL';
  isCompliant: boolean;
  notes?: string;
  correctiveActionRequired?: string;
}

export interface FoodSafetyInspection {
  id: string;
  inspectionNumber: string; // TGG-CAN-SFT-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletId: string;
  outletName: string;
  inspectionDate: string; // YYYY-MM-DD
  inspectionType: InspectionType;
  inspectorName: string;
  inspectorRole: string;
  scorePercentage: number;
  result: InspectionResult;
  criticalViolationsCount: number;
  checkItems: SafetyCheckItem[];
  remedialDeadline?: string;
  verifiedBySupervisor: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type EquipmentCategory = 'FREEZER' | 'CHILLER_REFRIGERATOR' | 'HOT_HOLDING_CABINET' | 'BAIN_MARIE' | 'DISHWASHER_RINSE';

export interface FoodTemperatureLog {
  id: string;
  logNumber: string; // TGG-CAN-TMP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  outletId: string;
  equipmentName: string;
  equipmentCategory: EquipmentCategory;
  location: string;
  recordedAt: string; // ISO
  measuredTemperatureC: number;
  targetTempMinC: number;
  targetTempMaxC: number;
  isCompliant: boolean;
  recordedByStaffId: string;
  recordedByStaffName: string;
  correctiveActionTaken?: string;
  createdAt: string;
}

export interface FoodSafetyThresholds {
  id: string;
  organizationId: string;
  campusId?: string;
  passingScoreMinPercent: number; // e.g. 80
  conditionalPassScoreMinPercent: number; // e.g. 70
  criticalViolationsMaxAllowed: number; // 0
  criticalViolationCategories: ('HYGIENE' | 'TEMPERATURE' | 'CROSS_CONTAMINATION' | 'STORAGE' | 'PEST_CONTROL')[];
  hotHoldingMinTempC: number; // e.g. 63.0°C
  hotHoldingMaxTempC: number; // e.g. 85.0°C
  chillerMinTempC: number; // e.g. 0.0°C
  chillerMaxTempC: number; // e.g. 4.0°C
  freezerMinTempC: number; // e.g. -25.0°C
  freezerMaxTempC: number; // e.g. -18.0°C
  batchExpiryWarningDays: number; // e.g. 3 days
  temperatureComplianceTargetPercent: number; // e.g. 95%
  updatedAt: string;
  updatedBy: string;
}

// ============================================================================
// 13. CANTEEN ANALYTICS & FACTUAL OPERATIONAL METRICS
// ============================================================================

export interface CanteenDailyMetrics {
  date: string;
  totalOrdersPlaced: number;
  totalOrdersCollected: number;
  totalMealsServed: number;
  totalRevenue: number;
  totalCostLossWastage: number;
  activeMealPlanSubscribers: number;
  allergenAlertsPrevented: number;
  temperatureChecksLogged: number;
  temperatureBreachesCount: number;
}

export interface CanteenOperationalSummary {
  organizationId: string;
  campusId: string;
  periodStart: string;
  periodEnd: string;
  mealsServedByMealType: Record<MealType, number>;
  popularItems: Array<{
    foodItemId: string;
    itemName: string;
    portionsSold: number;
    totalRevenue: number;
  }>;
  dietaryPreferencesBreakdown: Record<DietaryFlag, number>;
  wastageReasonsBreakdown: Record<WastageReason, number>;
  totalWastageLoss: number;
  totalRevenue: number;
  posOrdersCount: number;
  preordersCount: number;
  walletTopUpsTotal: number;
  temperatureComplianceRate: number; // percentage e.g. 98.5%
}

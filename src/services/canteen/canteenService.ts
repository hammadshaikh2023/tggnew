import { canteenOutletService } from './canteenOutletService';
import { canteenMenuService } from './canteenMenuService';
import { canteenMealPlanService } from './canteenMealPlanService';
import { canteenWalletService } from './canteenWalletService';
import { canteenOrderService, KNOWN_STUDENT_ALLERGIES } from './canteenOrderService';
import { canteenKitchenService } from './canteenKitchenService';
import { canteenInventoryService } from './canteenInventoryService';
import { canteenWastageService } from './canteenWastageService';
import { canteenSafetyService } from './canteenSafetyService';
import { canteenBillingService } from './canteenBillingService';
import { canteenAnalyticsService } from './canteenAnalyticsService';

export const canteenService = {
  outlets: canteenOutletService,
  menus: canteenMenuService,
  mealPlans: canteenMealPlanService,
  wallets: canteenWalletService,
  orders: canteenOrderService,
  kitchen: canteenKitchenService,
  inventory: canteenInventoryService,
  wastage: canteenWastageService,
  safety: canteenSafetyService,
  billing: canteenBillingService,
  analytics: canteenAnalyticsService,
  knownAllergies: KNOWN_STUDENT_ALLERGIES,
  resetAll: () => {
    canteenOutletService.resetToDefault();
    canteenMenuService.resetToDefault();
    canteenMealPlanService.resetToDefault();
    canteenWalletService.resetToDefault();
    canteenOrderService.resetToDefault();
    canteenKitchenService.resetToDefault();
    canteenInventoryService.resetToDefault();
    canteenWastageService.resetToDefault();
    canteenSafetyService.resetToDefault();
    canteenBillingService.resetToDefault();
  },
};

export {
  canteenOutletService,
  canteenMenuService,
  canteenMealPlanService,
  canteenWalletService,
  canteenOrderService,
  canteenKitchenService,
  canteenInventoryService,
  canteenWastageService,
  canteenSafetyService,
  canteenBillingService,
  canteenAnalyticsService,
};

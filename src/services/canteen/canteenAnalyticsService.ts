import {
  CanteenOperationalSummary,
  CanteenDailyMetrics,
  MealType,
  DietaryFlag,
  WastageReason,
} from '../../types/canteen';
import { DEFAULT_ORG_ID, DEFAULT_CAMPUS_ID } from './mockCanteenData';
import { canteenOrderService } from './canteenOrderService';
import { canteenWastageService } from './canteenWastageService';
import { canteenSafetyService } from './canteenSafetyService';
import { canteenWalletService } from './canteenWalletService';
import { canteenMealPlanService } from './canteenMealPlanService';

class CanteenAnalyticsService {
  public getOperationalSummary(
    orgId: string = DEFAULT_ORG_ID,
    campusId: string = DEFAULT_CAMPUS_ID
  ): CanteenOperationalSummary {
    const orders = canteenOrderService.getOrders(orgId);
    const wastageRecords = canteenWastageService.getRecords(orgId);
    const tempLogs = canteenSafetyService.getTemperatureLogs(orgId);
    const transactions = canteenWalletService.getTransactions(undefined, orgId);

    const mealsServedByMealType: Record<MealType, number> = {
      BREAKFAST: 0,
      MORNING_SNACK: 0,
      LUNCH: 0,
      AFTERNOON_SNACK: 0,
      DINNER: 0,
    };

    const dietaryPreferencesBreakdown: Record<DietaryFlag, number> = {
      VEGETARIAN: 0,
      VEGAN: 0,
      GLUTEN_FREE: 0,
      DAIRY_FREE: 0,
      NUT_FREE: 0,
      HALAL: 0,
      KOSHER: 0,
      EGG_FREE: 0,
      LOW_SUGAR: 0,
      DIABETIC_FRIENDLY: 0,
    };

    const itemSales: Record<string, { foodItemId: string; itemName: string; portionsSold: number; totalRevenue: number }> = {};
    let totalRevenue = 0;
    let posOrdersCount = 0;
    let preordersCount = 0;

    orders.forEach((ord) => {
      if (ord.orderChannel === 'COUNTER_POS') {
        posOrdersCount++;
      } else {
        preordersCount++;
      }

      if (ord.status === 'COLLECTED' || ord.status === 'READY_FOR_PICKUP') {
        mealsServedByMealType[ord.mealType] = (mealsServedByMealType[ord.mealType] || 0) + 1;
        totalRevenue += ord.totalAmount;

        ord.items.forEach((itm) => {
          if (!itemSales[itm.foodItemId]) {
            itemSales[itm.foodItemId] = {
              foodItemId: itm.foodItemId,
              itemName: itm.itemName,
              portionsSold: 0,
              totalRevenue: 0,
            };
          }
          itemSales[itm.foodItemId].portionsSold += itm.quantity;
          itemSales[itm.foodItemId].totalRevenue += itm.subtotal;

          itm.dietaryFlags.forEach((flag) => {
            dietaryPreferencesBreakdown[flag] = (dietaryPreferencesBreakdown[flag] || 0) + itm.quantity;
          });
        });
      }
    });

    const popularItems = Object.values(itemSales).sort((a, b) => b.portionsSold - a.portionsSold);

    const totalWastageLoss = canteenWastageService.getTotalCostLoss(orgId);
    const wastageReasonsBreakdown = canteenWastageService.getWastageBreakdown(orgId);

    const walletTopUpsTotal = transactions
      .filter((t) => t.type === 'TOP_UP')
      .reduce((sum, t) => sum + t.amount, 0);

    const temperatureComplianceRate = canteenSafetyService.getTemperatureComplianceRate(orgId);

    return {
      organizationId: orgId,
      campusId,
      periodStart: '2026-03-01',
      periodEnd: '2026-03-31',
      mealsServedByMealType,
      popularItems,
      dietaryPreferencesBreakdown,
      wastageReasonsBreakdown,
      totalWastageLoss,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      posOrdersCount,
      preordersCount,
      walletTopUpsTotal,
      temperatureComplianceRate,
    };
  }

  public getDailyMetrics(
    date: string = '2026-03-02',
    orgId: string = DEFAULT_ORG_ID
  ): CanteenDailyMetrics {
    const orders = canteenOrderService.getOrders(orgId).filter((o) => o.serviceDate === date);
    const wastageRecords = canteenWastageService.getRecords(orgId).filter((w) => w.recordedDate === date);
    const tempLogs = canteenSafetyService.getTemperatureLogs(orgId);
    const subscriptions = canteenMealPlanService.getSubscriptions(orgId, { status: 'ACTIVE' });

    const totalOrdersPlaced = orders.length;
    const totalOrdersCollected = orders.filter((o) => o.status === 'COLLECTED').length;
    const totalMealsServed = orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0);
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalCostLossWastage = wastageRecords.reduce((sum, w) => sum + w.estimatedCostLoss, 0);
    const allergenAlertsPrevented = orders.filter((o) => o.allergenAlertTriggered).length;
    const temperatureChecksLogged = tempLogs.length;
    const temperatureBreachesCount = tempLogs.filter((t) => !t.isCompliant).length;

    return {
      date,
      totalOrdersPlaced,
      totalOrdersCollected,
      totalMealsServed,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalCostLossWastage: Math.round(totalCostLossWastage * 100) / 100,
      activeMealPlanSubscribers: subscriptions.length,
      allergenAlertsPrevented,
      temperatureChecksLogged,
      temperatureBreachesCount,
    };
  }
}

export const canteenAnalyticsService = new CanteenAnalyticsService();

import {
  CanteenOrder,
  CanteenOrderItem,
  OrderStatus,
  OrderPaymentMethod,
  CommonAllergen,
} from '../../types/canteen';
import { MOCK_ORDERS, DEFAULT_ORG_ID } from './mockCanteenData';
import { canteenWalletService } from './canteenWalletService';
import { canteenMealPlanService } from './canteenMealPlanService';

// Known student medical allergies map (can cross-check with health service)
export const KNOWN_STUDENT_ALLERGIES: Record<string, CommonAllergen[]> = {
  'stu-101': ['PEANUTS', 'TREE_NUTS'], // Liam Johnson has severe peanut/nut allergy
  'stu-102': [], // Maya Patel - none documented
  'stu-103': ['MILK'], // Noah Chen - lactose intolerance / milk allergy
  'stu-104': ['EGGS', 'FISH'], // Emma Watson
};

class CanteenOrderService {
  private orders: CanteenOrder[] = [...MOCK_ORDERS];

  public getOrders(
    orgId: string = DEFAULT_ORG_ID,
    filters?: {
      outletId?: string;
      customerId?: string;
      guardianId?: string;
      status?: OrderStatus;
      serviceDate?: string;
    }
  ): CanteenOrder[] {
    return this.orders.filter((ord) => {
      if (ord.organizationId !== orgId) return false;
      if (filters?.outletId && ord.outletId !== filters.outletId) return false;
      if (filters?.customerId && ord.customerId !== filters.customerId) return false;
      if (filters?.guardianId && ord.guardianId !== filters.guardianId) return false;
      if (filters?.status && ord.status !== filters.status) return false;
      if (filters?.serviceDate && ord.serviceDate !== filters.serviceDate) return false;
      return true;
    });
  }

  public getOrderById(id: string, orgId: string = DEFAULT_ORG_ID): CanteenOrder | undefined {
    return this.orders.find((o) => o.id === id && o.organizationId === orgId);
  }

  public getOrderByToken(token: string, orgId: string = DEFAULT_ORG_ID): CanteenOrder | undefined {
    const cleanToken = token.trim().toUpperCase();
    return this.orders.find(
      (o) => o.organizationId === orgId && (o.verificationToken.toUpperCase() === cleanToken || o.orderNumber.toUpperCase() === cleanToken)
    );
  }

  /**
   * Check for allergens between ordered items and student's health profile
   */
  public checkDietaryAllergenConflict(
    studentId: string,
    items: CanteenOrderItem[]
  ): { hasConflict: boolean; conflictingAllergens: CommonAllergen[]; offendingItems: string[] } {
    const studentAllergens = KNOWN_STUDENT_ALLERGIES[studentId] || [];
    if (studentAllergens.length === 0) {
      return { hasConflict: false, conflictingAllergens: [], offendingItems: [] };
    }

    const detected: Set<CommonAllergen> = new Set();
    const offending: Set<string> = new Set();

    items.forEach((item) => {
      item.allergens.forEach((allg) => {
        if (studentAllergens.includes(allg)) {
          detected.add(allg);
          offending.add(item.itemName);
        }
      });
    });

    return {
      hasConflict: detected.size > 0,
      conflictingAllergens: Array.from(detected),
      offendingItems: Array.from(offending),
    };
  }

  public createOrder(
    data: Omit<CanteenOrder, 'id' | 'orderNumber' | 'verificationToken' | 'allergenAlertTriggered' | 'createdAt' | 'updatedAt'>,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; order?: CanteenOrder; error?: string } {
    const year = new Date().getFullYear();
    const count = this.orders.length + 1;
    const orderNumber = `TGG-CAN-ORD-${year}-${String(count).padStart(6, '0')}`;
    const tokenRandom = Math.floor(1000 + Math.random() * 9000);
    const verificationToken = `CAN-${tokenRandom}`;
    const now = new Date().toISOString();

    // Check allergen conflict if student
    let allergenAlertTriggered = false;
    let detectedStudentAllergens: CommonAllergen[] | undefined;
    if (data.customerType === 'STUDENT') {
      const conflict = this.checkDietaryAllergenConflict(data.customerId, data.items);
      if (conflict.hasConflict) {
        allergenAlertTriggered = true;
        detectedStudentAllergens = conflict.conflictingAllergens;
        // Check if acknowledged
        const allAcknowledged = data.items.every(
          (itm) => !conflict.offendingItems.includes(itm.itemName) || itm.allergenWarningAcknowledged
        );
        if (!allAcknowledged) {
          return {
            success: false,
            error: `CRITICAL ALLERGEN WARNING: Order contains allergens [${conflict.conflictingAllergens.join(
              ', '
            )}] for ${data.customerName}. Medical guardian / cashier acknowledgment required.`,
          };
        }
      }
    }

    // Payment deduction if prepaid wallet
    if (data.paymentMethod === 'PREPAID_WALLET') {
      const debitResult = canteenWalletService.deductPurchase(
        data.customerId,
        data.totalAmount,
        orderNumber,
        data.guardianName || data.customerName,
        `Meal Order: ${data.items.map((i) => i.itemName).join(', ')}`,
        orgId
      );
      if (!debitResult.success) {
        return { success: false, error: debitResult.error || 'Wallet payment deduction failed' };
      }
    } else if (data.paymentMethod === 'MEAL_PLAN_CREDIT') {
      const sub = canteenMealPlanService.getActiveSubscriptionForBeneficiary(data.customerId, orgId);
      if (!sub) {
        return { success: false, error: 'No active meal plan subscription with remaining credits found' };
      }
      const redeem = canteenMealPlanService.redeemMealCredit(sub.id, orgId);
      if (!redeem.success) {
        return { success: false, error: redeem.message };
      }
    }

    const newOrder: CanteenOrder = {
      ...data,
      id: `ord-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      orderNumber,
      verificationToken,
      allergenAlertTriggered,
      detectedStudentAllergens,
      createdAt: now,
      updatedAt: now,
    };

    this.orders.push(newOrder);
    return { success: true, order: newOrder };
  }

  public updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    orgId: string = DEFAULT_ORG_ID
  ): CanteenOrder | undefined {
    const order = this.getOrderById(orderId, orgId);
    if (!order) return undefined;
    order.status = status;
    order.updatedAt = new Date().toISOString();
    return order;
  }

  /**
   * Fast Counter Collection Verification
   */
  public verifyAndCollectMeal(
    tokenOrNumber: string,
    staffId: string,
    staffName: string,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; order?: CanteenOrder; message: string } {
    const order = this.getOrderByToken(tokenOrNumber, orgId);
    if (!order) {
      return { success: false, message: 'Invalid or unknown collection verification token.' };
    }

    if (order.status === 'COLLECTED') {
      return {
        success: false,
        order,
        message: `Order #${order.orderNumber} was ALREADY COLLECTED at ${new Date(
          order.collectedAt!
        ).toLocaleTimeString()} by ${order.collectedByStaffName || 'Staff'}.`,
      };
    }

    if (order.status === 'CANCELLED') {
      return {
        success: false,
        order,
        message: `Order #${order.orderNumber} is marked CANCELLED. Do not release meal.`,
      };
    }

    const now = new Date().toISOString();
    order.status = 'COLLECTED';
    order.collectedAt = now;
    order.collectedByStaffId = staffId;
    order.collectedByStaffName = staffName;
    order.updatedAt = now;

    return {
      success: true,
      order,
      message: `Meal verified & collected successfully for ${order.customerName} (${order.customerIdentifier || 'ID'}).`,
    };
  }

  public cancelOrder(
    orderId: string,
    reason: string,
    performedBy: string,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; order?: CanteenOrder; error?: string } {
    const order = this.getOrderById(orderId, orgId);
    if (!order) return { success: false, error: 'Order not found' };

    if (order.status === 'COLLECTED') {
      return { success: false, error: 'Cannot cancel an order that has already been collected.' };
    }

    order.status = 'CANCELLED';
    order.cancellationReason = reason;
    order.updatedAt = new Date().toISOString();

    // Under Case B, refunds route through canonical FinanceService
    if (order.paymentStatus === 'PAID') {
      order.paymentStatus = 'REFUNDED';
    }

    return { success: true, order };
  }

  public resetToDefault(): void {
    this.orders = [...MOCK_ORDERS];
  }
}

export const canteenOrderService = new CanteenOrderService();

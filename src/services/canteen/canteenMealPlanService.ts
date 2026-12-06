import {
  MealPlan,
  MealPlanSubscription,
  SubscriptionPaymentStatus,
  SubscriptionStatus,
} from '../../types/canteen';
import {
  MOCK_MEAL_PLANS,
  MOCK_SUBSCRIPTIONS,
  DEFAULT_ORG_ID,
} from './mockCanteenData';

class CanteenMealPlanService {
  private plans: MealPlan[] = [...MOCK_MEAL_PLANS];
  private subscriptions: MealPlanSubscription[] = [...MOCK_SUBSCRIPTIONS];

  // --- PLANS ---
  public getMealPlans(orgId: string = DEFAULT_ORG_ID): MealPlan[] {
    return this.plans.filter((p) => p.organizationId === orgId);
  }

  public getMealPlanById(id: string, orgId: string = DEFAULT_ORG_ID): MealPlan | undefined {
    return this.plans.find((p) => p.id === id && p.organizationId === orgId);
  }

  public createMealPlan(
    data: Omit<MealPlan, 'id' | 'planNumber' | 'organizationId' | 'createdAt' | 'updatedAt'>,
    orgId: string = DEFAULT_ORG_ID
  ): MealPlan {
    const year = new Date().getFullYear();
    const count = this.plans.length + 1;
    const planNumber = `TGG-CAN-PLN-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newPlan: MealPlan = {
      ...data,
      id: `pln-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      planNumber,
      organizationId: orgId,
      createdAt: now,
      updatedAt: now,
    };

    this.plans.push(newPlan);
    return newPlan;
  }

  // --- SUBSCRIPTIONS ---
  public getSubscriptions(
    orgId: string = DEFAULT_ORG_ID,
    filters?: {
      beneficiaryId?: string;
      guardianId?: string;
      status?: SubscriptionStatus;
    }
  ): MealPlanSubscription[] {
    return this.subscriptions.filter((sub) => {
      if (sub.organizationId !== orgId) return false;
      if (filters?.beneficiaryId && sub.beneficiaryId !== filters.beneficiaryId) return false;
      if (filters?.guardianId && sub.guardianId !== filters.guardianId) return false;
      if (filters?.status && sub.status !== filters.status) return false;
      return true;
    });
  }

  public getSubscriptionById(id: string, orgId: string = DEFAULT_ORG_ID): MealPlanSubscription | undefined {
    return this.subscriptions.find((s) => s.id === id && s.organizationId === orgId);
  }

  public getActiveSubscriptionForBeneficiary(
    beneficiaryId: string,
    orgId: string = DEFAULT_ORG_ID
  ): MealPlanSubscription | undefined {
    return this.subscriptions.find(
      (s) =>
        s.organizationId === orgId &&
        s.beneficiaryId === beneficiaryId &&
        s.status === 'ACTIVE' &&
        s.remainingCredits > 0
    );
  }

  public createSubscription(
    data: Omit<MealPlanSubscription, 'id' | 'subscriptionNumber' | 'organizationId' | 'mealsConsumed' | 'status' | 'createdAt' | 'updatedAt'>,
    orgId: string = DEFAULT_ORG_ID
  ): MealPlanSubscription {
    const year = new Date().getFullYear();
    const count = this.subscriptions.length + 1;
    const subscriptionNumber = `TGG-CAN-SUB-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newSub: MealPlanSubscription = {
      ...data,
      id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      subscriptionNumber,
      organizationId: orgId,
      mealsConsumed: 0,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.subscriptions.push(newSub);
    return newSub;
  }

  public redeemMealCredit(
    subscriptionId: string,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; remainingCredits: number; message: string } {
    const sub = this.getSubscriptionById(subscriptionId, orgId);
    if (!sub) {
      return { success: false, remainingCredits: 0, message: 'Subscription not found' };
    }

    if (sub.status !== 'ACTIVE' || sub.remainingCredits <= 0) {
      return { success: false, remainingCredits: sub.remainingCredits, message: 'No meal credits remaining' };
    }

    sub.remainingCredits -= 1;
    sub.mealsConsumed += 1;
    if (sub.remainingCredits === 0) {
      sub.status = 'EXHAUSTED';
    }
    sub.updatedAt = new Date().toISOString();

    return {
      success: true,
      remainingCredits: sub.remainingCredits,
      message: `Meal redeemed successfully. Remaining credits: ${sub.remainingCredits}`,
    };
  }

  public updatePaymentStatus(
    subscriptionId: string,
    paymentStatus: SubscriptionPaymentStatus,
    invoiceId?: string,
    orgId: string = DEFAULT_ORG_ID
  ): MealPlanSubscription | undefined {
    const sub = this.getSubscriptionById(subscriptionId, orgId);
    if (!sub) return undefined;
    sub.paymentStatus = paymentStatus;
    if (invoiceId) sub.financeInvoiceId = invoiceId;
    sub.updatedAt = new Date().toISOString();
    return sub;
  }

  public resetToDefault(): void {
    this.plans = [...MOCK_MEAL_PLANS];
    this.subscriptions = [...MOCK_SUBSCRIPTIONS];
  }
}

export const canteenMealPlanService = new CanteenMealPlanService();

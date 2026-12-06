/**
 * The Great Garden School OS - SaaS Subscription & Entitlements Engine
 * Controls Basic, Standard, Premium, Enterprise tiers and strictly gates feature access.
 */

import {
  SubscriptionPlan,
  SchoolSubscription,
  SaaSInvoice,
  SaaSPayment,
  SaaSCoupon,
  PlanEntitlements,
  SubscriptionTier,
} from '../../types/saas';
import {
  SEED_PLANS,
  SEED_SAAS_SUBSCRIPTIONS,
  SEED_SAAS_INVOICES,
  SEED_SAAS_PAYMENTS,
  SEED_SAAS_COUPONS,
} from '../../db/saas-seeds';
import { schoolService } from './schoolService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

class SubscriptionService {
  private plans: SubscriptionPlan[] = [...SEED_PLANS];
  private subscriptions: SchoolSubscription[] = [...SEED_SAAS_SUBSCRIPTIONS];
  private invoices: SaaSInvoice[] = [...SEED_SAAS_INVOICES];
  private payments: SaaSPayment[] = [...SEED_SAAS_PAYMENTS];
  private coupons: SaaSCoupon[] = [...SEED_SAAS_COUPONS];
  private listeners: Array<() => void> = [];

  public getPlans(): SubscriptionPlan[] {
    return this.plans;
  }

  public getPlanById(planId: string): SubscriptionPlan | undefined {
    return this.plans.find((p) => p.id === planId);
  }

  public getPlanByTier(tier: SubscriptionTier): SubscriptionPlan | undefined {
    return this.plans.find((p) => p.tier === tier);
  }

  public getSubscriptions(): SchoolSubscription[] {
    return this.subscriptions;
  }

  public getSubscriptionBySchool(schoolId: string): SchoolSubscription | undefined {
    return this.subscriptions.find((s) => s.schoolId === schoolId);
  }

  public getInvoices(): SaaSInvoice[] {
    return this.invoices;
  }

  public getPayments(): SaaSPayment[] {
    return this.payments;
  }

  public getCoupons(): SaaSCoupon[] {
    return this.coupons;
  }

  public getRevenueMetrics() {
    const totalRevenue = this.payments
      .filter((p) => p.status === 'success')
      .reduce((acc, p) => acc + p.amount, 0);

    const pendingRevenue = this.invoices
      .filter((i) => i.status === 'pending' || i.status === 'overdue')
      .reduce((acc, i) => acc + i.amount, 0);

    const activeSubscriptions = this.subscriptions.filter((s) => s.status === 'active').length;
    const trialSubscriptions = this.subscriptions.filter((s) => s.status === 'trial').length;
    const pastDueSubscriptions = this.subscriptions.filter((s) => s.status === 'past_due').length;

    // Calculate MRR (Monthly Recurring Revenue)
    const mrr = this.subscriptions
      .filter((s) => s.status === 'active')
      .reduce((acc, s) => {
        const plan = this.plans.find((p) => p.id === s.planId);
        if (!plan) return acc;
        return acc + (s.billingCycle === 'annually' ? plan.priceAnnually / 12 : plan.priceMonthly);
      }, 0);

    return {
      totalRevenue,
      pendingRevenue,
      activeSubscriptions,
      trialSubscriptions,
      pastDueSubscriptions,
      mrr: Math.round(mrr),
      arr: Math.round(mrr * 12),
    };
  }

  /**
   * Enterprise Feature Entitlement Check:
   * Returns true only if the school's active subscription tier entitles the specified feature.
   */
  public hasEntitlement(schoolId: string, feature: keyof PlanEntitlements): boolean {
    const school = schoolService.getById(schoolId);
    if (!school) return false;

    // Check if school is in suspended or expired status
    if (school.status === 'suspended' || school.status === 'expired' || school.status === 'archived') {
      return false;
    }

    const plan = this.plans.find((p) => p.id === school.subscriptionPlanId) ||
                 this.plans.find((p) => p.tier === school.subscriptionTier);

    if (!plan) return false;
    return !!plan.entitlements[feature];
  }

  public updatePlanEntitlements(planId: string, entitlements: Partial<PlanEntitlements>, actor?: UserSession | null) {
    const plan = this.plans.find((p) => p.id === planId);
    if (!plan) return;

    const previous = { ...plan.entitlements };
    plan.entitlements = {
      ...plan.entitlements,
      ...entitlements,
    };
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: 'org_the_great_garden',
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'SUBSCRIPTION_PLAN_UPDATED' as any,
        entityType: 'SubscriptionPlan',
        entityId: plan.id,
        entityName: plan.name,
        previousState: previous,
        newState: plan.entitlements,
        changesSummary: `Updated feature entitlements for ${plan.name} tier.`,
        status: 'SUCCESS',
      });
    }
  }

  public changeSchoolPlan(schoolId: string, newTier: SubscriptionTier, billingCycle: 'monthly' | 'annually' = 'annually', actor?: UserSession | null) {
    const plan = this.plans.find((p) => p.tier === newTier);
    if (!plan) return;

    const school = schoolService.getById(schoolId);
    if (!school) return;

    const previousTier = school.subscriptionTier;
    const amount = billingCycle === 'annually' ? plan.priceAnnually : plan.priceMonthly;

    // Update School record
    schoolService.update(schoolId, {
      subscriptionPlanId: plan.id,
      subscriptionPlanName: plan.name,
      subscriptionTier: newTier,
      subscriptionStatus: 'active',
    }, actor);

    // Update or create subscription record
    const existingSub = this.subscriptions.find((s) => s.schoolId === schoolId);
    if (existingSub) {
      existingSub.planId = plan.id;
      existingSub.planName = plan.name;
      existingSub.tier = newTier;
      existingSub.status = 'active';
      existingSub.amount = amount;
      existingSub.billingCycle = billingCycle;
    } else {
      this.subscriptions.push({
        id: `sub_${Date.now().toString(36)}`,
        schoolId,
        schoolName: school.name,
        planId: plan.id,
        planName: plan.name,
        tier: newTier,
        status: 'active',
        billingCycle,
        amount,
        currency: 'USD',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
        renewalDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
        autoRenew: true,
        paymentMethod: 'Credit Card / Invoice',
      });
    }

    this.notify();

    if (actor) {
      auditService.log({
        organizationId: schoolId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'SUBSCRIPTION_UPGRADED' as any,
        entityType: 'Subscription',
        entityId: schoolId,
        entityName: school.name,
        previousState: { tier: previousTier },
        newState: { tier: newTier, plan: plan.name, amount },
        changesSummary: `Upgraded school ${school.name} subscription to ${plan.name} (${billingCycle}).`,
        status: 'SUCCESS',
      });
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    listener();
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const subscriptionService = new SubscriptionService();

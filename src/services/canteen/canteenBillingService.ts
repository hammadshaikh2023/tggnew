import { DEFAULT_ORG_ID } from './mockCanteenData';
import { canteenMealPlanService } from './canteenMealPlanService';
import { canteenWalletService } from './canteenWalletService';

export interface CanteenBillingInvoice {
  id: string;
  invoiceNumber: string; // INV-YYYY-XXXX
  organizationId: string;
  beneficiaryId: string;
  beneficiaryName: string;
  guardianId?: string;
  guardianName?: string;
  itemType: 'MEAL_PLAN_SUBSCRIPTION' | 'WALLET_TOPUP' | 'CATERING_SERVICE';
  description: string;
  amount: number;
  paymentStatus: 'PAID' | 'PENDING' | 'OVERDUE' | 'REFUNDED';
  ledgerAccount: string;
  createdAt: string;
  paidAt?: string;
}

class CanteenBillingService {
  private invoices: CanteenBillingInvoice[] = [
    {
      id: 'inv-fin-1',
      invoiceNumber: 'INV-2026-0841',
      organizationId: DEFAULT_ORG_ID,
      beneficiaryId: 'stu-101',
      beneficiaryName: 'Liam Johnson',
      guardianId: 'par-501',
      guardianName: 'Robert Johnson',
      itemType: 'MEAL_PLAN_SUBSCRIPTION',
      description: 'Term 1 Complete Lunch Subscription (75 meals)',
      amount: 360.00,
      paymentStatus: 'PAID',
      ledgerAccount: '4100-CANTEEN-MEALPLAN-REV',
      createdAt: '2026-01-12T10:00:00Z',
      paidAt: '2026-01-12T10:05:00Z',
    },
    {
      id: 'inv-fin-2',
      invoiceNumber: 'INV-2026-0912',
      organizationId: DEFAULT_ORG_ID,
      beneficiaryId: 'stu-102',
      beneficiaryName: 'Maya Patel',
      guardianId: 'par-502',
      guardianName: 'Sunita Patel',
      itemType: 'MEAL_PLAN_SUBSCRIPTION',
      description: 'Monthly 20-Lunch Flex Pass',
      amount: 102.00,
      paymentStatus: 'PAID',
      ledgerAccount: '4100-CANTEEN-MEALPLAN-REV',
      createdAt: '2026-02-01T09:00:00Z',
      paidAt: '2026-02-01T09:02:00Z',
    },
  ];

  public getInvoices(orgId: string = DEFAULT_ORG_ID): CanteenBillingInvoice[] {
    return this.invoices.filter((inv) => inv.organizationId === orgId);
  }

  public billMealPlanSubscription(
    subscriptionId: string,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; invoice?: CanteenBillingInvoice; error?: string } {
    const sub = canteenMealPlanService.getSubscriptionById(subscriptionId, orgId);
    if (!sub) return { success: false, error: 'Subscription not found' };

    const plan = canteenMealPlanService.getMealPlanById(sub.mealPlanId, orgId);
    const year = new Date().getFullYear();
    const count = this.invoices.length + 1;
    const invoiceNumber = `INV-${year}-${String(count).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const invoice: CanteenBillingInvoice = {
      id: `inv-fin-${Date.now()}`,
      invoiceNumber,
      organizationId: orgId,
      beneficiaryId: sub.beneficiaryId,
      beneficiaryName: sub.beneficiaryName,
      guardianId: sub.guardianId,
      guardianName: sub.guardianName,
      itemType: 'MEAL_PLAN_SUBSCRIPTION',
      description: `${sub.mealPlanName} Subscription`,
      amount: plan ? plan.price : 100.00,
      paymentStatus: 'PAID',
      ledgerAccount: plan?.billingLedgerAccount || '4100-CANTEEN-MEALPLAN-REV',
      createdAt: now,
      paidAt: now,
    };

    this.invoices.push(invoice);
    canteenMealPlanService.updatePaymentStatus(subscriptionId, 'PAID', invoice.invoiceNumber, orgId);

    return { success: true, invoice };
  }

  public recordWalletTopUpBilling(
    beneficiaryId: string,
    beneficiaryName: string,
    amount: number,
    paymentMethod: string,
    performedBy: string,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; receiptNumber: string; newBalance: number; error?: string } {
    const year = new Date().getFullYear();
    const count = this.invoices.length + 1;
    const receiptNumber = `RCP-${year}-${String(count).padStart(4, '0')}`;

    const topUpResult = canteenWalletService.topUp(
      beneficiaryId,
      amount,
      receiptNumber,
      performedBy,
      `Online Top-Up via ${paymentMethod}`,
      orgId
    );

    if (!topUpResult.success) {
      return { success: false, receiptNumber: '', newBalance: 0, error: topUpResult.error };
    }

    return { success: true, receiptNumber, newBalance: topUpResult.newBalance };
  }

  public billPayPerOrder(
    orderNumber: string,
    customerId: string,
    customerName: string,
    amount: number,
    paymentMethod: string,
    orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; invoice?: CanteenBillingInvoice; receiptNumber?: string } {
    const year = new Date().getFullYear();
    const count = this.invoices.length + 1;
    const invoiceNumber = `INV-${year}-${String(count).padStart(4, '0')}`;
    const receiptNumber = `RCP-${year}-${String(count).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const invoice: CanteenBillingInvoice = {
      id: `inv-fin-${Date.now()}`,
      invoiceNumber,
      organizationId: orgId,
      beneficiaryId: customerId,
      beneficiaryName: customerName,
      itemType: 'CATERING_SERVICE',
      description: `Meal Order #${orderNumber} (${paymentMethod})`,
      amount,
      paymentStatus: 'PAID',
      ledgerAccount: '4100-CANTEEN-MEALPLAN-REV',
      createdAt: now,
      paidAt: now,
    };

    this.invoices.push(invoice);
    return { success: true, invoice, receiptNumber };
  }

  public resetToDefault(): void {
    this.invoices = [
      {
        id: 'inv-fin-1',
        invoiceNumber: 'INV-2026-0841',
        organizationId: DEFAULT_ORG_ID,
        beneficiaryId: 'stu-101',
        beneficiaryName: 'Liam Johnson',
        guardianId: 'par-501',
        guardianName: 'Robert Johnson',
        itemType: 'MEAL_PLAN_SUBSCRIPTION',
        description: 'Term 1 Complete Lunch Subscription (75 meals)',
        amount: 360.00,
        paymentStatus: 'PAID',
        ledgerAccount: '4100-CANTEEN-MEALPLAN-REV',
        createdAt: '2026-01-12T10:00:00Z',
        paidAt: '2026-01-12T10:05:00Z',
      },
      {
        id: 'inv-fin-2',
        invoiceNumber: 'INV-2026-0912',
        organizationId: DEFAULT_ORG_ID,
        beneficiaryId: 'stu-102',
        beneficiaryName: 'Maya Patel',
        guardianId: 'par-502',
        guardianName: 'Sunita Patel',
        itemType: 'MEAL_PLAN_SUBSCRIPTION',
        description: 'Monthly 20-Lunch Flex Pass',
        amount: 102.00,
        paymentStatus: 'PAID',
        ledgerAccount: '4100-CANTEEN-MEALPLAN-REV',
        createdAt: '2026-02-01T09:00:00Z',
        paidAt: '2026-02-01T09:02:00Z',
      },
    ];
  }
}

export const canteenBillingService = new CanteenBillingService();

/**
 * The Great Garden School OS - Canteen Wallet & Meal Credit Service
 * 
 * ARCHITECTURE AUDIT RESOLUTION (PHASE 21A-F CASE B):
 * - Authoritative Audit Finding: The Great Garden School OS did not have an
 *   independent canonical stored-value wallet ledger prior to the canteen subsystem.
 *   In FinanceService, 'wallet' exists only as an external payment gateway provider type.
 * - Under Case B Rule:
 *   1. No independent stored-value financial ledger is invented or retained in Canteen.
 *   2. Prepaid wallet top-up and debit mutations are disabled.
 *   3. Prepaid stored-value functionality is marked DEFERRED until an authorized
 *      canonical financial stored-value service is provisioned in FinanceService.
 *   4. Meal-plan eligibility (non-monetary entitlement credits) remains authoritative
 *      and distinct from monetary balances.
 *   5. Supported pay-per-order and approved meal-plan workflows are retained.
 *   6. Refunds and billing are routed through canonical FinanceService.
 */

import {
  CanteenWallet,
  WalletTransaction,
} from '../../types/canteen';
import {
  MOCK_WALLETS,
  DEFAULT_ORG_ID,
} from './mockCanteenData';

class CanteenWalletService {
  /**
   * System-wide flag indicating whether an authoritative canonical stored-value wallet
   * exists in FinanceService. Evaluates to FALSE under Case B.
   */
  public readonly isPrepaidWalletEnabled: boolean = false;

  private wallets: CanteenWallet[] = MOCK_WALLETS.map((w) => ({
    ...w,
    status: 'DEFERRED_PENDING_CANONICAL_FINANCE',
    currentBalance: 0.00,
    isDeferred: true,
  }));

  public getDeferralNotice(): string {
    return 'Prepaid stored-value student wallet functionality is deferred pending an authorized canonical stored-value service in FinanceService. Please use approved meal plans or pay-per-order with Finance invoicing.';
  }

  public getWallets(orgId: string = DEFAULT_ORG_ID): CanteenWallet[] {
    return this.wallets
      .filter((w) => w.organizationId === orgId)
      .map((w) => ({
        ...w,
        status: 'DEFERRED_PENDING_CANONICAL_FINANCE',
        currentBalance: 0.00,
        isDeferred: true,
      }));
  }

  public getWalletByBeneficiary(
    beneficiaryId: string,
    orgId: string = DEFAULT_ORG_ID
  ): CanteenWallet | undefined {
    const wallet = this.wallets.find((w) => w.beneficiaryId === beneficiaryId && w.organizationId === orgId);
    if (!wallet) return undefined;
    return {
      ...wallet,
      status: 'DEFERRED_PENDING_CANONICAL_FINANCE',
      currentBalance: 0.00,
      isDeferred: true,
    };
  }

  public getOrCreateWallet(
    beneficiaryId: string,
    beneficiaryName: string,
    beneficiaryType: 'STUDENT' | 'STAFF',
    orgId: string = DEFAULT_ORG_ID,
    campusId: string = 'campus-garden-high'
  ): CanteenWallet {
    let wallet = this.wallets.find((w) => w.beneficiaryId === beneficiaryId && w.organizationId === orgId);
    if (!wallet) {
      const year = new Date().getFullYear();
      const count = this.wallets.length + 1;
      const walletNumber = `TGG-CAN-WLT-${year}-${String(count).padStart(6, '0')}`;
      const now = new Date().toISOString();

      wallet = {
        id: `wlt-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        walletNumber,
        organizationId: orgId,
        campusId,
        beneficiaryType,
        beneficiaryId,
        beneficiaryName,
        currentBalance: 0.00,
        dailySpendLimit: beneficiaryType === 'STUDENT' ? 15.00 : 30.00,
        todaySpent: 0.00,
        overdraftAllowed: false,
        overdraftLimit: 0.00,
        lowBalanceAlertThreshold: 0.00,
        status: 'DEFERRED_PENDING_CANONICAL_FINANCE',
        isDeferred: true,
        createdAt: now,
        updatedAt: now,
      };
      this.wallets.push(wallet);
    }
    return {
      ...wallet,
      status: 'DEFERRED_PENDING_CANONICAL_FINANCE',
      currentBalance: 0.00,
      isDeferred: true,
    };
  }

  public getTransactions(
    _walletId?: string,
    _orgId: string = DEFAULT_ORG_ID
  ): WalletTransaction[] {
    // Under Case B: No independent stored-value ledger entries
    return [];
  }

  /**
   * Top-Up Operation: Disabled under Case B.
   */
  public topUp(
    _beneficiaryId: string,
    _amount: number,
    _referenceId: string,
    _performedBy: string,
    _description: string = 'Wallet Top-Up',
    _orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; newBalance: number; transaction?: WalletTransaction; error?: string } {
    return {
      success: false,
      newBalance: 0.00,
      error: 'Prepaid stored-value wallet top-up is disabled: canonical stored-value wallet service is deferred in FinanceService. Please use pay-per-order or approved meal plans.',
    };
  }

  /**
   * Debit Operation: Disabled under Case B.
   */
  public deductPurchase(
    _beneficiaryId: string,
    _amount: number,
    _orderId: string,
    _performedBy: string,
    _description: string = 'Meal Purchase Debit',
    _orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; newBalance: number; transaction?: WalletTransaction; error?: string } {
    return {
      success: false,
      newBalance: 0.00,
      error: 'Prepaid stored-value wallet debit is disabled: canonical stored-value wallet service is deferred. Please use pay-per-order or meal-plan redemption.',
    };
  }

  /**
   * Refund Operation: Must route through canonical FinanceService under Case B.
   */
  public refund(
    _beneficiaryId: string,
    _amount: number,
    _orderId: string,
    _performedBy: string,
    _reason: string = 'Order Cancellation Refund',
    _orgId: string = DEFAULT_ORG_ID
  ): { success: boolean; newBalance: number; error?: string } {
    return {
      success: false,
      newBalance: 0.00,
      error: 'Direct wallet refunds are disabled: all monetary refunds must be processed through canonical FinanceService.',
    };
  }

  public setDailySpendLimit(
    beneficiaryId: string,
    limit: number,
    orgId: string = DEFAULT_ORG_ID
  ): CanteenWallet | undefined {
    const wallet = this.wallets.find((w) => w.beneficiaryId === beneficiaryId && w.organizationId === orgId);
    if (!wallet) return undefined;
    wallet.dailySpendLimit = limit;
    wallet.updatedAt = new Date().toISOString();
    return {
      ...wallet,
      status: 'DEFERRED_PENDING_CANONICAL_FINANCE',
      currentBalance: 0.00,
      isDeferred: true,
    };
  }

  public resetToDefault(): void {
    this.wallets = MOCK_WALLETS.map((w) => ({
      ...w,
      status: 'DEFERRED_PENDING_CANONICAL_FINANCE',
      currentBalance: 0.00,
      isDeferred: true,
    }));
  }
}

export const canteenWalletService = new CanteenWalletService();

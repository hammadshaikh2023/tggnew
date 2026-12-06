/**
 * The Great Garden School OS - Billing Period Service
 * Manages termly, monthly, annual, and custom billing periods with validation.
 */

import { BillingPeriod, BillingFrequency } from '../../types/finance';
import { SEED_BILLING_PERIODS } from '../../db/billingSeeds';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const STORAGE_KEY = 'tgg_billing_periods_v1';

export class BillingPeriodService {
  private static instance: BillingPeriodService;
  private periods: BillingPeriod[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): BillingPeriodService {
    if (!BillingPeriodService.instance) {
      BillingPeriodService.instance = new BillingPeriodService();
    }
    return BillingPeriodService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.periods = stored ? JSON.parse(stored) : [...SEED_BILLING_PERIODS];
    } catch (e) {
      console.error('Failed to load billing periods:', e);
      this.periods = [...SEED_BILLING_PERIODS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.periods));
      this.notify();
    } catch (error) {
      console.error('Failed to persist billing periods:', error);
    }
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getAll(): BillingPeriod[] {
    return [...this.periods];
  }

  public getActivePeriods(): BillingPeriod[] {
    return this.periods.filter((p) => p.status === 'active');
  }

  public getById(id: string): BillingPeriod | undefined {
    return this.periods.find((p) => p.id === id);
  }

  public getPeriodsByYear(academicYearId: string): BillingPeriod[] {
    return this.periods.filter((p) => p.academicYearId === academicYearId);
  }

  public createPeriod(
    data: Omit<BillingPeriod, 'id' | 'createdAt'>,
    session: UserSession | null
  ): BillingPeriod {
    const newPeriod: BillingPeriod = {
      ...data,
      id: `bp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.periods = [newPeriod, ...this.periods];
    this.persist();

    if (session) {
      auditService.log(
        session,
        'BILLING_PERIOD_CREATED',
        'billing_period',
        newPeriod.id,
        newPeriod.name,
        newPeriod,
        undefined,
        `Created billing period: ${newPeriod.name} (${newPeriod.code})`
      );
    }

    return newPeriod;
  }

  public updateStatus(
    id: string,
    status: BillingPeriod['status'],
    session: UserSession | null
  ): BillingPeriod | null {
    const period = this.periods.find((p) => p.id === id);
    if (!period) return null;

    const previous = { ...period };
    period.status = status;
    this.persist();

    if (session) {
      auditService.log(
        session,
        'BILLING_PERIOD_UPDATED',
        'billing_period',
        period.id,
        period.name,
        period,
        previous,
        `Updated billing period status to ${status} for ${period.name}`
      );
    }

    return period;
  }
}

export const billingPeriodService = BillingPeriodService.getInstance();

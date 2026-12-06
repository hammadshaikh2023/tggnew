/**
 * The Great Garden School OS - Phase 21B
 * School Store Pricing & Money Calculation Service
 * Operates purely on integer minor units (paise/cents) through canonical MoneyUtil.
 */

import {
  SchoolStoreProductVariant,
  DEFAULT_ORG_ID,
} from '../../types/store';
import { MoneyUtil } from '../../utils/money';
import { UserSession, RoleType } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { storeVariantService } from './storeVariantService';

class StorePriceService {
  /**
   * Resolves the authoritative variant price in minor units based on customer role,
   * campus specificity, and institutional discount policy.
   */
  public resolveVariantPriceMinor(
    variant: SchoolStoreProductVariant,
    params?: {
      role?: RoleType;
      campusId?: string;
    }
  ): number {
    // 1. Campus-specific override if present
    if (params?.campusId && variant.campusSpecificPriceMinor?.[params.campusId] !== undefined) {
      return variant.campusSpecificPriceMinor[params.campusId];
    }

    // 2. Staff discount if user is an employee/teacher/staff
    if (
      params?.role &&
      ['teacher', 'school_admin', 'principal', 'accountant', 'hr_manager'].includes(params.role) &&
      variant.staffPriceMinor !== undefined
    ) {
      return variant.staffPriceMinor;
    }

    // 3. Student price if configured
    if (params?.role === 'student' && variant.studentPriceMinor !== undefined) {
      return variant.studentPriceMinor;
    }

    // 4. Fallback to standard price
    return variant.standardPriceMinor;
  }

  /**
   * Calculates order line amounts safely using MoneyUtil.
   */
  public calculateLineTotals(
    unitPriceMinor: number,
    quantity: number,
    discountPercent: number = 0,
    taxPercent: number = 0
  ): {
    subtotalMinor: number;
    discountMinor: number;
    taxMinor: number;
    totalMinor: number;
  } {
    if (quantity <= 0) {
      return { subtotalMinor: 0, discountMinor: 0, taxMinor: 0, totalMinor: 0 };
    }

    // subtotal = unitPrice * quantity
    const subtotalMinor = Math.round(unitPriceMinor * quantity);

    // discount calculation
    const discountMinor = discountPercent > 0
      ? MoneyUtil.calculatePercentage(subtotalMinor, discountPercent)
      : 0;

    const afterDiscountMinor = MoneyUtil.subtract(subtotalMinor, discountMinor);

    // tax calculation
    const taxMinor = taxPercent > 0
      ? MoneyUtil.calculatePercentage(afterDiscountMinor, taxPercent)
      : 0;

    const totalMinor = MoneyUtil.sum(afterDiscountMinor, taxMinor);

    return {
      subtotalMinor,
      discountMinor,
      taxMinor,
      totalMinor,
    };
  }

  /**
   * Update variant prices with explicit authorization and audit logging.
   */
  public updateVariantPrice(
    variantId: string,
    prices: {
      standardPriceMinor: number;
      studentPriceMinor?: number;
      staffPriceMinor?: number;
      campusSpecificPriceMinor?: Record<string, number>;
    },
    session?: UserSession | null
  ): SchoolStoreProductVariant {
    if (!session || !['super_admin', 'school_admin', 'accountant'].includes(session.activeRole)) {
      throw new Error('Unauthorized: Price modification requires school administrator or accountant credentials.');
    }

    const variant = storeVariantService.getVariantById(variantId, session.organizationId || DEFAULT_ORG_ID);
    if (!variant) throw new Error(`Variant ${variantId} not found.`);

    const oldPrices = {
      standardPriceMinor: variant.standardPriceMinor,
      studentPriceMinor: variant.studentPriceMinor,
      staffPriceMinor: variant.staffPriceMinor,
    };

    const updated = storeVariantService.updateVariant(
      variantId,
      {
        standardPriceMinor: prices.standardPriceMinor,
        studentPriceMinor: prices.studentPriceMinor,
        staffPriceMinor: prices.staffPriceMinor,
        campusSpecificPriceMinor: prices.campusSpecificPriceMinor,
      },
      session
    );

    auditService.logAction(session, 'UPDATE', 'store_price', variantId, variant.sku, {
      variantSku: variant.sku,
      oldPrices,
      newPrices: prices,
      modifiedBy: session.fullName,
    });

    return updated;
  }
}

export const storePriceService = new StorePriceService();

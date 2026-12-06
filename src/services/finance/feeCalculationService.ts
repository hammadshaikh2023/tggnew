/**
 * The Great Garden School OS - Phase 12A
 * Deterministic Fee Calculation Service
 * Operates purely on integer minor units to guarantee 0% floating point drift.
 */

import {
  FeeStructure,
  FeePlanPreviewResult,
  BillingFrequency,
} from '../../types/finance';
import { MoneyUtil } from '../../utils/money';
import { siblingDiscountService } from './siblingDiscountService';
import { discountScholarshipService } from './discountScholarshipService';
import { financeSettingsService } from './financeSettingsService';
import { studentService } from '../students/studentService';

export class FeeCalculationService {
  private static instance: FeeCalculationService;

  private constructor() {}

  public static getInstance(): FeeCalculationService {
    if (!FeeCalculationService.instance) {
      FeeCalculationService.instance = new FeeCalculationService();
    }
    return FeeCalculationService.instance;
  }

  /**
   * Normalizes an item amount to an annualized minor units value
   */
  public toAnnualMinor(amountMinor: number, frequency: BillingFrequency): number {
    switch (frequency) {
      case 'monthly':
        return amountMinor * 12;
      case 'termly':
        return amountMinor * 3;
      case 'semester':
        return amountMinor * 2;
      case 'quarterly':
        return amountMinor * 4;
      case 'annual':
      case 'one_time':
      case 'custom_period':
      default:
        return amountMinor;
    }
  }

  /**
   * Generates an audit-ready, itemized calculation preview
   */
  public previewFeePlan(
    studentId: string,
    structure: FeeStructure,
    optedInOptionalFeeTypeIds: string[] = []
  ): FeePlanPreviewResult {
    const student = studentService.getStudentById(studentId);
    const settings = financeSettingsService.getSettings();

    // 1. Separate line items into mandatory & opted-in optional
    const baseLines: FeePlanPreviewResult['baseLines'] = [];
    let baseMandatoryAnnualMinor = 0;
    let optionalSelectedAnnualMinor = 0;
    let tuitionAnnualMinor = 0; // For scholarships & sibling discounts targeting tuition

    for (const item of structure.lineItems) {
      const isSelected = item.isMandatory || optedInOptionalFeeTypeIds.includes(item.feeTypeId);
      const annualItemMinor = this.toAnnualMinor(item.amountMinor, item.frequency);

      baseLines.push({
        feeTypeId: item.feeTypeId,
        feeTypeName: item.feeTypeName,
        amountMinor: item.amountMinor,
        frequency: item.frequency,
        isMandatory: item.isMandatory,
        isSelected,
      });

      if (item.isMandatory) {
        baseMandatoryAnnualMinor += annualItemMinor;
        if (item.feeTypeName.toLowerCase().includes('tuition') || item.feeTypeCode.includes('TUIT')) {
          tuitionAnnualMinor += annualItemMinor;
        }
      } else if (isSelected) {
        optionalSelectedAnnualMinor += annualItemMinor;
      }
    }

    const subtotalBaseMinor = baseMandatoryAnnualMinor + optionalSelectedAnnualMinor;

    // 2. Sibling Discount calculation
    const siblingInfo = siblingDiscountService.evaluateSiblingsForStudent(studentId);
    let siblingDiscountMinor = 0;

    if (siblingInfo.policyApplied && siblingInfo.discountPercentage > 0) {
      // Typically applies to tuition; if no explicit tuition line found, applies to base mandatory
      const baseForSibling = tuitionAnnualMinor > 0 ? tuitionAnnualMinor : baseMandatoryAnnualMinor;
      siblingDiscountMinor = MoneyUtil.calculatePercentage(baseForSibling, siblingInfo.discountPercentage);
    }

    // 3. Scholarship calculation
    const approvedScholarships = discountScholarshipService
      .getScholarshipAssignments(studentId)
      .filter((a) => a.status === 'approved');

    let scholarshipDiscountMinor = 0;
    let scholarshipDetails: FeePlanPreviewResult['breakdown']['scholarshipDetails'];

    if (approvedScholarships.length > 0) {
      const primaryScholarship = approvedScholarships[0];
      if (primaryScholarship.type === 'percentage' || primaryScholarship.type === 'full_waiver') {
        const pct = primaryScholarship.type === 'full_waiver' ? 100 : primaryScholarship.value;
        const baseForScholarship = tuitionAnnualMinor > 0 ? tuitionAnnualMinor : baseMandatoryAnnualMinor;
        scholarshipDiscountMinor = MoneyUtil.calculatePercentage(baseForScholarship, pct);
        scholarshipDetails = {
          name: primaryScholarship.scholarshipName,
          code: primaryScholarship.scholarshipCode,
          percentage: pct,
          amountMinor: scholarshipDiscountMinor,
        };
      } else {
        scholarshipDiscountMinor = primaryScholarship.value;
        scholarshipDetails = {
          name: primaryScholarship.scholarshipName,
          code: primaryScholarship.scholarshipCode,
          amountMinor: scholarshipDiscountMinor,
        };
      }
    }

    // 4. Fee Waivers calculation
    const approvedWaivers = discountScholarshipService
      .getWaivers(studentId)
      .filter((w) => w.status === 'approved');

    let waiverDiscountMinor = 0;
    let waiverDetails: FeePlanPreviewResult['breakdown']['waiverDetails'];

    if (approvedWaivers.length > 0) {
      for (const w of approvedWaivers) {
        const matchingLine = structure.lineItems.find((l) => l.feeTypeId === w.feeTypeId);
        if (matchingLine) {
          const annualLineMinor = this.toAnnualMinor(matchingLine.amountMinor, matchingLine.frequency);
          let deduction = 0;
          if (w.waiverType === 'full') {
            deduction = annualLineMinor;
          } else if (w.waiverType === 'percentage') {
            deduction = MoneyUtil.calculatePercentage(annualLineMinor, w.value);
          } else {
            deduction = w.value;
          }
          waiverDiscountMinor += deduction;
          if (!waiverDetails) {
            waiverDetails = {
              feeTypeName: w.feeTypeName,
              reason: w.reason,
              amountMinor: deduction,
            };
          }
        }
      }
    }

    // 5. Stacking Limits Check
    let totalDeductionsMinor = siblingDiscountMinor + scholarshipDiscountMinor + waiverDiscountMinor;

    // Apply max discount ceiling if configured
    const maxDiscountAllowed = MoneyUtil.calculatePercentage(
      subtotalBaseMinor,
      settings.maxTotalDiscountPercentage || 100
    );

    if (totalDeductionsMinor > maxDiscountAllowed) {
      totalDeductionsMinor = maxDiscountAllowed;
    }

    // Final Net Planned Totals
    const finalPlannedAnnualMinor = Math.max(0, subtotalBaseMinor - totalDeductionsMinor);
    const finalPlannedTermlyMinor = Math.round(finalPlannedAnnualMinor / 3);
    const finalPlannedMonthlyMinor = Math.round(finalPlannedAnnualMinor / 12);

    return {
      studentId,
      studentName: student?.fullName || 'Student',
      admissionNumber: student?.admissionNumber || 'ADM-PENDING',
      className: student?.gradeLevel || structure.className || 'Standard',
      feeStructureName: structure.name,
      currency: structure.currency,
      baseLines,
      breakdown: {
        baseMandatoryMinor: baseMandatoryAnnualMinor,
        optionalSelectedMinor: optionalSelectedAnnualMinor,
        subtotalBaseMinor,
        siblingDiscountMinor,
        siblingDetails: siblingInfo.policyApplied
          ? {
              siblingCount: siblingInfo.siblingCount,
              birthOrder: siblingInfo.birthOrder,
              discountPercentage: siblingInfo.discountPercentage,
              siblings: siblingInfo.siblings,
            }
          : undefined,
        scholarshipDiscountMinor,
        scholarshipDetails,
        waiverDiscountMinor,
        waiverDetails,
        totalDeductionsMinor,
        finalPlannedAnnualMinor,
        finalPlannedTermlyMinor,
        finalPlannedMonthlyMinor,
      },
    };
  }
}

export const feeCalculationService = FeeCalculationService.getInstance();

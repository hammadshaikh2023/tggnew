/**
 * The Great Garden School OS - Canteen Food Safety & Thermal Compliance Service
 * 
 * ARCHITECTURE HARDENING (PHASE 21A-F BOUNDARY C):
 * - Enforces Institution-Configured Food-Safety Thresholds rather than hardcoded magic numbers.
 * - Supports configurable passing thresholds, critical violation definitions,
 *   equipment temperature thermal zones (Chiller, Freezer, Bain-Marie/Hot Holding),
 *   and batch expiry warning horizons.
 */

import {
  FoodSafetyInspection,
  FoodTemperatureLog,
  FoodSafetyThresholds,
} from '../../types/canteen';
import {
  MOCK_SAFETY_INSPECTIONS,
  MOCK_TEMPERATURE_LOGS,
  DEFAULT_ORG_ID,
  DEFAULT_CAMPUS_ID,
} from './mockCanteenData';

export const DEFAULT_FOOD_SAFETY_THRESHOLDS: FoodSafetyThresholds = {
  id: 'cfg-food-safety-institutional',
  organizationId: DEFAULT_ORG_ID,
  campusId: DEFAULT_CAMPUS_ID,
  passingScoreMinPercent: 80.0,
  conditionalPassScoreMinPercent: 70.0,
  criticalViolationsMaxAllowed: 0,
  criticalViolationCategories: ['CROSS_CONTAMINATION', 'TEMPERATURE'],
  hotHoldingMinTempC: 63.0,
  hotHoldingMaxTempC: 85.0,
  chillerMinTempC: 0.0,
  chillerMaxTempC: 4.0,
  freezerMinTempC: -25.0,
  freezerMaxTempC: -18.0,
  batchExpiryWarningDays: 3,
  temperatureComplianceTargetPercent: 95.0,
  updatedAt: '2026-03-01T08:00:00Z',
  updatedBy: 'Campus Health & Safety Committee',
};

class CanteenSafetyService {
  private inspections: FoodSafetyInspection[] = [...MOCK_SAFETY_INSPECTIONS];
  private tempLogs: FoodTemperatureLog[] = [...MOCK_TEMPERATURE_LOGS];
  private thresholds: FoodSafetyThresholds = { ...DEFAULT_FOOD_SAFETY_THRESHOLDS };

  // --- INSTITUTIONAL THRESHOLDS (BOUNDARY C) ---
  public getThresholds(orgId: string = DEFAULT_ORG_ID): FoodSafetyThresholds {
    return {
      ...this.thresholds,
      organizationId: orgId,
    };
  }

  public updateThresholds(
    updates: Partial<FoodSafetyThresholds>,
    performedBy: string = 'Safety Officer',
    orgId: string = DEFAULT_ORG_ID
  ): FoodSafetyThresholds {
    this.thresholds = {
      ...this.thresholds,
      ...updates,
      organizationId: orgId,
      updatedAt: new Date().toISOString(),
      updatedBy: performedBy,
    };
    return { ...this.thresholds };
  }

  // --- INSPECTIONS ---
  public getInspections(orgId: string = DEFAULT_ORG_ID): FoodSafetyInspection[] {
    return this.inspections.filter((i) => i.organizationId === orgId);
  }

  public getInspectionById(id: string, orgId: string = DEFAULT_ORG_ID): FoodSafetyInspection | undefined {
    return this.inspections.find((i) => i.id === id && i.organizationId === orgId);
  }

  public createInspection(
    data: Omit<FoodSafetyInspection, 'id' | 'inspectionNumber' | 'organizationId' | 'scorePercentage' | 'result' | 'criticalViolationsCount' | 'createdAt' | 'updatedAt'> & {
      organizationId?: string;
    },
    orgId: string = DEFAULT_ORG_ID
  ): FoodSafetyInspection {
    const year = new Date().getFullYear();
    const count = this.inspections.length + 1;
    const inspectionNumber = `TGG-CAN-SFT-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const currentThresholds = this.getThresholds(data.organizationId || orgId);

    const totalItems = data.checkItems.length || 1;
    const compliantItems = data.checkItems.filter((item) => item.isCompliant).length;
    const scorePercentage = Math.round((compliantItems / totalItems) * 100 * 10) / 10;
    const nonCompliant = data.checkItems.filter((item) => !item.isCompliant);

    // Evaluate critical violations based on institutionally configured categories
    const criticalViolationsCount = nonCompliant.filter((item) =>
      currentThresholds.criticalViolationCategories.includes(item.category)
    ).length;

    // Evaluate result dynamically against institutional pass/fail thresholds
    let result: 'PASSED' | 'CONDITIONAL_PASS' | 'FAILED' = 'PASSED';
    if (
      criticalViolationsCount > currentThresholds.criticalViolationsMaxAllowed ||
      scorePercentage < currentThresholds.conditionalPassScoreMinPercent
    ) {
      result = 'FAILED';
    } else if (scorePercentage < currentThresholds.passingScoreMinPercent) {
      result = 'CONDITIONAL_PASS';
    }

    const newInspection: FoodSafetyInspection = {
      ...data,
      id: `sft-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      inspectionNumber,
      organizationId: data.organizationId || orgId,
      scorePercentage,
      result,
      criticalViolationsCount,
      createdAt: now,
      updatedAt: now,
    };

    this.inspections.push(newInspection);
    return newInspection;
  }

  // --- TEMPERATURE LOGS ---
  public getTemperatureLogs(orgId: string = DEFAULT_ORG_ID): FoodTemperatureLog[] {
    return this.tempLogs
      .filter((t) => t.organizationId === orgId)
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  }

  public recordTemperature(
    data: Omit<FoodTemperatureLog, 'id' | 'logNumber' | 'organizationId' | 'isCompliant' | 'createdAt'> & {
      organizationId?: string;
    },
    orgId: string = DEFAULT_ORG_ID
  ): FoodTemperatureLog {
    const year = new Date().getFullYear();
    const count = this.tempLogs.length + 1;
    const logNumber = `TGG-CAN-TMP-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const currentThresholds = this.getThresholds(data.organizationId || orgId);

    // Default min/max from institutional configuration if not explicitly set
    let targetMin = data.targetTempMinC;
    let targetMax = data.targetTempMaxC;

    if (targetMin === undefined || targetMax === undefined) {
      if (data.equipmentCategory === 'CHILLER_REFRIGERATOR') {
        targetMin = currentThresholds.chillerMinTempC;
        targetMax = currentThresholds.chillerMaxTempC;
      } else if (data.equipmentCategory === 'FREEZER') {
        targetMin = currentThresholds.freezerMinTempC;
        targetMax = currentThresholds.freezerMaxTempC;
      } else if (
        data.equipmentCategory === 'BAIN_MARIE' ||
        data.equipmentCategory === 'HOT_HOLDING_CABINET'
      ) {
        targetMin = currentThresholds.hotHoldingMinTempC;
        targetMax = currentThresholds.hotHoldingMaxTempC;
      } else {
        targetMin = 0.0;
        targetMax = 100.0;
      }
    }

    const isCompliant =
      data.measuredTemperatureC >= targetMin &&
      data.measuredTemperatureC <= targetMax;

    const newLog: FoodTemperatureLog = {
      ...data,
      targetTempMinC: targetMin,
      targetTempMaxC: targetMax,
      id: `tmp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      logNumber,
      organizationId: data.organizationId || orgId,
      isCompliant,
      createdAt: now,
    };

    this.tempLogs.unshift(newLog);
    return newLog;
  }

  public getTemperatureComplianceRate(orgId: string = DEFAULT_ORG_ID): number {
    const logs = this.tempLogs.filter((t) => t.organizationId === orgId);
    if (logs.length === 0) return 100;
    const compliant = logs.filter((t) => t.isCompliant).length;
    return Math.round((compliant / logs.length) * 1000) / 10;
  }

  public resetToDefault(): void {
    this.inspections = [...MOCK_SAFETY_INSPECTIONS];
    this.tempLogs = [...MOCK_TEMPERATURE_LOGS];
    this.thresholds = { ...DEFAULT_FOOD_SAFETY_THRESHOLDS };
  }
}

export const canteenSafetyService = new CanteenSafetyService();

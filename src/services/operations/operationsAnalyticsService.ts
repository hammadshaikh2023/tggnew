/**
 * The Great Garden School OS - School Operations Analytics, Alerts & Data Quality Service
 * Calculates executive KPI summaries, tracks operations alerts, conducts automated
 * data quality audits across Assets & Inventory, and processes correction requests.
 */

import {
  SchoolOperationsKPIs,
  OperationsAlert,
  OperationsDataQualityIssue,
  SchoolOperationsSettings,
  AssetInventoryCorrectionRequest,
} from '../../types/assetInventory';
import { UserSession } from '../../types/auth';
import { assetService } from './assetService';
import { inventoryService } from './inventoryService';
import { auditService } from '../audit/auditService';
import {
  SEED_OPERATIONS_ALERTS,
  SEED_OPERATIONS_SETTINGS,
} from '../../db/assetInventorySeeds';

const STORAGE_KEYS = {
  ALERTS: 'tgg_operations_alerts_v1',
  SETTINGS: 'tgg_operations_settings_v1',
  CORRECTIONS: 'tgg_operations_corrections_v1',
  RESOLVED_DQ: 'tgg_operations_resolved_dq_v1',
};

class OperationsAnalyticsService {
  private alerts: OperationsAlert[] = [];
  private settings: SchoolOperationsSettings = { ...SEED_OPERATIONS_SETTINGS };
  private corrections: AssetInventoryCorrectionRequest[] = [];
  private resolvedDqIds: Set<string> = new Set();

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const storedAlerts = localStorage.getItem(STORAGE_KEYS.ALERTS);
      this.alerts = storedAlerts ? JSON.parse(storedAlerts) : [...SEED_OPERATIONS_ALERTS];

      const storedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      this.settings = storedSettings ? JSON.parse(storedSettings) : { ...SEED_OPERATIONS_SETTINGS };

      const storedCorrections = localStorage.getItem(STORAGE_KEYS.CORRECTIONS);
      this.corrections = storedCorrections ? JSON.parse(storedCorrections) : [];

      const storedResolvedDq = localStorage.getItem(STORAGE_KEYS.RESOLVED_DQ);
      if (storedResolvedDq) {
        this.resolvedDqIds = new Set(JSON.parse(storedResolvedDq));
      }
    } catch {
      this.alerts = [...SEED_OPERATIONS_ALERTS];
      this.settings = { ...SEED_OPERATIONS_SETTINGS };
      this.corrections = [];
      this.resolvedDqIds = new Set();
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(this.alerts));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(this.corrections));
      localStorage.setItem(STORAGE_KEYS.RESOLVED_DQ, JSON.stringify(Array.from(this.resolvedDqIds)));
    } catch {
      // Storage unavailable
    }
  }

  // ==========================================================================
  // EXECUTIVE KPIS
  // ==========================================================================

  public getKPIs(campusId?: string): SchoolOperationsKPIs {
    const assets = assetService.getAllAssets({ campusId });
    const items = inventoryService.getAllItems({ campusId });
    const assetStocktakes = assetService.getStocktakes(campusId);
    const invStocktakes = inventoryService.getStocktakes(campusId);
    const alerts = this.getAlerts({ campusId, status: 'OPEN' });
    const dqIssues = this.getDataQualityIssues().filter((i) => i.status === 'OPEN');

    const totalAssetsCount = assets.length;
    const activeAssetsCount = assets.filter((a) => a.lifecycleStatus === 'ACTIVE').length;
    const assignedAssetsCount = assets.filter((a) => a.lifecycleStatus === 'ASSIGNED').length;
    const inStorageAssetsCount = assets.filter((a) => a.lifecycleStatus === 'IN_STORAGE').length;
    const inRepairAssetsCount = assets.filter((a) => a.lifecycleStatus === 'IN_REPAIR').length;
    const missingAssetsCount = assets.filter((a) => a.lifecycleStatus === 'LOST').length;
    const damagedAssetsCount = assets.filter((a) => a.currentCondition === 'DAMAGED').length;
    const expiringWarrantiesCount = assets.filter((a) => a.warrantyStatus === 'EXPIRING').length;

    const totalInventoryItemsCount = items.length;
    const lowStockItemsCount = items.filter((i) => i.stockStatus === 'LOW').length;
    const criticalStockItemsCount = items.filter((i) => i.stockStatus === 'CRITICAL').length;
    const outOfStockItemsCount = items.filter((i) => i.stockStatus === 'OUT_OF_STOCK').length;

    const openStocktakesCount =
      assetStocktakes.filter((s) => s.status === 'OPEN' || s.status === 'COUNTING').length +
      invStocktakes.filter((s) => s.status === 'OPEN' || s.status === 'COUNTING').length;

    const unresolvedDiscrepanciesCount = assetStocktakes.reduce(
      (sum, s) => sum + s.discrepanciesCount,
      0
    );

    return {
      totalAssetsCount,
      activeAssetsCount,
      assignedAssetsCount,
      inStorageAssetsCount,
      inRepairAssetsCount,
      missingAssetsCount,
      damagedAssetsCount,
      expiringWarrantiesCount,
      totalInventoryItemsCount,
      lowStockItemsCount,
      criticalStockItemsCount,
      outOfStockItemsCount,
      openStocktakesCount,
      unresolvedDiscrepanciesCount,
      openAlertsCount: alerts.length,
      dataQualityIssuesCount: dqIssues.length,
    };
  }

  // ==========================================================================
  // OPERATIONS ALERTS
  // ==========================================================================

  public getAlerts(params?: {
    campusId?: string;
    status?: string;
    category?: string;
  }): OperationsAlert[] {
    let list = [...this.alerts];
    if (params?.campusId) {
      list = list.filter((a) => a.campusId === params.campusId);
    }
    if (params?.status) {
      list = list.filter((a) => a.status === params.status);
    }
    if (params?.category) {
      list = list.filter((a) => a.category === params.category);
    }
    return list;
  }

  public acknowledgeAlert(id: string, session?: UserSession | null): OperationsAlert {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) throw new Error(`Alert "${id}" not found.`);

    alert.status = 'ACKNOWLEDGED';
    alert.acknowledgedAt = new Date().toISOString();
    alert.acknowledgedByUserId = session?.userId || 'admin';
    this.saveState();
    return alert;
  }

  public resolveAlert(id: string, notes: string, session?: UserSession | null): OperationsAlert {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) throw new Error(`Alert "${id}" not found.`);

    alert.status = 'RESOLVED';
    alert.resolvedAt = new Date().toISOString();
    alert.resolvedByUserId = session?.userId || 'admin';
    alert.resolutionNotes = notes;
    this.saveState();
    return alert;
  }

  // ==========================================================================
  // DATA QUALITY ENGINE
  // ==========================================================================

  public getDataQualityIssues(): OperationsDataQualityIssue[] {
    const issues: OperationsDataQualityIssue[] = [];
    const assets = assetService.getAllAssets();
    const items = inventoryService.getAllItems();

    // 1. Asset checks
    const serialMap = new Map<string, string[]>();
    const tagMap = new Map<string, string[]>();

    for (const a of assets) {
      // Missing campus
      if (!a.campusId) {
        issues.push({
          id: `dq_ast_cmp_${a.id}`,
          domain: 'ASSET',
          issueType: 'MISSING_CAMPUS',
          severity: 'ERROR',
          recordId: a.id,
          recordIdentifier: a.assetNumber,
          description: `Asset "${a.name}" has no campus isolation boundary assigned.`,
          suggestedAction: 'Assign a valid campus.',
          detectedAt: a.createdAt,
          status: this.resolvedDqIds.has(`dq_ast_cmp_${a.id}`) ? 'RESOLVED' : 'OPEN',
        });
      }

      // Check serial collisions
      if (a.serialNumber) {
        const existing = serialMap.get(a.serialNumber) || [];
        existing.push(a.assetNumber);
        serialMap.set(a.serialNumber, existing);
      }

      // Check tag collisions
      if (a.assetTag) {
        const existingTags = tagMap.get(a.assetTag) || [];
        existingTags.push(a.assetNumber);
        tagMap.set(a.assetTag, existingTags);
      }

      // Active asset with expired warranty
      if (a.lifecycleStatus === 'ACTIVE' && a.warrantyStatus === 'EXPIRED') {
        issues.push({
          id: `dq_ast_war_${a.id}`,
          domain: 'ASSET',
          issueType: 'EXPIRED_WARRANTY_ACTIVE',
          severity: 'WARNING',
          recordId: a.id,
          recordIdentifier: a.assetNumber,
          description: `Asset "${a.assetNumber}" warranty has expired on ${a.warrantyEndDate}.`,
          suggestedAction: 'Review extended warranty or mark for routine in-house servicing.',
          detectedAt: new Date().toISOString(),
          status: this.resolvedDqIds.has(`dq_ast_war_${a.id}`) ? 'RESOLVED' : 'OPEN',
        });
      }
    }

    // Flag serial collisions
    for (const [serial, assetNumbers] of serialMap.entries()) {
      if (assetNumbers.length > 1) {
        issues.push({
          id: `dq_ast_ser_${serial}`,
          domain: 'ASSET',
          issueType: 'DUPLICATE_SERIAL',
          severity: 'ERROR',
          recordId: serial,
          recordIdentifier: assetNumbers.join(', '),
          description: `Duplicate serial number "${serial}" detected across assets: ${assetNumbers.join(', ')}`,
          suggestedAction: 'Verify physical device labels and update serial numbers.',
          detectedAt: new Date().toISOString(),
          status: this.resolvedDqIds.has(`dq_ast_ser_${serial}`) ? 'RESOLVED' : 'OPEN',
        });
      }
    }

    // 2. Inventory checks
    for (const item of items) {
      if (item.currentAvailableStock < 0) {
        issues.push({
          id: `dq_inv_neg_${item.id}`,
          domain: 'INVENTORY',
          issueType: 'NEGATIVE_STOCK',
          severity: 'ERROR',
          recordId: item.id,
          recordIdentifier: item.itemCode,
          description: `Inventory item "${item.itemName}" has negative stock balance (${item.currentAvailableStock}).`,
          suggestedAction: 'Perform stock count correction movement.',
          detectedAt: new Date().toISOString(),
          status: this.resolvedDqIds.has(`dq_inv_neg_${item.id}`) ? 'RESOLVED' : 'OPEN',
        });
      }

      if (!item.unitOfMeasure) {
        issues.push({
          id: `dq_inv_unt_${item.id}`,
          domain: 'INVENTORY',
          issueType: 'MISSING_UNIT',
          severity: 'ERROR',
          recordId: item.id,
          recordIdentifier: item.itemCode,
          description: `Inventory item "${item.itemName}" lacks unit of measure specification.`,
          suggestedAction: 'Set unit of measure (e.g. EACH, BOX, PACK).',
          detectedAt: item.createdAt,
          status: this.resolvedDqIds.has(`dq_inv_unt_${item.id}`) ? 'RESOLVED' : 'OPEN',
        });
      }
    }

    return issues;
  }

  public resolveDataQualityIssue(issueId: string): void {
    this.resolvedDqIds.add(issueId);
    this.saveState();
  }

  // ==========================================================================
  // SETTINGS & CORRECTION REQUESTS
  // ==========================================================================

  public getSettings(): SchoolOperationsSettings {
    return { ...this.settings };
  }

  public updateSettings(updates: Partial<SchoolOperationsSettings>): SchoolOperationsSettings {
    Object.assign(this.settings, updates);
    this.saveState();
    return { ...this.settings };
  }

  public getCorrections(): AssetInventoryCorrectionRequest[] {
    return [...this.corrections];
  }

  public submitCorrectionRequest(
    payload: {
      entityType: 'ASSET' | 'INVENTORY_ITEM' | 'STOCK_BALANCE';
      entityId: string;
      entityIdentifier: string;
      correctionField: string;
      originalValue: any;
      requestedValue: any;
      reason: string;
      justificationNotes?: string;
    },
    session?: UserSession | null
  ): AssetInventoryCorrectionRequest {
    const correction: AssetInventoryCorrectionRequest = {
      id: `cor_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      entityType: payload.entityType,
      entityId: payload.entityId,
      entityIdentifier: payload.entityIdentifier,
      correctionField: payload.correctionField,
      originalValue: payload.originalValue,
      requestedValue: payload.requestedValue,
      reason: payload.reason,
      justificationNotes: payload.justificationNotes,
      status: 'REQUESTED',
      requestedByUserId: session?.userId || 'admin',
      requestedByUserName: session?.fullName || 'Requester',
      requestedAt: new Date().toISOString(),
    };

    this.corrections.unshift(correction);
    this.saveState();

    auditService.log({
      action: 'CORRECTION_REQUESTED' as any,
      organizationId: correction.organizationId,
      campusId: correction.campusId,
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Requester',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'ASSET' as any,
      entityId: correction.entityId,
      entityName: correction.entityIdentifier,
      changesSummary: `Requested correction on ${payload.entityIdentifier} field "${payload.correctionField}"`,
      details: correction,
      status: 'SUCCESS',
    });

    return correction;
  }
}

export const operationsAnalyticsService = new OperationsAnalyticsService();

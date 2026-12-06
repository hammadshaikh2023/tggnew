/**
 * The Great Garden School OS - Phase 13D
 * Transport Finance, Fleet Maintenance, Safety, Contractor Costs & Analytics Service
 * Single source of truth for transport billing policies, maintenance lifecycles, pre-trip safety audits,
 * contractor agreements, and route financial intelligence.
 */

import {
  TransportFeePolicy,
  StudentTransportFeeSummary,
  VehicleMaintenanceRecord,
  VehicleMaintenanceSchedule,
  MaintenanceVendor,
  MaintenanceStatus,
  MaintenanceType,
  VehicleDailyPreTripCheck,
  VehicleSafetyIssue,
  VehicleSafetyHold,
  DriverTrainingRecord,
  VehicleContract,
  TransportOperationalCost,
  TransportDataQualityIssue,
  RouteCostAnalytics,
  FleetUtilizationItem,
} from '../../types/transportPhase13D';
import { InvoiceLineItem } from '../../types/finance';
import { UserSession } from '../../types/auth';
import { AuditActionType, AuditEntityType } from '../../types/audit';
import { MoneyUtil } from '../../utils/money';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { transportService } from './transportService';
import { studentTransportService } from './studentTransportService';
import { invoiceService } from '../finance/invoiceService';
import { studentService } from '../students/studentService';
import {
  SEED_TRANSPORT_FEE_POLICIES,
  SEED_MAINTENANCE_VENDORS,
  SEED_MAINTENANCE_SCHEDULES,
  SEED_MAINTENANCE_RECORDS,
  SEED_DAILY_PRE_TRIP_CHECKS,
  SEED_VEHICLE_SAFETY_ISSUES,
  SEED_DRIVER_TRAINING_RECORDS,
  SEED_VEHICLE_CONTRACTS,
  SEED_TRANSPORT_OPERATIONAL_COSTS,
} from '../../db/transportPhase13DSeeds';

const STORAGE_KEYS = {
  FEE_POLICIES: 'tgg_transport_fee_policies_v1',
  MAINTENANCE_RECORDS: 'tgg_transport_maintenance_records_v1',
  MAINTENANCE_SCHEDULES: 'tgg_transport_maintenance_schedules_v1',
  MAINTENANCE_VENDORS: 'tgg_transport_maintenance_vendors_v1',
  PRE_TRIP_CHECKS: 'tgg_transport_pre_trip_checks_v1',
  SAFETY_ISSUES: 'tgg_transport_safety_issues_v1',
  SAFETY_HOLDS: 'tgg_transport_safety_holds_v1',
  DRIVER_TRAINING: 'tgg_transport_driver_training_v1',
  CONTRACTS: 'tgg_transport_vehicle_contracts_v1',
  OPERATIONAL_COSTS: 'tgg_transport_operational_costs_v1',
};

class TransportFinanceMaintenanceService {
  private static instance: TransportFinanceMaintenanceService;

  private feePolicies: TransportFeePolicy[] = [];
  private maintenanceRecords: VehicleMaintenanceRecord[] = [];
  private maintenanceSchedules: VehicleMaintenanceSchedule[] = [];
  private maintenanceVendors: MaintenanceVendor[] = [];
  private preTripChecks: VehicleDailyPreTripCheck[] = [];
  private safetyIssues: VehicleSafetyIssue[] = [];
  private safetyHolds: VehicleSafetyHold[] = [];
  private driverTrainingRecords: DriverTrainingRecord[] = [];
  private vehicleContracts: VehicleContract[] = [];
  private operationalCosts: TransportOperationalCost[] = [];

  private listeners: Array<() => void> = [];

  private constructor() {
    this.loadState();
  }

  public static getInstance(): TransportFinanceMaintenanceService {
    if (!TransportFinanceMaintenanceService.instance) {
      TransportFinanceMaintenanceService.instance = new TransportFinanceMaintenanceService();
    }
    return TransportFinanceMaintenanceService.instance;
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  private notify(): void {
    this.listeners.forEach((cb) => cb());
  }

  private loadState(): void {
    try {
      const storedPolicies = localStorage.getItem(STORAGE_KEYS.FEE_POLICIES);
      this.feePolicies = storedPolicies ? JSON.parse(storedPolicies) : [...SEED_TRANSPORT_FEE_POLICIES];

      const storedRecords = localStorage.getItem(STORAGE_KEYS.MAINTENANCE_RECORDS);
      this.maintenanceRecords = storedRecords ? JSON.parse(storedRecords) : [...SEED_MAINTENANCE_RECORDS];

      const storedSchedules = localStorage.getItem(STORAGE_KEYS.MAINTENANCE_SCHEDULES);
      this.maintenanceSchedules = storedSchedules ? JSON.parse(storedSchedules) : [...SEED_MAINTENANCE_SCHEDULES];

      const storedVendors = localStorage.getItem(STORAGE_KEYS.MAINTENANCE_VENDORS);
      this.maintenanceVendors = storedVendors ? JSON.parse(storedVendors) : [...SEED_MAINTENANCE_VENDORS];

      const storedChecks = localStorage.getItem(STORAGE_KEYS.PRE_TRIP_CHECKS);
      this.preTripChecks = storedChecks ? JSON.parse(storedChecks) : [...SEED_DAILY_PRE_TRIP_CHECKS];

      const storedIssues = localStorage.getItem(STORAGE_KEYS.SAFETY_ISSUES);
      this.safetyIssues = storedIssues ? JSON.parse(storedIssues) : [...SEED_VEHICLE_SAFETY_ISSUES];

      const storedHolds = localStorage.getItem(STORAGE_KEYS.SAFETY_HOLDS);
      this.safetyHolds = storedHolds ? JSON.parse(storedHolds) : [];

      const storedTraining = localStorage.getItem(STORAGE_KEYS.DRIVER_TRAINING);
      this.driverTrainingRecords = storedTraining ? JSON.parse(storedTraining) : [...SEED_DRIVER_TRAINING_RECORDS];

      const storedContracts = localStorage.getItem(STORAGE_KEYS.CONTRACTS);
      this.vehicleContracts = storedContracts ? JSON.parse(storedContracts) : [...SEED_VEHICLE_CONTRACTS];

      const storedCosts = localStorage.getItem(STORAGE_KEYS.OPERATIONAL_COSTS);
      this.operationalCosts = storedCosts ? JSON.parse(storedCosts) : [...SEED_TRANSPORT_OPERATIONAL_COSTS];
    } catch (err) {
      console.error('Failed to load Transport Finance & Maintenance state:', err);
      this.feePolicies = [...SEED_TRANSPORT_FEE_POLICIES];
      this.maintenanceRecords = [...SEED_MAINTENANCE_RECORDS];
      this.maintenanceSchedules = [...SEED_MAINTENANCE_SCHEDULES];
      this.maintenanceVendors = [...SEED_MAINTENANCE_VENDORS];
      this.preTripChecks = [...SEED_DAILY_PRE_TRIP_CHECKS];
      this.safetyIssues = [...SEED_VEHICLE_SAFETY_ISSUES];
      this.safetyHolds = [];
      this.driverTrainingRecords = [...SEED_DRIVER_TRAINING_RECORDS];
      this.vehicleContracts = [...SEED_VEHICLE_CONTRACTS];
      this.operationalCosts = [...SEED_TRANSPORT_OPERATIONAL_COSTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.FEE_POLICIES, JSON.stringify(this.feePolicies));
      localStorage.setItem(STORAGE_KEYS.MAINTENANCE_RECORDS, JSON.stringify(this.maintenanceRecords));
      localStorage.setItem(STORAGE_KEYS.MAINTENANCE_SCHEDULES, JSON.stringify(this.maintenanceSchedules));
      localStorage.setItem(STORAGE_KEYS.MAINTENANCE_VENDORS, JSON.stringify(this.maintenanceVendors));
      localStorage.setItem(STORAGE_KEYS.PRE_TRIP_CHECKS, JSON.stringify(this.preTripChecks));
      localStorage.setItem(STORAGE_KEYS.SAFETY_ISSUES, JSON.stringify(this.safetyIssues));
      localStorage.setItem(STORAGE_KEYS.SAFETY_HOLDS, JSON.stringify(this.safetyHolds));
      localStorage.setItem(STORAGE_KEYS.DRIVER_TRAINING, JSON.stringify(this.driverTrainingRecords));
      localStorage.setItem(STORAGE_KEYS.CONTRACTS, JSON.stringify(this.vehicleContracts));
      localStorage.setItem(STORAGE_KEYS.OPERATIONAL_COSTS, JSON.stringify(this.operationalCosts));
      this.notify();
    } catch (err) {
      console.error('Failed to persist Transport Finance & Maintenance state:', err);
    }
  }

  private logAudit(
    session: UserSession | null,
    action: AuditActionType,
    entityType: AuditEntityType,
    entityId: string,
    entityName: string | undefined,
    organizationId: string,
    campusId: string | undefined,
    changesSummary: string,
    metadata?: any
  ): void {
    auditService.log({
      organizationId,
      campusId,
      actorId: session?.userId || 'usr_system',
      actorName: session?.fullName || 'Transport System',
      actorEmail: session?.email || 'system@tgg.edu',
      actorRole: session?.activeRole || 'transport_manager',
      action,
      entityType,
      entityId,
      entityName,
      changesSummary,
      metadata,
      status: 'SUCCESS',
    });
  }

  // ====================================================
  // 1. TRANSPORT FEES & POLICIES
  // ====================================================

  public getAllFeePolicies(campusId?: string): TransportFeePolicy[] {
    if (campusId) {
      return this.feePolicies.filter((p) => p.campusId === campusId);
    }
    return [...this.feePolicies];
  }

  public getFeePolicyById(id: string): TransportFeePolicy | undefined {
    return this.feePolicies.find((p) => p.id === id);
  }

  public createFeePolicy(
    payload: Omit<TransportFeePolicy, 'id' | 'createdAt' | 'updatedAt' | 'version'>,
    session: UserSession | null
  ): TransportFeePolicy {
    const newPolicy: TransportFeePolicy = {
      ...payload,
      id: `tfp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdById: session?.userId || 'usr_transport_mgr',
      createdByName: session?.fullName || 'Transport Manager',
    };

    this.feePolicies.push(newPolicy);
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_FEE_POLICY_CREATED',
      'TransportFeePolicy',
      newPolicy.id,
      newPolicy.name,
      newPolicy.organizationId,
      newPolicy.campusId,
      `Created transport fee policy: ${newPolicy.name} (${newPolicy.code})`,
      { policy: newPolicy }
    );

    return newPolicy;
  }

  public updateFeePolicy(
    id: string,
    updates: Partial<TransportFeePolicy>,
    session: UserSession | null
  ): TransportFeePolicy {
    const index = this.feePolicies.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error(`Transport Fee Policy with ID ${id} not found.`);
    }

    const previous = this.feePolicies[index];
    const updated: TransportFeePolicy = {
      ...previous,
      ...updates,
      version: previous.version + 1,
      updatedAt: new Date().toISOString(),
    };

    this.feePolicies[index] = updated;
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_FEE_POLICY_UPDATED',
      'TransportFeePolicy',
      updated.id,
      updated.name,
      updated.organizationId,
      updated.campusId,
      `Updated transport fee policy: ${updated.name} (v${updated.version})`,
      { previous, updated }
    );

    return updated;
  }

  /**
   * Resolves the matching transport fee policy for a student transport plan.
   * Priority: Route-specific policy > Campus default for plan type > General campus default.
   */
  public resolvePolicyForPlan(
    campusId: string,
    routeId: string,
    planType: 'ROUND_TRIP' | 'PICKUP_ONLY' | 'DROPOFF_ONLY'
  ): TransportFeePolicy | undefined {
    const activePolicies = this.feePolicies.filter(
      (p) => p.status === 'ACTIVE' && (!p.campusId || p.campusId === campusId)
    );

    // 1. Check for specific Route & exact planType
    if (routeId) {
      const routeSpecific = activePolicies.find(
        (p) => p.routeId === routeId && (p.transportPlanType === planType || p.transportPlanType === 'ALL')
      );
      if (routeSpecific) return routeSpecific;
    }

    // 2. Check for Campus Default matching planType
    const campusPlanType = activePolicies.find(
      (p) => !p.routeId && p.transportPlanType === planType
    );
    if (campusPlanType) return campusPlanType;

    // 3. Fallback to generic campus default
    const genericDefault = activePolicies.find(
      (p) => !p.routeId && (p.transportPlanType === 'ROUND_TRIP' || p.transportPlanType === 'ALL')
    );
    return genericDefault;
  }

  /**
   * Calculates the full financial fee summary for a student's active transport plan.
   */
  public calculateStudentTransportFee(
    studentId: string,
    planId?: string
  ): StudentTransportFeeSummary | null {
    const plan = planId
      ? studentTransportService.getPlanById(planId)
      : studentTransportService.getPlanByStudentId(studentId);

    if (!plan || plan.status !== 'ACTIVE') {
      return null;
    }

    const routeId = plan.pickupRouteId || plan.dropoffRouteId || '';
    const route = routeId ? transportService.getRouteById(routeId) : undefined;
    const planType = plan.transportType === 'FULL_ROUND_TRIP' ? 'ROUND_TRIP' : (plan.transportType as any);
    const policy = this.resolvePolicyForPlan(plan.campusId, routeId, planType);

    if (!policy) {
      return null;
    }

    const student = studentService.getStudentById(studentId);
    const baseMinor = policy.baseAmountMinor;

    // Concession / Sibling discount logic reuse
    let discountMinor = 0;
    const hasSibling = student?.guardians?.some((g) => g.relationship === 'Sibling') || (student as any)?.isSibling;
    if (policy.discountEligible && hasSibling) {
      discountMinor = Math.round(baseMinor * 0.1); // 10% sibling concession on transport
    }

    const netMinor = Math.max(0, baseMinor - discountMinor);

    // Check latest invoice
    const studentInvoices = invoiceService.getInvoicesForStudent(studentId);
    const latestInvoice = studentInvoices.find((inv) =>
      inv.lineItems.some(
        (li) =>
          li.feeTypeId === policy.feeTypeId ||
          li.categoryName.toLowerCase().includes('transport') ||
          (li.description && li.description.includes('Transport'))
      )
    );

    return {
      studentId: plan.studentId,
      studentName: plan.studentName,
      planId: plan.id,
      planStatus: plan.status,
      policyId: policy.id,
      policyName: policy.name,
      routeId,
      routeName: route?.routeName || plan.pickupRouteName || plan.dropoffRouteName || 'Assigned Bus Route',
      transportPlanType: plan.transportType,
      billingFrequency: policy.billingFrequency,
      baseAmountMinor: baseMinor,
      discountDeductionMinor: discountMinor,
      waiverMinor: 0,
      netPlannedAmountMinor: netMinor,
      currency: policy.currency,
      effectiveFrom: plan.effectiveFrom,
      effectiveUntil: plan.effectiveUntil,
      latestInvoiceId: latestInvoice?.id,
      latestInvoiceNumber: latestInvoice?.invoiceNumber,
      latestInvoiceStatus: latestInvoice?.status,
      isBilledInCurrentPeriod: !!latestInvoice,
    };
  }

  /**
   * Generates an invoice line item representing transport for canonical billing.
   */
  public generateTransportLineItem(
    studentId: string,
    periodFrequency: string = 'monthly'
  ): InvoiceLineItem | null {
    const feeSummary = this.calculateStudentTransportFee(studentId);
    if (!feeSummary) return null;

    let quantity = 1;
    if (periodFrequency === 'termly' && feeSummary.billingFrequency === 'monthly') {
      quantity = 3;
    }

    const gross = feeSummary.baseAmountMinor * quantity;
    const discount = feeSummary.discountDeductionMinor * quantity;
    const net = Math.max(0, gross - discount);

    return {
      id: `ili_trn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      feeTypeId: 'ft_transport_monthly',
      feeTypeName: 'School Bus Transport (Zone A/B)',
      feeTypeCode: 'FT-TRN-OPT',
      categoryName: 'Transport & Commute',
      description: `Transport Commute: ${feeSummary.routeName} (${feeSummary.transportPlanType}) - Ref Plan ${feeSummary.planId.substring(0, 10)}`,
      unitAmountMinor: feeSummary.baseAmountMinor,
      quantity,
      grossAmountMinor: gross,
      discountDeductionMinor: discount,
      discountDescription: discount > 0 ? 'Eligible Transport Concession' : undefined,
      netAmountMinor: net,
      taxPercentage: 0,
      taxAmountMinor: 0,
      totalLineMinor: net,
      isTaxable: false,
      frequency: feeSummary.billingFrequency,
      displayOrder: 10,
    };
  }

  // ====================================================
  // 2. FLEET MAINTENANCE & REPAIRS
  // ====================================================

  public getAllMaintenanceRecords(filters?: {
    vehicleId?: string;
    status?: MaintenanceStatus;
    type?: MaintenanceType;
  }): VehicleMaintenanceRecord[] {
    let list = [...this.maintenanceRecords];
    if (filters?.vehicleId) {
      list = list.filter((r) => r.vehicleId === filters.vehicleId);
    }
    if (filters?.status) {
      list = list.filter((r) => r.status === filters.status);
    }
    if (filters?.type) {
      list = list.filter((r) => r.maintenanceType === filters.type);
    }
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }

  public getMaintenanceRecordById(id: string): VehicleMaintenanceRecord | undefined {
    return this.maintenanceRecords.find((r) => r.id === id);
  }

  public createMaintenanceRecord(
    payload: Omit<VehicleMaintenanceRecord, 'id' | 'createdAt' | 'updatedAt' | 'statusHistory' | 'totalCostMinor'>,
    session: UserSession | null
  ): VehicleMaintenanceRecord {
    // Safe Money Calculation
    const partsSum = payload.parts.reduce((sum, p) => sum + p.totalCostMinor, 0);
    const partsCostMinor = payload.partsCostMinor || partsSum;
    const laborCostMinor = payload.laborCostMinor || 0;
    const otherCostMinor = payload.otherCostMinor || 0;
    const totalCostMinor = partsCostMinor + laborCostMinor + otherCostMinor;

    const newRecord: VehicleMaintenanceRecord = {
      ...payload,
      id: `mrec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      partsCostMinor,
      laborCostMinor,
      otherCostMinor,
      totalCostMinor,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      statusHistory: [
        {
          timestamp: new Date().toISOString(),
          toStatus: payload.status,
          actor: session?.fullName || 'Transport Officer',
          notes: 'Maintenance logged in system',
        },
      ],
    };

    this.maintenanceRecords.push(newRecord);

    // If vehicle is in progress maintenance, mark vehicle operational status as UNDER_MAINTENANCE
    if (newRecord.status === 'IN_PROGRESS') {
      transportService.updateVehicleStatus(newRecord.vehicleId, 'UNDER_MAINTENANCE');
    }

    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_MAINTENANCE_RECORDED',
      'TransportMaintenanceRecord',
      newRecord.id,
      newRecord.fleetNumber,
      newRecord.organizationId,
      newRecord.campusId,
      `Created maintenance record for ${newRecord.fleetNumber}: ${newRecord.maintenanceType} (${MoneyUtil.format(newRecord.totalCostMinor, newRecord.currency)})`,
      { record: newRecord }
    );

    return newRecord;
  }

  public updateMaintenanceStatus(
    id: string,
    toStatus: MaintenanceStatus,
    notes: string,
    session: UserSession | null
  ): VehicleMaintenanceRecord {
    const index = this.maintenanceRecords.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new Error(`Maintenance record ${id} not found.`);
    }

    const previous = this.maintenanceRecords[index];
    const fromStatus = previous.status;

    const updated: VehicleMaintenanceRecord = {
      ...previous,
      status: toStatus,
      updatedAt: new Date().toISOString(),
      statusHistory: [
        ...previous.statusHistory,
        {
          timestamp: new Date().toISOString(),
          fromStatus,
          toStatus,
          actor: session?.fullName || 'Transport Lead',
          notes,
        },
      ],
    };

    // Status impact on vehicle operational status
    if (toStatus === 'IN_PROGRESS') {
      transportService.updateVehicleStatus(updated.vehicleId, 'UNDER_MAINTENANCE');
    } else if (toStatus === 'COMPLETED' || toStatus === 'CANCELLED') {
      // Check if any other records are currently IN_PROGRESS for this vehicle
      const otherActive = this.maintenanceRecords.some(
        (r) => r.id !== updated.id && r.vehicleId === updated.vehicleId && r.status === 'IN_PROGRESS'
      );
      if (!otherActive) {
        transportService.updateVehicleStatus(updated.vehicleId, 'AVAILABLE');
      }
    }

    this.maintenanceRecords[index] = updated;
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_MAINTENANCE_UPDATED',
      'TransportMaintenanceRecord',
      updated.id,
      updated.fleetNumber,
      updated.organizationId,
      updated.campusId,
      `Updated maintenance status on ${updated.fleetNumber} from ${fromStatus} to ${toStatus}`,
      { fromStatus, toStatus, notes }
    );

    return updated;
  }

  public getAllSchedules(vehicleId?: string): VehicleMaintenanceSchedule[] {
    if (vehicleId) {
      return this.maintenanceSchedules.filter((s) => s.vehicleId === vehicleId);
    }
    return [...this.maintenanceSchedules];
  }

  public createSchedule(
    payload: Omit<VehicleMaintenanceSchedule, 'id' | 'createdAt'>,
    session: UserSession | null
  ): VehicleMaintenanceSchedule {
    const newSchedule: VehicleMaintenanceSchedule = {
      ...payload,
      id: `msched_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.maintenanceSchedules.push(newSchedule);
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_MAINTENANCE_SCHEDULED',
      'TransportMaintenanceSchedule',
      newSchedule.id,
      newSchedule.title,
      newSchedule.organizationId,
      newSchedule.campusId,
      `Created maintenance schedule for ${newSchedule.fleetNumber}: ${newSchedule.title}`,
      { schedule: newSchedule }
    );

    return newSchedule;
  }

  public getAllVendors(): MaintenanceVendor[] {
    return [...this.maintenanceVendors];
  }

  public createVendor(
    payload: Omit<MaintenanceVendor, 'id' | 'createdAt'>,
    session: UserSession | null
  ): MaintenanceVendor {
    const newVendor: MaintenanceVendor = {
      ...payload,
      id: `mven_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.maintenanceVendors.push(newVendor);
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_VENDOR_CREATED',
      'TransportMaintenanceVendor',
      newVendor.id,
      newVendor.name,
      newVendor.organizationId,
      newVendor.campusId,
      `Created maintenance vendor: ${newVendor.name}`,
      { vendor: newVendor }
    );

    return newVendor;
  }

  // ====================================================
  // 3. VEHICLE SAFETY & DAILY PRE-TRIP CHECKS
  // ====================================================

  public getDailyPreTripChecks(filters?: { vehicleId?: string; checkDate?: string }): VehicleDailyPreTripCheck[] {
    let list = [...this.preTripChecks];
    if (filters?.vehicleId) {
      list = list.filter((c) => c.vehicleId === filters.vehicleId);
    }
    if (filters?.checkDate) {
      list = list.filter((c) => c.checkDate === filters.checkDate);
    }
    return list.sort((a, b) => b.conductedAt.localeCompare(a.conductedAt));
  }

  public recordDailyPreTripCheck(
    payload: Omit<VehicleDailyPreTripCheck, 'id' | 'conductedAt'>,
    session: UserSession | null
  ): VehicleDailyPreTripCheck {
    // Determine overall status based on mandatory check failure
    const hasMandatoryFailure = payload.items.some((item) => item.isMandatory && !item.passed);
    const hasAnyFailure = payload.items.some((item) => !item.passed);

    let status: 'READY' | 'ISSUE_FOUND' | 'BLOCKED' = 'READY';
    if (hasMandatoryFailure) {
      status = 'BLOCKED';
    } else if (hasAnyFailure) {
      status = 'ISSUE_FOUND';
    }

    const newCheck: VehicleDailyPreTripCheck = {
      ...payload,
      id: `ptc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      overallStatus: status,
      conductedAt: new Date().toISOString(),
    };

    this.preTripChecks.push(newCheck);

    // If blocked, automatically create a high-severity safety issue
    if (status === 'BLOCKED') {
      const failedMandatoryItems = payload.items.filter((i) => i.isMandatory && !i.passed);
      this.createSafetyIssue(
        {
          organizationId: payload.organizationId,
          campusId: payload.campusId,
          vehicleId: payload.vehicleId,
          vehicleRegistration: payload.vehicleRegistration,
          fleetNumber: payload.fleetNumber,
          category: 'BRAKES',
          severity: 'HIGH',
          description: `Pre-trip check blocked vehicle departure due to failed mandatory items: ${failedMandatoryItems.map((f) => f.name).join(', ')}`,
          reportedBy: session?.userId || payload.driverId,
          reportedByName: session?.fullName || payload.driverName,
          status: 'OPEN',
        },
        session
      );
    }

    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_SAFETY_CHECK_RECORDED',
      'TransportSafetyCheck',
      newCheck.id,
      newCheck.fleetNumber,
      newCheck.organizationId,
      newCheck.campusId,
      `Conducted daily pre-trip checklist for ${newCheck.fleetNumber}: Status ${status}`,
      { check: newCheck }
    );

    return newCheck;
  }

  public getAllSafetyIssues(filters?: { vehicleId?: string; status?: string }): VehicleSafetyIssue[] {
    let list = [...this.safetyIssues];
    if (filters?.vehicleId) {
      list = list.filter((i) => i.vehicleId === filters.vehicleId);
    }
    if (filters?.status) {
      list = list.filter((i) => i.status === filters.status);
    }
    return list.sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
  }

  public createSafetyIssue(
    payload: Omit<VehicleSafetyIssue, 'id' | 'reportedAt'>,
    session: UserSession | null
  ): VehicleSafetyIssue {
    const newIssue: VehicleSafetyIssue = {
      ...payload,
      id: `siss_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      reportedAt: new Date().toISOString(),
    };

    this.safetyIssues.push(newIssue);

    // If CRITICAL severity, immediately notify
    if (newIssue.severity === 'CRITICAL') {
      notificationService.send({
        title: `CRITICAL Vehicle Safety Alert: ${newIssue.fleetNumber}`,
        message: `A critical safety issue was reported for ${newIssue.fleetNumber}: "${newIssue.description}". Vehicle inspection required immediately.`,
        priority: 'urgent',
        category: 'transport',
      });
    }

    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_SAFETY_ISSUE_CREATED',
      'TransportSafetyIssue',
      newIssue.id,
      newIssue.fleetNumber,
      newIssue.organizationId,
      newIssue.campusId,
      `Reported safety issue on ${newIssue.fleetNumber}: ${newIssue.severity} - ${newIssue.category}`,
      { issue: newIssue }
    );

    return newIssue;
  }

  public updateSafetyIssueStatus(
    id: string,
    status: VehicleSafetyIssue['status'],
    session: UserSession | null,
    resolutionNotes?: string
  ): VehicleSafetyIssue {
    const index = this.safetyIssues.findIndex((i) => i.id === id);
    if (index === -1) {
      throw new Error(`Safety Issue ${id} not found.`);
    }

    const previous = this.safetyIssues[index];
    const isResolved = status === 'RESOLVED' || status === 'CLOSED';

    const updated: VehicleSafetyIssue = {
      ...previous,
      status,
      resolutionNotes: resolutionNotes || previous.resolutionNotes,
      resolvedBy: isResolved ? session?.userId : previous.resolvedBy,
      resolvedByName: isResolved ? session?.fullName : previous.resolvedByName,
      resolvedAt: isResolved ? new Date().toISOString() : previous.resolvedAt,
    };

    this.safetyIssues[index] = updated;
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_SAFETY_ISSUE_RESOLVED',
      'TransportSafetyIssue',
      updated.id,
      updated.fleetNumber,
      updated.organizationId,
      updated.campusId,
      `Updated safety issue status on ${updated.fleetNumber} to ${status}`,
      { previous, updated }
    );

    return updated;
  }

  // ----------------------------------------------------
  // Safety Hold / Release
  // ----------------------------------------------------

  public getActiveSafetyHold(vehicleId: string): VehicleSafetyHold | undefined {
    return this.safetyHolds.find((h) => h.vehicleId === vehicleId && h.status === 'ACTIVE');
  }

  public getAllSafetyHolds(): VehicleSafetyHold[] {
    return [...this.safetyHolds];
  }

  public placeVehicleOnSafetyHold(
    vehicleId: string,
    reason: string,
    session: UserSession | null
  ): VehicleSafetyHold {
    const vehicle = transportService.getVehicleById(vehicleId);
    if (!vehicle) {
      throw new Error(`Vehicle ${vehicleId} not found.`);
    }

    // Check if already held
    const existing = this.getActiveSafetyHold(vehicleId);
    if (existing) {
      return existing;
    }

    const newHold: VehicleSafetyHold = {
      id: `shold_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: vehicle.organizationId,
      campusId: vehicle.campusId,
      vehicleId: vehicle.id,
      vehicleRegistration: vehicle.registrationNumber,
      fleetNumber: vehicle.fleetNumber,
      reason,
      heldBy: session?.userId || 'usr_transport_mgr',
      heldByName: session?.fullName || 'Transport Lead',
      heldAt: new Date().toISOString(),
      status: 'ACTIVE',
    };

    this.safetyHolds.push(newHold);

    // Update vehicle status in transportService to OUT_OF_SERVICE
    transportService.updateVehicleStatus(vehicleId, 'OUT_OF_SERVICE');

    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_SAFETY_HOLD_PLACED',
      'TransportSafetyHold',
      newHold.id,
      newHold.fleetNumber,
      newHold.organizationId,
      newHold.campusId,
      `PLACED VEHICLE ON SAFETY HOLD: ${newHold.fleetNumber} (${newHold.vehicleRegistration}). Reason: ${reason}`,
      { hold: newHold }
    );

    notificationService.send({
      title: `VEHICLE SAFETY HOLD: ${newHold.fleetNumber}`,
      message: `Vehicle ${newHold.fleetNumber} has been placed on SAFETY HOLD: "${reason}". It cannot be dispatched for any trip until formally inspected and released.`,
      priority: 'urgent',
      category: 'transport',
    });

    return newHold;
  }

  public releaseVehicleSafetyHold(
    holdId: string,
    releaseReason: string,
    session: UserSession | null,
    inspectionRef?: string
  ): VehicleSafetyHold {
    const index = this.safetyHolds.findIndex((h) => h.id === holdId && h.status === 'ACTIVE');
    if (index === -1) {
      throw new Error(`Active safety hold ${holdId} not found.`);
    }

    const previous = this.safetyHolds[index];
    const released: VehicleSafetyHold = {
      ...previous,
      status: 'RELEASED',
      releasedBy: session?.userId || 'usr_transport_mgr',
      releasedByName: session?.fullName || 'Transport Safety Officer',
      releasedAt: new Date().toISOString(),
      releaseReason,
      inspectionReferenceId: inspectionRef,
    };

    this.safetyHolds[index] = released;

    // Reactivate vehicle status to AVAILABLE
    transportService.updateVehicleStatus(released.vehicleId, 'AVAILABLE');

    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_SAFETY_HOLD_RELEASED',
      'TransportSafetyHold',
      released.id,
      released.fleetNumber,
      released.organizationId,
      released.campusId,
      `RELEASED VEHICLE FROM SAFETY HOLD: ${released.fleetNumber}. Reason: ${releaseReason}`,
      { released }
    );

    return released;
  }

  // ====================================================
  // 4. DRIVER TRAINING & COMPLIANCE
  // ====================================================

  public getDriverTrainingRecords(driverId?: string): DriverTrainingRecord[] {
    if (driverId) {
      return this.driverTrainingRecords.filter((t) => t.driverId === driverId);
    }
    return [...this.driverTrainingRecords];
  }

  public recordDriverTraining(
    payload: Omit<DriverTrainingRecord, 'id' | 'createdAt'>,
    session: UserSession | null
  ): DriverTrainingRecord {
    const newRecord: DriverTrainingRecord = {
      ...payload,
      id: `dtr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.driverTrainingRecords.push(newRecord);
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_DRIVER_TRAINING_RECORDED',
      'TransportDriverTraining',
      newRecord.id,
      newRecord.driverName,
      newRecord.organizationId,
      newRecord.campusId,
      `Recorded driver training for ${newRecord.driverName}: ${newRecord.title}`,
      { training: newRecord }
    );

    return newRecord;
  }

  public getDriverComplianceSummary(): {
    totalDrivers: number;
    fullyCompliant: number;
    expiringSoon: number;
    expiredOrIncomplete: number;
    list: {
      driverId: string;
      driverName: string;
      status: string;
      validCertificatesCount: number;
      expiringCertificatesCount: number;
      expiredCertificatesCount: number;
    }[];
  } {
    const drivers = transportService.getAllDrivers();
    const todayStr = new Date().toISOString().split('T')[0];

    const list = drivers.map((driver) => {
      const records = this.driverTrainingRecords.filter((r) => r.driverId === driver.id);
      const expiredCount = records.filter(
        (r) => r.status === 'EXPIRED' || (r.expiryDate && r.expiryDate < todayStr)
      ).length;
      const expiringCount = records.filter((r) => {
        if (!r.expiryDate) return false;
        const diffDays = (new Date(r.expiryDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
        return diffDays >= 0 && diffDays <= 30;
      }).length;
      const validCount = records.filter((r) => r.status === 'VALID').length;

      let complianceStatus = 'COMPLIANT';
      if (expiredCount > 0 || !driver.eligibilityChecklist.licenseValid) {
        complianceStatus = 'INCOMPLETE';
      } else if (expiringCount > 0) {
        complianceStatus = 'EXPIRING_SOON';
      }

      return {
        driverId: driver.id,
        driverName: driver.fullName,
        status: complianceStatus,
        validCertificatesCount: validCount,
        expiringCertificatesCount: expiringCount,
        expiredCertificatesCount: expiredCount,
      };
    });

    return {
      totalDrivers: drivers.length,
      fullyCompliant: list.filter((d) => d.status === 'COMPLIANT').length,
      expiringSoon: list.filter((d) => d.status === 'EXPIRING_SOON').length,
      expiredOrIncomplete: list.filter((d) => d.status === 'INCOMPLETE').length,
      list,
    };
  }

  // ====================================================
  // 5. VEHICLE CONTRACTS & OPERATIONAL COSTS
  // ====================================================

  public getAllContracts(): VehicleContract[] {
    return [...this.vehicleContracts];
  }

  public createContract(
    payload: Omit<VehicleContract, 'id' | 'createdAt'>,
    session: UserSession | null
  ): VehicleContract {
    const newContract: VehicleContract = {
      ...payload,
      id: `vcon_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.vehicleContracts.push(newContract);
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_CONTRACT_CREATED',
      'TransportVehicleContract',
      newContract.id,
      newContract.fleetNumber,
      newContract.organizationId,
      newContract.campusId,
      `Registered contractor agreement for ${newContract.fleetNumber} with ${newContract.contractorName}`,
      { contract: newContract }
    );

    return newContract;
  }

  public getAllOperationalCosts(filters?: {
    vehicleId?: string;
    routeId?: string;
    category?: string;
  }): TransportOperationalCost[] {
    let list = [...this.operationalCosts];
    if (filters?.vehicleId) {
      list = list.filter((c) => c.vehicleId === filters.vehicleId);
    }
    if (filters?.routeId) {
      list = list.filter((c) => c.routeId === filters.routeId);
    }
    if (filters?.category) {
      list = list.filter((c) => c.category === filters.category);
    }
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }

  public recordOperationalCost(
    payload: Omit<TransportOperationalCost, 'id' | 'createdAt'>,
    session: UserSession | null
  ): TransportOperationalCost {
    const newCost: TransportOperationalCost = {
      ...payload,
      id: `topc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.operationalCosts.push(newCost);
    this.persist();

    this.logAudit(
      session,
      'TRANSPORT_COST_RECORDED',
      'TransportOperationalCost',
      newCost.id,
      newCost.description,
      newCost.organizationId,
      newCost.campusId,
      `Logged operational transport expense: ${newCost.category} - ${MoneyUtil.format(newCost.amountMinor, newCost.currency)} (${newCost.description})`,
      { cost: newCost }
    );

    return newCost;
  }

  // ====================================================
  // 6. ANALYTICS & ROUTE COSTING
  // ====================================================

  public getRouteCostAnalytics(campusId?: string): RouteCostAnalytics[] {
    const routes = transportService.getRoutesByCampus(campusId);
    const plans = studentTransportService.getAllPlans();
    const allInvoices = invoiceService.getInvoices({ campusId });

    return routes.map((route) => {
      const activeStudents = plans.filter(
        (p) => (p.pickupRouteId === route.id || p.dropoffRouteId === route.id) && p.status === 'ACTIVE'
      ).length;

      // Maintenance costs attributed to this route
      const maintCost = this.maintenanceRecords
        .filter((r) => {
          const veh = transportService.getVehicleById(r.vehicleId);
          return veh?.currentAssignedRouteId === route.id;
        })
        .reduce((sum, r) => sum + r.totalCostMinor, 0);

      // Contractor costs attributed to this route
      const contractorCost = this.operationalCosts
        .filter((c) => c.routeId === route.id && c.category === 'CONTRACTOR')
        .reduce((sum, c) => sum + c.amountMinor, 0);

      // Other operational costs
      const otherCost = this.operationalCosts
        .filter((c) => c.routeId === route.id && c.category !== 'CONTRACTOR')
        .reduce((sum, c) => sum + c.amountMinor, 0);

      const totalOpCost = maintCost + contractorCost + otherCost;

      // Revenue billed & collected from invoices for students on this route
      let billedMinor = 0;
      let collectedMinor = 0;

      const studentIdsOnRoute = new Set(
        plans
          .filter((p) => (p.pickupRouteId === route.id || p.dropoffRouteId === route.id) && p.status === 'ACTIVE')
          .map((p) => p.studentId)
      );

      allInvoices.forEach((inv) => {
        if (studentIdsOnRoute.has(inv.studentId)) {
          inv.lineItems.forEach((li) => {
            if (
              li.categoryName.toLowerCase().includes('transport') ||
              li.feeTypeCode.includes('TRN')
            ) {
              billedMinor += li.totalLineMinor;
              if (inv.status === 'paid') {
                collectedMinor += li.totalLineMinor;
              } else if (inv.status === 'partially_paid' && inv.netPayableMinor > 0) {
                const ratio = inv.amountPaidMinor / inv.netPayableMinor;
                collectedMinor += Math.round(li.totalLineMinor * ratio);
              }
            }
          });
        }
      });

      const outstandingMinor = Math.max(0, billedMinor - collectedMinor);
      const costPerStudent = activeStudents > 0 ? Math.round(totalOpCost / activeStudents) : 0;
      const completedTripsCount = 42; // standard operational monthly runs

      return {
        routeId: route.id,
        routeCode: route.routeCode,
        routeName: route.routeName,
        campusId: route.campusId,
        activeStudents,
        completedTripsCount,
        maintenanceCostMinor: maintCost,
        contractorCostMinor: contractorCost,
        otherOperationalCostMinor: otherCost,
        totalOperationalCostMinor: totalOpCost,
        feeRevenueBilledMinor: billedMinor,
        feeRevenueCollectedMinor: collectedMinor,
        feeOutstandingMinor: outstandingMinor,
        operationalCostPerStudentMinor: costPerStudent,
        costPerTripMinor: completedTripsCount > 0 ? Math.round(totalOpCost / completedTripsCount) : 0,
        currency: 'AED',
      };
    });
  }

  public getFleetUtilizationAnalytics(): FleetUtilizationItem[] {
    const vehicles = transportService.getAllVehicles();

    return vehicles.map((veh) => {
      const isSafetyHeld = !!this.getActiveSafetyHold(veh.id);
      const vehMaint = this.maintenanceRecords.filter((r) => r.vehicleId === veh.id);
      const totalCost = vehMaint.reduce((sum, r) => sum + r.totalCostMinor, 0);

      // Determine replacement review triggers
      const replacementReasons: string[] = [];
      if (totalCost > 250000) {
        replacementReasons.push('Cumulative maintenance cost exceeds 2,500 AED baseline');
      }
      if (vehMaint.length >= 5) {
        replacementReasons.push('High breakdown/service frequency (>= 5 records)');
      }
      if (veh.year < 2018) {
        replacementReasons.push(`Vehicle age exceeds 8 years (Model Year ${veh.year})`);
      }
      if (isSafetyHeld) {
        replacementReasons.push('Vehicle currently restricted under active safety hold');
      }

      return {
        vehicleId: veh.id,
        fleetNumber: veh.fleetNumber,
        registrationNumber: veh.registrationNumber,
        ownershipType: veh.ownershipType,
        status: isSafetyHeld ? 'SAFETY_HOLD' : veh.status,
        isSafetyHeld,
        totalTripsRun: 65, // Standard operational trip baseline
        estimatedOperatingHours: 110,
        totalMaintenanceCostMinor: totalCost,
        lastServiceDate: vehMaint.length > 0 ? vehMaint[0].date : undefined,
        replacementReviewSuggested: replacementReasons.length > 0,
        replacementReviewReasons: replacementReasons,
      };
    });
  }

  public getTransportFinancialSummary(campusId?: string): {
    totalBilledMinor: number;
    totalCollectedMinor: number;
    totalOutstandingMinor: number;
    totalOperationalCostsMinor: number;
    activeStudentsWithTransport: number;
  } {
    const routeAnalytics = this.getRouteCostAnalytics(campusId);
    const totalBilled = routeAnalytics.reduce((s, r) => s + r.feeRevenueBilledMinor, 0);
    const totalCollected = routeAnalytics.reduce((s, r) => s + r.feeRevenueCollectedMinor, 0);
    const totalOutstanding = routeAnalytics.reduce((s, r) => s + r.feeOutstandingMinor, 0);
    const totalOpCosts = routeAnalytics.reduce((s, r) => s + r.totalOperationalCostMinor, 0);
    const activeStudents = routeAnalytics.reduce((s, r) => s + r.activeStudents, 0);

    return {
      totalBilledMinor: totalBilled,
      totalCollectedMinor: totalCollected,
      totalOutstandingMinor: totalOutstanding,
      totalOperationalCostsMinor: totalOpCosts,
      activeStudentsWithTransport: activeStudents,
    };
  }

  // ====================================================
  // 7. DATA QUALITY ENGINE
  // ====================================================

  public runDataQualityAudit(): TransportDataQualityIssue[] {
    const issues: TransportDataQualityIssue[] = [];
    const activePlans = studentTransportService.getAllPlans().filter((p) => p.status === 'ACTIVE');
    const vehicles = transportService.getAllVehicles();
    const drivers = transportService.getAllDrivers();
    const todayStr = new Date().toISOString().split('T')[0];

    // 1. Active plans without matching fee policy
    activePlans.forEach((plan) => {
      const routeId = plan.pickupRouteId || plan.dropoffRouteId || '';
      const planType = plan.transportType === 'FULL_ROUND_TRIP' ? 'ROUND_TRIP' : (plan.transportType as any);
      const policy = this.resolvePolicyForPlan(plan.campusId, routeId, planType);
      if (!policy) {
        issues.push({
          id: `dqi_plan_${plan.id}`,
          severity: 'HIGH',
          category: 'FEE_PLAN',
          title: `Missing Fee Policy for Active Plan`,
          description: `Student ${plan.studentName} has active transport on Route ${routeId || 'unassigned'} but no valid Transport Fee Policy was found for ${plan.transportType}.`,
          entityType: 'STUDENT_PLAN',
          entityId: plan.id,
          entityIdentifier: plan.studentName,
          suggestedAction: `Configure a fee policy for route ${routeId || 'this campus'} or campus default.`,
          detectedAt: new Date().toISOString(),
        });
      }
    });

    // 2. Safety-held vehicles assigned to active routes
    vehicles.forEach((veh) => {
      const hold = this.getActiveSafetyHold(veh.id);
      if (hold && veh.currentAssignedRouteId) {
        issues.push({
          id: `dqi_hold_${veh.id}`,
          severity: 'CRITICAL',
          category: 'SAFETY',
          title: `Safety-Held Vehicle Assigned to Route`,
          description: `Vehicle ${veh.fleetNumber} (${veh.registrationNumber}) is under SAFETY HOLD but remains linked to route ${veh.currentAssignedRouteId}.`,
          entityType: 'VEHICLE',
          entityId: veh.id,
          entityIdentifier: veh.fleetNumber,
          suggestedAction: `Reassign the route to an active substitute vehicle immediately.`,
          detectedAt: new Date().toISOString(),
        });
      }
    });

    // 3. Vehicles under maintenance assigned to active routes
    vehicles.forEach((veh) => {
      const isUnderMaintenance = this.maintenanceRecords.some(
        (r) => r.vehicleId === veh.id && r.status === 'IN_PROGRESS'
      );
      if (isUnderMaintenance && veh.currentAssignedRouteId) {
        issues.push({
          id: `dqi_maint_${veh.id}`,
          severity: 'HIGH',
          category: 'MAINTENANCE',
          title: `Vehicle Under Maintenance Assigned to Route`,
          description: `Vehicle ${veh.fleetNumber} is currently undergoing mechanical service but is assigned to route ${veh.currentAssignedRouteId}.`,
          entityType: 'VEHICLE',
          entityId: veh.id,
          entityIdentifier: veh.fleetNumber,
          suggestedAction: `Perform vehicle substitution in Route Dispatch before departure.`,
          detectedAt: new Date().toISOString(),
        });
      }
    });

    // 4. Expired Vehicle Documents
    vehicles.forEach((veh) => {
      if (veh.registrationExpiryDate && veh.registrationExpiryDate < todayStr) {
        issues.push({
          id: `dqi_vdoc_reg_${veh.id}`,
          severity: 'HIGH',
          category: 'COMPLIANCE',
          title: `Vehicle Commercial Registration Expired`,
          description: `Vehicle ${veh.fleetNumber} registration expired on ${veh.registrationExpiryDate}.`,
          entityType: 'VEHICLE',
          entityId: veh.id,
          entityIdentifier: veh.fleetNumber,
          suggestedAction: `Renew commercial permit with Department of Transport.`,
          detectedAt: new Date().toISOString(),
        });
      }
      if (veh.insuranceExpiryDate && veh.insuranceExpiryDate < todayStr) {
        issues.push({
          id: `dqi_vdoc_ins_${veh.id}`,
          severity: 'CRITICAL',
          category: 'COMPLIANCE',
          title: `Vehicle Passenger Insurance Expired`,
          description: `Vehicle ${veh.fleetNumber} commercial insurance policy expired on ${veh.insuranceExpiryDate}.`,
          entityType: 'VEHICLE',
          entityId: veh.id,
          entityIdentifier: veh.fleetNumber,
          suggestedAction: `Upload renewed commercial certificate of insurance before dispatch.`,
          detectedAt: new Date().toISOString(),
        });
      }
    });

    // 5. Expired Driver Licenses & Training
    drivers.forEach((drv) => {
      if (drv.licenseExpiryDate && drv.licenseExpiryDate < todayStr) {
        issues.push({
          id: `dqi_drv_lic_${drv.id}`,
          severity: 'CRITICAL',
          category: 'COMPLIANCE',
          title: `Driver Commercial Heavy License Expired`,
          description: `Driver ${drv.fullName} commercial heavy driving endorsement expired on ${drv.licenseExpiryDate}.`,
          entityType: 'DRIVER',
          entityId: drv.id,
          entityIdentifier: drv.fullName,
          suggestedAction: `Suspend driver dispatch until verified renewal certificate is filed.`,
          detectedAt: new Date().toISOString(),
        });
      }
    });

    // 6. Maintenance Cost Mismatch Verification
    this.maintenanceRecords.forEach((rec) => {
      const expectedTotal = rec.partsCostMinor + rec.laborCostMinor + rec.otherCostMinor;
      if (Math.abs(expectedTotal - rec.totalCostMinor) > 1) {
        issues.push({
          id: `dqi_mrec_calc_${rec.id}`,
          severity: 'MEDIUM',
          category: 'COST',
          title: `Maintenance Cost Minor Unit Calculation Mismatch`,
          description: `Record ${rec.id} has total of ${rec.totalCostMinor} but sum of parts (${rec.partsCostMinor}) + labor (${rec.laborCostMinor}) + other (${rec.otherCostMinor}) = ${expectedTotal}.`,
          entityType: 'MAINTENANCE_RECORD',
          entityId: rec.id,
          entityIdentifier: rec.description,
          suggestedAction: `Recalculate line totals using MoneyUtil.`,
          detectedAt: new Date().toISOString(),
        });
      }
    });

    // 7. Unresolved Critical Safety Issues
    this.safetyIssues
      .filter((i) => i.severity === 'CRITICAL' && (i.status === 'OPEN' || i.status === 'ACKNOWLEDGED'))
      .forEach((iss) => {
        issues.push({
          id: `dqi_crit_safe_${iss.id}`,
          severity: 'CRITICAL',
          category: 'SAFETY',
          title: `Unresolved Critical Safety Issue on Fleet Vehicle`,
          description: `Critical issue "${iss.description}" remains unresolved on ${iss.fleetNumber}.`,
          entityType: 'VEHICLE',
          entityId: iss.vehicleId,
          entityIdentifier: iss.fleetNumber,
          suggestedAction: `Place vehicle on Safety Hold and route to authorized workshop.`,
          detectedAt: new Date().toISOString(),
        });
      });

    return issues;
  }
}

export const transportFinanceMaintenanceService = TransportFinanceMaintenanceService.getInstance();

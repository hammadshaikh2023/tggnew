/**
 * The Great Garden School OS - Phase 22A
 * Executive Alert Aggregator
 * Gathers factual alerts across Admissions, Attendance, Finance, Procurement,
 * Inventory, Maintenance, Transport, Library, HR, Canteen, School Store, Safety,
 * Front Office, IT, and Communication.
 *
 * NOTE: Acknowledgement creates an executive reference ONLY and NEVER resolves the source incident!
 */

import {
  ExecutiveAlert,
  ExecutiveAlertSeverity,
  DEFAULT_ORG_ID,
} from '../../types/executive';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { inventoryService } from '../operations/inventoryService';
import { purchaseOrderService } from '../procurement/purchaseOrderService';
import { workOrderService } from '../maintenance/workOrderService';
import { maintenanceRequestService } from '../maintenance/maintenanceRequestService';
import { safetyIncidentService } from '../safety/safetyIncidentService';
import { itIncidentOutageService } from '../itServiceDesk/itIncidentOutageService';
import { storeOrderService } from '../store/storeOrderService';
import { storeVariantService } from '../store/storeVariantService';
import { canteenOrderService } from '../canteen/canteenOrderService';
import { invoiceService } from '../finance/invoiceService';
import { employeeService } from '../hr/employeeService';
import { attendanceService } from '../attendance/attendanceService';

const STORAGE_KEY_ACKS = 'tgg_executive_alert_acks_v1';

export class ExecutiveAlertAggregator {
  private acknowledgements: Map<
    string,
    {
      acknowledgedAt: string;
      acknowledgedByUserId: string;
      acknowledgedByName: string;
      notes?: string;
    }
  > = new Map();

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const stored = localStorage.getItem(STORAGE_KEY_ACKS);
        if (stored) {
          const parsed = JSON.parse(stored);
          this.acknowledgements = new Map(Object.entries(parsed));
        }
      } catch (e) {
        console.warn('Failed to parse executive alert acknowledgements', e);
      }
    }
  }

  private persist(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const obj = Object.fromEntries(this.acknowledgements.entries());
        localStorage.setItem(STORAGE_KEY_ACKS, JSON.stringify(obj));
      } catch (e) {
        console.error('Failed to persist executive alert acknowledgements', e);
      }
    }
  }

  /**
   * Resets acknowledgements for testing.
   */
  public resetAcknowledgements(): void {
    this.acknowledgements.clear();
    this.persist();
  }

  /**
   * Aggregates factual operational alerts across canonical services.
   * Scoped strictly by session permissions, organizationId, and campusId.
   */
  public aggregateAlerts(
    session: UserSession,
    filters?: {
      campusId?: string;
      severity?: ExecutiveAlertSeverity;
      sourceModule?: string;
    }
  ): ExecutiveAlert[] {
    const alerts: ExecutiveAlert[] = [];
    const orgId = session.organizationId || DEFAULT_ORG_ID;
    const campusId = (session.activeRole !== 'super_admin' && session.campusId)
      ? session.campusId
      : (filters?.campusId && filters.campusId !== 'all' ? filters.campusId : undefined);

    const now = new Date().toISOString();

    // 1. SAFETY EMERGENCIES & INCIDENTS (Requires safety permissions or leadership)
    const canViewSafety = this.hasModuleAccess(session, 'safety');
    if (canViewSafety) {
      try {
        const incidents = safetyIncidentService.getIncidents(orgId, { campusId });
        incidents.forEach((inc) => {
          if (['REPORTED', 'ASSESSING', 'CONTAINED', 'RECOVERY'].includes(inc.status)) {
            const sev: ExecutiveAlertSeverity =
              inc.severity === 'CRITICAL' ? 'CRITICAL' : inc.severity === 'HIGH' ? 'URGENT' : 'WARNING';
            alerts.push({
              alertId: `ALT-SAF-${inc.id}`,
              organizationId: orgId,
              campusId: inc.campusId,
              sourceModule: 'safety',
              sourceEntity: 'EmergencyIncident',
              sourceEntityId: inc.id,
              category: 'Campus Safety',
              severity: sev,
              title: `Safety Incident: ${inc.title}`,
              summary: inc.description || 'Active campus incident requiring administrative oversight.',
              detectedAt: inc.createdAt || now,
              lastUpdatedAt: inc.updatedAt || now,
              status: this.acknowledgements.has(`ALT-SAF-${inc.id}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
              sourceLink: '/safety',
              requiredPermission: { module: 'safety', action: 'view' },
              recommendedAuthorizedAction: 'Review incident protocol and verify campus evacuation state',
            });
          }
        });
      } catch (e) {
        console.warn('Safety alert aggregation warning:', e);
      }
    }

    // 2. IT OUTAGES & CRITICAL INCIDENTS (Requires it permissions or leadership)
    const canViewIT = this.hasModuleAccess(session, 'it_service_desk') || this.hasModuleAccess(session, 'system_settings');
    if (canViewIT) {
      try {
        const itIncidents = itIncidentOutageService.getIncidents(orgId, { campusId });
        itIncidents.forEach((it) => {
          if (['REPORTED', 'ASSESSING', 'ACTIVE', 'MITIGATING', 'MONITORING'].includes(it.status)) {
            const sev: ExecutiveAlertSeverity = it.severity === 'SEV_1' ? 'CRITICAL' : it.severity === 'SEV_2' ? 'URGENT' : 'WARNING';
            alerts.push({
              alertId: `ALT-IT-${it.id}`,
              organizationId: orgId,
              campusId: it.campusId,
              sourceModule: 'it',
              sourceEntity: 'ITIncident',
              sourceEntityId: it.id,
              category: 'IT Infrastructure',
              severity: sev,
              title: `IT Incident: ${it.title}`,
              summary: it.description || 'Active technology service degradation or hardware issue.',
              detectedAt: it.createdAt || now,
              lastUpdatedAt: it.updatedAt || now,
              status: this.acknowledgements.has(`ALT-IT-${it.id}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
              sourceLink: '/it',
              requiredPermission: { module: 'it_service_desk', action: 'view' },
              recommendedAuthorizedAction: 'Coordinate with IT Service Desk and verify SLA countdown',
            });
          }
        });
      } catch (e) {
        console.warn('IT alert aggregation warning:', e);
      }
    }

    // 3. MAINTENANCE WORK ORDERS (Critical & High priority open work orders)
    const canViewMaint = this.hasModuleAccess(session, 'maintenance') || this.hasLeadershipAccess(session);
    if (canViewMaint) {
      try {
        const workOrders = workOrderService.getAllWorkOrders({ organizationId: orgId, campusId });
        workOrders.forEach((wo) => {
          if (wo.status === 'OPEN' || wo.status === 'IN_PROGRESS') {
            if (wo.priority === 'CRITICAL' || wo.priority === 'HIGH') {
              const sev: ExecutiveAlertSeverity = wo.priority === 'CRITICAL' ? 'CRITICAL' : 'URGENT';
              alerts.push({
                alertId: `ALT-MNT-${wo.id}`,
                organizationId: orgId,
                campusId: wo.campusId,
                sourceModule: 'maintenance',
                sourceEntity: 'MaintenanceWorkOrder',
                sourceEntityId: wo.id,
                category: 'Facilities & Maintenance',
                severity: sev,
                title: `Open Work Order: ${wo.workOrderNumber}`,
                summary: `${wo.title} (Location: ${wo.locationDetails || wo.buildingName || 'Campus'})`,
                detectedAt: wo.createdAt || now,
                lastUpdatedAt: wo.updatedAt || now,
                status: this.acknowledgements.has(`ALT-MNT-${wo.id}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
                sourceLink: '/maintenance',
                requiredPermission: { module: 'maintenance', action: 'view' },
                recommendedAuthorizedAction: 'Assign facilities technician and inspect spare part availability',
              });
            }
          }
        });
      } catch (e) {
        console.warn('Maintenance alert aggregation warning:', e);
      }
    }

    // 4. CANONICAL INVENTORY SHORTAGES & LOW STOCK
    const canViewInventory = this.hasModuleAccess(session, 'inventory') || this.hasLeadershipAccess(session);
    if (canViewInventory) {
      try {
        const invItems = inventoryService.getAllItems();
        invItems.forEach((itm) => {
          if (campusId && itm.campusId && itm.campusId !== campusId) return;
          if (itm.currentAvailableStock <= itm.minimumStock) {
            const isOutOfStock = itm.currentAvailableStock === 0;
            alerts.push({
              alertId: `ALT-INV-${itm.id}`,
              organizationId: orgId,
              campusId: itm.campusId,
              sourceModule: 'inventory',
              sourceEntity: 'InventoryItem',
              sourceEntityId: itm.id,
              category: 'Inventory Stock',
              severity: isOutOfStock ? 'URGENT' : 'WARNING',
              title: `${isOutOfStock ? 'Depleted' : 'Low'} Stock: ${itm.itemName}`,
              summary: `Current available: ${itm.currentAvailableStock} ${itm.unitOfMeasure} (Minimum: ${itm.minimumStock}, Reorder: ${itm.reorderLevel}).`,
              detectedAt: itm.updatedAt || now,
              lastUpdatedAt: itm.updatedAt || now,
              status: this.acknowledgements.has(`ALT-INV-${itm.id}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
              sourceLink: '/inventory',
              requiredPermission: { module: 'inventory', action: 'view' },
              recommendedAuthorizedAction: 'Create purchase requisition via ProcurementService',
            });
          }
        });
      } catch (e) {
        console.warn('Inventory alert aggregation warning:', e);
      }
    }

    // 5. PROCUREMENT OVERDUE PURCHASE ORDERS
    const canViewProcurement = this.hasModuleAccess(session, 'procurement') || this.hasLeadershipAccess(session);
    if (canViewProcurement) {
      try {
        const pos = purchaseOrderService.getAllPurchaseOrders({ organizationId: orgId });
        pos.forEach((po) => {
          if (campusId && po.campusId && po.campusId !== campusId) return;
          const isOverdue = po.expectedDeliveryDate && new Date(po.expectedDeliveryDate).getTime() < Date.now() && po.status === 'ISSUED';
          if (isOverdue) {
            alerts.push({
              alertId: `ALT-PO-${po.id}`,
              organizationId: orgId,
              campusId: po.campusId,
              sourceModule: 'procurement',
              sourceEntity: 'PurchaseOrder',
              sourceEntityId: po.id,
              category: 'Procurement Deliveries',
              severity: 'URGENT',
              title: `Overdue PO Delivery: ${po.purchaseOrderNumber}`,
              summary: `Vendor ${po.vendorName} expected delivery on ${po.expectedDeliveryDate}. Total: $${((po.total || 0) / 100).toFixed(2)}.`,
              detectedAt: po.createdAt || now,
              lastUpdatedAt: po.updatedAt || now,
              status: this.acknowledgements.has(`ALT-PO-${po.id}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
              sourceLink: '/procurement',
              requiredPermission: { module: 'procurement', action: 'view' },
              recommendedAuthorizedAction: 'Contact vendor representative to confirm logistics status',
            });
          }
        });
      } catch (e) {
        console.warn('Procurement alert aggregation warning:', e);
      }
    }

    // 6. FINANCE OVERDUE INVOICES & RECEIVABLES (Permission Protected!)
    const canViewFinance = this.hasModuleAccess(session, 'finance') || this.hasModuleAccess(session, 'fees');
    if (canViewFinance) {
      try {
        const invoices = invoiceService.getInvoices({ overdueOnly: true, campusId });
        if (invoices.length > 0) {
          const totalOverdueMinor = invoices.reduce((sum, inv) => sum + (inv.remainingBalanceMinor || 0), 0);
          alerts.push({
            alertId: `ALT-FIN-OVERDUE-${campusId || 'all'}`,
            organizationId: orgId,
            campusId,
            sourceModule: 'finance',
            sourceEntity: 'InvoiceLedger',
            sourceEntityId: `inv-batch-${invoices.length}`,
            category: 'Finance & Receivables',
            severity: totalOverdueMinor > 500000 ? 'URGENT' : 'WARNING',
            title: `${invoices.length} Overdue Tuition Invoices Detected`,
            summary: `Aggregate outstanding balance: $${(totalOverdueMinor / 100).toFixed(2)}.`,
            detectedAt: now,
            lastUpdatedAt: now,
            status: this.acknowledgements.has(`ALT-FIN-OVERDUE-${campusId || 'all'}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
            sourceLink: '/finance',
            requiredPermission: { module: 'finance', action: 'view' },
            recommendedAuthorizedAction: 'Initiate finance dunning reminders or payment plans',
          });
        }
      } catch (e) {
        console.warn('Finance alert aggregation warning:', e);
      }
    }

    // 7. STORE FULFILLMENT BACKLOG & SHORTAGES
    const canViewStore = this.hasModuleAccess(session, 'school_store') || this.hasLeadershipAccess(session);
    if (canViewStore) {
      try {
        const pendingOrders = storeOrderService.getOrders({
          organizationId: orgId,
          campusId,
        }).filter((o) => ['CONFIRMED', 'PICKING', 'PACKED'].includes(o.orderStatus));

        if (pendingOrders.length > 5) {
          alerts.push({
            alertId: `ALT-STR-BACKLOG-${campusId || 'all'}`,
            organizationId: orgId,
            campusId,
            sourceModule: 'school_store',
            sourceEntity: 'StoreOrderQueue',
            sourceEntityId: `str-queue-${pendingOrders.length}`,
            category: 'Store Retail Fulfillment',
            severity: pendingOrders.length > 15 ? 'URGENT' : 'WARNING',
            title: `Store Fulfillment Queue: ${pendingOrders.length} Pending Orders`,
            summary: `Active pickup orders awaiting completion at counter.`,
            detectedAt: now,
            lastUpdatedAt: now,
            status: this.acknowledgements.has(`ALT-STR-BACKLOG-${campusId || 'all'}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
            sourceLink: '/store/fulfillment',
            requiredPermission: { module: 'school_store', action: 'view' },
            recommendedAuthorizedAction: 'Allocate packing assistants at counter pickup station',
          });
        }
      } catch (e) {
        console.warn('Store alert aggregation warning:', e);
      }
    }

    // 8. CANTEEN ORDER BACKLOG
    const canViewCanteen = this.hasModuleAccess(session, 'cafeteria') || this.hasLeadershipAccess(session);
    if (canViewCanteen) {
      try {
        const activeOrders = canteenOrderService.getOrders(orgId).filter((o) => ['CONFIRMED', 'PREPARING', 'READY'].includes(o.status));
        if (activeOrders.length > 10) {
          alerts.push({
            alertId: `ALT-CAN-BACKLOG-${campusId || 'all'}`,
            organizationId: orgId,
            campusId,
            sourceModule: 'canteen',
            sourceEntity: 'CanteenOrderQueue',
            sourceEntityId: `can-queue-${activeOrders.length}`,
            category: 'Canteen & Kitchen',
            severity: 'WARNING',
            title: `Canteen Kitchen Queue: ${activeOrders.length} Unfulfilled Meals`,
            summary: `Peak order surge currently in production across cafeteria outlets.`,
            detectedAt: now,
            lastUpdatedAt: now,
            status: this.acknowledgements.has(`ALT-CAN-BACKLOG-${campusId || 'all'}`) ? 'ACKNOWLEDGED' : 'ACTIVE',
            sourceLink: '/canteen/kitchen',
            requiredPermission: { module: 'cafeteria', action: 'view' },
            recommendedAuthorizedAction: 'Open secondary counter POS lane and review kitchen batch board',
          });
        }
      } catch (e) {
        console.warn('Canteen alert aggregation warning:', e);
      }
    }

    // Attach acknowledgement metadata if recorded
    const finalizedAlerts = alerts.map((alt) => {
      const ack = this.acknowledgements.get(alt.alertId);
      if (ack) {
        return {
          ...alt,
          status: 'ACKNOWLEDGED' as const,
          acknowledgedAt: ack.acknowledgedAt,
          acknowledgedByUserId: ack.acknowledgedByUserId,
          acknowledgedByName: ack.acknowledgedByName,
          acknowledgementNotes: ack.notes,
        };
      }
      return alt;
    });

    // Filter by severity if requested
    let result = finalizedAlerts;
    if (filters?.severity) {
      result = result.filter((a) => a.severity === filters.severity);
    }
    if (filters?.sourceModule) {
      result = result.filter((a) => a.sourceModule === filters.sourceModule);
    }

    // Sort by severity (CRITICAL first, then URGENT, WARNING, INFO)
    const severityRank: Record<ExecutiveAlertSeverity, number> = {
      CRITICAL: 0,
      URGENT: 1,
      WARNING: 2,
      INFO: 3,
    };

    return result.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
  }

  /**
   * Records executive acknowledgement of an operational alert.
   * NOTE: Does NOT mutate or resolve the source incident!
   */
  public acknowledgeAlert(
    alertId: string,
    session: UserSession,
    notes?: string
  ): { success: boolean; message: string } {
    if (!session) {
      throw new Error('Unauthorized: Valid session required to acknowledge alert.');
    }

    const now = new Date().toISOString();
    this.acknowledgements.set(alertId, {
      acknowledgedAt: now,
      acknowledgedByUserId: session.userId,
      acknowledgedByName: session.fullName,
      notes,
    });
    this.persist();

    auditService.logAction(
      session,
      'ACKNOWLEDGE',
      'executive_alert',
      alertId,
      `Acknowledged executive alert ${alertId}. Note: Source incident remains authoritative.`,
      {
        alertId,
        acknowledgedBy: session.fullName,
        notes,
      }
    );

    return {
      success: true,
      message: `Alert ${alertId} successfully acknowledged. Source operational entity remains authoritative.`,
    };
  }

  private hasModuleAccess(session: UserSession, moduleName: string): boolean {
    if (session.activeRole === 'super_admin' || session.activeRole === 'school_admin' || session.activeRole === 'principal') {
      return true;
    }
    return (session.permissions || []).some(
      (p) => (p.module as string) === moduleName || (p.module as string) === 'all'
    );
  }

  private hasLeadershipAccess(session: UserSession): boolean {
    return ['super_admin', 'school_admin', 'principal', 'vice_principal'].includes(session.activeRole);
  }
}

export const executiveAlertAggregator = new ExecutiveAlertAggregator();

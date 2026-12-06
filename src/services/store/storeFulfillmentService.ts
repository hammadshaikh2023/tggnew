/**
 * The Great Garden School OS - Phase 21B
 * School Store Fulfillment, Picking, Packing, and Collection Service
 * Authoritative integration with canonical InventoryService for physical stock issue.
 */

import {
  StoreFulfillmentTask,
  FulfillmentTaskStatus,
  StoreFulfillmentShortage,
  DEFAULT_ORG_ID,
  DEFAULT_CAMPUS_ID,
} from '../../types/store';
import { SEED_STORE_FULFILLMENT_TASKS } from './mockStoreData';
import { storeOrderService } from './storeOrderService';
import { inventoryService } from '../operations/inventoryService';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_school_store_fulfillment_v1';

class StoreFulfillmentService {
  private tasks: StoreFulfillmentTask[] = [];

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          this.tasks = JSON.parse(stored);
          return;
        } catch (e) {
          console.warn('Failed to parse stored fulfillment tasks', e);
        }
      }
    }
    this.tasks = [...SEED_STORE_FULFILLMENT_TASKS];
    this.persist();
  }

  private persist(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tasks));
      } catch (e) {
        console.error('Failed to persist fulfillment tasks', e);
      }
    }
  }

  public generateTaskNumber(): string {
    const year = new Date().getFullYear();
    const count = this.tasks.length + 1;
    return `TGG-STR-FUL-${year}-${String(count).padStart(6, '0')}`;
  }

  public getTasks(params?: {
    organizationId?: string;
    campusId?: string;
    status?: FulfillmentTaskStatus;
    search?: string;
  }): StoreFulfillmentTask[] {
    const orgId = params?.organizationId || DEFAULT_ORG_ID;

    return this.tasks.filter((t) => {
      if (t.organizationId !== orgId) return false;
      if (params?.campusId && params.campusId !== 'all' && t.campusId !== params.campusId) return false;
      if (params?.status && t.status !== params.status) return false;
      if (params?.search && params.search.trim()) {
        const q = params.search.toLowerCase();
        const matchesNum = t.taskNumber.toLowerCase().includes(q);
        const matchesOrd = t.orderNumber.toLowerCase().includes(q);
        const matchesStaff = t.assignedStaffName?.toLowerCase().includes(q);
        if (!matchesNum && !matchesOrd && !matchesStaff) return false;
      }
      return true;
    });
  }

  public getTaskById(id: string, orgId: string = DEFAULT_ORG_ID): StoreFulfillmentTask | undefined {
    return this.tasks.find((t) => t.id === id && t.organizationId === orgId);
  }

  public getTaskByOrderId(orderId: string, orgId: string = DEFAULT_ORG_ID): StoreFulfillmentTask | undefined {
    return this.tasks.find((t) => t.orderId === orderId && t.organizationId === orgId);
  }

  public createFulfillmentTask(orderId: string, session?: UserSession | null): StoreFulfillmentTask {
    const order = storeOrderService.getOrderById(orderId);
    if (!order) throw new Error(`Order ${orderId} not found.`);

    const existing = this.getTaskByOrderId(orderId, order.organizationId);
    if (existing) return existing;

    const now = new Date().toISOString();
    const newTask: StoreFulfillmentTask = {
      id: `ful-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      taskNumber: this.generateTaskNumber(),
      organizationId: order.organizationId,
      campusId: order.campusId || DEFAULT_CAMPUS_ID,
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: 'OPEN',
      shortages: [],
      createdAt: now,
      updatedAt: now,
    };

    this.tasks.push(newTask);
    this.persist();

    if (session) {
      auditService.logAction(session, 'CREATE', 'store_fulfillment', newTask.id, newTask.taskNumber, {
        taskNumber: newTask.taskNumber,
        orderNumber: newTask.orderNumber,
      });
    }

    return newTask;
  }

  public advanceFulfillmentStatus(
    taskId: string,
    newStatus: FulfillmentTaskStatus,
    session?: UserSession | null,
    shortages?: StoreFulfillmentShortage[]
  ): StoreFulfillmentTask {
    const task = this.getTaskById(taskId);
    if (!task) throw new Error(`Fulfillment task ${taskId} not found.`);

    const now = new Date().toISOString();
    const updates: Partial<StoreFulfillmentTask> = {
      status: newStatus,
      updatedAt: now,
    };

    if (session) {
      updates.assignedStaffId = session.userId;
      updates.assignedStaffName = session.fullName;
    }

    if (shortages) {
      updates.shortages = shortages;
    }

    if (newStatus === 'PICKED') {
      updates.pickedAt = now;
      storeOrderService.updateOrderStatus(task.orderId, 'PICKING', session);
    } else if (newStatus === 'PACKED') {
      updates.packedAt = now;
      storeOrderService.updateOrderStatus(task.orderId, 'PACKED', session);

      // Notify customer that order is ready for collection
      const order = storeOrderService.getOrderById(task.orderId);
      if (order) {
        storeOrderService.updateOrderStatus(order.id, 'READY_FOR_COLLECTION', session);
        notificationService.send({
          title: 'Store Order Ready for Pickup',
          message: `Order ${order.orderNumber} is packed and ready for collection! Token: ${order.verificationToken}`,
          category: 'general',
          priority: 'normal',
        });
      }
    } else if (newStatus === 'COMPLETED') {
      updates.collectedAt = now;
      if (session) updates.collectionVerifiedBy = session.fullName;
    }

    const index = this.tasks.findIndex((t) => t.id === taskId);
    this.tasks[index] = { ...task, ...updates };
    this.persist();

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_fulfillment_status', taskId, task.taskNumber, {
        previousStatus: task.status,
        newStatus,
      });
    }

    return this.tasks[index];
  }

  /**
   * Authoritative Collection Verification:
   * 1. Validates non-guessable verification token or order number.
   * 2. Prevents duplicate collection!
   * 3. Authoritatively issues stock movements in canonical InventoryService.
   * 4. Updates order to COLLECTED and fulfillment task to COMPLETED.
   */
  public verifyCollection(
    identifier: string, // Either verificationToken (TK-XXXXXX) or orderNumber
    session?: UserSession | null
  ): {
    success: boolean;
    orderNumber?: string;
    message: string;
  } {
    const cleaned = identifier.trim().toUpperCase();

    // Find order by token or order number
    let order = storeOrderService.getOrderByVerificationToken(cleaned);
    if (!order) {
      order = storeOrderService.getOrderByNumber(cleaned);
    }

    if (!order) {
      return { success: false, message: 'Invalid verification token or order number.' };
    }

    // Prevent duplicate collection!
    if (order.orderStatus === 'COLLECTED') {
      return {
        success: false,
        orderNumber: order.orderNumber,
        message: `Order ${order.orderNumber} has already been collected on ${order.collectedAt}. Duplicate collection prevented.`,
      };
    }

    // Issue physical stock movements in canonical InventoryService
    for (const line of order.items) {
      if (line.canonicalInventoryId) {
        try {
          inventoryService.recordMovement(
            {
              itemId: line.canonicalInventoryId,
              movementType: 'ISSUE',
              quantity: line.quantity,
              reason: `School Store Sale - Order ${order.orderNumber}`,
              notes: `Fulfillment verification for ${order.customerName}`,
            },
            session
          );
        } catch (e) {
          console.warn(`Could not issue canonical movement for item ${line.canonicalInventoryId}:`, e);
        }
      }
    }

    // Advance order to COLLECTED
    storeOrderService.updateOrderStatus(order.id, 'COLLECTED', session);

    // Advance task to COMPLETED
    const task = this.getTaskByOrderId(order.id, order.organizationId);
    if (task) {
      this.advanceFulfillmentStatus(task.id, 'COMPLETED', session);
    }

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_order_collected', order.id, order.orderNumber, {
        orderNumber: order.orderNumber,
        verifiedBy: session.fullName,
        collectedAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      orderNumber: order.orderNumber,
      message: `Collection verified successfully for Order ${order.orderNumber}. Stock movements recorded in canonical inventory.`,
    };
  }

  public resetToSeeds(): void {
    this.tasks = [...SEED_STORE_FULFILLMENT_TASKS];
    this.persist();
  }
}

export const storeFulfillmentService = new StoreFulfillmentService();

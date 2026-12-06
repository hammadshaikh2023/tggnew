/**
 * The Great Garden School OS - Phase 21B
 * School Store Returns, Exchanges, and Finance Refund Routing Service
 * Operates strictly through canonical InventoryService and FinanceService.
 */

import {
  SchoolStoreReturnRequest,
  SchoolStoreExchangeRequest,
  ReturnReason,
  ReturnRequestStatus,
  ReturnStockDisposition,
  ExchangeRequestStatus,
  ReturnLineItem,
  DEFAULT_ORG_ID,
  DEFAULT_CAMPUS_ID,
} from '../../types/store';
import { SEED_STORE_RETURNS, SEED_STORE_EXCHANGES } from './mockStoreData';
import { storeOrderService } from './storeOrderService';
import { storeVariantService } from './storeVariantService';
import { inventoryService } from '../operations/inventoryService';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_RETURNS = 'tgg_school_store_returns_v1';
const STORAGE_KEY_EXCHANGES = 'tgg_school_store_exchanges_v1';

class StoreReturnService {
  private returns: SchoolStoreReturnRequest[] = [];
  private exchanges: SchoolStoreExchangeRequest[] = [];

  constructor() {
    this.init();
  }

  private init(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedReturns = localStorage.getItem(STORAGE_KEY_RETURNS);
      if (storedReturns) {
        try {
          this.returns = JSON.parse(storedReturns);
        } catch (e) {
          console.warn('Failed to parse stored return requests', e);
          this.returns = [...SEED_STORE_RETURNS];
        }
      } else {
        this.returns = [...SEED_STORE_RETURNS];
      }

      const storedExchanges = localStorage.getItem(STORAGE_KEY_EXCHANGES);
      if (storedExchanges) {
        try {
          this.exchanges = JSON.parse(storedExchanges);
        } catch (e) {
          console.warn('Failed to parse stored exchange requests', e);
          this.exchanges = [...SEED_STORE_EXCHANGES];
        }
      } else {
        this.exchanges = [...SEED_STORE_EXCHANGES];
      }
    } else {
      this.returns = [...SEED_STORE_RETURNS];
      this.exchanges = [...SEED_STORE_EXCHANGES];
    }
  }

  private persistReturns(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY_RETURNS, JSON.stringify(this.returns));
      } catch (e) {
        console.error('Failed to persist return requests', e);
      }
    }
  }

  private persistExchanges(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY_EXCHANGES, JSON.stringify(this.exchanges));
      } catch (e) {
        console.error('Failed to persist exchange requests', e);
      }
    }
  }

  public generateReturnNumber(): string {
    const year = new Date().getFullYear();
    const count = this.returns.length + 1;
    return `TGG-STR-RET-${year}-${String(count).padStart(6, '0')}`;
  }

  public generateExchangeNumber(): string {
    const year = new Date().getFullYear();
    const count = this.exchanges.length + 1;
    return `TGG-STR-EXC-${year}-${String(count).padStart(6, '0')}`;
  }

  public getReturns(params?: {
    organizationId?: string;
    campusId?: string;
    status?: ReturnRequestStatus;
    search?: string;
  }): SchoolStoreReturnRequest[] {
    const orgId = params?.organizationId || DEFAULT_ORG_ID;

    return this.returns.filter((r) => {
      if (r.organizationId !== orgId) return false;
      if (params?.campusId && params.campusId !== 'all' && r.campusId !== params.campusId) return false;
      if (params?.status && r.status !== params.status) return false;
      if (params?.search && params.search.trim()) {
        const q = params.search.toLowerCase();
        const matchesNum = r.returnNumber.toLowerCase().includes(q);
        const matchesOrd = r.orderNumber.toLowerCase().includes(q);
        const matchesCust = r.customerName.toLowerCase().includes(q);
        if (!matchesNum && !matchesOrd && !matchesCust) return false;
      }
      return true;
    });
  }

  public getReturnById(id: string, orgId: string = DEFAULT_ORG_ID): SchoolStoreReturnRequest | undefined {
    return this.returns.find((r) => r.id === id && r.organizationId === orgId);
  }

  public getExchanges(params?: {
    organizationId?: string;
    campusId?: string;
    status?: ExchangeRequestStatus;
  }): SchoolStoreExchangeRequest[] {
    const orgId = params?.organizationId || DEFAULT_ORG_ID;

    return this.exchanges.filter((e) => {
      if (e.organizationId !== orgId) return false;
      if (params?.campusId && params.campusId !== 'all' && e.campusId !== params.campusId) return false;
      if (params?.status && e.status !== params.status) return false;
      return true;
    });
  }

  /**
   * Request a return from parent/customer portal or store staff.
   */
  public requestReturn(
    payload: {
      orderId: string;
      reason: ReturnReason;
      description: string;
      items: ReturnLineItem[];
    },
    session?: UserSession | null
  ): SchoolStoreReturnRequest {
    const order = storeOrderService.getOrderById(payload.orderId);
    if (!order) throw new Error(`Order ${payload.orderId} not found.`);

    if (order.orderStatus !== 'COLLECTED') {
      throw new Error('Can only initiate returns for orders that have been formally collected.');
    }

    const now = new Date().toISOString();
    const newReturn: SchoolStoreReturnRequest = {
      id: `ret-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      returnNumber: this.generateReturnNumber(),
      organizationId: order.organizationId,
      campusId: order.campusId || DEFAULT_CAMPUS_ID,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customerName: order.customerName,
      reason: payload.reason,
      description: payload.description.trim(),
      items: payload.items,
      status: 'REQUESTED',
      createdAt: now,
      updatedAt: now,
    };

    this.returns.push(newReturn);
    this.persistReturns();

    // Update order status to RETURN_REQUESTED
    storeOrderService.updateOrderStatus(order.id, 'RETURN_REQUESTED', session);

    if (session) {
      auditService.logAction(session, 'CREATE', 'store_return_request', newReturn.id, newReturn.returnNumber, {
        returnNumber: newReturn.returnNumber,
        orderNumber: order.orderNumber,
        reason: payload.reason,
      });
    }

    notificationService.send({
      title: 'Store Return Requested',
      message: `Return ${newReturn.returnNumber} submitted for Order ${order.orderNumber}. Reason: ${payload.reason}`,
      category: 'general',
      priority: 'normal',
    });

    return newReturn;
  }

  /**
   * Inspect a returned physical item and assign an authoritative disposition.
   * Never automatically restocks without physical condition inspection!
   */
  public inspectReturn(
    returnId: string,
    payload: {
      disposition: ReturnStockDisposition;
      notes: string;
    },
    session?: UserSession | null
  ): SchoolStoreReturnRequest {
    const ret = this.getReturnById(returnId);
    if (!ret) throw new Error(`Return ${returnId} not found.`);

    const now = new Date().toISOString();
    let inventoryMovementId: string | undefined;
    let financeRefundId: string | undefined;

    // 1. Authoritative canonical inventory movement based on physical disposition
    for (const item of ret.items) {
      const variant = storeVariantService.getVariantById(item.variantId, ret.organizationId);
      if (variant && variant.canonicalInventoryId) {
        if (payload.disposition === 'RESTOCKED') {
          // Record receipt movement back into canonical inventory
          const mov = inventoryService.recordMovement(
            {
              itemId: variant.canonicalInventoryId,
              movementType: 'RECEIPT',
              quantity: item.quantity,
              reason: `Store Return Restocked - ${ret.returnNumber}`,
              notes: payload.notes,
            },
            session
          );
          inventoryMovementId = mov.id;
        } else if (payload.disposition === 'DISPOSED') {
          // Record disposal / loss movement
          const mov = inventoryService.recordMovement(
            {
              itemId: variant.canonicalInventoryId,
              movementType: 'LOSS',
              quantity: item.quantity,
              reason: `Store Return Discarded - Defective/Damaged - ${ret.returnNumber}`,
              notes: payload.notes,
            },
            session
          );
          inventoryMovementId = mov.id;
        }
      }
    }

    // 2. Finance refund reference if applicable
    if (payload.disposition === 'REFUND_PENDING' || payload.disposition === 'RESTOCKED') {
      const totalRefundMinor = ret.items.reduce((acc, curr) => acc + curr.refundAmountMinor, 0);
      financeRefundId = `REF-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      // Update order payment status
      storeOrderService.updatePaymentStatus(
        ret.orderId,
        'PARTIALLY_REFUNDED',
        { receiptId: financeRefundId },
        session
      );
    }

    const index = this.returns.findIndex((r) => r.id === returnId);
    this.returns[index] = {
      ...ret,
      status: 'INSPECTED',
      disposition: payload.disposition,
      inspectionNotes: payload.notes,
      inspectedBy: session?.fullName || 'Authorized Staff',
      inventoryMovementId,
      financeRefundId,
      updatedAt: now,
    };

    this.persistReturns();

    if (session) {
      auditService.logAction(session, 'UPDATE', 'store_return_inspected', returnId, ret.returnNumber, {
        returnNumber: ret.returnNumber,
        disposition: payload.disposition,
        inventoryMovementId,
        financeRefundId,
      });
    }

    return this.returns[index];
  }

  /**
   * Request an exchange (e.g. for different size variant).
   */
  public requestExchange(
    payload: {
      orderId: string;
      returnLineId: string;
      originalVariantId: string;
      replacementVariantId: string;
      quantity: number;
    },
    session?: UserSession | null
  ): SchoolStoreExchangeRequest {
    const order = storeOrderService.getOrderById(payload.orderId);
    if (!order) throw new Error(`Order ${payload.orderId} not found.`);

    // Verify replacement variant availability in canonical inventory
    const repVariant = storeVariantService.getVariantById(payload.replacementVariantId, order.organizationId);
    if (!repVariant) throw new Error('Replacement variant not found.');

    const stock = storeVariantService.getCanonicalStock(repVariant.id, order.organizationId);
    if (stock.availableStock < payload.quantity) {
      throw new Error(`Insufficient canonical stock for replacement variant "${repVariant.variantName}".`);
    }

    const origVariant = storeVariantService.getVariantById(payload.originalVariantId, order.organizationId);
    const origPrice = origVariant?.standardPriceMinor || 0;
    const repPrice = repVariant.standardPriceMinor;
    const priceDiffMinor = (repPrice - origPrice) * payload.quantity;

    const now = new Date().toISOString();
    const newExchange: SchoolStoreExchangeRequest = {
      id: `exc-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      exchangeNumber: this.generateExchangeNumber(),
      organizationId: order.organizationId,
      campusId: order.campusId || DEFAULT_CAMPUS_ID,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      returnLineId: payload.returnLineId,
      originalVariantId: payload.originalVariantId,
      replacementVariantId: payload.replacementVariantId,
      quantity: payload.quantity,
      priceDifferenceMinor: priceDiffMinor,
      status: 'APPROVED',
      createdAt: now,
      updatedAt: now,
    };

    this.exchanges.push(newExchange);
    this.persistExchanges();

    if (session) {
      auditService.logAction(session, 'CREATE', 'store_exchange_request', newExchange.id, newExchange.exchangeNumber, {
        exchangeNumber: newExchange.exchangeNumber,
        replacementSku: repVariant.sku,
      });
    }

    return newExchange;
  }

  public resetToSeeds(): void {
    this.returns = [...SEED_STORE_RETURNS];
    this.persistReturns();
    this.exchanges = [...SEED_STORE_EXCHANGES];
    this.persistExchanges();
  }
}

export const storeReturnService = new StoreReturnService();

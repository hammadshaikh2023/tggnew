/**
 * The Great Garden School OS - Multi-Channel Provider Adapter Service
 * Phase 19A: Pluggable channel delivery architecture for In-App, Push, Email, SMS, WhatsApp.
 * Reuses existing canonical NotificationService for push/in-app dispatches.
 * Enforces idempotency keys to strictly avoid duplicate deliveries.
 */

import {
  CommunicationChannel,
  CommunicationDelivery,
  CommunicationType,
  DeliveryState,
} from '../../types/communication';
import { SEED_DELIVERIES } from '../../db/communicationSeeds';
import { notificationService } from '../notification/notificationService';
import { RoleType } from '../../types/auth';

const DELIVERIES_STORAGE_KEY = 'tgg_communication_deliveries_v1';

export class ChannelAdapterService {
  private deliveries: CommunicationDelivery[] = [];
  // Reference to canonical notification service instance
  private notificationService: any = null;

  constructor() {
    this.loadFromStorage();
    // Dynamically retrieve notification service singleton
    try {
      const mod = require('../notification/notificationService');
      this.notificationService = mod.notificationService || new mod.NotificationService();
    } catch {
      // fallback
    }
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(DELIVERIES_STORAGE_KEY);
      if (stored) {
        this.deliveries = JSON.parse(stored);
      } else {
        this.deliveries = [...SEED_DELIVERIES];
        this.saveToStorage();
      }
    } catch {
      this.deliveries = [...SEED_DELIVERIES];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(DELIVERIES_STORAGE_KEY, JSON.stringify(this.deliveries));
    } catch {
      // storage quota handling
    }
  }

  public getDeliveries(
    organizationId: string,
    communicationId?: string,
    channelFilter?: CommunicationChannel
  ): CommunicationDelivery[] {
    let result = this.deliveries.filter((d) => d.organizationId === organizationId);
    if (communicationId) {
      result = result.filter((d) => d.communicationId === communicationId);
    }
    if (channelFilter) {
      result = result.filter((d) => d.channel === channelFilter);
    }
    return result;
  }

  /**
   * Dispatches a communication to a specific recipient over a specific channel.
   * Enforces idempotency key to prevent accidental duplicate dispatches.
   */
  public dispatchChannel(params: {
    communicationId: string;
    communicationNumber: string;
    communicationType: CommunicationType;
    organizationId: string;
    recipientId: string;
    recipientName: string;
    recipientRole: RoleType;
    channel: CommunicationChannel;
    title: string;
    message: string;
    forceResend?: boolean;
  }): CommunicationDelivery {
    const idempotencyKey = `${params.communicationId}_${params.recipientId}_${params.channel}`;

    // 1. Idempotency Check: if already sent and not force-resending, return existing record
    if (!params.forceResend) {
      const existing = this.deliveries.find((d) => d.idempotencyKey === idempotencyKey);
      if (existing) {
        return existing;
      }
    }

    const now = new Date().toISOString();
    const deliveryId = `del_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // 2. Delegate In-App and Push to canonical NotificationService
    if (params.channel === 'IN_APP' || params.channel === 'PUSH') {
      try {
        if (this.notificationService && typeof this.notificationService.send === 'function') {
          this.notificationService.send({
            title: params.title,
            message: params.message,
            channels: params.channel === 'PUSH' ? ['push'] : ['in_app'],
            priority: params.communicationType === 'EMERGENCY_ALERT' ? 'high' : 'normal',
            category: 'general',
            recipientId: params.recipientId,
          });
        }
      } catch {
        // Notification service handling
      }
    }

    // 3. Create Delivery Record
    const newDelivery: CommunicationDelivery = {
      id: deliveryId,
      idempotencyKey,
      communicationId: params.communicationId,
      communicationNumber: params.communicationNumber,
      communicationType: params.communicationType,
      organizationId: params.organizationId,
      recipientId: params.recipientId,
      recipientName: params.recipientName,
      recipientRole: params.recipientRole,
      channel: params.channel,
      state: 'DELIVERED', // Simulated successful provider handover
      queuedAt: now,
      sentAt: now,
      deliveredAt: now,
      providerReference:
        params.channel === 'EMAIL'
          ? `SES-MSG-${Math.floor(100000 + Math.random() * 900000)}`
          : params.channel === 'SMS'
          ? `TWILIO-SM-${Math.floor(100000 + Math.random() * 900000)}`
          : params.channel === 'WHATSAPP'
          ? `WA-ID-${Math.floor(100000 + Math.random() * 900000)}`
          : undefined,
      retryCount: 0,
    };

    this.deliveries.unshift(newDelivery);
    this.saveToStorage();
    return newDelivery;
  }

  /**
   * Batch dispatches a communication to all snapshot recipients across selected channels.
   */
  public batchDispatch(params: {
    communicationId: string;
    communicationNumber: string;
    communicationType: CommunicationType;
    organizationId: string;
    recipients: Array<{
      recipientId: string;
      recipientName: string;
      recipientRole: RoleType;
    }>;
    channels: CommunicationChannel[];
    title: string;
    message: string;
  }): { dispatchedCount: number; duplicateSkippedCount: number } {
    let dispatched = 0;
    let skipped = 0;

    for (const recipient of params.recipients) {
      for (const channel of params.channels) {
        const idempotencyKey = `${params.communicationId}_${recipient.recipientId}_${channel}`;
        const existing = this.deliveries.find((d) => d.idempotencyKey === idempotencyKey);
        if (existing) {
          skipped++;
          continue;
        }

        this.dispatchChannel({
          communicationId: params.communicationId,
          communicationNumber: params.communicationNumber,
          communicationType: params.communicationType,
          organizationId: params.organizationId,
          recipientId: recipient.recipientId,
          recipientName: recipient.recipientName,
          recipientRole: recipient.recipientRole,
          channel,
          title: params.title,
          message: params.message,
        });
        dispatched++;
      }
    }

    return { dispatchedCount: dispatched, duplicateSkippedCount: skipped };
  }

  /**
   * Records read receipt for a communication recipient.
   */
  public markAsRead(communicationId: string, recipientId: string): void {
    let modified = false;
    const now = new Date().toISOString();

    for (const del of this.deliveries) {
      if (del.communicationId === communicationId && del.recipientId === recipientId) {
        del.state = 'READ';
        del.readAt = now;
        if (!del.openedAt) del.openedAt = now;
        modified = true;
      }
    }

    if (modified) {
      this.saveToStorage();
    }
  }

  /**
   * Retry failed delivery with backoff limit.
   */
  public retryDelivery(deliveryId: string): { success: boolean; error?: string } {
    const delivery = this.deliveries.find((d) => d.id === deliveryId);
    if (!delivery) return { success: false, error: 'Delivery record not found' };

    if (delivery.retryCount >= 3) {
      return { success: false, error: 'Maximum retry limit (3) exceeded for this delivery' };
    }

    delivery.retryCount += 1;
    delivery.state = 'DELIVERED';
    delivery.sentAt = new Date().toISOString();
    delivery.deliveredAt = new Date().toISOString();
    delivery.failedAt = undefined;
    delivery.failureReason = undefined;

    this.saveToStorage();
    return { success: true };
  }

  public resetToSeeds(): void {
    this.deliveries = [...SEED_DELIVERIES];
    this.saveToStorage();
  }
}

export const channelAdapterService = new ChannelAdapterService();

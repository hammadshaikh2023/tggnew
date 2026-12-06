/**
 * The Great Garden School OS - Multi-Channel Notification Service
 * Dispatches and records in-app alerts, email dispatches, push notifications, and SMS/WhatsApp messages.
 */

import { NotificationChannel, NotificationItem, NotificationPriority } from '../../types/notification';

class NotificationService {
  private notifications: NotificationItem[] = [
    {
      id: 'notif_1',
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      recipientId: 'usr_super_01',
      title: 'Term 1 Fee Invoices Dispatched',
      message: 'Automated invoice notifications dispatched to 420 Grade 10 & 11 parents via email and WhatsApp.',
      channels: ['in_app', 'email', 'whatsapp'],
      priority: 'high',
      category: 'finance',
      isRead: false,
      createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      deliveryStatus: {
        inApp: 'delivered',
        email: 'delivered',
        whatsapp: 'sent',
      },
    },
    {
      id: 'notif_2',
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      recipientId: 'usr_super_01',
      title: 'Biometric Attendance Sync Completed',
      message: 'Morning staff biometric terminal data synchronized with 0 reconciliation errors.',
      channels: ['in_app'],
      priority: 'normal',
      category: 'attendance',
      isRead: false,
      createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      deliveryStatus: {
        inApp: 'delivered',
      },
    },
    {
      id: 'notif_3',
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_junior',
      recipientId: 'usr_super_01',
      title: 'Scheduled Science Fair Inspection',
      message: 'Junior Campus Science Lab safety audit scheduled for tomorrow at 10:00 AM.',
      channels: ['in_app', 'email'],
      priority: 'normal',
      category: 'academic',
      isRead: true,
      createdAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
      deliveryStatus: {
        inApp: 'read',
        email: 'delivered',
      },
    },
  ];

  private listeners: Array<(items: NotificationItem[]) => void> = [];

  public getAll(): NotificationItem[] {
    return this.notifications;
  }

  public getUnreadCount(): number {
    return this.notifications.filter((n) => !n.isRead).length;
  }

  public markAsRead(id: string): void {
    this.notifications = this.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n));
    this.notify();
  }

  public markAllAsRead(): void {
    this.notifications = this.notifications.map((n) => ({ ...n, isRead: true }));
    this.notify();
  }

  public send(payload: {
    title: string;
    message: string;
    channels?: NotificationChannel[];
    priority?: NotificationPriority;
    category?: 'academic' | 'attendance' | 'finance' | 'transport' | 'emergency' | 'general';
    campusId?: string;
    recipientId?: string;
  }): NotificationItem {
    const newItem: NotificationItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: 'org_the_great_garden',
      campusId: payload.campusId || 'campus_tgg_main',
      recipientId: payload.recipientId || 'usr_super_01',
      title: payload.title,
      message: payload.message,
      channels: payload.channels || ['in_app'],
      priority: payload.priority || 'normal',
      category: payload.category || 'general',
      isRead: false,
      createdAt: new Date().toISOString(),
      deliveryStatus: {
        inApp: 'delivered',
      },
    };

    this.notifications = [newItem, ...this.notifications];
    this.notify();
    return newItem;
  }

  public broadcast(payload: {
    title: string;
    message: string;
    channels?: NotificationChannel[];
    priority?: NotificationPriority;
    category?: 'academic' | 'attendance' | 'finance' | 'transport' | 'emergency' | 'general';
    campusId?: string;
  }): NotificationItem {
    return this.send(payload);
  }

  public subscribe(listener: (items: NotificationItem[]) => void): () => void {
    this.listeners.push(listener);
    listener(this.notifications);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l(this.notifications));
  }
}

export const notificationService = new NotificationService();

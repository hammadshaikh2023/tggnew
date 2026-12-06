/**
 * The Great Garden School OS - Multi-Channel Notification Types
 */

export type NotificationChannel = 'in_app' | 'push' | 'email' | 'sms' | 'whatsapp';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface NotificationItem {
  id: string;
  organizationId: string;
  campusId?: string;
  recipientId: string;
  recipientRole?: string;
  title: string;
  message: string;
  channels: NotificationChannel[];
  priority: NotificationPriority;
  category: 'academic' | 'attendance' | 'finance' | 'transport' | 'emergency' | 'general';
  actionUrl?: string;
  isRead: boolean;
  createdAt: string;
  deliveryStatus: {
    inApp: 'delivered' | 'read' | 'pending';
    push?: 'sent' | 'failed' | 'disabled';
    email?: 'sent' | 'delivered' | 'bounced';
    sms?: 'sent' | 'delivered' | 'failed';
    whatsapp?: 'sent' | 'delivered' | 'read';
  };
}

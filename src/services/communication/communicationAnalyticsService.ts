/**
 * The Great Garden School OS - Communication Analytics Service
 * Phase 19A: Real-time engagement analytics, delivery metrics, channel distribution,
 * role-based open rates, and compliance tracking.
 */

import { channelAdapterService } from './channelAdapterService';
import { acknowledgementService } from './acknowledgementService';
import { announcementService } from './announcementService';
import { circularService } from './circularService';
import { emergencyAlertService } from './emergencyAlertService';

export interface CommunicationDashboardMetrics {
  totalCommunications: number;
  totalDeliveries: number;
  overallDeliveryRate: number; // percentage
  overallReadRate: number; // percentage
  acknowledgementRate: number; // percentage
  activeEmergencyAlerts: number;
  overdueAcknowledgements: number;
  channelBreakdown: Record<string, { total: number; delivered: number; read: number; failed: number }>;
  roleEngagement: Record<string, { total: number; delivered: number; read: number }>;
  recentDeliveries: any[];
}

export class CommunicationAnalyticsService {
  public getDashboardMetrics(organizationId: string, campusId?: string): CommunicationDashboardMetrics {
    const announcements = announcementService.getAnnouncements(organizationId, {
      campusId: campusId && campusId !== 'all' ? campusId : undefined,
    });
    const circulars = circularService.getCirculars(organizationId, {
      campusId: campusId && campusId !== 'all' ? campusId : undefined,
    });
    const alerts = emergencyAlertService.getAlerts(organizationId, {
      campusId: campusId && campusId !== 'all' ? campusId : undefined,
    });
    const deliveries = channelAdapterService.getDeliveries(organizationId);
    const acknowledgements = acknowledgementService.getAcknowledgements(organizationId);

    const totalCommunications = announcements.length + circulars.length + alerts.length;
    const totalDeliveries = deliveries.length;

    const deliveredCount = deliveries.filter(
      (d) => d.state === 'DELIVERED' || d.state === 'OPENED' || d.state === 'READ'
    ).length;
    const readCount = deliveries.filter((d) => d.state === 'READ' || d.state === 'OPENED').length;

    const overallDeliveryRate = totalDeliveries > 0 ? Math.round((deliveredCount / totalDeliveries) * 100) : 100;
    const overallReadRate = totalDeliveries > 0 ? Math.round((readCount / totalDeliveries) * 100) : 0;

    const ackSummary = acknowledgementService.getSummary(organizationId);
    const activeEmergencyAlerts = emergencyAlertService.getActiveAlerts(organizationId, campusId).length;

    // Channel breakdown
    const channelBreakdown: Record<string, { total: number; delivered: number; read: number; failed: number }> = {
      IN_APP: { total: 0, delivered: 0, read: 0, failed: 0 },
      PUSH: { total: 0, delivered: 0, read: 0, failed: 0 },
      EMAIL: { total: 0, delivered: 0, read: 0, failed: 0 },
      SMS: { total: 0, delivered: 0, read: 0, failed: 0 },
      WHATSAPP: { total: 0, delivered: 0, read: 0, failed: 0 },
    };

    for (const d of deliveries) {
      const ch = channelBreakdown[d.channel] || { total: 0, delivered: 0, read: 0, failed: 0 };
      ch.total++;
      if (d.state === 'DELIVERED' || d.state === 'READ' || d.state === 'OPENED') ch.delivered++;
      if (d.state === 'READ' || d.state === 'OPENED') ch.read++;
      if (d.state === 'FAILED') ch.failed++;
      channelBreakdown[d.channel] = ch;
    }

    // Role engagement
    const roleEngagement: Record<string, { total: number; delivered: number; read: number }> = {
      parent: { total: 0, delivered: 0, read: 0 },
      student: { total: 0, delivered: 0, read: 0 },
      teacher: { total: 0, delivered: 0, read: 0 },
      school_admin: { total: 0, delivered: 0, read: 0 },
    };

    for (const d of deliveries) {
      const roleKey = (d.recipientRole as string) || 'other';
      if (!roleEngagement[roleKey]) {
        roleEngagement[roleKey] = { total: 0, delivered: 0, read: 0 };
      }
      roleEngagement[roleKey].total++;
      if (d.state === 'DELIVERED' || d.state === 'READ' || d.state === 'OPENED') {
        roleEngagement[roleKey].delivered++;
      }
      if (d.state === 'READ' || d.state === 'OPENED') {
        roleEngagement[roleKey].read++;
      }
    }

    return {
      totalCommunications,
      totalDeliveries,
      overallDeliveryRate,
      overallReadRate,
      acknowledgementRate: ackSummary.acknowledgementRatePercent,
      activeEmergencyAlerts,
      overdueAcknowledgements: ackSummary.overdueCount,
      channelBreakdown,
      roleEngagement,
      recentDeliveries: deliveries.slice(0, 10),
    };
  }
}

export const communicationAnalyticsService = new CommunicationAnalyticsService();

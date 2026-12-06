/**
 * The Great Garden School OS - Communication Data Quality Service
 * Phase 19A: Automated integrity scanners, orphaned recipient detectors,
 * delivery reconciliation, and one-click data fixes.
 */

import { CommunicationDataQualityIssue } from '../../types/communication';
import { announcementService } from './announcementService';
import { circularService } from './circularService';
import { emergencyAlertService } from './emergencyAlertService';
import { channelAdapterService } from './channelAdapterService';
import { acknowledgementService } from './acknowledgementService';

export class CommunicationDataQualityService {
  public runScan(organizationId: string): CommunicationDataQualityIssue[] {
    const issues: CommunicationDataQualityIssue[] = [];
    const now = new Date();

    const announcements = announcementService.getAnnouncements(organizationId);
    const circulars = circularService.getCirculars(organizationId);
    const deliveries = channelAdapterService.getDeliveries(organizationId);
    const acknowledgements = acknowledgementService.getAcknowledgements(organizationId);

    // 1. Check for expired announcements still marked as PUBLISHED
    for (const ann of announcements) {
      if (ann.status === 'PUBLISHED' && ann.expiresAt && new Date(ann.expiresAt) < now) {
        issues.push({
          id: `dq_exp_${ann.id}`,
          issueType: 'EXPIRED_COMMUNICATION_STILL_ACTIVE',
          severity: 'WARNING',
          title: `Announcement ${ann.announcementNumber} is past expiry date`,
          description: `Expiry date was ${ann.expiresAt}, but status remains PUBLISHED.`,
          entityType: 'ANNOUNCEMENT',
          entityId: ann.id,
          entityNumber: ann.announcementNumber,
          suggestedAction: 'Update status to EXPIRED or ARCHIVED',
          detectedAt: now.toISOString(),
          isResolved: false,
        });
      }

      // Check for empty audience
      if (ann.audienceRule.targetRoles.length === 0) {
        issues.push({
          id: `dq_aud_${ann.id}`,
          issueType: 'INVALID_AUDIENCE',
          severity: 'CRITICAL',
          title: `Announcement ${ann.announcementNumber} has no target roles`,
          description: 'Audience rule does not specify any target recipient roles.',
          entityType: 'ANNOUNCEMENT',
          entityId: ann.id,
          entityNumber: ann.announcementNumber,
          suggestedAction: 'Assign target roles to audience rule',
          detectedAt: now.toISOString(),
          isResolved: false,
        });
      }
    }

    // 2. Check for circulars with past-due acknowledgement deadlines
    for (const cir of circulars) {
      if (
        cir.status === 'PUBLISHED' &&
        cir.requiresAcknowledgement &&
        cir.acknowledgementDeadline &&
        new Date(cir.acknowledgementDeadline) < now &&
        cir.stats.pendingCount > 0
      ) {
        issues.push({
          id: `dq_ack_${cir.id}`,
          issueType: 'ACKNOWLEDGEMENT_INCONSISTENCY',
          severity: 'INFO',
          title: `Circular ${cir.circularNumber} has ${cir.stats.pendingCount} overdue acknowledgements`,
          description: `Deadline was ${cir.acknowledgementDeadline}. Reminders should be dispatched.`,
          entityType: 'CIRCULAR',
          entityId: cir.id,
          entityNumber: cir.circularNumber,
          suggestedAction: 'Trigger acknowledgement reminders to pending recipients',
          detectedAt: now.toISOString(),
          isResolved: false,
        });
      }
    }

    // 3. Check for delivery records with queued state older than 24 hours
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    for (const del of deliveries) {
      if (del.state === 'QUEUED' && new Date(del.queuedAt) < oneDayAgo) {
        issues.push({
          id: `dq_del_${del.id}`,
          issueType: 'DELIVERY_RECORD_INCONSISTENCY',
          severity: 'WARNING',
          title: `Delivery for ${del.recipientName} stuck in QUEUED state`,
          description: `Queued at ${del.queuedAt} for channel ${del.channel}.`,
          entityType: 'DELIVERY',
          entityId: del.id,
          entityNumber: del.communicationNumber,
          suggestedAction: 'Retry delivery or mark as failed',
          detectedAt: now.toISOString(),
          isResolved: false,
        });
      }
    }

    return issues;
  }
}

export const communicationDataQualityService = new CommunicationDataQualityService();

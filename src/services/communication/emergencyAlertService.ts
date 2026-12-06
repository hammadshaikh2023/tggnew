/**
 * The Great Garden School OS - Emergency Alert Service
 * Phase 19A: High-priority emergency broadcasts, campus lockdowns,
 * severe weather warnings, instant multi-channel dispatch, and stand-down protocols.
 */

import {
  EmergencyAlert,
  EmergencyAlertStatus,
  CommunicationAudienceRule,
  CommunicationChannel,
} from '../../types/communication';
import { SEED_EMERGENCY_ALERTS } from '../../db/communicationSeeds';
import { audienceResolutionService } from './audienceResolutionService';
import { channelAdapterService } from './channelAdapterService';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY = 'tgg_emergency_alerts_v1';

export class EmergencyAlertService {
  private alerts: EmergencyAlert[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.alerts = JSON.parse(stored);
      } else {
        this.alerts = [...SEED_EMERGENCY_ALERTS];
        this.saveToStorage();
      }
    } catch {
      this.alerts = [...SEED_EMERGENCY_ALERTS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.alerts));
    } catch {
      // storage quota handling
    }
  }

  public getAlerts(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: EmergencyAlertStatus;
      severity?: 'CRITICAL' | 'HIGH';
      category?: string;
      searchQuery?: string;
    }
  ): EmergencyAlert[] {
    let result = this.alerts.filter((a) => a.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'all') {
        result = result.filter((a) => a.campusId === 'all' || a.campusId === filters.campusId);
      }
      if (filters.status) {
        result = result.filter((a) => a.status === filters.status);
      }
      if (filters.severity) {
        result = result.filter((a) => a.severity === filters.severity);
      }
      if (filters.category && filters.category !== 'ALL') {
        result = result.filter((a) => a.category === filters.category);
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        result = result.filter(
          (a) =>
            a.title.toLowerCase().includes(query) ||
            a.alertNumber.toLowerCase().includes(query) ||
            a.message.toLowerCase().includes(query) ||
            a.authorizedBy.toLowerCase().includes(query)
        );
      }
    }

    return result.sort(
      (a, b) => new Date(b.dispatchedAt || b.createdAt).getTime() - new Date(a.dispatchedAt || a.createdAt).getTime()
    );
  }

  public getActiveAlerts(organizationId: string, campusId?: string): EmergencyAlert[] {
    return this.alerts.filter(
      (a) =>
        a.organizationId === organizationId &&
        a.status === 'DISPATCHED' &&
        (!campusId || a.campusId === 'all' || a.campusId === campusId)
    );
  }

  public getAlertById(organizationId: string, id: string): EmergencyAlert | undefined {
    return this.alerts.find((a) => a.organizationId === organizationId && a.id === id);
  }

  public generateAlertNumber(): string {
    const year = new Date().getFullYear();
    const count = this.alerts.length + 1;
    return `TGG-EMR-${year}-${count.toString().padStart(6, '0')}`;
  }

  public createAndDispatchAlert(
    params: {
      organizationId: string;
      campusId: string;
      campusName: string;
      title: string;
      message: string;
      severity: 'CRITICAL' | 'HIGH';
      category: 'CAMPUS_CLOSURE' | 'WEATHER' | 'FACILITY_SAFETY' | 'TRANSPORT_DISRUPTION' | 'SECURITY';
      channels: CommunicationChannel[];
      targetAudience: CommunicationAudienceRule;
    },
    currentUser: UserSession
  ): EmergencyAlert {
    const now = new Date().toISOString();
    const alertId = `emr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const alertNumber = this.generateAlertNumber();

    // 1. Deterministically resolve audience
    const recipients = audienceResolutionService.resolveRecipients(
      params.organizationId,
      params.targetAudience
    );

    // 2. Instant multi-channel dispatch
    const channels = params.channels.length > 0 ? params.channels : (['IN_APP', 'PUSH', 'SMS', 'EMAIL'] as CommunicationChannel[]);
    const dispatchResult = channelAdapterService.batchDispatch({
      communicationId: alertId,
      communicationNumber: alertNumber,
      communicationType: 'EMERGENCY_ALERT',
      organizationId: params.organizationId,
      recipients,
      channels,
      title: `[EMERGENCY - ${params.severity}] ${params.title}`,
      message: params.message,
    });

    const newAlert: EmergencyAlert = {
      id: alertId,
      alertNumber,
      organizationId: params.organizationId,
      campusId: params.campusId,
      campusName: params.campusName,
      title: params.title,
      message: params.message,
      severity: params.severity,
      category: params.category,
      channels,
      targetAudience: params.targetAudience,
      authorizedBy: currentUser.fullName || currentUser.name || 'Admin',
      authorizedRole: currentUser.activeRole || currentUser.role || 'school_admin',
      authorizedAt: now,
      dispatchedAt: now,
      status: 'DISPATCHED',
      deliveryStats: {
        totalTargeted: recipients.length,
        dispatchedInApp: channels.includes('IN_APP') ? recipients.length : 0,
        dispatchedPush: channels.includes('PUSH') ? recipients.length : 0,
        dispatchedSms: channels.includes('SMS') ? recipients.length : 0,
        dispatchedEmail: channels.includes('EMAIL') ? recipients.length : 0,
        failures: 0,
      },
      createdAt: now,
      updatedAt: now,
    };

    this.alerts.unshift(newAlert);
    this.saveToStorage();

    auditService.log(
      currentUser,
      'publish',
      'communication',
      newAlert.id,
      newAlert.title,
      {
        alertNumber: newAlert.alertNumber,
        severity: newAlert.severity,
        totalTargeted: recipients.length,
        dispatchedCount: dispatchResult.dispatchedCount,
      }
    );

    return newAlert;
  }

  public standDownAlert(
    id: string,
    standDownReason: string,
    currentUser: UserSession
  ): EmergencyAlert {
    const alert = this.alerts.find((a) => a.id === id);
    if (!alert) throw new Error('Emergency alert not found');

    const now = new Date().toISOString();
    alert.status = 'STAND_DOWN';
    alert.standDownAt = now;
    alert.standDownReason = standDownReason;
    alert.standDownBy = currentUser.fullName || currentUser.name || 'Admin';
    alert.updatedAt = now;

    this.saveToStorage();

    auditService.log(
      currentUser,
      'resolve',
      'communication',
      alert.id,
      alert.title,
      {
        alertNumber: alert.alertNumber,
        standDownReason,
      }
    );

    return alert;
  }
}

export const emergencyAlertService = new EmergencyAlertService();

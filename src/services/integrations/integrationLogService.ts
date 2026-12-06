/**
 * The Great Garden School OS - Integration Logging & Alert Aggregator Service
 * Phase 22B: Consolidated integration activity logging, PII/secret redaction, and operational alerts.
 */

import { IntegrationLog, IntegrationAlert } from '../../types/integration';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const INTEGRATION_LOGS_KEY = 'tgg_integration_logs_v1';
const INTEGRATION_ALERTS_KEY = 'tgg_integration_alerts_v1';

const SEED_LOGS: IntegrationLog[] = [
  {
    id: 'log_01',
    organizationId: 'org-main',
    timestamp: '2026-10-12T01:15:00.000Z',
    source: 'API_CLIENT',
    targetOrClient: 'Guardian Mobile App Gateway',
    actionOrEndpoint: 'GET /api/v1/students/STU-2026-0012/attendance',
    httpMethod: 'GET',
    statusCode: 200,
    latencyMs: 42,
    status: 'SUCCESS',
    message: 'Attendance profile queried for Zainab Ahmed',
    payloadPreview: '{"studentId":"STU-2026-0012","daysPresent":42,"attendanceRate":97.6}',
  },
  {
    id: 'log_02',
    organizationId: 'org-main',
    timestamp: '2026-10-12T01:10:00.000Z',
    source: 'API_CLIENT',
    targetOrClient: 'Turnstile RFID Attendance Scanner Kiosk',
    actionOrEndpoint: 'POST /api/v1/attendance/punch',
    httpMethod: 'POST',
    statusCode: 201,
    latencyMs: 38,
    status: 'SUCCESS',
    message: 'RFID badge punch recorded: STU-2026-0104 at Gate 2',
    payloadPreview: '{"cardUid":"E200001928374","gate":"Gate 2","timestamp":"2026-10-12T08:10:00"}',
  },
  {
    id: 'log_03',
    organizationId: 'org-main',
    timestamp: '2026-10-12T01:05:00.000Z',
    source: 'OUTBOUND_WEBHOOK',
    targetOrClient: 'Parent Mobile App Notification Ingest',
    actionOrEndpoint: 'POST https://push-bridge.gardenschool.edu/webhooks/school-events',
    httpMethod: 'POST',
    statusCode: 200,
    latencyMs: 145,
    status: 'SUCCESS',
    message: 'Dispatched payment.received event (PAY-2026-0418)',
    payloadPreview: '{"eventId":"evt_pay_rcv_661902","eventType":"payment.received","amountMinor":450000}',
  },
  {
    id: 'log_04',
    organizationId: 'org-main',
    timestamp: '2026-10-11T16:00:00.000Z',
    source: 'OUTBOUND_WEBHOOK',
    targetOrClient: 'External Transport Telematics Hook',
    actionOrEndpoint: 'POST https://telematics-mock-failing.gardenschool.dev/bus-events',
    httpMethod: 'POST',
    statusCode: 503,
    latencyMs: 3200,
    status: 'ERROR',
    message: 'Webhook delivery failed: HTTP 503 Service Unavailable (Attempt 5/5 -> DLQ)',
    payloadPreview: '{"eventId":"evt_trn_trp_330192","error":"Host unreachable after 5 attempts"}',
  },
  {
    id: 'log_05',
    organizationId: 'org-main',
    timestamp: '2026-10-11T09:00:00.000Z',
    source: 'PROVIDER_CONNECTION',
    targetOrClient: 'Firebase Cloud Messaging (FCM)',
    actionOrEndpoint: 'PING https://fcm.googleapis.com/v1/projects/tgg-school-os-production',
    httpMethod: 'POST',
    statusCode: 200,
    latencyMs: 98,
    status: 'SUCCESS',
    message: 'Routine health check ping successful (OAuth2 service account token active)',
  },
  {
    id: 'log_06',
    organizationId: 'org-main',
    timestamp: '2026-10-11T06:15:00.000Z',
    source: 'PROVIDER_CONNECTION',
    targetOrClient: 'Twilio Programmable SMS',
    actionOrEndpoint: 'AUTH /2010-04-01/Accounts/AC.../Balance.json',
    httpMethod: 'GET',
    statusCode: 200,
    latencyMs: 420,
    status: 'WARNING',
    message: 'Auth token in dual-active rotation window; secondary key required before expiry.',
  },
];

const SEED_ALERTS: IntegrationAlert[] = [
  {
    id: 'alt_int_01',
    severity: 'CRITICAL',
    title: 'Outbound Webhook Delivery Routing to Dead-Letter Queue',
    message: 'Subscription "External Transport Telematics Hook" has failed 5 consecutive deliveries with HTTP 503. Event routed to DLQ.',
    integrationKey: 'telematics_teltonika',
    providerKey: 'telematics_hook',
    code: 'WEBHOOK_DLQ_THRESHOLD_EXCEEDED',
    createdAt: '2026-10-11T16:00:00.000Z',
    acknowledged: false,
  },
  {
    id: 'alt_int_02',
    severity: 'WARNING',
    title: 'Secret Credential Rotation Window Closing',
    message: 'Twilio SMS Primary Auth Token is currently in dual-active grace period and will expire on Oct 25, 2026.',
    integrationKey: 'sms_twilio',
    providerKey: 'twilio_sms',
    code: 'SECRET_ROTATION_WINDOW_EXPIRING',
    createdAt: '2026-10-11T06:15:00.000Z',
    acknowledged: false,
  },
  {
    id: 'alt_int_03',
    severity: 'WARNING',
    title: 'Email Provider API Key Expiring Soon',
    message: 'SendGrid Production Mail API Key expires in 3 days (Oct 15, 2026). Please generate and rotate secret reference.',
    integrationKey: 'email_sendgrid',
    providerKey: 'sendgrid',
    code: 'SECRET_EXPIRY_IMMINENT',
    createdAt: '2026-10-10T14:30:00.000Z',
    acknowledged: false,
  },
];

export class IntegrationLogService {
  private logs: IntegrationLog[] = [];
  private alerts: IntegrationAlert[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        const storedLogs = localStorage.getItem(INTEGRATION_LOGS_KEY);
        if (storedLogs) {
          this.logs = JSON.parse(storedLogs);
        } else {
          this.logs = [...SEED_LOGS];
          this.saveLogs();
        }

        const storedAlerts = localStorage.getItem(INTEGRATION_ALERTS_KEY);
        if (storedAlerts) {
          this.alerts = JSON.parse(storedAlerts);
        } else {
          this.alerts = [...SEED_ALERTS];
          this.saveAlerts();
        }
      } else {
        this.logs = [...SEED_LOGS];
        this.alerts = [...SEED_ALERTS];
      }
    } catch {
      this.logs = [...SEED_LOGS];
      this.alerts = [...SEED_ALERTS];
    }
  }

  private saveLogs(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(INTEGRATION_LOGS_KEY, JSON.stringify(this.logs));
      }
    } catch (e) {
      console.warn('Could not save integration logs', e);
    }
  }

  private saveAlerts(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(INTEGRATION_ALERTS_KEY, JSON.stringify(this.alerts));
      }
    } catch (e) {
      console.warn('Could not save integration alerts', e);
    }
  }

  public getLogs(filter?: {
    source?: IntegrationLog['source'];
    status?: IntegrationLog['status'];
    search?: string;
  }): IntegrationLog[] {
    let result = [...this.logs];
    if (filter?.source) {
      result = result.filter((l) => l.source === filter.source);
    }
    if (filter?.status) {
      result = result.filter((l) => l.status === filter.status);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (l) =>
          l.targetOrClient.toLowerCase().includes(q) ||
          l.actionOrEndpoint.toLowerCase().includes(q) ||
          l.message.toLowerCase().includes(q)
      );
    }
    return result;
  }

  public logActivity(entry: Omit<IntegrationLog, 'id' | 'timestamp'>): IntegrationLog {
    const newLog: IntegrationLog = {
      ...entry,
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };

    // Sanitize any raw authorization tokens from payload preview
    if (newLog.payloadPreview) {
      newLog.payloadPreview = newLog.payloadPreview
        .replace(/(Bearer\s+)[A-Za-z0-9_\-\.]+/gi, '$1[REDACTED]')
        .replace(/(sk_[a-z0-9_]+)/gi, '[REDACTED_SECRET]');
    }

    this.logs.unshift(newLog);
    if (this.logs.length > 500) this.logs.pop();
    this.saveLogs();
    return newLog;
  }

  public getAlerts(): IntegrationAlert[] {
    return this.alerts;
  }

  public acknowledgeAlert(session: UserSession, alertId: string): boolean {
    const idx = this.alerts.findIndex((a) => a.id === alertId);
    if (idx === -1) return false;

    this.alerts[idx].acknowledged = true;
    this.saveAlerts();

    auditService.log(
      session,
      'INTEGRATION_ALERT_ACKNOWLEDGED' as any,
      'IntegrationAlert' as any,
      alertId,
      this.alerts[idx].title,
      undefined,
      undefined,
      `Acknowledged integration alert: ${this.alerts[idx].title}`
    );

    return true;
  }
}

export const integrationLogService = new IntegrationLogService();

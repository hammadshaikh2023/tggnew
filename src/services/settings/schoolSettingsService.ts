/**
 * The Great Garden School OS - School Settings Management Service
 * Manages 12 settings domains with reactive state and audit logging.
 */

import { SchoolSettingsState } from '../../types/schoolSettings';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const INITIAL_SETTINGS: SchoolSettingsState = {
  general: {
    schoolName: 'The Great Garden',
    legalName: 'The Great Garden Educational Foundation Ltd.',
    schoolCode: 'TGG-CAL-089',
    affiliationNumber: 'IB-WORLD-CA-992140',
    establishedYear: 1984,
    contactPerson: 'Dr. Evelyn Hawthorne',
    email: 'administration@thegreatgarden.edu',
    phone: '+1 (555) 019-2830',
    website: 'https://thegreatgarden.edu',
    addressLine1: '742 Evergreen Botanical Way',
    addressLine2: 'Academic District',
    city: 'Metropolis',
    state: 'California',
    postalCode: '90210',
    country: 'United States',
    timezone: 'America/Los_Angeles (PST/PDT)',
    currency: 'USD ($)',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '12h',
  },
  branding: {
    logoUrl: '/assets/tgg-crest.svg',
    crestUrl: '/assets/tgg-crest.svg',
    faviconUrl: '/favicon.ico',
    primaryColor: '#059669',
    secondaryColor: '#047857',
    accentColor: '#10b981',
    reportCardHeaderTemplate: 'The Great Garden — Academic Excellence & Botanical Stewardship',
    idCardTemplate: 'modern_horizontal',
    portalWelcomeBanner: 'Welcome to The Great Garden School OS. Empowering tomorrow’s leaders.',
    customCss: '',
  },
  academic: {
    currentAcademicYear: 'AY 2026-2027',
    termStructure: 'trimester',
    terms: [
      { id: 't1', name: 'Term 1 (Autumn)', startDate: '2026-08-15', endDate: '2026-12-20' },
      { id: 't2', name: 'Term 2 (Spring)', startDate: '2027-01-10', endDate: '2027-04-15' },
      { id: 't3', name: 'Term 3 (Summer)', startDate: '2027-05-02', endDate: '2027-06-30' },
    ],
    gradingSystem: 'gpa_4',
    passingPercentage: 60,
    allowCreditOverrides: true,
    autoPromotePassingStudents: false,
  },
  attendance: {
    morningCutoffTime: '08:30',
    afternoonCutoffTime: '13:15',
    lateMarkToleranceMinutes: 15,
    consecutiveAbsentAlertThreshold: 3,
    halfDayMinimumHours: 4,
    enableBiometricSync: true,
    biometricDeviceIp: '192.168.10.45',
    allowTeacherSelfAttendance: true,
    requireAbsenceJustification: true,
  },
  fees: {
    currency: 'USD',
    currencySymbol: '$',
    invoiceDueDays: 30,
    lateFeeType: 'percentage',
    lateFeeValue: 5,
    gracePeriodDays: 7,
    enableOnlineGateways: true,
    allowPartialPayments: true,
    autoGenerateReceipts: true,
    taxRatePercent: 0,
  },
  notifications: {
    enableEmailNotifications: true,
    enableSmsNotifications: true,
    enableWhatsAppNotifications: true,
    enablePushNotifications: true,
    notifyParentsOnAbsent: true,
    notifyParentsOnFeeOverdue: true,
    notifyParentsOnExamPublished: true,
    smsGatewaySenderId: 'TGG-ALERT',
    emergencyAlertChannels: ['sms', 'whatsapp', 'push'],
  },
  communication: {
    allowParentTeacherMessaging: true,
    moderationRequiredForClassBroadcasts: false,
    chatOfficeHoursStart: '08:00',
    chatOfficeHoursEnd: '17:00',
    allowStudentChat: false,
    announcementAutoPinDays: 7,
  },
  security: {
    requireTwoFactorForStaff: true,
    passwordMinLength: 10,
    passwordRequireSpecialChar: true,
    sessionTimeoutMinutes: 60,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    allowedStaffIpRanges: ['192.168.1.0/24', '10.0.0.0/16'],
  },
  pwa: {
    enableOfflineMode: true,
    offlineCacheDataDays: 14,
    autoSyncIntervalSeconds: 30,
    maxOfflineQueueSize: 500,
    promptInstallBanner: true,
  },
  mobile: {
    enableIosPush: true,
    enableAndroidPush: true,
    enableBiometricMobileUnlock: true,
    allowOfflineMediaDownload: true,
    defaultMobileLandingTab: 'feed',
  },
  ai: {
    enableGeminiAssistant: true,
    aiModel: 'gemini-2.5-flash',
    tutorTone: 'friendly_academic',
    enableAutomatedQuizGeneration: true,
    enableAiLessonPlanning: true,
    enableHomeworkHintAssistant: true,
    studentSafetyFilterLevel: 'strict',
  },
  integrations: {
    googleWorkspaceConnected: true,
    googleDomain: 'thegreatgarden.edu',
    canvasLmsSync: true,
    canvasApiEndpoint: 'https://canvas.thegreatgarden.edu/api/v1',
    gpsFleetTrackingActive: true,
    rfidTurnstilesConnected: true,
    stripeAccountId: 'acct_1M08291028340192',
  },
};

class SchoolSettingsService {
  private settings: SchoolSettingsState = { ...INITIAL_SETTINGS };
  private listeners: Array<() => void> = [];

  public getSettings(): SchoolSettingsState {
    return this.settings;
  }

  public getSection<K extends keyof SchoolSettingsState>(section: K): SchoolSettingsState[K] {
    return this.settings[section];
  }

  public updateSection<K extends keyof SchoolSettingsState>(
    section: K,
    data: Partial<SchoolSettingsState[K]>,
    actor?: UserSession | null
  ): SchoolSettingsState[K] {
    const previousState = { ...this.settings[section] };
    this.settings[section] = {
      ...this.settings[section],
      ...data,
    };
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: actor.organizationId,
        campusId: actor.campusId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'CAMPUS_SETTINGS_UPDATED',
        entityType: 'Campus',
        entityId: `settings_${section}`,
        entityName: `School Settings — ${String(section).toUpperCase()}`,
        previousState,
        newState: this.settings[section],
        changesSummary: `Updated school settings domain: ${String(section)}`,
        status: 'SUCCESS',
      });
    }

    return this.settings[section];
  }

  public resetToDefaults(actor?: UserSession | null): SchoolSettingsState {
    this.settings = JSON.parse(JSON.stringify(INITIAL_SETTINGS));
    this.notify();

    if (actor) {
      auditService.log({
        organizationId: actor.organizationId,
        campusId: actor.campusId,
        actorId: actor.userId,
        actorName: actor.fullName,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'CAMPUS_SETTINGS_UPDATED',
        entityType: 'Campus',
        entityId: 'settings_reset',
        entityName: 'School Settings Factory Reset',
        previousState: null,
        newState: this.settings,
        changesSummary: 'Reset all school configuration settings back to system defaults.',
        status: 'WARNING',
      });
    }

    return this.settings;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }
}

export const schoolSettingsService = new SchoolSettingsService();

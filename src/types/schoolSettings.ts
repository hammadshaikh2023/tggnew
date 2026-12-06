/**
 * The Great Garden School OS - School Settings Architecture Types
 */

export interface SchoolGeneralSettings {
  schoolName: string;
  legalName: string;
  schoolCode: string;
  affiliationNumber: string;
  establishedYear: number;
  contactPerson: string;
  email: string;
  phone: string;
  website: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
}

export interface SchoolBrandingSettings {
  logoUrl: string;
  crestUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  reportCardHeaderTemplate: string;
  idCardTemplate: 'modern_horizontal' | 'classic_vertical';
  portalWelcomeBanner: string;
  customCss?: string;
}

export interface SchoolAcademicSettings {
  currentAcademicYear: string;
  termStructure: 'trimester' | 'semester' | 'quarterly';
  terms: { id: string; name: string; startDate: string; endDate: string }[];
  gradingSystem: 'gpa_4' | 'gpa_5' | 'percentage' | 'cambridge_letter' | 'ib_scale';
  passingPercentage: number;
  allowCreditOverrides: boolean;
  autoPromotePassingStudents: boolean;
}

export interface SchoolAttendanceSettings {
  morningCutoffTime: string;
  afternoonCutoffTime: string;
  lateMarkToleranceMinutes: number;
  consecutiveAbsentAlertThreshold: number;
  halfDayMinimumHours: number;
  enableBiometricSync: boolean;
  biometricDeviceIp?: string;
  allowTeacherSelfAttendance: boolean;
  requireAbsenceJustification: boolean;
}

export interface SchoolFeeSettings {
  currency: string;
  currencySymbol: string;
  invoiceDueDays: number;
  lateFeeType: 'percentage' | 'fixed_daily';
  lateFeeValue: number;
  gracePeriodDays: number;
  enableOnlineGateways: boolean;
  allowPartialPayments: boolean;
  autoGenerateReceipts: boolean;
  taxRatePercent: number;
}

export interface SchoolNotificationSettings {
  enableEmailNotifications: boolean;
  enableSmsNotifications: boolean;
  enableWhatsAppNotifications: boolean;
  enablePushNotifications: boolean;
  notifyParentsOnAbsent: boolean;
  notifyParentsOnFeeOverdue: boolean;
  notifyParentsOnExamPublished: boolean;
  smsGatewaySenderId: string;
  emergencyAlertChannels: ('sms' | 'whatsapp' | 'push' | 'email')[];
}

export interface SchoolCommunicationSettings {
  allowParentTeacherMessaging: boolean;
  moderationRequiredForClassBroadcasts: boolean;
  chatOfficeHoursStart: string;
  chatOfficeHoursEnd: string;
  allowStudentChat: boolean;
  announcementAutoPinDays: number;
}

export interface SchoolSecuritySettings {
  requireTwoFactorForStaff: boolean;
  passwordMinLength: number;
  passwordRequireSpecialChar: boolean;
  sessionTimeoutMinutes: number;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  allowedStaffIpRanges: string[];
}

export interface SchoolPwaSettings {
  enableOfflineMode: boolean;
  offlineCacheDataDays: number;
  autoSyncIntervalSeconds: number;
  maxOfflineQueueSize: number;
  promptInstallBanner: boolean;
}

export interface SchoolMobileSettings {
  enableIosPush: boolean;
  enableAndroidPush: boolean;
  enableBiometricMobileUnlock: boolean;
  allowOfflineMediaDownload: boolean;
  defaultMobileLandingTab: 'feed' | 'attendance' | 'timetable' | 'grades';
}

export interface SchoolAiSettings {
  enableGeminiAssistant: boolean;
  aiModel: 'gemini-2.5-flash' | 'gemini-2.5-pro';
  tutorTone: 'friendly_academic' | 'formal_pedagogical' | 'socratic';
  enableAutomatedQuizGeneration: boolean;
  enableAiLessonPlanning: boolean;
  enableHomeworkHintAssistant: boolean;
  studentSafetyFilterLevel: 'strict' | 'standard';
}

export interface SchoolIntegrationsSettings {
  googleWorkspaceConnected: boolean;
  googleDomain?: string;
  canvasLmsSync: boolean;
  canvasApiEndpoint?: string;
  gpsFleetTrackingActive: boolean;
  rfidTurnstilesConnected: boolean;
  stripeAccountId?: string;
}

export interface SchoolSettingsState {
  general: SchoolGeneralSettings;
  branding: SchoolBrandingSettings;
  academic: SchoolAcademicSettings;
  attendance: SchoolAttendanceSettings;
  fees: SchoolFeeSettings;
  notifications: SchoolNotificationSettings;
  communication: SchoolCommunicationSettings;
  security: SchoolSecuritySettings;
  pwa: SchoolPwaSettings;
  mobile: SchoolMobileSettings;
  ai: SchoolAiSettings;
  integrations: SchoolIntegrationsSettings;
}

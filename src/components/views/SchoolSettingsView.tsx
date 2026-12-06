import React, { useState, useEffect } from 'react';
import {
  Settings,
  Palette,
  GraduationCap,
  CheckSquare,
  DollarSign,
  Bell,
  MessageSquare,
  Shield,
  Wifi,
  Smartphone,
  Sparkles,
  Link,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Building,
  Upload,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { schoolSettingsService } from '../../services/settings/schoolSettingsService';
import { SchoolSettingsState } from '../../types/schoolSettings';
import { authService } from '../../services/auth/authService';

type SettingsTab =
  | 'general'
  | 'branding'
  | 'academic'
  | 'attendance'
  | 'fees'
  | 'notifications'
  | 'communication'
  | 'security'
  | 'pwa'
  | 'mobile'
  | 'ai'
  | 'integrations';

interface TabItem {
  id: SettingsTab;
  label: string;
  icon: React.ElementType;
  description: string;
}

const TABS: TabItem[] = [
  { id: 'general', label: 'General', icon: Building, description: 'Institutional profiles, affiliation numbers, and timezone parameters' },
  { id: 'branding', label: 'Branding', icon: Palette, description: 'School crest, report card headers, theme colors, and portal banners' },
  { id: 'academic', label: 'Academic', icon: GraduationCap, description: 'Academic year terms, GPA grading scale, and promotion criteria' },
  { id: 'attendance', label: 'Attendance', icon: CheckSquare, description: 'Cutoff times, late mark tolerance, and biometric IoT turnstile sync' },
  { id: 'fees', label: 'Fees & Finance', icon: DollarSign, description: 'Invoicing grace periods, late penalties, and payment rules' },
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'Automated email, SMS, and WhatsApp alerts for absence and fees' },
  { id: 'communication', label: 'Communication', icon: MessageSquare, description: 'Parent-teacher chat hours and class broadcast moderation' },
  { id: 'security', label: 'Security & 2FA', icon: Shield, description: 'Staff two-factor enforcement, password policies, and IP whitelisting' },
  { id: 'pwa', label: 'PWA & Offline', icon: Wifi, description: 'IndexedDB offline caching, background sync intervals, and queue caps' },
  { id: 'mobile', label: 'Mobile Apps', icon: Smartphone, description: 'iOS/Android push notifications, biometric unlock, and landing tabs' },
  { id: 'ai', label: 'AI & Gemini', icon: Sparkles, description: 'Gemini 2.5 parameters, AI tutor tone, and automated quiz generator' },
  { id: 'integrations', label: 'Integrations', icon: Link, description: 'Google Workspace, Canvas LMS, GPS bus tracking, and RFID gates' },
];

export const SchoolSettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [settings, setSettings] = useState<SchoolSettingsState>(schoolSettingsService.getSettings());
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsub = schoolSettingsService.subscribe(() => {
      setSettings({ ...schoolSettingsService.getSettings() });
    });
    return unsub;
  }, []);

  const handleSaveTab = (e: React.FormEvent) => {
    e.preventDefault();
    const session = authService.getSession();
    schoolSettingsService.updateSection(activeTab, settings[activeTab], session);
    setSavedMessage(`Saved ${activeTab.toUpperCase()} settings successfully.`);
    setTimeout(() => setSavedMessage(null), 3000);
  };

  const handleResetDefaults = () => {
    if (confirm('Are you sure you want to reset all school configuration to default factory values?')) {
      const session = authService.getSession();
      const reset = schoolSettingsService.resetToDefaults(session);
      setSettings(reset);
      setSavedMessage('Restored all settings to default values.');
      setTimeout(() => setSavedMessage(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-6 h-6 text-emerald-600" />
            Institutional School OS Settings
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure institutional academic parameters, security rules, offline PWA sync, and automated gateways.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleResetDefaults}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Reset to Defaults
        </Button>
      </div>

      {savedMessage && (
        <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {savedMessage}
        </div>
      )}

      {/* Main 2-Column Tabs Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Navigation Tabs (3 cols) */}
        <div className="lg:col-span-3 space-y-1">
          <Card className="p-2 space-y-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate text-left flex-1">{tab.label}</span>
                </button>
              );
            })}
          </Card>
        </div>

        {/* Tab Content Panel (9 cols) */}
        <div className="lg:col-span-9">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">{TABS.find((t) => t.id === activeTab)?.label} Configuration</CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    {TABS.find((t) => t.id === activeTab)?.description}
                  </CardDescription>
                </div>
                <Badge variant="emerald" size="sm">ACTIVE REGION: US-WEST</Badge>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSaveTab} className="space-y-6 text-xs">
                {/* 1. GENERAL */}
                {activeTab === 'general' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Institution Name"
                        required
                        value={settings.general.schoolName}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, schoolName: e.target.value } })}
                      />
                      <Input
                        label="Legal Registered Name"
                        required
                        value={settings.general.legalName}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, legalName: e.target.value } })}
                      />
                      <Input
                        label="School Code"
                        value={settings.general.schoolCode}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, schoolCode: e.target.value } })}
                      />
                      <Input
                        label="Board Affiliation / IB Registry No."
                        value={settings.general.affiliationNumber}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, affiliationNumber: e.target.value } })}
                      />
                      <Input
                        label="Administrative Contact Email"
                        type="email"
                        value={settings.general.email}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, email: e.target.value } })}
                      />
                      <Input
                        label="Official Phone"
                        value={settings.general.phone}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, phone: e.target.value } })}
                      />
                      <Input
                        label="Street Address Line 1"
                        value={settings.general.addressLine1}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, addressLine1: e.target.value } })}
                      />
                      <Input
                        label="City & State"
                        value={`${settings.general.city}, ${settings.general.state}`}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, city: e.target.value } })}
                      />
                      <Select
                        label="Default System Timezone"
                        value={settings.general.timezone}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, timezone: e.target.value } })}
                        options={[
                          { value: 'America/Los_Angeles (PST/PDT)', label: 'America/Los Angeles (PST/PDT)' },
                          { value: 'America/New_York (EST/EDT)', label: 'America/New York (EST/EDT)' },
                          { value: 'Europe/London (GMT/BST)', label: 'Europe/London (GMT/BST)' },
                          { value: 'Asia/Dubai (GST)', label: 'Asia/Dubai (GST)' },
                        ]}
                      />
                      <Select
                        label="Default Base Currency"
                        value={settings.general.currency}
                        onChange={(e) => setSettings({ ...settings, general: { ...settings.general, currency: e.target.value } })}
                        options={[
                          { value: 'USD ($)', label: 'USD ($) - US Dollar' },
                          { value: 'GBP (£)', label: 'GBP (£) - British Pound' },
                          { value: 'EUR (€)', label: 'EUR (€) - Euro' },
                          { value: 'AED (AED)', label: 'AED (AED) - UAE Dirham' },
                        ]}
                      />
                    </div>
                  </div>
                )}

                {/* 2. BRANDING */}
                {activeTab === 'branding' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Primary Brand Color (Hex)"
                        value={settings.branding.primaryColor}
                        onChange={(e) => setSettings({ ...settings, branding: { ...settings.branding, primaryColor: e.target.value } })}
                      />
                      <Input
                        label="Accent Brand Color (Hex)"
                        value={settings.branding.accentColor}
                        onChange={(e) => setSettings({ ...settings, branding: { ...settings.branding, accentColor: e.target.value } })}
                      />
                      <div className="sm:col-span-2">
                        <Input
                          label="Report Card & Transcript Header Banner Text"
                          value={settings.branding.reportCardHeaderTemplate}
                          onChange={(e) => setSettings({ ...settings, branding: { ...settings.branding, reportCardHeaderTemplate: e.target.value } })}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          label="Student & Parent Portal Welcome Message"
                          value={settings.branding.portalWelcomeBanner}
                          onChange={(e) => setSettings({ ...settings, branding: { ...settings.branding, portalWelcomeBanner: e.target.value } })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. ACADEMIC */}
                {activeTab === 'academic' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Current Academic Session"
                        value={settings.academic.currentAcademicYear}
                        onChange={(e) => setSettings({ ...settings, academic: { ...settings.academic, currentAcademicYear: e.target.value } })}
                      />
                      <Select
                        label="Term Structure"
                        value={settings.academic.termStructure}
                        onChange={(e) => setSettings({ ...settings, academic: { ...settings.academic, termStructure: e.target.value as any } })}
                        options={[
                          { value: 'trimester', label: 'Trimester (3 Terms)' },
                          { value: 'semester', label: 'Semester (2 Terms)' },
                          { value: 'quarterly', label: 'Quarterly (4 Terms)' },
                        ]}
                      />
                      <Select
                        label="Grading Scale Architecture"
                        value={settings.academic.gradingSystem}
                        onChange={(e) => setSettings({ ...settings, academic: { ...settings.academic, gradingSystem: e.target.value as any } })}
                        options={[
                          { value: 'gpa_4', label: 'GPA 4.0 Standard Scale' },
                          { value: 'gpa_5', label: 'GPA 5.0 Weighted Honors' },
                          { value: 'percentage', label: 'Direct Percentage (0-100%)' },
                          { value: 'cambridge_letter', label: 'Cambridge Letter (A*, A, B, C, D, E, U)' },
                          { value: 'ib_scale', label: 'IB 1-7 Scale' },
                        ]}
                      />
                      <Input
                        label="Passing Score Minimum (%)"
                        type="number"
                        value={settings.academic.passingPercentage}
                        onChange={(e) => setSettings({ ...settings, academic: { ...settings.academic, passingPercentage: Number(e.target.value) } })}
                      />
                    </div>
                  </div>
                )}

                {/* 4. ATTENDANCE */}
                {activeTab === 'attendance' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Morning Roll Call Cutoff Time"
                        type="time"
                        value={settings.attendance.morningCutoffTime}
                        onChange={(e) => setSettings({ ...settings, attendance: { ...settings.attendance, morningCutoffTime: e.target.value } })}
                      />
                      <Input
                        label="Late Mark Grace Tolerance (Minutes)"
                        type="number"
                        value={settings.attendance.lateMarkToleranceMinutes}
                        onChange={(e) => setSettings({ ...settings, attendance: { ...settings.attendance, lateMarkToleranceMinutes: Number(e.target.value) } })}
                      />
                      <Input
                        label="Consecutive Unexcused Absent Alert (Days)"
                        type="number"
                        value={settings.attendance.consecutiveAbsentAlertThreshold}
                        onChange={(e) => setSettings({ ...settings, attendance: { ...settings.attendance, consecutiveAbsentAlertThreshold: Number(e.target.value) } })}
                      />
                      <Input
                        label="IoT Biometric Turnstile Gateway IP"
                        value={settings.attendance.biometricDeviceIp || ''}
                        onChange={(e) => setSettings({ ...settings, attendance: { ...settings.attendance, biometricDeviceIp: e.target.value } })}
                      />
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer pt-2">
                      <input
                        type="checkbox"
                        checked={settings.attendance.enableBiometricSync}
                        onChange={(e) => setSettings({ ...settings, attendance: { ...settings.attendance, enableBiometricSync: e.target.checked } })}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span className="font-semibold text-slate-800">
                        Enable automated RFID turnstile biometric synchronization
                      </span>
                    </label>
                  </div>
                )}

                {/* 5. FEES */}
                {activeTab === 'fees' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Invoice Payment Grace Period (Days)"
                        type="number"
                        value={settings.fees.gracePeriodDays}
                        onChange={(e) => setSettings({ ...settings, fees: { ...settings.fees, gracePeriodDays: Number(e.target.value) } })}
                      />
                      <Input
                        label="Late Fee Percentage Penalty (%)"
                        type="number"
                        value={settings.fees.lateFeeValue}
                        onChange={(e) => setSettings({ ...settings, fees: { ...settings.fees, lateFeeValue: Number(e.target.value) } })}
                      />
                    </div>
                    <div className="space-y-2 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.fees.enableOnlineGateways}
                          onChange={(e) => setSettings({ ...settings, fees: { ...settings.fees, enableOnlineGateways: e.target.checked } })}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span className="font-semibold text-slate-800">Accept Credit Card & Stripe Online Fee Payments</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.fees.allowPartialPayments}
                          onChange={(e) => setSettings({ ...settings, fees: { ...settings.fees, allowPartialPayments: e.target.checked } })}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span className="font-semibold text-slate-800">Allow Parent Installment & Partial Fee Deposits</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* 6. NOTIFICATIONS */}
                {activeTab === 'notifications' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="SMS Gateway Sender ID"
                        value={settings.notifications.smsGatewaySenderId}
                        onChange={(e) => setSettings({ ...settings, notifications: { ...settings.notifications, smsGatewaySenderId: e.target.value } })}
                      />
                    </div>
                    <div className="space-y-3 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.notifications.notifyParentsOnAbsent}
                          onChange={(e) => setSettings({ ...settings, notifications: { ...settings.notifications, notifyParentsOnAbsent: e.target.checked } })}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span className="font-semibold text-slate-800">Instantly trigger SMS + WhatsApp to parent when student is absent</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.notifications.notifyParentsOnFeeOverdue}
                          onChange={(e) => setSettings({ ...settings, notifications: { ...settings.notifications, notifyParentsOnFeeOverdue: e.target.checked } })}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span className="font-semibold text-slate-800">Send automated reminders 3 days before fee invoice due date</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* 7. COMMUNICATION */}
                {activeTab === 'communication' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Teacher Chat Office Hours Start"
                        type="time"
                        value={settings.communication.chatOfficeHoursStart}
                        onChange={(e) => setSettings({ ...settings, communication: { ...settings.communication, chatOfficeHoursStart: e.target.value } })}
                      />
                      <Input
                        label="Teacher Chat Office Hours End"
                        type="time"
                        value={settings.communication.chatOfficeHoursEnd}
                        onChange={(e) => setSettings({ ...settings, communication: { ...settings.communication, chatOfficeHoursEnd: e.target.value } })}
                      />
                    </div>
                  </div>
                )}

                {/* 8. SECURITY */}
                {activeTab === 'security' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Session Inactivity Timeout (Minutes)"
                        type="number"
                        value={settings.security.sessionTimeoutMinutes}
                        onChange={(e) => setSettings({ ...settings, security: { ...settings.security, sessionTimeoutMinutes: Number(e.target.value) } })}
                      />
                      <Input
                        label="Max Failed Login Attempts Before Lockout"
                        type="number"
                        value={settings.security.maxFailedLoginAttempts}
                        onChange={(e) => setSettings({ ...settings, security: { ...settings.security, maxFailedLoginAttempts: Number(e.target.value) } })}
                      />
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer pt-2">
                      <input
                        type="checkbox"
                        checked={settings.security.requireTwoFactorForStaff}
                        onChange={(e) => setSettings({ ...settings, security: { ...settings.security, requireTwoFactorForStaff: e.target.checked } })}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span className="font-semibold text-slate-800">Enforce mandatory Two-Factor Authentication (2FA) for all faculty & staff</span>
                    </label>
                  </div>
                )}

                {/* 9. PWA */}
                {activeTab === 'pwa' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Offline Cache Retention (Days)"
                        type="number"
                        value={settings.pwa.offlineCacheDataDays}
                        onChange={(e) => setSettings({ ...settings, pwa: { ...settings.pwa, offlineCacheDataDays: Number(e.target.value) } })}
                      />
                      <Input
                        label="Background Sync Interval (Seconds)"
                        type="number"
                        value={settings.pwa.autoSyncIntervalSeconds}
                        onChange={(e) => setSettings({ ...settings, pwa: { ...settings.pwa, autoSyncIntervalSeconds: Number(e.target.value) } })}
                      />
                    </div>
                  </div>
                )}

                {/* 10. MOBILE */}
                {activeTab === 'mobile' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.mobile.enableIosPush}
                          onChange={(e) => setSettings({ ...settings, mobile: { ...settings.mobile, enableIosPush: e.target.checked } })}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span className="font-semibold text-slate-800">Enable Apple APNs Push Notifications</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.mobile.enableBiometricMobileUnlock}
                          onChange={(e) => setSettings({ ...settings, mobile: { ...settings.mobile, enableBiometricMobileUnlock: e.target.checked } })}
                          className="w-4 h-4 text-emerald-600 rounded"
                        />
                        <span className="font-semibold text-slate-800">Support FaceID / Fingerprint Quick Unlock in mobile app</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* 11. AI */}
                {activeTab === 'ai' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Select
                        label="Gemini AI Underlying Model"
                        value={settings.ai.aiModel}
                        onChange={(e) => setSettings({ ...settings, ai: { ...settings.ai, aiModel: e.target.value as any } })}
                        options={[
                          { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Ultra-Fast & Cost Efficient)' },
                          { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Deep Pedagogical Reasoning)' },
                        ]}
                      />
                      <Select
                        label="AI Pedagogical Tutor Tone"
                        value={settings.ai.tutorTone}
                        onChange={(e) => setSettings({ ...settings, ai: { ...settings.ai, tutorTone: e.target.value as any } })}
                        options={[
                          { value: 'friendly_academic', label: 'Friendly & Encouraging Academic Coach' },
                          { value: 'formal_pedagogical', label: 'Formal Pedagogical Instructor' },
                          { value: 'socratic', label: 'Socratic Method (Guided Inquiries)' },
                        ]}
                      />
                    </div>
                  </div>
                )}

                {/* 12. INTEGRATIONS */}
                {activeTab === 'integrations' && (
                  <div className="space-y-4">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-800">Google Workspace for Education</p>
                          <p className="text-[11px] text-slate-500">SSO single sign-on, Google Classroom sync, and Drive storage</p>
                        </div>
                        <Badge variant="emerald" size="sm">CONNECTED</Badge>
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-800">Canvas LMS Integration</p>
                          <p className="text-[11px] text-slate-500">Course roster synchronization and gradebook export</p>
                        </div>
                        <Badge variant="blue" size="sm">SYNC ACTIVE</Badge>
                      </div>
                    </div>
                  </div>
                )}

                {/* Footer Save Action */}
                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <Button variant="primary" type="submit" leftIcon={<Save className="w-4 h-4" />}>
                    Save {TABS.find((t) => t.id === activeTab)?.label} Settings
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

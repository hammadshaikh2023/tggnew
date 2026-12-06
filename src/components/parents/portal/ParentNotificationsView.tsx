import React, { useState } from 'react';
import { Bell, Check, Smartphone, Mail, MessageSquare, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

export const ParentNotificationsView: React.FC = () => {
  const [preferences, setPreferences] = useState({
    attendanceInApp: true,
    attendancePush: true,
    attendanceEmail: false,
    attendanceSms: true,

    homeworkInApp: true,
    homeworkPush: true,
    homeworkEmail: true,
    homeworkSms: false,

    examResultsInApp: true,
    examResultsPush: true,
    examResultsEmail: true,
    examResultsSms: true,

    feeInvoicesInApp: true,
    feeInvoicesPush: true,
    feeInvoicesEmail: true,
    feeInvoicesSms: true,

    noticesInApp: true,
    noticesPush: true,
    noticesEmail: true,
    noticesSms: false,

    emergencyInApp: true,
    emergencyPush: true,
    emergencyEmail: true,
    emergencySms: true,
  });

  const [saved, setSaved] = useState(false);

  const toggle = (key: keyof typeof preferences) => {
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
    setSaved(false);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const channels = [
    {
      title: 'Daily Attendance & Gate Punctuality',
      desc: 'Immediate notifications on student check-in, tardiness, and unexcused absences.',
      keys: { inApp: 'attendanceInApp', push: 'attendancePush', email: 'attendanceEmail', sms: 'attendanceSms' },
    },
    {
      title: 'Homework & Assignment Deadlines',
      desc: 'Alerts when new assignments are assigned or nearing due dates.',
      keys: { inApp: 'homeworkInApp', push: 'homeworkPush', email: 'homeworkEmail', sms: 'homeworkSms' },
    },
    {
      title: 'Exam Results & Term Scorecards',
      desc: 'Instant notifications when verified assessment scorecards are published.',
      keys: { inApp: 'examResultsInApp', push: 'examResultsPush', email: 'examResultsEmail', sms: 'examResultsSms' },
    },
    {
      title: 'Fee Invoices & Tuition Receipts',
      desc: 'Payment reminders, invoice releases, and digital tax receipts.',
      keys: { inApp: 'feeInvoicesInApp', push: 'feeInvoicesPush', email: 'feeInvoicesEmail', sms: 'feeInvoicesSms' },
    },
    {
      title: 'Campus Bulletins & Circulars',
      desc: 'School-wide announcements, event invitations, and holiday schedules.',
      keys: { inApp: 'noticesInApp', push: 'noticesPush', email: 'noticesEmail', sms: 'noticesSms' },
    },
    {
      title: 'Campus Emergency Broadcasts',
      desc: 'High-priority safety and urgent weather alerts.',
      keys: { inApp: 'emergencyInApp', push: 'emergencyPush', email: 'emergencyEmail', sms: 'emergencySms' },
    },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-600" />
            Alert & Notification Channel Preferences
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Fine-tune delivery channels across In-App, Push Notifications, Email digests, and Carrier SMS.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleSave}
          leftIcon={saved ? <Check className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
        >
          {saved ? 'Preferences Saved!' : 'Save Preferences'}
        </Button>
      </div>

      {/* Preferences List */}
      <div className="space-y-4">
        {channels.map((ch, idx) => (
          <Card key={idx}>
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{ch.title}</h4>
                  <p className="text-xs text-slate-500">{ch.desc}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                {[
                  { name: 'In-App Feed', key: ch.keys.inApp, icon: Bell },
                  { name: 'Mobile Push', key: ch.keys.push, icon: Smartphone },
                  { name: 'Email Digest', key: ch.keys.email, icon: Mail },
                  { name: 'Direct SMS', key: ch.keys.sms, icon: MessageSquare },
                ].map((channel) => {
                  const isActive = (preferences as any)[channel.key];
                  const Icon = channel.icon;
                  return (
                    <button
                      key={channel.name}
                      type="button"
                      onClick={() => toggle(channel.key as any)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                        isActive
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-400 line-through'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <span className="text-xs">{channel.name}</span>
                      </div>
                      <span className="text-xs">{isActive ? '✓' : '✕'}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { BellRing, Send, Mail, MessageSquare, Smartphone, CheckCircle2, AlertTriangle, Users } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';
import { notificationService } from '../../../services/notification/notificationService';

export const NotificationCenterView: React.FC = () => {
  const [usages, setUsages] = useState(saasPlatformService.getNotificationUsage());
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [targetChannel, setTargetChannel] = useState<'in_app' | 'email' | 'whatsapp'>('in_app');
  const [isSent, setIsSent] = useState(false);

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle || !broadcastMessage) return;

    notificationService.send({
      title: broadcastTitle,
      message: broadcastMessage,
      channels: [targetChannel],
      priority: 'high',
      category: 'general',
    });

    setIsSent(true);
    setBroadcastTitle('');
    setBroadcastMessage('');
    setTimeout(() => setIsSent(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BellRing className="w-6 h-6 text-emerald-600" />
            Notification Gateways & Platform Dispatch
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Monitor SMS (Twilio), Email (AWS SES), WhatsApp Business API quotas and dispatch global system broadcasts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Broadcast Composer */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Global Broadcast Dispatcher</CardTitle>
            <CardDescription>Dispatch announcements to all active users or school admins</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBroadcast} className="space-y-4 text-xs">
              <Input
                label="Broadcast Subject / Title"
                required
                placeholder="e.g. Scheduled Infrastructure Maintenance Window"
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
              />
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Message Body</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Type broadcast message..."
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Target Primary Channel"
                  value={targetChannel}
                  onChange={(e) => setTargetChannel(e.target.value as any)}
                  options={[
                    { value: 'in_app', label: 'In-App Notification Stream' },
                    { value: 'email', label: 'Email Broadcast (AWS SES)' },
                    { value: 'whatsapp', label: 'WhatsApp Priority Broadcast' },
                  ]}
                />
                <Select
                  label="Recipient Audience"
                  value="all_admins"
                  onChange={() => {}}
                  options={[
                    { value: 'all_admins', label: 'All School Admins & Principals' },
                    { value: 'all_staff', label: 'All Platform Staff' },
                    { value: 'all_users', label: 'Global (All Schools & Parents)' },
                  ]}
                />
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button variant="primary" type="submit" leftIcon={<Send className="w-4 h-4" />}>
                  {isSent ? 'Dispatched Broadcast!' : 'Dispatch Broadcast'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Channel Health & Balances */}
        <Card>
          <CardHeader>
            <CardTitle>Gateway Quotas & Balances</CardTitle>
            <CardDescription>Real-time delivery provider statuses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5 text-slate-800">
                  <Mail className="w-4 h-4 text-blue-600" /> AWS SES Email Pool
                </span>
                <Badge variant="emerald" size="sm">99.8% Sent</Badge>
              </div>
              <p className="text-[11px] text-slate-500 font-mono">66,600 / 600,000 sent this month</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5 text-slate-800">
                  <Smartphone className="w-4 h-4 text-emerald-600" /> Twilio SMS Carrier
                </span>
                <Badge variant="emerald" size="sm">Operational</Badge>
              </div>
              <p className="text-[11px] text-slate-500 font-mono">13,140 / 120,000 sent this month</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5 text-slate-800">
                  <MessageSquare className="w-4 h-4 text-green-600" /> Meta WhatsApp API
                </span>
                <Badge variant="emerald" size="sm">Verified Tier</Badge>
              </div>
              <p className="text-[11px] text-slate-500 font-mono">15,500 / 60,000 sent this month</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Settings, Server, Mail, CreditCard, Cpu, Shield, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Badge } from '../../ui/Badge';

export const SystemSettingsView: React.FC = () => {
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState({
    cloudRegion: 'us-west-1 (California)',
    dbReplication: 'Synchronous Multi-AZ',
    stripeEnvironment: 'live',
    smtpHost: 'email-smtp.us-west-2.amazonaws.com',
    smtpPort: 587,
    backupRetentionDays: 90,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-600" />
          Global Platform & Cluster Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Database clustering, mail gateways, Stripe payments configuration, and automated retention policies
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-600" />
                Cloud Region & High Availability
              </CardTitle>
              <CardDescription>Primary relational cluster and read-replica regions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <Select
                label="Primary Cluster Cloud Region"
                value={settings.cloudRegion}
                onChange={(e) => setSettings({ ...settings, cloudRegion: e.target.value })}
                options={[
                  { value: 'us-west-1 (California)', label: 'us-west-1 (California, USA)' },
                  { value: 'us-east-1 (Virginia)', label: 'us-east-1 (Virginia, USA)' },
                  { value: 'eu-west-1 (Ireland)', label: 'eu-west-1 (Dublin, Ireland)' },
                ]}
              />
              <Select
                label="Database Replication Mode"
                value={settings.dbReplication}
                onChange={(e) => setSettings({ ...settings, dbReplication: e.target.value })}
                options={[
                  { value: 'Synchronous Multi-AZ', label: 'Synchronous Multi-AZ (Zero Data Loss)' },
                  { value: 'Asynchronous Cross-Region', label: 'Asynchronous Cross-Region' },
                ]}
              />
              <Input
                label="Backup Retention Period (Days)"
                type="number"
                value={settings.backupRetentionDays}
                onChange={(e) => setSettings({ ...settings, backupRetentionDays: Number(e.target.value) })}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                Payment Processing (Stripe Connect)
              </CardTitle>
              <CardDescription>Subscription billing and automated fee collection credentials</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <Select
                label="Stripe Processing Environment"
                value={settings.stripeEnvironment}
                onChange={(e) => setSettings({ ...settings, stripeEnvironment: e.target.value })}
                options={[
                  { value: 'live', label: 'Stripe Production (Live Mode)' },
                  { value: 'test', label: 'Stripe Sandbox (Test Mode)' },
                ]}
              />
              <Input
                label="Stripe Public Publishable Key"
                value="pk_live_51M08291028340192830192"
                readOnly
                disabled
              />
              <Input
                label="AWS SES SMTP Host"
                value={settings.smtpHost}
                onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })}
              />
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end">
          <Button variant="primary" type="submit">
            {saved ? 'Saved Cluster Settings!' : 'Save System Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
};

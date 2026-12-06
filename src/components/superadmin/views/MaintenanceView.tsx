import React, { useState } from 'react';
import { Wrench, AlertTriangle, Power, CheckCircle2, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';

export const MaintenanceView: React.FC = () => {
  const [config, setConfig] = useState(saasPlatformService.getMaintenance());
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saasPlatformService.updateMaintenance(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleToggle = () => {
    const updated = { ...config, isEnabled: !config.isEnabled };
    setConfig(updated);
    saasPlatformService.updateMaintenance(updated);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Wrench className="w-6 h-6 text-emerald-600" />
          Cluster Maintenance & Outage Windows
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Activate cluster-wide maintenance mode, display customer notices, and manage IP whitelist bypasses
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Maintenance Mode Controls</CardTitle>
            <CardDescription>When active, all non-Super Admin traffic is routed to the maintenance splash page</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl flex items-center justify-between border transition-all"
                style={{
                  backgroundColor: config.isEnabled ? '#fef2f2' : '#f0fdf4',
                  borderColor: config.isEnabled ? '#fecaca' : '#bbf7d0',
                }}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl text-white ${config.isEnabled ? 'bg-rose-600' : 'bg-emerald-600'}`}>
                    <Power className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900">
                      Maintenance Mode is currently {config.isEnabled ? 'ACTIVE' : 'OFF'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {config.isEnabled
                        ? 'All school portals are displaying the maintenance notice.'
                        : 'All tenant school portals are live and accepting user logins.'}
                    </p>
                  </div>
                </div>

                <Button
                  variant={config.isEnabled ? 'danger' : 'primary'}
                  type="button"
                  onClick={handleToggle}
                >
                  {config.isEnabled ? 'Deactivate Maintenance' : 'Activate Maintenance'}
                </Button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Maintenance Banner Title</label>
                <Input
                  value={config.title}
                  onChange={(e) => setConfig({ ...config, title: e.target.value })}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer Notice Message</label>
                <textarea
                  rows={3}
                  value={config.message}
                  onChange={(e) => setConfig({ ...config, message: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Estimated Completion Time"
                  value={config.estimatedEndTime || ''}
                  onChange={(e) => setConfig({ ...config, estimatedEndTime: e.target.value })}
                  placeholder="e.g. Sunday 04:00 AM UTC"
                />
                <Input
                  label="Allowed IP Whitelist (Bypass)"
                  value={config.allowedIps.join(', ')}
                  onChange={(e) => setConfig({ ...config, allowedIps: e.target.value.split(',').map((s) => s.trim()) })}
                  placeholder="e.g. 192.168.1.1, 10.0.0.1"
                />
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <Button variant="primary" type="submit">
                  {saved ? 'Saved Configuration!' : 'Save Maintenance Notice'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Maintenance Guidelines</CardTitle>
            <CardDescription>Best practices for zero unexpected downtime</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <p className="font-bold text-slate-800">1. Publish Broadcast Announcement</p>
              <p className="text-[11px] text-slate-500">
                Notify all school principals at least 48 hours prior to database maintenance windows.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <p className="font-bold text-slate-800">2. Trigger Database Snapshot</p>
              <p className="text-[11px] text-slate-500">
                Always trigger a manual snapshot before executing DDL schema changes.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <p className="font-bold text-slate-800">3. Verify PWA Offline Sync</p>
              <p className="text-[11px] text-slate-500">
                Teacher attendance rolls logged offline during maintenance will auto-sync upon reconnection.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

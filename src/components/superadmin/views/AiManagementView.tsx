import React, { useState } from 'react';
import { Cpu, Sparkles, Sliders, CheckCircle2, Zap, BarChart2, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';

export const AiManagementView: React.FC = () => {
  const [settings, setSettings] = useState(saasPlatformService.getAiSettings());
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saasPlatformService.updateAiSettings(settings);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Cpu className="w-6 h-6 text-purple-600" />
            Gemini AI Infrastructure & Allocation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Control Gemini model tiers, token rate limits, prompt caching, and per-school AI quotas
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Global AI Model Parameters</CardTitle>
            <CardDescription>Default engine settings for all lesson planning and grading assistants</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Primary Generation Model"
                  value={settings.globalModel}
                  onChange={(e) => setSettings({ ...settings, globalModel: e.target.value })}
                  options={[
                    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Fast & Scalable)' },
                    { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Advanced Reasoning)' },
                  ]}
                />
                <Input
                  label="Monthly Quota Pool (Tokens)"
                  type="number"
                  value={settings.monthlyQuotaCap}
                  onChange={(e) => setSettings({ ...settings, monthlyQuotaCap: Number(e.target.value) })}
                />
                <Input
                  label="Max Output Tokens"
                  type="number"
                  value={settings.maxOutputTokens}
                  onChange={(e) => setSettings({ ...settings, maxOutputTokens: Number(e.target.value) })}
                />
                <Input
                  label="Temperature (Creativity vs Determinism: 0.0 - 1.0)"
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={settings.temperature}
                  onChange={(e) => setSettings({ ...settings, temperature: Number(e.target.value) })}
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="aiGlobalCheck"
                    checked={settings.isAiEnabledGlobally}
                    onChange={(e) => setSettings({ ...settings, isAiEnabledGlobally: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <label htmlFor="aiGlobalCheck" className="text-xs font-semibold text-slate-800">
                    Enable Gemini AI features for Entitled Tiers (Premium & Enterprise)
                  </label>
                </div>
                <Button variant="primary" type="submit">
                  {isSaved ? 'Saved Settings!' : 'Save AI Parameters'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Token Quota Consumption</CardTitle>
            <CardDescription>Monthly usage breakdown by tenant</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200 text-purple-950 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold">Total Pool Consumption</span>
                <span className="font-mono font-bold">13.4%</span>
              </div>
              <div className="w-full bg-purple-200 rounded-full h-2">
                <div className="bg-purple-600 h-2 rounded-full" style={{ width: '13.4%' }} />
              </div>
              <p className="text-[11px] text-purple-800">
                1,342,800 / 10,000,000 monthly tokens consumed.
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-slate-700 uppercase text-[11px]">Top Consuming Schools</p>
              <div className="space-y-2">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-slate-900">The Great Garden</p>
                    <p className="text-[10px] text-slate-500">840,000 tokens</p>
                  </div>
                  <Badge variant="purple" size="sm">16.8% of Cap</Badge>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center">
                  <div>
                    <p className="font-bold text-slate-900">Oakwood International</p>
                    <p className="text-[10px] text-slate-500">412,000 tokens</p>
                  </div>
                  <Badge variant="blue" size="sm">41.2% of Cap</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { ToggleLeft, ToggleRight, Check, X, Shield, Sparkles, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { schoolService } from '../../../services/saas/schoolService';

export const FeatureControlView: React.FC = () => {
  const [globalFlags, setGlobalFlags] = useState({
    geminiAiAssistant: true,
    pwaOfflineMode: true,
    biometricSync: true,
    gpsBusTracking: true,
    whatsappNotifications: true,
    multiCurrency: true,
    auditTrailImmutability: true,
    twoFactorEnforcement: false,
  });

  const toggleFlag = (key: keyof typeof globalFlags) => {
    setGlobalFlags((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
          <ToggleLeft className="w-6 h-6 text-emerald-600" />
          System Modules & Feature Flags
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Global feature kill-switches and platform-wide experimental capabilities
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Global Core Feature Flags</CardTitle>
            <CardDescription>Instantly disable or enable modules across the entire SaaS cluster</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            {[
              { key: 'geminiAiAssistant', label: 'Gemini AI Assistant Engine', desc: 'AI Lesson Planning, quiz generation, automated homework marking' },
              { key: 'pwaOfflineMode', label: 'PWA Offline Sync Service', desc: 'Service worker caching and IndexedDB offline attendance queue' },
              { key: 'biometricSync', label: 'Biometric Turnstile Ingestion', desc: 'Live IoT terminal event stream listener' },
              { key: 'gpsBusTracking', label: 'GPS Fleet Tracking Geofencing', desc: 'Live vehicle telemetry and parent arrival alerts' },
              { key: 'whatsappNotifications', label: 'WhatsApp Business API Gateway', desc: 'Automated student fee notices and emergency dispatches' },
              { key: 'twoFactorEnforcement', label: 'Mandatory 2FA for All Staff', desc: 'Forces OTP verification for teachers, accountants and admins' },
            ].map((f) => {
              const enabled = globalFlags[f.key as keyof typeof globalFlags];
              return (
                <div key={f.key} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="space-y-0.5 max-w-[80%]">
                    <p className="font-bold text-slate-900">{f.label}</p>
                    <p className="text-[11px] text-slate-500">{f.desc}</p>
                  </div>
                  <button
                    onClick={() => toggleFlag(f.key as keyof typeof globalFlags)}
                    className={`p-2 rounded-xl transition-all cursor-pointer ${
                      enabled ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {enabled ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                  </button>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security & Compliance Controls</CardTitle>
            <CardDescription>Strict data residency, immutable logs, and zero-trust perimeter</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span>Zero-Trust Tenant Isolation Active</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                Tenant isolation is enforced server-side. Request-supplied <code className="bg-emerald-100 px-1 py-0.5 rounded">organization_id</code> and <code className="bg-emerald-100 px-1 py-0.5 rounded">campus_id</code> are validated against cryptographically signed session tokens.
              </p>
            </div>

            <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-200 text-purple-950 space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>Append-Only Immutable Audit Trail</span>
              </div>
              <p className="text-[11px] text-purple-800 leading-relaxed">
                All financial fee changes, student marks edits, grade overrides, and Super Admin impersonation events are stored in immutable write-only logs.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

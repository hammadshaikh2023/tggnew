import React, { useState } from 'react';
import {
  Settings,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Bell,
  Smartphone,
  Mail,
  Save,
  Globe,
  Lock,
} from 'lucide-react';
import { CommunicationSettings } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { communicationSettingsService } from '../../../services/communication/communicationSettingsService';

interface CommunicationSettingsTabProps {
  session: UserSession;
}

export const CommunicationSettingsTab: React.FC<CommunicationSettingsTabProps> = ({ session }) => {
  const [settings, setSettings] = useState<CommunicationSettings>(
    communicationSettingsService.getSettings(session.organizationId)
  );
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    communicationSettingsService.updateSettings(session.organizationId, settings, session);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const canEdit = session.role === 'school_admin' || session.role === 'principal';

  return (
    <div className="space-y-6 max-w-4xl">
      {isSaved && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Institutional communication policies and channel gateways successfully updated.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Channel Gateways */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm">
            <Smartphone className="w-4 h-4 text-blue-600" />
            <span>Multi-Channel Provider Gateways</span>
          </div>
          <p className="text-xs text-slate-500">
            Control which physical channels are enabled for institutional outbound dispatch.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <label className="p-4 rounded-xl border border-slate-200 flex items-start space-x-3 cursor-pointer hover:bg-slate-50 transition-colors">
              <input
                type="checkbox"
                checked={settings.enableEmailChannel}
                onChange={(e) => setSettings({ ...settings, enableEmailChannel: e.target.checked })}
                disabled={!canEdit}
                className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-900 block">Email Gateway (SMTP)</span>
                <span className="text-slate-500 text-[11px]">Parent digests, official circular PDFs</span>
              </div>
            </label>

            <label className="p-4 rounded-xl border border-slate-200 flex items-start space-x-3 cursor-pointer hover:bg-slate-50 transition-colors">
              <input
                type="checkbox"
                checked={settings.enableSmsChannel}
                onChange={(e) => setSettings({ ...settings, enableSmsChannel: e.target.checked })}
                disabled={!canEdit}
                className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-900 block">SMS Gateway (GSM/Twilio)</span>
                <span className="text-slate-500 text-[11px]">Emergency alerts & urgent closures</span>
              </div>
            </label>

            <label className="p-4 rounded-xl border border-slate-200 flex items-start space-x-3 cursor-pointer hover:bg-slate-50 transition-colors">
              <input
                type="checkbox"
                checked={settings.enableWhatsAppChannel}
                onChange={(e) => setSettings({ ...settings, enableWhatsAppChannel: e.target.checked })}
                disabled={!canEdit}
                className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
              />
              <div className="text-xs">
                <span className="font-bold text-slate-900 block">WhatsApp Business API</span>
                <span className="text-slate-500 text-[11px]">Interactive parent receipts</span>
              </div>
            </label>
          </div>
        </div>

        {/* Governance & Approvals */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            <span>Governance & Dual-Authorization Policies</span>
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireApprovalForSchoolWide}
                onChange={(e) =>
                  setSettings({ ...settings, requireApprovalForSchoolWide: e.target.checked })
                }
                disabled={!canEdit}
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-800">
                  Require Directorate Approval for School-Wide Broadcasts
                </span>
                <p className="text-[11px] text-slate-500">
                  Faculty announcements exceeding {settings.minimumAudienceForApproval} recipients require admin sign-off.
                </p>
              </div>
            </label>

            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireDualApprovalForEmergency}
                onChange={(e) =>
                  setSettings({ ...settings, requireDualApprovalForEmergency: e.target.checked })
                }
                disabled={!canEdit}
                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-800">
                  Enforce Principal Authorization on Emergency Siren Broadcasts
                </span>
                <p className="text-[11px] text-slate-500">
                  Emergency broadcasts cannot be issued without verified administrative session credentials.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Rate Limiting & Retention */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm">
            <Lock className="w-4 h-4 text-amber-600" />
            <span>Rate Limiting & Data Retention Controls</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Broadcast Hourly Cap (Max mass alerts/hour)
              </label>
              <input
                type="number"
                value={settings.broadcastHourlyCap}
                onChange={(e) =>
                  setSettings({ ...settings, broadcastHourlyCap: parseInt(e.target.value) || 10 })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Direct Message Retention Period (Days)
              </label>
              <input
                type="number"
                value={settings.retentionDaysDirectMessages}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    retentionDaysDirectMessages: parseInt(e.target.value) || 365,
                  })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Save button */}
        {canEdit && (
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center space-x-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save Institutional Communication Settings</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

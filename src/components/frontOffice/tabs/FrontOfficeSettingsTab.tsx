import React, { useState } from 'react';
import {
  Settings,
  Shield,
  Clock,
  Save,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Building,
} from 'lucide-react';
import { FrontOfficeSettings, AccessZone } from '../../../types/frontOffice';
import { frontOfficeSettingsService } from '../../../services/frontOffice/frontOfficeSettingsService';
import { UserSession } from '../../../types/auth';

interface FrontOfficeSettingsTabProps {
  session: UserSession;
}

export const FrontOfficeSettingsTab: React.FC<FrontOfficeSettingsTabProps> = ({ session }) => {
  const organizationId = session.organizationId;
  const initialSettings = frontOfficeSettingsService.getSettings(organizationId);

  const [settings, setSettings] = useState<FrontOfficeSettings>(initialSettings);
  const [zones, setZones] = useState<AccessZone[]>(() =>
    frontOfficeSettingsService.getAccessZones(organizationId, session.campusId)
  );

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [newZoneCode, setNewZoneCode] = useState('');
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneSecurity, setNewZoneSecurity] = useState<
    'PUBLIC' | 'ESCORT_REQUIRED' | 'STAFF_ONLY' | 'RESTRICTED'
  >('ESCORT_REQUIRED');

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = frontOfficeSettingsService.updateSettings(settings, session);
    setSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleAddZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneCode.trim() || !newZoneName.trim()) return;

    const created = frontOfficeSettingsService.createAccessZone(
      {
        organizationId,
        campusId: session.campusId || 'campus_tgg_main',
        code: newZoneCode.toUpperCase().trim(),
        name: newZoneName.trim(),
        description: 'Designated campus access zone',
        securityLevel: newZoneSecurity,
        isControlled: newZoneSecurity !== 'PUBLIC',
      },
      session
    );

    setZones([...zones, created]);
    setNewZoneCode('');
    setNewZoneName('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-slate-900">Front Office Policies & Access Zones</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure security clearance guidelines, badge validity windows, and campus zoning
        </p>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Front office security parameters successfully updated.
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-100">
          <Shield className="w-4 h-4 text-emerald-600" />
          Perimeter Security & Pass Rules
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Badge Validity (Hours)
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={settings.defaultBadgeExpiryHours}
              onChange={(e) =>
                setSettings({ ...settings, defaultBadgeExpiryHours: parseInt(e.target.value) || 8 })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              Auto-expires pass if not checked out at gate
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Early Release Cutoff Time
            </label>
            <input
              type="time"
              value={settings.earlyReleaseCutoffTime}
              onChange={(e) => setSettings({ ...settings, earlyReleaseCutoffTime: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">
              Latest allowable departure prior to normal dismissal
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Max Visitors Per Host / Day
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.maxDailyVisitorsPerHost}
              onChange={(e) =>
                setSettings({ ...settings, maxDailyVisitorsPerHost: parseInt(e.target.value) || 10 })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>
        </div>

        {/* Security Policy Toggles */}
        <div className="space-y-3 pt-2">
          <label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100/80 transition-colors">
            <input
              type="checkbox"
              checked={settings.requireIdVerificationForContractors}
              onChange={(e) =>
                setSettings({ ...settings, requireIdVerificationForContractors: e.target.checked })
              }
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Strict Government ID Verification for Contractors & Vendors
              </span>
              <span className="text-[11px] text-slate-500">
                Security guards must inspect and record photo ID reference prior to issuing facility badges
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100/80 transition-colors">
            <input
              type="checkbox"
              checked={settings.requireHostApprovalForOfficialGuests}
              onChange={(e) =>
                setSettings({ ...settings, requireHostApprovalForOfficialGuests: e.target.checked })
              }
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Require Host Staff Approval for Board & Official Guests
              </span>
              <span className="text-[11px] text-slate-500">
                Sends approval prompt to host employee calendar prior to appointment confirmation
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100/80 transition-colors">
            <input
              type="checkbox"
              checked={settings.enableAutomaticHostNotifications}
              onChange={(e) =>
                setSettings({ ...settings, enableAutomaticHostNotifications: e.target.checked })
              }
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Automated Host Notification on Visitor Check-In
              </span>
              <span className="text-[11px] text-slate-500">
                Dispatches notification stream event to host employee when visitor crosses the gate
              </span>
            </div>
          </label>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-sm"
          >
            <Save className="w-4 h-4" />
            Save Institutional Settings
          </button>
        </div>
      </form>

      {/* Access Zones Manager */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-slate-100">
          <Building className="w-4 h-4 text-indigo-600" />
          Campus Access Zones ({zones.length})
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {zones.map((zone) => (
            <div key={zone.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-xs text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                  {zone.code}
                </span>
                <span className="text-[10px] font-bold text-slate-500 uppercase">
                  {zone.securityLevel}
                </span>
              </div>
              <div className="font-bold text-sm text-slate-900">{zone.name}</div>
              <p className="text-xs text-slate-500">{zone.description}</p>
            </div>
          ))}
        </div>

        {/* Add New Zone Form */}
        <form onSubmit={handleAddZone} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
            Add New Security Zone
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newZoneCode}
              onChange={(e) => setNewZoneCode(e.target.value)}
              placeholder="Code (e.g. ZONE-DORM)"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <input
              type="text"
              required
              value={newZoneName}
              onChange={(e) => setNewZoneName(e.target.value)}
              placeholder="Zone Name (e.g. Student Dormitory)"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <select
              value={newZoneSecurity}
              onChange={(e) => setNewZoneSecurity(e.target.value as any)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="PUBLIC">Public</option>
              <option value="ESCORT_REQUIRED">Escort Required</option>
              <option value="STAFF_ONLY">Staff Only</option>
              <option value="RESTRICTED">Restricted</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Access Zone
          </button>
        </form>
      </div>
    </div>
  );
};

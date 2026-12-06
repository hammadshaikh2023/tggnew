import React, { useState } from 'react';
import { Settings, Save, CheckCircle2, ShieldAlert } from 'lucide-react';
import { operationsAnalyticsService } from '../../../services/operations/operationsAnalyticsService';
import { SchoolOperationsSettings } from '../../../types/assetInventory';

export const AssetSettingsView: React.FC = () => {
  const [settings, setSettings] = useState<SchoolOperationsSettings>(
    operationsAnalyticsService.getSettings()
  );
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    operationsAnalyticsService.updateSettings(settings);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs max-w-3xl space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            School Operations, Asset & Inventory Settings
          </h2>
          <p className="text-xs text-slate-500">
            Configure numbering conventions, negative stock protection, and audit thresholds
          </p>
        </div>

        {savedSuccess && (
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Settings Saved
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* Numbering Conventions */}
        <div className="space-y-3">
          <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-500">
            Identifier & Sequence Formats
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Asset Number Prefix</label>
              <input
                type="text"
                value={settings.assetNumberPrefix}
                onChange={(e) => setSettings({ ...settings, assetNumberPrefix: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2.5 font-mono focus:ring-2 focus:ring-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Example: TGG-AST-2026-000101</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Asset Tag Prefix</label>
              <input
                type="text"
                value={settings.assetTagPrefix}
                onChange={(e) => setSettings({ ...settings, assetTagPrefix: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2.5 font-mono focus:ring-2 focus:ring-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Example: AST-000101</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Inventory Code Prefix</label>
              <input
                type="text"
                value={settings.inventoryCodePrefix}
                onChange={(e) => setSettings({ ...settings, inventoryCodePrefix: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2.5 font-mono focus:ring-2 focus:ring-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Example: TGG-INV-000101</span>
            </div>
          </div>
        </div>

        {/* Audit & Warranty Policies */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-500">
            Audit Windows & Compliance
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Warranty Expiry Alert Window (Days)
              </label>
              <input
                type="number"
                min="7"
                max="180"
                value={settings.defaultWarrantyAlertDays}
                onChange={(e) =>
                  setSettings({ ...settings, defaultWarrantyAlertDays: parseInt(e.target.value, 10) })
                }
                className="w-full rounded-xl border border-slate-200 p-2.5 focus:ring-2 focus:ring-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Triggers warning alert before warranty expires
              </span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Verification Frequency (Months)
              </label>
              <input
                type="number"
                min="1"
                max="24"
                value={settings.defaultVerificationFrequencyMonths}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    defaultVerificationFrequencyMonths: parseInt(e.target.value, 10),
                  })
                }
                className="w-full rounded-xl border border-slate-200 p-2.5 focus:ring-2 focus:ring-slate-900"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Flags asset if uninspected beyond this window
              </span>
            </div>
          </div>
        </div>

        {/* Inventory Guardrails */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-500">
            Safety Guardrails & Permissions
          </h3>
          <div className="space-y-3">
            <label className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allowNegativeStockGlobal}
                onChange={(e) =>
                  setSettings({ ...settings, allowNegativeStockGlobal: e.target.checked })
                }
                className="mt-0.5 rounded-md border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <div>
                <span className="font-semibold text-slate-800 block">
                  Allow Negative Stock Quantities Globally
                </span>
                <span className="text-[11px] text-slate-500">
                  Default disabled. If enabled, stock issues can exceed on-hand balance into negative figures.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.strictSerialEnforcement}
                onChange={(e) =>
                  setSettings({ ...settings, strictSerialEnforcement: e.target.checked })
                }
                className="mt-0.5 rounded-md border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <div>
                <span className="font-semibold text-slate-800 block">
                  Strict Serial Number Uniqueness Enforcement
                </span>
                <span className="text-[11px] text-slate-500">
                  Prevents registering duplicate serial numbers on classes with serialRequired = true.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireTransferApproval}
                onChange={(e) =>
                  setSettings({ ...settings, requireTransferApproval: e.target.checked })
                }
                className="mt-0.5 rounded-md border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <div>
                <span className="font-semibold text-slate-800 block">
                  Require Administrative Approval for Inter-Campus Transfers
                </span>
                <span className="text-[11px] text-slate-500">
                  Asset transfers remain in REQUESTED status until approved by campus lead.
                </span>
              </div>
            </label>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 bg-slate-900 text-white rounded-xl font-semibold hover:bg-slate-800 shadow-xs transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4 text-emerald-400" />
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
};

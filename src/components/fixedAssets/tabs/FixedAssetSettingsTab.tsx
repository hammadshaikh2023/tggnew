import React, { useState } from 'react';
import {
  Settings,
  Layers,
  BookOpen,
  DollarSign,
  Shield,
  Save,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { fixedAssetSettingsService } from '../../../services/fixedAssetAccounting/fixedAssetSettingsService';
import { UserSession } from '../../../types/auth';

interface FixedAssetSettingsTabProps {
  session: UserSession;
  onSuccess: () => void;
}

export const FixedAssetSettingsTab: React.FC<FixedAssetSettingsTabProps> = ({
  session,
  onSuccess,
}) => {
  const books = fixedAssetSettingsService.getBooks(session.organizationId);
  const assetClasses = fixedAssetSettingsService.getAssetClasses(session.organizationId);
  const policy = fixedAssetSettingsService.getPolicy(session.organizationId);

  const [thresholdDollars, setThresholdDollars] = useState(policy.minimumCapitalizationThresholdMinor / 100);
  const [requireSupervisor, setRequireSupervisor] = useState(policy.requireSupervisorApprovalForCapitalization);
  const [requireDualDisposal, setRequireDualDisposal] = useState(policy.requireDualApprovalForDisposal);
  const [lockOpenPeriods, setLockOpenPeriods] = useState(policy.lockDepreciationToOpenFiscalPeriods);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSavePolicy = () => {
    fixedAssetSettingsService.updatePolicy({
      minimumCapitalizationThresholdMinor: Math.round(thresholdDollars * 100),
      requireSupervisorApprovalForCapitalization: requireSupervisor,
      requireDualApprovalForDisposal: requireDualDisposal,
      lockDepreciationToOpenFiscalPeriods: lockOpenPeriods,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
    onSuccess();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-white">Fixed Asset Accounting Master Settings</h2>
        <p className="text-xs text-slate-400">
          Configure capital asset classes, depreciation books, capitalization thresholds and General Ledger mappings
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Policy configurations updated successfully.</span>
        </div>
      )}

      {/* Organizational Policies Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Capitalization & Depreciation Policies</h3>
            <p className="text-xs text-slate-400">
              Institutional threshold limits and internal financial controls
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Minimum Institutional Capitalization Threshold ($)
            </label>
            <input
              type="number"
              value={thresholdDollars}
              onChange={(e) => setThresholdDollars(parseFloat(e.target.value || '0'))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-emerald-500"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              Assets purchased under this amount are automatically flagged for direct operational expensing.
            </span>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={requireSupervisor}
                onChange={(e) => setRequireSupervisor(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-emerald-600 focus:ring-0"
              />
              <span>Require Finance Director approval for all asset capitalizations</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={requireDualDisposal}
                onChange={(e) => setRequireDualDisposal(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-emerald-600 focus:ring-0"
              />
              <span>Require dual-authorization for asset sales and derecognitions</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={lockOpenPeriods}
                onChange={(e) => setLockOpenPeriods(e.target.checked)}
                className="rounded bg-slate-950 border-slate-800 text-emerald-600 focus:ring-0"
              />
              <span>Lock depreciation calculations exclusively to open fiscal accounting periods</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={handleSavePolicy}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            Save Policy Configurations
          </button>
        </div>
      </div>

      {/* Capital Asset Classes Configuration */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Configured Capital Asset Classes</h3>
              <p className="text-xs text-slate-400">Default useful life, salvage value percentage, and GL accounts</p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 overflow-hidden bg-slate-950/60 text-xs">
          {assetClasses.map((cls) => (
            <div key={cls.id} className="p-4 hover:bg-slate-900/50 transition-colors space-y-2">
              <div className="flex items-start justify-between flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{cls.name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                      {cls.code}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">{cls.description}</span>
                </div>
                <div className="text-right text-xs">
                  <span className="text-emerald-400 font-mono font-bold">
                    Threshold: ${(cls.capitalizationThresholdMinor / 100).toLocaleString()}
                  </span>
                  <span className="text-slate-500 block text-[11px]">
                    Useful Life: {cls.defaultUsefulLifeMonths} mo ({cls.defaultUsefulLifeMonths / 12} yrs) • Salvage: {cls.defaultResidualValuePercent}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] font-mono bg-slate-900/40 p-2.5 rounded-lg border border-slate-850">
                <div className="text-slate-300">
                  <span className="text-slate-500 block font-sans">Asset GL Account:</span>
                  {cls.assetAccountId}
                </div>
                <div className="text-amber-400">
                  <span className="text-slate-500 block font-sans">Accumulated Depreciation Account:</span>
                  {cls.accumulatedDepreciationAccountId}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Depreciation Books Configuration */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Configured Depreciation Books</h3>
            <p className="text-xs text-slate-400">Statutory financial reporting, tax depreciation, and management budget books</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {books.map((b) => (
            <div key={b.id} className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{b.name}</span>
                {b.isPrimary && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                    Primary
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">{b.description}</p>
              <div className="pt-2 border-t border-slate-850 space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-400">
                  <span>Method:</span>
                  <span className="text-slate-200 font-medium">{b.defaultMethod}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Frequency:</span>
                  <span className="text-slate-200 font-medium">{b.defaultFrequency}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Convention:</span>
                  <span className="text-slate-200 font-medium">{b.defaultConvention}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

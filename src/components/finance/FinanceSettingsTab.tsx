/**
 * The Great Garden School OS - Phase 12A
 * Finance & Currency Settings Tab
 * Configures Multi-Currency Defaults, Discount Stacking Policies,
 * Late Fee Rules, and Dual-Approval Controls.
 */

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Globe,
  DollarSign,
  Percent,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Save,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { FinanceSettings, DiscountStackingPolicy } from '../../types/finance';
import { financeSettingsService } from '../../services/finance/financeSettingsService';
import { UserSession } from '../../types/auth';

interface FinanceSettingsTabProps {
  session?: UserSession | null;
}

export const FinanceSettingsTab: React.FC<FinanceSettingsTabProps> = ({ session }) => {
  const [settings, setSettings] = useState<FinanceSettings>(financeSettingsService.getSettings());
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states
  const [baseCurrency, setBaseCurrency] = useState(settings.baseCurrency || settings.defaultCurrency || 'AED');
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol || 'AED');
  const [roundingMode, setRoundingMode] = useState(settings.roundingMode);
  const [stackingPolicy, setStackingPolicy] = useState<DiscountStackingPolicy>(
    settings.discountStackingPolicy
  );
  const [maxDiscountPercentage, setMaxDiscountPercentage] = useState(
    (settings.maxTotalDiscountPercentage ?? 50).toString()
  );
  const [lateFeeGraceDays, setLateFeeGraceDays] = useState((settings.lateFeeGracePeriodDays ?? 7).toString());
  const [lateFeeDailyRateMinor, setLateFeeDailyRateMinor] = useState(
    ((settings.lateFeeDailyRateMinor ?? 1000) / 100).toString()
  );
  const [requireDualApprovalWaivers, setRequireDualApprovalWaivers] = useState(
    settings.requireDualApprovalForWaivers ?? true
  );
  const [waiverApprovalThreshold, setWaiverApprovalThreshold] = useState(
    ((settings.waiverApprovalThresholdMinor ?? 100000) / 100).toString()
  );
  const [requireDualApprovalScholarships, setRequireDualApprovalScholarships] = useState(
    settings.requireDualApprovalForScholarships ?? true
  );

  useEffect(() => {
    const unsub = financeSettingsService.subscribe(() => {
      setSettings(financeSettingsService.getSettings());
    });
    return unsub;
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(false);

    financeSettingsService.updateSettings(
      {
        baseCurrency,
        currencySymbol,
        roundingMode,
        discountStackingPolicy: stackingPolicy,
        maxTotalDiscountPercentage: parseFloat(maxDiscountPercentage) || 50,
        lateFeeGracePeriodDays: parseInt(lateFeeGraceDays, 10) || 7,
        lateFeeDailyRateMinor: Math.round((parseFloat(lateFeeDailyRateMinor) || 10) * 100),
        requireDualApprovalForWaivers: requireDualApprovalWaivers,
        waiverApprovalThresholdMinor: Math.round((parseFloat(waiverApprovalThreshold) || 1000) * 100),
        requireDualApprovalForScholarships: requireDualApprovalScholarships,
      },
      session
    );

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 w-full max-w-6xl">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Institutional Finance Settings</h3>
            <Badge variant="blue" size="sm">
              Multi-Currency & Stacking Rules
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Global school ledger currency, minor unit precision rules, discount capping, and compliance policies.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" size="sm" leftIcon={<Save className="w-4 h-4" />}>
            Save Finance Settings
          </Button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>Finance configuration successfully updated and recorded in central audit trail.</span>
        </div>
      )}

      {/* Currency & Minor Units Configuration */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Globe className="w-5 h-5 text-emerald-700" />
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Currency & Precision Standards</h4>
            <p className="text-[11px] text-slate-500">
              Deterministic calculations guarantee 0% floating point rounding drift.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Base School Currency *</label>
            <select
              value={baseCurrency}
              onChange={(e) => {
                const val = e.target.value;
                setBaseCurrency(val);
                if (val === 'AED') setCurrencySymbol('AED');
                else if (val === 'PKR') setCurrencySymbol('Rs');
                else if (val === 'USD') setCurrencySymbol('$');
                else if (val === 'GBP') setCurrencySymbol('£');
                else if (val === 'SAR') setCurrencySymbol('SAR');
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white font-mono"
            >
              <option value="AED">AED — United Arab Emirates Dirham</option>
              <option value="PKR">PKR — Pakistani Rupee</option>
              <option value="USD">USD — United States Dollar</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="EUR">EUR — Euro</option>
              <option value="SAR">SAR — Saudi Riyal</option>
              <option value="QAR">QAR — Qatari Riyal</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Display Symbol</label>
            <input
              type="text"
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Arithmetic Minor Units</label>
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 font-mono">
              2 Decimals (1 {baseCurrency} = 100 minor units)
            </div>
          </div>
        </div>
      </div>

      {/* Discount Stacking & Ceiling Policy */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Percent className="w-5 h-5 text-emerald-700" />
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Discount Stacking & Concession Ceilings</h4>
            <p className="text-[11px] text-slate-500">
              Rules governing simultaneous Sibling Concessions, Scholarships, and Discretionary Waivers.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Stacking Methodology</label>
            <select
              value={stackingPolicy}
              onChange={(e) => setStackingPolicy(e.target.value as DiscountStackingPolicy)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="stack_additive">
                Additive Stacking (Sum discounts up to maximum ceiling)
              </option>
              <option value="best_only">
                Best-Only Policy (Apply only the single largest discount)
              </option>
              <option value="stack_compound">
                Compounded Stacking (Apply subsequent discounts sequentially)
              </option>
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Maximum Total Concession Ceiling (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={maxDiscountPercentage}
              onChange={(e) => setMaxDiscountPercentage(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Aggregated concessions will not exceed this percentage of total tuition.
            </span>
          </div>
        </div>
      </div>

      {/* Late Fee Rules */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Clock className="w-5 h-5 text-emerald-700" />
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Default Late Fee Policy</h4>
            <p className="text-[11px] text-slate-500">
              Automated grace period and daily overdue surcharge rules.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Grace Period (Calendar Days)
            </label>
            <input
              type="number"
              value={lateFeeGraceDays}
              onChange={(e) => setLateFeeGraceDays(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Days after due date before overdue fines begin accumulating.
            </span>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Daily Late Surcharge ({baseCurrency})
            </label>
            <input
              type="number"
              step="0.01"
              value={lateFeeDailyRateMinor}
              onChange={(e) => setLateFeeDailyRateMinor(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* Compliance & Dual-Approval Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700" />
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Dual-Approval Financial Controls</h4>
            <p className="text-[11px] text-slate-500">
              Multi-signature governance for high-value fee concessions.
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={requireDualApprovalWaivers}
              onChange={(e) => setRequireDualApprovalWaivers(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-slate-800 font-medium">
              Require dual authorization (Accountant + Principal) for fee waivers exceeding threshold
            </span>
          </label>

          {requireDualApprovalWaivers && (
            <div className="pl-6 w-64">
              <label className="block text-slate-600 font-medium mb-1">
                Threshold Amount ({baseCurrency})
              </label>
              <input
                type="number"
                value={waiverApprovalThreshold}
                onChange={(e) => setWaiverApprovalThreshold(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
              />
            </div>
          )}

          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={requireDualApprovalScholarships}
              onChange={(e) => setRequireDualApprovalScholarships(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-slate-800 font-medium">
              Require Board Committee sign-off on 100% full-tuition scholarship awards
            </span>
          </label>
        </div>
      </div>
    </form>
  );
};

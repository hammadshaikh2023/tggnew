import React, { useState } from 'react';
import { Settings, Save, ShieldCheck, DollarSign, Sliders, CheckCircle2 } from 'lucide-react';
import { ProcurementSettings } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { procurementSettingsService } from '../../../services/procurement/procurementSettingsService';
import { MoneyUtil } from '../../../utils/money';

interface ProcurementSettingsViewProps {
  session?: UserSession | null;
}

export const ProcurementSettingsView: React.FC<ProcurementSettingsViewProps> = ({ session }) => {
  const currentSettings = procurementSettingsService.getSettings();
  const [settings, setSettings] = useState<ProcurementSettings>(currentSettings);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = procurementSettingsService.updateSettings(settings, session);
      setSettings(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Error updating settings');
    }
  };

  return (
    <div className="space-y-4 max-w-6xl">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Procurement Institutional Policies & Thresholds</h2>
            <p className="text-xs text-slate-500">
              Configure numbering prefixes, multi-tier approval limits, segregation of duties, and receiving tolerances.
            </p>
          </div>
        </div>

        {savedSuccess && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Policy Saved
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4 text-xs">
        {/* Section 1: Numbering Sequences */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100">
            1. Immutable Numbering Prefixes
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-slate-500 block mb-1">Vendor Prefix</label>
              <input
                type="text"
                value={settings.vendorNumberPrefix}
                onChange={(e) => setSettings({ ...settings, vendorNumberPrefix: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-slate-500 block mb-1">Requisition Prefix</label>
              <input
                type="text"
                value={settings.requisitionNumberPrefix}
                onChange={(e) => setSettings({ ...settings, requisitionNumberPrefix: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-slate-500 block mb-1">RFQ Prefix</label>
              <input
                type="text"
                value={settings.rfqNumberPrefix}
                onChange={(e) => setSettings({ ...settings, rfqNumberPrefix: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-slate-500 block mb-1">Purchase Order Prefix</label>
              <input
                type="text"
                value={settings.poNumberPrefix}
                onChange={(e) => setSettings({ ...settings, poNumberPrefix: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-slate-500 block mb-1">Goods Receipt Prefix</label>
              <input
                type="text"
                value={settings.goodsReceiptNumberPrefix}
                onChange={(e) => setSettings({ ...settings, goodsReceiptNumberPrefix: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-slate-500 block mb-1">Return-to-Vendor Prefix</label>
              <input
                type="text"
                value={settings.returnNumberPrefix}
                onChange={(e) => setSettings({ ...settings, returnNumberPrefix: e.target.value })}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Approval Thresholds */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100">
            2. Multi-Tier Approval Thresholds (USD)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-slate-500 block mb-1">Single Approval Ceiling</label>
              <input
                type="number"
                value={MoneyUtil.toMajorUnits(settings.approvalThresholdSingleApproval)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    approvalThresholdSingleApproval: MoneyUtil.toMinorUnits(parseFloat(e.target.value) || 0),
                  })
                }
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-bold"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Up to this amount: single dept approval</span>
            </div>

            <div>
              <label className="text-slate-500 block mb-1">Dept Head + Procurement Ceiling</label>
              <input
                type="number"
                value={MoneyUtil.toMajorUnits(settings.approvalThresholdDepartmentHead)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    approvalThresholdDepartmentHead: MoneyUtil.toMinorUnits(parseFloat(e.target.value) || 0),
                  })
                }
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-bold"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Requires Procurement Director review</span>
            </div>

            <div>
              <label className="text-slate-500 block mb-1">Executive Board Threshold</label>
              <input
                type="number"
                value={MoneyUtil.toMajorUnits(settings.approvalThresholdExecutiveBoard)}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    approvalThresholdExecutiveBoard: MoneyUtil.toMinorUnits(parseFloat(e.target.value) || 0),
                  })
                }
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-bold"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Above this amount: Principal/Board signoff</span>
            </div>
          </div>
        </div>

        {/* Section 3: Governance Policies */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100">
            3. Governance & Control Rules
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
              <div>
                <span className="font-bold text-slate-900 block">Enforce Segregation of Duties</span>
                <span className="text-slate-500 text-[11px]">
                  Prohibits Requester = Approver = Receiver. System flags conflicts on authorization attempts.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.enforceSegregationOfDuties}
                onChange={(e) => setSettings({ ...settings, enforceSegregationOfDuties: e.target.checked })}
                className="w-4 h-4 text-indigo-600 rounded"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
              <div>
                <span className="font-bold text-slate-900 block">Require Budget Reference on Requisition</span>
                <span className="text-slate-500 text-[11px]">
                  Ensures all departmental procurement requests tie to an authorized budget code.
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.requireBudgetReferenceForRequisition}
                onChange={(e) => setSettings({ ...settings, requireBudgetReferenceForRequisition: e.target.checked })}
                className="w-4 h-4 text-indigo-600 rounded"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
              <div>
                <span className="font-bold text-slate-900 block">Vendor Expiry Warning Window (Days)</span>
                <span className="text-slate-500 text-[11px]">
                  Alert procurement team before supplier VAT certificate, trade license or insurance expires.
                </span>
              </div>
              <input
                type="number"
                min="7"
                max="90"
                value={settings.vendorExpiryWarningDays}
                onChange={(e) => setSettings({ ...settings, vendorExpiryWarningDays: parseInt(e.target.value, 10) || 30 })}
                className="w-20 p-1.5 border border-slate-200 rounded-lg text-right font-bold text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs flex items-center gap-1.5 text-xs"
          >
            <Save className="w-4 h-4" /> Save Procurement Settings
          </button>
        </div>
      </form>
    </div>
  );
};

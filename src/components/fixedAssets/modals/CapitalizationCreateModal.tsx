import React, { useState } from 'react';
import {
  X,
  DollarSign,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Building,
  Layers,
  Calendar,
} from 'lucide-react';
import { CapitalizedCostComponent, DepreciationMethod } from '../../../types/fixedAssetAccounting';
import { capitalizationService } from '../../../services/fixedAssetAccounting/capitalizationService';
import { SEED_CAPITAL_ASSET_CLASSES } from '../../../db/fixedAssetAccountingSeeds';
import { SEED_SCHOOL_ASSETS } from '../../../db/assetInventorySeeds';
import { UserSession } from '../../../types/auth';

interface CapitalizationCreateModalProps {
  session: UserSession;
  onClose: () => void;
  onSuccess: () => void;
}

export const CapitalizationCreateModal: React.FC<CapitalizationCreateModalProps> = ({
  session,
  onClose,
  onSuccess,
}) => {
  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState(SEED_CAPITAL_ASSET_CLASSES[0].id);
  const [sourceType, setSourceType] = useState<'PROCUREMENT_PO' | 'GOODS_RECEIPT' | 'DIRECT_ACQUISITION' | 'CIP_PROJECT'>('PROCUREMENT_PO');
  const [sourceReference, setSourceReference] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [proposedInServiceDate, setProposedInServiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [usefulLifeMonths, setUsefulLifeMonths] = useState(36);
  const [depreciationMethod, setDepreciationMethod] = useState<DepreciationMethod>('STRAIGHT_LINE');
  const [assetAccountId, setAssetAccountId] = useState(SEED_CAPITAL_ASSET_CLASSES[0].assetAccountId);
  const [clearingAccountId, setClearingAccountId] = useState('2110 - Accounts Payable Clearing');
  const [residualValuePercent, setResidualValuePercent] = useState(5);

  const [components, setComponents] = useState<Omit<CapitalizedCostComponent, 'id'>[]>([
    {
      name: 'Invoice Base Purchase Cost',
      amountMinor: 150000,
      sourceType: 'PURCHASE_ORDER',
      sourceReference: 'PO-2026-001',
      isCapitalized: true,
      date: new Date().toISOString().split('T')[0],
    },
  ]);

  const [error, setError] = useState<string | null>(null);

  const totalAmountMinor = components.reduce((sum, c) => (c.isCapitalized ? sum + c.amountMinor : sum), 0);
  const baseCostMinor = components[0]?.amountMinor || 0;
  const additionalCostMinor = Math.max(0, totalAmountMinor - baseCostMinor);
  const residualValueMinor = Math.round(totalAmountMinor * (residualValuePercent / 100));

  const thresholdCheck = capitalizationService.checkThreshold(selectedClassId, totalAmountMinor);

  const handleAssetSelect = (assetId: string) => {
    setSelectedAssetId(assetId);
    const asset = SEED_SCHOOL_ASSETS.find((a) => a.id === assetId);
    if (asset) {
      setSourceReference(asset.acquisitionReference || '');
      const costMinor = Math.round((asset.purchaseValueReference || 1000) * 100);
      setComponents([
        {
          name: `${asset.name} Purchase Cost`,
          amountMinor: costMinor,
          sourceType: 'PURCHASE_ORDER',
          sourceReference: asset.acquisitionReference || 'PO-2026-REF',
          isCapitalized: true,
          date: asset.acquisitionDate || new Date().toISOString().split('T')[0],
        },
      ]);
    }
  };

  const handleClassChange = (classId: string) => {
    setSelectedClassId(classId);
    const cls = SEED_CAPITAL_ASSET_CLASSES.find((c) => c.id === classId);
    if (cls) {
      setUsefulLifeMonths(cls.defaultUsefulLifeMonths);
      setDepreciationMethod(cls.defaultDepreciationMethod);
      setAssetAccountId(cls.assetAccountId);
      setResidualValuePercent(cls.defaultResidualValuePercent);
    }
  };

  const addComponent = () => {
    setComponents([
      ...components,
      {
        name: 'Freight, Rigging or Installation',
        amountMinor: 10000,
        sourceType: 'SUPPLIER_INVOICE',
        sourceReference: '',
        isCapitalized: true,
        date: new Date().toISOString().split('T')[0],
      },
    ]);
  };

  const removeComponent = (idx: number) => {
    if (components.length <= 1) return;
    setComponents(components.filter((_, i) => i !== idx));
  };

  const handleSubmit = (autoCapitalize: boolean) => {
    setError(null);
    const selectedAsset = SEED_SCHOOL_ASSETS.find((a) => a.id === selectedAssetId);
    const assetNumber = selectedAsset?.assetNumber || `TGG-AST-2026-${String(Math.floor(100000 + Math.random() * 900000))}`;
    const assetName = selectedAsset?.name || 'Capitalized Fixed Asset';
    const assetClass = SEED_CAPITAL_ASSET_CLASSES.find((c) => c.id === selectedClassId);

    const costComponentsWithIds: CapitalizedCostComponent[] = components.map((c, i) => ({
      ...c,
      id: `cmp_${Date.now()}_${i}`,
    }));

    const newRecord = capitalizationService.createRecord({
      organizationId: session.organizationId,
      campusId: session.currentCampusId || 'campus_tgg_main',
      campusName: 'Main Campus',
      assetId: selectedAssetId || `ast_dir_${Date.now()}`,
      assetNumber,
      assetName,
      assetClassId: selectedClassId,
      assetClassName: assetClass?.name || 'IT & Computing Hardware',
      sourceType,
      sourceReference: sourceReference || 'CAPEX-2026-DIRECT',
      vendorId: 'vnd_01',
      vendorName: vendorName || 'Direct Vendor',
      acquisitionCostMinor: baseCostMinor,
      additionalCapitalizedCostMinor: additionalCostMinor,
      totalCapitalizedAmountMinor: totalAmountMinor,
      residualValueMinor,
      proposedInServiceDate,
      usefulLifeMonths,
      depreciationMethod,
      depreciationBookId: 'book_statutory',
      costComponents: costComponentsWithIds,
      assetAccountId,
      clearingAccountId,
      status: autoCapitalize ? 'DRAFT' : 'SUBMITTED',
      submittedBy: session.fullName,
      submittedAt: new Date().toISOString(),
    });

    if (autoCapitalize) {
      const capResult = capitalizationService.approveAndCapitalize(
        newRecord.id,
        session.fullName,
        'Directly capitalized upon creation by finance officer'
      );
      if (!capResult.success) {
        setError(capResult.error || 'Failed to capitalize');
        return;
      }
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Create Asset Capitalization Profile</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Phase 18D: Connect operational assets to the Fixed Asset General Ledger sub-ledger
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Asset Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Link Operational School Asset (Phase 18A)
              </label>
              <select
                value={selectedAssetId}
                onChange={(e) => handleAssetSelect(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">Select registered physical asset...</option>
                {SEED_SCHOOL_ASSETS.map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.assetNumber} — {asset.name} (${asset.purchaseValueReference?.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Capital Asset Class</label>
              <select
                value={selectedClassId}
                onChange={(e) => handleClassChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {SEED_CAPITAL_ASSET_CLASSES.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} (Min ${cls.capitalizationThresholdMinor / 100})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Threshold alert */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
              thresholdCheck.isAbove
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {thresholdCheck.isAbove ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>
                Total Capitalized Amount: <strong className="text-white">${(totalAmountMinor / 100).toFixed(2)}</strong>
                {' '}(Policy Threshold: ${(thresholdCheck.thresholdMinor / 100).toFixed(2)})
              </span>
            </div>
            <span className="font-semibold uppercase text-[10px] tracking-wider px-2 py-0.5 rounded bg-black/20">
              {thresholdCheck.isAbove ? 'Meets Threshold' : 'Below Standard Threshold'}
            </span>
          </div>

          {/* Cost Components Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">
                Cost Components (Purchase price + Freight + Rigging + Direct Site Prep)
              </label>
              <button
                type="button"
                onClick={addComponent}
                className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Component
              </button>
            </div>

            <div className="space-y-2">
              {components.map((comp, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800"
                >
                  <input
                    type="text"
                    placeholder="Description (e.g. Base Price, Freight)"
                    value={comp.name}
                    onChange={(e) => {
                      const updated = [...components];
                      updated[idx].name = e.target.value;
                      setComponents(updated);
                    }}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <div className="w-32 flex items-center bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5">
                    <span className="text-xs text-slate-500 mr-1">$</span>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={(comp.amountMinor / 100).toFixed(2)}
                      onChange={(e) => {
                        const updated = [...components];
                        updated[idx].amountMinor = Math.round(parseFloat(e.target.value || '0') * 100);
                        setComponents(updated);
                      }}
                      className="w-full bg-transparent text-xs text-white font-mono focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Ref (PO/Inv)"
                    value={comp.sourceReference}
                    onChange={(e) => {
                      const updated = [...components];
                      updated[idx].sourceReference = e.target.value;
                      setComponents(updated);
                    }}
                    className="w-28 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white"
                  />
                  {components.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeComponent(idx)}
                      className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Depreciation Parameters & GL Accounts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Useful Life (Months)</label>
              <input
                type="number"
                value={usefulLifeMonths}
                onChange={(e) => setUsefulLifeMonths(parseInt(e.target.value || '12', 10))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Depreciation Method</label>
              <select
                value={depreciationMethod}
                onChange={(e) => setDepreciationMethod(e.target.value as DepreciationMethod)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              >
                <option value="STRAIGHT_LINE">Straight-Line Method</option>
                <option value="DECLINING_BALANCE">Double Declining Balance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Residual Value %</label>
              <input
                type="number"
                value={residualValuePercent}
                onChange={(e) => setResidualValuePercent(parseFloat(e.target.value || '0'))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Asset GL Account (Debit)</label>
              <input
                type="text"
                value={assetAccountId}
                onChange={(e) => setAssetAccountId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Clearing GL Account (Credit)</label>
              <input
                type="text"
                value={clearingAccountId}
                onChange={(e) => setClearingAccountId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-colors"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-colors"
            >
              Submit for Review
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-emerald-600/20"
            >
              Approve & Post to GL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  DollarSign,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Building,
  CheckCircle2,
} from 'lucide-react';
import { FixedAssetAccountingProfile, DisposalType } from '../../../types/fixedAssetAccounting';
import { assetDisposalService } from '../../../services/fixedAssetAccounting/assetDisposalService';
import { fixedAssetProfileService } from '../../../services/fixedAssetAccounting/fixedAssetProfileService';
import { UserSession } from '../../../types/auth';

interface AssetDisposalModalProps {
  session: UserSession;
  initialProfile?: FixedAssetAccountingProfile | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AssetDisposalModal: React.FC<AssetDisposalModalProps> = ({
  session,
  initialProfile,
  onClose,
  onSuccess,
}) => {
  const [selectedProfileId, setSelectedProfileId] = useState(initialProfile?.id || '');
  const [disposalType, setDisposalType] = useState<DisposalType>('SALE');
  const [disposalDate, setDisposalDate] = useState(new Date().toISOString().split('T')[0]);
  const [grossProceeds, setGrossProceeds] = useState<number>(0);
  const [sellingCosts, setSellingCosts] = useState<number>(0);
  const [buyerName, setBuyerName] = useState('');
  const [settlementRef, setSettlementRef] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const activeProfiles = fixedAssetProfileService
    .getProfiles(session.organizationId)
    .filter((p) => p.accountingStatus === 'IN_SERVICE' || p.accountingStatus === 'IMPAIRED');

  const selectedProfile =
    (selectedProfileId ? fixedAssetProfileService.getProfileById(selectedProfileId) : null) || initialProfile;

  const grossMinor = Math.round(grossProceeds * 100);
  const costsMinor = Math.round(sellingCosts * 100);

  const metrics = selectedProfile
    ? assetDisposalService.calculateDisposalMetrics(selectedProfile.id, grossMinor, costsMinor)
    : null;

  const handleSubmit = (autoPost: boolean) => {
    setError(null);
    if (!selectedProfile) {
      setError('Please select an active fixed asset to dispose.');
      return;
    }
    if (!reason.trim()) {
      setError('Please provide a reason or justification for this disposal.');
      return;
    }

    if (!metrics) {
      setError('Unable to calculate disposal metrics');
      return;
    }

    const disposal = assetDisposalService.createDisposal({
      organizationId: session.organizationId,
      campusId: selectedProfile.campusId,
      campusName: selectedProfile.campusName,
      assetId: selectedProfile.assetId,
      assetNumber: selectedProfile.assetNumber,
      assetName: selectedProfile.assetName,
      disposalType,
      disposalDate,
      reason,
      authorizedBy: session.fullName,
      originalCapitalizedCostMinor: metrics.originalCapitalizedCostMinor,
      accumulatedDepreciationMinor: metrics.accumulatedDepreciationMinor,
      impairmentToDateMinor: metrics.impairmentToDateMinor,
      netBookValueMinor: metrics.netBookValueMinor,
      grossProceedsMinor: metrics.grossProceedsMinor,
      sellingOrRemovalCostsMinor: metrics.sellingCostsMinor,
      netProceedsMinor: metrics.netProceedsMinor,
      gainLossAmountMinor: metrics.gainLossAmountMinor,
      isGain: metrics.isGain,
      buyerOrRecipientName: buyerName || undefined,
      settlementReference: settlementRef || undefined,
      status: autoPost ? 'DRAFT' : 'SUBMITTED',
    });

    if (autoPost) {
      const postResult = assetDisposalService.approveAndPostDisposal(
        disposal.id,
        session.fullName,
        'Authorized asset derecognition and balanced disposal journal posting'
      );
      if (!postResult.success) {
        setError(postResult.error || 'Failed to post disposal to General Ledger');
        return;
      }
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Record Asset Disposal & Retirement</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Derecognize net book value and compute gain/loss for GL posting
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

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Asset Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Select Asset to Dispose</label>
            <select
              value={selectedProfile?.id || ''}
              onChange={(e) => setSelectedProfileId(e.target.value)}
              disabled={!!initialProfile}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
            >
              <option value="">Select active fixed asset...</option>
              {activeProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.assetNumber} — {p.assetName} (NBV: ${(p.netBookValueMinor / 100).toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Disposal Type</label>
              <select
                value={disposalType}
                onChange={(e) => setDisposalType(e.target.value as DisposalType)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
              >
                <option value="SALE">Sale to External Party</option>
                <option value="WRITE_OFF">Write-Off (Catastrophic Loss/Damage)</option>
                <option value="SCRAP">Scrap / Material Recycling</option>
                <option value="DONATION">Charitable Donation</option>
                <option value="TRADE_IN">Trade-In for Replacement Asset</option>
                <option value="OTHER">Other Retirement</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Disposal Date</label>
              <input
                type="date"
                value={disposalDate}
                onChange={(e) => setDisposalDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Gross Proceeds ($)</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={grossProceeds || ''}
                onChange={(e) => setGrossProceeds(parseFloat(e.target.value || '0'))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Selling / Removal Costs ($)</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={sellingCosts || ''}
                onChange={(e) => setSellingCosts(parseFloat(e.target.value || '0'))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono"
              />
            </div>
          </div>

          {/* Live Financial Gain/Loss Preview Banner */}
          {metrics && (
            <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Financial Impact & Gain/Loss Calculation
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">Original Cost</span>
                  <span className="text-white font-mono font-medium">
                    ${(metrics.originalCapitalizedCostMinor / 100).toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Acc. Depreciation</span>
                  <span className="text-amber-400 font-mono font-medium">
                    ${(metrics.accumulatedDepreciationMinor / 100).toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Net Book Value</span>
                  <span className="text-white font-mono font-medium">
                    ${(metrics.netBookValueMinor / 100).toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Net Proceeds</span>
                  <span className="text-blue-400 font-mono font-medium">
                    ${(metrics.netProceedsMinor / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              <div
                className={`p-3 rounded-lg flex items-center justify-between border ${
                  metrics.isGain
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/20 text-red-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  {metrics.isGain ? (
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-400" />
                  )}
                  <span className="text-xs font-semibold">
                    {metrics.isGain ? 'Recognized Gain on Disposal:' : 'Recognized Loss on Disposal:'}
                  </span>
                </div>
                <span className="text-sm font-mono font-bold">
                  {metrics.isGain ? '+' : '-'}${Math.abs(metrics.gainLossAmountMinor / 100).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Buyer / Salvage Recipient</label>
              <input
                type="text"
                placeholder="e.g. GreenTech IT Recyclers"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Settlement / Receipt Ref</label>
              <input
                type="text"
                placeholder="e.g. WIRE-88192 or SCRAP-TICKET"
                value={settlementRef}
                onChange={(e) => setSettlementRef(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Disposal Justification & Reason</label>
            <textarea
              rows={2}
              placeholder="State the condition or business reason for retiring this asset..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
            />
          </div>
        </div>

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
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-red-600/20"
            >
              Approve & Post Disposal to GL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

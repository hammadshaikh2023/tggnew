import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  DollarSign,
  TrendingDown,
  Building,
} from 'lucide-react';
import { FixedAssetAccountingProfile } from '../../../types/fixedAssetAccounting';
import { assetAdjustmentService } from '../../../services/fixedAssetAccounting/assetAdjustmentService';
import { UserSession } from '../../../types/auth';

interface ImpairmentReviewModalProps {
  session: UserSession;
  profile: FixedAssetAccountingProfile;
  onClose: () => void;
  onSuccess: () => void;
}

export const ImpairmentReviewModal: React.FC<ImpairmentReviewModalProps> = ({
  session,
  profile,
  onClose,
  onSuccess,
}) => {
  const carryingAmountMinor = profile.netBookValueMinor;
  const carryingDollars = carryingAmountMinor / 100;
  const [recoverableAmountDollars, setRecoverableAmountDollars] = useState(
    Math.round(carryingDollars * 0.7)
  );
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recoverableAmountMinor = Math.round(recoverableAmountDollars * 100);
  const impairmentLossMinor = Math.max(0, carryingAmountMinor - recoverableAmountMinor);

  const handlePostImpairment = () => {
    setError(null);
    if (!reason.trim()) {
      setError('Please provide a documented justification for the impairment review.');
      return;
    }

    if (impairmentLossMinor <= 0) {
      setError('Recoverable amount must be less than current net book value to recognize an impairment loss.');
      return;
    }

    const res = assetAdjustmentService.recordImpairment(
      {
        organizationId: session.organizationId,
        campusId: profile.campusId,
        campusName: profile.campusName,
        assetId: profile.assetId,
        assetNumber: profile.assetNumber,
        assetName: profile.assetName,
        reviewDate: new Date().toISOString().split('T')[0],
        reason,
        carryingAmountMinor,
        recoverableAmountMinor,
        reviewerEmployeeId: session.id,
        reviewerName: session.fullName,
      },
      session.fullName
    );

    if (!res.success) {
      setError(res.error || 'Failed to record impairment');
      return;
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-8">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Record Asset Impairment Review</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Recognize carrying amount reduction and post GL loss journal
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

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Current Net Book Value (Carrying Amount):</span>
              <span className="font-mono text-sm font-bold text-white">${carryingDollars.toFixed(2)}</span>
            </div>
            <div className="text-[11px] text-slate-500">
              Asset: {profile.assetName} ({profile.assetNumber})
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Estimated Recoverable Amount ($)
            </label>
            <input
              type="number"
              step="0.01"
              value={recoverableAmountDollars}
              onChange={(e) => setRecoverableAmountDollars(parseFloat(e.target.value || '0'))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-amber-500"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              Higher of Fair Value less costs to sell, or Value in Use.
            </span>
          </div>

          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-between text-xs">
            <span className="text-red-300 font-medium">Calculated Impairment Loss:</span>
            <span className="text-sm font-mono font-bold text-red-400">
              ${(impairmentLossMinor / 100).toFixed(2)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Impairment Indicator / Cause of Damage
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Severe electrical surge in Physics lab damaged optic lens, water leakage from roof..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
            />
          </div>

          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <span className="font-semibold text-slate-300 block">General Ledger Journal Generation</span>
            <div>DR 6810 - Asset Impairment Loss Expense: ${(impairmentLossMinor / 100).toFixed(2)}</div>
            <div>CR 1589 - Accumulated Impairment Allowance: ${(impairmentLossMinor / 100).toFixed(2)}</div>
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
          <button
            type="button"
            disabled={impairmentLossMinor <= 0}
            onClick={handlePostImpairment}
            className="px-5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-amber-600/20"
          >
            Post Impairment to GL
          </button>
        </div>
      </div>
    </div>
  );
};

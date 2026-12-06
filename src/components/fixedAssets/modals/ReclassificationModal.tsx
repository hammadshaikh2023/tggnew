import React, { useState } from 'react';
import {
  X,
  Layers,
  ArrowRight,
  AlertTriangle,
  Building,
} from 'lucide-react';
import { FixedAssetAccountingProfile } from '../../../types/fixedAssetAccounting';
import { assetAdjustmentService } from '../../../services/fixedAssetAccounting/assetAdjustmentService';
import { SEED_CAPITAL_ASSET_CLASSES } from '../../../db/fixedAssetAccountingSeeds';
import { UserSession } from '../../../types/auth';

interface ReclassificationModalProps {
  session: UserSession;
  profile: FixedAssetAccountingProfile;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReclassificationModal: React.FC<ReclassificationModalProps> = ({
  session,
  profile,
  onClose,
  onSuccess,
}) => {
  const otherClasses = SEED_CAPITAL_ASSET_CLASSES.filter((c) => c.id !== profile.assetClassId);
  const [newClassId, setNewClassId] = useState(otherClasses[0]?.id || '');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedNewClass = SEED_CAPITAL_ASSET_CLASSES.find((c) => c.id === newClassId);

  const handleReclassify = () => {
    setError(null);
    if (!reason.trim()) {
      setError('Please provide a reason for reclassification.');
      return;
    }
    if (!selectedNewClass) {
      setError('Please select a target asset class.');
      return;
    }

    const res = assetAdjustmentService.createReclassification(
      {
        organizationId: session.organizationId,
        campusId: profile.campusId,
        campusName: profile.campusName,
        assetId: profile.assetId,
        assetNumber: profile.assetNumber,
        assetName: profile.assetName,
        previousAssetClassId: profile.assetClassId,
        previousAssetClassName: profile.assetClassName,
        newAssetClassId: selectedNewClass.id,
        newAssetClassName: selectedNewClass.name,
        previousAssetAccountId: profile.assetAccountId,
        newAssetAccountId: selectedNewClass.assetAccountId,
        effectiveDate: new Date().toISOString().split('T')[0],
        reason,
        carryingValueMinor: profile.netBookValueMinor,
        accumulatedDepreciationMinor: profile.accumulatedDepreciationMinor,
        status: 'POSTED',
        submittedBy: session.fullName,
      },
      session.fullName
    );

    if (!res.success) {
      setError(res.error || 'Failed to reclassify asset');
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
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Reclassify Asset & GL Account</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Transfer historical cost and accumulated depreciation to another asset class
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

          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1 text-xs">
            <span className="text-slate-500 block">Asset Target</span>
            <span className="text-sm font-bold text-white block">
              {profile.assetName} ({profile.assetNumber})
            </span>
            <span className="text-slate-400 block text-[11px]">
              Current Class: <strong>{profile.assetClassName}</strong> ({profile.assetAccountId})
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Select New Asset Class</label>
            <select
              value={newClassId}
              onChange={(e) => setNewClassId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              {otherClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.assetAccountId})
                </option>
              ))}
            </select>
          </div>

          {selectedNewClass && (
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs space-y-2">
              <span className="text-slate-400 block font-semibold">Automatic Transfer Journal Entries</span>
              <div className="space-y-1 font-mono text-[11px]">
                <div className="text-emerald-400">
                  DR {selectedNewClass.assetAccountId.split(' ')[0]} ${(profile.totalCapitalizedCostMinor / 100).toFixed(2)}
                </div>
                <div className="text-amber-400">
                  CR {profile.assetAccountId.split(' ')[0]} ${(profile.totalCapitalizedCostMinor / 100).toFixed(2)}
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Reason for Reclassification</label>
            <textarea
              rows={3}
              placeholder="State why this asset is being moved to another category..."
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
          <button
            type="button"
            onClick={handleReclassify}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-blue-600/20"
          >
            Confirm Reclassification
          </button>
        </div>
      </div>
    </div>
  );
};

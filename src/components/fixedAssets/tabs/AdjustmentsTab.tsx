import React, { useState } from 'react';
import {
  Layers,
  AlertTriangle,
  RotateCcw,
  Search,
  Filter,
  DollarSign,
  TrendingDown,
  Building,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { assetAdjustmentService } from '../../../services/fixedAssetAccounting/assetAdjustmentService';
import { UserSession } from '../../../types/auth';

interface AdjustmentsTabProps {
  session: UserSession;
  selectedCampusId: string;
  onOpenReclassifyModal: () => void;
  onOpenImpairmentModal: () => void;
  onSuccess: () => void;
}

export const AdjustmentsTab: React.FC<AdjustmentsTabProps> = ({
  session,
  selectedCampusId,
  onOpenReclassifyModal,
  onOpenImpairmentModal,
  onSuccess,
}) => {
  const [subTab, setSubTab] = useState<'reclassifications' | 'impairments'>('reclassifications');

  const reclassifications = assetAdjustmentService.getReclassifications(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  const impairments = assetAdjustmentService.getImpairments(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId
  );

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Adjustments, Impairments & Reclassifications</h2>
          <p className="text-xs text-slate-400">
            Accounting reclassifications, catastrophic damage impairments, and useful life recalibrations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenReclassifyModal}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-lg shadow-blue-600/20 flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            + Reclassify Asset
          </button>
          <button
            onClick={onOpenImpairmentModal}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-lg shadow-amber-600/20 flex items-center gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            + Record Impairment Review
          </button>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-900 rounded-t-2xl px-4">
        <button
          onClick={() => setSubTab('reclassifications')}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            subTab === 'reclassifications'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          Asset Reclassifications ({reclassifications.length})
        </button>
        <button
          onClick={() => setSubTab('impairments')}
          className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            subTab === 'impairments'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          Impairment Reviews ({impairments.length})
        </button>
      </div>

      {/* Reclassifications Sub Tab */}
      {subTab === 'reclassifications' && (
        <div className="space-y-4">
          {reclassifications.length === 0 ? (
            <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
              No asset reclassifications logged.
            </div>
          ) : (
            reclassifications.map((rec) => (
              <div
                key={rec.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-3"
              >
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {rec.reclassificationNumber}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                        {rec.assetNumber}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        {rec.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1">{rec.assetName}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Transferred from <strong>{rec.previousAssetClassName}</strong> ({rec.previousAssetAccountId}) to{' '}
                      <strong className="text-emerald-400">{rec.newAssetClassName}</strong> ({rec.newAssetAccountId})
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-400 block">Carrying Value Transferred</span>
                    <span className="text-lg font-bold font-mono text-white">
                      ${(rec.carryingValueMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                    {rec.journalEntryNumber && (
                      <span className="text-[11px] font-mono text-emerald-400 block mt-0.5">
                        GL Journal: {rec.journalEntryNumber} ✓
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-850 text-xs text-slate-300">
                  <span className="text-slate-500 block text-[11px] mb-0.5">Reason:</span>
                  {rec.reason}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Impairments Sub Tab */}
      {subTab === 'impairments' && (
        <div className="space-y-4">
          {impairments.length === 0 ? (
            <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
              No asset impairment reviews recorded.
            </div>
          ) : (
            impairments.map((imp) => (
              <div
                key={imp.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-3"
              >
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {imp.reviewNumber}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                        {imp.assetNumber}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        {imp.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1">{imp.assetName}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Review Date: {imp.reviewDate} • Reviewer: {imp.reviewerName}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-400 block">Recognized Impairment Loss</span>
                    <span className="text-lg font-bold font-mono text-red-400">
                      -${(imp.impairmentLossMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      Carrying: ${(imp.carryingAmountMinor / 100).toFixed(2)} → Recoverable: ${(imp.recoverableAmountMinor / 100).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-850 text-xs text-slate-300">
                  <span className="text-slate-500 block text-[11px] mb-0.5">Justification & Condition Notes:</span>
                  {imp.reason}
                </div>

                {imp.journalEntryNumber && (
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
                    <span>Approved by {imp.approvedBy || 'Director of Finance'}</span>
                    <span className="text-emerald-400 font-mono">
                      General Ledger Journal: {imp.journalEntryNumber} ✓
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

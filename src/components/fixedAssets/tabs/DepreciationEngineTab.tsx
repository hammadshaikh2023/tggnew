import React, { useState } from 'react';
import {
  TrendingDown,
  Play,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Building,
  Layers,
  Calendar,
  FileText,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  DepreciationRun,
  DepreciationRunStatus,
} from '../../../types/fixedAssetAccounting';
import { depreciationEngineService } from '../../../services/fixedAssetAccounting/depreciationEngineService';
import { SEED_DEPRECIATION_BOOKS } from '../../../db/fixedAssetAccountingSeeds';
import { UserSession } from '../../../types/auth';

interface DepreciationEngineTabProps {
  session: UserSession;
  selectedCampusId: string;
  onOpenRunModal: () => void;
  onSuccess: () => void;
}

export const DepreciationEngineTab: React.FC<DepreciationEngineTabProps> = ({
  session,
  selectedCampusId,
  onOpenRunModal,
  onSuccess,
}) => {
  const [selectedBookId, setSelectedBookId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);

  const [reversalRun, setReversalRun] = useState<DepreciationRun | null>(null);
  const [reversalReason, setReversalReason] = useState('');
  const [showReversalModal, setShowReversalModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const runs = depreciationEngineService.getRuns(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId,
    selectedBookId === 'all' ? undefined : selectedBookId,
    statusFilter === 'all' ? undefined : (statusFilter as DepreciationRunStatus)
  );

  const handlePostRun = (runId: string) => {
    setActionError(null);
    const res = depreciationEngineService.postRunToGL(runId, session.fullName);
    if (!res.success) {
      setActionError(res.error || 'Failed to post depreciation run');
      return;
    }
    onSuccess();
  };

  const handleConfirmReversal = () => {
    if (!reversalRun || !reversalReason.trim()) return;
    setActionError(null);
    const res = depreciationEngineService.reverseRun(reversalRun.id, session.fullName, reversalReason);
    if (!res.success) {
      setActionError(res.error || 'Failed to reverse run');
      return;
    }
    setShowReversalModal(false);
    setReversalRun(null);
    setReversalReason('');
    onSuccess();
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Multi-Book Depreciation Engine</h2>
          <p className="text-xs text-slate-400">
            Generate, inspect, approve and post monthly asset depreciation runs directly to the General Ledger
          </p>
        </div>

        <button
          onClick={onOpenRunModal}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-blue-600/20 flex items-center gap-1.5 self-start md:self-auto"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Execute Depreciation Run
        </button>
      </div>

      {actionError && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filter Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Depreciation Book</label>
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Depreciation Books</option>
            {SEED_DEPRECIATION_BOOKS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Run Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="REVIEW">Review (Ready to Post)</option>
            <option value="POSTED">Posted to GL</option>
            <option value="REVERSED">Reversed</option>
          </select>
        </div>

        <div className="flex items-end justify-end text-xs text-slate-400 pb-2">
          Showing <strong className="text-white mx-1">{runs.length}</strong> depreciation runs
        </div>
      </div>

      {/* Depreciation Runs List */}
      <div className="space-y-4">
        {runs.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
            No depreciation runs found for the selected book and period criteria.
          </div>
        ) : (
          runs.map((r) => {
            const isExpanded = expandedRunId === r.id;
            return (
              <div
                key={r.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all"
              >
                {/* Run Card Header */}
                <div className="p-5 flex items-start justify-between flex-wrap gap-4 bg-slate-900">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2.5 rounded-xl border ${
                        r.status === 'POSTED'
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : r.status === 'REVIEW'
                          ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                          : 'bg-red-500/10 border-red-500/20 text-red-400'
                      }`}
                    >
                      <TrendingDown className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {r.runNumber}
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200">
                          Period: {r.periodKey}
                        </span>
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${
                            r.status === 'POSTED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : r.status === 'REVIEW'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                              : 'bg-red-500/10 text-red-400 border-red-500/30'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-white mt-1">{r.periodName}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>{r.depreciationBookName}</span>
                        <span>•</span>
                        <span>{r.totalAssetsProcessed} Assets Processed</span>
                        <span>•</span>
                        <span>Calculated: {r.calculationDate}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex flex-col items-end">
                    <span className="text-xs text-slate-400 block">Total Period Depreciation</span>
                    <span className="text-xl font-bold font-mono text-emerald-400">
                      ${(r.totalDepreciationMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>

                    <div className="flex items-center gap-2 mt-2">
                      {r.status === 'REVIEW' && (
                        <button
                          onClick={() => handlePostRun(r.id)}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-emerald-600/20"
                        >
                          Post to General Ledger
                        </button>
                      )}

                      {r.status === 'POSTED' && (
                        <button
                          onClick={() => {
                            setReversalRun(r);
                            setShowReversalModal(true);
                          }}
                          className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reverse Run
                        </button>
                      )}

                      <button
                        onClick={() => setExpandedRunId(isExpanded ? null : r.id)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg text-xs font-medium transition-colors flex items-center gap-1"
                      >
                        {isExpanded ? 'Hide Schedule' : 'View Schedule'}
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Audit Bar */}
                <div className="px-5 py-2.5 bg-slate-950/60 border-t border-slate-850 flex items-center justify-between text-xs text-slate-400 flex-wrap gap-2">
                  <div>
                    Prepared by <strong>{r.preparedBy}</strong>
                    {r.postedBy && <span> • Posted by <strong>{r.postedBy}</strong></span>}
                    {r.reversedBy && <span className="text-red-400"> • Reversed by <strong>{r.reversedBy}</strong></span>}
                  </div>
                  {r.journalEntryNumber && (
                    <span className="text-emerald-400 font-mono flex items-center gap-1">
                      GL Journal: {r.journalEntryNumber} (Balanced ✓)
                    </span>
                  )}
                </div>

                {/* Expandable Schedule Entries */}
                {isExpanded && (
                  <div className="border-t border-slate-800 bg-slate-950 p-4 overflow-x-auto">
                    <span className="text-xs font-semibold text-slate-300 block mb-2">
                      Asset Depreciation Schedule Entries ({r.entries.length})
                    </span>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400 font-semibold">
                          <th className="py-2 px-3">Asset #</th>
                          <th className="py-2 px-3">Asset Name</th>
                          <th className="py-2 px-3 text-right">Opening NBV</th>
                          <th className="py-2 px-3 text-right">Depreciation</th>
                          <th className="py-2 px-3 text-right">Accum. Depr.</th>
                          <th className="py-2 px-3 text-right">Closing NBV</th>
                          <th className="py-2 px-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850 font-mono text-[11px]">
                        {r.entries.map((entry) => (
                          <tr key={entry.id} className="hover:bg-slate-900/60">
                            <td className="py-2 px-3 text-emerald-400">{entry.assetNumber}</td>
                            <td className="py-2 px-3 font-sans text-white">{entry.assetName}</td>
                            <td className="py-2 px-3 text-right text-slate-300">
                              ${(entry.openingNBVMinor / 100).toFixed(2)}
                            </td>
                            <td className="py-2 px-3 text-right text-amber-400 font-bold">
                              ${(entry.depreciationAmountMinor / 100).toFixed(2)}
                            </td>
                            <td className="py-2 px-3 text-right text-slate-300">
                              ${(entry.accumulatedDepreciationMinor / 100).toFixed(2)}
                            </td>
                            <td className="py-2 px-3 text-right text-emerald-400 font-bold">
                              ${(entry.closingNBVMinor / 100).toFixed(2)}
                            </td>
                            <td className="py-2 px-3 text-center font-sans text-[10px]">
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                {entry.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Reversal Modal */}
      {showReversalModal && reversalRun && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Reverse Depreciation Run</h3>
                <p className="text-xs text-slate-400">
                  {reversalRun.runNumber} ({reversalRun.periodKey})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Reversing this run will restore the net book value on all processed asset profiles, post an automatic reversing double-entry journal to the General Ledger, and log a permanent audit record.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Audit Reversal Justification</label>
              <textarea
                rows={3}
                placeholder="State why this depreciation calculation is being reversed..."
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowReversalModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium"
              >
                Cancel
              </button>
              <button
                disabled={!reversalReason.trim()}
                onClick={handleConfirmReversal}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold"
              >
                Confirm Reversal & Post to GL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

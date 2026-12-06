import React, { useState } from 'react';
import {
  X,
  TrendingDown,
  Calendar,
  Layers,
  AlertTriangle,
  Play,
  Building,
} from 'lucide-react';
import { depreciationEngineService } from '../../../services/fixedAssetAccounting/depreciationEngineService';
import { SEED_DEPRECIATION_BOOKS } from '../../../db/fixedAssetAccountingSeeds';
import { UserSession } from '../../../types/auth';

interface DepreciationRunCreateModalProps {
  session: UserSession;
  onClose: () => void;
  onSuccess: (runId: string) => void;
}

export const DepreciationRunCreateModal: React.FC<DepreciationRunCreateModalProps> = ({
  session,
  onClose,
  onSuccess,
}) => {
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const [periodKey, setPeriodKey] = useState(currentMonthKey);
  const [bookId, setBookId] = useState(SEED_DEPRECIATION_BOOKS[0].id);
  const [campusId, setCampusId] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleCalculate = () => {
    setError(null);
    setIsCalculating(true);

    try {
      const result = depreciationEngineService.calculateDepreciationForPeriod(
        session.organizationId,
        periodKey,
        bookId,
        session.fullName,
        campusId === 'all' ? undefined : campusId
      );

      if (!result.run) {
        setError(result.error || 'Failed to calculate depreciation run');
        setIsCalculating(false);
        return;
      }

      onSuccess(result.run.id);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Calculation error occurred');
      setIsCalculating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-8">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <TrendingDown className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Execute Depreciation Run</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Calculate straight-line & declining-balance depreciation schedule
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

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Fiscal Accounting Period (YYYY-MM)</label>
            <input
              type="month"
              value={periodKey}
              onChange={(e) => setPeriodKey(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              Calculates 1-month depreciation for all in-service capitalized assets.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Depreciation Book</label>
            <select
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              {SEED_DEPRECIATION_BOOKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code}) — {b.defaultMethod}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Campus Scope</label>
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All School Campuses (Consolidated)</option>
              <option value="campus_tgg_main">Main Campus</option>
              <option value="campus_tgg_junior">Junior School Campus</option>
            </select>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2 text-xs text-slate-400">
            <h4 className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-400" />
              Depreciation Rules & Floor Protection
            </h4>
            <p className="text-[11px] leading-relaxed">
              • Assets are depreciated down to their configured residual value floor (salvage value).<br />
              • Fully depreciated assets and disposed assets are automatically excluded.<br />
              • The generated run will be created in <strong>REVIEW</strong> status, allowing full ledger inspection before posting to the General Ledger.
            </p>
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
            disabled={isCalculating}
            onClick={handleCalculate}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-lg shadow-blue-600/20"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isCalculating ? 'Calculating Schedule...' : 'Calculate Depreciation Run'}
          </button>
        </div>
      </div>
    </div>
  );
};

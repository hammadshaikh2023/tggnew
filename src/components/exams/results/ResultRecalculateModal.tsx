/**
 * The Great Garden School OS - Phase 11D
 * Result Recalculation Dialog
 * Safe non-destructive versioning engine with mandatory audit justification.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  History,
  Info,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { StudentTermResult } from '../../../types/results';
import { Button } from '../../ui/Button';

interface ResultRecalculateModalProps {
  isOpen: boolean;
  onClose: () => void;
  resultsToRecalculate: StudentTermResult[];
  onConfirmRecalculate: (resultIds: string[], justification: string) => void;
}

export const ResultRecalculateModal: React.FC<ResultRecalculateModalProps> = ({
  isOpen,
  onClose,
  resultsToRecalculate,
  onConfirmRecalculate,
}) => {
  const [justification, setJustification] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!justification || justification.trim().length < 8) {
      setError('Please provide a specific justification (at least 8 characters) for audit logging.');
      return;
    }

    onConfirmRecalculate(
      resultsToRecalculate.map((r) => r.id),
      justification.trim()
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Recalculate Academic Results</h3>
              <p className="text-xs text-slate-400">Non-destructive version increment & mark re-aggregation</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-3">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-amber-950 font-bold mb-0.5">
                Targeting {resultsToRecalculate.length} candidate result(s)
              </strong>
              <span>
                The current calculation will be frozen as a permanent historical version snapshot. The calculation pipeline will re-evaluate based on the latest approved mark sheets.
              </span>
            </div>
          </div>

          {/* Version Diff Preview */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Current State</span>
              <span className="font-bold text-slate-700">Version {resultsToRecalculate[0]?.version || 1}.0</span>
            </div>
            <div className="text-slate-400">➔</div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px] uppercase">Next Revision</span>
              <span className="font-bold text-emerald-700">
                Version {(resultsToRecalculate[0]?.version || 1) + 1}.0 (Draft)
              </span>
            </div>
          </div>

          {/* Audit Justification */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Official Recalculation Justification <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={justification}
              onChange={(e) => {
                setJustification(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Subject mark re-evaluation approved for Lucas Lawrence in Advanced Mathematics component B..."
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 font-sans"
            />
            {error && <p className="text-[11px] text-rose-600 font-medium">{error}</p>}
          </div>

          {/* Footer Controls */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              Confirm Recalculation
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

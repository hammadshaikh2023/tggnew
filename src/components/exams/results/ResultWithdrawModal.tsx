/**
 * The Great Garden School OS - Phase 11D
 * Result Withdrawal Dialog
 * Safe recall of published results with mandatory reason and audit logging.
 */

import React, { useState } from 'react';
import { AlertOctagon, Undo2, X } from 'lucide-react';
import { StudentTermResult } from '../../../types/results';
import { Button } from '../../ui/Button';

interface ResultWithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  resultsToWithdraw: StudentTermResult[];
  onConfirmWithdraw: (resultIds: string[], reason: string) => void;
}

export const ResultWithdrawModal: React.FC<ResultWithdrawModalProps> = ({
  isOpen,
  onClose,
  resultsToWithdraw,
  onConfirmWithdraw,
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason || reason.trim().length < 8) {
      setError('Please provide a specific withdrawal reason (at least 8 characters).');
      return;
    }

    onConfirmWithdraw(
      resultsToWithdraw.map((r) => r.id),
      reason.trim()
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 bg-rose-950 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Withdraw Published Results</h3>
              <p className="text-xs text-rose-300">Remove grades from public student & parent access</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-rose-300 hover:text-white hover:bg-rose-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900">
            <strong className="block text-rose-950 font-bold mb-1">
              Warning: Withdrawing {resultsToWithdraw.length} Published Result(s)
            </strong>
            <span>
              This will immediately take the academic results offline for students and parents and transition their lifecycle status back to <strong>UNDER_REVIEW</strong>.
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">
              Official Withdrawal Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Discovered systematic weighting discrepancy in science practical components..."
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 font-sans"
            />
            {error && <p className="text-[11px] text-rose-600 font-medium">{error}</p>}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              leftIcon={<Undo2 className="w-3.5 h-3.5" />}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              Confirm Withdrawal
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import { canteenService } from '../../../services/canteen/canteenService';

interface WalletTopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
  beneficiaryId: string;
  beneficiaryName: string;
}

export const WalletTopUpModal: React.FC<WalletTopUpModalProps> = ({
  isOpen,
  onClose,
  beneficiaryName,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-amber-400">
            <ShieldAlert className="w-5 h-5" />
            <h3 className="text-base font-bold text-white">Prepaid Wallet Service Status</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-sm">✕</button>
        </div>

        <div className="space-y-3 text-xs text-slate-300">
          <div className="p-3 bg-amber-950/40 border border-amber-800/80 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Prepaid Stored-Value Wallets Deferred</span>
            </div>
            <p className="text-[11px] text-amber-200/90 leading-relaxed">
              {canteenService.wallets.getDeferralNotice()}
            </p>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Beneficiary
            </div>
            <div className="text-white font-medium text-sm">
              {beneficiaryName}
            </div>
            <div className="text-[11px] text-slate-400">
              Status: <span className="text-amber-400 font-mono">DEFERRED_PENDING_CANONICAL_FINANCE</span>
            </div>
          </div>

          <div className="space-y-1.5 text-slate-400 text-[11px]">
            <p className="font-semibold text-slate-300">Supported Authoritative Workflows:</p>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>Meal Plan Passes:</strong> Term subscriptions and punch cards with non-monetary credit tracking.</li>
              <li><strong>Pay-Per-Order:</strong> Counter POS, preorders, and student term fee invoicing through Finance.</li>
              <li><strong>Finance Invoicing:</strong> Official invoices and receipts issued directly via canonical FinanceService.</li>
            </ul>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs transition"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};

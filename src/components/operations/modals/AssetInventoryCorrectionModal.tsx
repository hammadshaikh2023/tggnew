import React, { useState } from 'react';
import { X, Wrench, CheckCircle2 } from 'lucide-react';
import { operationsAnalyticsService } from '../../../services/operations/operationsAnalyticsService';
import { UserSession } from '../../../types/auth';

interface AssetInventoryCorrectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType?: 'ASSET' | 'INVENTORY_ITEM' | 'STOCK_BALANCE';
  entityId?: string;
  entityIdentifier?: string;
  onCorrectionSubmitted?: () => void;
  session?: UserSession | null;
}

export const AssetInventoryCorrectionModal: React.FC<AssetInventoryCorrectionModalProps> = ({
  isOpen,
  onClose,
  entityType = 'ASSET',
  entityId = '',
  entityIdentifier = '',
  onCorrectionSubmitted,
  session,
}) => {
  const [targetType, setTargetType] = useState(entityType);
  const [identifier, setIdentifier] = useState(entityIdentifier);
  const [correctionField, setCorrectionField] = useState('Location / Placement');
  const [originalValue, setOriginalValue] = useState('');
  const [requestedValue, setRequestedValue] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim() || !requestedValue.trim() || !reason.trim()) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    try {
      operationsAnalyticsService.submitCorrectionRequest(
        {
          entityType: targetType,
          entityId: entityId || 'custom_entity',
          entityIdentifier: identifier.trim(),
          correctionField,
          originalValue: originalValue.trim() || undefined,
          requestedValue: requestedValue.trim(),
          reason: reason.trim(),
        },
        session
      );

      onCorrectionSubmitted?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit correction request.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Request Data Correction</h2>
              <p className="text-xs text-slate-500">Audited correction request workflow</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Entity Domain</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTargetType('ASSET')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                  targetType === 'ASSET'
                    ? 'border-amber-600 bg-amber-50 text-amber-900 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                School Asset
              </button>
              <button
                type="button"
                onClick={() => setTargetType('INVENTORY_ITEM')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                  targetType === 'INVENTORY_ITEM'
                    ? 'border-amber-600 bg-amber-50 text-amber-900 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Inventory Item
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Identifier (Asset Tag or Item Code) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. AST-000101 or TGG-INV-000101"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 font-mono focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Field to Correct</label>
            <select
              value={correctionField}
              onChange={(e) => setCorrectionField(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="Location / Placement">Physical Location / Room</option>
              <option value="Custodian Assignment">Custodian / Department Assignment</option>
              <option value="Condition">Asset Condition</option>
              <option value="Serial Number">Serial Number</option>
              <option value="Stock Quantity Balance">Stock Balance Quantity</option>
              <option value="Unit of Measure">Unit of Measure</option>
              <option value="Other">Other Specification</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Original Recorded Value</label>
              <input
                type="text"
                value={originalValue}
                onChange={(e) => setOriginalValue(e.target.value)}
                placeholder="Current value on record"
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Requested Value <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={requestedValue}
                onChange={(e) => setRequestedValue(e.target.value)}
                placeholder="Corrected value"
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Correction Justification Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why this correction is needed, physical verification proof..."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

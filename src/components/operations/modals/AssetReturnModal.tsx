import React, { useState } from 'react';
import { X, CornerDownLeft, Shield, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { SchoolAsset, AssetCondition, AssetAssignment } from '../../../types/assetInventory';
import { assetService } from '../../../services/operations/assetService';
import { UserSession } from '../../../types/auth';

interface AssetReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: SchoolAsset | null;
  assignment: AssetAssignment | null;
  onReturned?: () => void;
  session?: UserSession | null;
}

export const AssetReturnModal: React.FC<AssetReturnModalProps> = ({
  isOpen,
  onClose,
  asset,
  assignment,
  onReturned,
  session,
}) => {
  const [conditionAtReturn, setConditionAtReturn] = useState<AssetCondition>(asset?.currentCondition || 'GOOD');
  const [missingAccessories, setMissingAccessories] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !asset || !assignment) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      assetService.returnAsset(
        assignment.id,
        {
          conditionAtReturn,
          missingAccessories: missingAccessories.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        session
      );

      onReturned?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to process asset return.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <CornerDownLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Return & Check-in Asset</h2>
              <p className="text-xs text-slate-500 font-mono">
                {asset.assetNumber} · {asset.name}
              </p>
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
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Current Custodian:</span>
              <span className="font-semibold text-slate-800">
                {assignment.employeeName || assignment.studentName || assignment.departmentName || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Issued Date:</span>
              <span className="font-mono text-slate-700">{assignment.assignedDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Condition at Issue:</span>
              <span className="font-semibold text-slate-700">{assignment.conditionAtAssignment}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Observed Condition Upon Return
            </label>
            <select
              value={conditionAtReturn}
              onChange={(e) => setConditionAtReturn(e.target.value as AssetCondition)}
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            >
              <option value="NEW">NEW - Flawless condition</option>
              <option value="GOOD">GOOD - Fully operational, normal wear</option>
              <option value="FAIR">FAIR - Minor scratches/scuffs, operational</option>
              <option value="DAMAGED">DAMAGED - Defect or physical damage observed</option>
              <option value="CRITICAL">CRITICAL - Severe damage, needs workshop</option>
              <option value="UNUSABLE">UNUSABLE - Write-off / salvage only</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Missing Accessories (if any)
            </label>
            <input
              type="text"
              value={missingAccessories}
              onChange={(e) => setMissingAccessories(e.target.value)}
              placeholder="e.g. Power adapter missing, protective case scratched"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Check-in Inspection Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tested ports, screen, battery health verified..."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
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
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Complete Return to Storage
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

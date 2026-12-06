import React, { useState } from 'react';
import { X, ArrowRightLeft, Shield, CheckCircle2 } from 'lucide-react';
import { SchoolAsset } from '../../../types/assetInventory';
import { assetService } from '../../../services/operations/assetService';
import { UserSession } from '../../../types/auth';

interface AssetTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  asset: SchoolAsset | null;
  onTransferred?: () => void;
  session?: UserSession | null;
}

export const AssetTransferModal: React.FC<AssetTransferModalProps> = ({
  isOpen,
  onClose,
  asset,
  onTransferred,
  session,
}) => {
  const [toCampusId, setToCampusId] = useState('campus_tgg_junior');
  const [toCampusName, setToCampusName] = useState('Junior Campus');
  const [toLocationName, setToLocationName] = useState('Junior Assembly Hall');
  const [toDepartmentName, setToDepartmentName] = useState('Junior Campus Administration');
  const [transferReason, setTransferReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !asset) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!transferReason.trim()) {
      setError('Please provide a transfer reason.');
      return;
    }

    try {
      assetService.requestTransfer(
        {
          assetId: asset.id,
          toCampusId,
          toCampusName,
          toLocationId: 'loc_transfer_dest',
          toLocationName: toLocationName.trim(),
          toDepartmentId: 'dept_transfer_dest',
          toDepartmentName: toDepartmentName.trim(),
          transferReason: transferReason.trim(),
        },
        session
      );

      onTransferred?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to request asset transfer.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Transfer School Asset</h2>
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
              <span className="text-slate-500">Current Campus:</span>
              <span className="font-semibold text-slate-800">{asset.campusName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current Location:</span>
              <span className="font-semibold text-slate-800">{asset.locationName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current Department:</span>
              <span className="font-semibold text-slate-800">{asset.departmentName}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Campus</label>
            <select
              value={toCampusId}
              onChange={(e) => {
                setToCampusId(e.target.value);
                setToCampusName(e.target.value === 'campus_tgg_main' ? 'Main Campus' : 'Junior Campus');
              }}
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
            >
              <option value="campus_tgg_junior">The Great Garden - Junior Campus</option>
              <option value="campus_tgg_main">The Great Garden - Main Campus</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Location / Room</label>
            <input
              type="text"
              value={toLocationName}
              onChange={(e) => setToLocationName(e.target.value)}
              placeholder="e.g. Junior Assembly Hall - Media Desk"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Receiving Department</label>
            <input
              type="text"
              value={toDepartmentName}
              onChange={(e) => setToDepartmentName(e.target.value)}
              placeholder="e.g. Junior Administration, Early Years Arts"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Transfer Justification Reason</label>
            <textarea
              rows={2}
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="Operational requirement, curriculum reallocation, upgrade exchange..."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-purple-500"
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
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-xs transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-purple-400" />
              Request Transfer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

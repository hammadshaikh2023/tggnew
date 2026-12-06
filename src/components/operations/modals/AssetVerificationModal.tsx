import React, { useState } from 'react';
import { X, QrCode, CheckCircle2, AlertTriangle, Search } from 'lucide-react';
import { SchoolAsset, AssetCondition } from '../../../types/assetInventory';
import { assetService } from '../../../services/operations/assetService';
import { UserSession } from '../../../types/auth';

interface AssetVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  assetToVerify?: SchoolAsset | null;
  onVerified?: () => void;
  session?: UserSession | null;
}

export const AssetVerificationModal: React.FC<AssetVerificationModalProps> = ({
  isOpen,
  onClose,
  assetToVerify,
  onVerified,
  session,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<SchoolAsset | null>(assetToVerify || null);

  const [actualLocationName, setActualLocationName] = useState(
    assetToVerify ? assetToVerify.locationName : ''
  );
  const [observedCondition, setObservedCondition] = useState<AssetCondition>(
    assetToVerify ? assetToVerify.currentCondition : 'GOOD'
  );
  const [serialNumberMatches, setSerialNumberMatches] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearchLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    const found =
      assetService.getAssetByNumber(searchTerm) ||
      assetService.getAssetByTag(searchTerm) ||
      assetService.getAssetByBarcodeToken(searchTerm);

    if (found) {
      setSelectedAsset(found);
      setActualLocationName(found.locationName);
      setObservedCondition(found.currentCondition);
      setError(null);
    } else {
      setError(`No asset found matching tag or code "${searchTerm}".`);
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;

    try {
      assetService.verifyAsset(
        {
          assetId: selectedAsset.id,
          actualLocationId: 'loc_verified',
          actualLocationName: actualLocationName.trim() || selectedAsset.locationName,
          observedCondition,
          actualCustodian: selectedAsset.custodianEmployeeName || selectedAsset.assignedStudentName,
          serialNumberMatches,
          notes: notes.trim() || undefined,
        },
        session
      );

      onVerified?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit asset verification.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Physical Asset Verification</h2>
              <p className="text-xs text-slate-500">
                Barcode scan / manual physical inspection audit tool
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
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-6 space-y-4">
          {/* Quick Lookup Bar if not preselected */}
          {!selectedAsset && (
            <form onSubmit={handleSearchLookup} className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Enter Asset Number, Tag or Scan Barcode
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="e.g. AST-000101 or TGG-AST-2026-000101"
                  className="flex-1 text-xs rounded-xl border border-slate-200 p-2.5 font-mono focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" />
                  Find
                </button>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  Tip: Handheld 2D/1D scanners output directly into this field followed by Enter.
                </span>
              </div>
            </form>
          )}

          {/* Verification Details Form */}
          {selectedAsset && (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl text-xs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900">{selectedAsset.name}</span>
                  <span className="font-mono text-teal-800 font-semibold">{selectedAsset.assetTag}</span>
                </div>
                <div className="text-slate-600 text-[11px]">
                  Number: <span className="font-mono font-semibold">{selectedAsset.assetNumber}</span> | Serial:{' '}
                  <span className="font-mono">{selectedAsset.serialNumber || 'N/A'}</span>
                </div>
                <div className="text-slate-600 text-[11px]">
                  Registered Location: <strong>{selectedAsset.locationName}</strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Observed Physical Location
                </label>
                <input
                  type="text"
                  value={actualLocationName}
                  onChange={(e) => setActualLocationName(e.target.value)}
                  placeholder="Confirm or update room/cabinet"
                  className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Observed Condition
                  </label>
                  <select
                    value={observedCondition}
                    onChange={(e) => setObservedCondition(e.target.value as AssetCondition)}
                    className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="NEW">NEW</option>
                    <option value="GOOD">GOOD</option>
                    <option value="FAIR">FAIR</option>
                    <option value="DAMAGED">DAMAGED</option>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="UNUSABLE">UNUSABLE</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={serialNumberMatches}
                      onChange={(e) => setSerialNumberMatches(e.target.checked)}
                      className="rounded-md border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span>Serial Plate Matches</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Verification Notes / Audit Observations
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Asset visually inspected. Barcode sticker intact and verified..."
                  className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedAsset(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  Verify Another Asset
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Record Verification
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

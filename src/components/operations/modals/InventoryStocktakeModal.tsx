import React, { useState } from 'react';
import { X, Layers, CheckCircle2 } from 'lucide-react';
import { inventoryService } from '../../../services/operations/inventoryService';
import { UserSession } from '../../../types/auth';

interface InventoryStocktakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStocktakeStarted?: () => void;
  session?: UserSession | null;
}

export const InventoryStocktakeModal: React.FC<InventoryStocktakeModalProps> = ({
  isOpen,
  onClose,
  onStocktakeStarted,
  session,
}) => {
  const [title, setTitle] = useState(`Q${Math.floor(new Date().getMonth() / 3) + 1} Consumables Stocktake`);
  const locations = inventoryService.getAllLocations(session?.campusId);
  const [locationId, setLocationId] = useState(locations[0]?.id || 'loc_main_wh1');
  const [isBlindCount, setIsBlindCount] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const selectedLoc = locations.find((l) => l.id === locationId);
    if (!selectedLoc) {
      setError('Please select a storage location.');
      return;
    }

    try {
      inventoryService.createStocktakeSession(
        {
          campusId: session?.campusId || 'campus_tgg_main',
          campusName: session?.campusName || 'Main Campus',
          title: title.trim(),
          locationId: selectedLoc.id,
          locationName: `${selectedLoc.buildingName} - ${selectedLoc.roomName}`,
          isBlindCount,
          notes: notes.trim() || undefined,
        },
        session
      );

      onStocktakeStarted?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to start inventory stocktake.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Start Inventory Stocktake</h2>
              <p className="text-xs text-slate-500">Warehouse physical inventory counting cycle</p>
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Stocktake Cycle Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Central Warehouse Q3 Paper & Supplies Count"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Storage Location <span className="text-rose-500">*</span>
            </label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.campusName} - {loc.buildingName} ({loc.roomName})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isBlindCount}
                onChange={(e) => setIsBlindCount(e.target.checked)}
                className="mt-0.5 rounded-md border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <div>
                <span className="block text-xs font-semibold text-slate-800">
                  Blind Count Mode
                </span>
                <span className="block text-[11px] text-slate-500">
                  Counters will not see expected book balances to ensure unbiased counting.
                </span>
              </div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Audit Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Assigned audit team, deadline, special instructions..."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-teal-500"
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
              <CheckCircle2 className="w-4 h-4 text-teal-400" />
              Open Inventory Session
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

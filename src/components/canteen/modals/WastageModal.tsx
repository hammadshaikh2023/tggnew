import React, { useState } from 'react';
import { WastageReason } from '../../../types/canteen';
import { canteenService } from '../../../services/canteen/canteenService';

interface WastageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecorded: () => void;
}

const REASONS: Array<{ value: WastageReason; label: string }> = [
  { value: 'OVERPRODUCTION_UNSERVED', label: 'Overproduction (Unserved prepared food)' },
  { value: 'SPOILED_OR_EXPIRED', label: 'Spoiled or Expired Ingredients' },
  { value: 'PREPARATION_TRIM_EXCESS', label: 'Preparation Trim / Peeling Excess' },
  { value: 'COOKING_OVERDONE', label: 'Cooking Failure / Burnt Batch' },
  { value: 'PLATE_SCRAP_STUDENT', label: 'Post-Consumer Plate Scraps' },
  { value: 'EQUIPMENT_FAILURE', label: 'Refrigeration / Power Failure' },
  { value: 'CONTAMINATION_RISK', label: 'Suspected Allergen / Contamination' },
];

export const WastageModal: React.FC<WastageModalProps> = ({ isOpen, onClose, onRecorded }) => {
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitOfMeasure, setUnitOfMeasure] = useState('kg');
  const [estimatedCostLoss, setEstimatedCostLoss] = useState('');
  const [reason, setReason] = useState<WastageReason>('OVERPRODUCTION_UNSERVED');
  const [rootCause, setRootCause] = useState('');
  const [preventativeAction, setPreventativeAction] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;

    canteenService.wastage.createRecord({
      organizationId: 'org-tgg-main',
      campusId: 'campus-garden-high',
      outletId: 'out-1',
      outletName: 'The Botanical Garden Bistro',
      recordedDate: new Date().toISOString().split('T')[0],
      itemName: itemName.trim(),
      quantityWasted: parseFloat(quantity) || 1,
      unitOfMeasure,
      estimatedCostLoss: parseFloat(estimatedCostLoss) || 0,
      reason,
      rootCauseNotes: rootCause.trim() || 'Unanticipated demand variance.',
      preventativeAction: preventativeAction.trim() || 'Calibrate forecast models.',
      recordedByStaffId: 'emp-canteen-mgr',
      recordedByStaffName: 'Chef Antoine Laurent',
    });

    onRecorded();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-white">Record Food Wastage</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-sm">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Item / Ingredient Name *</label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Steamed Jasmine Rice"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-slate-400 block mb-1">Quantity</label>
              <input
                type="number"
                step="0.1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="2.5"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Unit</label>
              <select
                value={unitOfMeasure}
                onChange={(e) => setUnitOfMeasure(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              >
                <option value="kg">kg</option>
                <option value="liters">liters</option>
                <option value="portions">portions</option>
                <option value="packs">packs</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Cost Loss ($)</label>
              <input
                type="number"
                step="0.10"
                required
                value={estimatedCostLoss}
                onChange={(e) => setEstimatedCostLoss(e.target.value)}
                placeholder="6.50"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Waste Reason Category</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as WastageReason)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Root Cause Explanation</label>
            <textarea
              rows={2}
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              placeholder="e.g. Field trip attendance lower than initial reservation..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Preventative Action</label>
            <input
              type="text"
              value={preventativeAction}
              onChange={(e) => setPreventativeAction(e.target.value)}
              placeholder="e.g. Sync canteen kitchen with morning excursion roster"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-red-700 hover:bg-red-600 text-white font-bold rounded-lg"
            >
              Log Waste Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

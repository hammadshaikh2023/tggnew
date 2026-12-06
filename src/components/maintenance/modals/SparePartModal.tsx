import React, { useState } from 'react';
import { X, Package, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { MaintenanceWorkOrder, WorkOrderPartRequirement } from '../../../types/maintenance';
import { workOrderService } from '../../../services/maintenance/workOrderService';

interface SparePartModalProps {
  isOpen: boolean;
  workOrder: MaintenanceWorkOrder | null;
  partToConsume?: WorkOrderPartRequirement | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const SparePartModal: React.FC<SparePartModalProps> = ({
  isOpen,
  workOrder,
  partToConsume,
  onClose,
  onSuccess,
}) => {
  // If editing/consuming existing part
  const [consumedCount, setConsumedCount] = useState(
    partToConsume ? partToConsume.quantityRequired : 1
  );
  const [returnedCount, setReturnedCount] = useState(0);

  // If adding new part requirement
  const [itemName, setItemName] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [unitOfMeasure, setUnitOfMeasure] = useState('PCS');
  const [quantityRequired, setQuantityRequired] = useState(1);
  const [unitCostDollars, setUnitCostDollars] = useState(15);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !workOrder) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);
      setError(null);

      if (partToConsume) {
        workOrderService.recordPartConsumption(
          workOrder.id,
          partToConsume.id,
          Number(consumedCount) || 0,
          Number(returnedCount) || 0
        );
      } else {
        if (!itemName.trim()) {
          setError('Please provide the name of the spare part.');
          setIsSubmitting(false);
          return;
        }

        workOrderService.addPartRequirement(workOrder.id, {
          inventoryItemId: `inv_${Date.now()}`,
          itemCode: itemCode.trim() || `PART-${Date.now().toString().slice(-4)}`,
          itemName: itemName.trim(),
          unitOfMeasure,
          quantityRequired: Number(quantityRequired) || 1,
          unitCostReference: Math.round((Number(unitCostDollars) || 0) * 100),
        });
      }

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to update spare parts.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {partToConsume ? 'Record Part Consumption' : 'Add Spare Part Requirement'}
              </h2>
              <p className="text-[11px] text-slate-400">{workOrder.workOrderNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {partToConsume ? (
            <div className="space-y-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-xs font-bold text-slate-800">{partToConsume.itemName}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Code: {partToConsume.itemCode} • Required: {partToConsume.quantityRequired} {partToConsume.unitOfMeasure}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qty Consumed (Used)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={consumedCount}
                    onChange={(e) => setConsumedCount(parseInt(e.target.value) || 0)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qty Returned to Stores
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={returnedCount}
                    onChange={(e) => setReturnedCount(parseInt(e.target.value) || 0)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Item Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. 45uF Dual Run AC Capacitor 440V"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SKU / Item Code
                  </label>
                  <input
                    type="text"
                    value={itemCode}
                    onChange={(e) => setItemCode(e.target.value)}
                    placeholder="e.g. ELEC-CAP-45"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit of Measure
                  </label>
                  <input
                    type="text"
                    value={unitOfMeasure}
                    onChange={(e) => setUnitOfMeasure(e.target.value)}
                    placeholder="PCS, SET, MTR, KG"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantity Required
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={quantityRequired}
                    onChange={(e) => setQuantityRequired(parseInt(e.target.value) || 1)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit Cost Ref ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={unitCostDollars}
                    onChange={(e) => setUnitCostDollars(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-700 rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Package className="w-3.5 h-3.5" />
              {isSubmitting ? 'Saving...' : partToConsume ? 'Update Consumption' : 'Reserve Spare Part'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

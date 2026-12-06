import React, { useState } from 'react';
import { X, Package, ArrowDownRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { InventoryItem, InventoryMovementType } from '../../../types/assetInventory';
import { inventoryService } from '../../../services/operations/inventoryService';
import { employeeService } from '../../../services/hr/employeeService';
import { UserSession } from '../../../types/auth';

interface InventoryMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: InventoryItem | null;
  initialType?: 'RECEIPT' | 'ISSUE';
  onMovementRecorded?: () => void;
  session?: UserSession | null;
}

export const InventoryMovementModal: React.FC<InventoryMovementModalProps> = ({
  isOpen,
  onClose,
  item,
  initialType = 'ISSUE',
  onMovementRecorded,
  session,
}) => {
  const [movementType, setMovementType] = useState<InventoryMovementType>(initialType);
  const [quantity, setQuantity] = useState('');
  const [departmentName, setDepartmentName] = useState('STEM & Physical Sciences');
  const [employeeName, setEmployeeName] = useState('');
  const [reason, setReason] = useState('');
  const [refDocNumber, setRefDocNumber] = useState('');
  const [error, setError] = useState<string | null>(null);

  const locations = inventoryService.getAllLocations(session?.campusId);
  const [locationId, setLocationId] = useState(locations[0]?.id || 'loc_main_wh1');

  if (!isOpen || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      setError('Please enter a valid positive quantity.');
      return;
    }

    if (!reason.trim()) {
      setError('A movement justification reason is required.');
      return;
    }

    const selectedLoc = locations.find((l) => l.id === locationId);

    try {
      if (movementType === 'ISSUE') {
        inventoryService.issueStock(
          item.id,
          qty,
          {
            recipientDepartmentName: departmentName.trim(),
            recipientEmployeeName: employeeName.trim() || undefined,
            sourceLocationId: selectedLoc?.id,
            sourceLocationName: selectedLoc ? `${selectedLoc.buildingName} - ${selectedLoc.roomName}` : undefined,
            reason: reason.trim(),
            referenceDocNumber: refDocNumber.trim() || undefined,
          },
          session
        );
      } else if (movementType === 'RECEIPT') {
        inventoryService.receiveStock(
          item.id,
          qty,
          {
            destinationLocationId: selectedLoc?.id,
            destinationLocationName: selectedLoc ? `${selectedLoc.buildingName} - ${selectedLoc.roomName}` : undefined,
            reason: reason.trim(),
            referenceDocNumber: refDocNumber.trim() || undefined,
          },
          session
        );
      } else {
        inventoryService.recordMovement(
          {
            itemId: item.id,
            movementType,
            quantity: qty,
            reason: reason.trim(),
            referenceDocNumber: refDocNumber.trim() || undefined,
          },
          session
        );
      }

      onMovementRecorded?.();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record movement.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150 my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Record Stock Movement</h2>
              <p className="text-xs text-slate-500 font-mono">
                {item.itemCode} · {item.itemName}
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
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500 block">Available Stock on Hand:</span>
              <span className="font-bold text-base text-slate-900">
                {item.currentAvailableStock} <span className="text-xs font-normal text-slate-600">{item.unitOfMeasure}</span>
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block">Reorder / Minimum:</span>
              <span className="font-semibold text-slate-700">
                {item.reorderLevel} / {item.minimumStock} {item.unitOfMeasure}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Movement Action</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMovementType('ISSUE')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition-all ${
                  movementType === 'ISSUE'
                    ? 'border-rose-600 bg-rose-50 text-rose-800 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Issue Stock
              </button>
              <button
                type="button"
                onClick={() => setMovementType('RECEIPT')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition-all ${
                  movementType === 'RECEIPT'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowDownRight className="w-3.5 h-3.5" />
                Receive Stock
              </button>
              <button
                type="button"
                onClick={() => setMovementType('RETURN')}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition-all ${
                  movementType === 'RETURN'
                    ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Return Stock
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity ({item.unitOfMeasure}) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 10"
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Store Location</label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-200 p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.buildingName} - {loc.roomName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {movementType === 'ISSUE' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recipient Department
                </label>
                <input
                  type="text"
                  value={departmentName}
                  onChange={(e) => setDepartmentName(e.target.value)}
                  placeholder="e.g. Science Lab, High School Office"
                  className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Recipient Name (Optional)
                </label>
                <input
                  type="text"
                  value={employeeName}
                  onChange={(e) => setEmployeeName(e.target.value)}
                  placeholder="e.g. Dr. Sarah Jenkins"
                  className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason / Purpose <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Monthly department replenishment, examination paper allotment..."
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reference Document / Requisition Number (Optional)
            </label>
            <input
              type="text"
              value={refDocNumber}
              onChange={(e) => setRefDocNumber(e.target.value)}
              placeholder="e.g. REQ-2026-081, GRN-819"
              className="w-full text-xs rounded-xl border border-slate-200 p-2.5 font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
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
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Post Movement to Ledger
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

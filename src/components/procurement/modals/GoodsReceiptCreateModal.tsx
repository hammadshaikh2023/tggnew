import React, { useState } from 'react';
import { X, Truck, AlertTriangle, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { PurchaseOrder, GoodsReceipt } from '../../../types/procurement';
import { AssetCondition } from '../../../types/assetInventory';
import { UserSession } from '../../../types/auth';
import { goodsReceivingService } from '../../../services/procurement/goodsReceivingService';
import { purchaseOrderService } from '../../../services/procurement/purchaseOrderService';

interface GoodsReceiptCreateModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  purchaseOrder?: PurchaseOrder;
  onClose: () => void;
  onCreated: (gr: GoodsReceipt) => void;
}

interface TempReceiptLine {
  purchaseOrderLineId: string;
  itemType: 'INVENTORY' | 'ASSET' | 'SERVICE';
  inventoryItemId?: string;
  assetClassId?: string;
  description: string;
  orderedQuantity: number;
  remainingQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  unit: string;
  condition: AssetCondition;
  serialNumbersStr: string;
  discrepancyReason: string;
}

export const GoodsReceiptCreateModal: React.FC<GoodsReceiptCreateModalProps> = ({
  session,
  isOpen,
  purchaseOrder: initialPO,
  onClose,
  onCreated,
}) => {
  const activePOs = purchaseOrderService
    .getAllPurchaseOrders()
    .filter(
      (p) =>
        p.status === 'ISSUED' ||
        p.status === 'ACKNOWLEDGED' ||
        p.status === 'PARTIALLY_RECEIVED'
    );

  const [selectedPOId, setSelectedPOId] = useState(initialPO?.id || activePOs[0]?.id || '');
  const [vendorDeliveryReference, setVendorDeliveryReference] = useState('');
  const [receivingLocationName, setShippingLocationName] = useState(
    initialPO?.shippingLocationName || 'Central Receiving Dock'
  );
  const [inspectionNotes, setInspectionNotes] = useState('');

  const currentPO = activePOs.find((p) => p.id === selectedPOId) || initialPO;

  const [lines, setLines] = useState<TempReceiptLine[]>(() => {
    if (!currentPO) return [];
    return currentPO.lines.map((pol) => ({
      purchaseOrderLineId: pol.id,
      itemType: pol.itemType,
      inventoryItemId: pol.inventoryItemId,
      assetClassId: pol.assetClassId,
      description: pol.description,
      orderedQuantity: pol.orderedQuantity,
      remainingQuantity: pol.remainingQuantity,
      receivedQuantity: pol.remainingQuantity, // Default to remaining
      acceptedQuantity: pol.remainingQuantity,
      rejectedQuantity: 0,
      damagedQuantity: 0,
      unit: pol.unit,
      condition: 'NEW',
      serialNumbersStr: '',
      discrepancyReason: '',
    }));
  });

  if (!isOpen) return null;

  const handlePOChange = (newPOId: string) => {
    setSelectedPOId(newPOId);
    const targetPO = activePOs.find((p) => p.id === newPOId);
    if (targetPO) {
      setShippingLocationName(targetPO.shippingLocationName);
      setLines(
        targetPO.lines.map((pol) => ({
          purchaseOrderLineId: pol.id,
          itemType: pol.itemType,
          inventoryItemId: pol.inventoryItemId,
          assetClassId: pol.assetClassId,
          description: pol.description,
          orderedQuantity: pol.orderedQuantity,
          remainingQuantity: pol.remainingQuantity,
          receivedQuantity: pol.remainingQuantity,
          acceptedQuantity: pol.remainingQuantity,
          rejectedQuantity: 0,
          damagedQuantity: 0,
          unit: pol.unit,
          condition: 'NEW',
          serialNumbersStr: '',
          discrepancyReason: '',
        }))
      );
    }
  };

  const handleUpdateLine = (idx: number, updates: Partial<TempReceiptLine>) => {
    const updated = [...lines];
    updated[idx] = { ...updated[idx], ...updates };

    // Auto-adjust accepted if received or rejected changes
    if (updates.receivedQuantity !== undefined || updates.rejectedQuantity !== undefined) {
      const rec = updates.receivedQuantity ?? updated[idx].receivedQuantity;
      const rej = updates.rejectedQuantity ?? updated[idx].rejectedQuantity;
      updated[idx].acceptedQuantity = Math.max(0, rec - rej);
    }

    setLines(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPO) {
      alert('An active purchase order is required.');
      return;
    }

    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (l.receivedQuantity < 0) {
        alert(`Received quantity cannot be negative on line ${i + 1}.`);
        return;
      }
      if (l.acceptedQuantity + l.rejectedQuantity > l.receivedQuantity) {
        alert(
          `Sum of accepted and rejected quantities cannot exceed received quantity on line ${i + 1}.`
        );
        return;
      }
    }

    try {
      const newGR = goodsReceivingService.createGoodsReceipt(
        {
          campusId: currentPO.campusId,
          campusName: currentPO.campusName,
          purchaseOrderId: currentPO.id,
          purchaseOrderNumber: currentPO.purchaseOrderNumber,
          receivingLocationId: currentPO.shippingLocationId,
          receivingLocationName,
          vendorDeliveryReference: vendorDeliveryReference || undefined,
          inspectionNotes: inspectionNotes || undefined,
          lines: lines.map((l) => ({
            purchaseOrderLineId: l.purchaseOrderLineId,
            itemType: l.itemType,
            inventoryItemId: l.inventoryItemId,
            assetClassId: l.assetClassId,
            description: l.description,
            orderedQuantity: l.orderedQuantity,
            receivedQuantity: l.receivedQuantity,
            acceptedQuantity: l.acceptedQuantity,
            rejectedQuantity: l.rejectedQuantity,
            damagedQuantity: l.damagedQuantity,
            unit: l.unit,
            condition: l.condition,
            serialNumbers: l.serialNumbersStr
              ? l.serialNumbersStr.split(',').map((s) => s.trim()).filter(Boolean)
              : undefined,
            discrepancyReason: l.discrepancyReason,
          })),
        },
        session
      );

      onCreated(newGR);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error creating goods receipt');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Goods Receiving & Inspection Intake</h2>
              <p className="text-xs text-slate-500">
                Log physical delivery consignment against Purchase Order
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Header Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Purchase Order *</label>
              <select
                required
                value={selectedPOId}
                onChange={(e) => handlePOChange(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs font-semibold"
              >
                {activePOs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.purchaseOrderNumber} — {p.vendorName} ({p.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Vendor Delivery Note / Courier Waybill
              </label>
              <input
                type="text"
                value={vendorDeliveryReference}
                onChange={(e) => setVendorDeliveryReference(e.target.value)}
                placeholder="e.g. DN-2026-99120"
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs font-mono"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Receiving Dock / Location</label>
              <input
                type="text"
                value={receivingLocationName}
                onChange={(e) => setShippingLocationName(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="font-semibold text-slate-700 block mb-1">
                Physical Inspection Remarks / Condition Observations
              </label>
              <input
                type="text"
                value={inspectionNotes}
                onChange={(e) => setInspectionNotes(e.target.value)}
                placeholder="e.g. Outer cartons inspected for shipping damage, seal integrity verified..."
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs"
              />
            </div>
          </div>

          {/* Consignment Lines */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Consignment Items for Inspection ({lines.length})
              </h3>
            </div>

            <div className="space-y-3">
              {lines.map((l, idx) => {
                const isOverReceived = l.receivedQuantity > l.remainingQuantity;

                return (
                  <div
                    key={idx}
                    className={`p-3.5 border rounded-xl bg-white shadow-2xs space-y-2 ${
                      isOverReceived ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800 pb-1 border-b border-slate-100">
                      <div>
                        <span>{l.description}</span>
                        <span className="text-[10px] text-slate-400 font-normal ml-2">
                          Ordered: {l.orderedQuantity} {l.unit} • Open Remaining: {l.remainingQuantity} {l.unit}
                        </span>
                      </div>
                      {isOverReceived && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-700" /> Over-Receipt Flagged
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <div>
                        <label className="text-slate-500 block mb-0.5">Delivered Qty *</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={l.receivedQuantity}
                          onChange={(e) =>
                            handleUpdateLine(idx, {
                              receivedQuantity: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-slate-500 block mb-0.5">Accepted Qty</label>
                        <input
                          type="number"
                          min="0"
                          value={l.acceptedQuantity}
                          onChange={(e) =>
                            handleUpdateLine(idx, {
                              acceptedQuantity: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-emerald-50 text-emerald-800 font-bold text-xs"
                        />
                      </div>

                      <div>
                        <label className="text-slate-500 block mb-0.5">Rejected / Damaged</label>
                        <input
                          type="number"
                          min="0"
                          value={l.rejectedQuantity}
                          onChange={(e) =>
                            handleUpdateLine(idx, {
                              rejectedQuantity: parseInt(e.target.value, 10) || 0,
                              damagedQuantity: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold text-rose-700"
                        />
                      </div>

                      <div>
                        <label className="text-slate-500 block mb-0.5">Condition</label>
                        <select
                          value={l.condition}
                          onChange={(e) =>
                            handleUpdateLine(idx, { condition: e.target.value as AssetCondition })
                          }
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-medium"
                        >
                          <option value="NEW">NEW</option>
                          <option value="GOOD">GOOD</option>
                          <option value="FAIR">FAIR</option>
                          <option value="DAMAGED">DAMAGED</option>
                          <option value="CRITICAL">CRITICAL</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-slate-500 block mb-0.5">Discrepancy Notes</label>
                        <input
                          type="text"
                          value={l.discrepancyReason}
                          onChange={(e) =>
                            handleUpdateLine(idx, { discrepancyReason: e.target.value })
                          }
                          placeholder="e.g. Broken packaging..."
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs"
                        />
                      </div>
                    </div>

                    {l.itemType === 'ASSET' && (
                      <div className="pt-1">
                        <label className="text-slate-500 block mb-0.5">
                          Equipment Serial Numbers (Comma-separated)
                        </label>
                        <input
                          type="text"
                          value={l.serialNumbersStr}
                          onChange={(e) =>
                            handleUpdateLine(idx, { serialNumbersStr: e.target.value })
                          }
                          placeholder="e.g. SN-88291, SN-88292, SN-88293..."
                          className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-mono"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg shadow-xs"
            >
              Record Goods Receipt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

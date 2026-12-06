import React, { useState } from 'react';
import { X, Plus, Trash2, Briefcase } from 'lucide-react';
import { PurchaseOrder, PurchaseRequisition } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { purchaseOrderService } from '../../../services/procurement/purchaseOrderService';
import { vendorService } from '../../../services/procurement/vendorService';
import { inventoryService } from '../../../services/operations/inventoryService';
import { assetService } from '../../../services/operations/assetService';
import { MoneyUtil } from '../../../utils/money';

interface PurchaseOrderCreateModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  requisition?: PurchaseRequisition;
  onClose: () => void;
  onCreated: (po: PurchaseOrder) => void;
}

interface TempPOLine {
  itemType: 'INVENTORY' | 'ASSET' | 'SERVICE';
  inventoryItemId?: string;
  assetClassId?: string;
  description: string;
  orderedQuantity: number;
  unit: string;
  unitPriceMajor: number;
  taxAmountMajor: number;
  discountAmountMajor: number;
}

export const PurchaseOrderCreateModal: React.FC<PurchaseOrderCreateModalProps> = ({
  session,
  isOpen,
  requisition,
  onClose,
  onCreated,
}) => {
  const vendors = vendorService.getAllVendors({ status: 'ACTIVE' });
  const [vendorId, setVendorId] = useState(vendors[0]?.id || '');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [shippingLocationName, setShippingLocationName] = useState('Central Receiving Dock');
  const [paymentTermsReference, setPaymentTermsReference] = useState('Net 30 Days');
  const [notes, setNotes] = useState('');

  const [lines, setLines] = useState<TempPOLine[]>(
    requisition
      ? requisition.lines.map((rl) => ({
          itemType: rl.itemType === 'ASSET' ? 'ASSET' : 'INVENTORY',
          inventoryItemId: rl.inventoryItemId,
          assetClassId: rl.assetClassId,
          description: rl.description,
          orderedQuantity: rl.quantity,
          unit: rl.unitOfMeasure,
          unitPriceMajor: MoneyUtil.toMajorUnits(rl.estimatedUnitCost),
          taxAmountMajor: 0,
          discountAmountMajor: 0,
        }))
      : [
          {
            itemType: 'INVENTORY',
            description: '',
            orderedQuantity: 1,
            unit: 'EACH',
            unitPriceMajor: 0,
            taxAmountMajor: 0,
            discountAmountMajor: 0,
          },
        ]
  );

  if (!isOpen) return null;

  const handleAddLine = () => {
    setLines([
      ...lines,
      {
        itemType: 'INVENTORY',
        description: '',
        orderedQuantity: 1,
        unit: 'EACH',
        unitPriceMajor: 0,
        taxAmountMajor: 0,
        discountAmountMajor: 0,
      },
    ]);
  };

  const handleRemoveLine = (idx: number) => {
    if (lines.length <= 1) return;
    setLines(lines.filter((_, i) => i !== idx));
  };

  const handleUpdateLine = (idx: number, updates: Partial<TempPOLine>) => {
    const updated = [...lines];
    updated[idx] = { ...updated[idx], ...updates };
    setLines(updated);
  };

  const calculatedTotalMajor = lines.reduce(
    (acc, curr) =>
      acc +
      (curr.orderedQuantity || 0) * (curr.unitPriceMajor || 0) +
      (curr.taxAmountMajor || 0) -
      (curr.discountAmountMajor || 0),
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const vendor = vendors.find((v) => v.id === vendorId);
    if (!vendor) {
      alert('Please select an active vendor.');
      return;
    }

    try {
      const newPO = purchaseOrderService.createPurchaseOrder(
        {
          campusId: session?.campusId || 'campus_main',
          campusName: 'Main Campus',
          vendorId: vendor.id,
          vendorName: vendor.legalName,
          vendorCode: vendor.vendorCode,
          expectedDeliveryDate,
          shippingLocationId: 'loc_main_receiving_dock',
          shippingLocationName,
          paymentTermsReference,
          notes,
          requesterId: requisition?.requesterId,
          requesterName: requisition?.requesterName,
          departmentId: requisition?.departmentId,
          departmentName: requisition?.departmentName,
          lines: lines.map((l) => ({
            requisitionLineId: undefined,
            requisitionNumber: requisition?.requisitionNumber,
            itemType: l.itemType,
            inventoryItemId: l.inventoryItemId,
            assetClassId: l.assetClassId,
            description: l.description,
            orderedQuantity: l.orderedQuantity,
            unit: l.unit,
            unitPrice: MoneyUtil.toMinorUnits(l.unitPriceMajor),
            taxAmount: MoneyUtil.toMinorUnits(l.taxAmountMajor),
            discountAmount: MoneyUtil.toMinorUnits(l.discountAmountMajor),
          })),
        },
        session
      );

      onCreated(newPO);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error drafting PO');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Draft Purchase Order</h2>
              <p className="text-xs text-slate-500">
                Phase 18B: Immutable PO numbering (v1), line controls & vendor binding
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Select Supplier *</label>
              <select
                required
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs font-semibold"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vendorCode} — {v.legalName} ({v.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Expected Delivery Date *</label>
              <input
                type="date"
                required
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Payment Terms</label>
              <input
                type="text"
                value={paymentTermsReference}
                onChange={(e) => setPaymentTermsReference(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">Receiving Destination / Dock</label>
              <input
                type="text"
                value={shippingLocationName}
                onChange={(e) => setShippingLocationName(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Order Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Include packing slip with serial numbers..."
                className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs"
              />
            </div>
          </div>

          {/* Line items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Order Line Items ({lines.length})
              </h3>
              <button
                type="button"
                onClick={handleAddLine}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line
              </button>
            </div>

            <div className="space-y-2.5">
              {lines.map((l, idx) => (
                <div key={idx} className="p-3 border border-slate-200 rounded-xl bg-white shadow-2xs space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                    <span className="font-mono font-bold text-slate-500 text-[11px]">Line #{idx + 1}</span>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        className="text-rose-500 hover:text-rose-700 flex items-center gap-1 text-[11px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                    <div className="sm:col-span-3">
                      <label className="text-slate-400 block mb-0.5">Description *</label>
                      <input
                        type="text"
                        required
                        value={l.description}
                        onChange={(e) => handleUpdateLine(idx, { description: e.target.value })}
                        placeholder="Specification / model..."
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-medium"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-0.5">Qty *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={l.orderedQuantity}
                        onChange={(e) =>
                          handleUpdateLine(idx, { orderedQuantity: parseInt(e.target.value, 10) || 1 })
                        }
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-0.5">Unit Price ($) *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={l.unitPriceMajor}
                        onChange={(e) =>
                          handleUpdateLine(idx, { unitPriceMajor: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full p-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-0.5">Line Total</label>
                      <div className="p-1.5 font-bold text-slate-800 text-xs">
                        ${((l.orderedQuantity || 0) * (l.unitPriceMajor || 0)).toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-slate-500 text-xs">Committed Total: </span>
              <strong className="text-base font-bold text-slate-900 ml-1">
                ${calculatedTotalMajor.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs"
              >
                Draft Purchase Order
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

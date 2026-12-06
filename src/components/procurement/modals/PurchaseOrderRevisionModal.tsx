import React, { useState } from 'react';
import { X, RotateCw, AlertTriangle } from 'lucide-react';
import { PurchaseOrder } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { purchaseOrderService } from '../../../services/procurement/purchaseOrderService';

interface PurchaseOrderRevisionModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  purchaseOrder: PurchaseOrder;
  onClose: () => void;
  onRevised: (po: PurchaseOrder) => void;
}

export const PurchaseOrderRevisionModal: React.FC<PurchaseOrderRevisionModalProps> = ({
  session,
  isOpen,
  purchaseOrder: po,
  onClose,
  onRevised,
}) => {
  const [reason, setReason] = useState('');
  const [changeSummary, setChangeSummary] = useState('');
  const [updatedExpectedDate, setUpdatedExpectedDate] = useState(po.expectedDeliveryDate);
  const [updatedQuantities, setUpdatedQuantities] = useState<Record<string, number>>(
    po.lines.reduce((acc, l) => ({ ...acc, [l.id]: l.orderedQuantity }), {})
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || !changeSummary.trim()) {
      alert('Formal justification reason and change summary are mandatory for PO revision.');
      return;
    }

    try {
      const updatedLines = po.lines.map((l) => ({
        id: l.id,
        orderedQuantity: updatedQuantities[l.id] ?? l.orderedQuantity,
      }));

      const revised = purchaseOrderService.createRevision(
        po.id,
        {
          reason,
          changeSummary,
          updatedExpectedDeliveryDate: updatedExpectedDate,
          updatedLines,
        },
        session
      );

      onRevised(revised);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error executing revision');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <RotateCw className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Controlled PO Revision (Increment to v{po.version + 1})
              </h2>
              <p className="text-xs text-slate-500">
                Audited versioning for {po.purchaseOrderNumber}. Historical v{po.version} is preserved.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Formal Amendment Summary *</label>
            <input
              type="text"
              required
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              placeholder="e.g. Adjusted delivery date and updated quantity on line 1"
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Reason / Justification *</label>
            <textarea
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="State why this amendment was approved by supplier and procurement..."
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 text-xs h-16"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Updated Expected Delivery Date</label>
            <input
              type="date"
              value={updatedExpectedDate}
              onChange={(e) => setUpdatedExpectedDate(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Adjust Ordered Quantities</label>
            <div className="space-y-2 border border-slate-200 rounded-lg p-2.5 bg-slate-50/50">
              {po.lines.map((l) => (
                <div key={l.id} className="flex items-center justify-between p-2 rounded bg-white border border-slate-100">
                  <div className="max-w-xs truncate">
                    <div className="font-medium text-slate-800">{l.description}</div>
                    <div className="text-[10px] text-slate-400">
                      Already received: {l.receivedQuantity} {l.unit}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={l.receivedQuantity}
                      value={updatedQuantities[l.id] ?? l.orderedQuantity}
                      onChange={(e) =>
                        setUpdatedQuantities({
                          ...updatedQuantities,
                          [l.id]: parseInt(e.target.value, 10) || l.receivedQuantity,
                        })
                      }
                      className="w-20 p-1 border border-slate-200 rounded text-right font-bold text-xs"
                    />
                    <span className="text-slate-500 text-[11px]">{l.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              Publish Revision v{po.version + 1}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

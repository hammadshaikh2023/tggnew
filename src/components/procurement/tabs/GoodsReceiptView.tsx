import React, { useState } from 'react';
import {
  ArrowLeft,
  Truck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Package,
  Laptop,
  Layers,
  MapPin,
  Clock,
} from 'lucide-react';
import { GoodsReceipt } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { goodsReceivingService } from '../../../services/procurement/goodsReceivingService';

interface GoodsReceiptViewProps {
  goodsReceipt: GoodsReceipt;
  session?: UserSession | null;
  onBack: () => void;
  onRefresh: () => void;
  onOpenReturn?: (gr: GoodsReceipt) => void;
}

export const GoodsReceiptView: React.FC<GoodsReceiptViewProps> = ({
  goodsReceipt: initialGR,
  session,
  onBack,
  onRefresh,
  onOpenReturn,
}) => {
  const [gr, setGr] = useState<GoodsReceipt>(initialGR);

  const handlePostReceipt = () => {
    try {
      const updated = goodsReceivingService.postGoodsReceipt(gr.id, session);
      setGr({ ...updated });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error posting goods receipt');
    }
  };

  const hasRejectedOrDamaged = gr.lines.some((l) => l.damagedQuantity > 0 || l.rejectedQuantity > 0);

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-slate-100 transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Goods Receiving
        </button>

        <div className="flex items-center gap-2">
          {hasRejectedOrDamaged && onOpenReturn && (
            <button
              onClick={() => onOpenReturn(gr)}
              className="px-3.5 py-1.5 border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Return Damaged / Rejected Items
            </button>
          )}

          {gr.status !== 'POSTED' && (
            <button
              onClick={handlePostReceipt}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Post to Inventory & Asset Ledger
            </button>
          )}
        </div>
      </div>

      {/* Main GR Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="font-mono text-sm font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                {gr.goodsReceiptNumber}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  gr.status === 'POSTED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {gr.status}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  gr.inspectionStatus === 'ACCEPTED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : gr.inspectionStatus === 'PARTIALLY_ACCEPTED'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                Inspection: {gr.inspectionStatus.replace(/_/g, ' ')}
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900 mt-1">
              Consignment for PO: <span className="font-mono text-indigo-700">{gr.purchaseOrderNumber}</span>
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-3">
              <div>
                Intake Date: <strong className="text-slate-800">{gr.receivedDate}</strong>
              </div>
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                Dock: <strong className="text-slate-800">{gr.receivingLocationName}</strong>
              </div>
              <div>
                Received By: <strong className="text-slate-800">{gr.receivedByUserName}</strong>
              </div>
              {gr.vendorDeliveryReference && (
                <div>
                  Delivery Note: <strong className="font-mono text-slate-800">{gr.vendorDeliveryReference}</strong>
                </div>
              )}
            </div>

            {gr.inspectionNotes && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 mt-4 max-w-2xl">
                <strong>Inspection Findings:</strong> {gr.inspectionNotes}
              </div>
            )}
          </div>

          {/* Canonical Provenance Box */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-2 shrink-0 sm:min-w-64">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Canonical Provenance
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Inventory Sync:</span>
              <span className="font-bold text-slate-800">
                {gr.postedToInventoryAt ? 'POSTED TO LEDGER' : 'PENDING POST'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Asset Sync:</span>
              <span className="font-bold text-slate-800">
                {gr.postedAssetsAt ? 'REGISTERED IN MASTER' : 'PENDING REGISTRATION'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200">
              Idempotent ledger integration safeguards against duplicate stock inflation.
            </div>
          </div>
        </div>
      </div>

      {/* Item Lines Inspection Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Physically Inspected Line Consignments</h3>
          <span className="text-xs text-slate-500">{gr.lines.length} lines</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Description & Type</th>
                <th className="py-2.5 px-3 text-center">Ordered</th>
                <th className="py-2.5 px-3 text-center">Received</th>
                <th className="py-2.5 px-3 text-center">Accepted</th>
                <th className="py-2.5 px-3 text-center">Damaged / Rejected</th>
                <th className="py-2.5 px-3">Physical Condition</th>
                <th className="py-2.5 px-3">Discrepancy / Provenance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gr.lines.map((l, idx) => (
                <tr key={l.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-3 text-slate-400 font-mono">{idx + 1}</td>

                  <td className="py-3 px-3 max-w-xs">
                    <div className="font-semibold text-slate-900">{l.description}</div>
                    <div className="text-[10px] text-slate-500">
                      {l.itemType} {l.inventoryItemId && `(Inv: ${l.inventoryItemId})`}{' '}
                      {l.assetClassId && `(Asset Class: ${l.assetClassId})`}
                    </div>
                  </td>

                  <td className="py-3 px-3 text-center font-bold text-slate-700">
                    {l.orderedQuantity} {l.unit}
                  </td>

                  <td className="py-3 px-3 text-center font-bold text-slate-900">
                    {l.receivedQuantity}
                  </td>

                  <td className="py-3 px-3 text-center font-bold text-emerald-700">
                    {l.acceptedQuantity}
                  </td>

                  <td className="py-3 px-3 text-center">
                    {l.damagedQuantity + l.rejectedQuantity > 0 ? (
                      <span className="text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-full">
                        {l.damagedQuantity + l.rejectedQuantity} {l.unit}
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>

                  <td className="py-3 px-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        l.condition === 'NEW' || l.condition === 'GOOD'
                          ? 'bg-emerald-100 text-emerald-800'
                          : l.condition === 'DAMAGED' || l.condition === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {l.condition}
                    </span>
                  </td>

                  <td className="py-3 px-3 max-w-xs">
                    {l.discrepancyReason ? (
                      <div className="text-rose-700 font-medium text-[11px]">
                        Discrepancy: {l.discrepancyReason}
                      </div>
                    ) : (
                      <div className="text-slate-500 text-[11px]">
                        {l.inventoryMovementId && `Movement: ${l.inventoryMovementId}`}
                        {l.createdAssetIds && l.createdAssetIds.length > 0 && `Assets: ${l.createdAssetIds.join(', ')}`}
                        {!l.inventoryMovementId && (!l.createdAssetIds || l.createdAssetIds.length === 0) && 'Clean inspection'}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

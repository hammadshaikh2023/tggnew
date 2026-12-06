import React, { useState } from 'react';
import {
  ArrowLeft,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  History,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { InventoryItem } from '../../../types/assetInventory';
import { inventoryService } from '../../../services/operations/inventoryService';
import { UserSession } from '../../../types/auth';

interface InventoryItemProfileViewProps {
  item: InventoryItem;
  onBack: () => void;
  onOpenMovementModal: (item: InventoryItem, initialType?: 'ISSUE' | 'RECEIPT') => void;
  onOpenAdjustmentModal: (item: InventoryItem) => void;
  session?: UserSession | null;
}

export const InventoryItemProfileView: React.FC<InventoryItemProfileViewProps> = ({
  item: initialItem,
  onBack,
  onOpenMovementModal,
  onOpenAdjustmentModal,
  session,
}) => {
  const [item, setItem] = useState<InventoryItem>(initialItem);
  const movements = inventoryService.getMovements(item.id);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">{item.itemName}</h1>
              <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                {item.sku}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono">
              {item.itemCode} · {item.categoryName} · Campus: {item.campusName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenMovementModal(item, 'ISSUE')}
            className="px-3.5 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700 shadow-xs transition-colors flex items-center gap-1.5"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            Issue Stock
          </button>
          <button
            onClick={() => onOpenMovementModal(item, 'RECEIPT')}
            className="px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 shadow-xs transition-colors flex items-center gap-1.5"
          >
            <ArrowDownRight className="w-3.5 h-3.5" />
            Receive Stock
          </button>
          <button
            onClick={() => onOpenAdjustmentModal(item)}
            className="px-3.5 py-2 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Adjust
          </button>
        </div>
      </div>

      {/* Item Overview & Thresholds */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Available Stock */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-semibold uppercase text-slate-400 block tracking-wider">
            Available On Hand
          </span>
          <div className="text-3xl font-black text-slate-900 font-mono">
            {item.currentAvailableStock}{' '}
            <span className="text-xs font-normal text-slate-500">{item.unitOfMeasure}</span>
          </div>
          <div className="pt-2">
            <span
              className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-md uppercase ${
                item.stockStatus === 'NORMAL'
                  ? 'bg-emerald-100 text-emerald-800'
                  : item.stockStatus === 'LOW'
                  ? 'bg-amber-100 text-amber-800'
                  : item.stockStatus === 'CRITICAL'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-slate-200 text-slate-800'
              }`}
            >
              {item.stockStatus.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Reorder Level */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-semibold uppercase text-slate-400 block tracking-wider">
            Reorder Level
          </span>
          <div className="text-2xl font-bold text-slate-800 font-mono">
            {item.reorderLevel}{' '}
            <span className="text-xs font-normal text-slate-500">{item.unitOfMeasure}</span>
          </div>
          <p className="text-[11px] text-slate-500">Replenishment trigger point</p>
        </div>

        {/* Min / Max Range */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-semibold uppercase text-slate-400 block tracking-wider">
            Min / Max Band
          </span>
          <div className="text-2xl font-bold text-slate-800 font-mono">
            {item.minimumStock} - {item.maximumStock}
          </div>
          <p className="text-[11px] text-slate-500">Configured safety boundaries</p>
        </div>

        {/* Valuation Reference */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-semibold uppercase text-slate-400 block tracking-wider">
            Unit Cost Reference
          </span>
          <div className="text-2xl font-bold text-slate-800 font-mono">
            ${item.unitCostReference?.toFixed(2) || '0.00'}
          </div>
          <p className="text-[11px] text-slate-500">Per {item.unitOfMeasure} reference cost</p>
        </div>
      </div>

      {/* Movement Ledger Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-700" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Authoritative Stock Movement Ledger ({movements.length} Transactions)
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">Immutable chronological audit trail</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Movement Type</th>
                <th className="py-2.5 px-3">Quantity</th>
                <th className="py-2.5 px-3">Balance After</th>
                <th className="py-2.5 px-3">Locations / Attributions</th>
                <th className="py-2.5 px-3">Reason & Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No movements recorded for this inventory item.
                  </td>
                </tr>
              ) : (
                movements.map((mov) => (
                  <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                      {mov.timestamp.replace('T', ' ').substring(0, 16)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md ${
                          mov.movementType === 'RECEIPT' || mov.movementType === 'TRANSFER_IN'
                            ? 'bg-emerald-100 text-emerald-800'
                            : mov.movementType === 'ISSUE' || mov.movementType === 'TRANSFER_OUT'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {mov.movementType}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">
                      {mov.movementType === 'RECEIPT' || mov.movementType === 'TRANSFER_IN' ? '+' : '-'}
                      {mov.quantity} {mov.unitOfMeasure}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-slate-700">
                      {mov.balanceAfter} {mov.unitOfMeasure}
                    </td>
                    <td className="py-3 px-3 text-slate-600 text-[11px]">
                      {mov.recipientDepartmentName && (
                        <div>
                          Dept: <strong className="text-slate-800">{mov.recipientDepartmentName}</strong>
                        </div>
                      )}
                      {mov.sourceLocationName && (
                        <div>
                          From: <span className="text-slate-500">{mov.sourceLocationName}</span>
                        </div>
                      )}
                      {mov.destinationLocationName && (
                        <div>
                          To: <span className="text-slate-500">{mov.destinationLocationName}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-[11px]">
                      <div className="font-medium text-slate-900">{mov.reason}</div>
                      <div className="text-slate-400 font-mono">
                        By {mov.actorUserName} {mov.referenceDocNumber && `· Ref: ${mov.referenceDocNumber}`}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

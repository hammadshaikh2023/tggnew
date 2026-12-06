import React, { useState } from 'react';
import {
  Truck,
  Search,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  PackageCheck,
  RotateCcw,
} from 'lucide-react';
import { GoodsReceipt, PurchaseOrder } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { goodsReceivingService } from '../../../services/procurement/goodsReceivingService';

interface GoodsReceivingDashboardProps {
  session?: UserSession | null;
  onSelectReceipt: (gr: GoodsReceipt) => void;
  onOpenCreateReceipt: (po?: PurchaseOrder) => void;
  onNavigateTab: (tab: any) => void;
}

export const GoodsReceivingDashboard: React.FC<GoodsReceivingDashboardProps> = ({
  session,
  onSelectReceipt,
  onOpenCreateReceipt,
  onNavigateTab,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const receipts = goodsReceivingService.getAllGoodsReceipts({
    search,
    status: statusFilter || undefined,
  });

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search GR #, PO #, delivery ref, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="RECEIVING">Receiving</option>
            <option value="INSPECTION">Inspection</option>
            <option value="ACCEPTED">Accepted (Unposted)</option>
            <option value="POSTED">Posted to Stock/Assets</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateTab('returns')}
            className="px-3 py-1.5 border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Returns to Vendor
          </button>
          <button
            onClick={() => onOpenCreateReceipt()}
            className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Log Delivery Consignment
          </button>
        </div>
      </div>

      {/* Receipts Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3.5">Goods Receipt #</th>
                <th className="py-3 px-3.5">Purchase Order Ref</th>
                <th className="py-3 px-3.5">Intake Date & Receiver</th>
                <th className="py-3 px-3.5">Receiving Dock / Store</th>
                <th className="py-3 px-3.5">Inspection Status</th>
                <th className="py-3 px-3.5">Operational Status</th>
                <th className="py-3 px-3.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {receipts.map((gr) => {
                const totalAccepted = gr.lines.reduce((acc, curr) => acc + curr.acceptedQuantity, 0);
                const totalDamaged = gr.lines.reduce((acc, curr) => acc + curr.damagedQuantity, 0);

                return (
                  <tr
                    key={gr.id}
                    onClick={() => onSelectReceipt(gr)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3.5">
                      <div className="font-mono font-bold text-slate-900">{gr.goodsReceiptNumber}</div>
                      {gr.vendorDeliveryReference && (
                        <div className="text-[10px] text-slate-400">DN: {gr.vendorDeliveryReference}</div>
                      )}
                    </td>

                    <td className="py-3 px-3.5 font-mono font-semibold text-indigo-700">
                      {gr.purchaseOrderNumber}
                    </td>

                    <td className="py-3 px-3.5">
                      <div>{gr.receivedDate}</div>
                      <div className="text-[11px] text-slate-500">{gr.receivedByUserName}</div>
                    </td>

                    <td className="py-3 px-3.5 font-medium text-slate-800">
                      {gr.receivingLocationName}
                    </td>

                    <td className="py-3 px-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          gr.inspectionStatus === 'ACCEPTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : gr.inspectionStatus === 'PARTIALLY_ACCEPTED'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {gr.inspectionStatus.replace(/_/g, ' ')}
                      </span>
                      {totalDamaged > 0 && (
                        <div className="text-[10px] text-rose-600 font-semibold mt-0.5">
                          {totalDamaged} damaged units
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          gr.status === 'POSTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {gr.status}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 text-center">
                      <span className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center justify-center gap-0.5">
                        Inspect & Post <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

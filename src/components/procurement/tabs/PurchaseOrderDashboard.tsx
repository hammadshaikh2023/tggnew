import React, { useState } from 'react';
import {
  Briefcase,
  Search,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  FileCheck2,
  Printer,
  RotateCw,
} from 'lucide-react';
import { PurchaseOrder } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { purchaseOrderService } from '../../../services/procurement/purchaseOrderService';
import { MoneyUtil } from '../../../utils/money';

interface PurchaseOrderDashboardProps {
  session?: UserSession | null;
  onSelectPO: (po: PurchaseOrder) => void;
  onOpenCreatePO: () => void;
  onOpenPrintPO: (po: PurchaseOrder) => void;
}

export const PurchaseOrderDashboard: React.FC<PurchaseOrderDashboardProps> = ({
  session,
  onSelectPO,
  onOpenCreatePO,
  onOpenPrintPO,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const purchaseOrders = purchaseOrderService.getAllPurchaseOrders({
    search,
    status: statusFilter || undefined,
  });

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search PO #, vendor, billing ref..."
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
            <option value="DRAFT">Draft</option>
            <option value="APPROVED">Approved</option>
            <option value="ISSUED">Issued</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="PARTIALLY_RECEIVED">Partially Received</option>
            <option value="FULLY_RECEIVED">Fully Received</option>
            <option value="CLOSED">Closed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <button
          onClick={onOpenCreatePO}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Draft Purchase Order
        </button>
      </div>

      {/* PO Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3.5">PO Number & Ver</th>
                <th className="py-3 px-3.5">Vendor</th>
                <th className="py-3 px-3.5">Issue & Expected Delivery</th>
                <th className="py-3 px-3.5">Quantities (Ord / Rec)</th>
                <th className="py-3 px-3.5">Status</th>
                <th className="py-3 px-3.5 text-right">Committed Value</th>
                <th className="py-3 px-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseOrders.map((po) => {
                const totalOrdered = po.lines.reduce((acc, curr) => acc + curr.orderedQuantity, 0);
                const totalAccepted = po.lines.reduce((acc, curr) => acc + curr.acceptedQuantity, 0);
                const isOverdue =
                  po.expectedDeliveryDate < todayStr &&
                  (po.status === 'ISSUED' || po.status === 'ACKNOWLEDGED' || po.status === 'PARTIALLY_RECEIVED');

                return (
                  <tr
                    key={po.id}
                    onClick={() => onSelectPO(po)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3.5">
                      <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                        {po.purchaseOrderNumber}
                        <span className="font-sans text-[10px] font-bold px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded">
                          v{po.version}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">Buyer: {po.buyerUserName}</div>
                    </td>

                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-slate-900">{po.vendorName}</div>
                      <div className="text-[10px] font-mono text-slate-400">{po.vendorCode}</div>
                    </td>

                    <td className="py-3 px-3.5">
                      <div>Issued: {po.issueDate}</div>
                      <div className={`text-[11px] ${isOverdue ? 'text-rose-600 font-bold' : 'text-slate-500'}`}>
                        Due: {po.expectedDeliveryDate} {isOverdue && '(Overdue)'}
                      </div>
                    </td>

                    <td className="py-3 px-3.5">
                      <div className="font-medium text-slate-800">
                        {totalAccepted} / {totalOrdered} items
                      </div>
                      <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                        <div
                          className="bg-emerald-600 h-full rounded-full"
                          style={{
                            width: `${totalOrdered > 0 ? Math.min(100, Math.round((totalAccepted / totalOrdered) * 100)) : 0}%`,
                          }}
                        />
                      </div>
                    </td>

                    <td className="py-3 px-3.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          po.status === 'CLOSED'
                            ? 'bg-slate-100 text-slate-700'
                            : po.status === 'FULLY_RECEIVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : po.status === 'PARTIALLY_RECEIVED'
                            ? 'bg-teal-100 text-teal-800'
                            : po.status === 'ACKNOWLEDGED' || po.status === 'ISSUED'
                            ? 'bg-sky-100 text-sky-800'
                            : po.status === 'APPROVED'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {po.status.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 text-right font-bold text-slate-900">
                      {MoneyUtil.format(po.total, po.currency)}
                    </td>

                    <td className="py-3 px-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => onOpenPrintPO(po)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800"
                          title="Print PO Document"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onSelectPO(po)}
                          className="px-2 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center"
                        >
                          Details <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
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

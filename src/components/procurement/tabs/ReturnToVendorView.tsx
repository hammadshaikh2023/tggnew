import React, { useState } from 'react';
import { RotateCcw, Search, Plus, Truck, CheckCircle2, ChevronRight, AlertTriangle } from 'lucide-react';
import { ReturnToVendor, GoodsReceipt } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { goodsReceivingService } from '../../../services/procurement/goodsReceivingService';

interface ReturnToVendorViewProps {
  session?: UserSession | null;
  onOpenCreateReturn?: (gr?: GoodsReceipt) => void;
}

export const ReturnToVendorView: React.FC<ReturnToVendorViewProps> = ({
  session,
  onOpenCreateReturn,
}) => {
  const [search, setSearch] = useState('');
  const returns = goodsReceivingService.getAllReturns({ search });

  const handleUpdateStatus = (returnId: string, status: any) => {
    try {
      goodsReceivingService.updateReturnStatus(returnId, status, session);
      window.location.reload(); // Quick refresh or trigger state
    } catch (err: any) {
      alert(err.message || 'Error updating return');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md w-full sm:w-auto">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search return #, GR #, vendor, tracking ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:bg-white"
          />
        </div>

        {onOpenCreateReturn && (
          <button
            onClick={() => onOpenCreateReturn()}
            className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Create Vendor Return
          </button>
        )}
      </div>

      {/* Returns List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {returns.map((ret) => (
          <div key={ret.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {ret.returnNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        ret.status === 'COMPLETED' || ret.status === 'RETURNED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ret.status === 'APPROVED'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ret.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm mt-1">{ret.vendorName}</h3>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-600 my-2 space-y-1">
                <div>Source GR: <strong className="font-mono text-slate-800">{ret.goodsReceiptNumber}</strong></div>
                <div>Source PO: <strong className="font-mono text-slate-800">{ret.purchaseOrderNumber}</strong></div>
                {ret.carrierReference && (
                  <div>Carrier / RMA: <span className="text-slate-800">{ret.carrierReference}</span></div>
                )}
                {ret.trackingNumber && (
                  <div>Tracking: <span className="font-mono text-slate-800">{ret.trackingNumber}</span></div>
                )}
              </div>

              <div className="text-xs text-slate-700 my-2">
                <strong>Reason:</strong> {ret.reasonSummary}
              </div>

              <div className="space-y-1 text-xs">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Returned Items ({ret.lines.length})
                </div>
                {ret.lines.map((l) => (
                  <div key={l.id} className="p-2 bg-slate-50 rounded border border-slate-100 flex justify-between">
                    <span className="font-medium text-slate-800">{l.description}</span>
                    <span className="font-bold text-rose-700">{l.quantity} {l.unit}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-4 flex items-center justify-between text-xs">
              <span className="text-slate-400 text-[11px]">Date: {ret.returnDate}</span>
              {ret.status === 'REQUESTED' && (
                <button
                  onClick={() => handleUpdateStatus(ret.id, 'APPROVED')}
                  className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold"
                >
                  Approve Return
                </button>
              )}
            </div>
          </div>
        ))}

        {returns.length === 0 && (
          <div className="col-span-2 text-center py-12 bg-white rounded-xl border border-slate-200 text-xs text-slate-400">
            No return-to-vendor records logged.
          </div>
        )}
      </div>
    </div>
  );
};

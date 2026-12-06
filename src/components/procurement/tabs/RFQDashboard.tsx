import React, { useState } from 'react';
import { Send, Search, Plus, Clock, Users, ChevronRight, FileText, CheckCircle2 } from 'lucide-react';
import { RequestForQuotation, PurchaseRequisition } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { rfqQuotationService } from '../../../services/procurement/rfqQuotationService';

interface RFQDashboardProps {
  session?: UserSession | null;
  onOpenCreateRFQ: (req?: PurchaseRequisition) => void;
  onViewQuotes: (rfq: RequestForQuotation) => void;
  onCompareQuotes: (rfq: RequestForQuotation) => void;
}

export const RFQDashboard: React.FC<RFQDashboardProps> = ({
  session,
  onOpenCreateRFQ,
  onViewQuotes,
  onCompareQuotes,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const rfqs = rfqQuotationService.getAllRFQs({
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
              placeholder="Search RFQ #, requisition #, title..."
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
            <option value="ISSUED">Issued</option>
            <option value="RESPONSES_RECEIVED">Responses Received</option>
            <option value="CLOSED">Closed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <button
          onClick={() => onOpenCreateRFQ()}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Issue RFQ
        </button>
      </div>

      {/* RFQ Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rfqs.map((rfq) => {
          const submittedCount = rfq.invitedVendors.filter((v) => v.responseStatus === 'SUBMITTED').length;
          const totalInvited = rfq.invitedVendors.length;

          return (
            <div
              key={rfq.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {rfq.rfqNumber}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          rfq.status === 'CLOSED'
                            ? 'bg-slate-100 text-slate-700'
                            : rfq.status === 'RESPONSES_RECEIVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {rfq.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm mt-1.5">{rfq.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Req Ref: <strong className="text-slate-700">{rfq.requisitionNumber}</strong>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 my-3 p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Issue Date</span>
                    <span className="font-semibold text-slate-800">{rfq.issueDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Response Deadline</span>
                    <span className="font-semibold text-slate-800">{rfq.responseDeadline}</span>
                  </div>
                </div>

                {/* Invited Vendors List */}
                <div className="space-y-1.5 text-xs">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                    <span>Invited Bidders ({totalInvited})</span>
                    <span className="text-emerald-700 font-semibold">{submittedCount} Submitted</span>
                  </div>
                  <div className="space-y-1">
                    {rfq.invitedVendors.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between p-2 rounded-md bg-slate-50/80 border border-slate-100"
                      >
                        <span className="font-medium text-slate-800 truncate">{v.vendorName}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            v.responseStatus === 'SUBMITTED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {v.responseStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-end gap-2">
                <button
                  onClick={() => onViewQuotes(rfq)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  View Bids ({submittedCount})
                </button>
                {submittedCount >= 2 && (
                  <button
                    onClick={() => onCompareQuotes(rfq)}
                    className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                  >
                    Compare Quotes <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  DollarSign,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Building,
  Layers,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import {
  AssetCapitalizationRecord,
  CapitalizationStatus,
} from '../../../types/fixedAssetAccounting';
import { capitalizationService } from '../../../services/fixedAssetAccounting/capitalizationService';
import { UserSession } from '../../../types/auth';

interface CapitalizationTabProps {
  session: UserSession;
  selectedCampusId: string;
  onOpenCreateModal: () => void;
  onSuccess: () => void;
}

export const CapitalizationTab: React.FC<CapitalizationTabProps> = ({
  session,
  selectedCampusId,
  onOpenCreateModal,
  onSuccess,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [reviewRecord, setReviewRecord] = useState<AssetCapitalizationRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  const records = capitalizationService.getRecords(
    session.organizationId,
    selectedCampusId === 'all' ? undefined : selectedCampusId,
    statusFilter === 'all' ? undefined : (statusFilter as CapitalizationStatus),
    searchQuery
  );

  const handleApprove = (recordId: string) => {
    const res = capitalizationService.approveAndCapitalize(
      recordId,
      session.fullName,
      'Approved capitalization with automatic balanced General Ledger journal posting'
    );
    if (res.success) {
      setReviewRecord(null);
      onSuccess();
    }
  };

  const handleReject = () => {
    if (!reviewRecord || !rejectReason.trim()) return;
    const res = capitalizationService.rejectCapitalization(reviewRecord.id, rejectReason, session.fullName);
    if (res.success) {
      setShowRejectModal(false);
      setReviewRecord(null);
      setRejectReason('');
      onSuccess();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Asset Capitalization Management</h2>
          <p className="text-xs text-slate-400">
            Review qualifying asset acquisitions, aggregate multi-component capitalized costs, and post balanced journals
          </p>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 self-start md:self-auto"
        >
          <DollarSign className="w-3.5 h-3.5" />
          + New Capitalization Request
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by record #, asset, PO/invoice..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Capitalization Statuses</option>
            <option value="SUBMITTED">Pending Approval (Submitted)</option>
            <option value="CAPITALIZED">Capitalized & Posted</option>
            <option value="DRAFT">Draft</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        <div className="flex items-center justify-end text-xs text-slate-400">
          Showing <strong className="text-white mx-1">{records.length}</strong> records
        </div>
      </div>

      {/* Capitalization Records List */}
      <div className="space-y-4">
        {records.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-500 text-xs">
            No asset capitalization records found matching the filter criteria.
          </div>
        ) : (
          records.map((r) => (
            <div
              key={r.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all space-y-4"
            >
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {r.recordNumber}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                        {r.assetNumber}
                      </span>
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${
                          r.status === 'CAPITALIZED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : r.status === 'SUBMITTED'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : r.status === 'REJECTED'
                            ? 'bg-red-500/10 text-red-400 border-red-500/30'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-1">{r.assetName}</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{r.assetClassName}</span>
                      <span>•</span>
                      <span>{r.campusName}</span>
                      {r.vendorName && (
                        <>
                          <span>•</span>
                          <span>Vendor: {r.vendorName}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Total Capitalized Amount</span>
                  <span className="text-xl font-bold font-mono text-emerald-400">
                    ${(r.totalCapitalizedAmountMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                  <span className="text-xs text-slate-500 block">
                    Base: ${(r.acquisitionCostMinor / 100).toLocaleString()} + Addl: ${(r.additionalCapitalizedCostMinor / 100).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Cost Components Breakdown */}
              <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-850">
                <span className="text-[11px] font-semibold text-slate-400 block mb-2 uppercase tracking-wider">
                  Cost Components Included in Capital Base ({r.costComponents.length})
                </span>
                <div className="divide-y divide-slate-850 text-xs">
                  {r.costComponents.map((c) => (
                    <div key={c.id} className="py-1.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300 font-medium">{c.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400">
                          {c.sourceType} • {c.sourceReference}
                        </span>
                      </div>
                      <span className="font-mono text-slate-200">
                        ${(c.amountMinor / 100).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action and Audit Ribbon */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400 flex-wrap gap-2">
                <div className="flex items-center gap-4">
                  <span>Submitted by <strong>{r.submittedBy}</strong></span>
                  {r.journalEntryNumber && (
                    <span className="text-emerald-400 font-mono flex items-center gap-1">
                      GL Journal: {r.journalEntryNumber} ✓
                    </span>
                  )}
                </div>

                {r.status === 'SUBMITTED' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setReviewRecord(r);
                        setShowRejectModal(true);
                      }}
                      className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg font-semibold transition-colors"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApprove(r.id)}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition-colors shadow-lg shadow-emerald-600/20"
                    >
                      Approve & Capitalize to GL
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && reviewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-white">Reject Capitalization Request</h3>
            <p className="text-xs text-slate-400">
              Please enter the reason for rejecting {reviewRecord.recordNumber} ({reviewRecord.assetName}).
            </p>
            <textarea
              rows={3}
              placeholder="e.g. Invoice documentation incomplete, does not meet capital criteria..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium"
              >
                Cancel
              </button>
              <button
                disabled={!rejectReason.trim()}
                onClick={handleReject}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

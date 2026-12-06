import React, { useState } from 'react';
import {
  ArrowLeft,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  XCircle,
  Briefcase,
  Layers,
  Send,
  Building,
  User,
  ShieldCheck,
} from 'lucide-react';
import { PurchaseRequisition, RequisitionStatus } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { requisitionService } from '../../../services/procurement/requisitionService';
import { MoneyUtil } from '../../../utils/money';

interface PurchaseRequisitionViewProps {
  requisition: PurchaseRequisition;
  session?: UserSession | null;
  onBack: () => void;
  onRefresh: () => void;
  onDraftPO?: (req: PurchaseRequisition) => void;
  onCreateRFQ?: (req: PurchaseRequisition) => void;
}

export const PurchaseRequisitionView: React.FC<PurchaseRequisitionViewProps> = ({
  requisition: initialReq,
  session,
  onBack,
  onRefresh,
  onDraftPO,
  onCreateRFQ,
}) => {
  const [req, setReq] = useState<PurchaseRequisition>(initialReq);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const isRequester = session?.userId === req.requesterId;
  const canApprove =
    (session?.activeRole === 'super_admin' ||
      session?.activeRole === 'school_admin' ||
      session?.activeRole === 'principal' ||
      session?.activeRole === 'academic_coordinator') &&
    (!isRequester || session?.activeRole === 'super_admin');

  const handleSubmit = () => {
    try {
      const updated = requisitionService.submitRequisition(req.id, session);
      setReq({ ...updated });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error submitting requisition');
    }
  };

  const handleApprove = () => {
    try {
      const updated = requisitionService.approveRequisition(req.id, { stageName: 'Departmental Head Approval' }, session);
      setReq({ ...updated });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error approving requisition');
    }
  };

  const handleReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnReason.trim()) return;
    try {
      const updated = requisitionService.returnRequisition(req.id, returnReason, session);
      setReq({ ...updated });
      setIsReturnModalOpen(false);
      setReturnReason('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error returning requisition');
    }
  };

  const handleReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    try {
      const updated = requisitionService.rejectRequisition(req.id, rejectReason, session);
      setReq({ ...updated });
      setIsRejectModalOpen(false);
      setRejectReason('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error rejecting requisition');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Requisitions
        </button>

        {/* Workflow Action Buttons */}
        <div className="flex items-center gap-2">
          {req.status === 'DRAFT' && (
            <button
              onClick={handleSubmit}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Submit Requisition
            </button>
          )}

          {req.status === 'RETURNED' && isRequester && (
            <button
              onClick={handleSubmit}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Re-Submit Revised Request
            </button>
          )}

          {(req.status === 'SUBMITTED' || req.status === 'UNDER_REVIEW') && (
            <>
              {isRequester && session?.activeRole !== 'super_admin' && (
                <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                  Self-approval restricted by segregation of duties
                </span>
              )}
              {canApprove && (
                <>
                  <button
                    onClick={() => setIsReturnModalOpen(true)}
                    className="px-3 py-1.5 border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Return for Revision
                  </button>
                  <button
                    onClick={() => setIsRejectModalOpen(true)}
                    className="px-3 py-1.5 border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button
                    onClick={handleApprove}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve Requisition
                  </button>
                </>
              )}
            </>
          )}

          {req.status === 'APPROVED' && (
            <div className="flex items-center gap-2">
              {onCreateRFQ && (
                <button
                  onClick={() => onCreateRFQ(req)}
                  className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Sourcing RFQ
                </button>
              )}
              {onDraftPO && (
                <button
                  onClick={() => onDraftPO(req)}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Briefcase className="w-3.5 h-3.5" /> Create Purchase Order
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Returned / Rejected Banner Notice */}
      {req.returnedReason && req.status === 'RETURNED' && (
        <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-purple-600" />
            <span>Requisition Returned for Modification</span>
          </div>
          <p className="text-purple-800">{req.returnedReason}</p>
        </div>
      )}

      {req.rejectionReason && req.status === 'REJECTED' && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <XCircle className="w-4 h-4 text-rose-600" />
            <span>Requisition Formally Rejected</span>
          </div>
          <p className="text-rose-800">{req.rejectionReason}</p>
        </div>
      )}

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                {req.requisitionNumber}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  req.status === 'APPROVED' || req.status === 'ORDERED' || req.status === 'COMPLETED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : req.status === 'SUBMITTED' || req.status === 'UNDER_REVIEW'
                    ? 'bg-amber-100 text-amber-800'
                    : req.status === 'RETURNED'
                    ? 'bg-purple-100 text-purple-800'
                    : req.status === 'REJECTED' || req.status === 'CANCELLED'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {req.status}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  req.priority === 'URGENT'
                    ? 'bg-rose-100 text-rose-800'
                    : req.priority === 'HIGH'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {req.priority} Priority
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900">{req.purpose}</h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-3">
              <div className="flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                <span>{req.departmentName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{req.requesterName} ({String(req.requesterRole)})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Required by: <strong>{req.requiredDate}</strong></span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-2 shrink-0 sm:min-w-64">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Budget & Funding Reference
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Budget Code:</span>
              <span className="font-mono text-slate-800 font-semibold">{req.budgetCode || 'Unassigned'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Cost Center:</span>
              <span className="font-semibold text-slate-800">{req.costCenter || 'Campus Operations'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Budget Status:</span>
              <span
                className={`font-bold ${
                  req.budgetStatus === 'AVAILABLE' ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {req.budgetStatus}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-slate-600 font-semibold">Estimated Total:</span>
              <span className="text-base font-bold text-slate-900">
                {MoneyUtil.format(req.estimatedTotal, req.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Requested Items & Specifications</h3>
          <span className="text-xs text-slate-500">{req.lines.length} lines</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3.5">#</th>
                <th className="py-2.5 px-3.5">Item Type</th>
                <th className="py-2.5 px-3.5">Description & Specification</th>
                <th className="py-2.5 px-3.5 text-center">Quantity</th>
                <th className="py-2.5 px-3.5 text-right">Est. Unit Price</th>
                <th className="py-2.5 px-3.5 text-right">Line Total</th>
                <th className="py-2.5 px-3.5">Destination</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {req.lines.map((l, idx) => (
                <tr key={l.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-3.5 text-slate-400 font-mono">{idx + 1}</td>
                  <td className="py-3 px-3.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        l.itemType === 'ASSET'
                          ? 'bg-purple-100 text-purple-800'
                          : l.itemType === 'INVENTORY'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {l.itemType}
                    </span>
                    {l.assetClassName && (
                      <div className="text-[10px] text-slate-500 mt-0.5">{l.assetClassName}</div>
                    )}
                    {l.inventoryItemCode && (
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">{l.inventoryItemCode}</div>
                    )}
                  </td>
                  <td className="py-3 px-3.5 max-w-sm">
                    <div className="font-semibold text-slate-900">{l.description}</div>
                    {l.notes && <div className="text-[11px] text-slate-500 mt-0.5">{l.notes}</div>}
                    {l.preferredVendorName && (
                      <div className="text-[10px] text-indigo-600 mt-0.5">
                        Preferred Vendor: {l.preferredVendorName}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3.5 text-center font-bold text-slate-900">
                    {l.quantity} {l.unitOfMeasure}
                  </td>
                  <td className="py-3 px-3.5 text-right font-medium text-slate-700">
                    {MoneyUtil.format(l.estimatedUnitCost, req.currency)}
                  </td>
                  <td className="py-3 px-3.5 text-right font-bold text-slate-900">
                    {MoneyUtil.format(l.estimatedTotal, req.currency)}
                  </td>
                  <td className="py-3 px-3.5 text-slate-600">
                    {l.destinationLocationName || 'General Campus'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approval Audit Trail */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Multi-Tier Approval Chain & Audit Trail
        </h3>

        <div className="space-y-3">
          {req.approvalHistory.map((app) => (
            <div key={app.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-start justify-between text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{app.stageName}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      app.decision === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : app.decision === 'RETURNED'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {app.decision}
                  </span>
                </div>
                <div className="text-slate-600 mt-1">
                  Actor: <strong className="text-slate-800">{app.actorUserName}</strong> ({String(app.actorRole)})
                </div>
                {app.comments && <div className="text-slate-500 mt-0.5 italic">"{app.comments}"</div>}
              </div>
              <div className="text-slate-400 text-[11px] shrink-0">
                {new Date(app.timestamp).toLocaleString()}
              </div>
            </div>
          ))}

          {req.approvalHistory.length === 0 && (
            <div className="text-xs text-slate-400 py-3 text-center">
              No formal approval decisions recorded yet. Requisition is currently in {req.status} stage.
            </div>
          )}
        </div>
      </div>

      {/* Modal: Return Requisition */}
      {isReturnModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleReturn} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Return Requisition to Requester</h3>
            <p className="text-xs text-slate-500 mb-4">
              State the specific revisions, budget corrections, or specification clarifications required.
            </p>
            <div className="text-xs">
              <label className="font-semibold text-slate-700 block mb-1">Return Reason / Feedback *</label>
              <textarea
                required
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="e.g. Please clarify if laptops require on-site 3-year warranty..."
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-slate-50 h-24"
              />
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsReturnModalOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold"
              >
                Return Requisition
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Reject Requisition */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleReject} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Formal Requisition Rejection</h3>
            <p className="text-xs text-slate-500 mb-4">
              State the formal operational justification for declining this purchase request.
            </p>
            <div className="text-xs">
              <label className="font-semibold text-slate-700 block mb-1">Rejection Reason *</label>
              <textarea
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Out of scope for current fiscal quarter..."
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-slate-50 h-24"
              />
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

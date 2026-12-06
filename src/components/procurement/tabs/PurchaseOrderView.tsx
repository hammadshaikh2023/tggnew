import React, { useState } from 'react';
import {
  ArrowLeft,
  Printer,
  CheckCircle2,
  Clock,
  Briefcase,
  Layers,
  Send,
  Building,
  RotateCw,
  AlertTriangle,
  FileCheck,
  ShieldCheck,
  XCircle,
  Truck,
} from 'lucide-react';
import { PurchaseOrder, AcknowledgementStatus } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { purchaseOrderService } from '../../../services/procurement/purchaseOrderService';
import { MoneyUtil } from '../../../utils/money';

interface PurchaseOrderViewProps {
  purchaseOrder: PurchaseOrder;
  session?: UserSession | null;
  onBack: () => void;
  onRefresh: () => void;
  onOpenPrint: (po: PurchaseOrder) => void;
  onOpenRevision: (po: PurchaseOrder) => void;
  onReceiveGoods?: (po: PurchaseOrder) => void;
}

export const PurchaseOrderView: React.FC<PurchaseOrderViewProps> = ({
  purchaseOrder: initialPO,
  session,
  onBack,
  onRefresh,
  onOpenPrint,
  onOpenRevision,
  onReceiveGoods,
}) => {
  const [po, setPo] = useState<PurchaseOrder>(initialPO);
  const [activeSubTab, setActiveSubTab] = useState<'lines' | 'revisions' | 'closeout'>('lines');
  const [isAckModalOpen, setIsAckModalOpen] = useState(false);
  const [ackStatus, setAckStatus] = useState<AcknowledgementStatus>('ACKNOWLEDGED');

  const isBuyer = session?.userId === po.buyerUserId;
  const canApprove =
    (session?.activeRole === 'super_admin' ||
      session?.activeRole === 'school_admin' ||
      session?.activeRole === 'principal') &&
    (!isBuyer || session?.activeRole === 'super_admin');

  const handleApprove = () => {
    try {
      const updated = purchaseOrderService.approvePurchaseOrder(po.id, session);
      setPo({ ...updated });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error approving PO');
    }
  };

  const handleIssue = () => {
    try {
      const updated = purchaseOrderService.issuePurchaseOrder(po.id, session);
      setPo({ ...updated });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error issuing PO');
    }
  };

  const handleRecordAck = () => {
    try {
      const updated = purchaseOrderService.recordAcknowledgement(po.id, ackStatus, session);
      setPo({ ...updated });
      setIsAckModalOpen(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error updating acknowledgement');
    }
  };

  const handleCloseout = () => {
    try {
      const updated = purchaseOrderService.closePurchaseOrder(po.id, undefined, session);
      setPo({ ...updated });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error closing PO');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar with Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-slate-100 transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Purchase Orders
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenPrint(po)}
            className="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold shadow-2xs flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print PO Document
          </button>

          {po.status === 'DRAFT' && canApprove && (
            <button
              onClick={handleApprove}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve PO
            </button>
          )}

          {po.status === 'APPROVED' && (
            <button
              onClick={handleIssue}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Issue to Vendor
            </button>
          )}

          {(po.status === 'ISSUED' || po.status === 'ACKNOWLEDGED') && (
            <button
              onClick={() => setIsAckModalOpen(true)}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" /> Update Acknowledgement
            </button>
          )}

          {(po.status === 'ISSUED' || po.status === 'ACKNOWLEDGED' || po.status === 'PARTIALLY_RECEIVED') && (
            <>
              {onReceiveGoods && (
                <button
                  onClick={() => onReceiveGoods(po)}
                  className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
                >
                  <Truck className="w-3.5 h-3.5" /> Receive Consignment
                </button>
              )}
              <button
                onClick={() => onOpenRevision(po)}
                className="px-3 py-1.5 border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5" /> Controlled Revision (v{po.version + 1})
              </button>
            </>
          )}

          {po.status === 'FULLY_RECEIVED' && (
            <button
              onClick={handleCloseout}
              className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5"
            >
              <FileCheck className="w-3.5 h-3.5" /> Closeout Purchase Order
            </button>
          )}
        </div>
      </div>

      {/* Main PO Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="font-mono text-sm font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                {po.purchaseOrderNumber}
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                Revision v{po.version}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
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
              <span className="text-xs font-medium text-slate-500">
                Ack: <strong className="text-slate-700">{po.acknowledgementStatus}</strong>
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900 mt-1">Vendor: {po.vendorName}</h1>
            <div className="text-xs text-slate-500 font-mono mt-0.5">Vendor Code: {po.vendorCode}</div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-4">
              <div>
                Issued: <strong className="text-slate-800">{po.issueDate}</strong>
              </div>
              <div>
                Expected Delivery: <strong className="text-slate-800">{po.expectedDeliveryDate}</strong>
              </div>
              <div>
                Shipping Dock: <strong className="text-slate-800">{po.shippingLocationName}</strong>
              </div>
              <div>
                Buyer: <strong className="text-slate-800">{po.buyerUserName}</strong>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-2 shrink-0 sm:min-w-64">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Financial Commitment
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal:</span>
              <span className="font-semibold text-slate-800">{MoneyUtil.format(po.subtotal, po.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tax / VAT:</span>
              <span className="font-semibold text-slate-800">{MoneyUtil.format(po.tax, po.currency)}</span>
            </div>
            {po.discounts > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discounts:</span>
                <span>-{MoneyUtil.format(po.discounts, po.currency)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-slate-600 font-semibold">Total Value:</span>
              <span className="text-base font-bold text-slate-900">
                {MoneyUtil.format(po.total, po.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex items-center gap-2 border-t border-slate-100 mt-6 pt-3">
          <button
            onClick={() => setActiveSubTab('lines')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'lines' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Itemized Lines ({po.lines.length})
          </button>
          <button
            onClick={() => setActiveSubTab('revisions')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'revisions' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Revisions History ({po.revisions.length})
          </button>
          <button
            onClick={() => setActiveSubTab('closeout')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'closeout' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Closeout Checklist
          </button>
        </div>
      </div>

      {/* Subtab 1: Itemized Lines with Quantity Control */}
      {activeSubTab === 'lines' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Description & Type</th>
                  <th className="py-2.5 px-3 text-center">Ordered</th>
                  <th className="py-2.5 px-3 text-center">Received</th>
                  <th className="py-2.5 px-3 text-center">Accepted</th>
                  <th className="py-2.5 px-3 text-center">Rejected</th>
                  <th className="py-2.5 px-3 text-center">Backordered</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {po.lines.map((l, idx) => (
                  <tr key={l.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 text-slate-400 font-mono">{idx + 1}</td>
                    <td className="py-2.5 px-3 max-w-sm">
                      <div className="font-semibold text-slate-900">{l.description}</div>
                      <div className="text-[10px] text-slate-500">
                        {l.itemType} {l.assetClassName && `• ${l.assetClassName}`}{' '}
                        {l.inventoryItemCode && `• ${l.inventoryItemCode}`}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-800">
                      {l.orderedQuantity} {l.unit}
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-700 font-medium">
                      {l.receivedQuantity}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-emerald-700">
                      {l.acceptedQuantity}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-rose-700">
                      {l.rejectedQuantity > 0 ? l.rejectedQuantity : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {l.backorderedQuantity > 0 ? (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                          {l.backorderedQuantity} Open
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-700">
                      {MoneyUtil.format(l.unitPrice, po.currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {MoneyUtil.format(l.lineTotal, po.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subtab 2: Revisions History */}
      {activeSubTab === 'revisions' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
            Audit Trail of Controlled Revisions
          </div>

          {po.revisions.map((rev) => (
            <div key={rev.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Revision v{rev.version}</span>
                <span className="text-slate-400 text-[11px]">{new Date(rev.changedAt).toLocaleString()}</span>
              </div>
              <div className="text-slate-700 font-medium">{rev.changeSummary}</div>
              <div className="text-slate-500 italic">Justification: "{rev.reason}"</div>
              <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                Author: {rev.changedByUserName}
              </div>
            </div>
          ))}

          {po.revisions.length === 0 && (
            <div className="text-xs text-slate-400 py-6 text-center">
              Original Version 1. No revisions have been executed for this purchase order.
            </div>
          )}
        </div>
      )}

      {/* Subtab 3: Closeout Checklist */}
      {activeSubTab === 'closeout' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 text-xs">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Purchase Order Closeout Verification</h3>
            <p className="text-slate-500 text-xs">
              Verifies all quantities received, returns resolved, finance references matched, and audit finalized.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Quantities Resolved (Fully Received or Waived)', checked: po.closeoutChecklist?.quantitiesResolved },
              { label: 'Damaged Goods & Receiving Discrepancies Resolved', checked: po.closeoutChecklist?.discrepanciesResolved },
              { label: 'Vendor Returns & Replacement Claims Processed', checked: po.closeoutChecklist?.returnsResolved },
              { label: 'Vendor Legal & Tax Documents Valid', checked: po.closeoutChecklist?.vendorDocumentsValid },
              { label: 'Finance Invoice Reference Recorded in Three-Way Match', checked: po.closeoutChecklist?.financeInvoiceReferencePresent },
              { label: 'Open Backorders Closed or Cancelled', checked: po.closeoutChecklist?.openBackorderResolved },
              { label: 'Formal Approvals Completed & Audited', checked: po.closeoutChecklist?.approvalsComplete },
            ].map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg border flex items-center gap-2.5 ${
                  item.checked ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                    item.checked ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-600'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                </div>
                <span className="font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Update Acknowledgement */}
      {isAckModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Vendor Acknowledgement</h3>
            <p className="text-xs text-slate-500 mb-4">
              Update vendor confirmation status for PO {po.purchaseOrderNumber}.
            </p>
            <div className="text-xs">
              <label className="font-semibold text-slate-700 block mb-1">Acknowledgement State</label>
              <select
                value={ackStatus}
                onChange={(e) => setAckStatus(e.target.value as AcknowledgementStatus)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
              >
                <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
                <option value="DECLINED">DECLINED</option>
                <option value="PENDING">PENDING</option>
                <option value="NOT_REQUIRED">NOT_REQUIRED</option>
              </select>
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                onClick={() => setIsAckModalOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleRecordAck}
                className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs"
              >
                Save State
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

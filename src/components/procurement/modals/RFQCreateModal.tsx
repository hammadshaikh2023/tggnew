import React, { useState } from 'react';
import { X, Send, Building2, CheckSquare, Square } from 'lucide-react';
import { PurchaseRequisition, RequestForQuotation } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { rfqQuotationService } from '../../../services/procurement/rfqQuotationService';
import { vendorService } from '../../../services/procurement/vendorService';
import { requisitionService } from '../../../services/procurement/requisitionService';

interface RFQCreateModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  requisition?: PurchaseRequisition;
  onClose: () => void;
  onCreated: (rfq: RequestForQuotation) => void;
}

export const RFQCreateModal: React.FC<RFQCreateModalProps> = ({
  session,
  isOpen,
  requisition: initialReq,
  onClose,
  onCreated,
}) => {
  const requisitions = requisitionService.getAllRequisitions({ status: 'APPROVED' });
  const [selectedReqId, setSelectedReqId] = useState(initialReq?.id || requisitions[0]?.id || '');
  const [title, setTitle] = useState(
    initialReq ? `Sourcing for ${initialReq.purpose}` : 'Educational Supplies Tender'
  );
  const [responseDeadline, setResponseDeadline] = useState(
    new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState('');
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);

  if (!isOpen) return null;

  const currentReq = requisitions.find((r) => r.id === selectedReqId) || initialReq;
  const vendors = vendorService.getAllVendors({ status: 'ACTIVE' });

  const handleToggleVendor = (vId: string) => {
    if (selectedVendorIds.includes(vId)) {
      setSelectedVendorIds(selectedVendorIds.filter((id) => id !== vId));
    } else {
      setSelectedVendorIds([...selectedVendorIds, vId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentReq) {
      alert('An approved requisition is required to issue an RFQ.');
      return;
    }
    if (selectedVendorIds.length === 0) {
      alert('Please select at least one registered supplier to invite.');
      return;
    }

    try {
      const invitedVendors = selectedVendorIds.map((vId) => {
        const v = vendors.find((vend) => vend.id === vId);
        return {
          vendorId: vId,
          vendorName: v?.legalName || 'Supplier',
          vendorEmail: v?.primaryEmail || 'supplier@example.com',
        };
      });

      const newRFQ = rfqQuotationService.createRFQ(
        {
          campusId: currentReq.campusId,
          campusName: currentReq.campusName,
          requisitionId: currentReq.id,
          requisitionNumber: currentReq.requisitionNumber,
          title,
          responseDeadline,
          notes,
          invitedVendors,
        },
        session
      );

      // Transition requisition status to SOURCING
      requisitionService.updateRequisitionStatus(currentReq.id, 'SOURCING', session);

      onCreated(newRFQ);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error creating RFQ');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Issue Request for Quotation (RFQ)</h2>
              <p className="text-xs text-slate-500">Invite certified educational vendors for competitive bidding</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Approved Requisition *</label>
            <select
              value={selectedReqId}
              onChange={(e) => {
                setSelectedReqId(e.target.value);
                const r = requisitions.find((req) => req.id === e.target.value);
                if (r) setTitle(`Sourcing for ${r.purpose}`);
              }}
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 text-xs"
            >
              {requisitions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.requisitionNumber} — {r.purpose} ({r.departmentName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Tender Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Response Deadline *</label>
            <input
              type="date"
              required
              value={responseDeadline}
              onChange={(e) => setResponseDeadline(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 text-xs"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Select Certified Vendors to Invite ({selectedVendorIds.length} Selected)
            </label>
            <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 p-1 bg-slate-50/50">
              {vendors.map((v) => {
                const isChecked = selectedVendorIds.includes(v.id);
                return (
                  <div
                    key={v.id}
                    onClick={() => handleToggleVendor(v.id)}
                    className="flex items-center justify-between p-2 hover:bg-white rounded cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300" />
                      )}
                      <div>
                        <span className="font-semibold text-slate-800">{v.legalName}</span>
                        <span className="text-[10px] text-slate-400 font-mono ml-1.5">{v.vendorCode}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium bg-slate-200/70 text-slate-700 px-2 py-0.5 rounded">
                      {v.category}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Instructions / Sourcing Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bidders must specify warranty support window and include academic educational discount..."
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 h-16 text-xs"
            />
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
              className="px-4 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              Issue RFQ to Selected Bidders
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

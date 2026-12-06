import React, { useState } from 'react';
import { X, ShieldAlert, GitMerge, CheckCircle, AlertTriangle } from 'lucide-react';
import { ProcurementVendor } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { vendorService } from '../../../services/procurement/vendorService';

interface VendorDuplicateReviewModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  vendor: ProcurementVendor | null;
  onClose: () => void;
  onResolved: () => void;
}

export const VendorDuplicateReviewModal: React.FC<VendorDuplicateReviewModalProps> = ({
  session,
  isOpen,
  vendor,
  onClose,
  onResolved,
}) => {
  const [resolutionAction, setResolutionAction] = useState<'LINK_AND_ARCHIVE' | 'DISMISS_FALSE_ALARM'>('LINK_AND_ARCHIVE');
  const [survivingVendorId, setSurvivingVendorId] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  if (!isOpen || !vendor) return null;

  const duplicates = vendorService.detectDuplicates(vendor);
  const otherVendors = vendorService.getAllVendors({ includeArchived: false }).filter((v) => v.id !== vendor.id);

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolutionNotes.trim()) {
      alert('Formal justification remarks are required.');
      return;
    }
    if (resolutionAction === 'LINK_AND_ARCHIVE' && !survivingVendorId) {
      alert('Please select a surviving master vendor to link into.');
      return;
    }

    try {
      vendorService.resolveDuplicate(
        vendor.id,
        survivingVendorId || otherVendors[0]?.id || '',
        resolutionAction,
        resolutionNotes,
        session
      );
      onResolved();
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error resolving duplicate');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Deterministic Vendor Duplicate Review</h2>
              <p className="text-xs text-slate-500">Audited controlled merge or justification resolution</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Flagged Vendor Info */}
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs mb-4">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span>Flagged Candidate: {vendor.legalName}</span>
            <span className="font-mono text-slate-600">{vendor.vendorCode}</span>
          </div>
          <div className="text-slate-500 text-[11px] mt-1">
            Category: {vendor.category} • Status: {vendor.status} • Tax Ref: {vendor.taxReference || 'N/A'}
          </div>
        </div>

        {/* Detected Matching Candidates */}
        <div className="space-y-2 mb-4">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Matching Registered Entities ({duplicates.length})
          </div>
          {duplicates.map((dup, i) => (
            <div key={i} className="p-3 rounded-xl border border-amber-200 bg-amber-50/60 text-xs text-amber-900 space-y-1">
              <div className="flex items-center justify-between font-bold">
                <span>{dup.candidateName}</span>
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-amber-200 text-amber-900">
                  {dup.candidateCode}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-amber-800">
                Match Level: {dup.matchLevel.replace('_', ' ')}
              </div>
              <ul className="list-disc list-inside text-[11px] text-amber-700">
                {dup.reasons.map((r, rIdx) => (
                  <li key={rIdx}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
          {duplicates.length === 0 && (
            <div className="text-xs text-slate-400 italic">No automated duplicates found against active vendors.</div>
          )}
        </div>

        <form onSubmit={handleResolve} className="space-y-4 text-xs pt-3 border-t border-slate-100">
          <div>
            <label className="font-bold text-slate-800 block mb-1">Resolution Action</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setResolutionAction('LINK_AND_ARCHIVE')}
                className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                  resolutionAction === 'LINK_AND_ARCHIVE'
                    ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <GitMerge className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <div>Link & Archive Duplicate</div>
                  <div className="text-[10px] font-normal text-slate-500 mt-0.5">
                    Preserves historical PO references while rerouting new orders to master.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setResolutionAction('DISMISS_FALSE_ALARM')}
                className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                  resolutionAction === 'DISMISS_FALSE_ALARM'
                    ? 'border-emerald-600 bg-emerald-50/60 text-emerald-900 font-bold'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div>Dismiss (Distinct Entity)</div>
                  <div className="text-[10px] font-normal text-slate-500 mt-0.5">
                    Confirms that this vendor is distinct despite similar commercial markers.
                  </div>
                </div>
              </button>
            </div>
          </div>

          {resolutionAction === 'LINK_AND_ARCHIVE' && (
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Surviving Master Vendor *</label>
              <select
                required
                value={survivingVendorId}
                onChange={(e) => setSurvivingVendorId(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 text-xs"
              >
                <option value="">Select surviving vendor...</option>
                {otherVendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vendorCode} — {v.legalName} ({v.category})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Resolution Justification & Audit Notes *</label>
            <textarea
              required
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="e.g. Verified commercial registration matches existing master entity Apex Educational Technology Solutions..."
              className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 h-20 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold"
            >
              Apply Controlled Resolution
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

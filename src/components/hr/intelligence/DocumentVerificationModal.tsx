/**
 * The Great Garden School OS - Document Verification & Review Drawer Modal
 */

import React, { useState } from 'react';
import { HRDocument } from '../../../types/hrIntelligence';
import { hrDocumentService } from '../../../services/hr/hrDocumentService';
import { useAuth } from '../../../context/AuthContext';
import { X, CheckCircle2, XCircle, RefreshCw, FileText, Calendar, Lock } from 'lucide-react';

interface Props {
  document: HRDocument | null;
  isOpen: boolean;
  onClose: () => void;
  onVerified: (updated: HRDocument) => void;
}

export const DocumentVerificationModal: React.FC<Props> = ({
  document,
  isOpen,
  onClose,
  onVerified,
}) => {
  const { user } = useAuth();
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !document) return null;

  const handleAction = (action: 'VERIFY' | 'REJECT' | 'REQUEST_RESUBMISSION') => {
    setError(null);
    if (action === 'REJECT' && !rejectionReason.trim()) {
      setError('Please provide a specific rejection reason for the employee.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = hrDocumentService.verifyDocument(
        document.id,
        action,
        {
          notes: notes.trim() || undefined,
          rejectionReason: rejectionReason.trim() || undefined,
        },
        user
      );
      onVerified(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Verification action failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="doc_verification_modal_backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="doc_verification_modal" className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-stone-50 border-b border-stone-200">
          <div>
            <h3 className="text-lg font-semibold text-stone-900">Document Verification Review</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Review credential authenticity and regulatory validity
            </p>
          </div>
          <button
            id="btn_close_doc_verification"
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-sm">
              {error}
            </div>
          )}

          <div className="bg-stone-50 p-4 rounded-lg border border-stone-200 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-sm font-bold text-stone-900">{document.title}</h4>
                <p className="text-xs text-stone-600 mt-0.5">
                  Employee: <span className="font-medium text-stone-800">{document.employeeName}</span> ({document.employeeCode})
                </p>
              </div>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">
                v{document.currentVersion}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 pt-2 border-t border-stone-200">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-stone-400" />
                <span>File: {document.fileName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-stone-400" />
                <span>Scope: {document.visibilityScope}</span>
              </div>
              {document.expiryDate && (
                <div className="flex items-center gap-1.5 col-span-2">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span>Expiry Date: <strong className="text-stone-800">{document.expiryDate}</strong></span>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Verification / Compliance Note
            </label>
            <textarea
              id="input_verification_notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Cross-referenced with State Education Registry #PEL-90812. Status verified active."
              rows={2}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
              Rejection Reason (Required if rejecting)
            </label>
            <input
              id="input_rejection_reason"
              type="text"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Incomplete scan; seal or expiration date is not legible."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {/* Action Decision Buttons */}
          <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              id="btn_request_resubmission"
              disabled={isSubmitting}
              onClick={() => handleAction('REQUEST_RESUBMISSION')}
              className="px-3 py-2 bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Request Resubmission</span>
            </button>
            <button
              type="button"
              id="btn_reject_doc"
              disabled={isSubmitting}
              onClick={() => handleAction('REJECT')}
              className="px-3 py-2 bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reject Document</span>
            </button>
            <button
              type="button"
              id="btn_approve_verify_doc"
              disabled={isSubmitting}
              onClick={() => handleAction('VERIFY')}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Verify & Approve</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

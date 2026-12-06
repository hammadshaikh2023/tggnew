import React, { useState } from 'react';
import { X, CheckCircle2, Clock, FileText, AlertTriangle, ShieldCheck } from 'lucide-react';
import { CommunicationAcknowledgement } from '../../../types/communication';
import { UserSession } from '../../../types/auth';
import { acknowledgementService } from '../../../services/communication/acknowledgementService';

interface AcknowledgementResponseModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  acknowledgement: CommunicationAcknowledgement;
  onSuccess: () => void;
}

export const AcknowledgementResponseModal: React.FC<AcknowledgementResponseModalProps> = ({
  isOpen,
  onClose,
  session,
  acknowledgement,
  onSuccess,
}) => {
  const [responseNote, setResponseNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      acknowledgementService.submitAcknowledgement({
        communicationId: acknowledgement.communicationId,
        recipientId: acknowledgement.recipientId,
        acknowledgedBy: session.name,
        responseNote: responseNote.trim() || undefined,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit acknowledgement');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Sign Acknowledgement Slip</h2>
              <p className="text-xs text-slate-500">Record receipt and acceptance of institutional notice</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
            <div className="text-[10px] font-mono text-slate-500 uppercase">{acknowledgement.communicationNumber}</div>
            <div className="font-bold text-slate-900">{acknowledgement.communicationTitle}</div>
            <div className="text-slate-600 flex items-center justify-between pt-1 text-[11px]">
              <span>Recipient: <strong>{acknowledgement.recipientName}</strong></span>
              {acknowledgement.studentName && <span>Student: <strong>{acknowledgement.studentName}</strong></span>}
            </div>
            {acknowledgement.dueDate && (
              <div className="flex items-center space-x-1.5 text-[11px] text-amber-700 pt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Due Date: {acknowledgement.dueDate.split('T')[0]}</span>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Optional Note / Comments from Recipient
            </label>
            <textarea
              rows={3}
              value={responseNote}
              onChange={(e) => setResponseNote(e.target.value)}
              placeholder="e.g. Read and agreed. Medical certificate submitted to clinic."
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-start space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="leading-tight">
              By confirming, a verified digital signature timestamp will be appended to the official institutional audit log.
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm Acknowledgement</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

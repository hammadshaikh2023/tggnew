/**
 * The Great Garden School OS - Admission Condition Verification & Waiver Modal
 * Allows staff to verify document/transcript conditions or issue authorized administrative waivers.
 */

import React, { useState } from 'react';
import { AdmissionConditionItem } from '../../../types/admissions';
import { admissionConditionService } from '../../../services/admissions/admissionConditionService';
import { useAuth } from '../../../context/AuthContext';
import { CheckCircle2, ShieldAlert, FileText, X } from 'lucide-react';

interface AdmissionConditionVerificationModalProps {
  condition: AdmissionConditionItem;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const AdmissionConditionVerificationModal: React.FC<AdmissionConditionVerificationModalProps> = ({
  condition,
  isOpen,
  onClose,
  onUpdated,
}) => {
  const { session } = useAuth();
  const [actionType, setActionType] = useState<'VERIFY' | 'WAIVE'>('VERIFY');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [waiverReason, setWaiverReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = () => {
    setIsSubmitting(true);
    try {
      if (actionType === 'VERIFY') {
        admissionConditionService.verifyCondition(condition.id, evidenceRef, session);
      } else {
        if (!waiverReason.trim()) {
          alert('A mandatory reason is required to grant an official condition waiver.');
          setIsSubmitting(false);
          return;
        }
        admissionConditionService.waiveCondition(condition.id, waiverReason, session);
      }
      onUpdated();
      onClose();
    } catch (err) {
      alert(`Error updating condition: ${(err as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-200">
        <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <FileText className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Offer Condition Verification</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-gray-700">
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
            <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider block">
              {condition.type.replace('_', ' ')}
            </span>
            <p className="font-semibold text-gray-900 text-sm mt-0.5">{condition.description}</p>
            <div className="mt-2 flex items-center space-x-2">
              <span className="text-gray-500">Current Status:</span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                  condition.status === 'VERIFIED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : condition.status === 'WAIVED'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {condition.status}
              </span>
            </div>
          </div>

          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActionType('VERIFY')}
              className={`pb-2 px-4 font-bold border-b-2 transition ${
                actionType === 'VERIFY'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Verify Condition Met
            </button>
            <button
              onClick={() => setActionType('WAIVE')}
              className={`pb-2 px-4 font-bold border-b-2 transition ${
                actionType === 'WAIVE'
                  ? 'border-purple-600 text-purple-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Grant Official Waiver
            </button>
          </div>

          {actionType === 'VERIFY' ? (
            <div className="space-y-3">
              <p className="text-gray-600">
                Confirm that the required document, test transcript, or declaration has been inspected and meets
                institutional requirements.
              </p>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Document / Evidence Tracking Reference (Optional)
                </label>
                <input
                  type="text"
                  value={evidenceRef}
                  onChange={(e) => setEvidenceRef(e.target.value)}
                  placeholder="e.g. DOC-TRANS-2026-9901"
                  className="w-full p-2 border border-gray-300 rounded-lg text-xs"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl flex items-start space-x-2">
                <ShieldAlert className="w-4 h-4 text-purple-600 mt-0.5 shrink-0" />
                <p className="text-purple-900 text-[11px]">
                  Condition waivers permit student enrollment without this specific prerequisite. This action is permanently logged to the system audit trail.
                </p>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Mandatory Waiver Justification *
                </label>
                <textarea
                  value={waiverReason}
                  onChange={(e) => setWaiverReason(e.target.value)}
                  placeholder="e.g. Principal approved provisional enrollment pending transfer certificate from overseas school by Nov 1."
                  rows={3}
                  className="w-full p-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          )}
        </div>

        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 font-medium text-xs hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={`px-4 py-1.5 rounded-lg text-white font-bold text-xs shadow-sm transition flex items-center space-x-1.5 ${
              actionType === 'VERIFY'
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-purple-700 hover:bg-purple-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{actionType === 'VERIFY' ? 'Confirm Verification' : 'Grant Official Waiver'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

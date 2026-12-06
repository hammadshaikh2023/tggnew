/**
 * The Great Garden School OS - Compliance Override Modal
 * Allows authorized HR administrators to record audited regulatory waivers with valid-until dates.
 */

import React, { useState } from 'react';
import { EmployeeComplianceItem } from '../../../types/hrIntelligence';
import { hrComplianceService } from '../../../services/hr/hrComplianceService';
import { useAuth } from '../../../context/AuthContext';
import { X, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  employeeId: string;
  employeeName: string;
  item: EmployeeComplianceItem | null;
  onSuccess: () => void;
}

export const ComplianceOverrideModal: React.FC<Props> = ({
  isOpen,
  onClose,
  employeeId,
  employeeName,
  item,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [reason, setReason] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // default 60 days
  );
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('A formal justification reason is required for compliance overrides.');
      return;
    }

    try {
      hrComplianceService.applyComplianceOverride(
        {
          employeeId,
          requirementId: item.requirementId,
          reason: reason.trim(),
          evidenceRef: evidenceRef.trim() || undefined,
          validUntil,
        },
        user
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to apply override');
    }
  };

  return (
    <div id="compliance_override_modal_backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div id="compliance_override_modal" className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-amber-50 border-b border-amber-200">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-700" />
            <div>
              <h3 className="text-base font-bold text-stone-900">Administrative Override</h3>
              <p className="text-xs text-stone-500">Authorized regulatory waiver</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && <div className="p-3 bg-rose-50 text-rose-800 rounded-lg">{error}</div>}

          <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-1">
            <div className="text-stone-500">Employee: <strong className="text-stone-800">{employeeName}</strong></div>
            <div className="text-stone-500">Requirement: <strong className="text-stone-800">{item.requirementTitle}</strong></div>
            <div className="text-stone-500">Category: <span className="font-semibold text-stone-700">{item.category}</span></div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
              Justification Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. State Board renewal application submitted and pending receipt of physical parchment. Receipt #SB-9912 verified."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
              Evidence Reference / Application #
            </label>
            <input
              type="text"
              value={evidenceRef}
              onChange={(e) => setEvidenceRef(e.target.value)}
              placeholder="e.g. Board Docket #BD-2026-081"
              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-stone-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
              Waiver Valid Until <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-stone-800"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Authorize Override</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

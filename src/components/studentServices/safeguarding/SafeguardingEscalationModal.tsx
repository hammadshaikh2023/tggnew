import React, { useState } from 'react';
import { X, ArrowUpRight, ShieldAlert, AlertTriangle } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { SafeguardingConcern } from '../../../types/studentServices';
import { studentSafeguardingService } from '../../../services/studentServices/studentSafeguardingService';

interface SafeguardingEscalationModalProps {
  isOpen: boolean;
  onClose: () => void;
  concern: SafeguardingConcern;
  session: UserSession | null;
  onEscalated: () => void;
}

export const SafeguardingEscalationModal: React.FC<SafeguardingEscalationModalProps> = ({
  isOpen,
  onClose,
  concern,
  session,
  onEscalated,
}) => {
  const [targetRole, setTargetRole] = useState('principal');
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleEscalate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      alert('Please provide a specific operational reason for this safeguarding escalation.');
      return;
    }

    studentSafeguardingService.escalateConcern(concern.id, targetRole, reason.trim(), session);
    onEscalated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="p-5 bg-rose-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <h3 className="font-bold text-sm">Escalate Safeguarding Concern</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-rose-900 hover:bg-rose-800 text-rose-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleEscalate} className="p-5 space-y-4 text-xs text-slate-700">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <span className="font-mono text-[11px] font-bold text-slate-500 block">{concern.concernNumber}</span>
            <div className="font-bold text-slate-900 mt-0.5">{concern.studentName} ({concern.admissionNumber})</div>
            <p className="text-slate-600 mt-1 line-clamp-2">{concern.summary}</p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Target Leadership Escalation Role *</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
            >
              <option value="principal">School Principal / Head of Campus</option>
              <option value="vice_principal">Vice Principal (Pastoral)</option>
              <option value="safeguarding_lead">Designated Safeguarding Lead</option>
              <option value="school_admin">School Board / Operations Director</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Formal Operational Escalation Reason *</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="State the objective reasons requiring senior escalation and any immediate measures implemented..."
              rows={4}
              className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5"
            >
              <ArrowUpRight className="w-4 h-4" /> Confirm Escalation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

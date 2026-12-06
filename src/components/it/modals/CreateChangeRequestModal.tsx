import React, { useState } from 'react';
import {
  X,
  GitPullRequest,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { ITChangeRisk } from '../../../types/itServiceDesk';
import { itProblemChangeService } from '../../../services/itServiceDesk';
import { UserSession } from '../../../types/auth';

interface CreateChangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const CreateChangeRequestModal: React.FC<CreateChangeRequestModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reason, setReason] = useState('');
  const [affectedServices, setAffectedServices] = useState('Campus Internet & External Portals');
  const [risk, setRisk] = useState<ITChangeRisk>('MEDIUM');
  const [lead, setLead] = useState(session.fullName || 'Tariq Al-Mansoor');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [stepsText, setStepsText] = useState('1. Take full configuration backup.\n2. Apply firmware image partition.\n3. Verify link states and BGP peers.');
  const [checklistText, setChecklistText] = useState('Check DNS resolution from test VLAN clients.\nVerify SIS webhooks and portal sync.');
  const [rollbackPlan, setRollbackPlan] = useState('Revert to backup partition and restore previous configuration.');
  const [rollbackOwner, setRollbackOwner] = useState(session.fullName || 'Tariq Al-Mansoor');
  const [rollbackConditions, setRollbackConditions] = useState('Packet drop rate exceeds 1% or routing failure lasting >10 minutes.');
  const [outageRequired, setOutageRequired] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !rollbackPlan.trim()) {
      setError('Title and a verified rollback plan are mandatory.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const steps = stepsText.split('\n').filter((s) => s.trim().length > 0);
      const checklist = checklistText.split('\n').filter((s) => s.trim().length > 0);

      itProblemChangeService.createChangeRequest(
        {
          title: title.trim(),
          description: description.trim(),
          reasonForChange: reason.trim(),
          affectedServices: [affectedServices],
          risk,
          implementationLead: lead,
          plannedStartTime: startTime || new Date().toISOString(),
          plannedEndTime: endTime || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
          implementationSteps: steps,
          validationChecklist: checklist,
          rollbackPlan: rollbackPlan.trim(),
          rollbackOwner: rollbackOwner.trim(),
          rollbackConditions: rollbackConditions.trim(),
          outageRequired,
          campusId: session.campusId || 'campus-main',
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit RFC change request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <GitPullRequest className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Submit Change Request (RFC)
              </h2>
              <p className="text-xs text-slate-500">
                Formal IT change proposal, impact risk assessment, and backout plan.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Change Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Core Next-Gen Firewall Firmware Upgrade"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Risk Classification *
              </label>
              <select
                value={risk}
                onChange={(e) => setRisk(e.target.value as ITChangeRisk)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
              >
                <option value="LOW">LOW (Zero expected downtime / routine)</option>
                <option value="MEDIUM">MEDIUM (Requires off-hours maintenance window)</option>
                <option value="HIGH">HIGH (Multi-campus or core backbone impact)</option>
                <option value="CRITICAL">CRITICAL (Enterprise-wide core migration)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Implementation Lead *
              </label>
              <input
                type="text"
                required
                value={lead}
                onChange={(e) => setLead(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Business / Technical Reason for Change *
            </label>
            <textarea
              required
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this change necessary? What risk is mitigated or service enhanced?"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Implementation Steps (One per line)
              </label>
              <textarea
                rows={3}
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Validation Checklist (One per line)
              </label>
              <textarea
                rows={3}
                value={checklistText}
                onChange={(e) => setChecklistText(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* Mandatory Rollback Container */}
          <div className="p-4 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Mandatory Rollback & Contingency Backout Plan</span>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Step-by-Step Rollback Plan *
              </label>
              <textarea
                required
                rows={2}
                value={rollbackPlan}
                onChange={(e) => setRollbackPlan(e.target.value)}
                placeholder="Specific commands or procedure to reverse the change..."
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 border rounded"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Rollback Owner
                </label>
                <input
                  type="text"
                  value={rollbackOwner}
                  onChange={(e) => setRollbackOwner(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Rollback Trigger Conditions
                </label>
                <input
                  type="text"
                  value={rollbackConditions}
                  onChange={(e) => setRollbackConditions(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 border rounded"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Submitting RFC...' : 'Submit Change Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

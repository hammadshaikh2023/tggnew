import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  Flame,
  ShieldAlert,
  Building,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { CampusSafetyStatus } from '../../../types/safety';
import { safetyIncidentService } from '../../../services/safety/safetyIncidentService';
import { UserSession } from '../../../types/auth';

interface ChangeCampusStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentStatus: CampusSafetyStatus;
  session: UserSession;
}

export const ChangeCampusStatusModal: React.FC<ChangeCampusStatusModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  currentStatus,
  session,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<CampusSafetyStatus>(currentStatus);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const STATUS_OPTIONS: Array<{
    status: CampusSafetyStatus;
    label: string;
    description: string;
    icon: any;
    color: string;
  }> = [
    {
      status: 'NORMAL',
      label: 'Normal Operations',
      description: 'Standard day-to-day campus activity with standard perimeter security.',
      icon: ShieldCheck,
      color: 'border-emerald-500 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      status: 'PRE_ALERT',
      label: 'Pre-Alert / Heightened Readiness',
      description: 'Elevated awareness (e.g. approaching storm, utility fluctuation, regional alert).',
      icon: AlertTriangle,
      color: 'border-amber-500 text-amber-700 bg-amber-50 dark:bg-amber-950/40',
    },
    {
      status: 'INCIDENT_ACTIVE',
      label: 'Active Incident Command',
      description: 'Critical safety incident actively underway. Response teams deployed.',
      icon: Flame,
      color: 'border-rose-600 text-rose-700 bg-rose-50 dark:bg-rose-950/40',
    },
    {
      status: 'PARTIAL_CLOSURE',
      label: 'Partial Campus Closure',
      description: 'Specific wings, blocks, or facilities sealed or evacuated.',
      icon: Building,
      color: 'border-orange-500 text-orange-700 bg-orange-50 dark:bg-orange-950/40',
    },
    {
      status: 'FULL_CLOSURE',
      label: 'Full Campus Lockdown / Closure',
      description: 'Complete campus shut down. Gates sealed. Off-site relocation / remote learning.',
      icon: ShieldAlert,
      color: 'border-red-700 text-red-800 bg-red-50 dark:bg-red-950/40',
    },
    {
      status: 'RECOVERY',
      label: 'Recovery & Post-Incident Assessment',
      description: 'Threat neutralized. Facilities inspection, cleanup, and phased return.',
      icon: RotateCcw,
      color: 'border-sky-500 text-sky-700 bg-sky-50 dark:bg-sky-950/40',
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setError('Please provide operational notes explaining the status change.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      safetyIncidentService.updateCampusSafetyStatus(
        selectedStatus,
        notes.trim(),
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update campus safety status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-lg">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Update Campus Operational Safety Status</h2>
              <p className="text-xs text-slate-400">
                Authorized institutional command transition with full audit trail
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Select Target Campus Safety State:
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STATUS_OPTIONS.map((opt) => {
                const isSelected = selectedStatus === opt.status;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.status}
                    type="button"
                    onClick={() => setSelectedStatus(opt.status)}
                    className={`p-3 text-left rounded-xl border-2 transition-all flex items-start gap-3 ${
                      isSelected
                        ? `${opt.color} ring-2 ring-offset-1 ring-slate-900 dark:ring-white`
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        {opt.label}
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Operational Justification / Directives *
            </label>
            <textarea
              rows={3}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="State the reason for this operational state change, directives for gate guards, staff, and immediate public notices..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg shadow-md transition-colors"
            >
              {submitting ? 'Applying Change...' : 'Confirm Status Change'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

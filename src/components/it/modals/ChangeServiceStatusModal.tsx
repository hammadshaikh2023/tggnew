import React, { useState } from 'react';
import {
  X,
  Activity,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { ITServiceStatus, ITServiceSystemStatus } from '../../../types/itServiceDesk';
import { itIncidentOutageService } from '../../../services/itServiceDesk';
import { UserSession } from '../../../types/auth';

interface ChangeServiceStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const ChangeServiceStatusModal: React.FC<ChangeServiceStatusModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const statuses = itIncidentOutageService.getServiceStatuses();
  const [selectedKey, setSelectedKey] = useState<ITServiceStatus['serviceKey']>(statuses[0]?.serviceKey || 'internet');
  const [status, setStatus] = useState<ITServiceSystemStatus>('OPERATIONAL');
  const [message, setMessage] = useState('All systems running smoothly.');
  const [estimatedRestoration, setEstimatedRestoration] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentService = statuses.find((s) => s.serviceKey === selectedKey);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please provide an operational status notice message.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      itIncidentOutageService.updateServiceStatus(
        selectedKey,
        status,
        message.trim(),
        estimatedRestoration || undefined,
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to update system status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Update Service Status Board
              </h2>
              <p className="text-xs text-slate-500">
                Broadcast official system status to staff, students, and parents.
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select School System *
            </label>
            <select
              value={selectedKey}
              onChange={(e) => {
                const k = e.target.value as ITServiceStatus['serviceKey'];
                setSelectedKey(k);
                const s = statuses.find((item) => item.serviceKey === k);
                if (s) {
                  setStatus(s.status);
                  setMessage(s.message);
                }
              }}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {statuses.map((s) => (
                <option key={s.serviceKey} value={s.serviceKey}>
                  {s.serviceName} ({s.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              New Operational Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ITServiceSystemStatus)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
            >
              <option value="OPERATIONAL">OPERATIONAL (All features green)</option>
              <option value="DEGRADED">DEGRADED (Experiencing latency or reduced bandwidth)</option>
              <option value="PARTIAL_OUTAGE">PARTIAL_OUTAGE (Specific lab or portal affected)</option>
              <option value="OUTAGE">OUTAGE (Total system unavailability)</option>
              <option value="MAINTENANCE">MAINTENANCE (Scheduled upgrade window)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Public Status Message *
            </label>
            <textarea
              required
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Primary fiber gateway restored, all classrooms verified..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Estimated Restoration (Optional)
            </label>
            <input
              type="text"
              value={estimatedRestoration}
              onChange={(e) => setEstimatedRestoration(e.target.value)}
              placeholder="e.g. Today at 14:00 or Under 30 mins"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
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
              className="px-5 py-2 text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Updating...' : 'Update Board'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

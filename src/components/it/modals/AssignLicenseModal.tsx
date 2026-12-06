import React, { useState } from 'react';
import {
  X,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { SoftwareLicense, SoftwareLicenseAssignment } from '../../../types/itServiceDesk';
import { itSoftwareLicenseService } from '../../../services/itServiceDesk';
import { UserSession } from '../../../types/auth';

interface AssignLicenseModalProps {
  isOpen: boolean;
  license: SoftwareLicense | null;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const AssignLicenseModal: React.FC<AssignLicenseModalProps> = ({
  isOpen,
  license,
  onClose,
  onSuccess,
  session,
}) => {
  const [assignedType, setAssignedType] = useState<SoftwareLicenseAssignment['assignedType']>('TEACHER');
  const [entityName, setEntityName] = useState('');
  const [entityId, setEntityId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !license) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityName.trim()) {
      setError('Please provide assignee name.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      itSoftwareLicenseService.assignSeat(
        license.id,
        {
          assignedType,
          assignedEntityId: entityId.trim() || `usr-${Date.now()}`,
          assignedEntityName: entityName.trim(),
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to assign license seat.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Assign License Seat
              </h2>
              <p className="text-xs text-slate-500">
                {license.softwareProductName} ({license.quantityAvailable} available)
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
              Assignee Category *
            </label>
            <select
              value={assignedType}
              onChange={(e) => setAssignedType(e.target.value as any)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              <option value="TEACHER">TEACHER (Faculty member)</option>
              <option value="EMPLOYEE">EMPLOYEE (Administrative staff)</option>
              <option value="STUDENT">STUDENT (Enrolled scholar)</option>
              <option value="ASSET">ASSET (Shared lab computer)</option>
              <option value="DEPARTMENT">DEPARTMENT (Departmental pool)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Assignee Name / Asset Tag *
            </label>
            <input
              type="text"
              required
              value={entityName}
              onChange={(e) => setEntityName(e.target.value)}
              placeholder="e.g. Elena Rostova or Lab-PC-012"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Assignee Reference ID (Optional)
            </label>
            <input
              type="text"
              value={entityId}
              onChange={(e) => setEntityId(e.target.value)}
              placeholder="e.g. EMP-2024-0091 or TGG-AST-0012"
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
              className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Assigning...' : 'Confirm Seat Assignment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

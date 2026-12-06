import React, { useState } from 'react';
import { X, CheckCircle2, XCircle, Clock, AlertTriangle, Briefcase, UserCheck } from 'lucide-react';
import { MaintenanceRequest } from '../../../types/maintenance';
import { maintenanceRequestService } from '../../../services/maintenance/maintenanceRequestService';
import { workOrderService } from '../../../services/maintenance/workOrderService';
import { maintenanceSettingsService } from '../../../services/maintenance/maintenanceSettingsService';
import { UserSession } from '../../../types/auth';

interface TriageRequestModalProps {
  isOpen: boolean;
  request: MaintenanceRequest | null;
  onClose: () => void;
  onSuccess: () => void;
  session?: UserSession | null;
}

export const TriageRequestModal: React.FC<TriageRequestModalProps> = ({
  isOpen,
  request,
  onClose,
  onSuccess,
  session,
}) => {
  const teams = maintenanceSettingsService.getAllTeams();

  const [action, setAction] = useState<'APPROVE' | 'REJECT' | 'UNDER_REVIEW'>('APPROVE');
  const [assignedTeamId, setAssignedTeamId] = useState(teams[0]?.id || '');
  const [assignedTechnicianName, setAssignedTechnicianName] = useState('');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split('T')[0]);
  const [triageNotes, setTriageNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !request) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (action === 'REJECT' && !rejectionReason.trim()) {
      setError('Please provide a specific reason for rejecting this maintenance request.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const team = teams.find((t) => t.id === assignedTeamId);

      // Triage request
      maintenanceRequestService.triageRequest(
        request.id,
        {
          action,
          notes: triageNotes.trim() || undefined,
          assignedTeamId: team?.id,
          assignedTeamName: team?.name,
          assignedTechnicianName: assignedTechnicianName.trim() || team?.supervisorName || undefined,
          rejectionReason: action === 'REJECT' ? rejectionReason.trim() : undefined,
        },
        session
      );

      // If approved, automatically convert and dispatch work order!
      if (action === 'APPROVE') {
        workOrderService.createWorkOrder(
          {
            sourceType: 'MAINTENANCE_REQUEST',
            sourceReferenceId: request.id,
            sourceReferenceNumber: request.requestNumber,
            organizationId: request.organizationId,
            campusId: request.campusId,
            campusName: request.campusName,
            buildingName: request.buildingName,
            roomName: request.roomName,
            locationDetails: request.locationDetails,
            assetName: request.affectedAssetName,
            assetNumber: request.affectedAssetNumber,
            title: request.title,
            description: `${request.description}\n\nTriage Notes: ${triageNotes || 'Approved during facilities review.'}`,
            categoryId: request.categoryId,
            categoryName: request.categoryName,
            priority: request.priority,
            scheduledDate,
            assignedTeamId: team?.id,
            assignedTeamName: team?.name,
            assignedTechnicianName: assignedTechnicianName.trim() || team?.supervisorName,
          },
          session
        );
      }

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to triage request.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Triage Maintenance Request</h2>
            <p className="text-xs text-slate-400">
              {request.requestNumber} • Reported by {request.requestedByEmployeeName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 bg-slate-50 border-b border-slate-200">
          <p className="text-xs font-bold text-slate-800">{request.title}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {request.locationDetails} • Priority: <span className="font-semibold text-slate-700">{request.priority}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Triage Decision</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAction('APPROVE')}
                className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition-colors ${
                  action === 'APPROVE'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Approve & Dispatch
              </button>

              <button
                type="button"
                onClick={() => setAction('UNDER_REVIEW')}
                className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition-colors ${
                  action === 'UNDER_REVIEW'
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <Clock className="w-4 h-4 text-amber-600" />
                Under Review
              </button>

              <button
                type="button"
                onClick={() => setAction('REJECT')}
                className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition-colors ${
                  action === 'REJECT'
                    ? 'border-rose-500 bg-rose-50 text-rose-800'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <XCircle className="w-4 h-4 text-rose-600" />
                Reject
              </button>
            </div>
          </div>

          {action === 'APPROVE' && (
            <div className="space-y-3 p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assign Maintenance Team
                  </label>
                  <select
                    value={assignedTeamId}
                    onChange={(e) => setAssignedTeamId(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (Lead: {t.supervisorName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Technician Assignee
                  </label>
                  <input
                    type="text"
                    value={assignedTechnicianName}
                    onChange={(e) => setAssignedTechnicianName(e.target.value)}
                    placeholder="e.g. Marcus Bradley"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Scheduled Work Date
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl bg-white"
                />
              </div>
            </div>
          )}

          {action === 'REJECT' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rejection Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why this request is declined (e.g. duplicate issue, user responsibility, non-school property)..."
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Internal Triage Notes
            </label>
            <textarea
              rows={2}
              value={triageNotes}
              onChange={(e) => setTriageNotes(e.target.value)}
              placeholder="Notes for the facilities log or instructions for technicians..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2 text-xs font-semibold text-white rounded-xl shadow-sm transition-colors flex items-center gap-2 ${
                action === 'APPROVE'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : action === 'REJECT'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              {isSubmitting ? 'Saving...' : 'Confirm Triage'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

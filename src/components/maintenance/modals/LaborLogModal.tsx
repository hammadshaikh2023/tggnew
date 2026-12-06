import React, { useState } from 'react';
import { X, Clock, AlertTriangle, UserCheck } from 'lucide-react';
import { MaintenanceWorkOrder } from '../../../types/maintenance';
import { workOrderService } from '../../../services/maintenance/workOrderService';
import { UserSession } from '../../../types/auth';

interface LaborLogModalProps {
  isOpen: boolean;
  workOrder: MaintenanceWorkOrder | null;
  onClose: () => void;
  onSuccess: () => void;
  session?: UserSession | null;
}

export const LaborLogModal: React.FC<LaborLogModalProps> = ({
  isOpen,
  workOrder,
  onClose,
  onSuccess,
  session,
}) => {
  const [technicianName, setTechnicianName] = useState(
    workOrder?.assignedTechnicianName || session?.fullName || 'Technician'
  );
  const [activityDescription, setActivityDescription] = useState('');
  const [hours, setHours] = useState('1');
  const [minutes, setMinutes] = useState('30');
  const [hourlyRate, setHourlyRate] = useState('45');
  const [isInternalStaff, setIsInternalStaff] = useState(true);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !workOrder) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityDescription.trim()) {
      setError('Please provide an activity description of the work performed.');
      return;
    }

    const totalMinutes = (parseInt(hours) || 0) * 60 + (parseInt(minutes) || 0);
    if (totalMinutes <= 0) {
      setError('Duration must be greater than zero minutes.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      workOrderService.addLaborLog(workOrder.id, {
        technicianEmployeeId: session?.userId || 'emp_tech_01',
        technicianName: technicianName.trim(),
        activityDescription: activityDescription.trim(),
        durationMinutes: totalMinutes,
        hourlyRateReference: Math.round((parseFloat(hourlyRate) || 45) * 100),
        isInternalStaff,
        notes: notes.trim() || undefined,
      });

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to record labor log.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Log Technician Labor</h2>
              <p className="text-[11px] text-slate-400">{workOrder.workOrderNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Technician Name
            </label>
            <input
              type="text"
              required
              value={technicianName}
              onChange={(e) => setTechnicianName(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Activity Description <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={activityDescription}
              onChange={(e) => setActivityDescription(e.target.value)}
              placeholder="e.g. Dismantled blower housing, replaced capacitor and checked amp draw"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hours</label>
              <input
                type="number"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Minutes</label>
              <input
                type="number"
                min="0"
                max="59"
                step="5"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hourly Rate ($) Reference
              </label>
              <input
                type="number"
                min="0"
                step="5"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInternalStaff}
                  onChange={(e) => setIsInternalStaff(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                />
                Internal School Staff
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes (Optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional remarks or observations..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              {isSubmitting ? 'Saving...' : 'Add Labor Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

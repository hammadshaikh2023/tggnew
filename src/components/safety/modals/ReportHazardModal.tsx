import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  MapPin,
  Calendar,
  CheckCircle2,
  Wrench,
} from 'lucide-react';
import { SafetyHazard } from '../../../types/safety';
import { hazardInspectionService } from '../../../services/safety/hazardInspectionService';
import { UserSession } from '../../../types/auth';

interface ReportHazardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const ReportHazardModal: React.FC<ReportHazardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SafetyHazard['category']>('ELECTRICAL');
  const [severity, setSeverity] = useState<SafetyHazard['severity']>('HIGH');
  const [locationDescription, setLocationDescription] = useState('');
  const [buildingId, setBuildingId] = useState('Building-A');
  const [roomNumber, setRoomNumber] = useState('');
  const [description, setDescription] = useState('');
  const [immediateMitigationTaken, setImmediateMitigationTaken] = useState('');
  const [targetResolutionDate, setTargetResolutionDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [assignedToName, setAssignedToName] = useState('Campus Facilities / Maintenance Unit');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationDescription.trim() || !description.trim()) {
      setError('Please provide hazard title, location, and description.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      hazardInspectionService.reportHazard(
        {
          campusId: session.campusId || 'campus-main',
          building: buildingId || 'Main Building',
          room: roomNumber.trim() || undefined,
          category,
          severity,
          description: title.trim() ? `${title.trim()} — ${description.trim()}` : description.trim(),
          ownerName: assignedToName.trim() || session.fullName || 'Safety Officer',
          targetResolutionDate,
          correctiveAction: immediateMitigationTaken.trim() || undefined,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to log safety hazard.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        <div className="px-6 py-4 bg-gradient-to-r from-amber-600 to-orange-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Log Campus Safety Hazard</h2>
              <p className="text-xs text-amber-100">
                Register risks for immediate maintenance abatement & compliance tracking
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Hazard Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Exposed 240V junction box wiring in Corridor 3"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Hazard Classification *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SafetyHazard['category'])}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="ELECTRICAL">Electrical / Wiring</option>
                <option value="FIRE_SAFETY">Fire Safety / Blocked Exit</option>
                <option value="SLIP_TRIP_FALL">Slip / Trip / Fall Danger</option>
                <option value="CHEMICAL_HAZMAT">Chemical / Hazardous Material</option>
                <option value="STRUCTURAL">Structural / Ceiling / Glass</option>
                <option value="BIOLOGICAL">Biological / Sanitation</option>
                <option value="AIR_QUALITY">Air Quality / Fumes</option>
                <option value="PLAYGROUND_EQUIPMENT">Playground / Sports Apparatus</option>
                <option value="VEHICULAR_TRAFFIC">Vehicular / Drop-off Traffic</option>
                <option value="SECURITY_VULNERABILITY">Perimeter / Door Lock Vulnerability</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Risk Severity *
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SafetyHazard['severity'])}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="LOW">LOW (Observation / Minor cosmetic issue)</option>
                <option value="MEDIUM">MEDIUM (Moderate hazard; resolve within 7 days)</option>
                <option value="HIGH">HIGH (Immediate risk to students/staff)</option>
                <option value="CRITICAL">CRITICAL (Life safety hazard; cordon immediately)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location Details *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={locationDescription}
                  onChange={(e) => setLocationDescription(e.target.value)}
                  placeholder="e.g. West Stairwell Landing 2nd Floor"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Abatement Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="date"
                  required
                  value={targetResolutionDate}
                  onChange={(e) => setTargetResolutionDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Hazard Description & Findings *
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide exact details of the unsafe condition..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Immediate Mitigation Implemented (e.g. Caution tape, circuit breaker tripped)
            </label>
            <input
              type="text"
              value={immediateMitigationTaken}
              onChange={(e) => setImmediateMitigationTaken(e.target.value)}
              placeholder="e.g. Area cordoned off with barrier cones and caution tape"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-md transition-colors"
            >
              {submitting ? 'Registering...' : 'Register Hazard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

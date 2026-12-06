import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Flame,
  ShieldAlert,
  MapPin,
  User,
  Users,
  CheckCircle2,
  Phone,
} from 'lucide-react';
import { EmergencyIncidentType, IncidentSeverity } from '../../../types/safety';
import { safetyIncidentService } from '../../../services/safety/safetyIncidentService';
import { UserSession } from '../../../types/auth';

interface ReportIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const ReportIncidentModal: React.FC<ReportIncidentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<EmergencyIncidentType>('FIRE');
  const [severity, setSeverity] = useState<IncidentSeverity>('HIGH');
  const [locationDescription, setLocationDescription] = useState('');
  const [buildingId, setBuildingId] = useState('Building-A');
  const [commanderName, setCommanderName] = useState(session.name || 'Safety Director');
  const [commanderPhone, setCommanderPhone] = useState('+1 (555) 900-1111');
  const [initialObservations, setInitialObservations] = useState('');
  const [deployFirstAid, setDeployFirstAid] = useState(true);
  const [deployFacilities, setDeployFacilities] = useState(true);
  const [deployEvacMarshals, setDeployEvacMarshals] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationDescription.trim()) {
      setError('Please provide incident title and specific location.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const responseTeams: string[] = [];
      if (deployFirstAid) responseTeams.push('Campus First Aid & Triage Team');
      if (deployFacilities) responseTeams.push('Facilities & Utilities Emergency Unit');
      if (deployEvacMarshals) responseTeams.push('Evacuation Marshals Team');

      safetyIncidentService.createIncident(
        {
          campusId: session.campusId || 'campus-main',
          title: title.trim(),
          type,
          severity,
          locationDescription: locationDescription.trim(),
          buildingId,
          commanderId: session.userId,
          commanderName: commanderName.trim(),
          commanderPhone: commanderPhone.trim(),
          initialObservations: initialObservations.trim(),
          immediateActionsTaken: [
            'Emergency broadcast triggered',
            'Perimeter safety protocol initiated',
            'Incident Command post established',
          ],
          responseTeamsDeployed: responseTeams,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to activate emergency incident.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-rose-200 dark:border-rose-900/50 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-rose-600 to-red-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <Flame className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Report Active Emergency Incident</h2>
              <p className="text-xs text-rose-100">
                Immediately mobilizes Incident Command System (ICS) & sets campus alert
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Incident Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Science Wing Chemical Spillage / Electrical Odor"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Incident Category *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as EmergencyIncidentType)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-rose-500"
              >
                <option value="FIRE">Fire / Smoke Condition</option>
                <option value="MEDICAL_EMERGENCY">Medical Emergency / Severe Injury</option>
                <option value="EARTHQUAKE">Earthquake / Seismic Tremor</option>
                <option value="SEVERE_WEATHER">Severe Weather / Flash Flood</option>
                <option value="HAZARDOUS_MATERIAL">Hazardous Material / Chemical Spill</option>
                <option value="GAS_LEAK">Gas Leak / Odor</option>
                <option value="POWER_FAILURE">Power Failure / Grid Outage</option>
                <option value="STRUCTURAL_ISSUE">Structural Issue / Building Compromise</option>
                <option value="SECURITY_INCIDENT">Security Incident / Perimeter Breach</option>
                <option value="MISSING_PERSON">Missing Person / Student Disappearance</option>
                <option value="OTHER">Other Operational Emergency</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Severity Level *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['MODERATE', 'HIGH', 'CRITICAL'] as IncidentSeverity[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSeverity(lvl)}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border transition-colors ${
                      severity === lvl
                        ? lvl === 'CRITICAL'
                          ? 'bg-red-600 text-white border-red-700 ring-2 ring-red-400'
                          : lvl === 'HIGH'
                          ? 'bg-amber-600 text-white border-amber-700 ring-2 ring-amber-400'
                          : 'bg-yellow-500 text-slate-900 border-yellow-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Primary Building / Sector
              </label>
              <select
                value={buildingId}
                onChange={(e) => setBuildingId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-rose-500"
              >
                <option value="Building-A">Building A - Science & Technology Complex</option>
                <option value="Building-B">Building B - Senior Academic Wing</option>
                <option value="Building-C">Building C - Junior School & Primary</option>
                <option value="Building-D">Building D - Sports Arena & Gymnasium</option>
                <option value="Building-E">Building E - Dining Hall & Auditorium</option>
                <option value="Perimeter-Grounds">Perimeter Grounds / Campus Grounds</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Exact Location Details *
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={locationDescription}
                onChange={(e) => setLocationDescription(e.target.value)}
                placeholder="e.g. Science Wing Floor 2, Chemistry Lab 204 north fume hood"
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Designated Incident Commander *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={commanderName}
                  onChange={(e) => setCommanderName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Commander Hotline / Radio
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={commanderPhone}
                  onChange={(e) => setCommanderPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Initial Observations & Assessment
            </label>
            <textarea
              rows={2}
              value={initialObservations}
              onChange={(e) => setInitialObservations(e.target.value)}
              placeholder="Describe what is visible, any immediate risk of spread, or immediate casualties observed..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {/* Response Teams */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2">
              Immediate Response Team Mobilization:
            </span>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={deployFirstAid}
                  onChange={(e) => setDeployFirstAid(e.target.checked)}
                  className="rounded text-rose-600 focus:ring-rose-500"
                />
                First Aid & Medical Triage
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={deployFacilities}
                  onChange={(e) => setDeployFacilities(e.target.checked)}
                  className="rounded text-rose-600 focus:ring-rose-500"
                />
                Facilities & Utilities Isolation
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={deployEvacMarshals}
                  onChange={(e) => setDeployEvacMarshals(e.target.checked)}
                  className="rounded text-rose-600 focus:ring-rose-500"
                />
                Evacuation Marshals
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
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
              className="px-5 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-md transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <ShieldAlert className="w-4 h-4" />
              {submitting ? 'Activating Command...' : 'Activate Emergency Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

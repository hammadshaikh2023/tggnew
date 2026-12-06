import React, { useState } from 'react';
import { X, Wrench, AlertTriangle, ShieldCheck, MapPin, Building, Layers } from 'lucide-react';
import { MaintenancePriority } from '../../../types/maintenance';
import { maintenanceRequestService } from '../../../services/maintenance/maintenanceRequestService';
import { maintenanceSettingsService } from '../../../services/maintenance/maintenanceSettingsService';
import { UserSession } from '../../../types/auth';

interface RequestCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session?: UserSession | null;
}

export const RequestCreateModal: React.FC<RequestCreateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const categories = maintenanceSettingsService.getAllCategories();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [campusId, setCampusId] = useState(session?.campusId || 'campus_main');
  const [campusName, setCampusName] = useState('Main Campus');
  const [buildingName, setBuildingName] = useState('Academic Block A');
  const [roomName, setRoomName] = useState('Lab 204');
  const [locationDetails, setLocationDetails] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'mcat_hvac');
  const [priority, setPriority] = useState<MaintenancePriority>('NORMAL');
  const [affectedAssetName, setAffectedAssetName] = useState('');
  const [affectedAssetNumber, setAffectedAssetNumber] = useState('');
  const [availabilityImpact, setAvailabilityImpact] = useState<'NONE' | 'LOW' | 'ROOM_OFFLINE' | 'BUILDING_OFFLINE'>('NONE');
  const [safetyImpact, setSafetyImpact] = useState<'NONE' | 'MINOR_HAZARD' | 'MAJOR_SAFETY_RISK' | 'CRITICAL_EVACUATION_RISK'>('NONE');
  const [preferredServiceWindow, setPreferredServiceWindow] = useState('After Classes (After 3:30 PM)');
  const [submitImmediately, setSubmitImmediately] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a descriptive title for the maintenance request.');
      return;
    }
    if (!locationDetails.trim()) {
      setError('Please specify the location details (e.g. room number, floor, or landmark).');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const selectedCategory = categories.find((c) => c.id === categoryId);

      maintenanceRequestService.createRequest(
        {
          title,
          description,
          campusId,
          campusName,
          buildingName,
          roomName,
          locationDetails,
          categoryId,
          categoryName: selectedCategory?.name || 'General Maintenance',
          priority,
          affectedAssetName: affectedAssetName.trim() || undefined,
          affectedAssetNumber: affectedAssetNumber.trim() || undefined,
          availabilityImpact,
          safetyImpact,
          preferredServiceWindow,
          submitImmediately,
        },
        session
      );

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to submit maintenance request.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Report Maintenance Issue</h2>
              <p className="text-xs text-slate-400">
                Submit an operational repair, plumbing, HVAC, or electrical work request
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Issue Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Science Lab AC unit leaking water over bench"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.defaultPriority})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority <span className="text-rose-500">*</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as MaintenancePriority)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              >
                <option value="LOW">Low (Minor cosmetic / non-urgent)</option>
                <option value="NORMAL">Normal (Routine school repair)</option>
                <option value="HIGH">High (Disrupts learning or operations)</option>
                <option value="URGENT">Urgent (Major equipment outage / 4h SLA)</option>
                <option value="CRITICAL">Critical (Immediate safety hazard)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus</label>
              <select
                value={campusId}
                onChange={(e) => {
                  setCampusId(e.target.value);
                  setCampusName(e.target.value === 'campus_primary' ? 'Primary Campus' : 'Main Campus');
                }}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="campus_main">Main Senior Campus</option>
                <option value="campus_primary">Primary & Junior Campus</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Building</label>
              <input
                type="text"
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                placeholder="e.g. Science Wing"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room / Space</label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. Physics Lab 202"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Exact Location Details <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={locationDetails}
              onChange={(e) => setLocationDetails(e.target.value)}
              placeholder="e.g. Academic Block A, 2nd Floor, Room 204 near western window row"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Affected School Asset (Optional)
              </label>
              <input
                type="text"
                value={affectedAssetName}
                onChange={(e) => setAffectedAssetName(e.target.value)}
                placeholder="e.g. Carrier Split AC Unit 24,000 BTU"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asset Tag / Barcode Number
              </label>
              <input
                type="text"
                value={affectedAssetNumber}
                onChange={(e) => setAffectedAssetNumber(e.target.value)}
                placeholder="e.g. TGG-AST-2026-000108"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Classroom / Operational Impact
              </label>
              <select
                value={availabilityImpact}
                onChange={(e) => setAvailabilityImpact(e.target.value as any)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="NONE">None - Normal operations continue</option>
                <option value="LOW">Low - Minor inconvenience</option>
                <option value="ROOM_OFFLINE">Room Offline - Cannot hold classes</option>
                <option value="BUILDING_OFFLINE">Building Offline - Major disruption</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Safety & Hazard Risk
              </label>
              <select
                value={safetyImpact}
                onChange={(e) => setSafetyImpact(e.target.value as any)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="NONE">None (Safe operational defect)</option>
                <option value="MINOR_HAZARD">Minor Hazard (Slip risk / sharp edge)</option>
                <option value="MAJOR_SAFETY_RISK">Major Risk (Exposed wiring / gas smell)</option>
                <option value="CRITICAL_EVACUATION_RISK">Critical (Immediate danger)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Problem Description & Symptoms
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide exact details: when did it start, strange noises, leaks, odors, error codes..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Service Window
            </label>
            <input
              type="text"
              value={preferredServiceWindow}
              onChange={(e) => setPreferredServiceWindow(e.target.value)}
              placeholder="e.g. After 3:30 PM, Weekend, or Early Morning"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="submitImmediately"
              checked={submitImmediately}
              onChange={(e) => setSubmitImmediately(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
            />
            <label htmlFor="submitImmediately" className="text-xs text-slate-700">
              Submit directly to facilities triage queue (uncheck to save as Draft)
            </label>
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
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
            >
              <Wrench className="w-4 h-4" />
              {isSubmitting ? 'Submitting...' : submitImmediately ? 'Submit Request' : 'Save as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

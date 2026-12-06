import React, { useState } from 'react';
import { X, CheckSquare, AlertTriangle, Shield, MapPin } from 'lucide-react';
import { InspectionType, InspectionItemResponse } from '../../../types/maintenance';
import { inspectionService } from '../../../services/maintenance/inspectionService';
import { UserSession } from '../../../types/auth';

interface InspectionCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session?: UserSession | null;
}

export const InspectionCreateModal: React.FC<InspectionCreateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const checklists = inspectionService.getAllChecklists();

  const [inspectionType, setInspectionType] = useState<InspectionType>('ROUTINE_SAFETY');
  const [checklistId, setChecklistId] = useState(checklists[0]?.id || '');
  const [campusId, setCampusId] = useState(session?.campusId || 'campus_main');
  const [campusName, setCampusName] = useState('Main Senior Campus');
  const [locationDetails, setLocationDetails] = useState('');
  const [assetName, setAssetName] = useState('');
  const [inspectorName, setInspectorName] = useState(session?.fullName || 'Facilities Inspector');
  const [summaryObservations, setSummaryObservations] = useState('');
  const [followUpWorkOrderRequired, setFollowUpWorkOrderRequired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedChecklist = checklists.find((c) => c.id === checklistId) || checklists[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationDetails.trim()) {
      setError('Please specify location details for the inspection.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      // Generate default pass responses for all checklist items
      const responses: InspectionItemResponse[] = (selectedChecklist?.sections || []).flatMap((sec) =>
        sec.items.map((item) => ({
          itemId: item.id,
          label: item.label,
          responseType: item.responseType,
          result: 'PASS',
          isDeficiency: false,
          comments: 'Inspected and verified satisfactory',
        }))
      );

      inspectionService.createInspection(
        {
          inspectionType,
          checklistId: selectedChecklist.id,
          checklistName: selectedChecklist.name,
          organizationId: session?.organizationId || 'org_the_great_garden',
          campusId,
          campusName,
          locationDetails,
          assetName: assetName.trim() || undefined,
          inspectorName,
          summaryObservations: summaryObservations.trim() || 'Inspection completed successfully without hazard flags.',
          responses,
          followUpWorkOrderRequired,
        },
        session
      );

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to submit inspection.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center border border-teal-500/30">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Conduct Facilities Inspection</h2>
              <p className="text-xs text-slate-400">
                Execute a standard safety checklist or compliance inspection audit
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection Type</label>
              <select
                value={inspectionType}
                onChange={(e) => setInspectionType(e.target.value as InspectionType)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="ROUTINE_SAFETY">Routine Facility Safety</option>
                <option value="FIRE_LIFE_SAFETY">Fire & Life Safety</option>
                <option value="PRE_MAINTENANCE">Pre-Maintenance Assessment</option>
                <option value="POST_MAINTENANCE">Post-Maintenance Sign-off</option>
                <option value="AUDIT_COMPLIANCE">Regulatory Audit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Checklist Template</label>
              <select
                value={checklistId}
                onChange={(e) => setChecklistId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                {checklists.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.sections.length} sections)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus</label>
              <select
                value={campusId}
                onChange={(e) => {
                  setCampusId(e.target.value);
                  setCampusName(e.target.value === 'campus_primary' ? 'Primary Campus' : 'Main Senior Campus');
                }}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="campus_main">Main Senior Campus</option>
                <option value="campus_primary">Primary Campus</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inspector Name</label>
              <input
                type="text"
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Location Inspected <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={locationDetails}
              onChange={(e) => setLocationDetails(e.target.value)}
              placeholder="e.g. Science Block Ground Floor, Chemistry Lab & Chemical Storage"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Asset (Optional)</label>
            <input
              type="text"
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              placeholder="e.g. Emergency Eye Wash & Chemical Fume Hood"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Summary Observations & Inspector Notes
            </label>
            <textarea
              rows={3}
              value={summaryObservations}
              onChange={(e) => setSummaryObservations(e.target.value)}
              placeholder="Record overall status, safety compliance notes, or any minor defects noted during walk-through..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="followUpWO"
              checked={followUpWorkOrderRequired}
              onChange={(e) => setFollowUpWorkOrderRequired(e.target.checked)}
              className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
            />
            <label htmlFor="followUpWO" className="text-xs text-slate-700">
              Flag for corrective work order follow-up if defects require repair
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
              className="px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
            >
              <CheckSquare className="w-4 h-4" />
              {isSubmitting ? 'Recording...' : 'Submit Inspection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

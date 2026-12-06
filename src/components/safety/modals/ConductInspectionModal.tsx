import React, { useState } from 'react';
import {
  X,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Calendar,
  MapPin,
  User,
} from 'lucide-react';
import { SafetyInspectionType, InspectionResult } from '../../../types/safety';
import { hazardInspectionService } from '../../../services/safety/hazardInspectionService';
import { UserSession } from '../../../types/auth';

interface ConductInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session: UserSession;
}

export const ConductInspectionModal: React.FC<ConductInspectionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const [type, setType] = useState<SafetyInspectionType>('FIRE_EQUIPMENT');
  const [location, setLocation] = useState('Science Wing & Main Academic Corridor');
  const [inspectorName, setInspectorName] = useState(session.name || 'Certified Safety Inspector');
  const [inspectorTitle, setInspectorTitle] = useState('Campus Safety & Compliance Officer');

  // Default checklist
  const [checklist, setChecklist] = useState([
    { id: '1', itemText: 'Pressure gauge indicator in green operational zone', status: 'PASS' as const, notes: 'All units calibrated' },
    { id: '2', itemText: 'Inspection tag signed and unbroken safety pin in place', status: 'PASS' as const, notes: 'Tagged for current year' },
    { id: '3', itemText: 'Extinguisher clearly visible and unobstructed by furniture/displays', status: 'PASS' as const, notes: 'Clear 36-inch perimeter' },
    { id: '4', itemText: 'No visible corrosion, nozzle clogging, or hose deterioration', status: 'PASS' as const, notes: 'Dry powder charge intact' },
    { id: '5', itemText: 'Emergency signage illuminated and mounted at required 60-inch height', status: 'PASS' as const, notes: 'Photo-luminescent signs intact' },
  ]);

  const [summaryNotes, setSummaryNotes] = useState('All 18 fire extinguisher stations inspected; full pressure compliance.');
  const [result, setResult] = useState<InspectionResult>('PASSED');
  const [nextDue, setNextDue] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().split('T')[0];
  });
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const toggleItemStatus = (id: string, newStatus: 'PASS' | 'FAIL' | 'NA') => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );
  };

  const handleItemNote = (id: string, notes: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, notes } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const fails = checklist.filter((i) => i.status === 'FAIL');

      hazardInspectionService.recordInspection(
        {
          campusId: session.campusId || 'campus-main',
          type,
          inspectorName: inspectorName.trim(),
          inspectorRole: inspectorTitle.trim(),
          result: fails.length > 0 ? 'PASSED_WITH_DEFICIENCIES' : result,
          findings: `${summaryNotes.trim()} (${location.trim()})`,
          deficienciesCount: fails.length,
          nextInspectionDate: nextDue,
        },
        session
      );

      onSuccess();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-lg">
              <ClipboardCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Perform Certified Safety Inspection</h2>
              <p className="text-xs text-slate-400">
                Item-by-item verification with compliance certification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Inspection Domain *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as SafetyInspectionType)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="FIRE_EQUIPMENT">Fire Extinguishers & Suppression</option>
                <option value="EMERGENCY_LIGHTING">Emergency Exits & Exit Lighting</option>
                <option value="FIRST_AID_AED">First Aid Kits & AED Units</option>
                <option value="HAZMAT_LABS">Hazardous Materials & Chem Lab</option>
                <option value="ELECTRICAL_PANELS">Electrical Panels & Breakers</option>
                <option value="EVACUATION_ROUTES">Evacuation Routes & Stairwells</option>
                <option value="STRUCTURAL_PERIMETER">Structural Perimeter & Roofing</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location / Facility Scope *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Lead Inspector Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={inspectorName}
                  onChange={(e) => setInspectorName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Next Inspection Recertification Due *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="date"
                  required
                  value={nextDue}
                  onChange={(e) => setNextDue(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Checklist */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Standard Compliance Checklist
            </label>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-slate-900 dark:text-white">
                    <span>{item.itemText}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(['PASS', 'FAIL', 'NA'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => toggleItemStatus(item.id, st)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border transition-colors ${
                            item.status === st
                              ? st === 'PASS'
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : st === 'FAIL'
                                ? 'bg-rose-600 text-white border-rose-700'
                                : 'bg-slate-600 text-white border-slate-700'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) => handleItemNote(item.id, e.target.value)}
                    placeholder="Inspection note for this item..."
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Overall Result Certification *
            </label>
            <select
              value={result}
              onChange={(e) => setResult(e.target.value as InspectionResult)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
            >
              <option value="PASSED">PASSED — Full Safety Compliance Certified</option>
              <option value="PASSED_WITH_DEFICIENCIES">PASSED WITH DEFICIENCIES — Minor Deficiencies Pending Remediation</option>
              <option value="FAILED">FAILED — Non-Compliant Hazards Present</option>
            </select>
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
              className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-md transition-colors"
            >
              {submitting ? 'Certifying...' : 'Certify & Save Inspection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

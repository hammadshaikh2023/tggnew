import React, { useState } from 'react';
import {
  X,
  AlertOctagon,
  MapPin,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { EvacuationOrder, EvacuationType, AssemblyPoint, EvacuationZone } from '../../../types/safety';
import { evacuationService } from '../../../services/safety/evacuationService';
import { UserSession } from '../../../types/auth';

interface IssueEvacuationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  assemblyPoints: AssemblyPoint[];
  zones: EvacuationZone[];
  activeIncidentId?: string;
  session: UserSession;
}

export const IssueEvacuationModal: React.FC<IssueEvacuationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  assemblyPoints,
  zones,
  activeIncidentId,
  session,
}) => {
  const [orderType, setOrderType] = useState<EvacuationType>('FULL_CAMPUS');
  const [selectedZones, setSelectedZones] = useState<string[]>(zones.map((z) => z.id));
  const [selectedPoints, setSelectedPoints] = useState<string[]>(
    assemblyPoints.slice(0, 2).map((p) => p.id)
  );
  const [instructions, setInstructions] = useState(
    'Proceed immediately via nearest primary stairwells. Leave backpacks and heavy items in classrooms. Maintain single-file lines. Classroom teachers take attendance folders.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleZone = (id: string) => {
    setSelectedZones((prev) =>
      prev.includes(id) ? prev.filter((z) => z !== id) : [...prev, id]
    );
  };

  const togglePoint = (id: string) => {
    setSelectedPoints((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPoints.length === 0) {
      setError('Please select at least one primary assembly point.');
      return;
    }
    if (orderType === 'ZONE_SPECIFIC' && selectedZones.length === 0) {
      setError('Please select the affected zones for this order.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      evacuationService.issueEvacuationOrder(
        {
          campusId: session.campusId || 'campus-main',
          incidentId: activeIncidentId,
          type: orderType,
          affectedZones: orderType === 'FULL_CAMPUS' ? zones.map((z) => z.id) : selectedZones,
          primaryAssemblyPoints: selectedPoints,
          specialInstructions: instructions.split('\n').filter((i) => i.trim().length > 0),
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to issue evacuation order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-rose-300 dark:border-rose-900 overflow-hidden my-8">
        <div className="px-6 py-4 bg-gradient-to-r from-red-600 to-rose-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <AlertOctagon className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Declare Campus Evacuation Order</h2>
              <p className="text-xs text-rose-100">
                Sounds campus bells, broadcasts evacuation routes, and activates muster points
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
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Evacuation Scope & Movement Directive *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { type: 'FULL_CAMPUS', label: 'Full Campus Evacuation', desc: 'All buildings immediately evacuate to muster fields' },
                { type: 'ZONE_SPECIFIC', label: 'Zone-Specific Evacuation', desc: 'Specific wings evacuate; remainder remain in class' },
                { type: 'SHELTER_IN_PLACE', label: 'Shelter In Place', desc: 'Remain indoors, seal windows, severe weather protocol' },
                { type: 'RESTRICTED_MOVEMENT', label: 'Restricted Movement', desc: 'Classes locked in place; hallways cleared immediately' },
              ].map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => setOrderType(opt.type as EvacuationType)}
                  className={`p-3 text-left rounded-lg border transition-all ${
                    orderType === opt.type
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 ring-1 ring-red-500'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Designate Primary Assembly Points *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {assemblyPoints.map((pt) => {
                const isSelected = selectedPoints.includes(pt.id);
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => togglePoint(pt.id)}
                    className={`p-2.5 text-left rounded-lg border text-xs flex items-center justify-between ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div>
                      <span className="font-bold">{pt.code}: {pt.name}</span>
                      <span className="block text-[10px] text-slate-400">Cap: {pt.capacity} • {pt.locationDescription}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {orderType === 'ZONE_SPECIFIC' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Affected Evacuation Zones *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {zones.map((z) => {
                  const isSelected = selectedZones.includes(z.id);
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => toggleZone(z.id)}
                      className={`p-2 text-left rounded-lg border text-xs ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-bold">{z.zoneCode}</div>
                      <div className="text-[10px] text-slate-400">{z.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Directives & Special Instructions Broadcast
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-red-500"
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
              className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-md transition-colors flex items-center gap-2"
            >
              <ShieldAlert className="w-4 h-4" />
              {submitting ? 'Broadcasting Order...' : 'Confirm Evacuation Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

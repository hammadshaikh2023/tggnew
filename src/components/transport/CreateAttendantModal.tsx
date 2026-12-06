import React, { useState } from 'react';
import { Users, X, ShieldCheck } from 'lucide-react';
import { TransportRoute } from '../../types/transport';
import { Button } from '../ui/Button';

interface CreateAttendantModalProps {
  routes: TransportRoute[];
  nextAttendantNumber: number;
  onClose: () => void;
  onSubmit: (data: {
    attendantCode: string;
    fullName: string;
    phone: string;
    firstAidCertified: boolean;
    childSafetyTrained: boolean;
    currentAssignedRouteId?: string;
  }) => void;
}

export const CreateAttendantModal: React.FC<CreateAttendantModalProps> = ({
  routes,
  nextAttendantNumber,
  onClose,
  onSubmit,
}) => {
  const [attendantCode, setAttendantCode] = useState(
    `ATT-${String(nextAttendantNumber).padStart(3, '0')}`
  );
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+1 (555) ');
  const [firstAidCertified, setFirstAidCertified] = useState(true);
  const [childSafetyTrained, setChildSafetyTrained] = useState(true);
  const [currentAssignedRouteId, setCurrentAssignedRouteId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendantCode.trim() || !fullName.trim()) return;

    onSubmit({
      attendantCode: attendantCode.trim().toUpperCase(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      firstAidCertified,
      childSafetyTrained,
      currentAssignedRouteId: currentAssignedRouteId || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Enroll Bus Attendant</h3>
              <p className="text-xs text-slate-500">Student transit safety & supervision</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Attendant Code *</label>
            <input
              type="text"
              required
              value={attendantCode}
              onChange={(e) => setAttendantCode(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg font-mono font-bold uppercase"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Full Legal Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Maria Sanchez"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Contact Phone *</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Initial Route Assignment (Optional)
            </label>
            <select
              value={currentAssignedRouteId}
              onChange={(e) => setCurrentAssignedRouteId(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
            >
              <option value="">-- Assign Later --</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.routeCode} - {r.routeName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-100">
            <span className="font-semibold text-slate-800 block">Safety Qualifications</span>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={firstAidCertified}
                onChange={(e) => setFirstAidCertified(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-700">Certified in Pediatric First Aid & CPR</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={childSafetyTrained}
                onChange={(e) => setChildSafetyTrained(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-700">Completed Child Transit Behavior & Safety Course</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={!fullName}>
              Enroll Attendant
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Temporary Operational Override Modal (Phase 13B)
 * Permits transport administrators to schedule authorized single-day or multi-day
 * deviations (e.g. alternate drop-off stop, alternate bus, temporary sibling travel).
 */

import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  Calendar,
  Bus,
  MapPin,
  CheckCircle2,
  User,
} from 'lucide-react';
import {
  StudentTransportPlan,
  StudentTransportOperationalOverride,
  TransportRoute,
  TransportStop,
} from '../../types/transport';
import { transportService } from '../../services/transport/transportService';
import { studentTransportService } from '../../services/transport/studentTransportService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface TemporaryOverrideModalProps {
  plan: StudentTransportPlan;
  onClose: () => void;
  onSuccess: () => void;
}

export const TemporaryOverrideModal: React.FC<TemporaryOverrideModalProps> = ({
  plan,
  onClose,
  onSuccess,
}) => {
  const routes = transportService.getRoutesByCampus(plan.campusId).filter((r) => r.status === 'ACTIVE');
  const stops = transportService.getStopsByCampus(plan.campusId).filter((s) => s.status === 'ACTIVE');

  const [effectiveFrom, setEffectiveFrom] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [effectiveUntil, setEffectiveUntil] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [reason, setReason] = useState('');
  const [overrideRouteId, setOverrideRouteId] = useState(plan.pickupRouteId || '');
  const [overrideStopId, setOverrideStopId] = useState(plan.pickupStopId || '');
  const [overrideDropoffStopId, setOverrideDropoffStopId] = useState(plan.dropoffStopId || '');
  const [guardianContact, setGuardianContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedRoute = routes.find((r) => r.id === overrideRouteId);
  const selectedPickupStop = stops.find((s) => s.id === overrideStopId);
  const selectedDropoffStop = stops.find((s) => s.id === overrideDropoffStopId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;

    setSubmitting(true);
    try {
      studentTransportService.createTemporaryOverride({
        planId: plan.id,
        organizationId: plan.organizationId,
        campusId: plan.campusId,
        studentId: plan.studentId,
        studentName: plan.studentName,
        authorizedBy: 'usr_transport_coord',
        authorizedByName: 'Transport Coordinator',
        reason,
        effectiveFrom,
        effectiveUntil,
        temporaryPickupRouteId: selectedRoute?.id,
        temporaryPickupRouteCode: selectedRoute?.routeCode,
        temporaryPickupStopId: selectedPickupStop?.id,
        temporaryPickupStopName: selectedPickupStop?.name,
        temporaryDropoffRouteId: selectedRoute?.id,
        temporaryDropoffRouteCode: selectedRoute?.routeCode,
        temporaryDropoffStopId: selectedDropoffStop?.id,
        temporaryDropoffStopName: selectedDropoffStop?.name,
        guardianContactNumber: guardianContact || undefined,
        notes: `Authorized by Transport Coordinator on ${new Date().toLocaleDateString()}`,
      });

      onSuccess();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                Temporary Transport Deviation
              </h2>
              <p className="text-xs text-slate-500">
                Issue a single-day or temporary route/stop override for {plan.studentName}.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Plan Context */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span>Student: {plan.studentName}</span>
            <span className="text-slate-500">Adm: {plan.studentAdmissionNumber}</span>
          </div>
          <p className="text-slate-500">
            Regular: {plan.pickupRouteCode} • Stop: {plan.pickupStopName}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Override Reason / Emergency Justification *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Staying with grandparents this week; authorized after-school club"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                End Date (Inclusive) *
              </label>
              <input
                type="date"
                required
                value={effectiveUntil}
                onChange={(e) => setEffectiveUntil(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Alternate Route
            </label>
            <select
              value={overrideRouteId}
              onChange={(e) => setOverrideRouteId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            >
              <option value="">-- Keep Current Route --</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.routeCode} — {r.routeName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Alternate Morning Pickup Stop
              </label>
              <select
                value={overrideStopId}
                onChange={(e) => setOverrideStopId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              >
                <option value="">-- Keep Current Stop --</option>
                {stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.stopCode} - {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Alternate Afternoon Drop-off Stop
              </label>
              <select
                value={overrideDropoffStopId}
                onChange={(e) => setOverrideDropoffStopId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              >
                <option value="">-- Keep Current Stop --</option>
                {stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.stopCode} - {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Temporary Guardian Phone Contact
            </label>
            <input
              type="text"
              placeholder="+1 (555) 345-6789"
              value={guardianContact}
              onChange={(e) => setGuardianContact(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting || !reason.trim()}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              {submitting ? 'Applying...' : 'Authorize Override'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

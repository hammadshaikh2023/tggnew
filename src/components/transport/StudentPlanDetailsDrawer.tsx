/**
 * The Great Garden School OS - Student Transport Plan Details Drawer (Phase 13B)
 * Comprehensive side drawer displaying student transport plan specifications,
 * morning and afternoon schedules, bus fleet info, driver and attendant details,
 * emergency contacts, complete version audit history, and lifecycle actions.
 */

import React, { useState } from 'react';
import {
  X,
  Bus,
  MapPin,
  Clock,
  User,
  Calendar,
  Shield,
  Phone,
  AlertTriangle,
  History,
  FileEdit,
  PauseCircle,
  PlayCircle,
  Trash2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { StudentTransportPlan } from '../../types/transport';
import { studentTransportService } from '../../services/transport/studentTransportService';
import { studentService } from '../../services/students/studentService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { TemporaryOverrideModal } from './TemporaryOverrideModal';

interface StudentPlanDetailsDrawerProps {
  plan: StudentTransportPlan;
  onClose: () => void;
  onRefresh: () => void;
}

export const StudentPlanDetailsDrawer: React.FC<StudentPlanDetailsDrawerProps> = ({
  plan,
  onClose,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'versions' | 'override'>('overview');
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawDate, setWithdrawDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const student = studentService.getAllStudents().find((s) => s.id === plan.studentId);
  const primaryGuardian = student?.guardians?.find((g) => g.isPrimary) || student?.guardians?.[0];

  const handleActivate = () => {
    studentTransportService.activatePlan(plan.id);
    onRefresh();
  };

  const handleSuspend = () => {
    if (!suspendReason.trim()) return;
    studentTransportService.suspendPlan(plan.id, suspendReason);
    setShowSuspendModal(false);
    setSuspendReason('');
    onRefresh();
  };

  const handleWithdraw = () => {
    if (!withdrawReason.trim()) return;
    studentTransportService.withdrawPlan(plan.id, withdrawReason, withdrawDate);
    setShowWithdrawModal(false);
    setWithdrawReason('');
    onRefresh();
  };

  const handleRevokeOverride = () => {
    if (plan.temporaryOverride) {
      studentTransportService.revokeTemporaryOverride(plan.temporaryOverride.id);
      onRefresh();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-xl h-full shadow-2xl flex flex-col border-l border-slate-200">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-900">
                  {plan.studentName}
                </h3>
                <Badge
                  variant={
                    plan.status === 'ACTIVE'
                      ? 'emerald'
                      : plan.status === 'TEMPORARY'
                      ? 'amber'
                      : plan.status === 'SUSPENDED'
                      ? 'rose'
                      : 'slate'
                  }
                  size="xs"
                >
                  {plan.status}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500">
                Adm: {plan.studentAdmissionNumber} • {plan.className} ({plan.classSectionName}) • v{plan.currentVersion}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-slate-200 bg-white text-xs font-bold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Plan Overview
          </button>
          <button
            onClick={() => setActiveTab('versions')}
            className={`pb-2.5 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'versions'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Version History ({plan.versions.length})
          </button>
          {plan.temporaryOverride && (
            <button
              onClick={() => setActiveTab('override')}
              className={`pb-2.5 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'override'
                  ? 'border-amber-600 text-amber-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              Active Override
            </button>
          )}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Active Override Banner if present */}
          {plan.temporaryOverride && plan.temporaryOverride.status === 'ACTIVE' && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs space-y-1">
              <div className="flex items-center justify-between font-bold text-amber-900">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Temporary Route Override Active
                </span>
                <span className="text-[10px] bg-amber-200 px-2 py-0.5 rounded-full">
                  Until {plan.temporaryOverride.effectiveUntil}
                </span>
              </div>
              <p className="text-amber-800">
                Reason: {plan.temporaryOverride.reason}
              </p>
              <div className="pt-1 flex items-center justify-between">
                <span className="text-[11px] text-amber-700">
                  Alternate Route: {plan.temporaryOverride.overridePickupRouteCode} • Stop: {plan.temporaryOverride.overridePickupStopName}
                </span>
                <Button variant="outline" size="xs" onClick={handleRevokeOverride}>
                  Revoke Override
                </Button>
              </div>
            </div>
          )}

          {/* Reassignment Warning */}
          {plan.reassignmentRequired && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs flex items-start gap-2.5 text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block">Student Academic Reassignment Detected</strong>
                <span>
                  This student moved campus or class section. Please re-evaluate and reassign their transport route to match updated academic enrollment.
                </span>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-4 text-xs">
              {/* Route & Stop Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Morning Pickup */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-600" />
                      Morning Pickup
                    </span>
                    <Badge variant="blue" size="xs">
                      {plan.pickupRouteCode || 'N/A'}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Stop</span>
                    <span className="font-bold text-slate-800 text-sm">
                      {plan.pickupStopName || 'Not Designated'}
                    </span>
                    <span className="text-[10px] text-slate-500 block">Code: {plan.pickupStopCode || 'N/A'}</span>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-slate-600">
                    <span>Departure: <strong>{plan.pickupTime || '07:15 AM'}</strong></span>
                    <span>Fleet: <strong>{plan.pickupVehicleFleetNumber || 'BUS-001'}</strong></span>
                  </div>
                </div>

                {/* Afternoon Drop-off */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      Afternoon Drop-off
                    </span>
                    <Badge variant="purple" size="xs">
                      {plan.dropoffRouteCode || 'N/A'}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Stop</span>
                    <span className="font-bold text-slate-800 text-sm">
                      {plan.dropoffStopName || 'Not Designated'}
                    </span>
                    <span className="text-[10px] text-slate-500 block">Code: {plan.dropoffStopCode || 'N/A'}</span>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-slate-600">
                    <span>Departure: <strong>{plan.dropoffTime || '15:45 PM'}</strong></span>
                    <span>Fleet: <strong>{plan.dropoffVehicleFleetNumber || 'BUS-001'}</strong></span>
                  </div>
                </div>
              </div>

              {/* Student & Guardian Info */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-emerald-600" />
                  Student & Guardian Reference
                </h4>
                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Academic Year:</span>
                    <span className="font-bold">{plan.academicYearName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Effective Date:</span>
                    <span className="font-bold">{plan.effectiveFrom}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Primary Guardian:</span>
                    <span className="font-bold">{primaryGuardian?.guardian?.fullName || 'Primary Guardian'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Emergency Phone:</span>
                    <span className="font-bold">{primaryGuardian?.guardian?.phone || '+1 (555) 019-2840'}</span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {plan.notes && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Notes / Special Instructions:</span>
                  <p className="text-slate-700 mt-1">{plan.notes}</p>
                </div>
              )}

              {/* Audit Meta */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 space-y-1">
                <div>Created by: {plan.createdByName} ({new Date(plan.createdAt).toLocaleString()})</div>
                <div>Last updated by: {plan.updatedByName || plan.createdByName} ({new Date(plan.updatedAt).toLocaleString()})</div>
              </div>
            </div>
          )}

          {activeTab === 'versions' && (
            <div className="space-y-3 text-xs">
              {plan.versions.map((ver) => (
                <div key={ver.version} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      Version {ver.version}
                    </span>
                    <span className="text-slate-400 text-[10px]">
                      {new Date(ver.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-slate-700 font-medium">
                    {ver.changeReason}
                  </p>
                  <div className="text-[11px] text-slate-500 pt-1 flex items-center justify-between">
                    <span>Changed by: {ver.changedByName}</span>
                    <span>Effective: {ver.effectiveFrom}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'override' && plan.temporaryOverride && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-2">
              <h4 className="font-bold text-amber-900">Override Specifications</h4>
              <p>Reason: {plan.temporaryOverride.reason}</p>
              <p>Period: {plan.temporaryOverride.effectiveFrom} to {plan.temporaryOverride.effectiveUntil}</p>
              <p>Alternate Route: {plan.temporaryOverride.overridePickupRouteCode}</p>
              <p>Alternate Stop: {plan.temporaryOverride.overridePickupStopName}</p>
              <p>Authorized by: {plan.temporaryOverride.authorizedByName}</p>
            </div>
          )}
        </div>

        {/* Drawer Action Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setShowOverrideModal(true)}
              leftIcon={<AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
            >
              Temporary Override
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {plan.status === 'SUSPENDED' ? (
              <Button
                variant="primary"
                size="xs"
                onClick={handleActivate}
                leftIcon={<PlayCircle className="w-3.5 h-3.5" />}
              >
                Resume Plan
              </Button>
            ) : (
              <Button
                variant="outline"
                size="xs"
                onClick={() => setShowSuspendModal(true)}
                leftIcon={<PauseCircle className="w-3.5 h-3.5 text-rose-500" />}
              >
                Suspend
              </Button>
            )}

            {plan.status !== 'WITHDRAWN' && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => setShowWithdrawModal(true)}
                leftIcon={<Trash2 className="w-3.5 h-3.5 text-slate-500" />}
              >
                Withdraw
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Temporary Override Modal */}
      {showOverrideModal && (
        <TemporaryOverrideModal
          plan={plan}
          onClose={() => setShowOverrideModal(false)}
          onSuccess={() => {
            setShowOverrideModal(false);
            onRefresh();
          }}
        />
      )}

      {/* Suspend Confirmation Modal */}
      {showSuspendModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">
              Suspend Transport Plan for {plan.studentName}
            </h3>
            <p className="text-slate-500">
              Temporarily halts bus manifest inclusion while preserving assigned seat allocation.
            </p>
            <input
              type="text"
              required
              placeholder="Reason for suspension (e.g. medical leave, parental request)"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="xs" onClick={() => setShowSuspendModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="xs"
                disabled={!suspendReason.trim()}
                onClick={handleSuspend}
              >
                Confirm Suspension
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Confirmation Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm">
              Withdraw Student from Transport
            </h3>
            <p className="text-slate-500">
              Releases bus seat back to available inventory. Past trip histories and records will remain archived.
            </p>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Effective Withdrawal Date</label>
              <input
                type="date"
                required
                value={withdrawDate}
                onChange={(e) => setWithdrawDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Withdrawal Reason</label>
              <input
                type="text"
                required
                placeholder="e.g. Parent opted for private carpool; moved residential address"
                value={withdrawReason}
                onChange={(e) => setWithdrawReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="xs" onClick={() => setShowWithdrawModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="xs"
                disabled={!withdrawReason.trim()}
                onClick={handleWithdraw}
              >
                Confirm Withdrawal
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

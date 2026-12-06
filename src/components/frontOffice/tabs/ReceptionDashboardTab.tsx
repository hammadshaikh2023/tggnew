import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  LogOut,
  Calendar,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Package,
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Plus,
  Car,
  ChevronRight,
  ArrowUpRight,
  Building,
} from 'lucide-react';
import {
  VisitorProfile,
  VisitorAppointment,
  VisitorCheckIn,
  VisitorBadge,
  StudentReleaseRequest,
  DeliveryVisit,
  ReceptionTask,
  CampusGate,
} from '../../../types/frontOffice';
import { checkInService } from '../../../services/frontOffice/checkInService';
import { appointmentService } from '../../../services/frontOffice/appointmentService';
import { gateService } from '../../../services/frontOffice/gateService';
import { studentPickupService } from '../../../services/frontOffice/studentPickupService';
import { deliveryReceptionService } from '../../../services/frontOffice/deliveryReceptionService';
import { receptionTaskService } from '../../../services/frontOffice/receptionTaskService';
import { badgeService } from '../../../services/frontOffice/badgeService';
import { UserSession } from '../../../types/auth';

interface ReceptionDashboardTabProps {
  session: UserSession;
  onOpenCheckIn: (visitorId?: string, appointmentId?: string) => void;
  onOpenAppointment: () => void;
  onOpenScanner: () => void;
  onOpenRelease: () => void;
  onOpenDelivery: () => void;
  onOpenTask: () => void;
  onSelectBadgeToPrint: (badge: VisitorBadge) => void;
  onNavigateTab: (tab: string) => void;
}

export const ReceptionDashboardTab: React.FC<ReceptionDashboardTabProps> = ({
  session,
  onOpenCheckIn,
  onOpenAppointment,
  onOpenScanner,
  onOpenRelease,
  onOpenDelivery,
  onOpenTask,
  onSelectBadgeToPrint,
  onNavigateTab,
}) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;

  // Real-time data
  const checkIns = checkInService.getCheckIns(organizationId, { campusId });
  const onCampusVisitors = checkIns.filter((c) => c.status === 'ON_CAMPUS');
  const checkedOutVisitors = checkIns.filter((c) => c.status === 'CHECKED_OUT');

  const todayStr = new Date().toISOString().split('T')[0];
  const appointments = appointmentService.getAppointments(organizationId, { campusId });
  const todayAppointments = appointments.filter((a) => a.date === todayStr);
  const pendingApprovals = appointments.filter((a) => a.status === 'PENDING_APPROVAL');

  const releases = studentPickupService.getReleaseRequests(organizationId, { campusId });
  const pendingReleases = releases.filter((r) => r.status === 'REQUESTED' || r.status === 'APPROVED');

  const deliveries = deliveryReceptionService.getDeliveries(organizationId, { campusId });
  const activeDeliveries = deliveries.filter((d) => d.status === 'ARRIVED' || d.status === 'INSPECTION');

  const tasks = receptionTaskService.getTasks(organizationId, { campusId, status: 'OPEN' });
  const gates = gateService.getGates(organizationId, campusId);

  // Quick instant checkout handler
  const handleInstantCheckOut = (checkInId: string) => {
    checkInService.checkOutVisitor(checkInId, {}, session);
  };

  return (
    <div className="space-y-6">
      {/* Real-time Operation Status Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Live Reception Stream
              </span>
              <span className="text-xs text-slate-300 font-mono">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">Front Office & Perimeter Control</h1>
            <p className="text-sm text-emerald-100/80 mt-1 max-w-xl">
              Real-time monitoring of campus visitors, pre-registered appointments, gate release passes, and receiving bay logistics.
            </p>
          </div>

          {/* Quick Actions Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onOpenCheckIn()}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-2 hover:scale-[1.02]"
            >
              <UserCheck className="w-4 h-4" />
              New Walk-In Check-In
            </button>
            <button
              onClick={onOpenScanner}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-all border border-white/20 flex items-center gap-2 backdrop-blur-sm"
            >
              <QrCode className="w-4 h-4 text-emerald-300" />
              Scan / Verify QR Pass
            </button>
            <button
              onClick={onOpenRelease}
              className="px-3.5 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-bold rounded-xl transition-all border border-amber-400/30 flex items-center gap-1.5"
            >
              <Clock className="w-4 h-4" />
              Early Release Gate Pass
            </button>
            <button
              onClick={onOpenDelivery}
              className="px-3.5 py-2.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 text-xs font-bold rounded-xl transition-all border border-blue-400/30 flex items-center gap-1.5"
            >
              <Package className="w-4 h-4" />
              Log Delivery
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid (Operational status, non-predictive) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => onNavigateTab('checkins')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-emerald-300 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">On Campus Now</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{onCampusVisitors.length}</div>
          <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
            {checkedOutVisitors.length} departed today
          </span>
        </div>

        <div
          onClick={() => onNavigateTab('appointments')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-indigo-300 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Appointments</span>
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{todayAppointments.length}</div>
          <span className="text-[10px] text-indigo-600 font-semibold mt-1 block">
            {pendingApprovals.length} pending review
          </span>
        </div>

        <div
          onClick={() => onNavigateTab('pickups')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-amber-300 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Early Releases</span>
            <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{pendingReleases.length}</div>
          <span className="text-[10px] text-amber-600 font-semibold mt-1 block">
            Gate passes authorized
          </span>
        </div>

        <div
          onClick={() => onNavigateTab('deliveries')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-blue-300 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Deliveries</span>
            <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{activeDeliveries.length}</div>
          <span className="text-[10px] text-blue-600 font-semibold mt-1 block">
            At receiving bays
          </span>
        </div>

        <div
          onClick={() => onNavigateTab('tasks')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-purple-300 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Desk Tasks</span>
            <div className="p-1.5 bg-purple-50 text-purple-600 rounded-lg">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{tasks.length}</div>
          <span className="text-[10px] text-purple-600 font-semibold mt-1 block">
            Open duty actions
          </span>
        </div>

        <div
          onClick={() => onNavigateTab('gates')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-slate-400 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Gates</span>
            <div className="p-1.5 bg-slate-100 text-slate-700 rounded-lg">
              <Building className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {gates.filter((g) => g.status === 'OPEN').length}/{gates.length}
          </div>
          <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">
            Perimeter manned
          </span>
        </div>
      </div>

      {/* Main Operational Split: Left Live Roster, Right Today's Appointments & Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Real-Time On-Campus Presence Roster */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="text-sm font-bold text-slate-900">
                Currently On Campus Presence ({onCampusVisitors.length})
              </h2>
            </div>
            <button
              onClick={() => onNavigateTab('checkins')}
              className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1"
            >
              Full Roster <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 overflow-y-auto max-h-[460px]">
            {onCampusVisitors.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <UserCheck className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-medium">No external visitors currently on campus.</p>
                <p className="text-xs mt-1">All checked-in guests have departed.</p>
              </div>
            ) : (
              onCampusVisitors.map((visit) => {
                const checkInDate = new Date(visit.checkInTime);
                const elapsedMin = Math.max(
                  1,
                  Math.round((Date.now() - checkInDate.getTime()) / (1000 * 60))
                );

                return (
                  <div
                    key={visit.id}
                    className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-800 font-bold text-sm shrink-0">
                        {visit.visitorName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {visit.visitorName}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                            {visit.badgeNumber || 'NO BADGE'}
                          </span>
                          {visit.escortRequired && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                              ESCORT
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-600 truncate mt-0.5">
                          {visit.purpose} •{' '}
                          <span className="font-medium text-slate-800">
                            {visit.organizationOrCompany || visit.visitorType}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                          <span>In: {checkInDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          <span>Gate: {visit.entryGateName.split('—')[0]}</span>
                          {visit.vehiclePlate && (
                            <span className="font-mono text-slate-500">[{visit.vehiclePlate}]</span>
                          )}
                          <span className="text-emerald-700 font-semibold font-mono">
                            {elapsedMin}m on campus
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Instant Check-Out Action */}
                    <div className="flex items-center gap-2 shrink-0">
                      {visit.badgeId && (
                        <button
                          onClick={() => {
                            const b = badgeService.getBadgeById(organizationId, visit.badgeId!);
                            if (b) onSelectBadgeToPrint(b);
                          }}
                          title="Print / View Badge"
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleInstantCheckOut(visit.id)}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Check Out
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column (1 Col): Today's Appointments & Tasks */}
        <div className="space-y-6">
          {/* Today's Appointments Box */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Today's Appointments ({todayAppointments.length})
                </h3>
              </div>
              <button
                onClick={onOpenAppointment}
                className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1"
              >
                + Book <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
              {todayAppointments.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No appointments scheduled for today.
                </p>
              ) : (
                todayAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-900 truncate">
                          {appt.visitorName}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-500">
                          {appt.startTime}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        Host: {appt.hostEmployeeName} ({appt.room})
                      </div>
                    </div>

                    {appt.status !== 'CHECKED_IN' ? (
                      <button
                        onClick={() => onOpenCheckIn(appt.visitorId, appt.id)}
                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold shrink-0 shadow-sm"
                      >
                        Check-In
                      </button>
                    ) : (
                      <span className="text-[10px] text-emerald-700 font-bold px-1.5 py-0.5 bg-emerald-100 rounded shrink-0">
                        Arrived
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pending Duty Tasks Box */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-purple-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Reception Tasks ({tasks.length})
                </h3>
              </div>
              <button
                onClick={onOpenTask}
                className="text-[11px] text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1"
              >
                + Add <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2 max-h-[180px] overflow-y-auto">
              {tasks.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  All front desk tasks completed.
                </p>
              ) : (
                tasks.slice(0, 4).map((task) => (
                  <div
                    key={task.id}
                    className="p-2 rounded-lg border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-slate-800 truncate">{task.title}</div>
                      <div className="text-[10px] text-slate-400">
                        {task.category.replace(/_/g, ' ')} • Due:{' '}
                        {new Date(task.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <button
                      onClick={() => receptionTaskService.completeTask(task.id, session)}
                      className="p-1 text-slate-400 hover:text-emerald-600 rounded transition-colors"
                      title="Mark Completed"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

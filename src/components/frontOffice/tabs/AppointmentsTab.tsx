import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Search,
  Filter,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  User,
  Building,
  QrCode,
  Check,
} from 'lucide-react';
import {
  VisitorAppointment,
  AppointmentStatus,
} from '../../../types/frontOffice';
import { appointmentService } from '../../../services/frontOffice/appointmentService';
import { UserSession } from '../../../types/auth';

interface AppointmentsTabProps {
  session: UserSession;
  onOpenAppointment: () => void;
  onOpenCheckIn: (visitorId?: string, appointmentId?: string) => void;
  onOpenScanner: () => void;
}

export const AppointmentsTab: React.FC<AppointmentsTabProps> = ({
  session,
  onOpenAppointment,
  onOpenCheckIn,
  onOpenScanner,
}) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [activeQrModalAppt, setActiveQrModalAppt] = useState<VisitorAppointment | null>(null);

  const appointments = appointmentService.getAppointments(organizationId, {
    campusId,
    status: selectedStatus !== 'ALL' ? (selectedStatus as AppointmentStatus) : undefined,
    date: selectedDate || undefined,
    searchQuery,
  });

  const todayStr = new Date().toISOString().split('T')[0];
  const totalCount = appointments.length;
  const pendingCount = appointments.filter((a) => a.status === 'PENDING_APPROVAL').length;
  const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length;
  const todayCount = appointments.filter((a) => a.date === todayStr).length;

  const handleApprove = (id: string) => {
    appointmentService.approveAppointment(id, session);
  };

  const handleCancel = (id: string) => {
    const reason = window.prompt(
      'Enter operational reason for appointment cancellation:',
      'Host unavailable due to emergency schedule shift'
    );
    if (reason) {
      appointmentService.cancelAppointment(id, reason, session);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Visitor Appointments & Pre-Registration</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage scheduled meetings, host employee approvals, and digital pre-registration passes
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenScanner}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 border border-slate-300"
          >
            <QrCode className="w-4 h-4 text-slate-600" />
            Verify QR
          </button>
          <button
            onClick={onOpenAppointment}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Book Appointment
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Bookings
          </span>
          <div className="text-xl font-black text-slate-900 mt-0.5">{totalCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Today's Schedule
          </span>
          <div className="text-xl font-black text-indigo-700 mt-0.5">{todayCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Pending Approvals
          </span>
          <div className="text-xl font-black text-amber-600 mt-0.5">{pendingCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Confirmed Ready
          </span>
          <div className="text-xl font-black text-emerald-700 mt-0.5">{confirmedCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by visitor, host name, appointment #, or purpose..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Appointments List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-200">
          {appointments.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <Calendar className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-medium">No visitor appointments found.</p>
              <p className="text-xs mt-1">Book an appointment or clear search criteria.</p>
            </div>
          ) : (
            appointments.map((appt) => {
              const isToday = appt.date === todayStr;
              const isPending = appt.status === 'PENDING_APPROVAL';
              const isCheckedIn = appt.status === 'CHECKED_IN';
              const isCancelled = appt.status === 'CANCELLED';

              return (
                <div key={appt.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {appt.visitorName}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {appt.appointmentNumber}
                        </span>

                        {isPending && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            PENDING APPROVAL
                          </span>
                        )}
                        {isCheckedIn && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            CHECKED IN
                          </span>
                        )}
                        {appt.status === 'CONFIRMED' && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            CONFIRMED
                          </span>
                        )}
                        {isCancelled && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            CANCELLED
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">{appt.purpose}</span>
                        {appt.studentContextName && (
                          <span className="text-slate-500"> • Student: {appt.studentContextName}</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-semibold text-slate-700">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {appt.date} ({appt.startTime} - {appt.endTime})
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          Host: {appt.hostEmployeeName} ({appt.hostDepartment})
                        </span>
                        <span className="flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-slate-400" />
                          {appt.room}, {appt.building}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                      {appt.qrToken && (
                        <button
                          onClick={() => setActiveQrModalAppt(appt)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100 transition-colors"
                          title="View Pre-Registration QR Token"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                      )}

                      {isPending && (
                        <button
                          onClick={() => handleApprove(appt.id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}

                      {!isCheckedIn && !isCancelled && (
                        <button
                          onClick={() => onOpenCheckIn(appt.visitorId, appt.id)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                        >
                          Fast-Track Check-In
                        </button>
                      )}

                      {!isCancelled && !isCheckedIn && (
                        <button
                          onClick={() => handleCancel(appt.id)}
                          className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold border border-rose-200 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* QR Token Viewer Popup */}
      {activeQrModalAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 p-6 max-w-sm w-full text-center space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900">Pre-Registration QR Pass</h3>
              <button
                onClick={() => setActiveQrModalAppt(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl flex items-center justify-center">
              <QrCode className="w-32 h-32 text-emerald-400" />
            </div>

            <div className="text-xs text-slate-600">
              <p className="font-bold text-slate-900">{activeQrModalAppt.visitorName}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Meeting with {activeQrModalAppt.hostEmployeeName} on {activeQrModalAppt.date}
              </p>
              <div className="mt-2 p-2 bg-slate-100 rounded text-[10px] font-mono select-all">
                {activeQrModalAppt.qrToken}
              </div>
            </div>

            <button
              onClick={() => setActiveQrModalAppt(null)}
              className="w-full py-2 bg-slate-900 text-white rounded-lg text-xs font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

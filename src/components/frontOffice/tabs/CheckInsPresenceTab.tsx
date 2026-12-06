import React, { useState } from 'react';
import {
  Search,
  Filter,
  UserCheck,
  LogOut,
  Clock,
  Car,
  Shield,
  Building,
  CheckCircle2,
  Calendar,
  QrCode,
  AlertCircle,
} from 'lucide-react';
import {
  VisitorCheckIn,
  CheckInStatus,
  VisitorBadge,
} from '../../../types/frontOffice';
import { checkInService } from '../../../services/frontOffice/checkInService';
import { badgeService } from '../../../services/frontOffice/badgeService';
import { gateService } from '../../../services/frontOffice/gateService';
import { UserSession } from '../../../types/auth';

interface CheckInsPresenceTabProps {
  session: UserSession;
  onOpenCheckIn: () => void;
  onSelectBadgeToPrint: (badge: VisitorBadge) => void;
}

export const CheckInsPresenceTab: React.FC<CheckInsPresenceTabProps> = ({
  session,
  onOpenCheckIn,
  onSelectBadgeToPrint,
}) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;
  const gates = gateService.getGates(organizationId, campusId);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ON_CAMPUS');
  const [selectedGate, setSelectedGate] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string>('');

  const checkIns = checkInService.getCheckIns(organizationId, {
    campusId,
    status: selectedStatus !== 'ALL' ? (selectedStatus as CheckInStatus) : undefined,
    entryGateId: selectedGate !== 'ALL' ? selectedGate : undefined,
    date: selectedDate || undefined,
    searchQuery,
  });

  const onCampusCount = checkInService.getCurrentlyOnCampus(organizationId, campusId).length;
  const totalToday = checkInService.getCheckIns(organizationId, {
    campusId,
    date: new Date().toISOString().split('T')[0],
  }).length;

  const handleCheckOut = (checkInId: string) => {
    checkInService.checkOutVisitor(checkInId, {}, session);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Perimeter Entry & On-Campus Presence Log</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time physical access registry, active visitor duration tracking, and gate departure checkout
          </p>
        </div>

        <button
          onClick={onOpenCheckIn}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-sm self-start sm:self-auto"
        >
          <UserCheck className="w-4 h-4" />
          Check In New Visitor
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Active On Campus
          </span>
          <div className="text-xl font-black text-emerald-700 mt-0.5">{onCampusCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Check-Ins Today
          </span>
          <div className="text-xl font-black text-slate-900 mt-0.5">{totalToday}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Active Perimeter Gates
          </span>
          <div className="text-xl font-black text-blue-700 mt-0.5">{gates.length}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Perimeter Security Mode
          </span>
          <div className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded mt-1 inline-block">
            AUTHORIZED_ONLY
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by check-in #, visitor name, badge #, or vehicle plate..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ON_CAMPUS">Currently On Campus</option>
            <option value="CHECKED_OUT">Checked Out / Departed</option>
          </select>

          <select
            value={selectedGate}
            onChange={(e) => setSelectedGate(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Gates</option>
            {gates.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name.split('—')[0]}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-200">
          {checkIns.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <UserCheck className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-medium">No check-in records matching criteria.</p>
            </div>
          ) : (
            checkIns.map((ci) => {
              const isOnCampus = ci.status === 'ON_CAMPUS';
              const checkInDate = new Date(ci.checkInTime);
              const elapsedMin = isOnCampus
                ? Math.max(1, Math.round((Date.now() - checkInDate.getTime()) / (1000 * 60)))
                : ci.durationMinutes || 0;

              return (
                <div key={ci.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {ci.visitorName}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {ci.checkInNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {ci.badgeNumber || 'NO BADGE'}
                        </span>

                        {isOnCampus ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                            ON CAMPUS
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            CHECKED OUT
                          </span>
                        )}

                        {ci.escortRequired && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            ESCORT REQUIRED
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">{ci.purpose}</span>
                        {ci.organizationOrCompany && (
                          <span className="text-slate-500"> • {ci.organizationOrCompany}</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          In: {checkInDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {ci.checkOutTime && (
                            <> • Out: {new Date(ci.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</>
                          )}
                        </span>

                        <span className="flex items-center gap-1 font-mono font-semibold text-emerald-700">
                          Duration: {elapsedMin} min
                        </span>

                        <span className="flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-slate-400" />
                          Gate: {ci.entryGateName.split('—')[0]}
                        </span>

                        {ci.vehiclePlate && (
                          <span className="flex items-center gap-1 font-mono text-slate-600">
                            <Car className="w-3.5 h-3.5 text-slate-400" />
                            {ci.vehiclePlate}
                          </span>
                        )}

                        <span className="text-slate-400 text-[11px]">
                          Zones: {ci.allowedZones.join(', ')}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                      {ci.badgeId && (
                        <button
                          onClick={() => {
                            const b = badgeService.getBadgeById(organizationId, ci.badgeId!);
                            if (b) onSelectBadgeToPrint(b);
                          }}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold border border-slate-300 transition-colors flex items-center gap-1"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Badge Pass
                        </button>
                      )}

                      {isOnCampus && (
                        <button
                          onClick={() => handleCheckOut(ci.id)}
                          className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Check Out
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
    </div>
  );
};

/**
 * The Great Garden School OS - Driver & Attendant Mobile Terminal Modal (Phase 13C)
 * Touch-friendly on-duty interface for live stop progression, student boarding/drop-off,
 * offline sync buffer, SOS emergency triggers, and quick delay reporting.
 */

import React, { useState } from 'react';
import {
  Bus,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Wifi,
  WifiOff,
  RefreshCw,
  ChevronRight,
  ArrowRight,
  UserCheck,
  UserX,
  X,
  Check,
} from 'lucide-react';
import {
  TransportTrip,
  TransportTripStudent,
} from '../../types/transport';
import { transportTripService } from '../../services/transport/transportTripService';
import { transportService } from '../../services/transport/transportService';
import { useToast } from '../ui/Toast';

interface DriverMobileTerminalModalProps {
  trip: TransportTrip;
  onClose: () => void;
  onUpdate?: () => void;
}

export const DriverMobileTerminalModal: React.FC<DriverMobileTerminalModalProps> = ({
  trip: initialTrip,
  onClose,
  onUpdate,
}) => {
  // Live trip state
  const trip = transportTripService.getTripById(initialTrip.id) || initialTrip;
  const route = transportService.getRouteById(trip.routeId);

  // Pre-trip checklist state
  const [checklist, setChecklist] = useState({
    vehicleReady: true,
    driverReady: true,
    attendantReady: true,
    emergencyEquipmentChecked: true,
    rosterLoaded: true,
  });

  const { success, error: showError } = useToast();
  const [activeTab, setActiveTab] = useState<'ATTENDANCE' | 'STOPS' | 'CONTROLS'>('ATTENDANCE');
  const [offlineSyncing, setOfflineSyncing] = useState<boolean>(false);
  const [terminalPrompt, setTerminalPrompt] = useState<'SOS' | 'PAUSE' | null>(null);
  const [promptInput, setPromptInput] = useState<string>('');

  // Current and Next Stop
  const currentStop = route?.stops[trip.currentStopIndex];
  const nextStop = route?.stops.find((s) => s.stopId === trip.nextStopId);

  // Filter students relevant to current stop
  const studentsAtCurrentStop = (trip.studentRoster || []).filter((st) => {
    if (trip.direction === 'PICKUP') {
      return st.pickupStopId === currentStop?.stopId;
    } else {
      return st.dropoffStopId === currentStop?.stopId;
    }
  });

  const offlineQueue = transportTripService.getOfflineQueue();

  const handleStartTrip = () => {
    transportTripService.startTrip(trip.id, checklist);
    onUpdate?.();
  };

  const handleArriveStop = () => {
    if (trip.nextStopId) {
      transportTripService.recordStopArrival(trip.id, trip.nextStopId);
      onUpdate?.();
    }
  };

  const handleDepartStop = () => {
    if (trip.currentStopId) {
      transportTripService.recordStopDeparture(trip.id, trip.currentStopId);
      onUpdate?.();
    }
  };

  const handleBoardStudent = (student: TransportTripStudent) => {
    transportTripService.recordStudentBoarding(
      trip.id,
      student.studentId,
      student.pickupStopId,
      student.pickupStopName,
      'DRIVER_MOBILE'
    );
    onUpdate?.();
  };

  const handleNoShowStudent = (student: TransportTripStudent) => {
    transportTripService.recordStudentNoShow(
      trip.id,
      student.studentId,
      student.pickupStopId,
      student.pickupStopName,
      'Student not present at stop'
    );
    onUpdate?.();
  };

  const handleDropoffStudent = (student: TransportTripStudent) => {
    transportTripService.recordStudentDropoff(
      trip.id,
      student.studentId,
      student.dropoffStopId,
      student.dropoffStopName,
      'AUTHORIZED_STOP'
    );
    onUpdate?.();
  };

  const handleBulkBoardCurrentStop = () => {
    studentsAtCurrentStop
      .filter((s) => s.boardingStatus === 'EXPECTED')
      .forEach((s) => handleBoardStudent(s));
  };

  const handleTriggerSos = () => {
    setPromptInput('Emergency assistance requested');
    setTerminalPrompt('SOS');
  };

  const handleConfirmTerminalPrompt = () => {
    const reason = promptInput.trim();
    if (!reason || !terminalPrompt) return;
    if (terminalPrompt === 'SOS') {
      transportTripService.triggerEmergency(trip.id, reason);
      success('SOS Alert Sent', 'Emergency dispatch alert transmitted to control center.');
    } else if (terminalPrompt === 'PAUSE') {
      transportTripService.pauseTrip(trip.id, reason);
      success('Trip Paused', 'Trip marked paused.');
    }
    setTerminalPrompt(null);
    setPromptInput('');
    onUpdate?.();
  };

  const handleQuickDelay = (minutes: number) => {
    transportTripService.recordDelay(trip.id, minutes, `Driver reported ${minutes}m traffic delay via terminal`);
    onUpdate?.();
  };

  const handleSyncOffline = async () => {
    setOfflineSyncing(true);
    await transportTripService.syncOfflineEvents();
    setOfflineSyncing(false);
    onUpdate?.();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      {/* Mobile Terminal Container: high-contrast dark theme for easy viewing in bus cab */}
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-md h-[92vh] max-h-[820px] flex flex-col overflow-hidden shadow-2xl text-slate-100">
        {/* Terminal Header Bar */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-white flex items-center gap-1.5">
                {trip.routeCode}
                <span className="text-xs px-2 py-0.2 rounded-full bg-slate-800 text-slate-300">
                  {trip.direction === 'PICKUP' ? 'AM Pickup' : 'PM Dropoff'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Bus {trip.vehicleFleetNumber} • Driver: {trip.driverName.split(' ')[0]}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Offline sync badge */}
            <button
              onClick={handleSyncOffline}
              disabled={offlineSyncing}
              className={`p-2 rounded-xl flex items-center gap-1 text-xs font-bold ${
                offlineQueue.length > 0
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-400'
              }`}
              title={`${offlineQueue.length} events buffered offline`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${offlineSyncing ? 'animate-spin' : ''}`} />
              {offlineQueue.length > 0 && <span>{offlineQueue.length}</span>}
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SOS Emergency Flash Ribbon (if active) */}
        {trip.emergencyStatus === 'EMERGENCY_ACTIVE' && (
          <div className="bg-rose-600 p-2.5 text-center text-white text-xs font-black animate-pulse flex items-center justify-center gap-2">
            <ShieldAlert className="w-4 h-4" />
            SOS ALERT ACTIVE — DISPATCH NOTIFIED
          </div>
        )}

        {/* Main Terminal Screen Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Trip Scheduled - Pre-Trip Checklist Mode */}
          {trip.status === 'SCHEDULED' && (
            <div className="space-y-4">
              <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700 space-y-3">
                <div className="font-bold text-sm text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Pre-Departure Safety Checklist
                </div>
                <p className="text-xs text-slate-400">
                  Verify safety items before initiating departure for {trip.routeCode}.
                </p>

                <div className="space-y-2 pt-1">
                  {[
                    { key: 'vehicleReady', label: 'Vehicle Fuel & Tire Pressure Inspected' },
                    { key: 'emergencyEquipmentChecked', label: 'First Aid Kit & Fire Extinguisher Verified' },
                    { key: 'attendantReady', label: 'Bus Attendant / Conductor on Board' },
                    { key: 'rosterLoaded', label: 'Passenger Manifest Synced (Offline Ready)' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-3 p-3 bg-slate-900/60 rounded-xl border border-slate-700/60 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checklist[item.key as keyof typeof checklist]}
                        onChange={(e) =>
                          setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="w-4 h-4 text-emerald-500 rounded-md focus:ring-0 cursor-pointer"
                      />
                      <span className="text-xs font-semibold text-slate-200">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={handleStartTrip}
                className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-base shadow-lg shadow-emerald-950 flex items-center justify-center gap-2 transition-transform active:scale-98 cursor-pointer"
              >
                <Bus className="w-5 h-5" />
                START TRIP DISPATCH
              </button>
            </div>
          )}

          {/* Active Trip Operations Mode */}
          {trip.status !== 'SCHEDULED' && (
            <>
              {/* Stop Status Navigator Header Card */}
              <div className="bg-slate-800/90 p-4 rounded-2xl border border-slate-700 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    Stop {trip.completedStopsCount + 1} of {trip.totalStopsCount}
                  </span>
                  <span className="font-bold text-emerald-400">{trip.progressPercent}% Complete</span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-sm shrink-0 border border-emerald-500/30">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Current Target Stop
                    </div>
                    <div className="text-base font-black text-white">
                      {nextStop?.stopName || currentStop?.stopName || 'Terminus'}
                    </div>
                  </div>
                </div>

                {/* Arrive / Depart Stop Big Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={handleArriveStop}
                    disabled={!trip.nextStopId}
                    className="py-3 px-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-xs transition-all active:scale-95 text-center cursor-pointer shadow-md"
                  >
                    ARRIVE AT STOP
                  </button>

                  <button
                    onClick={handleDepartStop}
                    disabled={!trip.currentStopId}
                    className="py-3 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs transition-all active:scale-95 text-center cursor-pointer shadow-md"
                  >
                    DEPART STOP
                  </button>
                </div>
              </div>

              {/* Terminal View Tabs */}
              <div className="flex bg-slate-800 p-1 rounded-xl gap-1 text-xs font-bold">
                <button
                  onClick={() => setActiveTab('ATTENDANCE')}
                  className={`flex-1 py-2 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'ATTENDANCE'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Passenger Roster ({trip.boardedCount}/{trip.totalStudents})
                </button>
                <button
                  onClick={() => setActiveTab('CONTROLS')}
                  className={`flex-1 py-2 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'CONTROLS'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Quick Actions & SOS
                </button>
              </div>

              {/* Tab 1: Attendance Roster */}
              {activeTab === 'ATTENDANCE' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="font-bold">
                      {trip.direction === 'PICKUP' ? 'Pickups at Current Stop' : 'Drop-offs at Current Stop'}
                    </span>

                    {studentsAtCurrentStop.length > 0 && trip.direction === 'PICKUP' && (
                      <button
                        onClick={handleBulkBoardCurrentStop}
                        className="text-[11px] text-emerald-400 hover:text-emerald-300 font-bold underline cursor-pointer"
                      >
                        Board All ({studentsAtCurrentStop.filter((s) => s.boardingStatus === 'EXPECTED').length})
                      </button>
                    )}
                  </div>

                  {/* Student Cards List */}
                  <div className="space-y-2">
                    {studentsAtCurrentStop.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 text-xs bg-slate-800/40 rounded-xl border border-slate-800">
                        No students assigned to {currentStop?.stopName || 'this stop'}.
                        <div className="mt-2 text-slate-400">
                          Total students on trip: {(trip.studentRoster || []).length}
                        </div>
                      </div>
                    ) : (
                      studentsAtCurrentStop.map((student) => {
                        return (
                          <div
                            key={student.studentId}
                            className="p-3 bg-slate-800/80 border border-slate-700 rounded-2xl flex items-center justify-between gap-3 shadow-sm"
                          >
                            <div>
                              <div className="font-bold text-sm text-white">{student.studentName}</div>
                              <div className="text-[11px] text-slate-400">
                                {student.className} • Roll #{student.rollNumber || '—'}
                              </div>

                              <div className="mt-1">
                                {student.boardingStatus === 'BOARDED' && (
                                  <span className="px-2 py-0.2 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-bold border border-emerald-800">
                                    ✓ Boarded ({student.boardingTime})
                                  </span>
                                )}
                                {student.boardingStatus === 'NO_SHOW' && (
                                  <span className="px-2 py-0.2 rounded-full bg-rose-950 text-rose-400 text-[10px] font-bold border border-rose-800">
                                    ✕ No-Show
                                  </span>
                                )}
                                {student.dropoffStatus === 'DROPPED_OFF' && (
                                  <span className="px-2 py-0.2 rounded-full bg-blue-950 text-blue-400 text-[10px] font-bold border border-blue-800">
                                    ✓ Dropped Off
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Action Buttons for Student */}
                            <div className="flex items-center gap-1.5">
                              {trip.direction === 'PICKUP' ? (
                                <>
                                  <button
                                    onClick={() => handleBoardStudent(student)}
                                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white transition-transform active:scale-90 cursor-pointer shadow-md ${
                                      student.boardingStatus === 'BOARDED'
                                        ? 'bg-emerald-600 ring-2 ring-emerald-400'
                                        : 'bg-emerald-700 hover:bg-emerald-600'
                                    }`}
                                    title="Board Student"
                                  >
                                    <Check className="w-5 h-5" />
                                  </button>

                                  <button
                                    onClick={() => handleNoShowStudent(student)}
                                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white transition-transform active:scale-90 cursor-pointer shadow-md ${
                                      student.boardingStatus === 'NO_SHOW'
                                        ? 'bg-rose-600 ring-2 ring-rose-400'
                                        : 'bg-slate-700 hover:bg-rose-700 text-slate-300'
                                    }`}
                                    title="Mark No-Show"
                                  >
                                    <X className="w-5 h-5" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={() => handleDropoffStudent(student)}
                                  className={`px-3 py-2.5 rounded-xl font-bold text-xs text-white transition-transform active:scale-90 cursor-pointer shadow-md ${
                                    student.dropoffStatus === 'DROPPED_OFF'
                                      ? 'bg-blue-600 ring-2 ring-blue-400'
                                      : 'bg-blue-700 hover:bg-blue-600'
                                  }`}
                                >
                                  Drop Off
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Quick Actions, Delays & Emergency SOS */}
              {activeTab === 'CONTROLS' && (
                <div className="space-y-4">
                  {/* Quick Delay Increments */}
                  <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700 space-y-2">
                    <div className="font-bold text-xs text-slate-300 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-400" />
                      Quick Traffic Delay Reporter
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Instantly updates dispatch and parents with real-time ETA revision.
                    </p>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {[5, 10, 15].map((mins) => (
                        <button
                          key={mins}
                          onClick={() => handleQuickDelay(mins)}
                          className="py-3 rounded-xl bg-slate-700 hover:bg-amber-600 hover:text-white text-slate-200 font-bold text-xs transition-colors cursor-pointer text-center"
                        >
                          +{mins} Mins
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pause / Complete Trip Controls */}
                  <div className="grid grid-cols-2 gap-2">
                    {trip.status === 'IN_PROGRESS' ? (
                      <button
                        onClick={() => {
                          setPromptInput('');
                          setTerminalPrompt('PAUSE');
                        }}
                        className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
                      >
                        Pause Trip
                      </button>
                    ) : trip.status === 'PAUSED' ? (
                      <button
                        onClick={() => {
                          transportTripService.resumeTrip(trip.id);
                          onUpdate?.();
                        }}
                        className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors cursor-pointer"
                      >
                        Resume Trip
                      </button>
                    ) : null}

                    <button
                      onClick={() => {
                        const res = transportTripService.completeTrip(trip.id);
                        if (!res.success) {
                          showError('Cannot Complete Run', res.message);
                        } else {
                          success('Run Completed', 'Trip run marked completed.');
                          onUpdate?.();
                          onClose();
                        }
                      }}
                      className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
                    >
                      Complete Run
                    </button>
                  </div>

                  {/* EMERGENCY SOS BUTTON */}
                  <div className="pt-2">
                    <button
                      onClick={handleTriggerSos}
                      className="w-full py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm shadow-xl shadow-rose-950 flex items-center justify-center gap-2.5 transition-transform active:scale-98 cursor-pointer animate-pulse"
                    >
                      <ShieldAlert className="w-5 h-5" />
                      EMERGENCY SOS ALERT
                    </button>
                    <p className="text-[10px] text-slate-500 text-center mt-1.5">
                      Sends immediate panic alert to school administration and central fleet command.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer info bar */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Telemetry: Live (5s)</span>
          </div>

          <div>Terminal ID: TGG-TRM-{trip.routeCode}</div>
        </div>

        {/* In-Terminal SOS / Pause Overlay */}
        {terminalPrompt && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-5 space-y-3 text-slate-100 shadow-2xl">
              <h4 className="text-sm font-bold text-white">
                {terminalPrompt === 'SOS' ? 'Confirm EMERGENCY SOS Alert' : 'Pause Active Trip'}
              </h4>
              <p className="text-xs text-slate-300">
                {terminalPrompt === 'SOS'
                  ? 'This transmits an immediate panic alert to school dispatch. Specify the emergency reason:'
                  : 'Specify operational reason for pausing this run:'}
              </p>
              <textarea
                rows={3}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder={
                  terminalPrompt === 'SOS'
                    ? 'Accident, Medical, Threat, Mechanical...'
                    : 'Reason for pausing trip...'
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-hidden"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => setTerminalPrompt(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmTerminalPrompt}
                  disabled={!promptInput.trim()}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50 ${
                    terminalPrompt === 'SOS' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-amber-600 hover:bg-amber-500'
                  }`}
                >
                  {terminalPrompt === 'SOS' ? 'Send SOS Alert' : 'Confirm Pause'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Daily Transport Trips Tab (Phase 13C)
 * Master operational register for daily school transport trips.
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Bus,
  Calendar,
  Clock,
  Play,
  Pause,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Search,
  Filter,
  User,
  Users,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  FileSpreadsheet,
  PlusCircle,
  Sparkles,
  Check,
} from 'lucide-react';
import {
  TransportTrip,
  TransportTripStatus,
  TripDirection,
} from '../../types/transport';
import { transportTripService } from '../../services/transport/transportTripService';
import { transportService } from '../../services/transport/transportService';
import { useToast } from '../ui/Toast';

interface TransportDailyTripsTabProps {
  onSelectTrip?: (trip: TransportTrip) => void;
  onOpenMobileTerminal?: (trip: TransportTrip) => void;
}

export const TransportDailyTripsTab: React.FC<TransportDailyTripsTabProps> = ({
  onSelectTrip,
  onOpenMobileTerminal,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedCampus, setSelectedCampus] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Generation Modal
  const [showGenerateModal, setShowGenerateModal] = useState<boolean>(false);
  const [generationResult, setGenerationResult] = useState<{
    generated: number;
    skipped: number;
    errors: string[];
  } | null>(null);

  // Quick Action Modal (Delay / Pause / Cancel / Substitute)
  const [actionTrip, setActionTrip] = useState<TransportTrip | null>(null);
  const [actionType, setActionType] = useState<
    'DELAY' | 'PAUSE' | 'CANCEL' | 'SUB_VEHICLE' | 'SUB_DRIVER' | null
  >(null);
  const [actionReason, setActionReason] = useState<string>('');
  const [delayMinutes, setDelayMinutes] = useState<number>(10);
  const [substituteId, setSubstituteId] = useState<string>('');
  const [actionError, setActionError] = useState<string | null>(null);

  const { success, error: showError } = useToast();
  const [, setRefreshTick] = useState(0);

  useEffect(() => {
    return transportTripService.subscribe(() => setRefreshTick((n) => n + 1));
  }, []);

  // Trips from service
  const trips = transportTripService.getAllTrips();
  const vehicles = transportService.getAllVehicles();
  const drivers = transportService.getAllDrivers();

  // Filtered trips
  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      if (t.date !== selectedDate) return false;
      if (selectedCampus !== 'all' && t.campusId !== selectedCampus) return false;
      if (selectedStatus !== 'ALL' && t.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchRoute = t.routeCode.toLowerCase().includes(q) || t.routeName.toLowerCase().includes(q);
        const matchVeh = t.vehicleFleetNumber.toLowerCase().includes(q);
        const matchDriver = t.driverName.toLowerCase().includes(q);
        if (!matchRoute && !matchVeh && !matchDriver) return false;
      }
      return true;
    });
  }, [trips, selectedDate, selectedCampus, selectedStatus, searchQuery]);

  const handleGenerateToday = () => {
    const res = transportTripService.generateTripsForDate(selectedDate, selectedCampus);
    setGenerationResult({
      generated: res.generated.length,
      skipped: res.skipped,
      errors: res.errors,
    });
  };

  const handleStartTrip = (trip: TransportTrip) => {
    transportTripService.startTrip(trip.id, {
      vehicleReady: true,
      driverReady: true,
      attendantReady: true,
      emergencyEquipmentChecked: true,
      rosterLoaded: true,
    });
  };

  const handleCompleteTrip = (trip: TransportTrip) => {
    const res = transportTripService.completeTrip(trip.id);
    if (!res.success) {
      showError('Cannot Complete Trip', res.message);
    } else {
      success('Trip Completed', `${trip.routeCode} marked completed.`);
    }
  };

  const handleExecuteAction = () => {
    if (!actionTrip || !actionType) return;
    setActionError(null);

    if (actionType === 'DELAY') {
      if (!actionReason.trim()) {
        setActionError('Please enter a delay reason.');
        return;
      }
      transportTripService.recordDelay(actionTrip.id, delayMinutes, actionReason);
    } else if (actionType === 'PAUSE') {
      if (!actionReason.trim()) {
        setActionError('Please enter a pause reason.');
        return;
      }
      transportTripService.pauseTrip(actionTrip.id, actionReason);
    } else if (actionType === 'CANCEL') {
      if (!actionReason.trim()) {
        setActionError('Please enter a cancellation reason.');
        return;
      }
      transportTripService.cancelTrip(actionTrip.id, actionReason);
    } else if (actionType === 'SUB_VEHICLE') {
      if (!substituteId) {
        setActionError('Please select a substitute vehicle.');
        return;
      }
      const res = transportTripService.substituteVehicle(
        actionTrip.id,
        substituteId,
        actionReason || 'Fleet substitution'
      );
      if (!res.success) {
        setActionError(res.message);
        return;
      }
    } else if (actionType === 'SUB_DRIVER') {
      if (!substituteId) {
        setActionError('Please select an eligible driver.');
        return;
      }
      const res = transportTripService.substituteDriver(
        actionTrip.id,
        substituteId,
        actionReason || 'Duty substitution'
      );
      if (!res.success) {
        setActionError(res.message);
        return;
      }
    }

    setActionTrip(null);
    setActionType(null);
    setActionReason('');
    setSubstituteId('');
  };

  const getStatusBadge = (status: TransportTripStatus) => {
    switch (status) {
      case 'IN_PROGRESS':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            In Progress
          </span>
        );
      case 'DELAYED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            Delayed
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Completed
          </span>
        );
      case 'PAUSED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-300">
            <Pause className="w-3 h-3 text-purple-600" />
            Paused
          </span>
        );
      case 'CANCELLED':
      case 'ABORTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
            <XCircle className="w-3 h-3 text-rose-600" />
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3 text-blue-500" />
            Scheduled
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Daily Transport Trips</h2>
            <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              {filteredTrips.length} Trips
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational schedule executions, real-time dispatch, vehicle/driver substitutions, and stop progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Picker */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-slate-800 font-semibold focus:outline-hidden cursor-pointer"
            />
          </div>

          {/* Campus Filter */}
          <select
            value={selectedCampus}
            onChange={(e) => setSelectedCampus(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 font-medium focus:outline-hidden"
          >
            <option value="all">All Campuses</option>
            <option value="campus_tgg_main">Main Campus</option>
            <option value="campus_tgg_junior">Junior Campus</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 font-medium focus:outline-hidden"
          >
            <option value="ALL">All Statuses</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="DELAYED">Delayed</option>
            <option value="PAUSED">Paused</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          {/* Generate Trips Button */}
          <button
            onClick={() => setShowGenerateModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Generate Trips
          </button>
        </div>
      </div>

      {/* Search and Secondary Filter */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by route code, route name, bus fleet number, or driver..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-slate-400"
          />
        </div>
      </div>

      {/* Trips Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {filteredTrips.length === 0 ? (
          <div className="p-12 text-center">
            <Bus className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700">No Trips Scheduled for this Date</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Click &quot;Generate Trips&quot; to instantiate scheduled runs for {selectedDate} from active route timetables.
            </p>
            <button
              onClick={handleGenerateToday}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate Daily Trips Now
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Route & Schedule</th>
                  <th className="py-3 px-3">Vehicle & Driver</th>
                  <th className="py-3 px-3">Direction</th>
                  <th className="py-3 px-3">Timetable</th>
                  <th className="py-3 px-3">Manifest Status</th>
                  <th className="py-3 px-3">Progress</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredTrips.map((trip) => {
                  return (
                    <tr
                      key={trip.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      {/* Route & Schedule */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 font-bold text-xs shrink-0">
                            {trip.routeCode.replace('RT-', '')}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {trip.routeCode}
                              <span className="font-normal text-slate-500">• {trip.routeName}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {trip.routeScheduleName}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Vehicle & Driver */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-800">{trip.vehicleFleetNumber}</span>
                            {trip.isVehicleSubstituted && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-100 text-amber-800 font-semibold" title={trip.vehicleSubstitutionReason}>
                                Substituted
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500">
                            <User className="w-3 h-3 text-slate-400" />
                            <span>{trip.driverName}</span>
                            {trip.isDriverSubstituted && (
                              <span className="px-1 py-0.2 rounded text-[9px] bg-amber-100 text-amber-800 font-semibold">
                                Sub
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Direction */}
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            trip.direction === 'PICKUP'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {trip.direction === 'PICKUP' ? 'Morning Pickup' : 'Afternoon Dropoff'}
                        </span>
                      </td>

                      {/* Timetable */}
                      <td className="py-3.5 px-3">
                        <div className="text-[11px] space-y-0.5">
                          <div className="text-slate-600">
                            Planned: <strong className="text-slate-800">{trip.plannedDeparture}</strong> →{' '}
                            <strong className="text-slate-800">{trip.plannedArrival}</strong>
                          </div>
                          {trip.actualDeparture && (
                            <div className="text-emerald-700 font-medium">
                              Actual Dep: {trip.actualDeparture}
                              {trip.actualArrival ? ` • Arr: ${trip.actualArrival}` : ''}
                            </div>
                          )}
                          {trip.delayMinutes && trip.delayMinutes > 0 ? (
                            <div className="text-amber-700 font-semibold text-[10px]">
                              +{trip.delayMinutes} min delay
                            </div>
                          ) : null}
                        </div>
                      </td>

                      {/* Manifest Status */}
                      <td className="py-3.5 px-3">
                        <div className="text-[11px] space-y-1">
                          <div className="font-semibold text-slate-800 flex items-center gap-1">
                            <Users className="w-3 h-3 text-slate-400" />
                            {trip.boardedCount} / {trip.totalStudents} Boarded
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span>No-show: {trip.noShowCount}</span>
                            <span>•</span>
                            <span>Dropped: {trip.droppedOffCount}</span>
                          </div>
                        </div>
                      </td>

                      {/* Progress */}
                      <td className="py-3.5 px-3">
                        <div className="w-28 space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>
                              {trip.completedStopsCount} / {trip.totalStopsCount} Stops
                            </span>
                            <span className="font-bold text-slate-700">{trip.progressPercent}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                              style={{ width: `${trip.progressPercent}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-slate-400 truncate" title={trip.nextStopName || 'Terminus'}>
                            Next: {trip.nextStopName || 'Terminal'}
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3">{getStatusBadge(trip.status)}</td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {trip.status === 'SCHEDULED' && (
                            <button
                              onClick={() => handleStartTrip(trip)}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                              title="Start Trip"
                            >
                              Start
                            </button>
                          )}

                          {trip.status === 'IN_PROGRESS' && (
                            <>
                              <button
                                onClick={() => handleCompleteTrip(trip)}
                                className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold transition-colors cursor-pointer"
                                title="Complete Trip"
                              >
                                Complete
                              </button>
                              <button
                                onClick={() => {
                                  setActionTrip(trip);
                                  setActionType('DELAY');
                                }}
                                className="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold border border-amber-200 transition-colors cursor-pointer"
                                title="Record Delay"
                              >
                                +Delay
                              </button>
                            </>
                          )}

                          {trip.status === 'PAUSED' && (
                            <button
                              onClick={() => transportTripService.resumeTrip(trip.id)}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              Resume
                            </button>
                          )}

                          {onOpenMobileTerminal && (
                            <button
                              onClick={() => onOpenMobileTerminal(trip)}
                              className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
                              title="Open Driver Mobile View"
                            >
                              Driver Terminal
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setActionTrip(trip);
                              setActionType('SUB_VEHICLE');
                            }}
                            className="px-2 py-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-[11px] transition-colors cursor-pointer"
                            title="Substitute Vehicle or Driver"
                          >
                            Substitutions
                          </button>

                          {onSelectTrip && (
                            <button
                              onClick={() => onSelectTrip(trip)}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="View Details"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Generate Trips Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Generate Daily Transport Trips</h3>
                <p className="text-xs text-slate-500">
                  Instantiate scheduled trips for <strong className="text-slate-800">{selectedDate}</strong>.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl text-xs space-y-2 border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">Target Date:</span>
                <span className="font-semibold text-slate-800">{selectedDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Campus Scope:</span>
                <span className="font-semibold text-slate-800">
                  {selectedCampus === 'all' ? 'All Campuses' : selectedCampus}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Active Schedules:</span>
                <span className="font-semibold text-slate-800">
                  {transportService.getAllSchedules().filter((s) => s.status === 'published').length} Published
                </span>
              </div>
            </div>

            {generationResult && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Generation Completed
                </div>
                <p>
                  Created <strong>{generationResult.generated}</strong> new trip(s), skipped{' '}
                  <strong>{generationResult.skipped}</strong> existing trip(s).
                </p>
                {generationResult.errors.length > 0 && (
                  <div className="mt-2 text-rose-700 text-[11px]">
                    <strong>Notices:</strong>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {generationResult.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setShowGenerateModal(false);
                  setGenerationResult(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Close
              </button>
              <button
                onClick={handleGenerateToday}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
              >
                Execute Generation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Dialog (Delay / Pause / Cancel / Substitute) */}
      {actionTrip && actionType && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {actionType === 'DELAY' && `Record Delay for ${actionTrip.routeCode}`}
                {actionType === 'PAUSE' && `Pause Active Trip: ${actionTrip.routeCode}`}
                {actionType === 'CANCEL' && `Cancel Trip: ${actionTrip.routeCode}`}
                {actionType === 'SUB_VEHICLE' && `Substitute Vehicle for ${actionTrip.routeCode}`}
                {actionType === 'SUB_DRIVER' && `Substitute Driver for ${actionTrip.routeCode}`}
              </h3>
              <button
                onClick={() => {
                  setActionTrip(null);
                  setActionType(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            </div>

            {actionError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {actionError}
              </div>
            )}

            {/* Delay form */}
            {actionType === 'DELAY' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Delay Duration (Minutes)</label>
                  <select
                    value={delayMinutes}
                    onChange={(e) => setDelayMinutes(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
                  >
                    <option value={5}>5 Minutes</option>
                    <option value={10}>10 Minutes</option>
                    <option value={15}>15 Minutes</option>
                    <option value={20}>20 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Reason for Delay</label>
                  <input
                    type="text"
                    placeholder="e.g. Heavy traffic on bridge, municipal roadworks..."
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            {/* Pause / Cancel form */}
            {(actionType === 'PAUSE' || actionType === 'CANCEL') && (
              <div className="space-y-3 text-xs">
                <label className="font-semibold text-slate-700 block mb-1">
                  Reason for {actionType === 'PAUSE' ? 'Pausing' : 'Cancelling'}
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter operational reason..."
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 text-xs"
                />
              </div>
            )}

            {/* Substitute Vehicle form */}
            {actionType === 'SUB_VEHICLE' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Select Replacement Vehicle</label>
                  <select
                    value={substituteId}
                    onChange={(e) => setSubstituteId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
                  >
                    <option value="">-- Choose Active Vehicle --</option>
                    {vehicles
                      .filter((v) => v.id !== actionTrip.vehicleId && (v.status === 'AVAILABLE' || v.status === 'ASSIGNED' || v.status === 'IN_SERVICE'))
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.fleetNumber} ({v.model} • Capacity {v.operationalCapacity || v.seatingCapacity})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Substitution Reason</label>
                  <input
                    type="text"
                    placeholder="e.g., Scheduled maintenance, tire puncture..."
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setActionType('SUB_DRIVER')}
                    className="text-[11px] text-emerald-600 font-semibold underline"
                  >
                    Need to substitute Driver instead?
                  </button>
                </div>
              </div>
            )}

            {/* Substitute Driver form */}
            {actionType === 'SUB_DRIVER' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Select Eligible Driver</label>
                  <select
                    value={substituteId}
                    onChange={(e) => setSubstituteId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
                  >
                    <option value="">-- Choose Eligible Driver --</option>
                    {drivers
                      .filter((d) => d.id !== actionTrip.driverId && d.status === 'ACTIVE' && d.eligibilityStatus === 'ELIGIBLE')
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.fullName} ({d.driverCode})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Substitution Reason</label>
                  <input
                    type="text"
                    placeholder="e.g., Medical leave, emergency standby coverage..."
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setActionTrip(null);
                  setActionType(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteAction}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
              >
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

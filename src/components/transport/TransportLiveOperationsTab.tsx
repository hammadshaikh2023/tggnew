/**
 * The Great Garden School OS - Live Transport Operations Command Center (Phase 13C)
 * Live map/progress visualizer, real-time ETA engine, GPS status, and simulator controls.
 */

import React, { useState, useEffect } from 'react';
import {
  Bus,
  MapPin,
  Clock,
  Gauge,
  Compass,
  AlertTriangle,
  Play,
  Pause,
  RefreshCw,
  Radio,
  ShieldAlert,
  Users,
  CheckCircle2,
  Sliders,
  ChevronRight,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { TransportTrip, TransportLocationEvent, TransportEtaSnapshot } from '../../types/transport';
import { transportTripService } from '../../services/transport/transportTripService';
import { transportGpsService } from '../../services/transport/gpsProviderService';
import { transportService } from '../../services/transport/transportService';
import { useToast } from '../ui/Toast';

interface TransportLiveOperationsTabProps {
  onOpenMobileTerminal?: (trip: TransportTrip) => void;
  onSelectTrip?: (trip: TransportTrip) => void;
}

export const TransportLiveOperationsTab: React.FC<TransportLiveOperationsTabProps> = ({
  onOpenMobileTerminal,
  onSelectTrip,
}) => {
  const { success } = useToast();
  const [selectedCampus, setSelectedCampus] = useState<string>('all');
  const [activeTripId, setActiveTripId] = useState<string>('');
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [isSimulatingGpsLoss, setIsSimulatingGpsLoss] = useState<boolean>(false);
  const [isSimulatorPaused, setIsSimulatorPaused] = useState<boolean>(false);
  const [dispatchAction, setDispatchAction] = useState<{
    mode: 'SOS' | 'RESOLVE_SOS' | 'DELAY';
    trip: TransportTrip;
  } | null>(null);
  const [dispatchReason, setDispatchReason] = useState<string>('');
  const [dispatchDelayMins, setDispatchDelayMins] = useState<number>(10);

  // Load active trips
  const allTrips = transportTripService.getAllTrips(selectedCampus);
  const activeTrips = allTrips.filter(
    (t) => t.status === 'IN_PROGRESS' || t.status === 'DELAYED' || t.status === 'BOARDING' || t.status === 'PAUSED'
  );

  // Default active trip
  useEffect(() => {
    if (activeTrips.length > 0 && (!activeTripId || !activeTrips.some((t) => t.id === activeTripId))) {
      setActiveTripId(activeTrips[0].id);
    }
  }, [activeTrips, activeTripId]);

  // Periodic pulse to refresh live coordinates
  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshTrigger((prev) => prev + 1);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const selectedTrip = activeTrips.find((t) => t.id === activeTripId) || activeTrips[0];
  const route = selectedTrip ? transportService.getRouteById(selectedTrip.routeId) : null;
  const location = selectedTrip ? transportGpsService.getTripLocation(selectedTrip.id) : null;
  const nextStop = route?.stops.find((s) => s.stopId === selectedTrip?.nextStopId);
  const terminusStop = route?.stops[route.stops.length - 1];

  const etaSnapshot: TransportEtaSnapshot = selectedTrip
    ? transportGpsService.calculateEta(
        selectedTrip.id,
        location,
        nextStop ? {
          id: nextStop.stopId,
          organizationId: selectedTrip.organizationId,
          campusId: selectedTrip.campusId,
          campusName: selectedTrip.campusName,
          stopCode: nextStop.stopCode,
          name: nextStop.stopName,
          address: nextStop.address,
          latitude: nextStop.latitude || 24.8607,
          longitude: nextStop.longitude || 67.0011,
          pickupEnabled: nextStop.pickupEnabled,
          dropoffEnabled: nextStop.dropoffEnabled,
          status: 'ACTIVE',
          createdAt: '',
          updatedAt: '',
        } : undefined,
        terminusStop ? {
          id: terminusStop.stopId,
          organizationId: selectedTrip.organizationId,
          campusId: selectedTrip.campusId,
          campusName: selectedTrip.campusName,
          stopCode: terminusStop.stopCode,
          name: terminusStop.stopName,
          address: terminusStop.address,
          latitude: terminusStop.latitude || 24.8607,
          longitude: terminusStop.longitude || 67.0011,
          pickupEnabled: terminusStop.pickupEnabled,
          dropoffEnabled: terminusStop.dropoffEnabled,
          status: 'ACTIVE',
          createdAt: '',
          updatedAt: '',
        } : undefined
      )
    : {
        tripId: '',
        estimatedArrivalAtNextStop: 'Unavailable',
        confidence: 'UNAVAILABLE',
        calculatedAt: new Date().toISOString(),
        isStale: false,
      };

  // KPI Metrics
  const analytics = transportTripService.getDailyTripAnalytics();

  // Simulator controls
  const handleTogglePauseSimulator = () => {
    if (!selectedTrip) return;
    const sim = transportGpsService.getSimulator();
    if (isSimulatorPaused) {
      sim.resumeSimulation(selectedTrip.id);
      setIsSimulatorPaused(false);
    } else {
      sim.pauseSimulation(selectedTrip.id);
      setIsSimulatorPaused(true);
    }
  };

  const handleToggleGpsLoss = () => {
    if (!selectedTrip) return;
    const sim = transportGpsService.getSimulator();
    const nextVal = !isSimulatingGpsLoss;
    sim.toggleGpsLoss(selectedTrip.id, nextVal);
    setIsSimulatingGpsLoss(nextVal);
  };

  const handleTriggerEmergency = () => {
    if (!selectedTrip) return;
    setDispatchReason('');
    setDispatchAction({ mode: 'SOS', trip: selectedTrip });
  };

  const handleResolveEmergency = (trip: TransportTrip) => {
    setDispatchReason('');
    setDispatchAction({ mode: 'RESOLVE_SOS', trip });
  };

  const handleSubmitDispatchAction = () => {
    if (!dispatchAction) return;
    const reason = dispatchReason.trim();
    if (!reason) return;

    if (dispatchAction.mode === 'SOS') {
      transportTripService.triggerEmergency(
        dispatchAction.trip.id,
        reason,
        location ? { lat: location.latitude, lng: location.longitude } : undefined
      );
      success('SOS Triggered', `Emergency dispatch alert raised for ${dispatchAction.trip.routeCode}.`);
    } else if (dispatchAction.mode === 'RESOLVE_SOS') {
      transportTripService.resolveEmergency(dispatchAction.trip.id, reason);
      success('SOS Resolved', `Emergency cleared for ${dispatchAction.trip.routeCode}.`);
    } else if (dispatchAction.mode === 'DELAY' && dispatchDelayMins > 0) {
      transportTripService.recordDelay(dispatchAction.trip.id, dispatchDelayMins, reason);
      success('Delay Reported', `Logged +${dispatchDelayMins} min delay for ${dispatchAction.trip.routeCode}.`);
    }

    setDispatchAction(null);
    setDispatchReason('');
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* Top Operations KPI Metric Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Buses on Road</span>
            <div className="w-6 h-6 rounded-md bg-emerald-100 flex items-center justify-center text-emerald-600">
              <Bus className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{analytics.activeTrips}</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">Live tracking active</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Delayed Trips</span>
            <div className="w-6 h-6 rounded-md bg-amber-100 flex items-center justify-center text-amber-600">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{analytics.delayedTrips}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-0.5">Traffic / Detour notices</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Boarding Rate</span>
            <div className="w-6 h-6 rounded-md bg-blue-100 flex items-center justify-center text-blue-600">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{analytics.boardingRate}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {analytics.totalBoarded} / {analytics.totalStudents} students
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Completed Runs</span>
            <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center text-slate-600">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{analytics.completedTrips}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Drop-offs verified</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">GPS Signal Health</span>
            <div className="w-6 h-6 rounded-md bg-teal-100 flex items-center justify-center text-teal-600">
              <Radio className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {isSimulatingGpsLoss ? (
              <span className="text-rose-600 flex items-center gap-1 text-lg">
                <WifiOff className="w-4 h-4" /> Loss
              </span>
            ) : (
              <span className="text-emerald-600 flex items-center gap-1 text-lg">
                <Wifi className="w-4 h-4" /> Healthy
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">5s cadence</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Emergencies</span>
            <div className="w-6 h-6 rounded-md bg-rose-100 flex items-center justify-center text-rose-600">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className={`text-2xl font-bold mt-2 ${analytics.emergencyTrips > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-900'}`}>
            {analytics.emergencyTrips}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">SOS alert monitor</div>
        </div>
      </div>

      {/* Emergency Active Alert Bar (if any emergency active) */}
      {selectedTrip && selectedTrip.emergencyStatus === 'EMERGENCY_ACTIVE' && (
        <div className="bg-rose-50 border-2 border-rose-500 rounded-xl p-4 text-rose-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-pulse">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-7 h-7 text-rose-600 shrink-0" />
            <div>
              <div className="font-bold text-sm text-rose-950 flex items-center gap-2">
                ACTIVE SOS EMERGENCY ON {selectedTrip.routeCode} ({selectedTrip.vehicleFleetNumber})
              </div>
              <p className="text-xs text-rose-800 mt-0.5">
                Triggered by: <strong>{selectedTrip.emergencyDetails?.triggeredByName}</strong> • Reason:{' '}
                {selectedTrip.emergencyDetails?.reason}
              </p>
            </div>
          </div>
          <button
            onClick={() => handleResolveEmergency(selectedTrip)}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            Clear & Resolve SOS
          </button>
        </div>
      )}

      {/* Main Command Center: Visualizer & Active Bus Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Interactive Corridor Visualizer & Real-time ETA */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Visualizer Header */}
            <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  Live Route Corridor Monitor
                  {selectedTrip && (
                    <span className="text-xs font-normal text-slate-300">
                      • {selectedTrip.routeCode} ({selectedTrip.vehicleFleetNumber})
                    </span>
                  )}
                </h3>
              </div>

              {/* Trip Selector Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-xs scrollbar-none">
                {activeTrips.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTripId(t.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      t.id === selectedTrip?.id
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {t.routeCode}
                  </button>
                ))}
              </div>
            </div>

            {/* Visualizer Body */}
            {selectedTrip ? (
              <div className="p-6 space-y-6">
                {/* Live Speed & Coordinates Ribbon */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                      <Gauge className="w-4 h-4 text-emerald-600" />
                      Speed: <span className="font-bold text-slate-900">{location?.speedKmH || 0} km/h</span>
                    </div>
                    <div className="h-4 w-px bg-slate-300" />
                    <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                      <Compass className="w-4 h-4 text-blue-600" />
                      Heading: <span className="font-bold text-slate-900">{location?.headingDegrees || 0}°</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                    <span>Lat: {location?.latitude?.toFixed(4) || '—'}</span>
                    <span>Lng: {location?.longitude?.toFixed(4) || '—'}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                      {location?.isSimulated ? 'DEVELOPMENT SIMULATOR' : 'LIVE GPS'}
                    </span>
                  </div>
                </div>

                {/* Stop Waypoint Sequence Visualizer */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                    <span>Route Waypoint Progress</span>
                    <span>
                      {selectedTrip.completedStopsCount} of {selectedTrip.totalStopsCount} stops completed (
                      {selectedTrip.progressPercent}%)
                    </span>
                  </div>

                  {/* Waypoint Track */}
                  <div className="relative pt-4 pb-2">
                    <div className="absolute top-8 left-4 right-4 h-1.5 bg-slate-200 rounded-full z-0" />
                    <div
                      className="absolute top-8 left-4 h-1.5 bg-emerald-500 rounded-full z-0 transition-all duration-500"
                      style={{ width: `${Math.min(96, selectedTrip.progressPercent)}%` }}
                    />

                    <div className="relative z-10 flex items-center justify-between">
                      {route?.stops.map((stop, idx) => {
                        const isPast = idx < selectedTrip.currentStopIndex;
                        const isCurrent = idx === selectedTrip.currentStopIndex;
                        const isNext = stop.stopId === selectedTrip.nextStopId;

                        return (
                          <div key={stop.stopId} className="flex flex-col items-center group">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all shadow-xs ${
                                isCurrent
                                  ? 'bg-emerald-600 text-white ring-4 ring-emerald-100 scale-110'
                                  : isPast
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-white border-2 border-slate-300 text-slate-500'
                              }`}
                            >
                              {isCurrent ? <Bus className="w-4 h-4 animate-bounce" /> : idx + 1}
                            </div>
                            <div className="mt-2 text-center max-w-[80px]">
                              <div className="font-bold text-[11px] text-slate-800 truncate" title={stop.stopName}>
                                {stop.stopName}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {stop.morningPickupTime || stop.afternoonDropoffTime || '07:15'}
                              </div>
                              {isCurrent && (
                                <span className="inline-block mt-1 px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold text-[9px]">
                                  Current
                                </span>
                              )}
                              {isNext && (
                                <span className="inline-block mt-1 px-1.5 py-0.2 rounded bg-blue-100 text-blue-800 font-bold text-[9px]">
                                  Next Stop
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Real-time Dynamic ETA Engine Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-800">Next Stop Arrival ETA</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          etaSnapshot.confidence === 'HIGH'
                            ? 'bg-emerald-200 text-emerald-900'
                            : etaSnapshot.confidence === 'MEDIUM'
                            ? 'bg-blue-200 text-blue-900'
                            : 'bg-amber-200 text-amber-900'
                        }`}
                      >
                        {etaSnapshot.confidence} Confidence
                      </span>
                    </div>
                    <div className="text-2xl font-black text-emerald-950 mt-1">
                      {etaSnapshot.estimatedArrivalAtNextStop}
                    </div>
                    <div className="text-xs text-emerald-800 mt-1">
                      Next:{' '}
                      <strong>{etaSnapshot.nextStopName || selectedTrip.nextStopName || 'Campus Terminal'}</strong>{' '}
                      {etaSnapshot.estimatedMinutesRemaining
                        ? `(approx ~${etaSnapshot.estimatedMinutesRemaining} min away)`
                        : ''}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Terminal Campus Arrival</span>
                      <span className="text-[10px] text-slate-400 font-medium">Full Run ETA</span>
                    </div>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {etaSnapshot.estimatedArrivalAtTerminus || selectedTrip.plannedArrival}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Final destination arrival projection based on actual traffic speed
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-500 text-xs">
                No trips are currently active. Start a trip from the Daily Trips tab.
              </div>
            )}
          </div>

          {/* Development GPS Simulator Control Panel */}
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-amber-700 shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                      DEVELOPMENT GPS SIMULATOR
                    </h4>
                    <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                      MOCK ENGINE
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Safe mock telemetry engine for development and testing. Coordinates are strictly tagged simulated.
                  </p>
                </div>
              </div>

              {/* Simulator Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleTogglePauseSimulator}
                  className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer shadow-2xs"
                >
                  {isSimulatorPaused ? 'Resume Movement' : 'Pause Movement'}
                </button>

                <button
                  onClick={handleToggleGpsLoss}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-2xs ${
                    isSimulatingGpsLoss
                      ? 'bg-rose-600 text-white'
                      : 'bg-white border border-amber-300 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  {isSimulatingGpsLoss ? 'Restore GPS' : 'Simulate GPS Loss'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Active Trip Cards & Quick Dispatch Actions */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Active Fleet En-Route</h3>
              <span className="text-xs text-slate-500 font-semibold">{activeTrips.length} Active</span>
            </div>

            <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
              {activeTrips.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No buses on the road currently.
                </div>
              ) : (
                activeTrips.map((trip) => {
                  const isSelected = trip.id === selectedTrip?.id;

                  return (
                    <div
                      key={trip.id}
                      onClick={() => setActiveTripId(trip.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2.5 ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/30 ring-2 ring-emerald-100'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">{trip.routeCode}</span>
                            <span className="text-[11px] text-slate-500">• {trip.routeName}</span>
                          </div>
                          <div className="text-[11px] text-slate-600 font-semibold mt-0.5">
                            Bus {trip.vehicleFleetNumber} • Driver: {trip.driverName}
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            trip.status === 'IN_PROGRESS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : trip.status === 'DELAYED'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {trip.status}
                        </span>
                      </div>

                      {/* Progress summary */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Next: {trip.nextStopName || 'Campus Terminal'}</span>
                          <span>{trip.progressPercent}%</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full"
                            style={{ width: `${trip.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Passenger manifest count */}
                      <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-100">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-slate-400" />
                          <strong>{trip.boardedCount}</strong> / {trip.totalStudents} on bus
                        </span>

                        <div className="flex items-center gap-1.5">
                          {onOpenMobileTerminal && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenMobileTerminal(trip);
                              }}
                              className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                            >
                              Driver Terminal
                            </button>
                          )}
                          {onSelectTrip && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectTrip(trip);
                              }}
                              className="p-1 text-slate-400 hover:text-slate-700"
                            >
                              <ChevronRight className="w-4 h-4" />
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

          {/* Quick Dispatch Actions for Selected Trip */}
          {selectedTrip && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Quick Dispatch: {selectedTrip.routeCode}
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => {
                    if (selectedTrip.nextStopId) {
                      transportTripService.recordStopArrival(selectedTrip.id, selectedTrip.nextStopId);
                      setRefreshTrigger((prev) => prev + 1);
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors cursor-pointer text-center"
                >
                  Mark Stop Arrival
                </button>

                <button
                  onClick={() => {
                    if (selectedTrip.currentStopId) {
                      transportTripService.recordStopDeparture(selectedTrip.id, selectedTrip.currentStopId);
                      setRefreshTrigger((prev) => prev + 1);
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold transition-colors cursor-pointer text-center"
                >
                  Mark Stop Departure
                </button>

                <button
                  onClick={() => {
                    setDispatchDelayMins(10);
                    setDispatchReason('');
                    setDispatchAction({ mode: 'DELAY', trip: selectedTrip });
                  }}
                  className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold transition-colors cursor-pointer text-center"
                >
                  +Report Delay
                </button>

                <button
                  onClick={handleTriggerEmergency}
                  className="px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold transition-colors cursor-pointer text-center"
                >
                  Trigger SOS
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Operations Action Modal (Delay / SOS / Resolve SOS) */}
      {dispatchAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {dispatchAction.mode === 'SOS' && `Trigger Emergency SOS — ${dispatchAction.trip.routeCode}`}
              {dispatchAction.mode === 'RESOLVE_SOS' && `Resolve Emergency — ${dispatchAction.trip.routeCode}`}
              {dispatchAction.mode === 'DELAY' && `Report Route Delay — ${dispatchAction.trip.routeCode}`}
            </h3>

            {dispatchAction.mode === 'DELAY' && (
              <div className="text-xs">
                <label className="font-semibold text-slate-700 block mb-1">Delay (Minutes)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={dispatchDelayMins}
                  onChange={(e) => setDispatchDelayMins(Number(e.target.value) || 0)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                />
              </div>
            )}

            <div className="text-xs">
              <label className="font-semibold text-slate-700 block mb-1">
                {dispatchAction.mode === 'SOS'
                  ? 'Emergency Reason'
                  : dispatchAction.mode === 'RESOLVE_SOS'
                  ? 'Resolution Notes'
                  : 'Delay Reason'}
              </label>
              <textarea
                rows={3}
                value={dispatchReason}
                onChange={(e) => setDispatchReason(e.target.value)}
                placeholder={
                  dispatchAction.mode === 'SOS'
                    ? 'e.g. Minor collision, mechanical fault, medical emergency...'
                    : dispatchAction.mode === 'RESOLVE_SOS'
                    ? 'Describe clearance and safety verification...'
                    : 'e.g. Heavy traffic congestion or detour...'
                }
                className="w-full border border-slate-200 rounded-lg p-2.5 text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDispatchAction(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitDispatchAction}
                disabled={!dispatchReason.trim() || (dispatchAction.mode === 'DELAY' && dispatchDelayMins <= 0)}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50 transition-colors ${
                  dispatchAction.mode === 'SOS'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : dispatchAction.mode === 'RESOLVE_SOS'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-slate-900 hover:bg-slate-800'
                }`}
              >
                {dispatchAction.mode === 'SOS'
                  ? 'Trigger SOS Alert'
                  : dispatchAction.mode === 'RESOLVE_SOS'
                  ? 'Mark Resolved'
                  : 'Log Delay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

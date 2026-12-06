/**
 * The Great Garden School OS - Transport Incident & Exception Tracker (Phase 13C)
 * Fleet breakdowns, safety issues, student no-shows, route detours, and emergency resolutions.
 */

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Clock,
  MapPin,
  Bus,
  Search,
  Filter,
  PlusCircle,
  FileText,
  User,
  Sparkles,
} from 'lucide-react';
import {
  TransportTripException,
  TransportTripExceptionType,
  TransportExceptionSeverity,
} from '../../types/transport';
import { transportTripService } from '../../services/transport/transportTripService';
import { useToast } from '../ui/Toast';

export const TransportExceptionsTab: React.FC = () => {
  const { success, error: showError } = useToast();
  const [, setRefreshTick] = useState(0);
  useEffect(() => {
    return transportTripService.subscribe(() => setRefreshTick((n) => n + 1));
  }, []);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // New Incident Modal
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [targetTripId, setTargetTripId] = useState<string>('');
  const [exceptionType, setExceptionType] = useState<TransportTripExceptionType>('DELAY');
  const [severity, setSeverity] = useState<TransportExceptionSeverity>('MEDIUM');
  const [description, setDescription] = useState<string>('');
  const [locationNote, setLocationNote] = useState<string>('');

  // Resolve Modal
  const [resolvingException, setResolvingException] = useState<TransportTripException | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState<string>('');

  const allTrips = transportTripService.getAllTrips();
  const exceptions = transportTripService.getAllExceptions();

  const isExcResolved = (exc: TransportTripException) => exc.status === 'RESOLVED' || exc.status === 'CLOSED';

  const filteredExceptions = exceptions.filter((exc) => {
    const resolved = isExcResolved(exc);
    if (activeFilter === 'OPEN' && resolved) return false;
    if (activeFilter === 'RESOLVED' && !resolved) return false;
    if (severityFilter !== 'ALL' && exc.severity !== severityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchDesc = exc.description.toLowerCase().includes(q);
      const matchType = exc.type.toLowerCase().includes(q);
      const matchTrip = exc.tripId.toLowerCase().includes(q);
      if (!matchDesc && !matchType && !matchTrip) return false;
    }
    return true;
  });

  const openCount = exceptions.filter((e) => !isExcResolved(e)).length;
  const criticalCount = exceptions.filter((e) => !isExcResolved(e) && (e.severity === 'CRITICAL' || e.severity === 'HIGH')).length;
  const resolvedCount = exceptions.filter((e) => isExcResolved(e)).length;

  const handleCreateException = () => {
    if (!description.trim()) {
      showError('Missing Description', 'Please enter a description for this incident.');
      return;
    }

    transportTripService.logTripException({
      tripId: targetTripId || '',
      organizationId: 'org_tgg',
      campusId: 'campus_tgg_main',
      type: exceptionType,
      severity,
      description: locationNote ? `[Location: ${locationNote}] ${description}` : description,
      reportedByName: 'Transport Dispatch Control',
    });

    setShowNewModal(false);
    setDescription('');
    setLocationNote('');
    setTargetTripId('');
    success('Incident Logged', 'Transport exception recorded in operations log.');
  };

  const handleResolve = () => {
    if (!resolvingException || !resolutionNotes.trim()) {
      showError('Missing Resolution Notes', 'Please enter resolution notes.');
      return;
    }

    transportTripService.resolveException(
      resolvingException.id,
      resolutionNotes,
      {
        userId: 'sup_01',
        fullName: 'Fleet Supervisor',
        activeRole: 'transport_manager',
      } as any
    );

    setResolvingException(null);
    setResolutionNotes('');
    success('Incident Resolved', 'Exception signed off and closed.');
  };

  const getSeverityBadge = (sev: TransportExceptionSeverity) => {
    switch (sev) {
      case 'CRITICAL':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
            CRITICAL
          </span>
        );
      case 'HIGH':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            HIGH
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            MEDIUM
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
            LOW
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Incident, Breakdown & Safety Tracker</h2>
            <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-amber-50 text-amber-800 border border-amber-200">
              Operations Log
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Fleet exception registry, emergency dispatch logging, resolution audit trail, and safety actions.
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          Log New Incident / Exception
        </button>
      </div>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Open Exceptions</span>
            <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{openCount}</div>
          <div className="text-[11px] text-amber-700 font-medium mt-0.5">Require operational follow-up</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">High / Critical Alerts</span>
            <div className="w-7 h-7 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-black mt-2 ${criticalCount > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-900'}`}>
            {criticalCount}
          </div>
          <div className="text-[11px] text-rose-700 font-medium mt-0.5">Immediate safety / route priority</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Resolved Incidents</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2">{resolvedCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Closed with supervisor sign-off</div>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['ALL', 'OPEN', 'RESOLVED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                activeFilter === tab
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab === 'ALL' && `All Incidents (${exceptions.length})`}
              {tab === 'OPEN' && `Open (${openCount})`}
              {tab === 'RESOLVED' && `Resolved (${resolvedCount})`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search incidents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Exceptions List */}
      <div className="space-y-3">
        {filteredExceptions.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
            No incidents found matching current filters.
          </div>
        ) : (
          filteredExceptions.map((exc) => {
            const trip = allTrips.find((t) => t.id === exc.tripId);
            const resolved = isExcResolved(exc);

            return (
              <div
                key={exc.id}
                className={`p-4 rounded-xl border transition-all bg-white shadow-xs space-y-3 ${
                  exc.severity === 'CRITICAL' && !resolved
                    ? 'border-rose-300 bg-rose-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    {getSeverityBadge(exc.severity)}
                    <span className="font-bold text-xs text-slate-900">
                      {exc.type.replace(/_/g, ' ')}
                    </span>
                    {trip && (
                      <span className="text-xs text-slate-500 font-medium">
                        • {trip.routeCode} (Bus {trip.vehicleFleetNumber})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(exc.reportedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {resolved ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px] bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-bold text-[11px] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5" /> Open / Investigating
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-800 leading-relaxed font-medium">
                  {exc.description}
                </p>

                {/* Location & Reporter info */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                  <div className="flex items-center gap-3">
                    {exc.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {exc.location.lat.toFixed(4)}, {exc.location.lng.toFixed(4)}
                      </span>
                    )}
                    <span>Reported by: <strong>{exc.reportedByName || exc.reportedBy}</strong></span>
                  </div>

                  {!resolved && (
                    <button
                      onClick={() => setResolvingException(exc)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      Resolve Incident
                    </button>
                  )}
                </div>

                {/* Resolution Details (if resolved) */}
                {resolved && (
                  <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                    <div className="font-bold text-slate-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Resolution Record:
                    </div>
                    <p className="text-slate-600">{exc.resolutionNotes}</p>
                    <div className="text-[10px] text-slate-400 pt-0.5">
                      Resolved by: <strong>{exc.resolvedByName || exc.resolvedBy}</strong> at{' '}
                      {exc.resolvedAt ? new Date(exc.resolvedAt).toLocaleTimeString() : '—'}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Log New Incident Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Log Transport Incident / Exception</h3>
                <p className="text-xs text-slate-500">
                  Record delay, breakdown, route blockage, or safety event.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Associated Trip / Route (Optional)</label>
                <select
                  value={targetTripId}
                  onChange={(e) => setTargetTripId(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <option value="">-- General Fleet / Unassigned --</option>
                  {allTrips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.routeCode} ({t.routeName}) - Bus {t.vehicleFleetNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Incident Type</label>
                  <select
                    value={exceptionType}
                    onChange={(e) => setExceptionType(e.target.value as TransportTripExceptionType)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium"
                  >
                    <option value="DELAY">TRAFFIC / SCHEDULE DELAY</option>
                    <option value="VEHICLE_BREAKDOWN">VEHICLE BREAKDOWN</option>
                    <option value="DRIVER_UNAVAILABLE">DRIVER UNAVAILABLE</option>
                    <option value="ATTENDANT_UNAVAILABLE">ATTENDANT UNAVAILABLE</option>
                    <option value="ROUTE_BLOCKED">ROUTE BLOCKED</option>
                    <option value="GPS_UNAVAILABLE">GPS SIGNAL LOSS</option>
                    <option value="STUDENT_NO_SHOW">STUDENT NO-SHOW</option>
                    <option value="STUDENT_NOT_DROPPED">STUDENT NOT DROPPED</option>
                    <option value="SAFETY_CONCERN">SAFETY CONCERN</option>
                    <option value="EMERGENCY">EMERGENCY SOS</option>
                    <option value="OTHER">OTHER INCIDENT</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Severity Level</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as TransportExceptionSeverity)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Location Details / Intersection</label>
                <input
                  type="text"
                  placeholder="e.g. Near Clifton Underpass, Main Shahrah-e-Faisal"
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Incident Description</label>
                <textarea
                  rows={3}
                  placeholder="Detailed description of the incident, impact on schedule, and immediate measures taken..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateException}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Submit Incident
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Incident Modal */}
      {resolvingException && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Resolve Incident</h3>
                <p className="text-xs text-slate-500">
                  Document corrective action and sign-off on incident closure.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="font-bold text-slate-800">
                  {resolvingException.type.replace(/_/g, ' ')} ({resolvingException.severity})
                </div>
                <p className="text-slate-600 mt-0.5">{resolvingException.description}</p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Resolution Notes & Corrective Actions
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Mechanic arrived, spare tire replaced, route resumed with 12 min total delay."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setResolvingException(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleResolve}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
              >
                Sign Off & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

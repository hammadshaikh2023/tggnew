import React, { useState } from 'react';
import {
  Route as RouteIcon,
  MapPin,
  Clock,
  Bus,
  User,
  ShieldCheck,
  Calendar,
  History,
  AlertTriangle,
  CheckCircle2,
  X,
  Plus,
  ArrowDown,
  Trash2,
  Edit2,
  Layers,
} from 'lucide-react';
import {
  TransportRoute,
  TransportStop,
  TransportVehicle,
  TransportDriverProfile,
  TransportAttendantProfile,
  RouteReadiness,
} from '../../types/transport';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface RouteDetailsDrawerProps {
  route: TransportRoute;
  allStops: TransportStop[];
  vehicles: TransportVehicle[];
  drivers: TransportDriverProfile[];
  attendants: TransportAttendantProfile[];
  readiness: RouteReadiness;
  onClose: () => void;
  onUpdateStops: (updatedStops: TransportRoute['stops']) => void;
  onActivate: () => void;
  onSuspend: () => void;
}

export const RouteDetailsDrawer: React.FC<RouteDetailsDrawerProps> = ({
  route,
  allStops,
  vehicles,
  drivers,
  attendants,
  readiness,
  onClose,
  onUpdateStops,
  onActivate,
  onSuspend,
}) => {
  const [activeTab, setActiveTab] = useState<'stops' | 'versions' | 'assignments'>('stops');
  const [isAddingStop, setIsAddingStop] = useState(false);
  const [selectedStopIdToAdd, setSelectedStopIdToAdd] = useState('');
  const [estimatedMinutesToAdd, setEstimatedMinutesToAdd] = useState(10);

  const assignedVehicle = vehicles.find((v) => v.id === route.defaultVehicleId);
  const assignedDriver = drivers.find((d) => d.id === route.defaultDriverId);
  const assignedAttendant = attendants.find((a) => a.id === route.defaultAttendantId);

  const handleAddStop = () => {
    if (!selectedStopIdToAdd) return;
    const stopDef = allStops.find((s) => s.id === selectedStopIdToAdd);
    if (!stopDef) return;

    const newStopEntry = {
      stopId: stopDef.id,
      stopCode: stopDef.stopCode,
      stopName: stopDef.name,
      address: stopDef.address,
      sequenceOrder: route.stops.length + 1,
      estimatedMinutesFromStart: estimatedMinutesToAdd,
      pickupEnabled: stopDef.pickupEnabled,
      dropoffEnabled: stopDef.dropoffEnabled,
    };

    const newStops = [...route.stops, newStopEntry];
    onUpdateStops(newStops);
    setIsAddingStop(false);
    setSelectedStopIdToAdd('');
  };

  const handleRemoveStop = (stopId: string) => {
    const remaining = route.stops
      .filter((s) => s.stopId !== stopId)
      .map((s, idx) => ({ ...s, sequenceOrder: idx + 1 }));
    onUpdateStops(remaining);
  };

  const handleMoveStop = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= route.stops.length) return;

    const reordered = [...route.stops];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const updated = reordered.map((s, idx) => ({ ...s, sequenceOrder: idx + 1 }));
    onUpdateStops(updated);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <RouteIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white text-slate-800 border border-slate-200">
                  {route.routeCode}
                </span>
                <span className="text-xs font-semibold text-slate-500 uppercase">
                  Version {route.currentVersion}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                {route.routeName}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center px-5 border-b border-slate-200 bg-white text-xs font-medium">
          <button
            onClick={() => setActiveTab('stops')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'stops'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Stop Sequence ({route.stops.length})
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'assignments'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Bus className="w-3.5 h-3.5" />
            Vehicle & Crew
          </button>
          <button
            onClick={() => setActiveTab('versions')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'versions'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Revision Audit Trail ({route.versions.length})
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: STOPS SEQUENCE */}
          {activeTab === 'stops' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Route Waypoint & Stop Sequence
                  </h4>
                  <p className="text-xs text-slate-500">
                    Arranged in departure order. Estimated minutes indicate travel time from start.
                  </p>
                </div>
                {!isAddingStop && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-8"
                    onClick={() => setIsAddingStop(true)}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Waypoint
                  </Button>
                )}
              </div>

              {/* Add Stop Form */}
              {isAddingStop && (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-3">
                  <h5 className="text-xs font-bold text-emerald-900">
                    Add Existing Stop to Sequence
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 mb-1">Select Stop</label>
                      <select
                        value={selectedStopIdToAdd}
                        onChange={(e) => setSelectedStopIdToAdd(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="">-- Choose Stop --</option>
                        {allStops
                          .filter((st) => !route.stops.some((rs) => rs.stopId === st.id))
                          .map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.stopCode} - {st.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">
                        Est. Minutes from Start
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={estimatedMinutesToAdd}
                        onChange={(e) => setEstimatedMinutesToAdd(Number(e.target.value))}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs h-8"
                      onClick={() => setIsAddingStop(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      className="text-xs h-8"
                      onClick={handleAddStop}
                      disabled={!selectedStopIdToAdd}
                    >
                      Confirm Stop
                    </Button>
                  </div>
                </div>
              )}

              {/* Timeline Sequence */}
              <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
                {route.stops.map((stop, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === route.stops.length - 1;

                  return (
                    <div
                      key={stop.stopId}
                      className="relative p-3 rounded-xl border border-slate-200 bg-white shadow-xs hover:border-slate-300 transition-colors"
                    >
                      {/* Timeline Node Icon */}
                      <div
                        className={`absolute -left-6 top-4 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold text-white shadow-xs ${
                          isFirst
                            ? 'bg-emerald-600'
                            : isLast
                            ? 'bg-blue-600'
                            : 'bg-slate-500'
                        }`}
                      >
                        {stop.sequenceOrder}
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {stop.stopCode}
                            </span>
                            <span className="text-xs font-bold text-slate-900">
                              {stop.stopName}
                            </span>
                            {isFirst && (
                              <Badge variant="emerald" size="sm">
                                Start / Depot
                              </Badge>
                            )}
                            {isLast && (
                              <Badge variant="blue" size="sm">
                                Terminal / Campus
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">{stop.address}</p>

                          <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-600">
                            <span className="flex items-center gap-1 font-medium">
                              <Clock className="w-3 h-3 text-slate-400" /> +
                              {stop.estimatedMinutesFromStart} mins
                            </span>
                            {stop.morningPickupTime && (
                              <span className="text-blue-600 font-medium">
                                Morning: {stop.morningPickupTime}
                              </span>
                            )}
                            {stop.afternoonDropoffTime && (
                              <span className="text-amber-600 font-medium">
                                Drop-off: {stop.afternoonDropoffTime}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Reorder and Delete actions */}
                        <div className="flex items-center gap-1">
                          <button
                            disabled={isFirst}
                            onClick={() => handleMoveStop(idx, 'up')}
                            className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                            title="Move Up"
                          >
                            ▲
                          </button>
                          <button
                            disabled={isLast}
                            onClick={() => handleMoveStop(idx, 'down')}
                            className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                            title="Move Down"
                          >
                            ▼
                          </button>
                          <button
                            onClick={() => handleRemoveStop(stop.stopId)}
                            className="p-1 rounded hover:bg-rose-50 text-rose-600"
                            title="Remove Stop"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: ASSIGNMENTS & CAPACITY */}
          {activeTab === 'assignments' && (
            <div className="space-y-4 text-xs">
              {/* Assigned Vehicle */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bus className="w-4 h-4 text-slate-700" />
                    <span className="font-bold text-slate-800 text-sm">
                      Default Assigned Fleet Vehicle
                    </span>
                  </div>
                  {assignedVehicle && (
                    <Badge variant="emerald">{assignedVehicle.status}</Badge>
                  )}
                </div>

                {assignedVehicle ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Fleet Number</span>
                      <span className="font-bold text-slate-900">{assignedVehicle.fleetNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Registration</span>
                      <span className="font-bold text-slate-900">{assignedVehicle.registrationNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Operational Cap.</span>
                      <span className="font-bold text-emerald-600">
                        {assignedVehicle.operationalCapacity} seats
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Model / Year</span>
                      <span className="font-bold text-slate-900">
                        {assignedVehicle.make} ({assignedVehicle.year})
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 rounded-lg text-amber-800 border border-amber-200">
                    No default vehicle assigned. Assign a verified vehicle before activating trips.
                  </div>
                )}
              </div>

              {/* Assigned Driver */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-700" />
                    <span className="font-bold text-slate-800 text-sm">
                      Default Primary Driver
                    </span>
                  </div>
                  {assignedDriver && (
                    <Badge
                      variant={
                        assignedDriver.eligibilityStatus === 'ELIGIBLE' ? 'emerald' : 'amber'
                      }
                    >
                      {assignedDriver.eligibilityStatus}
                    </Badge>
                  )}
                </div>

                {assignedDriver ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Driver Name</span>
                      <span className="font-bold text-slate-900">{assignedDriver.fullName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Driver Code</span>
                      <span className="font-bold text-slate-900">{assignedDriver.driverCode}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">License Category</span>
                      <span className="font-bold text-slate-900 uppercase">
                        {assignedDriver.licenseCategory.replace('_', ' ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Contact Phone</span>
                      <span className="font-bold text-slate-900">{assignedDriver.phone}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 rounded-lg text-amber-800 border border-amber-200">
                    No primary driver assigned. Assign a verified driver before activating trips.
                  </div>
                )}
              </div>

              {/* Assigned Bus Attendant */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-slate-700" />
                    <span className="font-bold text-slate-800 text-sm">
                      Default Bus Attendant (Student Safety)
                    </span>
                  </div>
                </div>

                {assignedAttendant ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Attendant Name</span>
                      <span className="font-bold text-slate-900">{assignedAttendant.fullName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Safety Trained</span>
                      <span className="font-bold text-emerald-600">✓ First Aid & Safety</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Contact Phone</span>
                      <span className="font-bold text-slate-900">{assignedAttendant.phone}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg text-slate-600 border border-slate-200">
                    No attendant assigned. Optional for high school; mandatory for primary students.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: REVISION AUDIT TRAIL */}
          {activeTab === 'versions' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Route Version History & Audit Trail
                </h4>
                <p className="text-xs text-slate-500">
                  Every waypoint edit or operational reschedule is recorded as an immutable revision.
                </p>
              </div>

              <div className="space-y-3">
                {route.versions.map((ver) => (
                  <div
                    key={ver.version}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          Version {ver.version}
                        </span>
                        {ver.version === route.currentVersion && (
                          <Badge variant="emerald" size="sm">
                            Active Version
                          </Badge>
                        )}
                      </div>
                      <span className="text-slate-500 text-[11px]">
                        Effective From: {ver.effectiveFrom}
                      </span>
                    </div>
                    <p className="text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {ver.changeSummary}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>Changed by: {ver.changedByName}</span>
                      <span>Stops included: {ver.stops.length}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Status:</span>
            <span className="font-bold text-xs text-slate-900 uppercase">
              {route.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {route.status === 'DRAFT' && (
              <Button
                variant="primary"
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                onClick={onActivate}
                disabled={!readiness.isReady}
              >
                Activate Route
              </Button>
            )}
            {route.status === 'ACTIVE' && (
              <Button
                variant="outline"
                size="sm"
                className="border-amber-300 text-amber-800 text-xs"
                onClick={onSuspend}
              >
                Suspend Route
              </Button>
            )}
            <Button variant="outline" size="sm" className="text-xs" onClick={onClose}>
              Close Drawer
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

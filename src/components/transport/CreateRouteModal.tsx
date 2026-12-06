import React, { useState } from 'react';
import {
  Route as RouteIcon,
  X,
  Plus,
  Trash2,
  Clock,
  MapPin,
  Bus,
  User,
} from 'lucide-react';
import {
  TransportStop,
  TransportVehicle,
  TransportDriverProfile,
  TransportAttendantProfile,
  RouteDirection,
  OperatingDay,
} from '../../types/transport';
import { Button } from '../ui/Button';

interface CreateRouteModalProps {
  allStops: TransportStop[];
  vehicles: TransportVehicle[];
  drivers: TransportDriverProfile[];
  attendants: TransportAttendantProfile[];
  routePrefix: string;
  nextRouteNumber: number;
  onClose: () => void;
  onSubmit: (data: {
    routeCode: string;
    routeName: string;
    description?: string;
    direction: RouteDirection;
    operatingDays: OperatingDay[];
    stops: {
      stopId: string;
      estimatedMinutesFromStart: number;
      morningPickupTime?: string;
      afternoonDropoffTime?: string;
    }[];
    defaultVehicleId?: string;
    defaultDriverId?: string;
    defaultAttendantId?: string;
  }) => void;
}

const ALL_DAYS: { id: OperatingDay; label: string }[] = [
  { id: 'monday', label: 'Mon' },
  { id: 'tuesday', label: 'Tue' },
  { id: 'wednesday', label: 'Wed' },
  { id: 'thursday', label: 'Thu' },
  { id: 'friday', label: 'Fri' },
  { id: 'saturday', label: 'Sat' },
  { id: 'sunday', label: 'Sun' },
];

export const CreateRouteModal: React.FC<CreateRouteModalProps> = ({
  allStops,
  vehicles,
  drivers,
  attendants,
  routePrefix,
  nextRouteNumber,
  onClose,
  onSubmit,
}) => {
  const [routeCode, setRouteCode] = useState(
    `${routePrefix}${String(nextRouteNumber).padStart(3, '0')}`
  );
  const [routeName, setRouteName] = useState('');
  const [description, setDescription] = useState('');
  const [direction, setDirection] = useState<RouteDirection>('PICKUP');
  const [operatingDays, setOperatingDays] = useState<OperatingDay[]>([
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
  ]);
  const [defaultVehicleId, setDefaultVehicleId] = useState('');
  const [defaultDriverId, setDefaultDriverId] = useState('');
  const [defaultAttendantId, setDefaultAttendantId] = useState('');

  // Selected stop sequence
  const [selectedStops, setSelectedStops] = useState<
    {
      stopId: string;
      estimatedMinutesFromStart: number;
      morningPickupTime?: string;
      afternoonDropoffTime?: string;
    }[]
  >([]);
  const [stopToAdd, setStopToAdd] = useState('');
  const [minutesToAdd, setMinutesToAdd] = useState(10);

  const toggleDay = (day: OperatingDay) => {
    setOperatingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleAddStopToSequence = () => {
    if (!stopToAdd) return;
    const exists = selectedStops.some((s) => s.stopId === stopToAdd);
    if (exists) return;

    setSelectedStops((prev) => [
      ...prev,
      {
        stopId: stopToAdd,
        estimatedMinutesFromStart: minutesToAdd,
      },
    ]);
    setStopToAdd('');
    setMinutesToAdd((prev) => prev + 12);
  };

  const handleRemoveStopFromSequence = (index: number) => {
    setSelectedStops((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeCode.trim() || !routeName.trim()) return;

    onSubmit({
      routeCode: routeCode.trim().toUpperCase(),
      routeName: routeName.trim(),
      description: description.trim() || undefined,
      direction,
      operatingDays,
      stops: selectedStops,
      defaultVehicleId: defaultVehicleId || undefined,
      defaultDriverId: defaultDriverId || undefined,
      defaultAttendantId: defaultAttendantId || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <RouteIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Create New Transport Route
              </h2>
              <p className="text-xs text-slate-500">
                Establish canonical bus route, sequence stops, and assign default vehicle & driver.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Code & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Route Code *</label>
              <input
                type="text"
                required
                value={routeCode}
                onChange={(e) => setRouteCode(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-semibold mb-1">Route Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. North Valley & Oakwood Loop"
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Description / Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Servicing residential subdivisions, primary school pickup run."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg"
            />
          </div>

          {/* Direction & Days */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Run Direction</label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as RouteDirection)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="PICKUP">Morning Pickup Run</option>
                <option value="DROPOFF">Afternoon Drop-off Run</option>
                <option value="ROUND_TRIP">Two-way Round Trip</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Operating Days</label>
              <div className="flex flex-wrap gap-1 pt-1">
                {ALL_DAYS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDay(d.id)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                      operatingDays.includes(d.id)
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Stop Waypoint Sequence Builder */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                Stops Sequence ({selectedStops.length} added)
              </span>
            </div>

            {/* Stop add row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <select
                  value={stopToAdd}
                  onChange={(e) => setStopToAdd(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="">-- Choose Stop to Append --</option>
                  {allStops
                    .filter((st) => !selectedStops.some((ss) => ss.stopId === st.id))
                    .map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.stopCode} - {st.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Minutes"
                  value={minutesToAdd}
                  onChange={(e) => setMinutesToAdd(Number(e.target.value))}
                  className="w-20 p-2 border border-slate-200 rounded-lg bg-white"
                  title="Est. minutes from start"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  className="text-xs h-8 flex-1"
                  onClick={handleAddStopToSequence}
                  disabled={!stopToAdd}
                >
                  <Plus className="w-3 h-3 mr-1" /> Add Stop
                </Button>
              </div>
            </div>

            {/* Ordered stops list */}
            {selectedStops.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {selectedStops.map((ss, idx) => {
                  const stopDef = allStops.find((s) => s.id === ss.stopId);
                  return (
                    <div
                      key={ss.stopId}
                      className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[10px]">
                          {idx + 1}
                        </span>
                        <span className="font-mono font-bold text-slate-800">
                          {stopDef?.stopCode}
                        </span>
                        <span className="text-slate-900">{stopDef?.name}</span>
                        <span className="text-slate-400 text-[11px]">
                          (+{ss.estimatedMinutesFromStart}m)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveStopFromSequence(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Default Vehicle & Crew Assignments */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Default Fleet Vehicle
              </label>
              <select
                value={defaultVehicleId}
                onChange={(e) => setDefaultVehicleId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="">-- None (Assign Later) --</option>
                {vehicles
                  .filter((v) => v.status === 'AVAILABLE' || v.status === 'IN_SERVICE')
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.fleetNumber} ({v.operationalCapacity} seats)
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Primary Driver</label>
              <select
                value={defaultDriverId}
                onChange={(e) => setDefaultDriverId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="">-- None (Assign Later) --</option>
                {drivers
                  .filter((d) => d.status === 'ACTIVE')
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} ({d.driverCode})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Bus Attendant</label>
              <select
                value={defaultAttendantId}
                onChange={(e) => setDefaultAttendantId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="">-- None --</option>
                {attendants
                  .filter((a) => a.status === 'ACTIVE')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.fullName} ({a.attendantCode})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!routeCode || !routeName}
            >
              Create Draft Route
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

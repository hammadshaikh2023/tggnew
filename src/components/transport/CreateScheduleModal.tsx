import React, { useState } from 'react';
import { Clock, X, Bus, User, Route } from 'lucide-react';
import {
  TransportRoute,
  TransportVehicle,
  TransportDriverProfile,
  TransportAttendantProfile,
  OperatingDay,
} from '../../types/transport';
import { Button } from '../ui/Button';

interface CreateScheduleModalProps {
  routes: TransportRoute[];
  vehicles: TransportVehicle[];
  drivers: TransportDriverProfile[];
  attendants: TransportAttendantProfile[];
  onClose: () => void;
  onSubmit: (data: {
    routeId: string;
    scheduleName: string;
    runType: 'morning_pickup' | 'afternoon_dropoff' | 'midday_kindergarten' | 'extracurricular_shuttle';
    operatingDays: OperatingDay[];
    departureTime: string;
    estimatedArrivalTime: string;
    vehicleId: string;
    driverId: string;
    attendantId?: string;
    effectiveFrom: string;
  }) => void;
}

const ALL_DAYS: { id: OperatingDay; label: string }[] = [
  { id: 'monday', label: 'Mon' },
  { id: 'tuesday', label: 'Tue' },
  { id: 'wednesday', label: 'Wed' },
  { id: 'thursday', label: 'Thu' },
  { id: 'friday', label: 'Fri' },
  { id: 'saturday', label: 'Sat' },
];

export const CreateScheduleModal: React.FC<CreateScheduleModalProps> = ({
  routes,
  vehicles,
  drivers,
  attendants,
  onClose,
  onSubmit,
}) => {
  const [routeId, setRouteId] = useState(routes[0]?.id || '');
  const [scheduleName, setScheduleName] = useState('Standard Morning Pickup Run');
  const [runType, setRunType] = useState<
    'morning_pickup' | 'afternoon_dropoff' | 'midday_kindergarten' | 'extracurricular_shuttle'
  >('morning_pickup');
  const [operatingDays, setOperatingDays] = useState<OperatingDay[]>([
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
  ]);
  const [departureTime, setDepartureTime] = useState('06:45');
  const [estimatedArrivalTime, setEstimatedArrivalTime] = useState('07:45');
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id || '');
  const [driverId, setDriverId] = useState(drivers[0]?.id || '');
  const [attendantId, setAttendantId] = useState(attendants[0]?.id || '');
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().split('T')[0]);

  const toggleDay = (day: OperatingDay) => {
    setOperatingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleRouteChange = (newRouteId: string) => {
    setRouteId(newRouteId);
    const selected = routes.find((r) => r.id === newRouteId);
    if (selected) {
      setScheduleName(`${selected.routeName} - ${runType === 'morning_pickup' ? 'Morning' : 'Afternoon'}`);
      if (selected.defaultVehicleId) setVehicleId(selected.defaultVehicleId);
      if (selected.defaultDriverId) setDriverId(selected.defaultDriverId);
      if (selected.defaultAttendantId) setAttendantId(selected.defaultAttendantId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeId || !vehicleId || !driverId) return;

    onSubmit({
      routeId,
      scheduleName: scheduleName.trim(),
      runType,
      operatingDays,
      departureTime,
      estimatedArrivalTime,
      vehicleId,
      driverId,
      attendantId: attendantId || undefined,
      effectiveFrom,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Create Route Run Schedule
              </h2>
              <p className="text-xs text-slate-500">
                Timetable departure and arrival for a designated route, vehicle, and crew.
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
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Target Route *</label>
            <select
              value={routeId}
              onChange={(e) => handleRouteChange(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg bg-white font-medium"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.routeCode} - {r.routeName} ({r.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Schedule Name *</label>
              <input
                type="text"
                required
                value={scheduleName}
                onChange={(e) => setScheduleName(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Run Type</label>
              <select
                value={runType}
                onChange={(e) => setRunType(e.target.value as any)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="morning_pickup">Morning Pickup Run</option>
                <option value="afternoon_dropoff">Afternoon Dismissal Run</option>
                <option value="midday_kindergarten">Midday Kindergarten Run</option>
                <option value="extracurricular_shuttle">Extracurricular Shuttle</option>
              </select>
            </div>
          </div>

          {/* Operating Days */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">Operating Days</label>
            <div className="flex flex-wrap gap-1">
              {ALL_DAYS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDay(d.id)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer transition-colors ${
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

          {/* Timing */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
            <div>
              <label className="block text-slate-600 mb-1">Departure Time *</label>
              <input
                type="time"
                required
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Est. Arrival Time *</label>
              <input
                type="time"
                required
                value={estimatedArrivalTime}
                onChange={(e) => setEstimatedArrivalTime(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">Effective From Date</label>
              <input
                type="date"
                required
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>
          </div>

          {/* Fleet Vehicle & Crew */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Assigned Vehicle *
              </label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.fleetNumber} ({v.operationalCapacity} seats)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Assigned Driver *
              </label>
              <select
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} ({d.driverCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Attendant</label>
              <select
                value={attendantId}
                onChange={(e) => setAttendantId(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
              >
                <option value="">-- None --</option>
                {attendants.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Schedule (Draft)
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

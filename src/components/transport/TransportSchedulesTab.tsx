import React, { useState } from 'react';
import {
  Clock,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Bus,
  User,
  Route,
  Play,
  Calendar,
} from 'lucide-react';
import {
  TransportRouteSchedule,
  TransportRoute,
  TransportVehicle,
  TransportDriverProfile,
} from '../../types/transport';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportSchedulesTabProps {
  schedules: TransportRouteSchedule[];
  routes: TransportRoute[];
  vehicles: TransportVehicle[];
  drivers: TransportDriverProfile[];
  onOpenCreateSchedule: () => void;
  onPublishSchedule: (scheduleId: string) => void;
}

export const TransportSchedulesTab: React.FC<TransportSchedulesTabProps> = ({
  schedules,
  routes,
  vehicles,
  drivers,
  onOpenCreateSchedule,
  onPublishSchedule,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const filteredSchedules = schedules.filter((s) => {
    if (typeFilter !== 'ALL' && s.runType !== typeFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = s.scheduleName.toLowerCase().includes(q);
      const matchCode = s.routeCode.toLowerCase().includes(q);
      const matchDriver = s.driverName.toLowerCase().includes(q);
      const matchFleet = s.fleetNumber.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchDriver && !matchFleet) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by schedule name, route, driver, or fleet..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter schedules by run type"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Run Types</option>
            <option value="morning_pickup">Morning Pickup Run</option>
            <option value="afternoon_dropoff">Afternoon Dismissal Run</option>
            <option value="midday_kindergarten">Midday Kindergarten Run</option>
            <option value="extracurricular_shuttle">Extracurricular / Activity</option>
          </select>
        </div>

        <Button variant="primary" size="sm" onClick={onOpenCreateSchedule} className="h-9">
          <Plus className="w-4 h-4 mr-1.5" />
          Create Run Schedule
        </Button>
      </div>

      {/* Schedules List */}
      <div className="space-y-3">
        {filteredSchedules.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
            <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-slate-700">No Schedules Configured</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Create morning departure and afternoon drop-off timetables for your active routes.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 text-xs"
              onClick={onOpenCreateSchedule}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Configure Run Schedule
            </Button>
          </div>
        ) : (
          filteredSchedules.map((schedule) => (
            <Card
              key={schedule.id}
              className="border-slate-200 shadow-sm hover:border-slate-300 transition-colors bg-white overflow-hidden"
            >
              <CardContent className="p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Schedule Main Info */}
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                        {schedule.routeCode}
                      </span>
                      <Badge
                        variant={
                          schedule.runType === 'morning_pickup'
                            ? 'blue'
                            : schedule.runType === 'afternoon_dropoff'
                            ? 'amber'
                            : 'purple'
                        }
                      >
                        {schedule.runType.replace('_', ' ')}
                      </Badge>
                      <Badge variant={schedule.status === 'published' ? 'emerald' : 'neutral'}>
                        {schedule.status}
                      </Badge>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {schedule.scheduleName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Operating: {schedule.operatingDays.join(', ')} • Effective:{' '}
                      {schedule.effectiveFrom}
                    </p>
                  </div>

                  {/* Timing Matrix */}
                  <div className="flex items-center gap-6 border-y sm:border-y-0 sm:border-l sm:border-r border-slate-100 py-3 sm:py-0 sm:px-6 shrink-0">
                    <div className="text-center">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Departure
                      </span>
                      <span className="text-base font-bold font-mono text-slate-900">
                        {schedule.departureTime}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Est. Arrival
                      </span>
                      <span className="text-base font-bold font-mono text-slate-900">
                        {schedule.estimatedArrivalTime}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                        Duration
                      </span>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded mt-0.5 inline-block">
                        {schedule.estimatedDurationMinutes} mins
                      </span>
                    </div>
                  </div>

                  {/* Assigned Crew & Action */}
                  <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0 text-xs">
                    <div className="space-y-0.5 text-right">
                      <div className="flex items-center justify-end gap-1 font-semibold text-slate-800">
                        <Bus className="w-3.5 h-3.5 text-slate-400" />
                        <span>{schedule.fleetNumber}</span>
                      </div>
                      <div className="flex items-center justify-end gap-1 text-slate-500">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{schedule.driverName}</span>
                      </div>
                      {schedule.attendantName && (
                        <div className="text-[11px] text-purple-700">
                          Attendant: {schedule.attendantName}
                        </div>
                      )}
                    </div>

                    {schedule.status === 'draft' ? (
                      <Button
                        size="sm"
                        variant="primary"
                        className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 gap-1"
                        onClick={() => onPublishSchedule(schedule.id)}
                      >
                        <Play className="w-3.5 h-3.5" />
                        Publish
                      </Button>
                    ) : (
                      <Badge variant="emerald" size="sm" className="gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Live Run
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

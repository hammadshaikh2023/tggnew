import React, { useState } from 'react';
import {
  MapPin,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Route,
  Navigation,
  Edit2,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { TransportStop, TransportRoute } from '../../types/transport';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportStopsTabProps {
  stops: TransportStop[];
  routes: TransportRoute[];
  onOpenCreateStop: () => void;
  onEditStop: (stop: TransportStop) => void;
}

export const TransportStopsTab: React.FC<TransportStopsTabProps> = ({
  stops,
  routes,
  onOpenCreateStop,
  onEditStop,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredStops = stops.filter((s) => {
    if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = s.name.toLowerCase().includes(q);
      const matchCode = s.stopCode.toLowerCase().includes(q);
      const matchAddress = s.address.toLowerCase().includes(q);
      const matchLandmark = s.landmark?.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchAddress && !matchLandmark) return false;
    }
    return true;
  });

  const getRoutesUsingStop = (stopId: string) => {
    return routes.filter((r) => r.stops.some((rs) => rs.stopId === stopId));
  };

  return (
    <div className="space-y-5">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by stop name, code, landmark or address..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter stops by status"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Stops</option>
            <option value="ACTIVE">Active Only</option>
            <option value="SUSPENDED">Suspended Only</option>
          </select>
        </div>

        <Button variant="primary" size="sm" onClick={onOpenCreateStop} className="h-9">
          <Plus className="w-4 h-4 mr-1.5" />
          Create New Stop
        </Button>
      </div>

      {/* Grid of Stops */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStops.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-slate-200">
            <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-slate-700">No Stops Found</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Create official pickup and drop-off points for student boarding.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 text-xs"
              onClick={onOpenCreateStop}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Register Stop
            </Button>
          </div>
        ) : (
          filteredStops.map((stop) => {
            const callingRoutes = getRoutesUsingStop(stop.id);

            return (
              <Card
                key={stop.id}
                className="border-slate-200 shadow-sm hover:border-slate-300 transition-colors bg-white flex flex-col justify-between"
              >
                <CardContent className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    {/* Header: Code & Status */}
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                        {stop.stopCode}
                      </span>
                      <Badge
                        variant={stop.status === 'ACTIVE' ? 'emerald' : 'amber'}
                      >
                        {stop.status}
                      </Badge>
                    </div>

                    {/* Name & Address */}
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-1">
                        {stop.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                        {stop.address}
                      </p>
                    </div>

                    {/* Landmark & Coordinates */}
                    {stop.landmark && (
                      <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">Landmark: {stop.landmark}</span>
                      </div>
                    )}

                    {/* Coordinates & Capabilities */}
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <div className="flex items-center gap-1.5">
                        {stop.pickupEnabled && (
                          <span className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-medium">
                            Pickup
                          </span>
                        )}
                        {stop.dropoffEnabled && (
                          <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-medium">
                            Drop-off
                          </span>
                        )}
                      </div>
                      {stop.latitude && stop.longitude && (
                        <span className="text-slate-400 font-mono">
                          {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Footer: Associated Routes & Edit Button */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Route className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {callingRoutes.length > 0
                          ? `${callingRoutes.length} route(s) link here`
                          : 'Unassigned'}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-slate-600 hover:text-slate-900"
                      onClick={() => onEditStop(stop)}
                    >
                      <Edit2 className="w-3 h-3 mr-1" /> Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};

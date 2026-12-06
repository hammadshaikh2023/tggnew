import React, { useState } from 'react';
import {
  Route as RouteIcon,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Bus,
  User,
  ShieldCheck,
  ChevronRight,
  MoreVertical,
  Layers,
  MapPin,
  Eye,
  Play,
  Pause,
  XCircle,
  Archive,
} from 'lucide-react';
import {
  TransportRoute,
  RouteStatus,
  RouteDirection,
  RouteReadiness,
} from '../../types/transport';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportRoutesTabProps {
  routes: TransportRoute[];
  onOpenCreateRoute: () => void;
  onSelectRoute: (route: TransportRoute) => void;
  onValidateReadiness: (routeId: string) => RouteReadiness;
  onActivateRoute: (routeId: string) => void;
  onSuspendRoute: (routeId: string, reason: string) => void;
  onCloseRoute: (routeId: string, reason: string) => void;
  onArchiveRoute: (routeId: string) => void;
}

export const TransportRoutesTab: React.FC<TransportRoutesTabProps> = ({
  routes,
  onOpenCreateRoute,
  onSelectRoute,
  onValidateReadiness,
  onActivateRoute,
  onSuspendRoute,
  onCloseRoute,
  onArchiveRoute,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [directionFilter, setDirectionFilter] = useState<string>('ALL');
  const [selectedReadiness, setSelectedReadiness] = useState<RouteReadiness | null>(null);
  const [suspensionModal, setSuspensionModal] = useState<{
    open: boolean;
    routeId: string;
    routeCode: string;
  }>({ open: false, routeId: '', routeCode: '' });
  const [suspensionReason, setSuspensionReason] = useState('');

  // Filter routes
  const filteredRoutes = routes.filter((r) => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (directionFilter !== 'ALL' && r.direction !== directionFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = r.routeName.toLowerCase().includes(q);
      const matchCode = r.routeCode.toLowerCase().includes(q);
      const matchStop = r.stops.some((s) => s.stopName.toLowerCase().includes(q));
      if (!matchName && !matchCode && !matchStop) return false;
    }
    return true;
  });

  const getStatusBadge = (status: RouteStatus) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge variant="emerald">Active</Badge>;
      case 'DRAFT':
        return <Badge variant="neutral">Draft</Badge>;
      case 'SUSPENDED':
        return <Badge variant="rose">Suspended</Badge>;
      case 'CLOSED':
        return <Badge variant="amber">Closed</Badge>;
      case 'ARCHIVED':
        return <Badge variant="outline">Archived</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const getDirectionBadge = (direction: RouteDirection) => {
    switch (direction) {
      case 'PICKUP':
        return (
          <Badge variant="blue" className="text-xs">
            Morning Pickup
          </Badge>
        );
      case 'DROPOFF':
        return (
          <Badge variant="amber" className="text-xs">
            Afternoon Drop-off
          </Badge>
        );
      case 'ROUND_TRIP':
        return (
          <Badge variant="purple" className="text-xs">
            Round Trip (Two-way)
          </Badge>
        );
    }
  };

  const handleOpenSuspension = (routeId: string, routeCode: string) => {
    setSuspensionModal({ open: true, routeId, routeCode });
    setSuspensionReason('');
  };

  const handleConfirmSuspension = () => {
    if (!suspensionReason.trim()) return;
    onSuspendRoute(suspensionModal.routeId, suspensionReason.trim());
    setSuspensionModal({ open: false, routeId: '', routeCode: '' });
  };

  return (
    <div className="space-y-5">
      {/* Control bar: Search, Filters & Action Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search Input */}
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search route by code, name, or stop..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter routes by status"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="CLOSED">Closed</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          {/* Direction Filter */}
          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            aria-label="Filter routes by direction"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Directions</option>
            <option value="PICKUP">Pickup Run</option>
            <option value="DROPOFF">Drop-off Run</option>
            <option value="ROUND_TRIP">Round Trip</option>
          </select>
        </div>

        <Button variant="primary" size="sm" onClick={onOpenCreateRoute} className="h-9">
          <Plus className="w-4 h-4 mr-1.5" />
          Create Route
        </Button>
      </div>

      {/* Routes List Cards */}
      <div className="space-y-3">
        {filteredRoutes.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
            <RouteIcon className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-slate-700">No Routes Found</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No routes match your search filters or no routes have been created yet.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 text-xs"
              onClick={onOpenCreateRoute}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Create First Route
            </Button>
          </div>
        ) : (
          filteredRoutes.map((route) => {
            const readiness = onValidateReadiness(route.id);
            const totalEstimatedDuration =
              route.stops.length > 0
                ? route.stops[route.stops.length - 1].estimatedMinutesFromStart
                : 0;

            return (
              <Card
                key={route.id}
                className="border-slate-200 shadow-sm hover:border-slate-300 transition-colors bg-white overflow-hidden"
              >
                <CardContent className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Route Basic Info & Code */}
                    <div className="space-y-1.5 flex-1 min-w-[280px]">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                          {route.routeCode}
                        </span>
                        {getStatusBadge(route.status)}
                        {getDirectionBadge(route.direction)}
                        <span className="text-[11px] text-slate-400 font-medium">
                          v{route.currentVersion} ({route.versions.length} revisions)
                        </span>
                      </div>
                      <h3
                        className="text-base font-bold text-slate-900 hover:text-emerald-700 cursor-pointer transition-colors"
                        onClick={() => onSelectRoute(route)}
                      >
                        {route.routeName}
                      </h3>
                      {route.description && (
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {route.description}
                        </p>
                      )}
                      {route.suspensionReason && (
                        <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 px-2 py-1 rounded border border-rose-200 mt-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Suspension Reason: {route.suspensionReason}</span>
                        </div>
                      )}
                    </div>

                    {/* Operational Metrics: Stops, Duration, Operating Days */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-y sm:border-y-0 sm:border-l sm:border-r border-slate-100 py-3 sm:py-0 sm:px-5 shrink-0">
                      <div>
                        <span className="text-[11px] text-slate-400 block font-medium">
                          Sequence
                        </span>
                        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                          {route.stops.length} Stops
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-400 block font-medium">
                          Est. Duration
                        </span>
                        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          {totalEstimatedDuration} mins
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-400 block font-medium">
                          Operating Days
                        </span>
                        <span className="text-xs font-semibold text-slate-800 block mt-0.5">
                          {route.operatingDays.length === 5 ? 'Mon–Fri' : `${route.operatingDays.length} days`}
                        </span>
                      </div>
                    </div>

                    {/* Readiness Pill & Quick Actions */}
                    <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                      <button
                        onClick={() => setSelectedReadiness(readiness)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                          readiness.isReady
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {readiness.isReady ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Ready to Deploy</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            <span>{readiness.blockingIssues.length} issue(s)</span>
                          </>
                        )}
                      </button>

                      {/* Contextual Route Actions */}
                      <div className="flex items-center gap-1.5">
                        {route.status === 'DRAFT' && (
                          <Button
                            size="sm"
                            variant="primary"
                            className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 gap-1"
                            onClick={() => onActivateRoute(route.id)}
                            disabled={!readiness.isReady}
                          >
                            <Play className="w-3.5 h-3.5" />
                            Activate
                          </Button>
                        )}

                        {route.status === 'ACTIVE' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs border-amber-300 text-amber-800 hover:bg-amber-50 gap-1"
                            onClick={() => handleOpenSuspension(route.id, route.routeCode)}
                          >
                            <Pause className="w-3.5 h-3.5" />
                            Suspend
                          </Button>
                        )}

                        {route.status === 'SUSPENDED' && (
                          <Button
                            size="sm"
                            variant="primary"
                            className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 gap-1"
                            onClick={() => onActivateRoute(route.id)}
                            disabled={!readiness.isReady}
                          >
                            <Play className="w-3.5 h-3.5" />
                            Resume
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-xs text-slate-700 hover:bg-slate-100 gap-1"
                          onClick={() => onSelectRoute(route)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Readiness Report Modal */}
      {selectedReadiness && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    selectedReadiness.isReady
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Route Operational Readiness Report
                </h3>
              </div>
              <button
                onClick={() => setSelectedReadiness(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div
                className={`p-3 rounded-xl border ${
                  selectedReadiness.isReady
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="font-semibold text-sm">
                  {selectedReadiness.isReady
                    ? 'Route Meets All Deployment Standards'
                    : 'Pre-Deployment Checks Incomplete'}
                </div>
                <p className="mt-0.5 text-xs opacity-90">
                  {selectedReadiness.isReady
                    ? 'All stops, operating days, vehicle safety credentials, and driver certifications are valid.'
                    : 'Address the blocking issues listed below before initiating live student trips.'}
                </p>
              </div>

              {/* Checklist Breakdown */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-700 uppercase tracking-wider text-[10px]">
                  Safety & Operational Checklist
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Minimum 2 Stops:</span>
                    {selectedReadiness.checklist.hasStops ? (
                      <span className="text-emerald-600 font-bold">✓ ({selectedReadiness.checklist.stopsCount})</span>
                    ) : (
                      <span className="text-rose-600 font-bold">✗ Fail</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Operating Days Set:</span>
                    {selectedReadiness.checklist.hasOperatingDays ? (
                      <span className="text-emerald-600 font-bold">✓ Valid</span>
                    ) : (
                      <span className="text-rose-600 font-bold">✗ Missing</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Vehicle Assigned:</span>
                    {selectedReadiness.checklist.hasAssignedVehicle ? (
                      <span className="text-emerald-600 font-bold">✓ Assigned</span>
                    ) : (
                      <span className="text-amber-600 font-medium">None</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Vehicle Docs Valid:</span>
                    {selectedReadiness.checklist.vehicleDocumentsValid ? (
                      <span className="text-emerald-600 font-bold">✓ Valid</span>
                    ) : (
                      <span className="text-rose-600 font-bold">✗ Check Expiry</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Driver Assigned:</span>
                    {selectedReadiness.checklist.hasAssignedDriver ? (
                      <span className="text-emerald-600 font-bold">✓ Assigned</span>
                    ) : (
                      <span className="text-amber-600 font-medium">None</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-600">Driver Certified:</span>
                    {selectedReadiness.checklist.driverEligible ? (
                      <span className="text-emerald-600 font-bold">✓ Eligible</span>
                    ) : (
                      <span className="text-rose-600 font-bold">✗ Ineligible</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Blocking Issues */}
              {selectedReadiness.blockingIssues.length > 0 && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1">
                  <span className="font-semibold block">Blocking Issues:</span>
                  <ul className="list-disc list-inside space-y-0.5 text-xs text-rose-800">
                    {selectedReadiness.blockingIssues.map((issue, idx) => (
                      <li key={idx}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {selectedReadiness.warnings.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                  <span className="font-semibold block">Advisories:</span>
                  <ul className="list-disc list-inside space-y-0.5 text-xs text-amber-800">
                    {selectedReadiness.warnings.map((warning, idx) => (
                      <li key={idx}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedReadiness(null)}
              >
                Close Report
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Suspension Modal */}
      {suspensionModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Pause className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Suspend Route {suspensionModal.routeCode}
                </h3>
              </div>
              <button
                onClick={() => setSuspensionModal({ open: false, routeId: '', routeCode: '' })}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Suspended routes are excluded from regular automated trip generation. Specify the reason for suspension (e.g., road closures, fleet reallocation, or safety audit):
            </p>

            <textarea
              rows={3}
              value={suspensionReason}
              onChange={(e) => setSuspensionReason(e.target.value)}
              placeholder="e.g. Municipal road construction on Main St; route suspended until Oct 15."
              className="w-full text-xs p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSuspensionModal({ open: false, routeId: '', routeCode: '' })}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="bg-amber-600 hover:bg-amber-700"
                onClick={handleConfirmSuspension}
                disabled={!suspensionReason.trim()}
              >
                Confirm Suspension
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

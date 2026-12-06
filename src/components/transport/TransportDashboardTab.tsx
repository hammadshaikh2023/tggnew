import React from 'react';
import {
  Bus,
  Route,
  MapPin,
  Users,
  ShieldCheck,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  FileText,
  Wrench,
  GraduationCap,
} from 'lucide-react';
import { TransportDashboardMetrics, TransportConflict } from '../../types/transport';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportDashboardTabProps {
  metrics: TransportDashboardMetrics;
  conflicts: TransportConflict[];
  onNavigateTab: (tab: string) => void;
  onOpenCreateRoute: () => void;
  onOpenCreateVehicle: () => void;
}

export const TransportDashboardTab: React.FC<TransportDashboardTabProps> = ({
  metrics,
  conflicts,
  onNavigateTab,
  onOpenCreateRoute,
  onOpenCreateVehicle,
}) => {
  const unresolvedConflicts = conflicts.filter((c) => !c.resolved);
  const criticalConflicts = unresolvedConflicts.filter((c) => c.severity === 'ERROR');

  return (
    <div className="space-y-6">
      {/* Top Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Routes */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Active Routes
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-slate-900">
                    {metrics.activeRoutes}
                  </span>
                  <span className="text-xs text-slate-500">
                    of {metrics.totalRoutes} registered
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Route className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t border-slate-100">
              <span className="text-slate-500">Awaiting Activation:</span>
              <Badge variant={metrics.routesAwaitingActivationCount > 0 ? 'amber' : 'neutral'}>
                {metrics.routesAwaitingActivationCount} draft
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Fleet Deployment */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Fleet Deployment
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-slate-900">
                    {metrics.activeVehicles}
                  </span>
                  <span className="text-xs text-slate-500">
                    / {metrics.totalVehicles} in service
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Bus className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t border-slate-100">
              <span className="text-slate-500">Available Standby:</span>
              <span className="font-semibold text-slate-800">
                {metrics.availableVehicles} vehicles
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Operational Student Capacity */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Safe Seat Capacity
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-slate-900">
                    {metrics.totalOperationalCapacity}
                  </span>
                  <span className="text-xs text-emerald-600 font-medium">
                    Operational
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t border-slate-100">
              <span className="text-slate-500">Designated Stops:</span>
              <span className="font-semibold text-slate-800">
                {metrics.totalStops} pickup points
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Safety & Compliance Gate */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Conflict & Expiry Gate
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className={`text-2xl font-bold ${
                      criticalConflicts.length > 0
                        ? 'text-rose-600'
                        : unresolvedConflicts.length > 0
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {unresolvedConflicts.length}
                  </span>
                  <span className="text-xs text-slate-500">alerts detected</span>
                </div>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  unresolvedConflicts.length > 0
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs pt-3 border-t border-slate-100">
              <span className="text-slate-500">Expiring Docs (30d):</span>
              <span className="font-semibold text-amber-600">
                {metrics.expiringVehicleDocumentsCount + metrics.expiringDriverDocumentsCount}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Operational Highlights & Conflict Banner */}
      {unresolvedConflicts.length > 0 && (
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-amber-900">
                Operational Validation Alerts ({unresolvedConflicts.length})
              </h4>
              <p className="text-xs text-amber-800 mt-0.5">
                {unresolvedConflicts[0].title} — {unresolvedConflicts[0].suggestedResolution}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-amber-300 text-amber-900 bg-white hover:bg-amber-100 shrink-0"
            onClick={() => onNavigateTab('conflicts')}
          >
            Review Conflict Center
          </Button>
        </div>
      )}

      {/* Two Column Layout: Readiness & Fast Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Fleet & Personnel Status */}
        <div className="lg:col-span-2 space-y-6">
          {/* Operations Overview Card */}
          <Card className="border-slate-200 shadow-sm bg-white">
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base text-slate-900 font-bold">
                    Fleet & Crew Readiness Status
                  </CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Live operational availability across vehicles, drivers, and attendants
                  </p>
                </div>
                <Badge variant="emerald" className="gap-1">
                  <CheckCircle2 className="w-3 h-3" /> All Campuses Scoped
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {/* Fleet Status Row */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bus className="w-4 h-4 text-slate-700" />
                    <span className="text-sm font-semibold text-slate-800">
                      Vehicle Fleet Breakdown
                    </span>
                  </div>
                  <button
                    onClick={() => onNavigateTab('vehicles')}
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                  >
                    View fleet <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">In Service</span>
                    <span className="text-base font-bold text-emerald-600">
                      {metrics.activeVehicles}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Available</span>
                    <span className="text-base font-bold text-slate-700">
                      {metrics.availableVehicles}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Inspection Due</span>
                    <span className="text-base font-bold text-amber-600">
                      {metrics.vehiclesUnderInspection}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Maintenance</span>
                    <span className="text-base font-bold text-slate-600">
                      {metrics.vehiclesUnderMaintenance}
                    </span>
                  </div>
                </div>
              </div>

              {/* Personnel Status Row */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-700" />
                    <span className="text-sm font-semibold text-slate-800">
                      Drivers & Bus Attendants
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => onNavigateTab('drivers')}
                      className="text-xs font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                    >
                      Drivers <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onNavigateTab('attendants')}
                      className="text-xs font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                    >
                      Attendants <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Active Drivers</span>
                    <span className="text-base font-bold text-emerald-600">
                      {metrics.activeDrivers}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Standby Drivers</span>
                    <span className="text-base font-bold text-slate-700">
                      {metrics.availableDrivers}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Attendants</span>
                    <span className="text-base font-bold text-purple-600">
                      {metrics.activeAttendants}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Pending Eligibility</span>
                    <span className="text-base font-bold text-amber-600">
                      {metrics.ineligibleDrivers}
                    </span>
                  </div>
                </div>
              </div>

              {/* Student Transport Allocations Status Row */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-slate-700" />
                    <span className="text-sm font-semibold text-slate-800">
                      Student Transport Allocations & Rosters
                    </span>
                  </div>
                  <button
                    onClick={() => onNavigateTab('students')}
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                  >
                    Manage Allocations <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Total Students</span>
                    <span className="text-base font-bold text-slate-900">
                      {metrics.totalStudentsAllocated || 0}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Active Plans</span>
                    <span className="text-base font-bold text-emerald-600">
                      {metrics.activeStudentAllocations || 0}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Pending Requests</span>
                    <span className="text-base font-bold text-amber-600">
                      {metrics.pendingStudentRequests || 0}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <span className="text-slate-500 block">Capacity Warnings</span>
                    <span className={`text-base font-bold ${(metrics.capacityWarningRoutesCount || 0) > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                      {metrics.capacityWarningRoutesCount || 0}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Quick Actions & Policy Standards */}
        <div className="space-y-6">
          {/* Quick Setup Actions */}
          <Card className="border-slate-200 shadow-sm bg-white">
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm font-bold text-slate-900">
                Operational Dispatch Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5">
              <Button
                variant="primary"
                className="w-full justify-start text-xs font-medium h-9"
                onClick={onOpenCreateRoute}
              >
                <Route className="w-4 h-4 mr-2" />
                Create New Transport Route
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-xs font-medium h-9"
                onClick={() => onNavigateTab('students')}
              >
                <GraduationCap className="w-4 h-4 mr-2 text-slate-600" />
                Allocate Students to Transport
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-xs font-medium h-9"
                onClick={onOpenCreateVehicle}
              >
                <Bus className="w-4 h-4 mr-2 text-slate-600" />
                Register Vehicle in Fleet
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-xs font-medium h-9"
                onClick={() => onNavigateTab('stops')}
              >
                <MapPin className="w-4 h-4 mr-2 text-slate-600" />
                Manage Pickup/Drop Stops
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start text-xs font-medium h-9"
                onClick={() => onNavigateTab('schedules')}
              >
                <Clock className="w-4 h-4 mr-2 text-slate-600" />
                Configure Run Schedules
              </Button>
            </CardContent>
          </Card>

          {/* Standards & Configuration Card */}
          <Card className="border-slate-200 shadow-sm bg-white">
            <CardHeader className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Campus Transport Rules
                </CardTitle>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs text-emerald-700"
                  onClick={() => onNavigateTab('settings')}
                >
                  Edit
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Operating Days:</span>
                <span className="font-semibold text-slate-800">Monday – Friday</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Pickup Bell Buffer:</span>
                <span className="font-semibold text-slate-800">10 mins early</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Max Vehicle Age:</span>
                <span className="font-semibold text-slate-800">10 years</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Mandatory Inspection:</span>
                <span className="font-semibold text-slate-800">Every 90 days</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500">Bus Attendant Mandate:</span>
                <Badge variant="emerald" size="sm">
                  Required
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

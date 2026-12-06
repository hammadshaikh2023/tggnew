import React, { useState, useEffect } from 'react';
import {
  Bus,
  Route as RouteIcon,
  MapPin,
  User,
  Users,
  Clock,
  AlertTriangle,
  Settings,
  LayoutDashboard,
  ShieldCheck,
  GraduationCap,
  Receipt,
  Wrench,
  ShieldAlert,
  BarChart3,
} from 'lucide-react';
import { transportService } from '../../services/transport/transportService';
import {
  TransportRoute,
  TransportStop,
  TransportVehicle,
  TransportDriverProfile,
  TransportAttendantProfile,
  TransportRouteSchedule,
  TransportConflict,
  TransportSettings,
  TransportDashboardMetrics,
} from '../../types/transport';
import { useToast } from '../ui/Toast';

// Tabs
import { TransportDashboardTab } from './TransportDashboardTab';
import { TransportRoutesTab } from './TransportRoutesTab';
import { TransportStopsTab } from './TransportStopsTab';
import { TransportVehiclesTab } from './TransportVehiclesTab';
import { TransportDriversTab } from './TransportDriversTab';
import { TransportAttendantsTab } from './TransportAttendantsTab';
import { TransportSchedulesTab } from './TransportSchedulesTab';
import { TransportStudentAllocationsTab } from './TransportStudentAllocationsTab';
import { TransportConflictsTab } from './TransportConflictsTab';
import { TransportSettingsTab } from './TransportSettingsTab';
import { TransportDailyTripsTab } from './TransportDailyTripsTab';
import { TransportLiveOperationsTab } from './TransportLiveOperationsTab';
import { TransportBoardingDropoffTab } from './TransportBoardingDropoffTab';
import { TransportExceptionsTab } from './TransportExceptionsTab';
import { TransportReportsTab } from './TransportReportsTab';
import { TransportFeesTab } from './TransportFeesTab';
import { TransportMaintenanceTab } from './TransportMaintenanceTab';
import { TransportSafetyTab } from './TransportSafetyTab';
import { TransportAnalyticsTab } from './TransportAnalyticsTab';
import { DriverMobileTerminalModal } from './DriverMobileTerminalModal';
import { TransportTrip } from '../../types/transport';

// Modals & Drawers
import { RouteDetailsDrawer } from './RouteDetailsDrawer';
import { VehicleDetailsModal } from './VehicleDetailsModal';
import { CreateRouteModal } from './CreateRouteModal';
import { CreateVehicleModal } from './CreateVehicleModal';
import { CreateStopModal } from './CreateStopModal';
import { CreateDriverModal } from './CreateDriverModal';
import { CreateAttendantModal } from './CreateAttendantModal';
import { CreateScheduleModal } from './CreateScheduleModal';

export const TransportManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'trips'
    | 'live'
    | 'boarding'
    | 'exceptions'
    | 'reports'
    | 'fees'
    | 'maintenance'
    | 'safety'
    | 'analytics'
    | 'routes'
    | 'stops'
    | 'vehicles'
    | 'drivers'
    | 'attendants'
    | 'schedules'
    | 'students'
    | 'conflicts'
    | 'settings'
  >('dashboard');

  const [activeMobileTrip, setActiveMobileTrip] = useState<TransportTrip | null>(null);

  const { success, error: showError } = useToast();

  // Reactive Transport State (initialized synchronously so SSR & initial render never crash or return null)
  const [routes, setRoutes] = useState<TransportRoute[]>(() => transportService.getAllRoutes());
  const [stops, setStops] = useState<TransportStop[]>(() => transportService.getAllStops());
  const [vehicles, setVehicles] = useState<TransportVehicle[]>(() => transportService.getAllVehicles());
  const [drivers, setDrivers] = useState<TransportDriverProfile[]>(() => transportService.getAllDrivers());
  const [attendants, setAttendants] = useState<TransportAttendantProfile[]>(() => transportService.getAllAttendants());
  const [schedules, setSchedules] = useState<TransportRouteSchedule[]>(() => transportService.getAllSchedules());
  const [conflicts, setConflicts] = useState<TransportConflict[]>(() => transportService.runConflictScan());
  const [settings, setSettings] = useState<TransportSettings>(() => transportService.getSettings());
  const [metrics, setMetrics] = useState<TransportDashboardMetrics>(() => {
    const s = transportService.getSettings();
    return transportService.getDashboardMetrics(s.organizationId, s.campusId);
  });

  // Selected for Drawers / Modals
  const [selectedRoute, setSelectedRoute] = useState<TransportRoute | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<TransportVehicle | null>(null);
  const [editingStop, setEditingStop] = useState<TransportStop | null>(null);

  // Modal Visibility
  const [showCreateRoute, setShowCreateRoute] = useState(false);
  const [showCreateVehicle, setShowCreateVehicle] = useState(false);
  const [showCreateStop, setShowCreateStop] = useState(false);
  const [showCreateDriver, setShowCreateDriver] = useState(false);
  const [showCreateAttendant, setShowCreateAttendant] = useState(false);
  const [showCreateSchedule, setShowCreateSchedule] = useState(false);

  // Load Data
  const refreshData = () => {
    const nextSettings = transportService.getSettings();
    setRoutes(transportService.getAllRoutes());
    setStops(transportService.getAllStops());
    setVehicles(transportService.getAllVehicles());
    setDrivers(transportService.getAllDrivers());
    setAttendants(transportService.getAllAttendants());
    setSchedules(transportService.getAllSchedules());
    setConflicts(transportService.runConflictScan());
    setSettings(nextSettings);
    setMetrics(transportService.getDashboardMetrics(nextSettings.organizationId, nextSettings.campusId));
  };

  useEffect(() => {
    refreshData();
    const unsub = transportService.subscribe(refreshData);
    return unsub;
  }, []);

  // Update selectedRoute if routes change
  useEffect(() => {
    if (selectedRoute) {
      const updated = routes.find((r) => r.id === selectedRoute.id);
      if (updated) setSelectedRoute(updated);
    }
  }, [routes]);

  // Update selectedVehicle if vehicles change
  useEffect(() => {
    if (selectedVehicle) {
      const updated = vehicles.find((v) => v.id === selectedVehicle.id);
      if (updated) setSelectedVehicle(updated);
    }
  }, [vehicles]);

  const vehicleTypes = transportService.getVehicleTypes();
  const unresolvedConflicts = conflicts.filter((c) => !c.resolved);

  // Handlers
  const handleCreateRoute = (data: any) => {
    transportService.createRoute(data);
    setShowCreateRoute(false);
    refreshData();
    success('Route Created', 'Transport route has been added to draft fleet.');
  };

  const handleCreateVehicle = (data: any) => {
    transportService.createVehicle(data);
    setShowCreateVehicle(false);
    refreshData();
    success('Vehicle Registered', 'Fleet vehicle record created.');
  };

  const handleCreateStop = (data: any) => {
    if (editingStop) {
      transportService.updateStop(editingStop.id, data);
      setEditingStop(null);
      success('Stop Updated', 'Transport stop details updated.');
    } else {
      transportService.createStop(data);
      success('Stop Created', 'New transport pickup/drop-off stop added.');
    }
    setShowCreateStop(false);
    refreshData();
  };

  const handleCreateDriver = (data: any) => {
    transportService.createDriver(data);
    setShowCreateDriver(false);
    refreshData();
    success('Driver Added', 'Driver compliance profile registered.');
  };

  const handleCreateAttendant = (data: any) => {
    transportService.createAttendant(data);
    setShowCreateAttendant(false);
    refreshData();
    success('Attendant Added', 'Bus attendant assigned to roster.');
  };

  const handleCreateSchedule = (data: any) => {
    transportService.createSchedule(data);
    setShowCreateSchedule(false);
    refreshData();
    success('Schedule Created', 'Route run schedule created.');
  };

  const handleActivateRoute = (routeId: string) => {
    try {
      const result = transportService.activateRoute(routeId);
      if (!result.success) {
        showError('Activation Blocked', result.message);
        return;
      }
      refreshData();
      success('Route Activated', result.message);
    } catch (err: any) {
      showError('Activation Error', err?.message || 'Unable to activate route.');
    }
  };

  const handleSuspendRoute = (routeId: string, reason?: string) => {
    try {
      transportService.suspendRoute(routeId, reason || 'Operational suspension');
      refreshData();
      success('Route Suspended', 'Route has been paused from trip generation.');
    } catch (err: any) {
      showError('Suspension Error', err?.message || 'Unable to suspend route.');
    }
  };

  const handleCloseRoute = (routeId: string, reason: string) => {
    try {
      transportService.closeRoute(routeId, reason || 'Operational closure');
      refreshData();
      success('Route Closed', 'Route has been permanently closed.');
    } catch (err: any) {
      showError('Closure Error', err?.message || 'Unable to close route.');
    }
  };

  const handleArchiveRoute = (routeId: string) => {
    try {
      transportService.archiveRoute(routeId);
      refreshData();
      success('Route Archived', 'Route moved to archive.');
    } catch (err: any) {
      showError('Archive Error', err?.message || 'Unable to archive route.');
    }
  };

  const handleUpdateRouteStops = (routeId: string, updatedStops: TransportRoute['stops']) => {
    transportService.updateRouteStops(routeId, updatedStops, 'Modified route waypoint sequence');
    refreshData();
    success('Stops Updated', 'Route waypoint sequence saved.');
  };

  const handleUpdateVehicleStatus = (
    vehicleId: string,
    status: TransportVehicle['status']
  ) => {
    transportService.updateVehicleStatus(vehicleId, status);
    refreshData();
    success('Vehicle Status Updated', `Vehicle status changed to ${status}.`);
  };

  const handleAddVehicleDoc = (vehicleId: string, doc: any) => {
    transportService.addVehicleDocument(vehicleId, doc);
    refreshData();
    success('Document Added', 'Vehicle compliance document uploaded.');
  };

  const handleAddVehicleInsp = (vehicleId: string, insp: any) => {
    transportService.addVehicleInspection(vehicleId, insp);
    refreshData();
    success('Inspection Logged', 'Vehicle safety inspection recorded.');
  };

  const handleUpdateDriverEligibility = (
    driverId: string,
    checklist: TransportDriverProfile['eligibilityChecklist']
  ) => {
    transportService.updateDriverEligibility(driverId, checklist);
    refreshData();
    success('Eligibility Updated', 'Driver compliance checklist saved.');
  };

  const handlePublishSchedule = (scheduleId: string) => {
    transportService.publishSchedule(scheduleId);
    refreshData();
    success('Schedule Published', 'Run timetable is now active.');
  };

  const handleResolveConflict = (conflictId: string, notes: string) => {
    transportService.resolveConflict(conflictId, notes);
    refreshData();
    success('Conflict Resolved', 'Safety/ops conflict marked resolved.');
  };

  const handleSaveSettings = (updates: Partial<TransportSettings>) => {
    transportService.updateSettings(updates);
    refreshData();
    success('Settings Saved', 'Transport configuration updated.');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Module Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
              Phase 13A – 13C
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Enterprise Transport, Live Fleet Operations & GPS Tracking
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Transport & Fleet Operations Command
          </h1>
          <p className="text-xs text-slate-500 max-w-2xl mt-0.5">
            Operational backbone for student transit, waypoint route planning, certified fleet vehicles, driver safety compliance, live GPS tracking, and boarding attendance.
          </p>
        </div>

        {/* Global Conflict Quick Counter */}
        {unresolvedConflicts.length > 0 && (
          <button
            onClick={() => setActiveTab('conflicts')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>{unresolvedConflicts.length} Safety / Ops Conflict(s)</span>
          </button>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200 text-xs font-medium scrollbar-none">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'dashboard'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          Fleet Dashboard
        </button>

        {/* Phase 13C Live Operations Group */}
        <button
          onClick={() => setActiveTab('trips')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'trips'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Daily Trips
        </button>

        <button
          onClick={() => setActiveTab('live')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'live'
              ? 'bg-emerald-700 text-white font-bold shadow-xs'
              : 'text-emerald-700 hover:bg-emerald-50 font-bold'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          Live Operations
        </button>

        <button
          onClick={() => setActiveTab('boarding')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'boarding'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Boarding & Drop-Off
        </button>

        <button
          onClick={() => setActiveTab('exceptions')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'exceptions'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Incidents & SOS
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'reports'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Operations Reports
        </button>

        <div className="h-4 w-px bg-slate-300 mx-1 shrink-0" />

        {/* Phase 13D Finance & Fleet Maintenance Tabs */}
        <button
          onClick={() => setActiveTab('fees')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'fees'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          Transport Fees
        </button>

        <button
          onClick={() => setActiveTab('maintenance')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'maintenance'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Fleet Maintenance
        </button>

        <button
          onClick={() => setActiveTab('safety')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'safety'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          Safety & Holds
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Cost Intelligence
        </button>

        <div className="h-4 w-px bg-slate-300 mx-1 shrink-0" />

        {/* Phase 13A/13B Master Data Tabs */}
        <button
          onClick={() => setActiveTab('routes')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'routes'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <RouteIcon className="w-3.5 h-3.5" />
          Routes ({routes.length})
        </button>

        <button
          onClick={() => setActiveTab('stops')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'stops'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Stops ({stops.length})
        </button>

        <button
          onClick={() => setActiveTab('vehicles')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'vehicles'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Bus className="w-3.5 h-3.5" />
          Fleet ({vehicles.length})
        </button>

        <button
          onClick={() => setActiveTab('drivers')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'drivers'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Drivers ({drivers.length})
        </button>

        <button
          onClick={() => setActiveTab('attendants')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'attendants'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Attendants ({attendants.length})
        </button>

        <button
          onClick={() => setActiveTab('schedules')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'schedules'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Run Schedules ({schedules.length})
        </button>

        <button
          onClick={() => setActiveTab('students')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'students'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          Student Allocations
        </button>

        <button
          onClick={() => setActiveTab('conflicts')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'conflicts'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Conflicts
          {unresolvedConflicts.length > 0 && (
            <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px] font-bold">
              {unresolvedConflicts.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-slate-900 text-white font-bold shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          Config
        </button>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === 'dashboard' && (
          <TransportDashboardTab
            metrics={metrics}
            conflicts={conflicts}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
            onOpenCreateRoute={() => setShowCreateRoute(true)}
            onOpenCreateVehicle={() => setShowCreateVehicle(true)}
          />
        )}

        {/* Phase 13C Operations Panels */}
        {activeTab === 'trips' && (
          <TransportDailyTripsTab
            onSelectTrip={() => setActiveTab('live')}
            onOpenMobileTerminal={(t) => setActiveMobileTrip(t)}
          />
        )}

        {activeTab === 'live' && (
          <TransportLiveOperationsTab
            onSelectTrip={() => setActiveTab('boarding')}
            onOpenMobileTerminal={(t) => setActiveMobileTrip(t)}
          />
        )}

        {activeTab === 'boarding' && (
          <TransportBoardingDropoffTab
            onOpenMobileTerminal={(t) => setActiveMobileTrip(t)}
          />
        )}

        {activeTab === 'exceptions' && (
          <TransportExceptionsTab />
        )}

        {activeTab === 'reports' && (
          <TransportReportsTab />
        )}

        {/* Phase 13D Finance, Maintenance, Safety & Analytics Panels */}
        {activeTab === 'fees' && (
          <TransportFeesTab />
        )}

        {activeTab === 'maintenance' && (
          <TransportMaintenanceTab />
        )}

        {activeTab === 'safety' && (
          <TransportSafetyTab />
        )}

        {activeTab === 'analytics' && (
          <TransportAnalyticsTab />
        )}

        {activeTab === 'routes' && (
          <TransportRoutesTab
            routes={routes}
            onOpenCreateRoute={() => setShowCreateRoute(true)}
            onSelectRoute={(r) => setSelectedRoute(r)}
            onValidateReadiness={(id) => transportService.validateRouteReadiness(id)}
            onActivateRoute={handleActivateRoute}
            onSuspendRoute={handleSuspendRoute}
            onCloseRoute={handleCloseRoute}
            onArchiveRoute={handleArchiveRoute}
          />
        )}

        {activeTab === 'stops' && (
          <TransportStopsTab
            stops={stops}
            routes={routes}
            onOpenCreateStop={() => {
              setEditingStop(null);
              setShowCreateStop(true);
            }}
            onEditStop={(stop) => {
              setEditingStop(stop);
              setShowCreateStop(true);
            }}
          />
        )}

        {activeTab === 'vehicles' && (
          <TransportVehiclesTab
            vehicles={vehicles}
            vehicleTypes={vehicleTypes}
            onOpenCreateVehicle={() => setShowCreateVehicle(true)}
            onSelectVehicle={(v) => setSelectedVehicle(v)}
            onAddDocument={handleAddVehicleDoc}
            onAddInspection={handleAddVehicleInsp}
          />
        )}

        {activeTab === 'drivers' && (
          <TransportDriversTab
            drivers={drivers}
            onOpenCreateDriver={() => setShowCreateDriver(true)}
            onUpdateEligibility={handleUpdateDriverEligibility}
          />
        )}

        {activeTab === 'attendants' && (
          <TransportAttendantsTab
            attendants={attendants}
            routes={routes}
            onOpenCreateAttendant={() => setShowCreateAttendant(true)}
          />
        )}

        {activeTab === 'schedules' && (
          <TransportSchedulesTab
            schedules={schedules}
            routes={routes}
            vehicles={vehicles}
            drivers={drivers}
            onOpenCreateSchedule={() => setShowCreateSchedule(true)}
            onPublishSchedule={handlePublishSchedule}
          />
        )}

        {activeTab === 'students' && (
          <TransportStudentAllocationsTab />
        )}

        {activeTab === 'conflicts' && (
          <TransportConflictsTab
            conflicts={conflicts}
            onResolveConflict={handleResolveConflict}
            onRefreshScan={refreshData}
          />
        )}

        {activeTab === 'settings' && (
          <TransportSettingsTab settings={settings} onSaveSettings={handleSaveSettings} />
        )}
      </div>

      {/* Drawers & Modals */}
      {selectedRoute && (
        <RouteDetailsDrawer
          route={selectedRoute}
          allStops={stops}
          vehicles={vehicles}
          drivers={drivers}
          attendants={attendants}
          readiness={transportService.validateRouteReadiness(selectedRoute.id)}
          onClose={() => setSelectedRoute(null)}
          onUpdateStops={(updated) => handleUpdateRouteStops(selectedRoute.id, updated)}
          onActivate={() => {
            handleActivateRoute(selectedRoute.id);
            setSelectedRoute(null);
          }}
          onSuspend={() => {
            handleSuspendRoute(selectedRoute.id);
            setSelectedRoute(null);
          }}
        />
      )}

      {selectedVehicle && (
        <VehicleDetailsModal
          vehicle={selectedVehicle}
          onClose={() => setSelectedVehicle(null)}
          onAddDocument={(doc) => handleAddVehicleDoc(selectedVehicle.id, doc)}
          onAddInspection={(insp) => handleAddVehicleInsp(selectedVehicle.id, insp)}
          onUpdateStatus={(st) => handleUpdateVehicleStatus(selectedVehicle.id, st)}
        />
      )}

      {showCreateRoute && (
        <CreateRouteModal
          allStops={stops}
          vehicles={vehicles}
          drivers={drivers}
          attendants={attendants}
          routePrefix={settings.routeCodePrefix}
          nextRouteNumber={routes.length + 1}
          onClose={() => setShowCreateRoute(false)}
          onSubmit={handleCreateRoute}
        />
      )}

      {showCreateVehicle && (
        <CreateVehicleModal
          vehicleTypes={vehicleTypes}
          fleetPrefix={settings.vehicleFleetPrefix}
          nextVehicleNumber={vehicles.length + 1}
          onClose={() => setShowCreateVehicle(false)}
          onSubmit={handleCreateVehicle}
        />
      )}

      {showCreateStop && (
        <CreateStopModal
          initialStop={editingStop}
          stopPrefix={settings.stopCodePrefix}
          nextStopNumber={stops.length + 1}
          onClose={() => {
            setShowCreateStop(false);
            setEditingStop(null);
          }}
          onSubmit={handleCreateStop}
        />
      )}

      {showCreateDriver && (
        <CreateDriverModal
          driverPrefix={settings.driverCodePrefix}
          nextDriverNumber={drivers.length + 1}
          onClose={() => setShowCreateDriver(false)}
          onSubmit={handleCreateDriver}
        />
      )}

      {showCreateAttendant && (
        <CreateAttendantModal
          routes={routes}
          nextAttendantNumber={attendants.length + 1}
          onClose={() => setShowCreateAttendant(false)}
          onSubmit={handleCreateAttendant}
        />
      )}

      {showCreateSchedule && (
        <CreateScheduleModal
          routes={routes}
          vehicles={vehicles}
          drivers={drivers}
          attendants={attendants}
          onClose={() => setShowCreateSchedule(false)}
          onSubmit={handleCreateSchedule}
        />
      )}

      {/* Driver Mobile Terminal Modal */}
      {activeMobileTrip && (
        <DriverMobileTerminalModal
          trip={activeMobileTrip}
          onClose={() => setActiveMobileTrip(null)}
          onUpdate={refreshData}
        />
      )}
    </div>
  );
};

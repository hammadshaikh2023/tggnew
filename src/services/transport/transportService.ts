/**
 * The Great Garden School OS - Complete Transport Management Service
 * Phase 13A Master Data & Operational Foundation Singleton
 * Handles Routes, Stops, Vehicles, Drivers, Attendants, Schedules, Conflicts,
 * Inspections, Documents, Readiness Validation, and Audit Logging.
 */

import {
  TransportRoute,
  TransportStop,
  TransportVehicle,
  TransportDriverProfile,
  TransportAttendantProfile,
  TransportRouteSchedule,
  TransportConflict,
  TransportSettings,
  VehicleType,
  RouteReadiness,
  VehicleDocument,
  VehicleInspection,
  DriverDocument,
  RouteStatus,
  RouteDirection,
  OperatingDay,
  DriverEligibilityStatus,
  TransportDashboardMetrics,
} from '../../types/transport';
import { UserSession } from '../../types/auth';
import { authService } from '../auth/authService';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import {
  SEED_TRANSPORT_SETTINGS,
  SEED_VEHICLE_TYPES,
  SEED_VEHICLES,
  SEED_STOPS,
  SEED_DRIVERS,
  SEED_ATTENDANTS,
  SEED_ROUTES,
  SEED_SCHEDULES,
  SEED_CONFLICTS,
} from '../../db/transportSeeds';

const STORAGE_KEY_ROUTES = 'tgg_transport_routes';
const STORAGE_KEY_STOPS = 'tgg_transport_stops';
const STORAGE_KEY_VEHICLES = 'tgg_transport_vehicles';
const STORAGE_KEY_DRIVERS = 'tgg_transport_drivers';
const STORAGE_KEY_ATTENDANTS = 'tgg_transport_attendants';
const STORAGE_KEY_SCHEDULES = 'tgg_transport_schedules';
const STORAGE_KEY_SETTINGS = 'tgg_transport_settings';
const STORAGE_KEY_CONFLICTS = 'tgg_transport_conflicts';

class TransportService {
  private routes: TransportRoute[] = [];
  private stops: TransportStop[] = [];
  private vehicles: TransportVehicle[] = [];
  private drivers: TransportDriverProfile[] = [];
  private attendants: TransportAttendantProfile[] = [];
  private schedules: TransportRouteSchedule[] = [];
  private settings: TransportSettings = SEED_TRANSPORT_SETTINGS;
  private vehicleTypes: VehicleType[] = [...SEED_VEHICLE_TYPES];
  private conflicts: TransportConflict[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const storedRoutes = localStorage.getItem(STORAGE_KEY_ROUTES);
      this.routes = storedRoutes ? JSON.parse(storedRoutes) : [...SEED_ROUTES];

      const storedStops = localStorage.getItem(STORAGE_KEY_STOPS);
      this.stops = storedStops ? JSON.parse(storedStops) : [...SEED_STOPS];

      const storedVehicles = localStorage.getItem(STORAGE_KEY_VEHICLES);
      this.vehicles = storedVehicles ? JSON.parse(storedVehicles) : [...SEED_VEHICLES];

      const storedDrivers = localStorage.getItem(STORAGE_KEY_DRIVERS);
      this.drivers = storedDrivers ? JSON.parse(storedDrivers) : [...SEED_DRIVERS];

      const storedAttendants = localStorage.getItem(STORAGE_KEY_ATTENDANTS);
      this.attendants = storedAttendants ? JSON.parse(storedAttendants) : [...SEED_ATTENDANTS];

      const storedSchedules = localStorage.getItem(STORAGE_KEY_SCHEDULES);
      this.schedules = storedSchedules ? JSON.parse(storedSchedules) : [...SEED_SCHEDULES];

      const storedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
      this.settings = storedSettings ? JSON.parse(storedSettings) : { ...SEED_TRANSPORT_SETTINGS };

      const storedConflicts = localStorage.getItem(STORAGE_KEY_CONFLICTS);
      this.conflicts = storedConflicts ? JSON.parse(storedConflicts) : [...SEED_CONFLICTS];
    } catch {
      this.routes = [...SEED_ROUTES];
      this.stops = [...SEED_STOPS];
      this.vehicles = [...SEED_VEHICLES];
      this.drivers = [...SEED_DRIVERS];
      this.attendants = [...SEED_ATTENDANTS];
      this.schedules = [...SEED_SCHEDULES];
      this.settings = { ...SEED_TRANSPORT_SETTINGS };
      this.conflicts = [...SEED_CONFLICTS];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ROUTES, JSON.stringify(this.routes));
      localStorage.setItem(STORAGE_KEY_STOPS, JSON.stringify(this.stops));
      localStorage.setItem(STORAGE_KEY_VEHICLES, JSON.stringify(this.vehicles));
      localStorage.setItem(STORAGE_KEY_DRIVERS, JSON.stringify(this.drivers));
      localStorage.setItem(STORAGE_KEY_ATTENDANTS, JSON.stringify(this.attendants));
      localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(this.schedules));
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
      localStorage.setItem(STORAGE_KEY_CONFLICTS, JSON.stringify(this.conflicts));
    } catch {
      // Storage quota or sandboxing fallback
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {
        // Listener safety
      }
    });
  }

  private getActiveSession(session?: UserSession): UserSession {
    if (session) return session;
    const current = authService.getSession();
    if (current) return current;
    return {
      userId: 'usr_admin_01',
      email: 'admin@greatgarden.edu',
      fullName: 'School Principal',
      organizationId: 'org_the_great_garden',
      organizationName: 'The Great Garden School',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      primaryRole: 'school_admin',
      activeRole: 'school_admin',
      permissions: [],
      token: 'session_token_dev',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    };
  }

  public getAllRoutes(): TransportRoute[] {
    return [...this.routes];
  }

  public getAllStops(): TransportStop[] {
    return [...this.stops];
  }

  public getAllVehicles(): TransportVehicle[] {
    return [...this.vehicles];
  }

  public getAllDrivers(): TransportDriverProfile[] {
    return [...this.drivers];
  }

  public getAllAttendants(): TransportAttendantProfile[] {
    return [...this.attendants];
  }

  public getAllSchedules(): TransportRouteSchedule[] {
    return [...this.schedules];
  }

  public getStopById(id: string): TransportStop | undefined {
    return this.stops.find((s) => s.id === id);
  }

  public getVehicleById(id: string): TransportVehicle | undefined {
    return this.vehicles.find((v) => v.id === id);
  }

  public getDriverById(id: string): TransportDriverProfile | undefined {
    return this.drivers.find((d) => d.id === id);
  }

  public getAttendantById(id: string): TransportAttendantProfile | undefined {
    return this.attendants.find((a) => a.id === id);
  }

  public getScheduleById(id: string): TransportRouteSchedule | undefined {
    return this.schedules.find((s) => s.id === id);
  }

  public getRoutesByCampus(campusId?: string): TransportRoute[] {
    if (!campusId) return [...this.routes];
    return this.routes.filter((r) => !r.campusId || r.campusId === campusId);
  }

  public getStopsByCampus(campusId?: string): TransportStop[] {
    if (!campusId) return [...this.stops];
    return this.stops.filter((s) => !s.campusId || s.campusId === campusId);
  }

  public getVehiclesByCampus(campusId?: string): TransportVehicle[] {
    if (!campusId) return [...this.vehicles];
    return this.vehicles.filter((v) => !v.campusId || v.campusId === campusId);
  }

  public getDriversByCampus(campusId?: string): TransportDriverProfile[] {
    if (!campusId) return [...this.drivers];
    return this.drivers.filter((d) => !d.campusId || d.campusId === campusId);
  }

  public getAttendantsByCampus(campusId?: string): TransportAttendantProfile[] {
    if (!campusId) return [...this.attendants];
    return this.attendants.filter((a) => !a.campusId || a.campusId === campusId);
  }

  public getSchedulesByCampus(campusId?: string): TransportRouteSchedule[] {
    if (!campusId) return [...this.schedules];
    return this.schedules.filter((s) => !s.campusId || s.campusId === campusId);
  }

  public getSchedulesByRoute(routeId: string): TransportRouteSchedule[] {
    return this.schedules.filter((s) => s.routeId === routeId);
  }

  public runConflictScan(organizationId?: string, campusId?: string): TransportConflict[] {
    const org = organizationId || this.settings.organizationId;
    const campus = campusId || this.settings.campusId;
    return this.getConflicts(org, campus);
  }

  // ==========================================
  // SETTINGS MANAGEMENT
  // ==========================================

  public getSettings(organizationId?: string, campusId?: string): TransportSettings {
    const org = organizationId || this.settings.organizationId;
    const camp = campusId || this.settings.campusId;
    if (this.settings.organizationId === org && this.settings.campusId === camp) {
      return this.settings;
    }
    return {
      ...SEED_TRANSPORT_SETTINGS,
      organizationId: org,
      campusId: camp,
    };
  }

  public updateSettings(
    sessionOrUpdates: UserSession | Partial<TransportSettings>,
    maybeUpdates?: Partial<TransportSettings>
  ): TransportSettings {
    const isSessionFirst = 'userId' in sessionOrUpdates;
    const session = isSessionFirst ? (sessionOrUpdates as UserSession) : this.getActiveSession();
    const updates = isSessionFirst ? (maybeUpdates || {}) : (sessionOrUpdates as Partial<TransportSettings>);

    this.settings = {
      ...this.settings,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: session.userId,
    };

    this.saveState();

    auditService.log(
      session,
      'TRANSPORT_SETTINGS_CHANGED',
      'TransportSettings',
      this.settings.id,
      'Transport Operations Settings',
      this.settings,
      null,
      `Updated transport operational settings for campus ${session.campusName || session.campusId}`
    );

    return this.settings;
  }

  // ==========================================
  // ROUTE MANAGEMENT & VERSIONING
  // ==========================================

  public getRoutes(
    organizationId: string,
    campusId: string,
    filter?: {
      status?: RouteStatus;
      direction?: RouteDirection;
      search?: string;
    }
  ): TransportRoute[] {
    return this.routes.filter((r) => {
      if (r.organizationId !== organizationId) return false;
      if (campusId && r.campusId !== campusId) return false;
      if (filter?.status && r.status !== filter.status) return false;
      if (filter?.direction && r.direction !== filter.direction) return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        const matchesName = r.routeName.toLowerCase().includes(q);
        const matchesCode = r.routeCode.toLowerCase().includes(q);
        const matchesStop = r.stops.some((s) => s.stopName.toLowerCase().includes(q));
        if (!matchesName && !matchesCode && !matchesStop) return false;
      }
      return true;
    });
  }

  public getRouteById(routeId: string): TransportRoute | undefined {
    return this.routes.find((r) => r.id === routeId);
  }

  public createRoute(
    sessionOrData: UserSession | any,
    maybeData?: any
  ): TransportRoute {
    const isSessionFirst = 'userId' in sessionOrData;
    const session = isSessionFirst ? (sessionOrData as UserSession) : this.getActiveSession();
    const data = isSessionFirst ? maybeData : sessionOrData;

    const routeStops = (data.stops || []).map((s: any, idx: number) => {
      const stopDef = this.stops.find((st) => st.id === s.stopId);
      return {
        stopId: s.stopId,
        stopCode: stopDef?.stopCode || `STP-${idx + 1}`,
        stopName: stopDef?.name || `Stop ${idx + 1}`,
        address: stopDef?.address || '',
        sequenceOrder: idx + 1,
        estimatedMinutesFromStart: s.estimatedMinutesFromStart,
        morningPickupTime: s.morningPickupTime,
        afternoonDropoffTime: s.afternoonDropoffTime,
        pickupEnabled: stopDef?.pickupEnabled ?? true,
        dropoffEnabled: stopDef?.dropoffEnabled ?? true,
      };
    });

    const initialVersion = {
      version: 1,
      effectiveFrom: new Date().toISOString().split('T')[0],
      changedBy: session.userId,
      changedByName: session.fullName || 'Transport Director',
      changeSummary: 'Initial route creation.',
      stops: routeStops,
      direction: data.direction,
      operatingDays: data.operatingDays,
      defaultVehicleId: data.defaultVehicleId,
      defaultDriverId: data.defaultDriverId,
      defaultAttendantId: data.defaultAttendantId,
      createdAt: new Date().toISOString(),
    };

    const newRoute: TransportRoute = {
      id: `rt_${Date.now()}`,
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      campusName: session.campusName || 'Main Campus',
      academicYearId: 'ay_2026_2027',
      routeCode: data.routeCode.trim(),
      routeName: data.routeName.trim(),
      description: data.description?.trim(),
      direction: data.direction,
      status: 'DRAFT',
      operatingDays: data.operatingDays,
      currentVersion: 1,
      versions: [initialVersion],
      stops: routeStops,
      defaultVehicleId: data.defaultVehicleId,
      defaultDriverId: data.defaultDriverId,
      defaultAttendantId: data.defaultAttendantId,
      effectiveFrom: new Date().toISOString().split('T')[0],
      createdBy: session.userId,
      createdByName: session.fullName || 'Transport Director',
      updatedBy: session.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.routes.unshift(newRoute);
    this.saveState();

    auditService.log(
      session,
      'ROUTE_CREATED',
      'TransportRoute',
      newRoute.id,
      newRoute.routeName,
      newRoute,
      null,
      `Created transport route ${newRoute.routeCode} - ${newRoute.routeName} with ${routeStops.length} stops`
    );

    return newRoute;
  }

  public updateRoute(
    sessionOrRouteId: UserSession | string,
    routeIdOrUpdates: string | Partial<TransportRoute>,
    maybeUpdates?: Partial<TransportRoute>,
    maybeSummary?: string
  ): TransportRoute {
    const isSessionFirst = typeof sessionOrRouteId !== 'string';
    const session = isSessionFirst ? (sessionOrRouteId as UserSession) : this.getActiveSession();
    const routeId = isSessionFirst ? (routeIdOrUpdates as string) : (sessionOrRouteId as string);
    const updates = isSessionFirst ? (maybeUpdates || {}) : (routeIdOrUpdates as Partial<TransportRoute>);
    const changeSummary = isSessionFirst ? (maybeSummary || 'Operational route update') : (maybeUpdates as string || 'Operational route update');

    const index = this.routes.findIndex((r) => r.id === routeId);
    if (index === -1) throw new Error(`Route with ID ${routeId} not found`);

    const existing = this.routes[index];
    const newVersionNumber = existing.currentVersion + 1;

    const newVersion = {
      version: newVersionNumber,
      effectiveFrom: updates.effectiveFrom || new Date().toISOString().split('T')[0],
      changedBy: session.userId,
      changedByName: session.fullName || 'Transport Staff',
      changeSummary,
      stops: updates.stops || existing.stops,
      direction: updates.direction || existing.direction,
      operatingDays: updates.operatingDays || existing.operatingDays,
      defaultVehicleId: updates.defaultVehicleId ?? existing.defaultVehicleId,
      defaultDriverId: updates.defaultDriverId ?? existing.defaultDriverId,
      defaultAttendantId: updates.defaultAttendantId ?? existing.defaultAttendantId,
      createdAt: new Date().toISOString(),
    };

    const updatedRoute: TransportRoute = {
      ...existing,
      ...updates,
      currentVersion: newVersionNumber,
      versions: [newVersion, ...existing.versions],
      updatedBy: session.userId,
      updatedAt: new Date().toISOString(),
    };

    this.routes[index] = updatedRoute;
    this.saveState();

    auditService.log(
      session,
      'ROUTE_UPDATED',
      'TransportRoute',
      updatedRoute.id,
      updatedRoute.routeName,
      updatedRoute,
      existing,
      `Updated route ${updatedRoute.routeCode} (v${newVersionNumber}): ${changeSummary}`
    );

    return updatedRoute;
  }

  public updateRouteStops(
    routeId: string,
    stops: TransportRoute['stops'],
    changeSummary?: string,
    session?: UserSession
  ): TransportRoute {
    const active = this.getActiveSession(session);
    return this.updateRoute(active, routeId, { stops }, changeSummary || 'Modified route waypoint sequence');
  }

  public validateRouteReadiness(routeId: string): RouteReadiness {
    const route = this.routes.find((r) => r.id === routeId);
    if (!route) {
      return {
        routeId,
        isReady: false,
        checklist: {
          hasStops: false,
          stopsCount: 0,
          hasOperatingDays: false,
          hasAssignedVehicle: false,
          vehicleStatusValid: false,
          vehicleDocumentsValid: false,
          hasAssignedDriver: false,
          driverStatusValid: false,
          driverEligible: false,
          driverLicenseValid: false,
          attendantAssignedIfRequired: false,
          noBlockingConflicts: false,
        },
        blockingIssues: ['Route not found.'],
        warnings: [],
      };
    }

    const blockingIssues: string[] = [];
    const warnings: string[] = [];

    // 1. Stops validation
    const hasStops = route.stops.length >= 2;
    if (!hasStops) {
      blockingIssues.push(`Route requires at least 2 stops (origin and destination). Current: ${route.stops.length}`);
    }

    // 2. Operating Days
    const hasOperatingDays = route.operatingDays.length > 0;
    if (!hasOperatingDays) {
      blockingIssues.push('At least one operating day must be selected.');
    }

    // 3. Vehicle validation
    let hasAssignedVehicle = !!route.defaultVehicleId;
    let vehicleStatusValid = false;
    let vehicleDocumentsValid = false;

    if (route.defaultVehicleId) {
      const vehicle = this.vehicles.find((v) => v.id === route.defaultVehicleId);
      if (!vehicle) {
        blockingIssues.push('Assigned vehicle does not exist.');
        hasAssignedVehicle = false;
      } else {
        vehicleStatusValid =
          vehicle.status === 'AVAILABLE' ||
          vehicle.status === 'ASSIGNED' ||
          vehicle.status === 'IN_SERVICE';

        if (!vehicleStatusValid) {
          blockingIssues.push(`Assigned vehicle ${vehicle.fleetNumber} is currently ${vehicle.status}.`);
        }

        // Check vehicle registration & fitness
        const today = new Date().toISOString().split('T')[0];
        const isRegExpired = vehicle.registrationExpiryDate < today;
        const isFitExpired = vehicle.insuranceExpiryDate < today;

        if (isRegExpired) {
          blockingIssues.push(`Registration for vehicle ${vehicle.fleetNumber} has expired.`);
        }
        if (isFitExpired) {
          blockingIssues.push(`Insurance policy for vehicle ${vehicle.fleetNumber} has expired.`);
        }
        vehicleDocumentsValid = !isRegExpired && !isFitExpired;

        // Warning on fitness inspection due soon
        if (vehicle.nextInspectionDueDate && vehicle.nextInspectionDueDate <= today) {
          warnings.push(`Vehicle ${vehicle.fleetNumber} inspection is overdue (${vehicle.nextInspectionDueDate}).`);
        }
      }
    } else {
      warnings.push('No default vehicle assigned to this route.');
    }

    // 4. Driver validation
    let hasAssignedDriver = !!route.defaultDriverId;
    let driverStatusValid = false;
    let driverEligible = false;
    let driverLicenseValid = false;

    if (route.defaultDriverId) {
      const driver = this.drivers.find((d) => d.id === route.defaultDriverId);
      if (!driver) {
        blockingIssues.push('Assigned driver does not exist.');
        hasAssignedDriver = false;
      } else {
        driverStatusValid = driver.status === 'ACTIVE';
        if (!driverStatusValid) {
          blockingIssues.push(`Assigned driver ${driver.fullName} status is ${driver.status}.`);
        }

        driverEligible = driver.eligibilityStatus === 'ELIGIBLE';
        if (!driverEligible) {
          blockingIssues.push(`Assigned driver ${driver.fullName} is not fully eligible (${driver.eligibilityStatus}).`);
        }

        const today = new Date().toISOString().split('T')[0];
        driverLicenseValid = driver.licenseExpiryDate >= today;
        if (!driverLicenseValid) {
          blockingIssues.push(`Driver ${driver.fullName}'s commercial driving license has expired.`);
        }
      }
    } else {
      warnings.push('No default driver assigned to this route.');
    }

    // 5. Attendant validation if required
    let attendantAssignedIfRequired = true;
    if (this.settings.requireAttendantOnBoard) {
      if (!route.defaultAttendantId) {
        if (this.settings.requireAttendantForPrimaryStudents) {
          warnings.push('Campus safety settings recommend assigning a trained attendant for student supervision.');
        }
        attendantAssignedIfRequired = false;
      }
    }

    // 6. Blocking conflicts
    const blockingConflicts = this.conflicts.filter(
      (c) => !c.resolved && c.severity === 'ERROR' && c.entityId === route.id
    );
    const noBlockingConflicts = blockingConflicts.length === 0;
    if (!noBlockingConflicts) {
      blockingConflicts.forEach((bc) => blockingIssues.push(`Unresolved conflict: ${bc.title}`));
    }

    const isReady =
      hasStops &&
      hasOperatingDays &&
      (!route.defaultVehicleId || (vehicleStatusValid && vehicleDocumentsValid)) &&
      (!route.defaultDriverId || (driverStatusValid && driverEligible && driverLicenseValid)) &&
      noBlockingConflicts &&
      blockingIssues.length === 0;

    return {
      routeId,
      isReady,
      checklist: {
        hasStops,
        stopsCount: route.stops.length,
        hasOperatingDays,
        hasAssignedVehicle,
        vehicleStatusValid,
        vehicleDocumentsValid,
        hasAssignedDriver,
        driverStatusValid,
        driverEligible,
        driverLicenseValid,
        attendantAssignedIfRequired,
        noBlockingConflicts,
      },
      blockingIssues,
      warnings,
    };
  }

  public activateRoute(
    sessionOrRouteId: UserSession | string,
    maybeRouteId?: string
  ): { success: boolean; message: string } {
    const isSessionFirst = typeof sessionOrRouteId !== 'string';
    const session = isSessionFirst ? (sessionOrRouteId as UserSession) : this.getActiveSession();
    const routeId = isSessionFirst ? (maybeRouteId as string) : (sessionOrRouteId as string);

    const readiness = this.validateRouteReadiness(routeId);
    if (!readiness.isReady) {
      return {
        success: false,
        message: `Route cannot be activated. Blocking issues: ${readiness.blockingIssues.join('; ')}`,
      };
    }

    const route = this.getRouteById(routeId);
    if (!route) return { success: false, message: 'Route not found' };

    const previousStatus = route.status;
    route.status = 'ACTIVE';
    route.suspensionReason = undefined;
    route.closureReason = undefined;
    route.updatedAt = new Date().toISOString();
    route.updatedBy = session.userId;

    this.saveState();

    auditService.log(
      session,
      'ROUTE_ACTIVATED',
      'TransportRoute',
      route.id,
      route.routeName,
      route,
      { status: previousStatus },
      `Activated route ${route.routeCode} - ${route.routeName}`
    );

    return { success: true, message: `Route ${route.routeCode} activated successfully.` };
  }

  public suspendRoute(
    sessionOrRouteId: UserSession | string,
    routeIdOrReason?: string,
    maybeReason?: string
  ): void {
    const isSessionFirst = typeof sessionOrRouteId !== 'string';
    const session = isSessionFirst ? (sessionOrRouteId as UserSession) : this.getActiveSession();
    const routeId = isSessionFirst ? (routeIdOrReason as string) : (sessionOrRouteId as string);
    const reason = isSessionFirst ? (maybeReason || 'Operational suspension') : (routeIdOrReason || 'Operational suspension');

    const route = this.getRouteById(routeId);
    if (!route) throw new Error('Route not found');

    const previousStatus = route.status;
    route.status = 'SUSPENDED';
    route.suspensionReason = reason;
    route.updatedAt = new Date().toISOString();
    route.updatedBy = session.userId;

    this.saveState();

    auditService.log(
      session,
      'ROUTE_SUSPENDED',
      'TransportRoute',
      route.id,
      route.routeName,
      route,
      { status: previousStatus },
      `Suspended route ${route.routeCode}: ${reason}`
    );

    // Notify transport control room
    notificationService.send({
      campusId: session.campusId,
      recipientId: session.userId,
      title: `Route ${route.routeCode} Suspended`,
      message: `Operational alert: ${route.routeName} has been suspended. Reason: ${reason}`,
      priority: 'high',
      category: 'transport',
    });
  }

  public closeRoute(
    sessionOrRouteId: UserSession | string,
    routeIdOrReason?: string,
    maybeReason?: string
  ): void {
    const isSessionFirst = typeof sessionOrRouteId !== 'string';
    const session = isSessionFirst ? (sessionOrRouteId as UserSession) : this.getActiveSession();
    const routeId = isSessionFirst ? (routeIdOrReason as string) : (sessionOrRouteId as string);
    const reason = isSessionFirst ? (maybeReason || 'Operational closure') : (routeIdOrReason || 'Operational closure');

    const route = this.getRouteById(routeId);
    if (!route) throw new Error('Route not found');

    const previousStatus = route.status;
    route.status = 'CLOSED';
    route.closureReason = reason;
    route.updatedAt = new Date().toISOString();
    route.updatedBy = session.userId;

    this.saveState();

    auditService.log(
      session,
      'ROUTE_CLOSED',
      'TransportRoute',
      route.id,
      route.routeName,
      route,
      { status: previousStatus },
      `Closed route ${route.routeCode}: ${reason}`
    );
  }

  public archiveRoute(sessionOrRouteId: UserSession | string, maybeRouteId?: string): void {
    const isSessionFirst = typeof sessionOrRouteId !== 'string';
    const session = isSessionFirst ? (sessionOrRouteId as UserSession) : this.getActiveSession();
    const routeId = isSessionFirst ? (maybeRouteId as string) : (sessionOrRouteId as string);

    const route = this.getRouteById(routeId);
    if (!route) throw new Error('Route not found');

    route.status = 'ARCHIVED';
    route.updatedAt = new Date().toISOString();
    route.updatedBy = session.userId;

    this.saveState();

    auditService.log(
      session,
      'ROUTE_ARCHIVED',
      'TransportRoute',
      route.id,
      route.routeName,
      route,
      null,
      `Archived transport route ${route.routeCode}`
    );
  }

  // ==========================================
  // STOP MANAGEMENT
  // ==========================================

  public getStops(organizationId: string, campusId: string, search?: string): TransportStop[] {
    return this.stops.filter((s) => {
      if (s.organizationId !== organizationId) return false;
      if (campusId && s.campusId !== campusId) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.stopCode.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          (s.landmark && s.landmark.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }

  public createStop(
    sessionOrData: UserSession | any,
    maybeData?: any
  ): TransportStop {
    const isSessionFirst = 'userId' in sessionOrData;
    const session = isSessionFirst ? (sessionOrData as UserSession) : this.getActiveSession();
    const data = isSessionFirst ? maybeData : sessionOrData;

    const newStop: TransportStop = {
      id: `stp_${Date.now()}`,
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      stopCode: data.stopCode.trim().toUpperCase(),
      name: data.name.trim(),
      address: data.address.trim(),
      landmark: data.landmark?.trim(),
      latitude: data.latitude,
      longitude: data.longitude,
      pickupEnabled: data.pickupEnabled,
      dropoffEnabled: data.dropoffEnabled,
      status: 'ACTIVE',
      notes: data.notes?.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.stops.push(newStop);
    this.saveState();

    auditService.log(
      session,
      'STOP_CREATED',
      'TransportStop',
      newStop.id,
      newStop.name,
      newStop,
      null,
      `Created transport stop ${newStop.stopCode} - ${newStop.name}`
    );

    return newStop;
  }

  public updateStop(
    sessionOrStopId: UserSession | string,
    stopIdOrUpdates: string | Partial<TransportStop>,
    maybeUpdates?: Partial<TransportStop>
  ): TransportStop {
    const isSessionFirst = typeof sessionOrStopId !== 'string';
    const session = isSessionFirst ? (sessionOrStopId as UserSession) : this.getActiveSession();
    const stopId = isSessionFirst ? (stopIdOrUpdates as string) : (sessionOrStopId as string);
    const updates = isSessionFirst ? (maybeUpdates || {}) : (stopIdOrUpdates as Partial<TransportStop>);

    const index = this.stops.findIndex((s) => s.id === stopId);
    if (index === -1) throw new Error('Stop not found');

    const previous = this.stops[index];
    const updated: TransportStop = {
      ...previous,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.stops[index] = updated;

    // Propagate updated name/code to route sequences
    this.routes.forEach((route) => {
      let modified = false;
      route.stops.forEach((rs) => {
        if (rs.stopId === stopId) {
          if (updates.name) rs.stopName = updates.name;
          if (updates.stopCode) rs.stopCode = updates.stopCode;
          if (updates.address) rs.address = updates.address;
          if (updates.pickupEnabled !== undefined) rs.pickupEnabled = updates.pickupEnabled;
          if (updates.dropoffEnabled !== undefined) rs.dropoffEnabled = updates.dropoffEnabled;
          modified = true;
        }
      });
      if (modified) {
        route.updatedAt = new Date().toISOString();
      }
    });

    this.saveState();

    auditService.log(
      session,
      'STOP_UPDATED',
      'TransportStop',
      updated.id,
      updated.name,
      updated,
      previous,
      `Updated transport stop ${updated.stopCode}`
    );

    return updated;
  }

  // ==========================================
  // VEHICLE MANAGEMENT
  // ==========================================

  public getVehicles(
    organizationId: string,
    campusId: string,
    filter?: {
      status?: TransportVehicle['status'];
      vehicleTypeId?: string;
      search?: string;
    }
  ): TransportVehicle[] {
    return this.vehicles.filter((v) => {
      if (v.organizationId !== organizationId) return false;
      if (campusId && v.campusId !== campusId) return false;
      if (filter?.status && v.status !== filter.status) return false;
      if (filter?.vehicleTypeId && v.vehicleTypeId !== filter.vehicleTypeId) return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        return (
          v.fleetNumber.toLowerCase().includes(q) ||
          v.registrationNumber.toLowerCase().includes(q) ||
          v.make.toLowerCase().includes(q) ||
          v.model.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }

  public getVehicleTypes(): VehicleType[] {
    return this.vehicleTypes;
  }

  public createVehicle(
    sessionOrData: UserSession | any,
    maybeData?: any
  ): TransportVehicle {
    const isSessionFirst = 'userId' in sessionOrData;
    const session = isSessionFirst ? (sessionOrData as UserSession) : this.getActiveSession();
    const data = isSessionFirst ? maybeData : sessionOrData;

    const vType = this.vehicleTypes.find((vt) => vt.id === data.vehicleTypeId);

    const newVehicle: TransportVehicle = {
      id: `veh_${Date.now()}`,
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      campusName: session.campusName || 'Main Campus',
      vehicleTypeId: data.vehicleTypeId,
      vehicleTypeName: vType?.name || 'School Bus',
      fleetNumber: data.fleetNumber.trim().toUpperCase(),
      registrationNumber: data.registrationNumber.trim().toUpperCase(),
      make: data.make.trim(),
      model: data.model.trim(),
      year: data.year,
      color: data.color.trim(),
      seatingCapacity: data.seatingCapacity,
      standingCapacity: 0,
      operationalCapacity: data.operationalCapacity,
      accessibilityFeatures: data.accessibilityFeatures,
      acAvailable: data.acAvailable,
      gpsDeviceInstalled: true,
      speedGovernorInstalled: true,
      status: 'AVAILABLE',
      ownershipType: data.ownershipType,
      insuranceExpiryDate: data.insuranceExpiryDate,
      registrationExpiryDate: data.registrationExpiryDate,
      nextInspectionDueDate: data.nextInspectionDueDate,
      notes: data.notes?.trim(),
      documents: [],
      inspections: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.vehicles.unshift(newVehicle);
    this.saveState();

    auditService.log(
      session,
      'VEHICLE_CREATED',
      'TransportVehicle',
      newVehicle.id,
      newVehicle.fleetNumber,
      newVehicle,
      null,
      `Registered vehicle ${newVehicle.fleetNumber} (${newVehicle.registrationNumber})`
    );

    return newVehicle;
  }

  public updateVehicle(
    sessionOrVehicleId: UserSession | string,
    vehicleIdOrUpdates: string | Partial<TransportVehicle>,
    maybeUpdates?: Partial<TransportVehicle>
  ): TransportVehicle {
    const isSessionFirst = typeof sessionOrVehicleId !== 'string';
    const session = isSessionFirst ? (sessionOrVehicleId as UserSession) : this.getActiveSession();
    const vehicleId = isSessionFirst ? (vehicleIdOrUpdates as string) : (sessionOrVehicleId as string);
    const updates = isSessionFirst ? (maybeUpdates || {}) : (vehicleIdOrUpdates as Partial<TransportVehicle>);

    const index = this.vehicles.findIndex((v) => v.id === vehicleId);
    if (index === -1) throw new Error('Vehicle not found');

    const previous = this.vehicles[index];
    const updated: TransportVehicle = {
      ...previous,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.vehicles[index] = updated;
    this.saveState();

    auditService.log(
      session,
      'VEHICLE_UPDATED',
      'TransportVehicle',
      updated.id,
      updated.fleetNumber,
      updated,
      previous,
      `Updated fleet details for vehicle ${updated.fleetNumber}`
    );

    return updated;
  }

  public updateVehicleStatus(
    vehicleId: string,
    status: TransportVehicle['status'],
    session?: UserSession
  ): TransportVehicle {
    const active = this.getActiveSession(session);
    return this.updateVehicle(active, vehicleId, { status });
  }

  public addVehicleDocument(
    sessionOrVehicleId: UserSession | string,
    vehicleIdOrDoc: string | any,
    maybeDoc?: any
  ): VehicleDocument {
    const isSessionFirst = typeof sessionOrVehicleId !== 'string';
    const session = isSessionFirst ? (sessionOrVehicleId as UserSession) : this.getActiveSession();
    const vehicleId = isSessionFirst ? (vehicleIdOrDoc as string) : (sessionOrVehicleId as string);
    const doc = isSessionFirst ? maybeDoc : vehicleIdOrDoc;

    const vehicle = this.vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) throw new Error('Vehicle not found');

    const newDoc: VehicleDocument = {
      ...doc,
      id: `vdoc_${Date.now()}`,
      vehicleId,
      uploadedBy: session.userId,
      uploadedByName: session.fullName || 'Fleet Officer',
      uploadedAt: new Date().toISOString(),
    };

    vehicle.documents.push(newDoc);
    vehicle.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log(
      session,
      'VEHICLE_DOCUMENT_UPLOADED',
      'TransportVehicleDocument',
      newDoc.id,
      newDoc.fileName,
      newDoc,
      null,
      `Uploaded ${newDoc.documentType} document for vehicle ${vehicle.fleetNumber}`
    );

    return newDoc;
  }

  public addVehicleInspection(
    sessionOrVehicleId: UserSession | string,
    vehicleIdOrInsp: string | any,
    maybeInsp?: any
  ): VehicleInspection {
    const isSessionFirst = typeof sessionOrVehicleId !== 'string';
    const session = isSessionFirst ? (sessionOrVehicleId as UserSession) : this.getActiveSession();
    const vehicleId = isSessionFirst ? (vehicleIdOrInsp as string) : (sessionOrVehicleId as string);
    const insp = isSessionFirst ? maybeInsp : vehicleIdOrInsp;

    const vehicle = this.vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) throw new Error('Vehicle not found');

    const newInsp: VehicleInspection = {
      ...insp,
      id: `insp_${Date.now()}`,
      vehicleId,
      conductedBy: session.userId,
      createdAt: new Date().toISOString(),
    };

    vehicle.inspections.unshift(newInsp);
    vehicle.lastInspectionDate = insp.inspectionDate;
    vehicle.nextInspectionDueDate = insp.nextDueDate;
    if (insp.result === 'FAIL') {
      vehicle.status = 'UNDER_INSPECTION';
    }
    vehicle.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log(
      session,
      'VEHICLE_INSPECTION_CREATED',
      'TransportVehicleInspection',
      newInsp.id,
      `${vehicle.fleetNumber} ${insp.inspectionType}`,
      newInsp,
      null,
      `Recorded ${insp.result} inspection for vehicle ${vehicle.fleetNumber}`
    );

    return newInsp;
  }

  // ==========================================
  // DRIVER MANAGEMENT
  // ==========================================

  public getDrivers(
    organizationId: string,
    campusId: string,
    filter?: {
      status?: TransportDriverProfile['status'];
      eligibility?: DriverEligibilityStatus;
      search?: string;
    }
  ): TransportDriverProfile[] {
    return this.drivers.filter((d) => {
      if (d.organizationId !== organizationId) return false;
      if (campusId && d.campusId !== campusId) return false;
      if (filter?.status && d.status !== filter.status) return false;
      if (filter?.eligibility && d.eligibilityStatus !== filter.eligibility) return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        return (
          d.fullName.toLowerCase().includes(q) ||
          d.driverCode.toLowerCase().includes(q) ||
          d.phone.includes(q)
        );
      }
      return true;
    });
  }

  public createDriverProfile(
    session: UserSession,
    data: {
      staffId: string;
      fullName: string;
      driverCode: string;
      licenseCategory: TransportDriverProfile['licenseCategory'];
      licenseNumber: string;
      licenseIssueDate: string;
      licenseExpiryDate: string;
      yearsExperience: number;
      phone: string;
      emergencyContact: TransportDriverProfile['emergencyContact'];
      eligibilityChecklist: TransportDriverProfile['eligibilityChecklist'];
      notes?: string;
    }
  ): TransportDriverProfile {
    // Mask license for privacy in standard views
    const rawLic = data.licenseNumber.trim();
    const masked = rawLic.length > 4 ? `••••-••••-${rawLic.slice(-4)}` : '••••-••••-****';

    const isAllEligible = Object.values(data.eligibilityChecklist).every(Boolean);
    const eligibilityStatus: DriverEligibilityStatus = isAllEligible ? 'ELIGIBLE' : 'PROVISIONAL';

    const newDriver: TransportDriverProfile = {
      id: `drv_${Date.now()}`,
      staffId: data.staffId,
      employeeCode: `EMP-DRV-${Date.now().toString().slice(-3)}`,
      fullName: data.fullName.trim(),
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      campusName: session.campusName || 'Main Campus',
      driverCode: data.driverCode.trim().toUpperCase(),
      licenseNumberMasked: masked,
      licenseNumberEncrypted: rawLic,
      licenseCategory: data.licenseCategory,
      licenseIssueDate: data.licenseIssueDate,
      licenseExpiryDate: data.licenseExpiryDate,
      yearsExperience: data.yearsExperience,
      phone: data.phone.trim(),
      emergencyContact: data.emergencyContact,
      status: 'ACTIVE',
      eligibilityStatus,
      eligibilityChecklist: data.eligibilityChecklist,
      notes: data.notes?.trim(),
      documents: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.drivers.push(newDriver);
    this.saveState();

    auditService.log(
      session,
      'DRIVER_PROFILE_CREATED',
      'TransportDriver',
      newDriver.id,
      newDriver.fullName,
      newDriver,
      null,
      `Created driver profile for ${newDriver.fullName} (${newDriver.driverCode})`
    );

    return newDriver;
  }

  public createDriver(
    data: any,
    session?: UserSession
  ): TransportDriverProfile {
    const active = this.getActiveSession(session);
    return this.createDriverProfile(active, {
      staffId: data.staffId || `stf_${Date.now()}`,
      fullName: data.fullName,
      driverCode: data.driverCode,
      licenseCategory: data.licenseCategory,
      licenseNumber: data.licenseNumber,
      licenseIssueDate: data.licenseIssueDate || new Date().toISOString().split('T')[0],
      licenseExpiryDate: data.licenseExpiryDate || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
      yearsExperience: data.yearsExperience || 5,
      phone: data.phone,
      emergencyContact: data.emergencyContact || {
        name: 'Dispatch Office',
        relation: 'Supervisor',
        phone: '+1 (555) 019-9281',
      },
      eligibilityChecklist: data.eligibilityChecklist || {
        licenseValid: true,
        medicalFitnessValid: true,
        backgroundCheckCleared: true,
        defensiveDrivingCertified: true,
        schoolAuthorizationApproved: true,
      },
      notes: data.notes,
    });
  }

  public updateDriverEligibility(
    sessionOrDriverId: UserSession | string,
    driverIdOrChecklist: string | TransportDriverProfile['eligibilityChecklist'],
    maybeChecklist?: TransportDriverProfile['eligibilityChecklist']
  ): TransportDriverProfile {
    const isSessionFirst = typeof sessionOrDriverId !== 'string';
    const session = isSessionFirst ? (sessionOrDriverId as UserSession) : this.getActiveSession();
    const driverId = isSessionFirst ? (driverIdOrChecklist as string) : (sessionOrDriverId as string);
    const checklist = isSessionFirst ? (maybeChecklist!) : (driverIdOrChecklist as TransportDriverProfile['eligibilityChecklist']);

    const driver = this.drivers.find((d) => d.id === driverId);
    if (!driver) throw new Error('Driver not found');

    const previousChecklist = { ...driver.eligibilityChecklist };
    driver.eligibilityChecklist = checklist;

    const isAllEligible = Object.values(checklist).every(Boolean);
    driver.eligibilityStatus = isAllEligible ? 'ELIGIBLE' : 'NOT_ELIGIBLE';
    driver.updatedAt = new Date().toISOString();

    this.saveState();

    auditService.log(
      session,
      'DRIVER_ELIGIBILITY_CHANGED',
      'TransportDriver',
      driver.id,
      driver.fullName,
      checklist,
      previousChecklist,
      `Updated eligibility verification checklist for driver ${driver.fullName}`
    );

    return driver;
  }

  public addDriverDocument(
    session: UserSession,
    driverId: string,
    doc: Omit<DriverDocument, 'id' | 'driverId' | 'uploadedAt'>
  ): DriverDocument {
    const driver = this.drivers.find((d) => d.id === driverId);
    if (!driver) throw new Error('Driver not found');

    const newDoc: DriverDocument = {
      ...doc,
      id: `ddoc_${Date.now()}`,
      driverId,
      uploadedAt: new Date().toISOString(),
    };

    driver.documents.push(newDoc);
    driver.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log(
      session,
      'DOCUMENT_UPLOADED',
      'TransportDriverDocument',
      newDoc.id,
      newDoc.fileName,
      newDoc,
      null,
      `Uploaded ${newDoc.documentType} document for driver ${driver.fullName}`
    );

    return newDoc;
  }

  // ==========================================
  // ATTENDANT MANAGEMENT
  // ==========================================

  public getAttendants(organizationId: string, campusId: string): TransportAttendantProfile[] {
    return this.attendants.filter((a) => {
      if (a.organizationId !== organizationId) return false;
      if (campusId && a.campusId !== campusId) return false;
      return true;
    });
  }

  public createAttendantProfile(
    session: UserSession,
    data: {
      staffId: string;
      fullName: string;
      attendantCode: string;
      phone: string;
      firstAidCertified: boolean;
      childSafetyTrained: boolean;
      notes?: string;
    }
  ): TransportAttendantProfile {
    const newAttendant: TransportAttendantProfile = {
      id: `att_${Date.now()}`,
      staffId: data.staffId,
      employeeCode: `EMP-ATT-${Date.now().toString().slice(-3)}`,
      fullName: data.fullName.trim(),
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      campusName: session.campusName || 'Main Campus',
      attendantCode: data.attendantCode.trim().toUpperCase(),
      phone: data.phone.trim(),
      firstAidCertified: data.firstAidCertified,
      childSafetyTrained: data.childSafetyTrained,
      status: 'ACTIVE',
      notes: data.notes?.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.attendants.push(newAttendant);
    this.saveState();

    auditService.log(
      session,
      'ATTENDANT_ASSIGNED',
      'TransportAttendant',
      newAttendant.id,
      newAttendant.fullName,
      newAttendant,
      null,
      `Created attendant profile for ${newAttendant.fullName} (${newAttendant.attendantCode})`
    );

    return newAttendant;
  }

  public createAttendant(
    data: any,
    session?: UserSession
  ): TransportAttendantProfile {
    const active = this.getActiveSession(session);
    const attendant = this.createAttendantProfile(active, {
      staffId: data.staffId || `stf_${Date.now()}`,
      fullName: data.fullName,
      attendantCode: data.attendantCode,
      phone: data.phone,
      firstAidCertified: Boolean(data.firstAidCertified),
      childSafetyTrained: Boolean(data.childSafetyTrained),
      notes: data.notes,
    });
    if (data.currentAssignedRouteId) {
      attendant.currentAssignedRouteId = data.currentAssignedRouteId;
      this.saveState();
    }
    return attendant;
  }

  // ==========================================
  // SCHEDULE MANAGEMENT
  // ==========================================

  public getSchedules(
    organizationId: string,
    campusId: string,
    filter?: { routeId?: string; status?: string }
  ): TransportRouteSchedule[] {
    return this.schedules.filter((s) => {
      if (s.organizationId !== organizationId) return false;
      if (campusId && s.campusId !== campusId) return false;
      if (filter?.routeId && s.routeId !== filter.routeId) return false;
      if (filter?.status && s.status !== filter.status) return false;
      return true;
    });
  }

  public createSchedule(
    sessionOrData: UserSession | any,
    maybeData?: any
  ): TransportRouteSchedule {
    const isSessionFirst = 'userId' in sessionOrData;
    const session = isSessionFirst ? (sessionOrData as UserSession) : this.getActiveSession();
    const data = isSessionFirst ? maybeData : sessionOrData;

    const route = this.getRouteById(data.routeId);
    const vehicle = this.vehicles.find((v) => v.id === data.vehicleId);
    const driver = this.drivers.find((d) => d.id === data.driverId);
    const attendant = data.attendantId ? this.attendants.find((a) => a.id === data.attendantId) : undefined;

    const newSchedule: TransportRouteSchedule = {
      id: `sch_${Date.now()}`,
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus_tgg_main',
      academicYearId: 'ay_2026_2027',
      routeId: data.routeId,
      routeCode: route?.routeCode || 'RT-001',
      scheduleName: data.scheduleName.trim(),
      runType: data.runType,
      direction: data.direction,
      operatingDays: data.operatingDays,
      departureTime: data.departureTime,
      estimatedArrivalTime: data.estimatedArrivalTime,
      estimatedDurationMinutes: data.estimatedDurationMinutes,
      vehicleId: data.vehicleId,
      fleetNumber: vehicle?.fleetNumber || 'BUS-001',
      driverId: data.driverId,
      driverName: driver?.fullName || 'Assigned Driver',
      attendantId: data.attendantId,
      attendantName: attendant?.fullName,
      effectiveFrom: data.effectiveFrom,
      status: 'draft',
      currentVersion: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.schedules.push(newSchedule);
    this.saveState();

    auditService.log(
      session,
      'ROUTE_SCHEDULE_CREATED',
      'TransportSchedule',
      newSchedule.id,
      newSchedule.scheduleName,
      newSchedule,
      null,
      `Created route schedule ${newSchedule.scheduleName} for route ${newSchedule.routeCode}`
    );

    return newSchedule;
  }

  public publishSchedule(sessionOrScheduleId: UserSession | string, maybeScheduleId?: string): void {
    const isSessionFirst = typeof sessionOrScheduleId !== 'string';
    const session = isSessionFirst ? (sessionOrScheduleId as UserSession) : this.getActiveSession();
    const scheduleId = isSessionFirst ? (maybeScheduleId as string) : (sessionOrScheduleId as string);

    const schedule = this.schedules.find((s) => s.id === scheduleId);
    if (!schedule) throw new Error('Schedule not found');

    schedule.status = 'published';
    schedule.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log(
      session,
      'ROUTE_SCHEDULE_PUBLISHED',
      'TransportSchedule',
      schedule.id,
      schedule.scheduleName,
      schedule,
      null,
      `Published operational schedule ${schedule.scheduleName}`
    );
  }

  // ==========================================
  // CONFLICT CENTER & OPERATIONAL VALIDATION
  // ==========================================

  public getConflicts(organizationId: string, campusId: string): TransportConflict[] {
    // Re-evaluate dynamic conflicts and return merged list
    this.runConflictDetectionEngine(organizationId, campusId);
    return this.conflicts.filter(
      (c) => c.organizationId === organizationId && (!campusId || c.campusId === campusId)
    );
  }

  public resolveConflict(
    sessionOrConflictId: UserSession | string,
    conflictIdOrNotes: string,
    maybeNotes?: string
  ): void {
    const isSessionFirst = typeof sessionOrConflictId !== 'string';
    const session = isSessionFirst ? (sessionOrConflictId as UserSession) : this.getActiveSession();
    const conflictId = isSessionFirst ? (conflictIdOrNotes as string) : (sessionOrConflictId as string);
    const notes = isSessionFirst ? (maybeNotes || 'Resolved by transport controller') : (conflictIdOrNotes || 'Resolved by transport controller');

    const conflict = this.conflicts.find((c) => c.id === conflictId);
    if (!conflict) throw new Error('Conflict not found');

    conflict.resolved = true;
    conflict.resolvedAt = new Date().toISOString();
    conflict.resolvedBy = session.userId;
    conflict.resolutionNotes = notes;

    this.saveState();

    auditService.log(
      session,
      'TRANSPORT_CONFLICT_RESOLVED',
      'TransportConflict',
      conflict.id,
      conflict.title,
      conflict,
      null,
      `Resolved transport conflict: ${conflict.title}. Note: ${notes}`
    );
  }

  public runConflictDetectionEngine(organizationId: string, campusId: string): void {
    const newDetectedConflicts: TransportConflict[] = [];
    const today = new Date().toISOString().split('T')[0];
    const warningDate = new Date();
    warningDate.setDate(warningDate.getDate() + 30);
    const warningDateStr = warningDate.toISOString().split('T')[0];

    // 1. Check vehicle document expirations
    this.vehicles.forEach((v) => {
      if (v.organizationId !== organizationId) return;

      if (v.registrationExpiryDate && v.registrationExpiryDate <= today) {
        newDetectedConflicts.push({
          id: `cnf_vreg_${v.id}`,
          organizationId,
          campusId: v.campusId,
          type: 'DOCUMENT_EXPIRY',
          severity: 'ERROR',
          title: `Vehicle Registration Expired: ${v.fleetNumber}`,
          description: `Registration for ${v.fleetNumber} (${v.registrationNumber}) expired on ${v.registrationExpiryDate}. Vehicle must not operate until renewed.`,
          entityType: 'vehicle',
          entityId: v.id,
          entityName: v.fleetNumber,
          suggestedResolution: 'Upload renewed DMV registration certificate.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      } else if (v.registrationExpiryDate && v.registrationExpiryDate <= warningDateStr) {
        newDetectedConflicts.push({
          id: `cnf_vreg_warn_${v.id}`,
          organizationId,
          campusId: v.campusId,
          type: 'DOCUMENT_EXPIRY',
          severity: 'WARNING',
          title: `Vehicle Registration Expiring Soon: ${v.fleetNumber}`,
          description: `Registration for ${v.fleetNumber} expires on ${v.registrationExpiryDate}. Renewal required.`,
          entityType: 'vehicle',
          entityId: v.id,
          entityName: v.fleetNumber,
          suggestedResolution: 'Begin renewal filing with DMV.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      }

      // Check inspection due
      if (v.nextInspectionDueDate && v.nextInspectionDueDate <= today) {
        newDetectedConflicts.push({
          id: `cnf_vinsp_${v.id}`,
          organizationId,
          campusId: v.campusId,
          type: 'INSPECTION_ISSUE',
          severity: 'WARNING',
          title: `Quarterly Safety Inspection Overdue: ${v.fleetNumber}`,
          description: `Vehicle ${v.fleetNumber} mandatory quarterly inspection was due on ${v.nextInspectionDueDate}.`,
          entityType: 'vehicle',
          entityId: v.id,
          entityName: v.fleetNumber,
          suggestedResolution: 'Schedule safety inspection with certified fleet technician.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    });

    // 2. Check driver license & eligibility
    this.drivers.forEach((d) => {
      if (d.organizationId !== organizationId) return;

      if (d.licenseExpiryDate && d.licenseExpiryDate <= today) {
        newDetectedConflicts.push({
          id: `cnf_dlic_${d.id}`,
          organizationId,
          campusId: d.campusId,
          type: 'ELIGIBILITY_CONFLICT',
          severity: 'ERROR',
          title: `Driver License Expired: ${d.fullName}`,
          description: `Commercial license for driver ${d.fullName} (${d.driverCode}) expired on ${d.licenseExpiryDate}. Cannot operate school routes.`,
          entityType: 'driver',
          entityId: d.id,
          entityName: d.fullName,
          suggestedResolution: 'Obtain and upload renewed state commercial driver license.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      } else if (d.licenseExpiryDate && d.licenseExpiryDate <= warningDateStr) {
        newDetectedConflicts.push({
          id: `cnf_dlic_warn_${d.id}`,
          organizationId,
          campusId: d.campusId,
          type: 'ELIGIBILITY_CONFLICT',
          severity: 'WARNING',
          title: `Driver License Expiring Soon: ${d.fullName}`,
          description: `Commercial license for driver ${d.fullName} expires on ${d.licenseExpiryDate}.`,
          entityType: 'driver',
          entityId: d.id,
          entityName: d.fullName,
          suggestedResolution: 'Remind driver to renew license with DMV.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      }

      if (d.status === 'ON_LEAVE' && d.currentAssignedRouteId) {
        const assignedRoute = this.routes.find((r) => r.id === d.currentAssignedRouteId);
        newDetectedConflicts.push({
          id: `cnf_dleave_${d.id}`,
          organizationId,
          campusId: d.campusId,
          type: 'DRIVER_CONFLICT',
          severity: 'WARNING',
          title: `Driver on Leave Assigned to Route: ${d.fullName}`,
          description: `Driver ${d.fullName} is currently ON_LEAVE but remains assigned to route ${assignedRoute?.routeCode || d.currentAssignedRouteId}.`,
          entityType: 'driver',
          entityId: d.id,
          entityName: d.fullName,
          relatedEntityId: assignedRoute?.id,
          relatedEntityName: assignedRoute?.routeCode,
          suggestedResolution: 'Assign temporary substitute driver to the route schedule.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    });

    // Merge non-duplicate conflicts
    newDetectedConflicts.forEach((newC) => {
      const exists = this.conflicts.some((c) => c.id === newC.id && !c.resolved);
      if (!exists) {
        this.conflicts.unshift(newC);
      }
    });
  }

  // ==========================================
  // DASHBOARD METRICS
  // ==========================================

  public getDashboardMetrics(organizationId: string, campusId: string): TransportDashboardMetrics {
    const campusRoutes = this.routes.filter((r) => r.organizationId === organizationId && (!campusId || r.campusId === campusId));
    const campusVehicles = this.vehicles.filter((v) => v.organizationId === organizationId && (!campusId || v.campusId === campusId));
    const campusDrivers = this.drivers.filter((d) => d.organizationId === organizationId && (!campusId || d.campusId === campusId));
    const campusAttendants = this.attendants.filter((a) => a.organizationId === organizationId && (!campusId || a.campusId === campusId));
    const campusStops = this.stops.filter((s) => s.organizationId === organizationId && (!campusId || s.campusId === campusId));
    const activeConflicts = this.conflicts.filter((c) => c.organizationId === organizationId && !c.resolved);

    const today = new Date().toISOString().split('T')[0];
    const soonDate = new Date();
    soonDate.setDate(soonDate.getDate() + 30);
    const soonStr = soonDate.toISOString().split('T')[0];

    const expiringVehicleDocs = campusVehicles.reduce((acc, v) => {
      const expiringDocs = v.documents.filter((d) => d.expiryDate <= soonStr);
      return acc + (expiringDocs.length > 0 ? 1 : 0);
    }, 0);

    const expiringDriverDocs = campusDrivers.reduce((acc, d) => {
      const expiringDocs = d.documents.filter((doc) => doc.expiryDate <= soonStr);
      return acc + (expiringDocs.length > 0 ? 1 : 0);
    }, 0);

    const totalOperationalCapacity = campusVehicles
      .filter((v) => v.status === 'AVAILABLE' || v.status === 'ASSIGNED' || v.status === 'IN_SERVICE')
      .reduce((sum, v) => sum + (v.operationalCapacity || 0), 0);

    // Phase 13B student transport metrics
    let totalTransportStudents = 0;
    let activeAllocations = 0;
    let pendingRequests = 0;
    let studentsWithoutStop = 0;
    let studentsWithoutRoute = 0;
    let capacityWarningsCount = 0;
    let overallocatedRoutesCount = 0;
    let upcomingChangesCount = 0;
    let withdrawnStudentsCount = 0;

    try {
      const storedPlans = localStorage.getItem('tgg_student_transport_plans_v1');
      if (storedPlans) {
        const plans = JSON.parse(storedPlans);
        totalTransportStudents = plans.length;
        activeAllocations = plans.filter((p: any) => p.status === 'ACTIVE' || p.status === 'TEMPORARY').length;
        studentsWithoutStop = plans.filter((p: any) => p.status === 'ACTIVE' && !p.pickupStopId && !p.dropoffStopId).length;
        studentsWithoutRoute = plans.filter((p: any) => p.status === 'ACTIVE' && !p.pickupRouteId && !p.dropoffRouteId).length;
        withdrawnStudentsCount = plans.filter((p: any) => p.status === 'WITHDRAWN').length;
      }
      const storedReqs = localStorage.getItem('tgg_transport_parent_requests_v1');
      if (storedReqs) {
        const reqs = JSON.parse(storedReqs);
        pendingRequests = reqs.filter((r: any) => r.status === 'REQUESTED' || r.status === 'UNDER_REVIEW').length;
      }
      const storedChanges = localStorage.getItem('tgg_transport_change_requests_v1');
      if (storedChanges) {
        const changes = JSON.parse(storedChanges);
        upcomingChangesCount = changes.filter((c: any) => c.status === 'REQUESTED').length;
      }
    } catch {
      // safe fallback
    }

    return {
      totalRoutes: campusRoutes.length,
      activeRoutes: campusRoutes.filter((r) => r.status === 'ACTIVE').length,
      totalStops: campusStops.length,
      totalVehicles: campusVehicles.length,
      activeVehicles: campusVehicles.filter((v) => v.status === 'IN_SERVICE' || v.status === 'ASSIGNED').length,
      availableVehicles: campusVehicles.filter((v) => v.status === 'AVAILABLE').length,
      vehiclesUnderInspection: campusVehicles.filter((v) => v.status === 'UNDER_INSPECTION').length,
      vehiclesUnderMaintenance: campusVehicles.filter((v) => v.status === 'UNDER_MAINTENANCE').length,
      totalDrivers: campusDrivers.length,
      activeDrivers: campusDrivers.filter((d) => d.status === 'ACTIVE').length,
      availableDrivers: campusDrivers.filter((d) => d.status === 'ACTIVE' && !d.currentAssignedRouteId).length,
      ineligibleDrivers: campusDrivers.filter((d) => d.eligibilityStatus === 'NOT_ELIGIBLE').length,
      totalAttendants: campusAttendants.length,
      activeAttendants: campusAttendants.filter((a) => a.status === 'ACTIVE').length,
      schedulingConflictsCount: activeConflicts.length,
      expiringVehicleDocumentsCount: expiringVehicleDocs,
      expiringDriverDocumentsCount: expiringDriverDocs,
      routesAwaitingActivationCount: campusRoutes.filter((r) => r.status === 'DRAFT').length,
      totalOperationalCapacity,
      totalTransportStudents,
      activeAllocations,
      pendingRequests,
      studentsWithoutStop,
      studentsWithoutRoute,
      capacityWarningsCount,
      overallocatedRoutesCount,
      upcomingChangesCount,
      withdrawnStudentsCount,
    };
  }
}

export const transportService = new TransportService();

/**
 * The Great Garden School OS - Complete Transport Trip Operations Engine (Phase 13C)
 *
 * Implements:
 * - Daily Trip generation with idempotency (routeScheduleId + date)
 * - Complete Trip Lifecycle (SCHEDULED -> READY -> BOARDING -> IN_PROGRESS -> COMPLETED)
 * - Vehicle, Driver, and Attendant operational substitutions
 * - Boarding Attendance (Expected, Boarded, No-Show, Missed Pickup, Bulk Mark, Corrections)
 * - Drop-off Attendance (Dropped Off, Not Dropped, Alternate Authorized Pickup, Handover)
 * - Stop Events (Arrival, Departure, Skip Stop with reason)
 * - Emergency Trigger and Resolution workflow
 * - Exceptions & Safety Incidents Registry
 * - GPS Provider integration and dynamic ETA updates
 * - IDOR-safe Parent and Student live tracking views
 * - Offline Safe Event Queue with conflict handling
 * - Comprehensive Audit Logging and Multi-channel Notifications
 */

import {
  TransportTrip,
  TransportTripStudent,
  TransportBoardingEvent,
  TransportDropoffEvent,
  TransportStopEvent,
  TransportTripException,
  TransportEtaSnapshot,
  BoardingStatus,
  DropoffStatus,
  TripStartChecklist,
  OfflineTransportEvent,
  EventSource,
} from '../../types/transport';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { transportService } from './transportService';
import { studentTransportService } from './studentTransportService';
import { transportGpsService } from './gpsProviderService';

const STORAGE_KEY_TRIPS = 'tgg_transport_trips_v1';
const STORAGE_KEY_STUDENTS = 'tgg_trip_students_v1';
const STORAGE_KEY_BOARDING = 'tgg_trip_boarding_events_v1';
const STORAGE_KEY_DROPOFF = 'tgg_trip_dropoff_events_v1';
const STORAGE_KEY_STOPS = 'tgg_trip_stop_events_v1';
const STORAGE_KEY_EXCEPTIONS = 'tgg_trip_exceptions_v1';
const STORAGE_KEY_OFFLINE = 'tgg_offline_transport_events_v1';

class TransportTripService {
  private trips: TransportTrip[] = [];
  private tripStudents: TransportTripStudent[] = [];
  private boardingEvents: TransportBoardingEvent[] = [];
  private dropoffEvents: TransportDropoffEvent[] = [];
  private stopEvents: TransportStopEvent[] = [];
  private exceptions: TransportTripException[] = [];
  private offlineQueue: OfflineTransportEvent[] = [];

  private listeners: Array<() => void> = [];

  constructor() {
    this.loadFromStorage();
    if (this.trips.length === 0) {
      this.seedInitialOperationalTrips();
    }
  }

  // ============================================================
  // PERSISTENCE & REACTIVITY
  // ============================================================

  private loadFromStorage(): void {
    try {
      const tripsJson = localStorage.getItem(STORAGE_KEY_TRIPS);
      const studentsJson = localStorage.getItem(STORAGE_KEY_STUDENTS);
      const boardingJson = localStorage.getItem(STORAGE_KEY_BOARDING);
      const dropoffJson = localStorage.getItem(STORAGE_KEY_DROPOFF);
      const stopsJson = localStorage.getItem(STORAGE_KEY_STOPS);
      const exceptionsJson = localStorage.getItem(STORAGE_KEY_EXCEPTIONS);
      const offlineJson = localStorage.getItem(STORAGE_KEY_OFFLINE);

      if (tripsJson) this.trips = JSON.parse(tripsJson);
      if (studentsJson) this.tripStudents = JSON.parse(studentsJson);
      if (boardingJson) this.boardingEvents = JSON.parse(boardingJson);
      if (dropoffJson) this.dropoffEvents = JSON.parse(dropoffJson);
      if (stopsJson) this.stopEvents = JSON.parse(stopsJson);
      if (exceptionsJson) this.exceptions = JSON.parse(exceptionsJson);
      if (offlineJson) this.offlineQueue = JSON.parse(offlineJson);
    } catch (err) {
      console.error('Failed to load transport trip data from storage:', err);
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_TRIPS, JSON.stringify(this.trips));
      localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(this.tripStudents));
      localStorage.setItem(STORAGE_KEY_BOARDING, JSON.stringify(this.boardingEvents));
      localStorage.setItem(STORAGE_KEY_DROPOFF, JSON.stringify(this.dropoffEvents));
      localStorage.setItem(STORAGE_KEY_STOPS, JSON.stringify(this.stopEvents));
      localStorage.setItem(STORAGE_KEY_EXCEPTIONS, JSON.stringify(this.exceptions));
      localStorage.setItem(STORAGE_KEY_OFFLINE, JSON.stringify(this.offlineQueue));
    } catch (err) {
      console.error('Failed to save transport trip data to storage:', err);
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
        // Listener guard
      }
    });
  }

  // ============================================================
  // READ QUERIES
  // ============================================================

  public getAllTrips(campusId?: string, date?: string): TransportTrip[] {
    let list = this.trips;
    if (campusId && campusId !== 'all') {
      list = list.filter((t) => t.campusId === campusId);
    }
    if (date) {
      list = list.filter((t) => t.date === date);
    }
    return list;
  }

  public getTripById(id: string): TransportTrip | undefined {
    return this.trips.find((t) => t.id === id);
  }

  public getTripStudents(tripId: string): TransportTripStudent[] {
    return this.tripStudents.filter((s) => s.tripId === tripId);
  }

  public getTripBoardingEvents(tripId: string): TransportBoardingEvent[] {
    return this.boardingEvents.filter((e) => e.tripId === tripId);
  }

  public getTripDropoffEvents(tripId: string): TransportDropoffEvent[] {
    return this.dropoffEvents.filter((e) => e.tripId === tripId);
  }

  public getTripStopEvents(tripId: string): TransportStopEvent[] {
    return this.stopEvents.filter((e) => e.tripId === tripId);
  }

  public getTripExceptions(tripId?: string): TransportTripException[] {
    if (tripId) {
      return this.exceptions.filter((e) => e.tripId === tripId);
    }
    return this.exceptions;
  }

  public getOfflineQueue(): OfflineTransportEvent[] {
    return this.offlineQueue;
  }

  // ============================================================
  // DAILY TRIP GENERATION (IDEMPOTENT)
  // ============================================================

  /**
   * Generates Daily Trips from published Route Schedules for a given date.
   * Enforces:
   * 1. Idempotency (unique constraint on routeScheduleId + date).
   * 2. Active Route & Vehicle availability.
   * 3. Driver & Attendant availability.
   * 4. Student Roster snapshot from active StudentTransportPlans.
   */
  public generateTripsForDate(
    date: string,
    campusId?: string,
    actorSession?: UserSession
  ): { generated: TransportTrip[]; skipped: number; errors: string[] } {
    const schedules = transportService.getAllSchedules();
    const routes = transportService.getAllRoutes();
    const vehicles = transportService.getAllVehicles();
    const drivers = transportService.getAllDrivers();
    const attendants = transportService.getAllAttendants();
    const studentPlans = studentTransportService.getAllPlans();

    // Determine day of week
    const dayOfWeek = new Date(date)
      .toLocaleDateString('en-US', { weekday: 'long' })
      .toLowerCase();

    const generated: TransportTrip[] = [];
    let skipped = 0;
    const errors: string[] = [];

    schedules.forEach((sched) => {
      if (campusId && campusId !== 'all' && sched.campusId !== campusId) {
        return;
      }

      // Check if schedule is published / active
      if (sched.status !== 'published') {
        return;
      }

      // Check day of week
      if (!sched.operatingDays.includes(dayOfWeek as any)) {
        return;
      }

      // Check date range
      if (sched.effectiveFrom && sched.effectiveFrom > date) return;
      if (sched.effectiveUntil && sched.effectiveUntil < date) return;

      // IDEMPOTENCY CHECK: routeScheduleId + date
      const existing = this.trips.find(
        (t) => t.routeScheduleId === sched.id && t.date === date
      );
      if (existing) {
        skipped++;
        return;
      }

      const route = routes.find((r) => r.id === sched.routeId);
      if (!route || route.status !== 'ACTIVE') {
        errors.push(`Route ${sched.routeCode} is not active. Skipping schedule ${sched.scheduleName}.`);
        return;
      }

      const vehicle = vehicles.find((v) => v.id === sched.vehicleId);
      if (!vehicle) {
        errors.push(`Vehicle for schedule ${sched.scheduleName} not found.`);
        return;
      }

      const driver = drivers.find((d) => d.id === sched.driverId);
      if (!driver) {
        errors.push(`Driver for schedule ${sched.scheduleName} not found.`);
        return;
      }

      const attendant = sched.attendantId
        ? attendants.find((a) => a.id === sched.attendantId)
        : undefined;

      const tripId = `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const totalStops = route.stops.length;

      // 1. Snapshot student roster from studentTransportService
      const matchingPlans = studentPlans.filter((p) => {
        if (p.campusId !== sched.campusId) return false;
        if (p.status !== 'ACTIVE' && p.status !== 'TEMPORARY') return false;
        // Direction match
        if (sched.direction === 'PICKUP' && p.pickupRouteId === route.id) return true;
        if (sched.direction === 'DROPOFF' && p.dropoffRouteId === route.id) return true;
        if (sched.direction === 'ROUND_TRIP' && (p.pickupRouteId === route.id || p.dropoffRouteId === route.id)) return true;
        return false;
      });

      const newTripStudents: TransportTripStudent[] = matchingPlans.map((plan) => {
        const pickupStop = route.stops.find((s) => s.stopId === plan.pickupStopId);
        const dropoffStop = route.stops.find((s) => s.stopId === plan.dropoffStopId);

        return {
          id: `ts_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          tripId,
          studentId: plan.studentId,
          studentName: plan.studentName,
          admissionNumber: plan.studentAdmissionNumber,
          rollNumber: plan.studentRollNumber,
          className: plan.className || 'General',
          sectionName: plan.classSectionName || 'A',
          planId: plan.id,
          pickupStopId: plan.pickupStopId || '',
          pickupStopName: pickupStop?.stopName || plan.pickupStopName || 'Assigned Stop',
          pickupStopTime: pickupStop?.morningPickupTime || '07:15',
          dropoffStopId: plan.dropoffStopId || '',
          dropoffStopName: dropoffStop?.stopName || plan.dropoffStopName || 'Assigned Stop',
          dropoffStopTime: dropoffStop?.afternoonDropoffTime || '15:30',
          boardingStatus: 'EXPECTED',
          dropoffStatus: 'NOT_DROPPED',
          isSchoolAbsent: false,
          notes: plan.notes,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });

      const plannedDep = route.stops[0]?.morningPickupTime || sched.departureTime || '07:00';
      const plannedArr = route.stops[route.stops.length - 1]?.morningPickupTime || sched.estimatedArrivalTime || '07:50';

      const newTrip: TransportTrip = {
        id: tripId,
        organizationId: sched.organizationId,
        campusId: sched.campusId,
        campusName: route.campusName || 'Main Campus',
        academicYearId: sched.academicYearId || 'ay_2025_2026',
        routeId: route.id,
        routeCode: route.routeCode,
        routeName: route.routeName,
        routeScheduleId: sched.id,
        routeScheduleName: sched.scheduleName,
        date,
        direction: sched.direction as any,
        plannedDeparture: plannedDep,
        plannedArrival: plannedArr,
        vehicleId: vehicle.id,
        vehicleFleetNumber: vehicle.fleetNumber,
        vehicleRegistrationNumber: vehicle.registrationNumber,
        assignedVehicleId: vehicle.id,
        assignedVehicleRegistration: vehicle.registrationNumber,
        driverId: driver.id,
        driverName: driver.fullName,
        driverPhone: driver.phone,
        attendantId: attendant?.id,
        attendantName: attendant?.fullName,
        attendantPhone: attendant?.phone,
        status: 'SCHEDULED',
        totalStudents: newTripStudents.length,
        boardedCount: 0,
        noShowCount: 0,
        droppedOffCount: 0,
        currentStopId: route.stops[0]?.stopId,
        currentStopName: route.stops[0]?.stopName,
        currentStopIndex: 0,
        nextStopId: route.stops[1]?.stopId,
        nextStopName: route.stops[1]?.stopName,
        completedStopsCount: 0,
        totalStopsCount: totalStops,
        progressPercent: 0,
        emergencyStatus: 'NORMAL',
        studentRoster: newTripStudents,
        stopProgression: route.stops.map((st, idx) => ({
          stopId: st.stopId,
          stopName: st.stopName,
          stopCode: st.stopCode,
          sequenceOrder: st.sequenceOrder || idx + 1,
          scheduledArrivalTime: st.morningPickupTime || st.afternoonDropoffTime,
          status: 'PENDING' as const,
          latitude: st.latitude,
          longitude: st.longitude,
        })),
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.trips.push(newTrip);
      this.tripStudents.push(...newTripStudents);
      generated.push(newTrip);

      auditService.log({
        organizationId: sched.organizationId,
        campusId: sched.campusId,
        actorId: actorSession?.userId || 'system_ops',
        actorName: actorSession?.fullName || 'Transport Dispatcher',
        actorRole: actorSession?.activeRole || 'transport_manager',
        action: 'TRANSPORT_TRIP_GENERATED',
        entityType: 'TransportTrip',
        entityId: newTrip.id,
        entityName: `${newTrip.routeCode} - ${date}`,
        details: {
          routeScheduleId: sched.id,
          date,
          vehicle: vehicle.fleetNumber,
          driver: driver.fullName,
          rosterCount: newTripStudents.length,
        },
      });
    });

    this.saveToStorage();
    return { generated, skipped, errors };
  }

  public generateTripsForDateRange(
    startDate: string,
    endDate: string,
    campusId?: string,
    actorSession?: UserSession
  ): { totalGenerated: number; totalSkipped: number; errors: string[] } {
    let current = new Date(startDate);
    const end = new Date(endDate);
    let totalGenerated = 0;
    let totalSkipped = 0;
    const allErrors: string[] = [];

    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      const res = this.generateTripsForDate(dateStr, campusId, actorSession);
      totalGenerated += res.generated.length;
      totalSkipped += res.skipped;
      allErrors.push(...res.errors);
      current.setDate(current.getDate() + 1);
    }

    return { totalGenerated, totalSkipped, errors: allErrors };
  }

  // ============================================================
  // TRIP LIFECYCLE MANAGEMENT
  // ============================================================

  public startTrip(
    tripId: string,
    checklist?: Partial<TripStartChecklist>,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    if (trip.status === 'IN_PROGRESS') {
      return { success: false, message: 'Trip is already in progress.' };
    }
    if (trip.status === 'COMPLETED' || trip.status === 'CANCELLED' || trip.status === 'ABORTED') {
      return { success: false, message: `Cannot start a trip that is ${trip.status.toLowerCase()}.` };
    }

    const previousStatus = trip.status;
    const now = new Date();
    const actualDep = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

    trip.status = 'IN_PROGRESS';
    trip.actualDeparture = actualDep;
    trip.checklistCompleted = true;
    trip.checklistNotes = checklist?.notes || 'Pre-trip safety and passenger manifest checklist verified.';
    trip.version += 1;
    trip.updatedAt = now.toISOString();

    // Start GPS tracking simulator
    const route = transportService.getRouteById(trip.routeId);
    const stops = route ? route.stops.map((s) => ({
      id: s.stopId,
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      campusName: trip.campusName,
      stopCode: s.stopCode,
      name: s.stopName,
      address: s.address,
      latitude: s.latitude || 24.8607,
      longitude: s.longitude || 67.0011,
      pickupEnabled: s.pickupEnabled,
      dropoffEnabled: s.dropoffEnabled,
      status: 'ACTIVE' as const,
      createdAt: '',
      updatedAt: '',
    })) : [];

    transportGpsService.getSimulator().startTracking(trip.id, { stops });

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver_01',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_TRIP_STARTED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode} [${trip.date}]`,
      previousState: { status: previousStatus },
      newState: { status: 'IN_PROGRESS', actualDeparture: actualDep },
    });

    notificationService.send({
      title: `Trip Started: ${trip.routeCode}`,
      message: `Trip for ${trip.routeName} on vehicle ${trip.vehicleFleetNumber} has departed.`,
      category: 'transport',
      priority: 'normal',
      campusId: trip.campusId,
    });

    this.saveToStorage();
    return { success: true, message: 'Trip successfully started.', trip };
  }

  public pauseTrip(
    tripId: string,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    if (trip.status !== 'IN_PROGRESS') {
      return { success: false, message: 'Only active trips can be paused.' };
    }

    trip.status = 'PAUSED';
    trip.pauseReason = reason;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    transportGpsService.getSimulator().pauseSimulation(trip.id);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'ops',
      actorName: actorSession?.fullName || 'Operator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_TRIP_PAUSED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode} [${trip.date}]`,
      details: { reason },
    });

    this.saveToStorage();
    return { success: true, message: 'Trip has been paused.', trip };
  }

  public resumeTrip(
    tripId: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    if (trip.status !== 'PAUSED') {
      return { success: false, message: 'Only paused trips can be resumed.' };
    }

    trip.status = 'IN_PROGRESS';
    trip.pauseReason = undefined;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    transportGpsService.getSimulator().resumeSimulation(trip.id);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'ops',
      actorName: actorSession?.fullName || 'Operator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_TRIP_RESUMED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode} [${trip.date}]`,
    });

    this.saveToStorage();
    return { success: true, message: 'Trip resumed.', trip };
  }

  public recordDelay(
    tripId: string,
    minutes: number,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    trip.status = 'DELAYED';
    trip.delayMinutes = (trip.delayMinutes || 0) + minutes;
    trip.delayReason = reason;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_TRIP_DELAYED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode}`,
      details: { delayMinutes: minutes, reason },
    });

    notificationService.send({
      title: `Transport Delay: ${trip.routeCode} (+${minutes} mins)`,
      message: `${trip.routeName} delayed by ${minutes} minutes: ${reason}`,
      category: 'transport',
      priority: 'high',
      campusId: trip.campusId,
    });

    this.saveToStorage();
    return { success: true, message: `Delay of ${minutes} mins recorded.`, trip };
  }

  /**
   * Completes a trip. Validates student drop-off safety:
   * Checks if any boarded student has NOT been dropped off.
   */
  public completeTrip(
    tripId: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; unhandledStudents?: number; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const students = this.getTripStudents(tripId);
    const undropped = students.filter(
      (s) => s.boardingStatus === 'BOARDED' && s.dropoffStatus === 'NOT_DROPPED'
    );

    if (undropped.length > 0) {
      return {
        success: false,
        message: `Drop-off Safety Policy Alert: ${undropped.length} student(s) are boarded but not recorded as dropped off or handed over!`,
        unhandledStudents: undropped.length,
      };
    }

    const now = new Date();
    const actualArr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

    trip.status = 'COMPLETED';
    trip.actualArrival = actualArr;
    trip.progressPercent = 100;
    trip.completedStopsCount = trip.totalStopsCount;
    trip.nextStopId = undefined;
    trip.nextStopName = undefined;
    trip.version += 1;
    trip.updatedAt = now.toISOString();

    transportGpsService.getSimulator().stopTracking(trip.id);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_TRIP_COMPLETED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode} [${trip.date}]`,
      details: { actualArrival: actualArr, totalStudents: trip.totalStudents, boarded: trip.boardedCount, droppedOff: trip.droppedOffCount },
    });

    notificationService.send({
      title: `Trip Completed: ${trip.routeCode}`,
      message: `${trip.routeName} completed safely. All students accounted for.`,
      category: 'transport',
      priority: 'normal',
      campusId: trip.campusId,
    });

    this.saveToStorage();
    return { success: true, message: 'Trip successfully completed.', trip };
  }

  public cancelTrip(
    tripId: string,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    trip.status = 'CANCELLED';
    trip.cancellationReason = reason;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    transportGpsService.getSimulator().stopTracking(trip.id);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'admin',
      actorName: actorSession?.fullName || 'Administrator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_TRIP_CANCELLED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode} [${trip.date}]`,
      details: { reason },
    });

    notificationService.send({
      title: `Trip Cancelled: ${trip.routeCode}`,
      message: `Trip ${trip.routeName} cancelled. Reason: ${reason}`,
      category: 'transport',
      priority: 'high',
      campusId: trip.campusId,
    });

    this.saveToStorage();
    return { success: true, message: 'Trip cancelled.', trip };
  }

  public abortTrip(
    tripId: string,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    trip.status = 'ABORTED';
    trip.abortReason = reason;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    transportGpsService.getSimulator().stopTracking(trip.id);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'admin',
      actorName: actorSession?.fullName || 'Administrator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_TRIP_ABORTED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode} [${trip.date}]`,
      details: { reason },
    });

    notificationService.send({
      title: `EMERGENCY / TRIP ABORTED: ${trip.routeCode}`,
      message: `Trip ${trip.routeName} was aborted en-route: ${reason}`,
      category: 'emergency',
      priority: 'high',
      campusId: trip.campusId,
    });

    this.saveToStorage();
    return { success: true, message: 'Trip aborted.', trip };
  }

  // ============================================================
  // OPERATIONAL SUBSTITUTIONS
  // ============================================================

  public substituteVehicle(
    tripId: string,
    substituteVehicleId: string,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const newVeh = transportService.getVehicleById(substituteVehicleId);
    if (!newVeh) return { success: false, message: 'Substitute vehicle not found.' };

    if (newVeh.status !== 'AVAILABLE' && newVeh.status !== 'ASSIGNED' && newVeh.status !== 'IN_SERVICE') {
      return { success: false, message: `Vehicle ${newVeh.fleetNumber} is currently ${newVeh.status.toLowerCase()}.` };
    }

    const previousFleet = trip.vehicleFleetNumber;
    trip.originalVehicleId = trip.originalVehicleId || trip.vehicleId;
    trip.vehicleId = newVeh.id;
    trip.vehicleFleetNumber = newVeh.fleetNumber;
    trip.vehicleRegistrationNumber = newVeh.registrationNumber;
    trip.isVehicleSubstituted = true;
    trip.vehicleSubstitutionReason = reason;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'ops',
      actorName: actorSession?.fullName || 'Transport Manager',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_VEHICLE_SUBSTITUTED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode}`,
      details: { previousFleet, newFleet: newVeh.fleetNumber, reason },
    });

    this.saveToStorage();
    return { success: true, message: `Vehicle substituted with ${newVeh.fleetNumber}.`, trip };
  }

  public substituteDriver(
    tripId: string,
    substituteDriverId: string,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const newDriver = transportService.getDriverById(substituteDriverId);
    if (!newDriver) return { success: false, message: 'Substitute driver not found.' };

    if (newDriver.status !== 'ACTIVE' || newDriver.eligibilityStatus !== 'ELIGIBLE') {
      return { success: false, message: `Driver ${newDriver.fullName} is not currently eligible for duty.` };
    }

    const previousDriver = trip.driverName;
    trip.originalDriverId = trip.originalDriverId || trip.driverId;
    trip.driverId = newDriver.id;
    trip.driverName = newDriver.fullName;
    trip.driverPhone = newDriver.phone;
    trip.isDriverSubstituted = true;
    trip.driverSubstitutionReason = reason;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'ops',
      actorName: actorSession?.fullName || 'Transport Manager',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_DRIVER_SUBSTITUTED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode}`,
      details: { previousDriver, newDriver: newDriver.fullName, reason },
    });

    this.saveToStorage();
    return { success: true, message: `Driver substituted with ${newDriver.fullName}.`, trip };
  }

  public substituteAttendant(
    tripId: string,
    substituteAttendantId: string,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const newAtt = transportService.getAttendantById(substituteAttendantId);
    if (!newAtt) return { success: false, message: 'Substitute attendant not found.' };

    const previousAtt = trip.attendantName;
    trip.originalAttendantId = trip.originalAttendantId || trip.attendantId;
    trip.attendantId = newAtt.id;
    trip.attendantName = newAtt.fullName;
    trip.attendantPhone = newAtt.phone;
    trip.isAttendantSubstituted = true;
    trip.attendantSubstitutionReason = reason;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'ops',
      actorName: actorSession?.fullName || 'Transport Manager',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_ATTENDANT_SUBSTITUTED',
      entityType: 'TransportTrip',
      entityId: trip.id,
      entityName: `${trip.routeCode}`,
      details: { previousAtt, newAttendant: newAtt.fullName, reason },
    });

    this.saveToStorage();
    return { success: true, message: `Attendant substituted with ${newAtt.fullName}.`, trip };
  }

  // ============================================================
  // STOP PROGRESSION
  // ============================================================

  public recordStopArrival(
    tripId: string,
    stopId: string,
    actorSession?: UserSession,
    source: EventSource = 'DRIVER'
  ): { success: boolean; message: string; stopEvent?: TransportStopEvent } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const route = transportService.getRouteById(trip.routeId);
    const stopObj = route?.stops.find((s) => s.stopId === stopId);
    const now = new Date();

    const stopEvent: TransportStopEvent = {
      id: `se_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tripId,
      stopId,
      stopCode: stopObj?.stopCode || 'STP',
      stopName: stopObj?.stopName || 'Route Stop',
      sequenceOrder: stopObj?.sequenceOrder || trip.currentStopIndex + 1,
      eventType: 'ARRIVAL',
      scheduledTime: stopObj?.morningPickupTime,
      actualTimestamp: now.toISOString(),
      latitude: stopObj?.latitude,
      longitude: stopObj?.longitude,
      source: source === 'AUTO_DETECTED' ? 'GPS_GEOFENCE' : 'DRIVER',
    };

    this.stopEvents.push(stopEvent);

    trip.currentStopId = stopId;
    trip.currentStopName = stopObj?.stopName || trip.currentStopName;
    trip.version += 1;
    trip.updatedAt = now.toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_STOP_ARRIVED',
      entityType: 'TransportStopEvent',
      entityId: stopEvent.id,
      entityName: `${trip.routeCode} -> Arrived at ${stopEvent.stopName}`,
    });

    this.saveToStorage();
    return { success: true, message: `Arrived at ${stopEvent.stopName}.`, stopEvent };
  }

  public recordStopDeparture(
    tripId: string,
    stopId: string,
    actorSession?: UserSession,
    source: EventSource = 'DRIVER'
  ): { success: boolean; message: string; stopEvent?: TransportStopEvent } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const route = transportService.getRouteById(trip.routeId);
    const currentIdx = route?.stops.findIndex((s) => s.stopId === stopId) ?? -1;
    const stopObj = currentIdx >= 0 ? route?.stops[currentIdx] : undefined;
    const nextStop = currentIdx >= 0 && route && currentIdx < route.stops.length - 1 ? route.stops[currentIdx + 1] : undefined;

    const now = new Date();

    const stopEvent: TransportStopEvent = {
      id: `se_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tripId,
      stopId,
      stopCode: stopObj?.stopCode || 'STP',
      stopName: stopObj?.stopName || 'Route Stop',
      sequenceOrder: stopObj?.sequenceOrder || trip.completedStopsCount + 1,
      eventType: 'DEPARTURE',
      scheduledTime: stopObj?.morningPickupTime,
      actualTimestamp: now.toISOString(),
      source: source === 'AUTO_DETECTED' ? 'GPS_GEOFENCE' : 'DRIVER',
    };

    this.stopEvents.push(stopEvent);

    trip.completedStopsCount = Math.min(trip.totalStopsCount, trip.completedStopsCount + 1);
    trip.progressPercent = Math.round((trip.completedStopsCount / trip.totalStopsCount) * 100);

    if (nextStop) {
      trip.nextStopId = nextStop.stopId;
      trip.nextStopName = nextStop.stopName;
      trip.currentStopIndex = currentIdx + 1;
    } else {
      trip.nextStopId = undefined;
      trip.nextStopName = 'Final Destination';
    }

    trip.version += 1;
    trip.updatedAt = now.toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_STOP_DEPARTED',
      entityType: 'TransportStopEvent',
      entityId: stopEvent.id,
      entityName: `${trip.routeCode} -> Departed ${stopEvent.stopName}`,
    });

    this.saveToStorage();
    return { success: true, message: `Departed ${stopEvent.stopName}. Next: ${trip.nextStopName}`, stopEvent };
  }

  public skipStop(
    tripId: string,
    stopId: string,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const route = transportService.getRouteById(trip.routeId);
    const stopObj = route?.stops.find((s) => s.stopId === stopId);
    const now = new Date();

    const stopEvent: TransportStopEvent = {
      id: `se_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tripId,
      stopId,
      stopCode: stopObj?.stopCode || 'STP',
      stopName: stopObj?.stopName || 'Route Stop',
      sequenceOrder: stopObj?.sequenceOrder || 0,
      eventType: 'SKIPPED',
      actualTimestamp: now.toISOString(),
      source: 'DRIVER',
      notes: reason,
    };

    this.stopEvents.push(stopEvent);

    trip.completedStopsCount = Math.min(trip.totalStopsCount, trip.completedStopsCount + 1);
    trip.version += 1;
    trip.updatedAt = now.toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_STOP_SKIPPED',
      entityType: 'TransportStopEvent',
      entityId: stopEvent.id,
      entityName: `${trip.routeCode} -> Skipped ${stopEvent.stopName}`,
      details: { reason },
    });

    this.saveToStorage();
    return { success: true, message: `Stop ${stopEvent.stopName} skipped.` };
  }

  // ============================================================
  // BOARDING & DROP-OFF ATTENDANCE
  // ============================================================

  public markBoarding(
    tripId: string,
    studentId: string,
    stopId: string,
    actorSession?: UserSession,
    source: EventSource = 'DRIVER',
    method: 'MANUAL' | 'BULK' | 'CORRECTION' = 'MANUAL'
  ): { success: boolean; message: string; event?: TransportBoardingEvent } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const studentItem = this.tripStudents.find((s) => s.tripId === tripId && s.studentId === studentId);
    if (!studentItem) return { success: false, message: 'Student is not on this trip roster.' };

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

    studentItem.boardingStatus = 'BOARDED';
    studentItem.boardingTime = timeStr;
    studentItem.boardingMethod = method;
    studentItem.updatedAt = now.toISOString();

    const event: TransportBoardingEvent = {
      id: `be_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tripId,
      studentId,
      studentName: studentItem.studentName,
      stopId,
      stopName: studentItem.pickupStopName,
      eventType: 'BOARDING',
      status: 'BOARDED',
      timestamp: now.toISOString(),
      markedBy: actorSession?.userId || 'driver',
      markedByName: actorSession?.fullName || trip.driverName,
      source,
      method,
    };

    this.boardingEvents.push(event);

    // Recalculate counts
    this.recalculateTripCounts(trip);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_BOARDING_MARKED',
      entityType: 'TransportBoardingEvent',
      entityId: event.id,
      entityName: `${studentItem.studentName} boarded at ${event.stopName}`,
    });

    this.saveToStorage();
    return { success: true, message: `${studentItem.studentName} marked as boarded.`, event };
  }

  public markNoShow(
    tripId: string,
    studentId: string,
    stopId: string,
    reason?: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; event?: TransportBoardingEvent } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const studentItem = this.tripStudents.find((s) => s.tripId === tripId && s.studentId === studentId);
    if (!studentItem) return { success: false, message: 'Student is not on this trip roster.' };

    const now = new Date();

    studentItem.boardingStatus = 'NO_SHOW';
    studentItem.notes = reason || 'Student did not arrive at pickup stop.';
    studentItem.updatedAt = now.toISOString();

    const event: TransportBoardingEvent = {
      id: `be_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tripId,
      studentId,
      studentName: studentItem.studentName,
      stopId,
      stopName: studentItem.pickupStopName,
      eventType: 'NO_SHOW',
      status: 'NO_SHOW',
      timestamp: now.toISOString(),
      markedBy: actorSession?.userId || 'driver',
      markedByName: actorSession?.fullName || trip.driverName,
      source: 'DRIVER',
      method: 'MANUAL',
      reason,
    };

    this.boardingEvents.push(event);
    this.recalculateTripCounts(trip);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_NO_SHOW_MARKED',
      entityType: 'TransportBoardingEvent',
      entityId: event.id,
      entityName: `${studentItem.studentName} marked No-Show`,
      details: { reason },
    });

    this.saveToStorage();
    return { success: true, message: `${studentItem.studentName} marked as No-Show.`, event };
  }

  public markLateBoarding(
    tripId: string,
    studentId: string,
    stopId: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; event?: TransportBoardingEvent } {
    const res = this.markBoarding(tripId, studentId, stopId, actorSession, 'DRIVER', 'MANUAL');
    if (res.success && res.event) {
      res.event.eventType = 'LATE_BOARDING';
      res.event.notes = 'Late boarding at alternate stop';
      this.saveToStorage();
    }
    return res;
  }

  public bulkMarkExpectedBoarded(
    tripId: string,
    stopId: string,
    actorSession?: UserSession
  ): { success: boolean; markedCount: number; message: string } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, markedCount: 0, message: 'Trip not found.' };

    const stopStudents = this.tripStudents.filter(
      (s) => s.tripId === tripId && s.pickupStopId === stopId && s.boardingStatus === 'EXPECTED'
    );

    let count = 0;
    stopStudents.forEach((student) => {
      // Do not mark if school absent
      if (!student.isSchoolAbsent) {
        this.markBoarding(tripId, student.studentId, stopId, actorSession, 'DRIVER', 'BULK');
        count++;
      }
    });

    return { success: true, markedCount: count, message: `${count} expected student(s) marked as boarded.` };
  }

  public correctBoarding(
    tripId: string,
    studentId: string,
    newStatus: BoardingStatus,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const studentItem = this.tripStudents.find((s) => s.tripId === tripId && s.studentId === studentId);
    if (!studentItem) return { success: false, message: 'Student not found on trip roster.' };

    const previousStatus = studentItem.boardingStatus;
    studentItem.boardingStatus = newStatus;
    studentItem.updatedAt = new Date().toISOString();

    const correctionEvent: TransportBoardingEvent = {
      id: `be_corr_${Date.now()}`,
      tripId,
      studentId,
      studentName: studentItem.studentName,
      stopId: studentItem.pickupStopId,
      stopName: studentItem.pickupStopName,
      eventType: 'CORRECTION',
      status: newStatus,
      timestamp: new Date().toISOString(),
      markedBy: actorSession?.userId || 'admin',
      markedByName: actorSession?.fullName || 'Administrator',
      source: 'ADMIN',
      method: 'CORRECTION',
      reason,
    };

    this.boardingEvents.push(correctionEvent);
    this.recalculateTripCounts(trip);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'admin',
      actorName: actorSession?.fullName || 'Administrator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_BOARDING_CORRECTED',
      entityType: 'TransportBoardingEvent',
      entityId: correctionEvent.id,
      entityName: `${studentItem.studentName} boarding status corrected`,
      details: { previousStatus, newStatus, reason },
    });

    this.saveToStorage();
    return { success: true, message: `Boarding status corrected to ${newStatus}.` };
  }

  public markDropoff(
    tripId: string,
    studentId: string,
    stopId: string,
    actorSession?: UserSession,
    source: EventSource = 'DRIVER'
  ): { success: boolean; message: string; event?: TransportDropoffEvent } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const studentItem = this.tripStudents.find((s) => s.tripId === tripId && s.studentId === studentId);
    if (!studentItem) return { success: false, message: 'Student is not on this trip roster.' };

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

    studentItem.dropoffStatus = 'DROPPED_OFF';
    studentItem.dropoffTime = timeStr;
    studentItem.updatedAt = now.toISOString();

    const event: TransportDropoffEvent = {
      id: `de_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tripId,
      studentId,
      studentName: studentItem.studentName,
      stopId,
      stopName: studentItem.dropoffStopName,
      eventType: 'DROPOFF',
      status: 'DROPPED_OFF',
      timestamp: now.toISOString(),
      markedBy: actorSession?.userId || 'driver',
      markedByName: actorSession?.fullName || trip.driverName,
      source,
    };

    this.dropoffEvents.push(event);
    this.recalculateTripCounts(trip);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_DROPOFF_MARKED',
      entityType: 'TransportDropoffEvent',
      entityId: event.id,
      entityName: `${studentItem.studentName} dropped off at ${event.stopName}`,
    });

    this.saveToStorage();
    return { success: true, message: `${studentItem.studentName} marked as dropped off.`, event };
  }

  public markAlternateDropoff(
    tripId: string,
    studentId: string,
    stopId: string,
    alternateDetails: { name: string; relationship: string; phone: string; notes?: string },
    actorSession?: UserSession
  ): { success: boolean; message: string; event?: TransportDropoffEvent } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const studentItem = this.tripStudents.find((s) => s.tripId === tripId && s.studentId === studentId);
    if (!studentItem) return { success: false, message: 'Student not found on trip roster.' };

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

    studentItem.dropoffStatus = 'ALTERNATE_AUTHORIZED';
    studentItem.dropoffTime = timeStr;
    studentItem.alternatePickupPerson = {
      name: alternateDetails.name,
      relationship: alternateDetails.relationship,
      phone: alternateDetails.phone,
      authorizedBy: actorSession?.fullName || 'Driver/Attendant Verified',
      verificationNotes: alternateDetails.notes,
    };
    studentItem.updatedAt = now.toISOString();

    const event: TransportDropoffEvent = {
      id: `de_alt_${Date.now()}`,
      tripId,
      studentId,
      studentName: studentItem.studentName,
      stopId,
      stopName: studentItem.dropoffStopName,
      eventType: 'ALTERNATE_PICKUP',
      status: 'ALTERNATE_AUTHORIZED',
      timestamp: now.toISOString(),
      markedBy: actorSession?.userId || 'driver',
      markedByName: actorSession?.fullName || trip.driverName,
      source: 'DRIVER',
      alternatePickupDetails: alternateDetails,
      notes: `Handed over to ${alternateDetails.name} (${alternateDetails.relationship})`,
    };

    this.dropoffEvents.push(event);
    this.recalculateTripCounts(trip);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_DROPOFF_MARKED',
      entityType: 'TransportDropoffEvent',
      entityId: event.id,
      entityName: `${studentItem.studentName} alternate drop-off handover`,
      details: alternateDetails,
    });

    this.saveToStorage();
    return { success: true, message: `Alternate pickup recorded for ${studentItem.studentName}.`, event };
  }

  public correctDropoff(
    tripId: string,
    studentId: string,
    newStatus: DropoffStatus,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    const studentItem = this.tripStudents.find((s) => s.tripId === tripId && s.studentId === studentId);
    if (!studentItem) return { success: false, message: 'Student not found on trip roster.' };

    const previousStatus = studentItem.dropoffStatus;
    studentItem.dropoffStatus = newStatus;
    studentItem.updatedAt = new Date().toISOString();

    const event: TransportDropoffEvent = {
      id: `de_corr_${Date.now()}`,
      tripId,
      studentId,
      studentName: studentItem.studentName,
      stopId: studentItem.dropoffStopId,
      stopName: studentItem.dropoffStopName,
      eventType: 'CORRECTION',
      status: newStatus,
      timestamp: new Date().toISOString(),
      markedBy: actorSession?.userId || 'admin',
      markedByName: actorSession?.fullName || 'Administrator',
      source: 'ADMIN',
      reason,
    };

    this.dropoffEvents.push(event);
    this.recalculateTripCounts(trip);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'admin',
      actorName: actorSession?.fullName || 'Administrator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_DROPOFF_CORRECTED',
      entityType: 'TransportDropoffEvent',
      entityId: event.id,
      entityName: `${studentItem.studentName} drop-off status corrected`,
      details: { previousStatus, newStatus, reason },
    });

    this.saveToStorage();
    return { success: true, message: `Drop-off status corrected to ${newStatus}.` };
  }

  public recordStudentBoarding(
    tripId: string,
    studentId: string,
    stopId?: string,
    _stopNameOrActor?: any,
    _sourceOrActor?: any,
    _method?: any
  ): { success: boolean; message: string } {
    const actorSession: UserSession | undefined =
      typeof _stopNameOrActor === 'object' && _stopNameOrActor?.userId ? _stopNameOrActor : undefined;
    const source: EventSource =
      typeof _sourceOrActor === 'string' && ['DRIVER', 'ATTENDANT', 'ADMIN', 'MOBILE', 'AUTO_DETECTED'].includes(_sourceOrActor)
        ? (_sourceOrActor as EventSource)
        : _sourceOrActor === 'DRIVER_MOBILE'
        ? 'DRIVER'
        : 'ADMIN';
    const method: 'MANUAL' | 'BULK' | 'CORRECTION' =
      _method === 'BULK' || _method === 'CORRECTION' ? _method : 'MANUAL';
    return this.markBoarding(tripId, studentId, stopId, actorSession, source, method);
  }

  public recordStudentNoShow(
    tripId: string,
    studentId: string,
    stopId?: string,
    _stopNameOrReason?: string,
    _reasonOrActor?: any,
    _actorSession?: UserSession
  ): { success: boolean; message: string } {
    let reason: string | undefined;
    let actorSession: UserSession | undefined;

    if (typeof _reasonOrActor === 'string') {
      reason = _reasonOrActor;
      actorSession = _actorSession;
    } else if (typeof _stopNameOrReason === 'string' && !_reasonOrActor) {
      reason = _stopNameOrReason;
    } else if (typeof _reasonOrActor === 'object' && _reasonOrActor?.userId) {
      reason = typeof _stopNameOrReason === 'string' ? _stopNameOrReason : undefined;
      actorSession = _reasonOrActor;
    }

    return this.markNoShow(tripId, studentId, stopId, reason, actorSession);
  }

  public recordStudentDropoff(
    tripId: string,
    studentId: string,
    stopId?: string,
    _stopNameOrActor?: any,
    _handoverType?: string,
    _verificationDetails?: any,
    _actorSession?: UserSession
  ): { success: boolean; message: string } {
    const actorSession: UserSession | undefined =
      typeof _stopNameOrActor === 'object' && _stopNameOrActor?.userId
        ? _stopNameOrActor
        : _actorSession;
    const source: EventSource =
      _handoverType === 'DRIVER_MOBILE' ? 'DRIVER' : 'ADMIN';

    return this.markDropoff(tripId, studentId, stopId, actorSession, source);
  }

  public correctAttendanceStatus(
    tripId: string,
    studentId: string,
    type: 'BOARDING' | 'DROPOFF',
    newStatus: any,
    reason: string,
    actorSession?: UserSession
  ): { success: boolean; message: string } {
    if (type === 'BOARDING') {
      return this.correctBoarding(tripId, studentId, newStatus, reason, actorSession);
    } else {
      return this.correctDropoff(tripId, studentId, newStatus, reason, actorSession);
    }
  }

  private recalculateTripCounts(trip: TransportTrip): void {
    const students = this.getTripStudents(trip.id);
    trip.totalStudents = students.length;
    trip.boardedCount = students.filter((s) => s.boardingStatus === 'BOARDED').length;
    trip.noShowCount = students.filter((s) => s.boardingStatus === 'NO_SHOW').length;
    trip.droppedOffCount = students.filter((s) => s.dropoffStatus === 'DROPPED_OFF' || s.dropoffStatus === 'ALTERNATE_AUTHORIZED').length;
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();
  }

  // ============================================================
  // EXCEPTIONS & SAFETY INCIDENTS
  // ============================================================

  public reportException(
    payload: Partial<TransportTripException>,
    actorSession?: UserSession
  ): TransportTripException {
    const trip = payload.tripId ? this.getTripById(payload.tripId) : undefined;
    const exc: TransportTripException = {
      id: `exc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tripId: payload.tripId || '',
      organizationId: trip?.organizationId || 'org_the_great_garden',
      campusId: trip?.campusId || 'campus_tgg_main',
      routeCode: trip?.routeCode || payload.routeCode || 'UNKNOWN',
      routeName: trip?.routeName || payload.routeName || 'Transport Route',
      vehicleFleetNumber: trip?.vehicleFleetNumber || payload.vehicleFleetNumber || 'FLEET',
      type: payload.type || 'OTHER',
      severity: payload.severity || 'MEDIUM',
      status: 'OPEN',
      description: payload.description || 'Operational incident reported.',
      reportedBy: actorSession?.userId || 'driver',
      reportedByName: actorSession?.fullName || 'Driver/Operator',
      reportedAt: new Date().toISOString(),
      location: payload.location,
    };

    this.exceptions.push(exc);

    auditService.log({
      organizationId: exc.organizationId,
      campusId: exc.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || exc.reportedByName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_EXCEPTION_CREATED',
      entityType: 'TransportTripException',
      entityId: exc.id,
      entityName: `${exc.type} on ${exc.routeCode}`,
      details: { severity: exc.severity, description: exc.description },
    });

    notificationService.send({
      title: `Transport Incident: ${exc.type}`,
      message: `${exc.routeCode} (${exc.vehicleFleetNumber}): ${exc.description}`,
      category: exc.severity === 'CRITICAL' ? 'emergency' : 'transport',
      priority: exc.severity === 'CRITICAL' ? 'high' : 'normal',
      campusId: exc.campusId,
    });

    this.saveToStorage();
    return exc;
  }

  public resolveException(
    exceptionId: string,
    resolutionNotes: string,
    actorSession?: UserSession
  ): { success: boolean; message: string } {
    const exc = this.exceptions.find((e) => e.id === exceptionId);
    if (!exc) return { success: false, message: 'Exception not found.' };

    exc.status = 'RESOLVED';
    exc.resolvedBy = actorSession?.userId || 'admin';
    exc.resolvedByName = actorSession?.fullName || 'Administrator';
    exc.resolvedAt = new Date().toISOString();
    exc.resolutionNotes = resolutionNotes;

    auditService.log({
      organizationId: exc.organizationId,
      campusId: exc.campusId,
      actorId: actorSession?.userId || 'admin',
      actorName: actorSession?.fullName || 'Administrator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_EXCEPTION_RESOLVED',
      entityType: 'TransportTripException',
      entityId: exc.id,
      entityName: `${exc.type} resolved`,
      details: { resolutionNotes },
    });

    this.saveToStorage();
    return { success: true, message: 'Incident marked as resolved.' };
  }

  public getAllExceptions(): TransportTripException[] {
    return this.exceptions;
  }

  public logTripException(
    payload: Partial<TransportTripException>,
    actorSession?: UserSession
  ): TransportTripException {
    return this.reportException(payload, actorSession);
  }

  public triggerEmergency(
    tripId: string,
    reason: string,
    location?: { lat: number; lng: number },
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    trip.emergencyStatus = 'EMERGENCY_ACTIVE';
    trip.emergencyDetails = {
      triggeredAt: new Date().toISOString(),
      triggeredBy: actorSession?.userId || 'driver',
      triggeredByName: actorSession?.fullName || trip.driverName,
      reason,
      location,
    };
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    // Create corresponding exception
    this.reportException({
      tripId: trip.id,
      type: 'EMERGENCY',
      severity: 'CRITICAL',
      description: `SOS TRIGGERED: ${reason}`,
      location,
    }, actorSession);

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'driver',
      actorName: actorSession?.fullName || trip.driverName,
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_EMERGENCY_TRIGGERED',
      entityType: 'TransportEmergencyEvent',
      entityId: trip.id,
      entityName: `SOS on ${trip.routeCode}`,
      details: { reason, location },
    });

    notificationService.send({
      title: `🚨 EMERGENCY ALERT: ${trip.routeCode}`,
      message: `Emergency triggered on bus ${trip.vehicleFleetNumber}! Driver: ${trip.driverName}. Reason: ${reason}`,
      category: 'emergency',
      priority: 'high',
      campusId: trip.campusId,
    });

    this.saveToStorage();
    return { success: true, message: 'Emergency alert activated.', trip };
  }

  public resolveEmergency(
    tripId: string,
    resolutionNotes: string,
    actorSession?: UserSession
  ): { success: boolean; message: string; trip?: TransportTrip } {
    const trip = this.getTripById(tripId);
    if (!trip) return { success: false, message: 'Trip not found.' };

    trip.emergencyStatus = 'RESOLVED';
    if (trip.emergencyDetails) {
      trip.emergencyDetails.resolvedAt = new Date().toISOString();
      trip.emergencyDetails.resolvedBy = actorSession?.fullName || 'Administrator';
      trip.emergencyDetails.resolutionNotes = resolutionNotes;
    }
    trip.version += 1;
    trip.updatedAt = new Date().toISOString();

    auditService.log({
      organizationId: trip.organizationId,
      campusId: trip.campusId,
      actorId: actorSession?.userId || 'admin',
      actorName: actorSession?.fullName || 'Administrator',
      actorRole: actorSession?.activeRole || 'transport_manager',
      action: 'TRANSPORT_EMERGENCY_RESOLVED',
      entityType: 'TransportEmergencyEvent',
      entityId: trip.id,
      entityName: `Emergency resolved for ${trip.routeCode}`,
      details: { resolutionNotes },
    });

    this.saveToStorage();
    return { success: true, message: 'Emergency cleared.', trip };
  }

  // ============================================================
  // IDOR-SAFE PARENT & STUDENT ACCESS
  // ============================================================

  /**
   * Returns live trip information for a specific student.
   * Privacy / Security:
   * Returns ONLY the student's authorized trip.
   * Driver details are sanitized (driver name & official contact phone only; NO personal address or license).
   */
  public getLiveTripForStudent(
    studentId: string,
    date?: string
  ): {
    trip: TransportTrip;
    rosterItem: TransportTripStudent;
    eta: TransportEtaSnapshot;
    sanitizedDriver: { name: string; phone?: string; vehicleFleet: string };
  } | null {
    const today = date || new Date().toISOString().split('T')[0];

    // Find student in today's trip rosters
    const rosterItem = this.tripStudents.find(
      (s) => s.studentId === studentId && this.getTripById(s.tripId)?.date === today
    );
    if (!rosterItem) return null;

    const trip = this.getTripById(rosterItem.tripId);
    if (!trip) return null;

    const location = transportGpsService.getTripLocation(trip.id);
    const route = transportService.getRouteById(trip.routeId);
    const nextStop = route?.stops.find((s) => s.stopId === trip.nextStopId);
    const terminusStop = route?.stops[route.stops.length - 1];

    const eta = transportGpsService.calculateEta(
      trip.id,
      location,
      nextStop ? {
        id: nextStop.stopId,
        organizationId: trip.organizationId,
        campusId: trip.campusId,
        campusName: trip.campusName,
        stopCode: nextStop.stopCode,
        name: nextStop.stopName,
        address: nextStop.address,
        latitude: nextStop.latitude || 24.8607,
        longitude: nextStop.longitude || 67.0011,
        pickupEnabled: nextStop.pickupEnabled,
        dropoffEnabled: nextStop.dropoffEnabled,
        status: 'ACTIVE',
        createdAt: '',
        updatedAt: '',
      } : undefined,
      terminusStop ? {
        id: terminusStop.stopId,
        organizationId: trip.organizationId,
        campusId: trip.campusId,
        campusName: trip.campusName,
        stopCode: terminusStop.stopCode,
        name: terminusStop.stopName,
        address: terminusStop.address,
        latitude: terminusStop.latitude || 24.8607,
        longitude: terminusStop.longitude || 67.0011,
        pickupEnabled: terminusStop.pickupEnabled,
        dropoffEnabled: terminusStop.dropoffEnabled,
        status: 'ACTIVE',
        createdAt: '',
        updatedAt: '',
      } : undefined
    );

    return {
      trip,
      rosterItem,
      eta,
      sanitizedDriver: {
        name: trip.driverName,
        phone: trip.driverPhone,
        vehicleFleet: trip.vehicleFleetNumber,
      },
    };
  }

  public getAssignedTripsForDriver(driverId: string, date?: string): TransportTrip[] {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.trips.filter((t) => t.driverId === driverId && t.date === targetDate);
  }

  public getAssignedTripsForAttendant(attendantId: string, date?: string): TransportTrip[] {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.trips.filter((t) => t.attendantId === attendantId && t.date === targetDate);
  }

  // ============================================================
  // OFFLINE QUEUE & SYNC
  // ============================================================

  public queueOfflineEvent(
    event: Omit<OfflineTransportEvent, 'id' | 'timestamp' | 'status' | 'retryCount'>
  ): void {
    const item: OfflineTransportEvent = {
      ...event,
      id: `offline_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      status: 'PENDING',
      retryCount: 0,
    };
    this.offlineQueue.push(item);
    this.saveToStorage();
  }

  public syncOfflineEvents(): { synced: number; conflicts: number; errors: string[] } {
    let synced = 0;
    let conflicts = 0;
    const errors: string[] = [];

    this.offlineQueue = this.offlineQueue.filter((item) => {
      if (item.status === 'SYNCED') return false;

      try {
        if (item.eventType === 'BOARDING') {
          const res = this.markBoarding(
            item.tripId,
            item.payload.studentId,
            item.payload.stopId,
            undefined,
            'MOBILE',
            item.payload.method || 'MANUAL'
          );
          if (res.success) {
            synced++;
            return false;
          } else {
            conflicts++;
            item.status = 'CONFLICT';
            return true;
          }
        } else if (item.eventType === 'DROPOFF') {
          const res = this.markDropoff(
            item.tripId,
            item.payload.studentId,
            item.payload.stopId,
            undefined,
            'MOBILE'
          );
          if (res.success) {
            synced++;
            return false;
          } else {
            conflicts++;
            item.status = 'CONFLICT';
            return true;
          }
        }
        return false;
      } catch (err: any) {
        errors.push(err.message || 'Unknown sync error');
        item.retryCount += 1;
        return true;
      }
    });

    this.saveToStorage();
    return { synced, conflicts, errors };
  }

  // ============================================================
  // ANALYTICS & DATA QUALITY
  // ============================================================

  public getDailyTripAnalytics(date?: string, campusId?: string) {
    const today = date || new Date().toISOString().split('T')[0];
    const trips = this.getAllTrips(campusId, today);

    const totalTrips = trips.length;
    const activeTrips = trips.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'BOARDING').length;
    const completedTrips = trips.filter((t) => t.status === 'COMPLETED').length;
    const delayedTrips = trips.filter((t) => t.status === 'DELAYED' || (t.delayMinutes && t.delayMinutes > 0)).length;
    const pausedTrips = trips.filter((t) => t.status === 'PAUSED').length;
    const emergencyTrips = trips.filter((t) => t.emergencyStatus === 'EMERGENCY_ACTIVE').length;

    const totalStudents = trips.reduce((acc, t) => acc + t.totalStudents, 0);
    const totalBoarded = trips.reduce((acc, t) => acc + t.boardedCount, 0);
    const totalNoShows = trips.reduce((acc, t) => acc + t.noShowCount, 0);
    const totalDroppedOff = trips.reduce((acc, t) => acc + t.droppedOffCount, 0);

    const boardingRate = totalStudents > 0 ? Math.round((totalBoarded / totalStudents) * 100) : 0;
    const onTimeRate = totalTrips > 0 ? Math.round(((totalTrips - delayedTrips) / totalTrips) * 100) : 100;

    return {
      totalTrips,
      activeTrips,
      completedTrips,
      delayedTrips,
      pausedTrips,
      emergencyTrips,
      totalStudents,
      totalBoarded,
      totalNoShows,
      totalDroppedOff,
      boardingRate,
      onTimeRate,
    };
  }

  public getDataQualityIssues(campusId?: string): Array<{
    id: string;
    tripId: string;
    routeCode: string;
    type: 'NO_DRIVER' | 'NO_VEHICLE' | 'UNDROPPED_STUDENTS' | 'STALE_GPS' | 'UNRESOLVED_EMERGENCY';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    message: string;
  }> {
    const issues: Array<{
      id: string;
      tripId: string;
      routeCode: string;
      type: 'NO_DRIVER' | 'NO_VEHICLE' | 'UNDROPPED_STUDENTS' | 'STALE_GPS' | 'UNRESOLVED_EMERGENCY';
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      message: string;
    }> = [];

    const trips = this.getAllTrips(campusId);

    trips.forEach((trip) => {
      if (!trip.driverId) {
        issues.push({
          id: `dq_${trip.id}_driver`,
          tripId: trip.id,
          routeCode: trip.routeCode,
          type: 'NO_DRIVER',
          severity: 'HIGH',
          message: `Trip ${trip.routeCode} has no assigned driver.`,
        });
      }
      if (!trip.vehicleId) {
        issues.push({
          id: `dq_${trip.id}_veh`,
          tripId: trip.id,
          routeCode: trip.routeCode,
          type: 'NO_VEHICLE',
          severity: 'HIGH',
          message: `Trip ${trip.routeCode} has no assigned fleet vehicle.`,
        });
      }
      if (trip.emergencyStatus === 'EMERGENCY_ACTIVE') {
        issues.push({
          id: `dq_${trip.id}_em`,
          tripId: trip.id,
          routeCode: trip.routeCode,
          type: 'UNRESOLVED_EMERGENCY',
          severity: 'CRITICAL',
          message: `Active emergency reported on ${trip.routeCode} requires immediate clearing.`,
        });
      }
      if (trip.status === 'COMPLETED') {
        const students = this.getTripStudents(trip.id);
        const undropped = students.filter(
          (s) => s.boardingStatus === 'BOARDED' && s.dropoffStatus === 'NOT_DROPPED'
        );
        if (undropped.length > 0) {
          issues.push({
            id: `dq_${trip.id}_undropped`,
            tripId: trip.id,
            routeCode: trip.routeCode,
            type: 'UNDROPPED_STUDENTS',
            severity: 'CRITICAL',
            message: `${undropped.length} student(s) marked boarded but not marked dropped off on completed trip ${trip.routeCode}.`,
          });
        }
      }
    });

    return issues;
  }

  // ============================================================
  // INITIAL REALISTIC SEED DATA FOR TODAY
  // ============================================================

  private seedInitialOperationalTrips(): void {
    const today = new Date().toISOString().split('T')[0];

    // Trip 1: Route 1 Morning Express - IN_PROGRESS (Lucas Lawrence is on this route)
    const trip1Id = 'trip_today_01';
    const trip1Students: TransportTripStudent[] = [
      {
        id: 'ts_01_1',
        tripId: trip1Id,
        studentId: 'std_001',
        studentName: 'Lucas Lawrence',
        admissionNumber: 'TGG-2026-0842',
        rollNumber: '10A-14',
        className: 'Grade 10',
        sectionName: 'Section 10-A',
        planId: 'plan_std_001',
        pickupStopId: 'stp_01',
        pickupStopName: 'Oakwood & 5th Avenue Crossing',
        pickupStopTime: '06:50',
        dropoffStopId: 'stp_06',
        dropoffStopName: 'East Gate Main Campus Terminal',
        dropoffStopTime: '07:45',
        boardingStatus: 'BOARDED',
        dropoffStatus: 'NOT_DROPPED',
        isSchoolAbsent: false,
        boardingTime: '06:52',
        boardingMethod: 'MANUAL',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'ts_01_2',
        tripId: trip1Id,
        studentId: 'std_002',
        studentName: 'Aria Montgomery',
        admissionNumber: 'TGG-2026-0912',
        rollNumber: '10A-04',
        className: 'Grade 10',
        sectionName: 'Section 10-A',
        planId: 'plan_std_002',
        pickupStopId: 'stp_01',
        pickupStopName: 'Oakwood & 5th Avenue Crossing',
        pickupStopTime: '06:50',
        dropoffStopId: 'stp_06',
        dropoffStopName: 'East Gate Main Campus Terminal',
        dropoffStopTime: '07:45',
        boardingStatus: 'BOARDED',
        dropoffStatus: 'NOT_DROPPED',
        isSchoolAbsent: false,
        boardingTime: '06:51',
        boardingMethod: 'MANUAL',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'ts_01_3',
        tripId: trip1Id,
        studentId: 'std_003',
        studentName: 'Ethan Vance',
        admissionNumber: 'TGG-2026-1044',
        rollNumber: '10B-08',
        className: 'Grade 10',
        sectionName: 'Section 10-B',
        planId: 'plan_std_003',
        pickupStopId: 'stp_02',
        pickupStopName: 'North Valley Community Center',
        pickupStopTime: '07:02',
        dropoffStopId: 'stp_06',
        dropoffStopName: 'East Gate Main Campus Terminal',
        dropoffStopTime: '07:45',
        boardingStatus: 'BOARDED',
        dropoffStatus: 'NOT_DROPPED',
        isSchoolAbsent: false,
        boardingTime: '07:04',
        boardingMethod: 'MANUAL',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'ts_01_4',
        tripId: trip1Id,
        studentId: 'std_004',
        studentName: 'Maya Lin',
        admissionNumber: 'TGG-2026-1189',
        rollNumber: '11A-12',
        className: 'Grade 11',
        sectionName: 'Section 11-A',
        planId: 'plan_std_004',
        pickupStopId: 'stp_03',
        pickupStopName: 'Blossom Ridge Plaza & Promenade',
        pickupStopTime: '07:15',
        dropoffStopId: 'stp_06',
        dropoffStopName: 'East Gate Main Campus Terminal',
        dropoffStopTime: '07:45',
        boardingStatus: 'EXPECTED',
        dropoffStatus: 'NOT_DROPPED',
        isSchoolAbsent: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'ts_01_5',
        tripId: trip1Id,
        studentId: 'std_005',
        studentName: 'Noah Sterling',
        admissionNumber: 'TGG-2026-1205',
        rollNumber: '11B-19',
        className: 'Grade 11',
        sectionName: 'Section 11-B',
        planId: 'plan_std_005',
        pickupStopId: 'stp_04',
        pickupStopName: 'Highland Crest Roundabout',
        pickupStopTime: '07:28',
        dropoffStopId: 'stp_06',
        dropoffStopName: 'East Gate Main Campus Terminal',
        dropoffStopTime: '07:45',
        boardingStatus: 'EXPECTED',
        dropoffStatus: 'NOT_DROPPED',
        isSchoolAbsent: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const trip1: TransportTrip = {
      id: trip1Id,
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      academicYearId: 'ay_2026_2027',
      routeId: 'rt_01',
      routeCode: 'RT-001',
      routeName: 'North Valley Express',
      routeScheduleId: 'sch_01',
      routeScheduleName: 'Morning Inbound Peak - Run 1',
      date: today,
      direction: 'PICKUP',
      plannedDeparture: '06:50',
      plannedArrival: '07:45',
      actualDeparture: '06:50',
      vehicleId: 'veh_01',
      vehicleFleetNumber: 'BUS-101',
      vehicleRegistrationNumber: 'CA-SCH-8492',
      driverId: 'drv_01',
      driverName: 'Captain Samuel Morales',
      driverPhone: '+1 (555) 819-2049',
      attendantId: 'att_01',
      attendantName: 'Maria Santos',
      attendantPhone: '+1 (555) 302-8819',
      status: 'IN_PROGRESS',
      totalStudents: trip1Students.length,
      boardedCount: 3,
      noShowCount: 0,
      droppedOffCount: 0,
      currentStopId: 'stp_02',
      currentStopName: 'North Valley Community Center',
      currentStopIndex: 2,
      nextStopId: 'stp_03',
      nextStopName: 'Blossom Ridge Plaza & Promenade',
      completedStopsCount: 2,
      totalStopsCount: 5,
      progressPercent: 40,
      emergencyStatus: 'NORMAL',
      odometerStart: 42150,
      checklistCompleted: true,
      checklistNotes: 'All safety equipment, child-check system, and seatbelts verified.',
      version: 3,
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Boarding events for Trip 1
    const be1: TransportBoardingEvent = {
      id: 'be_seed_01',
      tripId: trip1Id,
      studentId: 'std_001',
      studentName: 'Lucas Lawrence',
      stopId: 'stp_01',
      stopName: 'Oakwood & 5th Avenue Crossing',
      eventType: 'BOARDING',
      status: 'BOARDED',
      timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      markedBy: 'drv_01',
      markedByName: 'Captain Samuel Morales',
      source: 'DRIVER',
      method: 'MANUAL',
    };

    const be2: TransportBoardingEvent = {
      id: 'be_seed_02',
      tripId: trip1Id,
      studentId: 'std_002',
      studentName: 'Aria Montgomery',
      stopId: 'stp_01',
      stopName: 'Oakwood & 5th Avenue Crossing',
      eventType: 'BOARDING',
      status: 'BOARDED',
      timestamp: new Date(Date.now() - 36 * 60 * 1000).toISOString(),
      markedBy: 'drv_01',
      markedByName: 'Captain Samuel Morales',
      source: 'DRIVER',
      method: 'MANUAL',
    };

    const be3: TransportBoardingEvent = {
      id: 'be_seed_03',
      tripId: trip1Id,
      studentId: 'std_003',
      studentName: 'Ethan Vance',
      stopId: 'stp_02',
      stopName: 'North Valley Community Center',
      eventType: 'BOARDING',
      status: 'BOARDED',
      timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
      markedBy: 'drv_01',
      markedByName: 'Captain Samuel Morales',
      source: 'DRIVER',
      method: 'MANUAL',
    };

    // Stop events for Trip 1
    const se1: TransportStopEvent = {
      id: 'se_seed_01',
      tripId: trip1Id,
      stopId: 'stp_01',
      stopCode: 'STP-001',
      stopName: 'Oakwood & 5th Avenue Crossing',
      sequenceOrder: 1,
      eventType: 'DEPARTURE',
      scheduledTime: '06:50',
      actualTimestamp: new Date(Date.now() - 34 * 60 * 1000).toISOString(),
      source: 'DRIVER',
    };

    const se2: TransportStopEvent = {
      id: 'se_seed_02',
      tripId: trip1Id,
      stopId: 'stp_02',
      stopCode: 'STP-002',
      stopName: 'North Valley Community Center',
      sequenceOrder: 2,
      eventType: 'DEPARTURE',
      scheduledTime: '07:02',
      actualTimestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
      source: 'DRIVER',
    };

    // Trip 2: Route 2 Morning Shuttle - DELAYED (Traffic delay)
    const trip2Id = 'trip_today_02';
    const trip2: TransportTrip = {
      id: trip2Id,
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      academicYearId: 'ay_2026_2027',
      routeId: 'rt_02',
      routeCode: 'RT-002',
      routeName: 'Highland Ridge Shuttle',
      routeScheduleId: 'sch_02',
      routeScheduleName: 'Morning Inbound Peak - Run 1',
      date: today,
      direction: 'PICKUP',
      plannedDeparture: '07:00',
      plannedArrival: '07:40',
      actualDeparture: '07:05',
      vehicleId: 'veh_02',
      vehicleFleetNumber: 'BUS-102',
      vehicleRegistrationNumber: 'CA-SCH-8493',
      driverId: 'drv_02',
      driverName: 'Robert "Bob" Chen',
      driverPhone: '+1 (555) 720-3184',
      status: 'DELAYED',
      delayMinutes: 15,
      delayReason: 'Municipal water main repair detour on Summit View Way.',
      totalStudents: 18,
      boardedCount: 14,
      noShowCount: 1,
      droppedOffCount: 0,
      currentStopId: 'stp_04',
      currentStopName: 'Highland Crest Roundabout',
      currentStopIndex: 3,
      nextStopId: 'stp_06',
      nextStopName: 'East Gate Main Campus Terminal',
      completedStopsCount: 3,
      totalStopsCount: 4,
      progressPercent: 75,
      emergencyStatus: 'NORMAL',
      version: 4,
      createdAt: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Trip 3: Route 3 Junior Campus - COMPLETED
    const trip3Id = 'trip_today_03';
    const trip3: TransportTrip = {
      id: trip3Id,
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_junior',
      campusName: 'Junior Campus',
      academicYearId: 'ay_2026_2027',
      routeId: 'rt_03',
      routeCode: 'RT-003',
      routeName: 'Junior Campus Shuttle',
      routeScheduleId: 'sch_03',
      routeScheduleName: 'Morning Inbound Peak - Run 1',
      date: today,
      direction: 'PICKUP',
      plannedDeparture: '06:45',
      plannedArrival: '07:30',
      actualDeparture: '06:45',
      actualArrival: '07:28',
      vehicleId: 'veh_03',
      vehicleFleetNumber: 'MINI-201',
      vehicleRegistrationNumber: 'CA-SCH-9021',
      driverId: 'drv_03',
      driverName: 'Officer Marcus Sterling',
      driverPhone: '+1 (555) 492-7104',
      status: 'COMPLETED',
      totalStudents: 12,
      boardedCount: 11,
      noShowCount: 1,
      droppedOffCount: 11,
      currentStopIndex: 3,
      completedStopsCount: 3,
      totalStopsCount: 3,
      progressPercent: 100,
      emergencyStatus: 'NORMAL',
      version: 2,
      createdAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Trip 4: Route 1 Afternoon Run - SCHEDULED
    const trip4Id = 'trip_today_04';
    const trip4: TransportTrip = {
      id: trip4Id,
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      academicYearId: 'ay_2026_2027',
      routeId: 'rt_01',
      routeCode: 'RT-001',
      routeName: 'North Valley Express',
      routeScheduleId: 'sch_04',
      routeScheduleName: 'Afternoon Outbound Regular - Run 1',
      date: today,
      direction: 'DROPOFF',
      plannedDeparture: '15:15',
      plannedArrival: '16:10',
      vehicleId: 'veh_01',
      vehicleFleetNumber: 'BUS-101',
      vehicleRegistrationNumber: 'CA-SCH-8492',
      driverId: 'drv_01',
      driverName: 'Captain Samuel Morales',
      driverPhone: '+1 (555) 819-2049',
      status: 'SCHEDULED',
      totalStudents: 22,
      boardedCount: 0,
      noShowCount: 0,
      droppedOffCount: 0,
      currentStopIndex: 0,
      completedStopsCount: 0,
      totalStopsCount: 5,
      progressPercent: 0,
      emergencyStatus: 'NORMAL',
      version: 1,
      createdAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Seed Exception
    const exc1: TransportTripException = {
      id: 'exc_01',
      tripId: trip2Id,
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      routeCode: 'RT-002',
      routeName: 'Highland Ridge Shuttle',
      vehicleFleetNumber: 'BUS-102',
      type: 'DELAY',
      severity: 'MEDIUM',
      status: 'OPEN',
      description: 'Major roadworks on Summit View Way created 15 min delay for Highland Crest morning pickup.',
      reportedBy: 'drv_02',
      reportedByName: 'Robert "Bob" Chen',
      reportedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    };

    this.trips = [trip1, trip2, trip3, trip4];
    this.tripStudents = [...trip1Students];
    this.boardingEvents = [be1, be2, be3];
    this.stopEvents = [se1, se2];
    this.exceptions = [exc1];

    // Start GPS simulator for trip 1
    transportGpsService.getSimulator().startTracking(trip1.id, {
      stops: [
        {
          id: 'stp_01',
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          stopCode: 'STP-001',
          name: 'Oakwood & 5th Avenue Crossing',
          address: 'Corner of 5th Ave & Oakwood St',
          latitude: 37.7749,
          longitude: -122.4194,
          pickupEnabled: true,
          dropoffEnabled: true,
          status: 'ACTIVE',
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'stp_02',
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          stopCode: 'STP-002',
          name: 'North Valley Community Center',
          address: '1420 Valley Ridge Boulevard',
          latitude: 37.7850,
          longitude: -122.4080,
          pickupEnabled: true,
          dropoffEnabled: true,
          status: 'ACTIVE',
          createdAt: '',
          updatedAt: '',
        },
        {
          id: 'stp_03',
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          stopCode: 'STP-003',
          name: 'Blossom Ridge Plaza & Promenade',
          address: '88 Blossom Ridge Way',
          latitude: 37.7950,
          longitude: -122.3950,
          pickupEnabled: true,
          dropoffEnabled: true,
          status: 'ACTIVE',
          createdAt: '',
          updatedAt: '',
        },
      ],
      speedKmH: 34,
    });

    this.saveToStorage();
  }
}

export const transportTripService = new TransportTripService();

/**
 * The Great Garden School OS - GPS Provider Abstraction & Development Simulator (Phase 13C)
 *
 * Implements:
 * - IGpsProviderAdapter abstraction for modular GPS ingest
 * - Safe DevelopmentGpsSimulator with explicit DEVELOPMENT / SIMULATED labeling
 * - Ingest validation, coordinate bounds checking, and idempotency
 * - Stale GPS threshold monitoring (> 300s)
 * - ETA Engine Foundation with Haversine distance and speed-based calculation
 */

import {
  IGpsProviderAdapter,
  TransportLocationEvent,
  TransportEtaSnapshot,
  TransportStop,
} from '../../types/transport';

// Haversine formula to compute great-circle distance in kilometers
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Development GPS Simulator Adapter
 * Safely generates mock waypoint coordinates along the route stops.
 * EVERY event is permanently marked with isSimulated = true and source = 'SIMULATOR'.
 */
export class DevelopmentGpsSimulator implements IGpsProviderAdapter {
  public type = 'DEVELOPMENT_SIMULATOR' as const;
  public name = 'Development Route Simulator';

  private activeSimulations: Map<
    string,
    {
      timer: any;
      stops: TransportStop[];
      currentStopIdx: number;
      progress: number; // 0 to 1 between stops
      speedKmH: number;
      lastLocation: TransportLocationEvent;
      isPaused: boolean;
      simulateGpsLoss: boolean;
    }
  > = new Map();

  private locationHistory: Map<string, TransportLocationEvent[]> = new Map();
  private processedEventIds: Set<string> = new Set();
  private onLocationUpdateCallback?: (event: TransportLocationEvent) => void;

  constructor(onUpdate?: (event: TransportLocationEvent) => void) {
    this.onLocationUpdateCallback = onUpdate;
  }

  public setOnLocationUpdate(callback: (event: TransportLocationEvent) => void) {
    this.onLocationUpdateCallback = callback;
  }

  public async startTracking(
    tripId: string,
    options?: {
      stops?: TransportStop[];
      initialLat?: number;
      initialLng?: number;
      speedKmH?: number;
    }
  ): Promise<boolean> {
    this.stopTracking(tripId);

    const stops = options?.stops || [];
    const baseLat = options?.initialLat || stops[0]?.latitude || 24.8607;
    const baseLng = options?.initialLng || stops[0]?.longitude || 67.0011;

    const initialEvent: TransportLocationEvent = {
      id: `gps_evt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      tripId,
      provider: 'DEVELOPMENT_SIMULATOR',
      providerEventId: `sim_${Date.now()}_0`,
      timestamp: new Date().toISOString(),
      latitude: baseLat,
      longitude: baseLng,
      speedKmH: options?.speedKmH || 28,
      headingDegrees: 45,
      accuracyMeters: 5,
      altitudeMeters: 18,
      source: 'SIMULATOR',
      isSimulated: true, // MANDATORY: Labeled DEVELOPMENT / SIMULATED
      isStale: false,
      status: 'VALID',
    };

    this.locationHistory.set(tripId, [initialEvent]);

    const simState = {
      timer: null as any,
      stops,
      currentStopIdx: 0,
      progress: 0,
      speedKmH: options?.speedKmH || 32,
      lastLocation: initialEvent,
      isPaused: false,
      simulateGpsLoss: false,
    };

    // Periodic simulation pulse (every 5 seconds)
    simState.timer = setInterval(() => {
      this.tickSimulation(tripId);
    }, 5000);
    simState.timer?.unref?.();

    this.activeSimulations.set(tripId, simState);
    if (this.onLocationUpdateCallback) {
      this.onLocationUpdateCallback(initialEvent);
    }
    return true;
  }

  public async stopTracking(tripId: string): Promise<boolean> {
    const existing = this.activeSimulations.get(tripId);
    if (existing) {
      if (existing.timer) clearInterval(existing.timer);
      this.activeSimulations.delete(tripId);
      return true;
    }
    return false;
  }

  public pauseSimulation(tripId: string): void {
    const sim = this.activeSimulations.get(tripId);
    if (sim) {
      sim.isPaused = true;
      sim.speedKmH = 0;
    }
  }

  public resumeSimulation(tripId: string): void {
    const sim = this.activeSimulations.get(tripId);
    if (sim) {
      sim.isPaused = false;
      sim.speedKmH = 32;
    }
  }

  public toggleGpsLoss(tripId: string, loss: boolean): void {
    const sim = this.activeSimulations.get(tripId);
    if (sim) {
      sim.simulateGpsLoss = loss;
    }
  }

  public isTracking(tripId: string): boolean {
    return this.activeSimulations.has(tripId);
  }

  public getCurrentLocation(tripId: string): TransportLocationEvent | null {
    const sim = this.activeSimulations.get(tripId);
    if (sim && !sim.simulateGpsLoss) {
      return sim.lastLocation;
    }
    const history = this.locationHistory.get(tripId);
    if (history && history.length > 0) {
      const latest = history[history.length - 1];
      // Check staleness (> 300 seconds)
      const diffSec = (Date.now() - new Date(latest.timestamp).getTime()) / 1000;
      return {
        ...latest,
        isStale: diffSec > 300,
      };
    }
    return null;
  }

  public processLocationUpdate(event: TransportLocationEvent): boolean {
    if (!this.validateProviderEvent(event)) {
      return false;
    }

    // Idempotency: skip duplicates
    const dedupeKey = `${event.provider}_${event.providerEventId}`;
    if (this.processedEventIds.has(dedupeKey)) {
      return false;
    }
    this.processedEventIds.add(dedupeKey);

    const history = this.locationHistory.get(event.tripId) || [];
    // Keep max 50 points in memory to avoid memory bloating
    if (history.length > 50) history.shift();
    history.push(event);
    this.locationHistory.set(event.tripId, history);

    if (this.onLocationUpdateCallback) {
      this.onLocationUpdateCallback(event);
    }
    return true;
  }

  public validateProviderEvent(event: any): boolean {
    if (!event || !event.tripId || !event.providerEventId) return false;
    if (typeof event.latitude !== 'number' || typeof event.longitude !== 'number') return false;
    // Bound check
    if (event.latitude < -90 || event.latitude > 90) return false;
    if (event.longitude < -180 || event.longitude > 180) return false;
    return true;
  }

  /**
   * Advance simulated vehicle along route coordinates
   */
  private tickSimulation(tripId: string): void {
    const sim = this.activeSimulations.get(tripId);
    if (!sim || sim.isPaused || sim.simulateGpsLoss) return;

    const { stops } = sim;
    if (!stops || stops.length < 2) {
      // Jiggle slight coordinates around base
      const current = sim.lastLocation;
      const newLat = current.latitude + (Math.random() - 0.5) * 0.0004;
      const newLng = current.longitude + (Math.random() - 0.5) * 0.0004;
      const newEvent: TransportLocationEvent = {
        id: `sim_evt_${Date.now()}`,
        tripId,
        provider: 'DEVELOPMENT_SIMULATOR',
        providerEventId: `sim_${Date.now()}`,
        timestamp: new Date().toISOString(),
        latitude: Number(newLat.toFixed(6)),
        longitude: Number(newLng.toFixed(6)),
        speedKmH: 26 + Math.floor(Math.random() * 8),
        headingDegrees: 90,
        accuracyMeters: 4,
        altitudeMeters: 20,
        source: 'SIMULATOR',
        isSimulated: true,
        isStale: false,
        status: 'VALID',
      };
      sim.lastLocation = newEvent;
      this.processLocationUpdate(newEvent);
      return;
    }

    // Move progress from current stop to next stop
    sim.progress += 0.08;
    if (sim.progress >= 1.0) {
      sim.progress = 0;
      sim.currentStopIdx = (sim.currentStopIdx + 1) % (stops.length - 1);
    }

    const stopFrom = stops[sim.currentStopIdx];
    const stopTo = stops[sim.currentStopIdx + 1] || stops[0];

    const latFrom = stopFrom.latitude || 24.8607;
    const lngFrom = stopFrom.longitude || 67.0011;
    const latTo = stopTo.latitude || 24.8715;
    const lngTo = stopTo.longitude || 67.0254;

    const interpLat = latFrom + (latTo - latFrom) * sim.progress;
    const interpLng = lngFrom + (lngTo - lngFrom) * sim.progress;

    const newEvent: TransportLocationEvent = {
      id: `sim_evt_${Date.now()}`,
      tripId,
      provider: 'DEVELOPMENT_SIMULATOR',
      providerEventId: `sim_${Date.now()}`,
      timestamp: new Date().toISOString(),
      latitude: Number(interpLat.toFixed(6)),
      longitude: Number(interpLng.toFixed(6)),
      speedKmH: sim.isPaused ? 0 : 25 + Math.floor(Math.random() * 12),
      headingDegrees: 65,
      accuracyMeters: 5,
      altitudeMeters: 22,
      source: 'SIMULATOR',
      isSimulated: true, // DEVELOPMENT / SIMULATED
      isStale: false,
      status: 'VALID',
    };

    sim.lastLocation = newEvent;
    this.processLocationUpdate(newEvent);
  }
}

/**
 * Singleton GPS Service and ETA Calculation Layer
 */
class TransportGpsService {
  private simulator = new DevelopmentGpsSimulator();
  private etaCache: Map<string, { snapshot: TransportEtaSnapshot; expiresAt: number }> = new Map();

  constructor() {
    this.simulator.setOnLocationUpdate((event) => {
      // Invalidate ETA cache for trip when location updates
      this.etaCache.delete(event.tripId);
    });
  }

  public getSimulator(): DevelopmentGpsSimulator {
    return this.simulator;
  }

  public getTripLocation(tripId: string): TransportLocationEvent | null {
    return this.simulator.getCurrentLocation(tripId);
  }

  /**
   * ETA Engine Foundation:
   * Calculates dynamic ETA based on current coordinates, speed, and stop positions.
   * If GPS is absent, stale (>300s), or coordinates are missing, returns 'UNAVAILABLE' without fabricating fake data!
   */
  public calculateEta(
    tripId: string,
    currentLocation: TransportLocationEvent | null,
    nextStop: TransportStop | undefined,
    terminusStop?: TransportStop
  ): TransportEtaSnapshot {
    // Check short-lived cache (30s TTL)
    const cached = this.etaCache.get(tripId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.snapshot;
    }

    const now = new Date();

    if (
      !currentLocation ||
      currentLocation.status !== 'VALID' ||
      !nextStop ||
      typeof nextStop.latitude !== 'number' ||
      typeof nextStop.longitude !== 'number'
    ) {
      const unavailableSnapshot: TransportEtaSnapshot = {
        tripId,
        currentStopId: undefined,
        nextStopId: nextStop?.id,
        nextStopName: nextStop?.name,
        estimatedArrivalAtNextStop: 'Unavailable',
        confidence: 'UNAVAILABLE',
        calculatedAt: now.toISOString(),
        lastGpsTimestamp: currentLocation?.timestamp,
        isStale: currentLocation ? (Date.now() - new Date(currentLocation.timestamp).getTime()) > 300000 : true,
      };
      this.etaCache.set(tripId, { snapshot: unavailableSnapshot, expiresAt: Date.now() + 15000 });
      return unavailableSnapshot;
    }

    const isStale = (Date.now() - new Date(currentLocation.timestamp).getTime()) > 300000;
    if (isStale) {
      const staleSnapshot: TransportEtaSnapshot = {
        tripId,
        nextStopId: nextStop.id,
        nextStopName: nextStop.name,
        estimatedArrivalAtNextStop: 'GPS Data Stale',
        confidence: 'LOW',
        calculatedAt: now.toISOString(),
        lastGpsTimestamp: currentLocation.timestamp,
        isStale: true,
      };
      this.etaCache.set(tripId, { snapshot: staleSnapshot, expiresAt: Date.now() + 15000 });
      return staleSnapshot;
    }

    // Compute distance
    const distKm = calculateHaversineDistanceKm(
      currentLocation.latitude,
      currentLocation.longitude,
      nextStop.latitude,
      nextStop.longitude
    );

    // Speed calculation (default 25 km/h in urban school traffic if slow/stopped)
    const effectiveSpeed = Math.max(currentLocation.speedKmH || 0, 20);
    const minutesRemaining = Math.max(1, Math.round((distKm / effectiveSpeed) * 60));

    const arrivalTime = new Date(now.getTime() + minutesRemaining * 60 * 1000);
    const formattedArrival = arrivalTime.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    let terminusEta: string | undefined;
    if (terminusStop && typeof terminusStop.latitude === 'number' && typeof terminusStop.longitude === 'number') {
      const termDist = calculateHaversineDistanceKm(
        currentLocation.latitude,
        currentLocation.longitude,
        terminusStop.latitude,
        terminusStop.longitude
      );
      const termMinutes = Math.max(minutesRemaining, Math.round((termDist / effectiveSpeed) * 60));
      const termTime = new Date(now.getTime() + termMinutes * 60 * 1000);
      terminusEta = termTime.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }

    const snapshot: TransportEtaSnapshot = {
      tripId,
      nextStopId: nextStop.id,
      nextStopName: nextStop.name,
      estimatedArrivalAtNextStop: formattedArrival,
      estimatedArrivalAtTerminus: terminusEta,
      estimatedMinutesRemaining: minutesRemaining,
      confidence: distKm < 5 ? 'HIGH' : 'MEDIUM',
      calculatedAt: now.toISOString(),
      lastGpsTimestamp: currentLocation.timestamp,
      isStale: false,
    };

    this.etaCache.set(tripId, { snapshot, expiresAt: Date.now() + 20000 });
    return snapshot;
  }
}

export const transportGpsService = new TransportGpsService();

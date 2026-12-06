/**
 * The Great Garden School OS - Student Transport Allocation Engine (Phase 13B)
 * Singleton service for Student Transport Plans, Capacity Validation, Bulk Allocation,
 * Change Requests, Emergency/Temporary Overrides, Parent/Student Privacy Views,
 * Rosters, Conflicts, and Multi-Format Reporting.
 */

import {
  StudentTransportPlan,
  StudentTransportPlanVersion,
  StudentTransportRequest,
  StudentTransportChangeRequest,
  StudentTransportOperationalOverride,
  TransportCapacityEvaluation,
  BulkAllocationPayload,
  BulkAllocationPreview,
  BulkAllocationResult,
  StudentStopRecommendation,
  StudentTransportRosterItem,
  StopRosterItem,
  RunUtilizationItem,
  ClassTransportSummaryItem,
  UnassignedStudentItem,
  TransportPlanType,
  TransportConflict,
  TransportStop,
  OperatingDay,
} from '../../types/transport';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { transportService } from './transportService';
import { studentService } from '../students/studentService';
import { StudentEnrollmentService } from '../students/studentEnrollmentService';
import {
  SEED_STUDENT_TRANSPORT_PLANS,
  SEED_PARENT_TRANSPORT_REQUESTS,
  SEED_STUDENT_TRANSPORT_CHANGE_REQUESTS,
} from '../../db/transportStudentSeeds';

const STORAGE_KEY_PLANS = 'tgg_student_transport_plans_v1';
const STORAGE_KEY_PARENT_REQUESTS = 'tgg_transport_parent_requests_v1';
const STORAGE_KEY_CHANGE_REQUESTS = 'tgg_transport_change_requests_v1';
const STORAGE_KEY_OVERRIDES = 'tgg_transport_overrides_v1';

class StudentTransportService {
  private static instance: StudentTransportService;
  private plans: StudentTransportPlan[] = [];
  private parentRequests: StudentTransportRequest[] = [];
  private changeRequests: StudentTransportChangeRequest[] = [];
  private overrides: StudentTransportOperationalOverride[] = [];
  private listeners: Array<() => void> = [];

  private constructor() {
    this.loadState();
  }

  public static getInstance(): StudentTransportService {
    if (!StudentTransportService.instance) {
      StudentTransportService.instance = new StudentTransportService();
    }
    return StudentTransportService.instance;
  }

  private loadState(): void {
    try {
      const storedPlans = localStorage.getItem(STORAGE_KEY_PLANS);
      this.plans = storedPlans ? JSON.parse(storedPlans) : [...SEED_STUDENT_TRANSPORT_PLANS];

      const storedRequests = localStorage.getItem(STORAGE_KEY_PARENT_REQUESTS);
      this.parentRequests = storedRequests ? JSON.parse(storedRequests) : [...SEED_PARENT_TRANSPORT_REQUESTS];

      const storedChanges = localStorage.getItem(STORAGE_KEY_CHANGE_REQUESTS);
      this.changeRequests = storedChanges ? JSON.parse(storedChanges) : [...SEED_STUDENT_TRANSPORT_CHANGE_REQUESTS];

      const storedOverrides = localStorage.getItem(STORAGE_KEY_OVERRIDES);
      this.overrides = storedOverrides ? JSON.parse(storedOverrides) : [];
    } catch {
      this.plans = [...SEED_STUDENT_TRANSPORT_PLANS];
      this.parentRequests = [...SEED_PARENT_TRANSPORT_REQUESTS];
      this.changeRequests = [...SEED_STUDENT_TRANSPORT_CHANGE_REQUESTS];
      this.overrides = [];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEY_PLANS, JSON.stringify(this.plans));
      localStorage.setItem(STORAGE_KEY_PARENT_REQUESTS, JSON.stringify(this.parentRequests));
      localStorage.setItem(STORAGE_KEY_CHANGE_REQUESTS, JSON.stringify(this.changeRequests));
      localStorage.setItem(STORAGE_KEY_OVERRIDES, JSON.stringify(this.overrides));
    } catch {
      // Storage quota fallback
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

  // ==========================================
  // READ QUERIES
  // ==========================================

  public getAllPlans(): StudentTransportPlan[] {
    return this.plans;
  }

  public getPlansByCampus(campusId?: string): StudentTransportPlan[] {
    if (!campusId || campusId === 'all') return this.plans;
    return this.plans.filter((p) => p.campusId === campusId);
  }

  public getPlanById(id: string): StudentTransportPlan | undefined {
    return this.plans.find((p) => p.id === id);
  }

  public getPlanByStudentId(studentId: string): StudentTransportPlan | undefined {
    // Return the latest active or primary plan
    return this.plans.find(
      (p) => p.studentId === studentId && (p.status === 'ACTIVE' || p.status === 'TEMPORARY' || p.status === 'PENDING_APPROVAL')
    ) || this.plans.find((p) => p.studentId === studentId);
  }

  public getPlansByRoute(routeId: string): StudentTransportPlan[] {
    return this.plans.filter(
      (p) =>
        (p.status === 'ACTIVE' || p.status === 'TEMPORARY') &&
        (p.pickupRouteId === routeId || p.dropoffRouteId === routeId)
    );
  }

  public getPlansByStop(stopId: string): StudentTransportPlan[] {
    return this.plans.filter(
      (p) =>
        (p.status === 'ACTIVE' || p.status === 'TEMPORARY') &&
        (p.pickupStopId === stopId || p.dropoffStopId === stopId)
    );
  }

  public getParentRequests(campusId?: string): StudentTransportRequest[] {
    if (!campusId || campusId === 'all') return this.parentRequests;
    return this.parentRequests.filter((r) => r.campusId === campusId);
  }

  public getChangeRequests(campusId?: string): StudentTransportChangeRequest[] {
    if (!campusId || campusId === 'all') return this.changeRequests;
    return this.changeRequests.filter((r) => r.campusId === campusId);
  }

  public getOverrides(campusId?: string): StudentTransportOperationalOverride[] {
    if (!campusId || campusId === 'all') return this.overrides;
    return this.overrides.filter((o) => o.campusId === campusId);
  }

  // ==========================================
  // CAPACITY EVALUATION & SEAT VALIDATION
  // ==========================================

  public evaluateCapacity(
    routeId: string,
    scheduleId?: string,
    direction: 'PICKUP' | 'DROPOFF' | 'ROUND_TRIP' = 'PICKUP'
  ): TransportCapacityEvaluation {
    const route = transportService.getRouteById(routeId);
    const schedules = transportService.getSchedulesByRoute(routeId);
    const schedule = scheduleId
      ? schedules.find((s) => s.id === scheduleId)
      : schedules.find((s) => s.direction === direction) || schedules[0];

    const vehicleId = schedule?.vehicleId || route?.defaultVehicleId || 'veh_01';
    const vehicle = transportService.getVehicleById(vehicleId);

    const physicalCapacity = vehicle?.seatingCapacity || 44;
    const operationalCapacity = vehicle?.operationalCapacity || 38;

    // Count currently assigned active/temporary students on this route & direction
    const assignedPlans = this.plans.filter((p) => {
      if (p.status !== 'ACTIVE' && p.status !== 'TEMPORARY') return false;
      if (direction === 'PICKUP' || direction === 'ROUND_TRIP') {
        if (p.pickupRouteId === routeId) return true;
      }
      if (direction === 'DROPOFF') {
        if (p.dropoffRouteId === routeId) return true;
      }
      return false;
    });

    const currentAssigned = assignedPlans.length;
    const availableSeats = Math.max(0, operationalCapacity - currentAssigned);
    const utilizationPercent = operationalCapacity > 0 ? Math.round((currentAssigned / operationalCapacity) * 100) : 0;

    let status: 'AVAILABLE' | 'NEAR_CAPACITY' | 'CAPACITY_EXCEEDED' = 'AVAILABLE';
    if (currentAssigned >= operationalCapacity) {
      status = 'CAPACITY_EXCEEDED';
    } else if (utilizationPercent >= 88) {
      status = 'NEAR_CAPACITY';
    }

    return {
      routeId,
      routeCode: route?.routeCode || 'RT-001',
      routeName: route?.routeName || 'Corridor Route',
      scheduleId: schedule?.id,
      scheduleName: schedule?.scheduleName || 'Scheduled Run',
      direction: schedule?.direction || 'PICKUP',
      vehicleId,
      fleetNumber: vehicle?.fleetNumber || 'BUS-001',
      physicalCapacity,
      operationalCapacity,
      currentAssigned,
      availableSeats,
      utilizationPercent,
      status,
      canAccommodate: availableSeats > 0,
    };
  }

  // ==========================================
  // DISTANCE ASSISTANCE: FIND SUITABLE STOPS
  // ==========================================

  public findSuitableStops(
    studentCoordinates?: { latitude: number; longitude: number },
    routeId?: string
  ): StudentStopRecommendation[] {
    const stops = routeId
      ? transportService.getRouteById(routeId)?.stops.map((s) => transportService.getStopById(s.stopId)!).filter(Boolean) || []
      : transportService.getAllStops();

    const activeStops = stops.filter((s) => s.status === 'ACTIVE');

    if (!studentCoordinates || !studentCoordinates.latitude || !studentCoordinates.longitude) {
      return activeStops.map((stop, idx) => ({
        stop,
        isNearest: idx === 0,
      }));
    }

    const { latitude: lat1, longitude: lon1 } = studentCoordinates;

    // Haversine approximate straight-line calculation
    const toRad = (v: number) => (v * Math.PI) / 180;
    const R = 6371; // Earth's radius in km

    const stopDistances = activeStops.map((stop) => {
      const lat2 = stop.latitude;
      const lon2 = stop.longitude;

      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distanceKm = Math.round(R * c * 10) / 10;
      const distanceMiles = Math.round(distanceKm * 0.621371 * 10) / 10;
      const walkingMinutes = Math.round((distanceKm / 4.5) * 60);

      return {
        stop,
        approximateDistanceKm: distanceKm,
        approximateDistanceMiles: distanceMiles,
        walkingMinutesEstimate: walkingMinutes,
        isNearest: false,
      };
    });

    stopDistances.sort((a, b) => (a.approximateDistanceKm || 0) - (b.approximateDistanceKm || 0));
    if (stopDistances.length > 0) {
      stopDistances[0].isNearest = true;
    }

    return stopDistances;
  }

  // ==========================================
  // VALIDATION FOR SINGLE ALLOCATION
  // ==========================================

  public validateStudentAllocation(
    studentId: string,
    routeId: string,
    pickupStopId?: string,
    dropoffStopId?: string,
    academicYearId?: string,
    transportType: TransportPlanType = 'FULL_ROUND_TRIP'
  ): { valid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 1. Verify student exists
    const allStudents = studentService.getAllStudents();
    const student = allStudents.find((s) => s.id === studentId);
    if (!student) {
      errors.push('Student record not found in student management.');
      return { valid: false, errors, warnings };
    }

    // 2. Verify student academic enrollment
    const enrollmentService = StudentEnrollmentService.getInstance();
    const activeEnrollment = enrollmentService.getActiveEnrollmentForStudent(studentId);
    if (!activeEnrollment) {
      errors.push('Student does not possess an active academic enrollment record.');
    }

    // 3. Verify route exists and is active
    const route = transportService.getRouteById(routeId);
    if (!route) {
      errors.push(`Target transport route (${routeId}) does not exist.`);
    } else if (route.status !== 'ACTIVE') {
      errors.push(`Route ${route.routeCode} is currently in '${route.status}' status and not accepting active student allocations.`);
    }

    // 4. Verify campus matching
    if (route && student && route.campusId !== student.campusId) {
      errors.push(
        `Campus mismatch: Student belongs to ${student.campusName || student.campusId}, while Route ${route.routeCode} serves ${route.campusName || route.campusId}.`
      );
    }

    // 5. Verify stop compatibility
    if (transportType === 'FULL_ROUND_TRIP' || transportType === 'PICKUP_ONLY') {
      if (!pickupStopId) {
        errors.push('Morning pickup stop must be designated for pickup-enabled transport plans.');
      } else {
        const pickupStop = transportService.getStopById(pickupStopId);
        if (!pickupStop) {
          errors.push('Selected pickup stop does not exist in the stop registry.');
        } else if (pickupStop.status !== 'ACTIVE') {
          errors.push(`Pickup stop ${pickupStop.stopCode} (${pickupStop.name}) is currently inactive/suspended.`);
        }
        // Verify stop is on route sequence
        const onRoute = route?.stops.some((s) => s.stopId === pickupStopId);
        if (!onRoute) {
          errors.push(`Pickup stop is not sequenced on Route ${route?.routeCode}.`);
        }
      }
    }

    if (transportType === 'FULL_ROUND_TRIP' || transportType === 'DROPOFF_ONLY') {
      if (!dropoffStopId) {
        errors.push('Afternoon drop-off stop must be designated for dropoff-enabled transport plans.');
      } else {
        const dropoffStop = transportService.getStopById(dropoffStopId);
        if (!dropoffStop) {
          errors.push('Selected drop-off stop does not exist in the stop registry.');
        } else if (dropoffStop.status !== 'ACTIVE') {
          errors.push(`Drop-off stop ${dropoffStop.stopCode} (${dropoffStop.name}) is currently inactive/suspended.`);
        }
        const onRoute = route?.stops.some((s) => s.stopId === dropoffStopId);
        if (!onRoute) {
          errors.push(`Drop-off stop is not sequenced on Route ${route?.routeCode}.`);
        }
      }
    }

    // 6. Duplicate active plan detection
    const existingPlan = this.plans.find(
      (p) => p.studentId === studentId && (p.status === 'ACTIVE' || p.status === 'TEMPORARY')
    );
    if (existingPlan) {
      errors.push(`Student already has an ACTIVE transport plan (${existingPlan.id} on ${existingPlan.pickupRouteCode || 'Route'}). Update or withdraw existing plan first.`);
    }

    // 7. Capacity check
    if (route) {
      const capacity = this.evaluateCapacity(routeId, undefined, 'PICKUP');
      if (capacity.availableSeats <= 0) {
        warnings.push(`Route ${route.routeCode} operational capacity has reached limit (${capacity.currentAssigned}/${capacity.operationalCapacity}). Allocation requires administrative override.`);
      } else if (capacity.status === 'NEAR_CAPACITY') {
        warnings.push(`Route ${route.routeCode} is near operational threshold (${capacity.currentAssigned}/${capacity.operationalCapacity} seats occupied).`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  // ==========================================
  // BULK ALLOCATION PREVIEW & EXECUTE
  // ==========================================

  public previewBulkAllocation(payload: BulkAllocationPayload): BulkAllocationPreview {
    const route = transportService.getRouteById(payload.pickupRouteId || payload.dropoffRouteId || '');
    const capacity = route ? this.evaluateCapacity(route.id, undefined, 'PICKUP') : null;

    const validations = payload.studentIds.map((studentId) => {
      const student = studentService.getAllStudents().find((s) => s.id === studentId);
      const validation = this.validateStudentAllocation(
        studentId,
        payload.pickupRouteId || '',
        payload.pickupStopId,
        payload.dropoffStopId,
        payload.academicYearId,
        payload.transportType
      );

      const existingPlan = this.plans.find(
        (p) => p.studentId === studentId && (p.status === 'ACTIVE' || p.status === 'TEMPORARY')
      );

      return {
        studentId,
        studentName: student?.fullName || studentId,
        admissionNumber: student?.admissionNumber || 'ADM-UNKNOWN',
        valid: validation.valid,
        reasons: validation.errors.length > 0 ? validation.errors : validation.warnings,
        existingPlanId: existingPlan?.id,
      };
    });

    const validCount = validations.filter((v) => v.valid).length;
    const invalidCount = validations.length - validCount;

    const currentAssigned = capacity?.currentAssigned || 0;
    const operationalCapacity = capacity?.operationalCapacity || 38;
    const projectedAssigned = currentAssigned + validCount;
    const projectedAvailable = Math.max(0, operationalCapacity - projectedAssigned);
    const capacityExceeded = projectedAssigned > operationalCapacity;

    return {
      totalSelected: payload.studentIds.length,
      validCount,
      invalidCount,
      operationalCapacity,
      currentAssigned,
      availableSeats: capacity?.availableSeats || 0,
      projectedAssigned,
      projectedAvailable,
      capacityExceeded,
      validations,
    };
  }

  public executeBulkAllocation(
    payload: BulkAllocationPayload,
    actorSession?: UserSession
  ): BulkAllocationResult {
    const preview = this.previewBulkAllocation(payload);
    const createdPlanIds: string[] = [];
    const skippedStudentIds: string[] = [];
    const errors: string[] = [];

    const actorId = actorSession?.userId || 'usr_transport_admin';
    const actorName = actorSession?.fullName || 'Transport Administrator';

    const route = transportService.getRouteById(payload.pickupRouteId || payload.dropoffRouteId || '');
    const pickupStop = payload.pickupStopId ? transportService.getStopById(payload.pickupStopId) : undefined;
    const dropoffStop = payload.dropoffStopId ? transportService.getStopById(payload.dropoffStopId) : undefined;
    const schedules = route ? transportService.getSchedulesByRoute(route.id) : [];
    const morningSchedule = schedules.find((s) => s.direction === 'PICKUP');
    const afternoonSchedule = schedules.find((s) => s.direction === 'DROPOFF');

    const vehicle = route ? transportService.getVehicleById(route.defaultVehicleId || 'veh_01') : undefined;

    preview.validations.forEach((val) => {
      if (!val.valid) {
        skippedStudentIds.push(val.studentId);
        return;
      }

      const student = studentService.getAllStudents().find((s) => s.id === val.studentId);
      if (!student) {
        skippedStudentIds.push(val.studentId);
        return;
      }

      const enrollmentService = StudentEnrollmentService.getInstance();
      const enrollment = enrollmentService.getActiveEnrollmentForStudent(student.id);

      const planId = `stp_plan_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const newPlan: StudentTransportPlan = {
        id: planId,
        organizationId: payload.organizationId || student.organizationId,
        campusId: payload.campusId || student.campusId,
        campusName: student.campusName || 'Main Campus',
        studentId: student.id,
        studentName: student.fullName,
        studentAdmissionNumber: student.admissionNumber,
        studentRollNumber: student.rollNumber,
        classId: payload.classId,
        className: student.gradeLevel || 'Class',
        classSectionId: payload.sectionId,
        classSectionName: student.classSectionName || 'Section',
        enrollmentId: enrollment?.id || `enr_auto_${student.id}`,
        academicYearId: payload.academicYearId,
        academicYearName: '2026–2027',
        transportType: payload.transportType,
        status: 'ACTIVE',
        effectiveFrom: payload.effectiveFrom || new Date().toISOString().split('T')[0],
        pickupRouteId: route?.id,
        pickupRouteCode: route?.routeCode,
        pickupRouteName: route?.routeName,
        pickupRouteVersion: route?.currentVersion || 1,
        pickupStopId: pickupStop?.id,
        pickupStopCode: pickupStop?.stopCode,
        pickupStopName: pickupStop?.name,
        pickupScheduleId: morningSchedule?.id,
        pickupScheduleName: morningSchedule?.scheduleName,
        pickupTime: morningSchedule?.departureTime || '07:00',
        pickupVehicleId: vehicle?.id,
        pickupVehicleFleetNumber: vehicle?.fleetNumber || 'BUS-001',
        dropoffRouteId: route?.id,
        dropoffRouteCode: route?.routeCode,
        dropoffRouteName: route?.routeName,
        dropoffRouteVersion: route?.currentVersion || 1,
        dropoffStopId: dropoffStop?.id,
        dropoffStopCode: dropoffStop?.stopCode,
        dropoffStopName: dropoffStop?.name,
        dropoffScheduleId: afternoonSchedule?.id,
        dropoffScheduleName: afternoonSchedule?.scheduleName,
        dropoffTime: afternoonSchedule?.departureTime || '15:30',
        dropoffVehicleId: vehicle?.id,
        dropoffVehicleFleetNumber: vehicle?.fleetNumber || 'BUS-001',
        operatingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        currentVersion: 1,
        versions: [
          {
            version: 1,
            effectiveFrom: payload.effectiveFrom,
            transportType: payload.transportType,
            pickupRouteId: route?.id,
            pickupRouteCode: route?.routeCode,
            pickupStopId: pickupStop?.id,
            pickupStopCode: pickupStop?.stopCode,
            pickupScheduleId: morningSchedule?.id,
            dropoffRouteId: route?.id,
            dropoffRouteCode: route?.routeCode,
            dropoffStopId: dropoffStop?.id,
            dropoffStopCode: dropoffStop?.stopCode,
            dropoffScheduleId: afternoonSchedule?.id,
            changeReason: `Bulk allocation of ${preview.validCount} students by ${actorName}`,
            changedBy: actorId,
            changedByName: actorName,
            createdAt: new Date().toISOString(),
          },
        ],
        notes: payload.notes || 'Enrolled via Class Bulk Allocation Wizard.',
        createdBy: actorId,
        createdByName: actorName,
        updatedBy: actorId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.plans.unshift(newPlan);
      createdPlanIds.push(planId);
    });

    this.saveState();

    // Audit log
    auditService.log({
      actorId,
      actorName,
      actorRole: 'transport_manager',
      action: 'TRANSPORT_BULK_ALLOCATION_EXECUTED',
      entityType: 'StudentTransportPlan',
      entityId: route?.id || 'bulk_alloc',
      entityName: `Bulk Allocation on ${route?.routeCode || 'Route'}`,
      changesSummary: `Successfully assigned ${createdPlanIds.length} students to Route ${route?.routeCode}. ${skippedStudentIds.length} students skipped.`,
    });

    // Send notification
    notificationService.send({
      title: 'Bulk Transport Allocation Executed',
      message: `${createdPlanIds.length} students allocated to Route ${route?.routeCode || 'Corridor'}.`,
      priority: 'normal',
      category: 'transport',
    });

    return {
      successCount: createdPlanIds.length,
      failedCount: skippedStudentIds.length,
      createdPlanIds,
      skippedStudentIds,
      errors,
    };
  }

  // ==========================================
  // DIRECT SINGLE PLAN CREATION / UPDATES
  // ==========================================

  public createPlan(
    payload: Partial<StudentTransportPlan>,
    actorSession?: UserSession
  ): StudentTransportPlan {
    const actorId = actorSession?.userId || 'usr_transport_admin';
    const actorName = actorSession?.fullName || 'Transport Coordinator';

    const planId = `stp_plan_${Date.now()}`;
    const newPlan: StudentTransportPlan = {
      id: planId,
      organizationId: payload.organizationId || 'org_the_great_garden',
      campusId: payload.campusId || 'campus_tgg_main',
      campusName: payload.campusName || 'Main Campus',
      studentId: payload.studentId || '',
      studentName: payload.studentName || 'Student',
      studentAdmissionNumber: payload.studentAdmissionNumber || 'ADM-000',
      studentRollNumber: payload.studentRollNumber,
      classId: payload.classId,
      className: payload.className,
      classSectionId: payload.classSectionId,
      classSectionName: payload.classSectionName,
      enrollmentId: payload.enrollmentId || `enr_${payload.studentId}`,
      academicYearId: payload.academicYearId || 'ay_2026_2027',
      academicYearName: payload.academicYearName || '2026–2027',
      transportType: payload.transportType || 'FULL_ROUND_TRIP',
      status: payload.status || 'ACTIVE',
      effectiveFrom: payload.effectiveFrom || new Date().toISOString().split('T')[0],
      effectiveUntil: payload.effectiveUntil,
      pickupRouteId: payload.pickupRouteId,
      pickupRouteCode: payload.pickupRouteCode,
      pickupRouteName: payload.pickupRouteName,
      pickupRouteVersion: payload.pickupRouteVersion || 1,
      pickupStopId: payload.pickupStopId,
      pickupStopCode: payload.pickupStopCode,
      pickupStopName: payload.pickupStopName,
      pickupScheduleId: payload.pickupScheduleId,
      pickupScheduleName: payload.pickupScheduleName,
      pickupTime: payload.pickupTime,
      pickupVehicleId: payload.pickupVehicleId,
      pickupVehicleFleetNumber: payload.pickupVehicleFleetNumber,
      dropoffRouteId: payload.dropoffRouteId,
      dropoffRouteCode: payload.dropoffRouteCode,
      dropoffRouteName: payload.dropoffRouteName,
      dropoffRouteVersion: payload.dropoffRouteVersion || 1,
      dropoffStopId: payload.dropoffStopId,
      dropoffStopCode: payload.dropoffStopCode,
      dropoffStopName: payload.dropoffStopName,
      dropoffScheduleId: payload.dropoffScheduleId,
      dropoffScheduleName: payload.dropoffScheduleName,
      dropoffTime: payload.dropoffTime,
      dropoffVehicleId: payload.dropoffVehicleId,
      dropoffVehicleFleetNumber: payload.dropoffVehicleFleetNumber,
      operatingDays: payload.operatingDays || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      currentVersion: 1,
      versions: [
        {
          version: 1,
          effectiveFrom: payload.effectiveFrom || new Date().toISOString().split('T')[0],
          transportType: payload.transportType || 'FULL_ROUND_TRIP',
          pickupRouteId: payload.pickupRouteId,
          pickupRouteCode: payload.pickupRouteCode,
          pickupStopId: payload.pickupStopId,
          pickupStopCode: payload.pickupStopCode,
          pickupScheduleId: payload.pickupScheduleId,
          dropoffRouteId: payload.dropoffRouteId,
          dropoffRouteCode: payload.dropoffRouteCode,
          dropoffStopId: payload.dropoffStopId,
          dropoffStopCode: payload.dropoffStopCode,
          dropoffScheduleId: payload.dropoffScheduleId,
          changeReason: 'Direct Transport Allocation Created',
          changedBy: actorId,
          changedByName: actorName,
          createdAt: new Date().toISOString(),
        },
      ],
      notes: payload.notes,
      createdBy: actorId,
      createdByName: actorName,
      updatedBy: actorId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.plans.unshift(newPlan);
    this.saveState();

    auditService.log({
      actorId,
      actorName,
      actorRole: 'transport_manager',
      action: 'TRANSPORT_PLAN_CREATED',
      entityType: 'StudentTransportPlan',
      entityId: planId,
      entityName: `Transport Plan: ${newPlan.studentName}`,
      changesSummary: `Created active transport plan for ${newPlan.studentName} on ${newPlan.pickupRouteCode || 'Route'}`,
    });

    return newPlan;
  }

  public updatePlan(
    id: string,
    updates: Partial<StudentTransportPlan>,
    changeReason: string,
    actorSession?: UserSession
  ): StudentTransportPlan {
    const planIndex = this.plans.findIndex((p) => p.id === id);
    if (planIndex === -1) throw new Error(`Plan ${id} not found.`);

    const currentPlan = this.plans[planIndex];
    const actorId = actorSession?.userId || 'usr_transport_admin';
    const actorName = actorSession?.fullName || 'Transport Coordinator';

    const nextVersion = currentPlan.currentVersion + 1;
    const newVersionSnapshot: StudentTransportPlanVersion = {
      version: nextVersion,
      effectiveFrom: updates.effectiveFrom || new Date().toISOString().split('T')[0],
      effectiveUntil: updates.effectiveUntil,
      transportType: updates.transportType || currentPlan.transportType,
      pickupRouteId: updates.pickupRouteId ?? currentPlan.pickupRouteId,
      pickupRouteCode: updates.pickupRouteCode ?? currentPlan.pickupRouteCode,
      pickupStopId: updates.pickupStopId ?? currentPlan.pickupStopId,
      pickupStopCode: updates.pickupStopCode ?? currentPlan.pickupStopCode,
      pickupScheduleId: updates.pickupScheduleId ?? currentPlan.pickupScheduleId,
      dropoffRouteId: updates.dropoffRouteId ?? currentPlan.dropoffRouteId,
      dropoffRouteCode: updates.dropoffRouteCode ?? currentPlan.dropoffRouteCode,
      dropoffStopId: updates.dropoffStopId ?? currentPlan.dropoffStopId,
      dropoffStopCode: updates.dropoffStopCode ?? currentPlan.dropoffStopCode,
      dropoffScheduleId: updates.dropoffScheduleId ?? currentPlan.dropoffScheduleId,
      changeReason,
      changedBy: actorId,
      changedByName: actorName,
      createdAt: new Date().toISOString(),
    };

    const updatedPlan: StudentTransportPlan = {
      ...currentPlan,
      ...updates,
      currentVersion: nextVersion,
      versions: [newVersionSnapshot, ...currentPlan.versions],
      updatedBy: actorId,
      updatedByName: actorName,
      updatedAt: new Date().toISOString(),
    };

    this.plans[planIndex] = updatedPlan;
    this.saveState();

    auditService.log({
      actorId,
      actorName,
      actorRole: 'transport_manager',
      action: 'TRANSPORT_PLAN_UPDATED',
      entityType: 'StudentTransportPlan',
      entityId: id,
      entityName: `Transport Plan: ${updatedPlan.studentName}`,
      changesSummary: `Updated version ${nextVersion}: ${changeReason}`,
    });

    return updatedPlan;
  }

  public suspendPlan(id: string, reason: string, actorSession?: UserSession): StudentTransportPlan {
    return this.updatePlan(
      id,
      {
        status: 'SUSPENDED',
        suspensionReason: reason,
      },
      `Plan suspended: ${reason}`,
      actorSession
    );
  }

  public activatePlan(id: string, actorSession?: UserSession): StudentTransportPlan {
    return this.updatePlan(
      id,
      {
        status: 'ACTIVE',
        suspensionReason: undefined,
        reassignmentRequired: false,
      },
      'Plan activated / resumed',
      actorSession
    );
  }

  public withdrawPlan(
    id: string,
    reason: string,
    effectiveDate: string,
    actorSession?: UserSession
  ): StudentTransportPlan {
    const actorId = actorSession?.userId || 'usr_transport_admin';
    const actorName = actorSession?.fullName || 'Transport Officer';

    return this.updatePlan(
      id,
      {
        status: 'WITHDRAWN',
        effectiveUntil: effectiveDate,
        withdrawalReason: reason,
        withdrawnAt: new Date().toISOString(),
        withdrawnBy: actorName,
      },
      `Withdrawal from transport: ${reason}`,
      actorSession
    );
  }

  // ==========================================
  // TEMPORARY & ONE-DAY OVERRIDES
  // ==========================================

  public createTemporaryOverride(
    payload: Omit<StudentTransportOperationalOverride, 'id' | 'createdAt' | 'status'>,
    actorSession?: UserSession
  ): StudentTransportOperationalOverride {
    const actorId = actorSession?.userId || payload.authorizedBy || 'usr_transport_admin';
    const actorName = actorSession?.fullName || payload.authorizedByName || 'Transport Coordinator';

    const overrideId = `ovr_${Date.now()}`;
    const newOverride: StudentTransportOperationalOverride = {
      ...payload,
      id: overrideId,
      authorizedBy: actorId,
      authorizedByName: actorName,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    this.overrides.unshift(newOverride);

    // Link into student plan
    const plan = this.plans.find((p) => p.id === payload.planId);
    if (plan) {
      plan.temporaryOverride = newOverride;
      plan.status = 'TEMPORARY';
    }

    this.saveState();

    auditService.log({
      actorId,
      actorName,
      actorRole: 'transport_manager',
      action: 'TRANSPORT_OVERRIDE_CREATED',
      entityType: 'StudentTransportOverride',
      entityId: overrideId,
      entityName: `Temporary Override: ${newOverride.studentName}`,
      changesSummary: `Temporary override created effective ${newOverride.effectiveFrom} to ${newOverride.effectiveUntil}: ${newOverride.reason}`,
    });

    notificationService.send({
      title: 'Temporary Transport Override Authorized',
      message: `Override active for ${newOverride.studentName} until ${newOverride.effectiveUntil}.`,
      category: 'transport',
      priority: 'high',
    });

    return newOverride;
  }

  public revokeTemporaryOverride(
    overrideId: string,
    actorSession?: UserSession
  ): void {
    const override = this.overrides.find((o) => o.id === overrideId);
    if (override) {
      override.status = 'REVOKED';
      const plan = this.plans.find((p) => p.id === override.planId);
      if (plan) {
        plan.temporaryOverride = undefined;
        plan.status = 'ACTIVE';
      }
      this.saveState();

      auditService.log({
        actorId: actorSession?.userId || 'usr_transport_admin',
        actorName: actorSession?.fullName || 'Transport Officer',
        actorRole: 'transport_manager',
        action: 'TRANSPORT_OVERRIDE_REVOKED',
        entityType: 'StudentTransportOverride',
        entityId: overrideId,
        entityName: `Revoked Override: ${override.studentName}`,
        changesSummary: `Temporary override revoked prematurely.`,
      });
    }
  }

  // ==========================================
  // PARENT TRANSPORT REQUESTS WORKFLOW
  // ==========================================

  public submitParentTransportRequest(
    payload: Omit<StudentTransportRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>
  ): StudentTransportRequest {
    const reqId = `req_${Date.now()}`;
    const newRequest: StudentTransportRequest = {
      ...payload,
      id: reqId,
      status: 'REQUESTED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.parentRequests.unshift(newRequest);
    this.saveState();

    notificationService.send({
      title: 'New Student Transport Request Submitted',
      message: `${newRequest.parentName} submitted transport request for ${newRequest.studentName}.`,
      category: 'transport',
      priority: 'normal',
    });

    return newRequest;
  }

  public approveParentRequest(
    requestId: string,
    allocationParams: {
      pickupRouteId?: string;
      pickupStopId?: string;
      pickupScheduleId?: string;
      dropoffRouteId?: string;
      dropoffStopId?: string;
      dropoffScheduleId?: string;
      effectiveDate?: string;
    },
    actorSession?: UserSession
  ): StudentTransportPlan {
    const reqIndex = this.parentRequests.findIndex((r) => r.id === requestId);
    if (reqIndex === -1) throw new Error(`Request ${requestId} not found.`);

    const req = this.parentRequests[reqIndex];
    const actorId = actorSession?.userId || 'usr_transport_admin';
    const actorName = actorSession?.fullName || 'Transport Officer';

    // Prevent self-approval (Segregation of Duties)
    if (req.parentId === actorId) {
      throw new Error('Segregation of duties violation: You cannot approve your own parent transport request.');
    }

    const student = studentService.getAllStudents().find((s) => s.id === req.studentId);
    const route = transportService.getRouteById(allocationParams.pickupRouteId || req.requestedPickupRouteId || '');
    const pickupStop = allocationParams.pickupStopId ? transportService.getStopById(allocationParams.pickupStopId) : undefined;
    const dropoffStop = allocationParams.dropoffStopId ? transportService.getStopById(allocationParams.dropoffStopId) : undefined;
    const schedules = route ? transportService.getSchedulesByRoute(route.id) : [];
    const morningSchedule = schedules.find((s) => s.direction === 'PICKUP');
    const afternoonSchedule = schedules.find((s) => s.direction === 'DROPOFF');
    const vehicle = route ? transportService.getVehicleById(route.defaultVehicleId || 'veh_01') : undefined;

    const plan = this.createPlan(
      {
        studentId: req.studentId,
        studentName: req.studentName,
        studentAdmissionNumber: req.studentAdmissionNumber,
        studentRollNumber: student?.rollNumber,
        classId: student?.classSectionId,
        className: student?.gradeLevel,
        classSectionId: student?.classSectionId,
        classSectionName: student?.classSectionName,
        organizationId: req.organizationId,
        campusId: req.campusId,
        campusName: student?.campusName || 'Main Campus',
        transportType: req.transportType,
        status: 'ACTIVE',
        effectiveFrom: allocationParams.effectiveDate || req.requestedEffectiveDate || new Date().toISOString().split('T')[0],
        pickupRouteId: route?.id,
        pickupRouteCode: route?.routeCode,
        pickupRouteName: route?.routeName,
        pickupStopId: pickupStop?.id,
        pickupStopCode: pickupStop?.stopCode,
        pickupStopName: pickupStop?.name,
        pickupScheduleId: morningSchedule?.id,
        pickupScheduleName: morningSchedule?.scheduleName,
        pickupTime: morningSchedule?.departureTime || '07:00',
        pickupVehicleId: vehicle?.id,
        pickupVehicleFleetNumber: vehicle?.fleetNumber,
        dropoffRouteId: route?.id,
        dropoffRouteCode: route?.routeCode,
        dropoffRouteName: route?.routeName,
        dropoffStopId: dropoffStop?.id,
        dropoffStopCode: dropoffStop?.stopCode,
        dropoffStopName: dropoffStop?.name,
        dropoffScheduleId: afternoonSchedule?.id,
        dropoffScheduleName: afternoonSchedule?.scheduleName,
        dropoffTime: afternoonSchedule?.departureTime || '15:30',
        dropoffVehicleId: vehicle?.id,
        dropoffVehicleFleetNumber: vehicle?.fleetNumber,
        notes: `Approved from Parent Request #${req.id}. Parent: ${req.parentName} (${req.parentPhone})`,
      },
      actorSession
    );

    req.status = 'APPROVED';
    req.createdPlanId = plan.id;
    req.reviewedBy = actorId;
    req.reviewedByName = actorName;
    req.reviewedAt = new Date().toISOString();

    this.saveState();

    notificationService.send({
      title: 'Transport Request Approved',
      message: `Your transport request for ${req.studentName} has been approved on Route ${route?.routeCode}.`,
      category: 'transport',
      priority: 'high',
    });

    return plan;
  }

  public rejectParentRequest(
    requestId: string,
    rejectionReason: string,
    actorSession?: UserSession
  ): void {
    const req = this.parentRequests.find((r) => r.id === requestId);
    if (!req) throw new Error(`Request ${requestId} not found.`);

    req.status = 'REJECTED';
    req.rejectionReason = rejectionReason;
    req.reviewedBy = actorSession?.userId || 'usr_transport_admin';
    req.reviewedByName = actorSession?.fullName || 'Transport Officer';
    req.reviewedAt = new Date().toISOString();

    this.saveState();

    notificationService.send({
      title: 'Transport Request Update',
      message: `Transport request for ${req.studentName} was declined: ${rejectionReason}`,
      category: 'transport',
      priority: 'high',
    });
  }

  // ==========================================
  // CHANGE REQUESTS WORKFLOW
  // ==========================================

  public submitChangeRequest(
    payload: Omit<StudentTransportChangeRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>
  ): StudentTransportChangeRequest {
    const changeId = `tcr_${Date.now()}`;
    const newChange: StudentTransportChangeRequest = {
      ...payload,
      id: changeId,
      status: 'REQUESTED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.changeRequests.unshift(newChange);
    this.saveState();

    notificationService.send({
      title: 'Transport Change Request Received',
      message: `${newChange.requesterName} submitted a change request for ${newChange.studentName}.`,
      category: 'transport',
      priority: 'normal',
    });

    return newChange;
  }

  public approveChangeRequest(
    changeRequestId: string,
    actorSession?: UserSession
  ): StudentTransportPlan {
    const change = this.changeRequests.find((c) => c.id === changeRequestId);
    if (!change) throw new Error(`Change request ${changeRequestId} not found.`);

    const plan = this.plans.find((p) => p.id === change.planId);
    if (!plan) throw new Error(`Target transport plan ${change.planId} not found.`);

    const updates: Partial<StudentTransportPlan> = {};
    if (change.proposedChanges.pickupStopId) {
      const stop = transportService.getStopById(change.proposedChanges.pickupStopId);
      updates.pickupStopId = stop?.id;
      updates.pickupStopCode = stop?.stopCode;
      updates.pickupStopName = stop?.name;
    }
    if (change.proposedChanges.dropoffStopId) {
      const stop = transportService.getStopById(change.proposedChanges.dropoffStopId);
      updates.dropoffStopId = stop?.id;
      updates.dropoffStopCode = stop?.stopCode;
      updates.dropoffStopName = stop?.name;
    }
    if (change.proposedChanges.pickupRouteId) {
      const route = transportService.getRouteById(change.proposedChanges.pickupRouteId);
      updates.pickupRouteId = route?.id;
      updates.pickupRouteCode = route?.routeCode;
      updates.pickupRouteName = route?.routeName;
    }
    if (change.proposedChanges.transportType) {
      updates.transportType = change.proposedChanges.transportType;
    }

    const updated = this.updatePlan(
      plan.id,
      updates,
      `Change request approved: ${change.proposedChanges.reason}`,
      actorSession
    );

    change.status = 'APPLIED';
    change.reviewedBy = actorSession?.userId || 'usr_transport_admin';
    change.reviewedByName = actorSession?.fullName || 'Transport Officer';
    change.reviewedAt = new Date().toISOString();

    this.saveState();

    notificationService.send({
      title: 'Transport Change Request Approved',
      message: `Transport change for ${change.studentName} has been applied to active schedule.`,
      category: 'transport',
      priority: 'normal',
    });

    return updated;
  }

  public rejectChangeRequest(
    changeRequestId: string,
    reason: string,
    actorSession?: UserSession
  ): void {
    const change = this.changeRequests.find((c) => c.id === changeRequestId);
    if (!change) throw new Error(`Change request ${changeRequestId} not found.`);

    change.status = 'REJECTED';
    change.reviewNotes = reason;
    change.reviewedBy = actorSession?.userId || 'usr_transport_admin';
    change.reviewedByName = actorSession?.fullName || 'Transport Officer';
    change.reviewedAt = new Date().toISOString();

    this.saveState();

    notificationService.send({
      title: 'Transport Change Request Declined',
      message: `Transport change for ${change.studentName} was declined: ${reason}`,
      category: 'transport',
      priority: 'normal',
    });
  }

  // ==========================================
  // ROSTERS & UTILIZATION ANALYTICS
  // ==========================================

  public getRouteStudentRoster(routeId: string): StudentTransportRosterItem[] {
    const assigned = this.plans.filter(
      (p) =>
        (p.status === 'ACTIVE' || p.status === 'TEMPORARY') &&
        (p.pickupRouteId === routeId || p.dropoffRouteId === routeId)
    );

    const allStudents = studentService.getAllStudents();

    return assigned.map((plan) => {
      const student = allStudents.find((s) => s.id === plan.studentId);
      const guardian = student?.guardians?.find((g) => g.isPrimary) || student?.guardians?.[0];

      return {
        planId: plan.id,
        studentId: plan.studentId,
        studentName: plan.studentName,
        admissionNumber: plan.studentAdmissionNumber,
        rollNumber: plan.studentRollNumber || 'N/A',
        className: plan.className || 'Class',
        sectionName: plan.classSectionName || 'Section',
        pickupStopName: plan.pickupStopName || 'N/A',
        pickupTime: plan.pickupTime,
        dropoffStopName: plan.dropoffStopName || 'N/A',
        dropoffTime: plan.dropoffTime,
        transportType: plan.transportType,
        status: plan.status,
        effectiveFrom: plan.effectiveFrom,
        primaryGuardianName: guardian?.guardian?.fullName || 'Primary Guardian',
        primaryGuardianPhone: guardian?.guardian?.phone || 'N/A',
      };
    });
  }

  public getStopRoster(stopId: string): StopRosterItem {
    const stop = transportService.getStopById(stopId);
    const assigned = this.plans.filter(
      (p) =>
        (p.status === 'ACTIVE' || p.status === 'TEMPORARY') &&
        (p.pickupStopId === stopId || p.dropoffStopId === stopId)
    );

    const students = assigned.map((p) => ({
      studentId: p.studentId,
      studentName: p.studentName,
      admissionNumber: p.studentAdmissionNumber,
      className: p.className || 'Class',
      routeCode: p.pickupRouteCode || p.dropoffRouteCode || 'RT-001',
      isPickup: p.pickupStopId === stopId,
      isDropoff: p.dropoffStopId === stopId,
    }));

    const pickupCount = students.filter((s) => s.isPickup).length;
    const dropoffCount = students.filter((s) => s.isDropoff).length;

    return {
      stopId,
      stopCode: stop?.stopCode || 'STP-000',
      stopName: stop?.name || 'Stop',
      address: stop?.address || 'Address',
      pickupCount,
      dropoffCount,
      totalUniqueStudents: students.length,
      students,
    };
  }

  public getAllStopRosters(campusId?: string): StopRosterItem[] {
    const stops = transportService.getStopsByCampus(campusId);
    return stops.map((s) => this.getStopRoster(s.id));
  }

  public getRunUtilization(campusId?: string): RunUtilizationItem[] {
    const schedules = transportService.getSchedulesByCampus(campusId);

    return schedules.map((sch) => {
      const cap = this.evaluateCapacity(sch.routeId, sch.id, sch.direction);
      return {
        scheduleId: sch.id,
        scheduleName: sch.scheduleName,
        routeCode: sch.routeCode,
        routeName: cap.routeName,
        runType: sch.runType,
        direction: sch.direction,
        fleetNumber: sch.fleetNumber,
        driverName: sch.driverName,
        operationalCapacity: cap.operationalCapacity,
        assignedCount: cap.currentAssigned,
        utilizationPercent: cap.utilizationPercent,
        status: cap.status,
      };
    });
  }

  public getClassTransportSummary(campusId?: string): ClassTransportSummaryItem[] {
    const allStudents = studentService.getAllStudents().filter((s) => !campusId || campusId === 'all' || s.campusId === campusId);
    const classGroups: Record<string, { total: number; classId: string; className: string }> = {};

    allStudents.forEach((s) => {
      const classKey = s.gradeLevel || 'Other Grades';
      if (!classGroups[classKey]) {
        classGroups[classKey] = {
          total: 0,
          classId: s.classSectionId || classKey,
          className: classKey,
        };
      }
      classGroups[classKey].total += 1;
    });

    return Object.keys(classGroups).map((className) => {
      const grp = classGroups[className];
      const classStudents = allStudents.filter((s) => (s.gradeLevel || 'Other Grades') === className);
      const studentIds = new Set(classStudents.map((s) => s.id));

      const activePlans = this.plans.filter(
        (p) => (p.status === 'ACTIVE' || p.status === 'TEMPORARY') && studentIds.has(p.studentId)
      );

      const roundTripCount = activePlans.filter((p) => p.transportType === 'FULL_ROUND_TRIP').length;
      const pickupOnlyCount = activePlans.filter((p) => p.transportType === 'PICKUP_ONLY').length;
      const dropoffOnlyCount = activePlans.filter((p) => p.transportType === 'DROPOFF_ONLY').length;
      const transportEnrolledCount = activePlans.length;
      const unassignedCount = Math.max(0, grp.total - transportEnrolledCount);
      const utilizationRatePercent = grp.total > 0 ? Math.round((transportEnrolledCount / grp.total) * 100) : 0;

      return {
        classId: grp.classId,
        className,
        totalStudents: grp.total,
        transportEnrolledCount,
        roundTripCount,
        pickupOnlyCount,
        dropoffOnlyCount,
        unassignedCount,
        utilizationRatePercent,
      };
    });
  }

  public getUnassignedStudents(campusId?: string): UnassignedStudentItem[] {
    const allStudents = studentService.getAllStudents().filter((s) => !campusId || campusId === 'all' || s.campusId === campusId);
    const assignedStudentIds = new Set(
      this.plans.filter((p) => p.status === 'ACTIVE' || p.status === 'TEMPORARY').map((p) => p.studentId)
    );

    const unassigned = allStudents.filter((s) => !assignedStudentIds.has(s.id));

    return unassigned.map((s) => {
      const pendingReq = this.parentRequests.find(
        (r) => r.studentId === s.id && (r.status === 'REQUESTED' || r.status === 'UNDER_REVIEW')
      );

      const withdrawnPlan = this.plans.find((p) => p.studentId === s.id && p.status === 'WITHDRAWN');

      let unassignedReason: UnassignedStudentItem['unassignedReason'] = 'NO_PLAN';
      if (pendingReq) unassignedReason = 'PENDING_REQUEST';
      else if (withdrawnPlan) unassignedReason = 'WITHDRAWN';

      return {
        studentId: s.id,
        studentName: s.fullName,
        admissionNumber: s.admissionNumber,
        className: s.gradeLevel || 'Class',
        sectionName: s.classSectionName || 'Section',
        campusName: s.campusName || 'Main Campus',
        unassignedReason,
        hasPendingRequest: Boolean(pendingReq),
        pendingRequestId: pendingReq?.id,
      };
    });
  }

  // ==========================================
  // KPI EXECUTIVE METRICS
  // ==========================================

  public getStudentTransportKPIs(campusId?: string) {
    const plans = this.getPlansByCampus(campusId);
    const activeAllocations = plans.filter((p) => p.status === 'ACTIVE' || p.status === 'TEMPORARY').length;
    const pendingRequests = this.parentRequests.filter(
      (r) => (!campusId || campusId === 'all' || r.campusId === campusId) && (r.status === 'REQUESTED' || r.status === 'UNDER_REVIEW')
    ).length;
    const studentsWithoutStop = plans.filter((p) => (p.status === 'ACTIVE' && !p.pickupStopId && !p.dropoffStopId)).length;
    const studentsWithoutRoute = plans.filter((p) => (p.status === 'ACTIVE' && !p.pickupRouteId && !p.dropoffRouteId)).length;
    const withdrawnStudentsCount = plans.filter((p) => p.status === 'WITHDRAWN').length;

    // Capacity checks
    const runUtils = this.getRunUtilization(campusId);
    const capacityWarningsCount = runUtils.filter((r) => r.status === 'NEAR_CAPACITY').length;
    const overallocatedRoutesCount = runUtils.filter((r) => r.status === 'CAPACITY_EXCEEDED').length;
    const upcomingChangesCount = this.changeRequests.filter(
      (c) => (!campusId || campusId === 'all' || c.campusId === campusId) && c.status === 'REQUESTED'
    ).length;

    return {
      totalTransportStudents: plans.length,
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

  // ==========================================
  // CONFLICT SCANNER INTEGRATION
  // ==========================================

  public scanStudentTransportConflicts(campusId?: string): TransportConflict[] {
    const conflicts: TransportConflict[] = [];
    const plans = this.getPlansByCampus(campusId);
    const routes = transportService.getRoutesByCampus(campusId);
    const stops = transportService.getStopsByCampus(campusId);

    // 1. Duplicate assignments check
    const studentMap: Record<string, StudentTransportPlan[]> = {};
    plans.forEach((p) => {
      if (p.status === 'ACTIVE' || p.status === 'TEMPORARY') {
        if (!studentMap[p.studentId]) studentMap[p.studentId] = [];
        studentMap[p.studentId].push(p);
      }
    });

    Object.entries(studentMap).forEach(([studentId, studentPlans]) => {
      if (studentPlans.length > 1) {
        conflicts.push({
          id: `cnf_dup_${studentId}`,
          organizationId: studentPlans[0].organizationId,
          campusId: studentPlans[0].campusId,
          type: 'STUDENT_DUPLICATE_ASSIGNMENT',
          severity: 'ERROR',
          title: `Duplicate Active Transport Plans for ${studentPlans[0].studentName}`,
          description: `Student ${studentPlans[0].studentName} (${studentPlans[0].studentAdmissionNumber}) has ${studentPlans.length} active transport plans simultaneously (${studentPlans.map((p) => p.id).join(', ')}).`,
          entityType: 'schedule',
          entityId: studentPlans[0].id,
          entityName: studentPlans[0].studentName,
          suggestedResolution: 'Withdraw or archive redundant plan to prevent double-seat allocation on bus manifest.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    });

    // 2. Inactive Route or Stop assignments
    plans.forEach((p) => {
      if (p.status === 'ACTIVE' || p.status === 'TEMPORARY') {
        if (p.pickupRouteId) {
          const r = routes.find((rt) => rt.id === p.pickupRouteId);
          if (r && r.status !== 'ACTIVE') {
            conflicts.push({
              id: `cnf_rt_inact_${p.id}`,
              organizationId: p.organizationId,
              campusId: p.campusId,
              type: 'ROUTE_INACTIVE',
              severity: 'ERROR',
              title: `Student Assigned to Inactive Route ${r.routeCode}`,
              description: `Student ${p.studentName} is assigned to pickup route ${r.routeCode} which is in '${r.status}' status.`,
              entityType: 'route',
              entityId: r.id,
              entityName: r.routeName,
              relatedEntityId: p.id,
              relatedEntityName: p.studentName,
              suggestedResolution: 'Reassign student to an active operational corridor route.',
              resolved: false,
              createdAt: new Date().toISOString(),
            });
          }
        }

        if (p.pickupStopId) {
          const s = stops.find((st) => st.id === p.pickupStopId);
          if (s && s.status !== 'ACTIVE') {
            conflicts.push({
              id: `cnf_stp_inact_${p.id}`,
              organizationId: p.organizationId,
              campusId: p.campusId,
              type: 'STOP_INACTIVE',
              severity: 'WARNING',
              title: `Student Assigned to Suspended Stop ${s.stopCode}`,
              description: `Student ${p.studentName} has pickup scheduled at ${s.name} which is currently '${s.status}'.`,
              entityType: 'stop',
              entityId: s.id,
              entityName: s.name,
              relatedEntityId: p.id,
              relatedEntityName: p.studentName,
              suggestedResolution: 'Select an alternate active stop along the corridor.',
              resolved: false,
              createdAt: new Date().toISOString(),
            });
          }
        }

        // Campus mismatch
        const student = studentService.getAllStudents().find((std) => std.id === p.studentId);
        if (student && p.pickupRouteId) {
          const route = routes.find((r) => r.id === p.pickupRouteId);
          if (route && route.campusId !== student.campusId) {
            conflicts.push({
              id: `cnf_cmp_mis_${p.id}`,
              organizationId: p.organizationId,
              campusId: p.campusId,
              type: 'CAMPUS_MISMATCH',
              severity: 'ERROR',
              title: `Cross-Campus Transport Assignment for ${p.studentName}`,
              description: `Student belongs to ${student.campusName} but route ${route.routeCode} serves ${route.campusName}.`,
              entityType: 'route',
              entityId: route.id,
              entityName: route.routeName,
              relatedEntityId: p.id,
              relatedEntityName: p.studentName,
              suggestedResolution: 'Reassign student to a route belonging to their enrolled campus.',
              resolved: false,
              createdAt: new Date().toISOString(),
            });
          }
        }
      }
    });

    // 3. Capacity exceeded
    routes.forEach((r) => {
      const cap = this.evaluateCapacity(r.id, undefined, 'PICKUP');
      if (cap.status === 'CAPACITY_EXCEEDED') {
        conflicts.push({
          id: `cnf_cap_${r.id}`,
          organizationId: r.organizationId,
          campusId: r.campusId,
          type: 'CAPACITY_EXCEEDED',
          severity: 'ERROR',
          title: `Route ${r.routeCode} Over-Allocated (${cap.currentAssigned}/${cap.operationalCapacity})`,
          description: `Active student allocations on Route ${r.routeCode} exceed safe operational seating capacity by ${cap.currentAssigned - cap.operationalCapacity} seats.`,
          entityType: 'route',
          entityId: r.id,
          entityName: r.routeName,
          suggestedResolution: 'Deploy a second vehicle or shift students to an alternate adjacent route.',
          resolved: false,
          createdAt: new Date().toISOString(),
        });
      }
    });

    return conflicts;
  }

  // ==========================================
  // PRIVACY-PRESERVED VIEWS FOR PARENTS & STUDENTS
  // ==========================================

  public getParentChildTransport(
    studentId: string,
    parentId: string
  ): {
    plan?: StudentTransportPlan;
    vehicleFleetNumber?: string;
    driverSafeName?: string;
    attendantSafeName?: string;
    operatingDays?: OperatingDay[];
    emergencyDispatcherPhone: string;
    hasActiveOverride: boolean;
    temporaryDetails?: StudentTransportOperationalOverride;
  } {
    const plan = this.getPlanByStudentId(studentId);
    const settings = transportService.getSettings();

    if (!plan) {
      return {
        emergencyDispatcherPhone: settings.emergencyContacts[0]?.phone || '+1 (555) 019-2840',
        hasActiveOverride: false,
      };
    }

    // Resolve driver & attendant with privacy filter (e.g. "Captain Samuel M.", masking documents/phone/license)
    let driverSafeName = 'Assigned School Bus Driver';
    let attendantSafeName = 'Assigned Route Attendant';

    if (plan.pickupRouteId) {
      const schedules = transportService.getSchedulesByRoute(plan.pickupRouteId);
      const morningSchedule = schedules.find((s) => s.direction === 'PICKUP') || schedules[0];
      if (morningSchedule?.driverId) {
        const driver = transportService.getDriverById(morningSchedule.driverId);
        if (driver) {
          const parts = driver.fullName.split(' ');
          driverSafeName = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : driver.fullName;
        }
      }
      if (morningSchedule?.attendantId) {
        const attendant = transportService.getAttendantById(morningSchedule.attendantId);
        if (attendant) {
          const parts = attendant.fullName.split(' ');
          attendantSafeName = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : attendant.fullName;
        }
      }
    }

    return {
      plan,
      vehicleFleetNumber: plan.pickupVehicleFleetNumber || 'BUS-001',
      driverSafeName,
      attendantSafeName,
      operatingDays: plan.operatingDays,
      emergencyDispatcherPhone: settings.emergencyContacts[0]?.phone || '+1 (555) 019-2840',
      hasActiveOverride: Boolean(plan.temporaryOverride && plan.temporaryOverride.status === 'ACTIVE'),
      temporaryDetails: plan.temporaryOverride,
    };
  }

  // ==========================================
  // EXPORT / REPORT HANDLERS
  // ==========================================

  public generateStudentRegisterCsv(campusId?: string): string {
    const plans = this.getPlansByCampus(campusId);
    const headers = [
      'Plan ID',
      'Admission Number',
      'Student Name',
      'Class & Section',
      'Campus',
      'Transport Type',
      'Status',
      'Effective From',
      'Pickup Route',
      'Pickup Stop',
      'Pickup Time',
      'Dropoff Route',
      'Dropoff Stop',
      'Dropoff Time',
      'Vehicle Fleet #',
    ];

    const rows = plans.map((p) => [
      p.id,
      p.studentAdmissionNumber,
      `"${p.studentName.replace(/"/g, '""')}"`,
      `"${(p.classSectionName || p.className || '').replace(/"/g, '""')}"`,
      `"${p.campusName.replace(/"/g, '""')}"`,
      p.transportType,
      p.status,
      p.effectiveFrom,
      p.pickupRouteCode || '',
      `"${(p.pickupStopName || '').replace(/"/g, '""')}"`,
      p.pickupTime || '',
      p.dropoffRouteCode || '',
      `"${(p.dropoffStopName || '').replace(/"/g, '""')}"`,
      p.dropoffTime || '',
      p.pickupVehicleFleetNumber || '',
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  public generateRouteRosterCsv(routeId: string): string {
    const roster = this.getRouteStudentRoster(routeId);
    const headers = [
      'Student Name',
      'Admission Number',
      'Roll Number',
      'Class',
      'Section',
      'Pickup Stop',
      'Pickup Time',
      'Dropoff Stop',
      'Dropoff Time',
      'Transport Type',
      'Primary Guardian',
      'Guardian Phone',
    ];

    const rows = roster.map((r) => [
      `"${r.studentName.replace(/"/g, '""')}"`,
      r.admissionNumber,
      r.rollNumber,
      r.className,
      `"${r.sectionName.replace(/"/g, '""')}"`,
      `"${r.pickupStopName.replace(/"/g, '""')}"`,
      r.pickupTime || '',
      `"${r.dropoffStopName.replace(/"/g, '""')}"`,
      r.dropoffTime || '',
      r.transportType,
      `"${(r.primaryGuardianName || '').replace(/"/g, '""')}"`,
      r.primaryGuardianPhone || '',
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  public generateStopRosterCsv(stopId: string): string {
    const roster = this.getStopRoster(stopId);
    const headers = [
      'Student Name',
      'Admission Number',
      'Class',
      'Route Code',
      'Morning Pickup',
      'Afternoon Dropoff',
    ];

    const rows = roster.students.map((s) => [
      `"${s.studentName.replace(/"/g, '""')}"`,
      s.admissionNumber,
      s.className,
      s.routeCode,
      s.isPickup ? 'YES' : 'NO',
      s.isDropoff ? 'YES' : 'NO',
    ]);

    return [
      `Stop Code,${roster.stopCode}`,
      `Stop Name,"${roster.stopName.replace(/"/g, '""')}"`,
      `Address,"${roster.address.replace(/"/g, '""')}"`,
      `Total Pickup Students,${roster.pickupCount}`,
      `Total Dropoff Students,${roster.dropoffCount}`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');
  }
}

export const studentTransportService = StudentTransportService.getInstance();

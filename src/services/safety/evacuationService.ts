/**
 * The Great Garden School OS - Evacuation & Accountability Service
 * Phase 19C: Evacuation orders, perimeter assembly points, zones,
 * real-time muster headcounts, class/staff/visitor accountability, and missing rosters.
 */

import {
  AssemblyPoint,
  AssemblyPointStatus,
  EvacuationZone,
  EvacuationOrder,
  EvacuationType,
  EmergencyAccountability,
  ClassAccountabilityRoster,
  StaffAccountabilityRoster,
  VisitorAccountabilityRoster,
} from '../../types/safety';
import {
  SEED_ASSEMBLY_POINTS,
  SEED_EVACUATION_ZONES,
} from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_POINTS = 'tgg_safety_assembly_points_v1';
const STORAGE_KEY_ZONES = 'tgg_safety_evacuation_zones_v1';
const STORAGE_KEY_ORDERS = 'tgg_safety_evacuation_orders_v1';
const STORAGE_KEY_ACCOUNTABILITY = 'tgg_safety_accountability_v1';

export class EvacuationService {
  private assemblyPoints: AssemblyPoint[] = [];
  private zones: EvacuationZone[] = [];
  private orders: EvacuationOrder[] = [];
  private accountabilityRecords: Record<string, EmergencyAccountability> = {};

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedPoints = localStorage.getItem(STORAGE_KEY_POINTS);
      if (storedPoints) {
        this.assemblyPoints = JSON.parse(storedPoints);
      } else {
        this.assemblyPoints = [...SEED_ASSEMBLY_POINTS];
        this.savePointsToStorage();
      }

      const storedZones = localStorage.getItem(STORAGE_KEY_ZONES);
      if (storedZones) {
        this.zones = JSON.parse(storedZones);
      } else {
        this.zones = [...SEED_EVACUATION_ZONES];
        this.saveZonesToStorage();
      }

      const storedOrders = localStorage.getItem(STORAGE_KEY_ORDERS);
      if (storedOrders) {
        this.orders = JSON.parse(storedOrders);
      }

      const storedAcc = localStorage.getItem(STORAGE_KEY_ACCOUNTABILITY);
      if (storedAcc) {
        this.accountabilityRecords = JSON.parse(storedAcc);
      }
    } catch {
      this.assemblyPoints = [...SEED_ASSEMBLY_POINTS];
      this.zones = [...SEED_EVACUATION_ZONES];
    }
  }

  private savePointsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_POINTS, JSON.stringify(this.assemblyPoints));
    } catch {
      // ignore
    }
  }

  private saveZonesToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ZONES, JSON.stringify(this.zones));
    } catch {
      // ignore
    }
  }

  private saveOrdersToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(this.orders));
    } catch {
      // ignore
    }
  }

  private saveAccountabilityToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_ACCOUNTABILITY, JSON.stringify(this.accountabilityRecords));
    } catch {
      // ignore
    }
  }

  // ==========================================
  // ASSEMBLY POINTS & ZONES
  // ==========================================

  public getAssemblyPoints(organizationId: string, campusId?: string): AssemblyPoint[] {
    return this.assemblyPoints.filter((p) => {
      if (organizationId && p.organizationId !== organizationId) return false;
      if (campusId && p.campusId !== campusId) return false;
      return true;
    });
  }

  public updateAssemblyPointStatus(
    pointId: string,
    status: AssemblyPointStatus,
    occupancyDelta?: number,
    session?: UserSession
  ): AssemblyPoint {
    const point = this.assemblyPoints.find((p) => p.id === pointId);
    if (!point) throw new Error(`Assembly point not found: ${pointId}`);

    point.status = status;
    if (occupancyDelta !== undefined) {
      point.currentCount = Math.max(0, (point.currentCount || 0) + occupancyDelta);
    }
    this.savePointsToStorage();

    if (session) {
      auditService.logAction(
        session,
        'update',
        'safety',
        point.id,
        `Assembly point ${point.code} (${point.name}) status updated to ${status}`
      );
    }

    return point;
  }

  public getEvacuationZones(organizationId: string, campusId?: string): EvacuationZone[] {
    return this.zones.filter((z) => {
      if (organizationId && z.organizationId !== organizationId) return false;
      if (campusId && z.campusId !== campusId) return false;
      return true;
    });
  }

  public updateZoneClearance(
    zoneId: string,
    cleared: boolean,
    clearedBy: string,
    session: UserSession
  ): EvacuationZone {
    const zone = this.zones.find((z) => z.id === zoneId);
    if (!zone) throw new Error(`Zone not found: ${zoneId}`);

    zone.isCleared = cleared;
    zone.clearedAt = cleared ? new Date().toISOString() : undefined;
    zone.clearedBy = cleared ? clearedBy : undefined;
    this.saveZonesToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      zone.id,
      `Evacuation Zone ${zone.zoneCode} (${zone.name}) marked as ${cleared ? 'CLEARED' : 'UNCLEARED'} by ${clearedBy}`
    );

    return zone;
  }

  // ==========================================
  // EVACUATION ORDERS
  // ==========================================

  public getActiveEvacuationOrder(campusId: string): EvacuationOrder | undefined {
    return this.orders.find((o) => o.campusId === campusId && o.status === 'ACTIVE');
  }

  public getOrders(organizationId: string, campusId?: string): EvacuationOrder[] {
    return this.orders.filter((o) => {
      if (organizationId && o.organizationId !== organizationId) return false;
      if (campusId && o.campusId !== campusId) return false;
      return true;
    });
  }

  public issueEvacuationOrder(
    payload: {
      campusId: string;
      incidentId?: string;
      type: EvacuationType;
      affectedZones: string[];
      primaryAssemblyPoints: string[];
      specialInstructions: string[];
    },
    session: UserSession
  ): EvacuationOrder {
    const year = new Date().getFullYear();
    const orderNumber = `TGG-EVAC-${year}-${String(this.orders.length + 1).padStart(4, '0')}`;
    const id = `order-${Date.now()}`;
    const now = new Date().toISOString();

    const newOrder: EvacuationOrder = {
      id,
      orderNumber,
      incidentId: payload.incidentId || `inc-${Date.now()}`,
      incidentNumber: `TGG-INC-${year}-0001`,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      evacuationType: payload.type,
      status: 'ACTIVE',
      affectedZones: payload.affectedZones,
      assemblyPointIds: payload.primaryAssemblyPoints,
      orderedBy: session.fullName || 'Incident Commander',
      orderedAt: now,
      specialInstructions: payload.specialInstructions,
      notes: payload.specialInstructions.join('; '),
    };

    // activate target assembly points
    payload.primaryAssemblyPoints.forEach((ptId) => {
      this.updateAssemblyPointStatus(ptId, 'ACTIVE_ASSEMBLY', 0);
    });

    // reset zone clearance
    this.zones.forEach((z) => {
      if (payload.affectedZones.includes(z.id)) {
        z.isCleared = false;
        z.clearedAt = undefined;
        z.clearedBy = undefined;
      }
    });
    this.saveZonesToStorage();

    this.orders.unshift(newOrder);
    this.saveOrdersToStorage();

    auditService.logAction(
      session,
      'create',
      'safety',
      newOrder.id,
      `Evacuation Order declared: ${orderNumber} (${payload.type}) by ${newOrder.orderedBy}`
    );

    return newOrder;
  }

  public liftEvacuationOrder(orderId: string, session: UserSession): EvacuationOrder {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) throw new Error(`Evacuation order not found: ${orderId}`);

    const now = new Date().toISOString();
    order.status = 'COMPLETE';
    order.completedAt = now;
    order.liftedAt = now;
    order.liftedBy = session.fullName || 'Safety Director';

    // Reset assembly points to available
    order.assemblyPointIds.forEach((ptId) => {
      this.updateAssemblyPointStatus(ptId, 'AVAILABLE', 0);
    });

    this.saveOrdersToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      order.id,
      `Evacuation Order ${order.orderNumber || order.incidentNumber} LIFTED by ${order.liftedBy}`
    );

    return order;
  }

  // ==========================================
  // REAL-TIME HEADCOUNT & ACCOUNTABILITY
  // ==========================================

  public getAccountability(incidentOrDrillId: string, campusId: string): EmergencyAccountability {
    if (this.accountabilityRecords[incidentOrDrillId]) {
      return this.accountabilityRecords[incidentOrDrillId];
    }

    const initialClassRosters: ClassAccountabilityRoster[] = [
      {
        classId: 'cls-10a',
        className: 'Grade 10 - Section A (Emerald)',
        gradeLevel: 'Grade 10',
        teacherId: 'emp-101',
        teacherName: 'Dr. Evelyn Reed',
        totalEnrolled: 28,
        expectedToday: 26,
        accountedCount: 26,
        unaccountedCount: 0,
        assemblyPointCode: 'AP-01',
        status: 'ALL_ACCOUNTED',
        unaccountedStudents: [],
        verifiedAt: new Date().toISOString(),
      },
      {
        classId: 'cls-11b',
        className: 'Grade 11 - Section B (Sapphire)',
        gradeLevel: 'Grade 11',
        teacherId: 'emp-102',
        teacherName: 'Marcus Vance',
        totalEnrolled: 25,
        expectedToday: 24,
        accountedCount: 23,
        unaccountedCount: 1,
        assemblyPointCode: 'AP-01',
        status: 'HAS_MISSING',
        unaccountedStudents: [
          {
            studentId: 'stu-liam',
            studentName: 'Liam Davies',
            lastKnownLocation: 'Science Wing Chem Lab 204',
            notes: 'Search unit dispatched',
          },
        ],
        verifiedAt: new Date().toISOString(),
      },
      {
        classId: 'cls-08a',
        className: 'Grade 8 - Section A (Ruby)',
        gradeLevel: 'Grade 8',
        teacherId: 'emp-103',
        teacherName: 'Sarah Jenkins',
        totalEnrolled: 30,
        expectedToday: 30,
        accountedCount: 30,
        unaccountedCount: 0,
        assemblyPointCode: 'AP-02',
        status: 'ALL_ACCOUNTED',
        unaccountedStudents: [],
        verifiedAt: new Date().toISOString(),
      },
      {
        classId: 'cls-09c',
        className: 'Grade 9 - Section C (Amber)',
        gradeLevel: 'Grade 9',
        teacherId: 'emp-104',
        teacherName: 'Elena Rostova',
        totalEnrolled: 27,
        expectedToday: 25,
        accountedCount: 25,
        unaccountedCount: 0,
        assemblyPointCode: 'AP-02',
        status: 'ALL_ACCOUNTED',
        unaccountedStudents: [],
        verifiedAt: new Date().toISOString(),
      },
    ];

    const initialStaffRoster: StaffAccountabilityRoster = {
      department: 'All Campus Departments',
      leadName: 'Workforce Director',
      totalExpected: 48,
      accountedCount: 47,
      unaccountedCount: 1,
      status: 'HAS_MISSING',
      verifiedAt: new Date().toISOString(),
    };

    const initialVisitorRoster: VisitorAccountabilityRoster = {
      checkInId: 'chk-1',
      visitorId: 'vst-1',
      visitorName: 'David Sterling',
      visitorType: 'PARENT_GUARDIAN',
      entryGateName: 'Gate 1 - North Main',
      status: 'ACCOUNTED',
      verifiedAt: new Date().toISOString(),
    };

    const totalStudentsExpected = 105;
    const totalStudentsAccounted = 26 + 23 + 30 + 25; // 104
    const totalStudentsUnaccounted = totalStudentsExpected - totalStudentsAccounted; // 1

    const record: EmergencyAccountability = {
      id: `acc-${Date.now()}`,
      incidentId: incidentOrDrillId,
      incidentNumber: 'TGG-ACC-2026-001',
      organizationId: 'org-main',
      campusId,
      timestamp: new Date().toISOString(),
      studentSummary: {
        totalExpected: totalStudentsExpected,
        accounted: totalStudentsAccounted,
        unaccounted: totalStudentsUnaccounted,
        injured: 0,
        medicalTransferred: 0,
      },
      staffSummary: {
        totalExpected: 48,
        accounted: 47,
        unaccounted: 1,
      },
      visitorSummary: {
        totalOnCampus: 12,
        accounted: 12,
        unaccounted: 0,
      },
      classRosters: initialClassRosters,
      visitorRosters: [initialVisitorRoster],
      staffRosters: [initialStaffRoster],
    };

    this.accountabilityRecords[incidentOrDrillId] = record;
    this.saveAccountabilityToStorage();
    return record;
  }

  public updateClassRoster(
    incidentOrDrillId: string,
    classId: string,
    accountedCount: number,
    missingStudents: { studentId: string; studentName: string; lastKnownLocation?: string }[],
    notes: string | undefined,
    session: UserSession
  ): EmergencyAccountability {
    const acc = this.getAccountability(incidentOrDrillId, session.campusId || 'campus-main');
    const classRoster = acc.classRosters.find((c) => c.classId === classId);
    if (!classRoster) throw new Error(`Class roster not found: ${classId}`);

    classRoster.accountedCount = accountedCount;
    classRoster.unaccountedCount = Math.max(0, classRoster.expectedToday - accountedCount);
    classRoster.unaccountedStudents = missingStudents;
    classRoster.status = classRoster.unaccountedCount === 0 ? 'ALL_ACCOUNTED' : 'HAS_MISSING';
    classRoster.verifiedAt = new Date().toISOString();

    // Recalculate totals
    const studentAccounted = acc.classRosters.reduce((sum, c) => sum + c.accountedCount, 0);
    const studentMissing = acc.classRosters.reduce((sum, c) => sum + c.unaccountedCount, 0);

    acc.studentSummary.accounted = studentAccounted;
    acc.studentSummary.unaccounted = studentMissing;
    acc.timestamp = new Date().toISOString();

    this.accountabilityRecords[incidentOrDrillId] = acc;
    this.saveAccountabilityToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      acc.id,
      `Class muster updated for ${classRoster.className}: ${accountedCount}/${classRoster.expectedToday} accounted`
    );

    return acc;
  }

  public markMissingPersonFound(
    incidentOrDrillId: string,
    category: 'STUDENT' | 'STAFF' | 'VISITOR',
    personName: string,
    classId?: string,
    session?: UserSession
  ): EmergencyAccountability {
    const acc = this.getAccountability(incidentOrDrillId, session?.campusId || 'campus-main');

    if (category === 'STUDENT' && classId) {
      const cls = acc.classRosters.find((c) => c.classId === classId);
      if (cls) {
        cls.unaccountedStudents = cls.unaccountedStudents.filter((s) => !s.studentName.includes(personName));
        cls.accountedCount = Math.min(cls.expectedToday, cls.accountedCount + 1);
        cls.unaccountedCount = Math.max(0, cls.unaccountedCount - 1);
        cls.status = cls.unaccountedCount === 0 ? 'ALL_ACCOUNTED' : 'HAS_MISSING';
      }
    } else if (category === 'STAFF' && acc.staffRosters[0]) {
      acc.staffRosters[0].accountedCount = Math.min(
        acc.staffRosters[0].totalExpected,
        acc.staffRosters[0].accountedCount + 1
      );
      acc.staffRosters[0].unaccountedCount = Math.max(0, acc.staffRosters[0].unaccountedCount - 1);
      acc.staffSummary.accounted = acc.staffRosters[0].accountedCount;
      acc.staffSummary.unaccounted = acc.staffRosters[0].unaccountedCount;
    }

    acc.studentSummary.accounted = acc.classRosters.reduce((sum, c) => sum + c.accountedCount, 0);
    acc.studentSummary.unaccounted = acc.classRosters.reduce((sum, c) => sum + c.unaccountedCount, 0);
    acc.timestamp = new Date().toISOString();

    this.accountabilityRecords[incidentOrDrillId] = acc;
    this.saveAccountabilityToStorage();

    return acc;
  }
}

export const evacuationService = new EvacuationService();

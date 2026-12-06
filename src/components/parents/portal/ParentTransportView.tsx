/**
 * The Great Garden School OS - Parent Transport Portal View (Phase 13B)
 * Provides parents with authorized, privacy-preserved views of their children's
 * assigned school bus routes, pickup/drop-off stops, estimated timings, vehicle numbers,
 * driver & attendant safe names, emergency dispatch contacts, and request submission.
 */

import React, { useState, useEffect } from 'react';
import {
  Bus,
  MapPin,
  Clock,
  User,
  Shield,
  Phone,
  AlertTriangle,
  PlusCircle,
  FileEdit,
  CheckCircle2,
  Calendar,
  Info,
  ChevronRight,
  Send,
  X,
} from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { UserSession } from '../../../types/auth';
import { academicYearService } from '../../../services/academic/academicYearService';
import { studentTransportService } from '../../../services/transport/studentTransportService';
import { transportService } from '../../../services/transport/transportService';
import {
  StudentTransportPlan,
  StudentTransportRequest,
  StudentTransportChangeRequest,
  StudentTransportOperationalOverride,
  TransportPlanType,
} from '../../../types/transport';
import { transportTripService } from '../../../services/transport/transportTripService';
import { transportGpsService } from '../../../services/transport/gpsProviderService';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface ParentTransportViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentTransportView: React.FC<ParentTransportViewProps> = ({
  child,
  session,
}) => {
  const [data, setData] = useState(() =>
    studentTransportService.getParentChildTransport(child.id, session?.userId || '')
  );
  const [myRequests, setMyRequests] = useState<StudentTransportRequest[]>([]);
  const [myChangeRequests, setMyChangeRequests] = useState<StudentTransportChangeRequest[]>([]);

  // Modals
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showChangeModal, setShowChangeModal] = useState(false);

  // New Request Form State
  const [reqType, setReqType] = useState<TransportPlanType>('FULL_ROUND_TRIP');
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [requestedDate, setRequestedDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  // Change Request Form State
  const [changeType, setChangeType] = useState<'PERMANENT_CHANGE' | 'TEMPORARY_OVERRIDE'>('PERMANENT_CHANGE');
  const [changeReason, setChangeReason] = useState('');
  const [proposedStopId, setProposedStopId] = useState('');
  const [changeEffectiveDate, setChangeEffectiveDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [submittingChange, setSubmittingChange] = useState(false);

  const availableStops = transportService.getStopsByCampus(child.campusId).filter((s) => s.status === 'ACTIVE');

  const reloadData = () => {
    setData(studentTransportService.getParentChildTransport(child.id, session?.userId || ''));
    setMyRequests(
      studentTransportService
        .getParentRequests()
        .filter((r) => r.studentId === child.id)
    );
    setMyChangeRequests(
      studentTransportService
        .getChangeRequests()
        .filter((c) => c.studentId === child.id)
    );
  };

  useEffect(() => {
    reloadData();
    const unsub = studentTransportService.subscribe(reloadData);
    return unsub;
  }, [child.id]);

  const { plan, vehicleFleetNumber, driverSafeName, attendantSafeName, emergencyDispatcherPhone, hasActiveOverride, temporaryDetails } = data;

  // Phase 13C: Active Live Trip for this child
  const childName = child.fullName || (child as any).name || 'Student';
  const todayDate = new Date().toISOString().split('T')[0];
  const allTrips = transportTripService.getAllTrips();
  const childTrip =
    allTrips.find(
      (t) => t.date === todayDate && (t.studentRoster || []).some((s) => s.studentId === child.id)
    ) ||
    allTrips.find((t) => (t.studentRoster || []).some((s) => s.studentId === child.id));

  const studentTripRecord = (childTrip?.studentRoster || []).find((s) => s.studentId === child.id);
  const nextStop = (childTrip?.stopProgression || []).find((s) => s.status === 'PENDING');
  const completedStopsCount = (childTrip?.stopProgression || []).filter((s) => s.status === 'DEPARTED').length;
  const totalStopsCount = (childTrip?.stopProgression || []).length;

  const handleSubmitNewRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupAddress.trim()) return;

    setSubmittingReq(true);
    try {
      studentTransportService.submitParentTransportRequest({
        organizationId: (child as any).organizationId || session?.organizationId || 'org_the_great_garden',
        campusId: child.campusId || 'campus_tgg_main',
        studentId: child.id,
        studentName: childName,
        studentAdmissionNumber: child.admissionNumber,
        academicYearId: academicYearService.getCurrentAcademicYear()?.id || 'ay_2025_2026',
        parentId: session?.userId || 'usr_parent_curr',
        parentName: session?.fullName || 'Guardian',
        parentPhone: session?.email || '+1 (555) 234-5678',
        parentEmail: session?.email,
        transportType: reqType,
        requestedEffectiveDate: requestedDate,
        notes: specialInstructions
          ? `${specialInstructions} (Home Address: ${pickupAddress})`
          : `Home Address: ${pickupAddress}`,
      });

      setShowRequestModal(false);
      setPickupAddress('');
      setDropoffAddress('');
      setSpecialInstructions('');
      reloadData();
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleSubmitChangeRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan || !changeReason.trim()) return;

    setSubmittingChange(true);
    try {
      studentTransportService.submitChangeRequest({
        planId: plan.id,
        organizationId: plan.organizationId,
        campusId: plan.campusId,
        studentId: child.id,
        studentName: childName,
        requesterId: session?.userId || 'usr_parent_curr',
        requesterName: session?.fullName || 'Parent / Guardian',
        requestedBy: 'parent',
        changeType: changeType,
        proposedChanges: {
          pickupStopId: proposedStopId || undefined,
          dropoffStopId: proposedStopId || undefined,
          effectiveFrom: changeEffectiveDate,
          reason: changeReason,
        },
      });

      setShowChangeModal(false);
      setChangeReason('');
      setProposedStopId('');
      reloadData();
    } finally {
      setSubmittingChange(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-xs">
              <Bus className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-slate-900">
                  School Transport & Bus Service
                </h2>
                {plan?.status === 'ACTIVE' && (
                  <Badge variant="emerald" size="xs">
                    Enrolled & Active
                  </Badge>
                )}
                {plan?.status === 'TEMPORARY' && (
                  <Badge variant="amber" size="xs">
                    Temporary Route
                  </Badge>
                )}
                {plan?.status === 'SUSPENDED' && (
                  <Badge variant="rose" size="xs">
                    Suspended
                  </Badge>
                )}
                {!plan && (
                  <Badge variant="slate" size="xs">
                    Not Enrolled
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Official route allocations, designated stops, and certified crew details for{' '}
                <strong className="text-slate-800">{childName}</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`tel:${emergencyDispatcherPhone}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-bold border border-rose-200 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              Dispatch: {emergencyDispatcherPhone}
            </a>
          </div>
        </div>
      </div>

      {/* Active Operational Override Alert */}
      {hasActiveOverride && temporaryDetails && (
        <div className="bg-amber-50 rounded-2xl border border-amber-300 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs text-amber-900 space-y-1">
            <div className="font-bold flex items-center justify-between">
              <span>Active Temporary Transport Deviation</span>
              <span className="text-[11px] font-medium bg-amber-200/80 px-2 py-0.5 rounded-full">
                Until {temporaryDetails.effectiveUntil}
              </span>
            </div>
            <p>
              An operational override is currently active: <strong>{temporaryDetails.reason}</strong>.
              Assigned Alternate Route: <strong>{temporaryDetails.overridePickupRouteCode || 'Special Service'}</strong> at{' '}
              <strong>{temporaryDetails.overridePickupStopName || 'Assigned Alternate Stop'}</strong>.
            </p>
            <p className="text-[11px] text-amber-800">
              Authorized by {temporaryDetails.authorizedByName}. Regular route schedule will automatically resume following {temporaryDetails.effectiveUntil}.
            </p>
          </div>
        </div>
      )}

      {/* Phase 13C: Live Bus Tracking & Real-Time Operational Status */}
      {childTrip && (
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-700 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-700/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <Bus className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">
                    {childTrip.routeCode} — {childTrip.direction === 'PICKUP' ? 'Morning Pickup Run' : childTrip.direction === 'DROPOFF' ? 'Afternoon Dropoff Run' : 'Round Trip Run'}
                  </span>
                  {childTrip.status === 'IN_PROGRESS' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      LIVE EN ROUTE
                    </span>
                  )}
                  {childTrip.status === 'DELAYED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      DELAYED (+{childTrip.delayMinutes}m)
                    </span>
                  )}
                  {childTrip.status === 'COMPLETED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-700 text-slate-300 border border-slate-600">
                      COMPLETED
                    </span>
                  )}
                  {childTrip.status === 'SCHEDULED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">
                      SCHEDULED
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300">
                  Vehicle: <strong className="text-white">{childTrip.assignedVehicleRegistration || childTrip.vehicleRegistrationNumber || childTrip.vehicleFleetNumber}</strong> • Driver: {childTrip.driverName}
                </p>
              </div>
            </div>

            {/* Attendance Status for This Child */}
            {studentTripRecord && (
              <div className="bg-slate-800/80 border border-slate-700 px-3 py-2 rounded-xl flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Student Boarding Status
                  </span>
                  <span className={`text-xs font-bold ${
                    studentTripRecord.dropoffStatus === 'DROPPED_OFF'
                      ? 'text-sky-400'
                      : studentTripRecord.boardingStatus === 'BOARDED'
                      ? 'text-emerald-400'
                      : studentTripRecord.boardingStatus === 'NO_SHOW'
                      ? 'text-rose-400'
                      : 'text-amber-300'
                  }`}>
                    {studentTripRecord.dropoffStatus === 'DROPPED_OFF'
                      ? `Safely Dropped Off (${studentTripRecord.dropoffTime ? new Date(studentTripRecord.dropoffTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recorded'})`
                      : studentTripRecord.boardingStatus === 'BOARDED'
                      ? `Safely Boarded (${studentTripRecord.boardingTime ? new Date(studentTripRecord.boardingTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recorded'})`
                      : studentTripRecord.boardingStatus === 'NO_SHOW'
                      ? 'Marked No-Show'
                      : 'Awaiting Bus Arrival'}
                  </span>
                </div>
                <div className={`w-3 h-3 rounded-full ${
                  studentTripRecord.dropoffStatus === 'DROPPED_OFF'
                    ? 'bg-sky-500'
                    : studentTripRecord.boardingStatus === 'BOARDED'
                    ? 'bg-emerald-500'
                    : studentTripRecord.boardingStatus === 'NO_SHOW'
                    ? 'bg-rose-500'
                    : 'bg-amber-400'
                }`} />
              </div>
            )}
          </div>

          {/* Real-Time Progress & ETA */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-800/60 border border-slate-700/60 p-3 rounded-xl">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                Route Progress
              </span>
              <span className="text-base font-black text-white">
                {completedStopsCount} / {totalStopsCount} Stops
              </span>
              <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all"
                  style={{
                    width: `${totalStopsCount > 0 ? (completedStopsCount / totalStopsCount) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="bg-slate-800/60 border border-slate-700/60 p-3 rounded-xl">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                Next Waypoint
              </span>
              <span className="text-sm font-bold text-white truncate block">
                {nextStop ? nextStop.stopName : 'Route Final Destination'}
              </span>
              <span className="text-[11px] text-slate-400 mt-1 block">
                {nextStop ? `Scheduled: ${nextStop.scheduledArrivalTime}` : 'En route to terminus'}
              </span>
            </div>

            <div className="bg-slate-800/60 border border-slate-700/60 p-3 rounded-xl">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                Live Speed & Location
              </span>
              <span className="text-sm font-bold text-white">
                {childTrip.lastKnownGps ? `${Math.round(childTrip.lastKnownGps.speedKph || 0)} km/h` : 'Tracking Active'}
              </span>
              <span className="text-[11px] text-emerald-400 mt-1 block">
                {childTrip.lastKnownGps ? `GPS verified ${new Date(childTrip.lastKnownGps.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : 'Signal standby'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Transport Plan Display */}
      {plan ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Morning Pickup Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                    AM
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Morning Pickup</h3>
                    <p className="text-[11px] text-slate-500">To School Campus</p>
                  </div>
                </div>
                <Badge variant="blue" size="xs">
                  {plan.pickupRouteCode || 'Route'}
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                      Boarding Stop
                    </span>
                    <span className="font-bold text-slate-800 text-sm">
                      {plan.pickupStopName || 'Not Assigned'}
                    </span>
                    <span className="text-slate-500 text-[11px] block">
                      Stop Code: {plan.pickupStopCode || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50 p-2.5 rounded-xl flex items-center gap-2">
                    <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                        Estimated Pickup
                      </span>
                      <span className="font-black text-slate-800 text-sm">
                        {plan.pickupTime || '07:15 AM'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl flex items-center gap-2">
                    <Bus className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                        Bus Number
                      </span>
                      <span className="font-black text-slate-800 text-sm">
                        {vehicleFleetNumber || 'BUS-001'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Driver: <strong className="text-slate-700">{driverSafeName}</strong></span>
              <span>Attendant: <strong className="text-slate-700">{attendantSafeName}</strong></span>
            </div>
          </div>

          {/* Afternoon Drop-off Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    PM
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Afternoon Drop-off</h3>
                    <p className="text-[11px] text-slate-500">From School Campus to Home</p>
                  </div>
                </div>
                <Badge variant="purple" size="xs">
                  {plan.dropoffRouteCode || 'Route'}
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                      Disembarkation Stop
                    </span>
                    <span className="font-bold text-slate-800 text-sm">
                      {plan.dropoffStopName || 'Not Assigned'}
                    </span>
                    <span className="text-slate-500 text-[11px] block">
                      Stop Code: {plan.dropoffStopCode || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50 p-2.5 rounded-xl flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                        Estimated Drop-off
                      </span>
                      <span className="font-black text-slate-800 text-sm">
                        {plan.dropoffTime || '15:45 PM'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl flex items-center gap-2">
                    <Bus className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                        Bus Number
                      </span>
                      <span className="font-black text-slate-800 text-sm">
                        {plan.dropoffVehicleFleetNumber || vehicleFleetNumber || 'BUS-001'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Operating: <strong className="text-slate-700">Monday – Friday</strong></span>
              <span className="text-emerald-700 font-bold">Standard School Calendar</span>
            </div>
          </div>
        </div>
      ) : (
        /* Empty State: No Transport Assigned */
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <Bus className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              No Active Transport Plan for {childName}
            </h3>
            <p className="text-xs text-slate-500">
              Your child is not currently allocated to a school bus route. You can submit an official transport enrollment request below to join a route in your neighbourhood.
            </p>
          </div>
          <div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowRequestModal(true)}
              leftIcon={<PlusCircle className="w-4 h-4" />}
            >
              Request School Bus Enrollment
            </Button>
          </div>
        </div>
      )}

      {/* Parent Action Strip */}
      {plan && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Need to change your pickup stop, report a residential move, or request a temporary route deviation?
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setShowChangeModal(true)}
              leftIcon={<FileEdit className="w-3.5 h-3.5 text-slate-500" />}
            >
              Request Stop / Route Change
            </Button>
          </div>
        </div>
      )}

      {/* Safety & Protocol Notice */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 flex items-start gap-3">
        <Shield className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 space-y-1">
          <h4 className="font-bold text-slate-900">School Transport Safety Protocols</h4>
          <p>
            • Please ensure students arrive at the morning pickup stop <strong>5 minutes prior</strong> to the scheduled departure time.
          </p>
          <p>
            • Kindergarten through Grade 3 students will only be released to an authorized guardian possessing the digital Parent Pickup Pass.
          </p>
          <p>
            • In case of immediate schedule questions or delays, contact school dispatch directly at{' '}
            <strong className="text-slate-800">{emergencyDispatcherPhone}</strong>.
          </p>
        </div>
      </div>

      {/* My Transport Requests & History */}
      {(myRequests.length > 0 || myChangeRequests.length > 0) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            My Submitted Transport Requests ({myRequests.length + myChangeRequests.length})
          </h3>
          <div className="divide-y divide-slate-100">
            {myRequests.map((req) => (
              <div key={req.id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800 flex items-center gap-2">
                    <span>New Enrollment Request</span>
                    <Badge
                      variant={
                        req.status === 'APPROVED'
                          ? 'emerald'
                          : req.status === 'REJECTED'
                          ? 'rose'
                          : 'amber'
                      }
                      size="xs"
                    >
                      {req.status}
                    </Badge>
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    Pickup: {req.pickupAddress} • Effective: {req.requestedEffectiveDate}
                  </p>
                </div>
                <span className="text-slate-400 text-[10px]">
                  {new Date(req.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}

            {myChangeRequests.map((chg) => (
              <div key={chg.id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800 flex items-center gap-2">
                    <span>Route / Stop Change Request</span>
                    <Badge
                      variant={
                        chg.status === 'APPLIED'
                          ? 'emerald'
                          : chg.status === 'REJECTED'
                          ? 'rose'
                          : 'amber'
                      }
                      size="xs"
                    >
                      {chg.status}
                    </Badge>
                  </div>
                  <p className="text-slate-500 text-[11px]">
                    Reason: {chg.proposedChanges.reason}
                  </p>
                </div>
                <span className="text-slate-400 text-[10px]">
                  {new Date(chg.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: New Transport Request */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Request School Transport for {childName}
              </h3>
              <button
                onClick={() => setShowRequestModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewRequest} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Service Type</label>
                <select
                  value={reqType}
                  onChange={(e) => setReqType(e.target.value as TransportPlanType)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  <option value="FULL_ROUND_TRIP">Full Round-Trip (Morning & Afternoon)</option>
                  <option value="PICKUP_ONLY">Morning Pickup Only</option>
                  <option value="DROPOFF_ONLY">Afternoon Drop-off Only</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Pickup Address / Nearest Landmark *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 742 Evergreen Terrace, Springfield"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Drop-off Address (if different from morning)</label>
                <input
                  type="text"
                  placeholder="Leave empty if same as morning pickup"
                  value={dropoffAddress}
                  onChange={(e) => setDropoffAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Requested Effective Date</label>
                <input
                  type="date"
                  required
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Special Medical or Boarding Instructions</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Inhaler carried in bag, must sit near bus attendant"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setShowRequestModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="xs"
                  disabled={submittingReq}
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                >
                  {submittingReq ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Change Request */}
      {showChangeModal && plan && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Request Transport Change for {childName}
              </h3>
              <button
                onClick={() => setShowChangeModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitChangeRequest} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Change Scope</label>
                <select
                  value={changeType}
                  onChange={(e) => setChangeType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  <option value="PERMANENT_CHANGE">Permanent Route / Stop Reallocation</option>
                  <option value="TEMPORARY_OVERRIDE">Temporary Route Deviation</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Desired New Designated Stop</label>
                <select
                  value={proposedStopId}
                  onChange={(e) => setProposedStopId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  <option value="">-- Keep Current Stop / Just Change Address --</option>
                  {availableStops.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.stopCode} - {st.name} ({st.address})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason for Request *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Relocating to new residence, changing guardian pickup point"
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Effective Date</label>
                <input
                  type="date"
                  required
                  value={changeEffectiveDate}
                  onChange={(e) => setChangeEffectiveDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setShowChangeModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="xs"
                  disabled={submittingChange}
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                >
                  {submittingChange ? 'Submitting...' : 'Submit Change Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

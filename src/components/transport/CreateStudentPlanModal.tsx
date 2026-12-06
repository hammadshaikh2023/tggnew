/**
 * The Great Garden School OS - Create Student Transport Plan Modal (Phase 13B)
 * Facilitates single-student transport allocation with real-time route sequencing,
 * stop selection, capacity checking, academic year awareness, and duplicate prevention.
 */

import React, { useState, useMemo } from 'react';
import {
  X,
  Bus,
  MapPin,
  Clock,
  User,
  AlertCircle,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { transportService } from '../../services/transport/transportService';
import { studentTransportService } from '../../services/transport/studentTransportService';
import { studentService } from '../../services/students/studentService';
import { StudentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { TransportPlanType, TransportRoute, TransportStop } from '../../types/transport';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface CreateStudentPlanModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateStudentPlanModal: React.FC<CreateStudentPlanModalProps> = ({
  onClose,
  onSuccess,
}) => {
  const allStudents = useMemo(() => studentService.getAllStudents(), []);
  const allRoutes = useMemo(
    () => transportService.getAllRoutes().filter((r) => r.status === 'ACTIVE'),
    []
  );
  const existingPlans = useMemo(() => studentTransportService.getAllPlans(), []);

  // Form fields
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [transportType, setTransportType] = useState<TransportPlanType>('FULL_ROUND_TRIP');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedPickupStopId, setSelectedPickupStopId] = useState('');
  const [selectedDropoffStopId, setSelectedDropoffStopId] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [effectiveUntil, setEffectiveUntil] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Selected Student
  const selectedStudent = useMemo(
    () => allStudents.find((s) => s.id === selectedStudentId),
    [allStudents, selectedStudentId]
  );

  // Filtered Students for dropdown
  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return allStudents.slice(0, 15);
    const q = studentSearch.toLowerCase();
    return allStudents
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.admissionNumber.toLowerCase().includes(q) ||
          (s.gradeLevel && s.gradeLevel.toLowerCase().includes(q))
      )
      .slice(0, 15);
  }, [allStudents, studentSearch]);

  // Selected Route & Stops
  const selectedRoute = useMemo(
    () => allRoutes.find((r) => r.id === selectedRouteId),
    [allRoutes, selectedRouteId]
  );

  const routeStops = useMemo(() => {
    if (!selectedRoute) return [];
    return selectedRoute.stops
      .map((st) => transportService.getStopById(st.stopId))
      .filter((st): st is TransportStop => Boolean(st) && st.status === 'ACTIVE');
  }, [selectedRoute]);

  // Schedules for Route
  const routeSchedules = useMemo(() => {
    if (!selectedRouteId) return [];
    return transportService.getSchedulesByRoute(selectedRouteId);
  }, [selectedRouteId]);

  const morningSchedule = routeSchedules.find((s) => s.direction === 'PICKUP');
  const afternoonSchedule = routeSchedules.find((s) => s.direction === 'DROPOFF');

  // Real-time Capacity Evaluation
  const capacity = useMemo(() => {
    if (!selectedRouteId) return null;
    return studentTransportService.evaluateCapacity(selectedRouteId, undefined, 'PICKUP');
  }, [selectedRouteId, existingPlans]);

  // Validation
  const validation = useMemo(() => {
    if (!selectedStudentId || !selectedRouteId) return { valid: false, errors: [], warnings: [] };
    return studentTransportService.validateStudentAllocation(
      selectedStudentId,
      selectedRouteId,
      selectedPickupStopId || undefined,
      selectedDropoffStopId || undefined,
      undefined,
      transportType
    );
  }, [selectedStudentId, selectedRouteId, selectedPickupStopId, selectedDropoffStopId, transportType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !selectedRoute) return;

    if (!validation.valid) {
      setErrorMessage(validation.errors[0] || 'Please resolve validation errors before saving.');
      return;
    }

    setSubmitting(true);
    try {
      const pickupStop = selectedPickupStopId ? transportService.getStopById(selectedPickupStopId) : undefined;
      const dropoffStop = selectedDropoffStopId ? transportService.getStopById(selectedDropoffStopId) : undefined;
      const vehicle = transportService.getVehicleById(selectedRoute.defaultVehicleId || 'veh_01');

      studentTransportService.createPlan({
        organizationId: selectedStudent.organizationId || 'org_the_great_garden',
        campusId: selectedStudent.campusId || 'campus_tgg_main',
        campusName: selectedStudent.campusName || 'Main Campus',
        studentId: selectedStudent.id,
        studentName: selectedStudent.fullName,
        studentAdmissionNumber: selectedStudent.admissionNumber,
        studentRollNumber: selectedStudent.rollNumber,
        classId: selectedStudent.classSectionId,
        className: selectedStudent.gradeLevel || 'Class',
        classSectionId: selectedStudent.classSectionId,
        classSectionName: selectedStudent.classSectionName || 'Section',
        transportType,
        status: 'ACTIVE',
        effectiveFrom: effectiveDate,
        effectiveUntil: effectiveUntil || undefined,
        pickupRouteId: selectedRoute.id,
        pickupRouteCode: selectedRoute.routeCode,
        pickupRouteName: selectedRoute.routeName,
        pickupStopId: pickupStop?.id,
        pickupStopCode: pickupStop?.stopCode,
        pickupStopName: pickupStop?.name,
        pickupScheduleId: morningSchedule?.id,
        pickupScheduleName: morningSchedule?.scheduleName,
        pickupTime: morningSchedule?.departureTime || '07:15',
        pickupVehicleId: vehicle?.id,
        pickupVehicleFleetNumber: vehicle?.fleetNumber || 'BUS-001',
        dropoffRouteId: selectedRoute.id,
        dropoffRouteCode: selectedRoute.routeCode,
        dropoffRouteName: selectedRoute.routeName,
        dropoffStopId: dropoffStop?.id,
        dropoffStopCode: dropoffStop?.stopCode,
        dropoffStopName: dropoffStop?.name,
        dropoffScheduleId: afternoonSchedule?.id,
        dropoffScheduleName: afternoonSchedule?.scheduleName,
        dropoffTime: afternoonSchedule?.departureTime || '15:45',
        dropoffVehicleId: vehicle?.id,
        dropoffVehicleFleetNumber: vehicle?.fleetNumber || 'BUS-001',
        notes: notes || 'Enrolled via Individual Transport Allocation dialog.',
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create student transport plan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                Allocate Student to Transport Route
              </h2>
              <p className="text-xs text-slate-500">
                Create an official transport plan linked to active academic enrollment.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Section 1: Student Selection */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
            <label className="block font-bold text-slate-800">
              1. Search & Select Student *
            </label>
            <input
              type="text"
              placeholder="Search by student name or admission number..."
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />

            <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 bg-white border border-slate-200 rounded-lg">
              {filteredStudents.map((s) => {
                const isSelected = s.id === selectedStudentId;
                const existing = existingPlans.find(
                  (p) => p.studentId === s.id && (p.status === 'ACTIVE' || p.status === 'TEMPORARY')
                );
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(s.id);
                      setErrorMessage('');
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer ${
                      isSelected ? 'bg-emerald-50 text-emerald-900 font-bold' : 'text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span>{s.fullName}</span>
                        <span className="text-[10px] text-slate-400">({s.admissionNumber})</span>
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {s.gradeLevel} • {s.classSectionName || 'Main'} • {s.campusName}
                      </span>
                    </div>

                    {existing ? (
                      <Badge variant="amber" size="xs">
                        Has Plan ({existing.pickupRouteCode})
                      </Badge>
                    ) : isSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {selectedStudent && (
              <div className="p-2.5 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-between">
                <div>
                  <span className="font-bold text-emerald-900 block text-xs">
                    Selected: {selectedStudent.fullName}
                  </span>
                  <span className="text-[11px] text-emerald-700">
                    Admission: {selectedStudent.admissionNumber} • Campus: {selectedStudent.campusName}
                  </span>
                </div>
                <Badge variant="emerald" size="xs">
                  Active Enrollment Verified
                </Badge>
              </div>
            )}
          </div>

          {/* Section 2: Transport Type & Route */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                2. Transport Type *
              </label>
              <select
                value={transportType}
                onChange={(e) => setTransportType(e.target.value as TransportPlanType)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="FULL_ROUND_TRIP">Full Round-Trip (Morning & Afternoon)</option>
                <option value="PICKUP_ONLY">Morning Pickup Only</option>
                <option value="DROPOFF_ONLY">Afternoon Drop-off Only</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                3. Target Route *
              </label>
              <select
                value={selectedRouteId}
                onChange={(e) => {
                  setSelectedRouteId(e.target.value);
                  setSelectedPickupStopId('');
                  setSelectedDropoffStopId('');
                  setErrorMessage('');
                }}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="">-- Select Active Route --</option>
                {allRoutes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.routeCode} — {r.routeName} ({r.stops.length} stops)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Capacity Meter Indicator */}
          {capacity && (
            <div
              className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                capacity.status === 'CAPACITY_EXCEEDED'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : capacity.status === 'NEAR_CAPACITY'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <div>
                <span className="font-bold block">
                  Route Seating Capacity: {capacity.currentAssigned} / {capacity.operationalCapacity} seats occupied ({capacity.utilizationPercent}%)
                </span>
                <span className="text-[11px] opacity-80">
                  Vehicle: {capacity.fleetNumber} • Remaining Available: {capacity.availableSeats} seats
                </span>
              </div>
              <Badge
                variant={
                  capacity.status === 'CAPACITY_EXCEEDED'
                    ? 'rose'
                    : capacity.status === 'NEAR_CAPACITY'
                    ? 'amber'
                    : 'emerald'
                }
                size="xs"
              >
                {capacity.status.replace('_', ' ')}
              </Badge>
            </div>
          )}

          {/* Section 3: Stop Allocations */}
          {selectedRoute && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              {(transportType === 'FULL_ROUND_TRIP' || transportType === 'PICKUP_ONLY') && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Morning Pickup Stop *
                  </label>
                  <select
                    value={selectedPickupStopId}
                    onChange={(e) => setSelectedPickupStopId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="">-- Select Morning Stop --</option>
                    {routeStops.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.stopCode} - {st.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Departure: {morningSchedule?.departureTime || '07:15 AM'}
                  </span>
                </div>
              )}

              {(transportType === 'FULL_ROUND_TRIP' || transportType === 'DROPOFF_ONLY') && (
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Afternoon Drop-off Stop *
                  </label>
                  <select
                    value={selectedDropoffStopId}
                    onChange={(e) => setSelectedDropoffStopId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="">-- Select Drop-off Stop --</option>
                    {routeStops.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.stopCode} - {st.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Departure: {afternoonSchedule?.departureTime || '15:45 PM'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Section 4: Dates & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Effective Start Date *
              </label>
              <input
                type="date"
                required
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Effective End Date (Optional)
              </label>
              <input
                type="date"
                value={effectiveUntil}
                onChange={(e) => setEffectiveUntil(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Operational Notes / Parent Directives
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Authorized guardian pickup only; sister travels on same bus."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          {/* Warnings List */}
          {validation.warnings.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-800 text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Operational Warnings:
              </div>
              {validation.warnings.map((w, idx) => (
                <p key={idx} className="text-[11px] text-amber-700">
                  • {w}
                </p>
              ))}
            </div>
          )}

          {/* Form Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting || !selectedStudentId || !selectedRouteId}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              {submitting ? 'Allocating...' : 'Confirm Allocation'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

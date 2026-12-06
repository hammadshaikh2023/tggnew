/**
 * The Great Garden School OS - Bulk Student Allocation Wizard (Phase 13B)
 * Facilitates class-wide or cohort-wide batch assignment to transport routes,
 * dynamic seat locking, capacity exhaustion warnings, and bulk validation.
 */

import React, { useState, useMemo } from 'react';
import {
  X,
  Users,
  Bus,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { studentService } from '../../services/students/studentService';
import { transportService } from '../../services/transport/transportService';
import { studentTransportService } from '../../services/transport/studentTransportService';
import { TransportPlanType, BulkAllocationPreview } from '../../types/transport';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface BulkAllocationModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const BulkAllocationModal: React.FC<BulkAllocationModalProps> = ({
  onClose,
  onSuccess,
}) => {
  const allStudents = useMemo(() => studentService.getAllStudents(), []);
  const allRoutes = useMemo(
    () => transportService.getAllRoutes().filter((r) => r.status === 'ACTIVE'),
    []
  );

  // Wizard state
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Filters
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Route & allocation parameters
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedPickupStopId, setSelectedPickupStopId] = useState('');
  const [selectedDropoffStopId, setSelectedDropoffStopId] = useState('');
  const [transportType, setTransportType] = useState<TransportPlanType>('FULL_ROUND_TRIP');
  const [effectiveFrom, setEffectiveFrom] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [bulkNotes, setBulkNotes] = useState('');

  // Execution
  const [executing, setExecuting] = useState(false);
  const [resultMessage, setResultMessage] = useState('');

  // Extract distinct grades
  const grades = useMemo(() => {
    const set = new Set(allStudents.map((s) => s.gradeLevel).filter(Boolean));
    return Array.from(set);
  }, [allStudents]);

  // Filtered students based on cohort
  const eligibleStudents = useMemo(() => {
    return allStudents.filter((s) => {
      if (selectedGrade && s.gradeLevel !== selectedGrade) return false;
      if (selectedSection && s.classSectionName !== selectedSection) return false;
      return true;
    });
  }, [allStudents, selectedGrade, selectedSection]);

  // Selected route object
  const selectedRoute = useMemo(
    () => allRoutes.find((r) => r.id === selectedRouteId),
    [allRoutes, selectedRouteId]
  );

  const routeStops = useMemo(() => {
    if (!selectedRoute) return [];
    return selectedRoute.stops
      .map((st) => transportService.getStopById(st.stopId))
      .filter((st) => st && st.status === 'ACTIVE');
  }, [selectedRoute]);

  // Bulk Allocation Preview
  const preview: BulkAllocationPreview | null = useMemo(() => {
    if (selectedStudentIds.length === 0 || !selectedRouteId) return null;

    return studentTransportService.previewBulkAllocation({
      studentIds: selectedStudentIds,
      pickupRouteId: selectedRouteId,
      pickupStopId: selectedPickupStopId || undefined,
      dropoffRouteId: selectedRouteId,
      dropoffStopId: selectedDropoffStopId || undefined,
      transportType,
      effectiveFrom,
      academicYearId: 'ay_2026_2027',
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      notes: bulkNotes,
    });
  }, [
    selectedStudentIds,
    selectedRouteId,
    selectedPickupStopId,
    selectedDropoffStopId,
    transportType,
    effectiveFrom,
    bulkNotes,
  ]);

  const handleToggleSelectAll = () => {
    if (selectedStudentIds.length === eligibleStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(eligibleStudents.map((s) => s.id));
    }
  };

  const handleToggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((sId) => sId !== id) : [...prev, id]
    );
  };

  const handleExecute = () => {
    if (!preview || preview.validCount === 0) return;

    setExecuting(true);
    try {
      const result = studentTransportService.executeBulkAllocation({
        studentIds: selectedStudentIds,
        pickupRouteId: selectedRouteId,
        pickupStopId: selectedPickupStopId || undefined,
        dropoffRouteId: selectedRouteId,
        dropoffStopId: selectedDropoffStopId || undefined,
        transportType,
        effectiveFrom,
        academicYearId: 'ay_2026_2027',
        organizationId: 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        notes: bulkNotes,
      });

      setResultMessage(
        `Successfully allocated ${result.successCount} students to Route ${selectedRoute?.routeCode}. (${result.failedCount} skipped due to existing active plans).`
      );
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1200);
    } catch (err: any) {
      setResultMessage(`Error during bulk execution: ${err.message}`);
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">
                Bulk Student Transport Allocation Wizard
              </h2>
              <p className="text-xs text-slate-500">
                Step {step} of 3: {step === 1 ? 'Cohort Selection' : step === 2 ? 'Route & Stops Config' : 'Capacity Impact Review'}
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

        {/* Step Indicator Strip */}
        <div className="flex items-center gap-2 text-xs font-bold">
          <span
            className={`px-3 py-1 rounded-full ${
              step === 1 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            1. Select Students ({selectedStudentIds.length})
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span
            className={`px-3 py-1 rounded-full ${
              step === 2 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            2. Configure Route & Stops
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span
            className={`px-3 py-1 rounded-full ${
              step === 3 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            3. Review & Execute
          </span>
        </div>

        {/* Step 1: Cohort Selection */}
        {step === 1 && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Filter by Grade / Class
                </label>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                >
                  <option value="">All Grade Levels</option>
                  {grades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Filter by Section
                </label>
                <input
                  type="text"
                  placeholder="e.g. Section A"
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                />
              </div>
            </div>

            {/* Students Checklist */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-2.5 bg-slate-100 flex items-center justify-between border-b border-slate-200">
                <span className="font-bold text-slate-800">
                  Eligible Students ({eligibleStudents.length})
                </span>
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="text-emerald-700 font-bold hover:underline cursor-pointer"
                >
                  {selectedStudentIds.length === eligibleStudents.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                {eligibleStudents.map((s) => {
                  const isChecked = selectedStudentIds.includes(s.id);
                  const existingPlan = studentTransportService.getPlanByStudentId(s.id);

                  return (
                    <div
                      key={s.id}
                      onClick={() => handleToggleStudent(s.id)}
                      className={`p-2.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-colors ${
                        isChecked ? 'bg-emerald-50/60' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <div>
                          <span className="font-bold text-slate-800">
                            {s.fullName}
                          </span>
                          <span className="text-[11px] text-slate-500 block">
                            Adm: {s.admissionNumber} • {s.gradeLevel} • {s.classSectionName || 'Main'}
                          </span>
                        </div>
                      </div>

                      {existingPlan && (
                        <Badge variant="amber" size="xs">
                          Has Active Plan ({existingPlan.pickupRouteCode})
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Route & Stops Config */}
        {step === 2 && (
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <span className="font-bold text-emerald-900 block">
                {selectedStudentIds.length} Students Selected for Allocation
              </span>
              <span className="text-[11px] text-emerald-700">
                Choose the route and stops that will serve this group.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Target Route *
                </label>
                <select
                  value={selectedRouteId}
                  onChange={(e) => {
                    setSelectedRouteId(e.target.value);
                    setSelectedPickupStopId('');
                    setSelectedDropoffStopId('');
                  }}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                >
                  <option value="">-- Choose Active Route --</option>
                  {allRoutes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.routeCode} — {r.routeName} ({r.stops.length} stops)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Transport Type
                </label>
                <select
                  value={transportType}
                  onChange={(e) => setTransportType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                >
                  <option value="FULL_ROUND_TRIP">Full Round-Trip</option>
                  <option value="PICKUP_ONLY">Morning Pickup Only</option>
                  <option value="DROPOFF_ONLY">Afternoon Drop-off Only</option>
                </select>
              </div>
            </div>

            {selectedRoute && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Morning Pickup Stop
                  </label>
                  <select
                    value={selectedPickupStopId}
                    onChange={(e) => setSelectedPickupStopId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                  >
                    <option value="">-- Select Morning Stop --</option>
                    {routeStops.map((st) => (
                      <option key={st?.id} value={st?.id}>
                        {st?.stopCode} - {st?.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Afternoon Drop-off Stop
                  </label>
                  <select
                    value={selectedDropoffStopId}
                    onChange={(e) => setSelectedDropoffStopId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                  >
                    <option value="">-- Select Drop-off Stop --</option>
                    {routeStops.map((st) => (
                      <option key={st?.id} value={st?.id}>
                        {st?.stopCode} - {st?.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Effective Start Date
                </label>
                <input
                  type="date"
                  required
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Batch Allocation Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Annual Grade 3 Class Corridor Assignment"
                  value={bulkNotes}
                  onChange={(e) => setBulkNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-hidden"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Review & Execute */}
        {step === 3 && preview && (
          <div className="space-y-3 text-xs">
            {/* Capacity Impact Gauge */}
            <div
              className={`p-4 rounded-xl border space-y-2 ${
                preview.capacityExceeded
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  <Bus className="w-4 h-4" />
                  Route Capacity Impact Projection
                </span>
                <Badge variant={preview.capacityExceeded ? 'rose' : 'emerald'} size="xs">
                  {preview.capacityExceeded ? 'CAPACITY EXCEEDED' : 'CAPACITY AVAILABLE'}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="bg-white/70 p-2 rounded-lg">
                  <span className="text-[10px] text-slate-500 block">Current Occupancy</span>
                  <span className="font-black text-sm">{preview.currentAssigned} seats</span>
                </div>
                <div className="bg-white/70 p-2 rounded-lg">
                  <span className="text-[10px] text-slate-500 block">Projected Total</span>
                  <span className="font-black text-sm">{preview.projectedAssigned} / {preview.operationalCapacity}</span>
                </div>
                <div className="bg-white/70 p-2 rounded-lg">
                  <span className="text-[10px] text-slate-500 block">Remaining Seats</span>
                  <span className="font-black text-sm">{preview.projectedAvailable} seats</span>
                </div>
              </div>

              {preview.capacityExceeded && (
                <p className="text-[11px] text-rose-800 font-bold pt-1">
                  Warning: Executing this allocation will exceed the safe operational seating threshold of Route {selectedRoute?.routeCode}.
                </p>
              )}
            </div>

            {/* Validation Breakdown Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-2.5 bg-slate-100 font-bold text-slate-800 flex items-center justify-between">
                <span>Student Allocation Status ({preview.validCount} Valid, {preview.invalidCount} Skipped)</span>
              </div>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                {preview.validations.map((v) => (
                  <div key={v.studentId} className="p-2.5 flex items-center justify-between text-[11px]">
                    <div>
                      <span className="font-bold text-slate-800">{v.studentName}</span>
                      <span className="text-slate-400 ml-1">({v.admissionNumber})</span>
                      {v.reasons.length > 0 && (
                        <span className="text-slate-500 block text-[10px]">
                          {v.reasons.join(', ')}
                        </span>
                      )}
                    </div>
                    <Badge variant={v.valid ? 'emerald' : 'rose'} size="xs">
                      {v.valid ? 'Ready' : 'Skip'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {resultMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-bold">
                {resultMessage}
              </div>
            )}
          </div>
        )}

        {/* Wizard Navigation Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            {step > 1 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep((s) => (s - 1) as any)}
              >
                Back
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>

            {step < 3 ? (
              <Button
                variant="primary"
                size="sm"
                disabled={step === 1 && selectedStudentIds.length === 0}
                onClick={() => setStep((s) => (s + 1) as any)}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={executing || !preview || preview.validCount === 0}
                onClick={handleExecute}
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
              >
                {executing ? 'Allocating...' : `Execute Allocation (${preview?.validCount || 0} Students)`}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

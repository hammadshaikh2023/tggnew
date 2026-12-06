/**
 * The Great Garden School OS - Boarding & Drop-Off Attendance Console (Phase 13C)
 * Stop-by-stop student manifest, 1-tap boarding/drop-off, no-show logging, and alternate handover verification.
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Bus,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MapPin,
  Clock,
  ShieldCheck,
  Search,
  Filter,
  Check,
  UserCheck,
  UserX,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import {
  TransportTrip,
  TransportTripStudent,
  TransportBoardingStatus,
  TransportDropoffStatus,
} from '../../types/transport';
import { transportTripService } from '../../services/transport/transportTripService';
import { useToast } from '../ui/Toast';

interface TransportBoardingDropoffTabProps {
  initialTripId?: string;
  onOpenMobileTerminal?: (trip: TransportTrip) => void;
}

export const TransportBoardingDropoffTab: React.FC<TransportBoardingDropoffTabProps> = ({
  initialTripId,
  onOpenMobileTerminal,
}) => {
  const { success, error: showError, info } = useToast();
  const [, setRefreshTick] = useState(0);

  useEffect(() => {
    return transportTripService.subscribe(() => setRefreshTick((n) => n + 1));
  }, []);

  const allTrips = transportTripService.getAllTrips();
  const [selectedTripId, setSelectedTripId] = useState<string>(
    initialTripId || (allTrips.length > 0 ? allTrips[0].id : '')
  );
  const [selectedStopId, setSelectedStopId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Alternate Handover Modal
  const [alternateStudent, setAlternateStudent] = useState<TransportTripStudent | null>(null);
  const [alternatePersonName, setAlternatePersonName] = useState<string>('');
  const [alternateRelationship, setAlternateRelationship] = useState<string>('Grandparent');
  const [alternatePhone, setAlternatePhone] = useState<string>('');
  const [alternateNotes, setAlternateNotes] = useState<string>('');

  // Status Correction Modal
  const [correctionStudent, setCorrectionStudent] = useState<TransportTripStudent | null>(null);
  const [correctionType, setCorrectionType] = useState<'BOARDING' | 'DROPOFF'>('BOARDING');
  const [newStatus, setNewStatus] = useState<string>('');
  const [correctionReason, setCorrectionReason] = useState<string>('');

  // No-Show Reason Modal
  const [noShowTarget, setNoShowTarget] = useState<{
    studentId: string;
    stopId: string;
    stopName: string;
  } | null>(null);
  const [noShowReason, setNoShowReason] = useState<string>('Absent at pickup');

  // Bulk Board Confirmation Modal
  const [bulkBoardTarget, setBulkBoardTarget] = useState<{
    stopId: string;
    stopName: string;
    students: TransportTripStudent[];
  } | null>(null);

  const currentTrip = allTrips.find((t) => t.id === selectedTripId) || allTrips[0];
  const manifest = currentTrip?.studentRoster || [];

  // Unique stops on this trip
  const stopsList = useMemo(() => {
    if (!currentTrip) return [];
    const map = new Map<string, { id: string; name: string }>();
    manifest.forEach((st) => {
      if (currentTrip.direction === 'PICKUP') {
        map.set(st.pickupStopId, { id: st.pickupStopId, name: st.pickupStopName });
      } else {
        map.set(st.dropoffStopId, { id: st.dropoffStopId, name: st.dropoffStopName });
      }
    });
    return Array.from(map.values());
  }, [currentTrip, manifest]);

  // Filtered student list
  const filteredStudents = useMemo(() => {
    return manifest.filter((st) => {
      const activeStopId = currentTrip?.direction === 'PICKUP' ? st.pickupStopId : st.dropoffStopId;
      if (selectedStopId !== 'ALL' && activeStopId !== selectedStopId) return false;
      if (statusFilter !== 'ALL') {
        if (currentTrip?.direction === 'PICKUP' && st.boardingStatus !== statusFilter) return false;
        if (currentTrip?.direction === 'DROPOFF' && st.dropoffStatus !== statusFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = st.studentName.toLowerCase().includes(q);
        const matchAdm = st.admissionNumber.toLowerCase().includes(q);
        const matchClass = st.className.toLowerCase().includes(q);
        if (!matchName && !matchAdm && !matchClass) return false;
      }
      return true;
    });
  }, [manifest, selectedStopId, statusFilter, searchQuery, currentTrip]);

  // Action handlers
  const handleBoardStudent = (studentId: string, stopId: string, stopName: string) => {
    if (!currentTrip) return;
    transportTripService.recordStudentBoarding(currentTrip.id, studentId, stopId, stopName, 'MANUAL_CONSOLE');
  };

  const handleNoShowStudent = (studentId: string, stopId: string, stopName: string) => {
    if (!currentTrip) return;
    setNoShowReason('Absent at pickup');
    setNoShowTarget({ studentId, stopId, stopName });
  };

  const handleConfirmNoShow = () => {
    if (!currentTrip || !noShowTarget) return;
    transportTripService.recordStudentNoShow(
      currentTrip.id,
      noShowTarget.studentId,
      noShowTarget.stopId,
      noShowTarget.stopName,
      noShowReason.trim() || 'Absent at pickup'
    );
    setNoShowTarget(null);
    success('No-Show Logged', 'Student marked no-show for this stop.');
  };

  const handleDropoffStudent = (studentId: string, stopId: string, stopName: string) => {
    if (!currentTrip) return;
    transportTripService.recordStudentDropoff(currentTrip.id, studentId, stopId, stopName, 'AUTHORIZED_STOP');
    success('Drop-off Recorded', 'Student drop-off verified.');
  };

  const handleConfirmAlternateHandover = () => {
    if (!currentTrip || !alternateStudent) return;
    if (!alternatePersonName.trim()) {
      showError('Missing Guardian Name', 'Please enter the name of the authorized guardian.');
      return;
    }

    transportTripService.recordStudentDropoff(
      currentTrip.id,
      alternateStudent.studentId,
      alternateStudent.dropoffStopId,
      alternateStudent.dropoffStopName,
      'ALTERNATE_HANDOVER',
      {
        recipientName: alternatePersonName,
        recipientRelationship: alternateRelationship,
        recipientPhone: alternatePhone,
        verificationNotes: alternateNotes,
      }
    );

    setAlternateStudent(null);
    setAlternatePersonName('');
    setAlternatePhone('');
    setAlternateNotes('');
    success('Alternate Handover Logged', 'Authorized guardian pickup recorded.');
  };

  const handleConfirmCorrection = () => {
    if (!currentTrip || !correctionStudent || !correctionReason.trim()) {
      showError('Reason Required', 'Please enter an audit reason for the correction.');
      return;
    }

    if (correctionType === 'BOARDING') {
      transportTripService.correctAttendanceStatus(
        currentTrip.id,
        correctionStudent.studentId,
        'BOARDING',
        newStatus as TransportBoardingStatus,
        correctionReason
      );
    } else {
      transportTripService.correctAttendanceStatus(
        currentTrip.id,
        correctionStudent.studentId,
        'DROPOFF',
        newStatus as TransportDropoffStatus,
        correctionReason
      );
    }

    setCorrectionStudent(null);
    setCorrectionReason('');
    success('Attendance Corrected', 'Audited attendance correction saved.');
  };

  const handleBulkBoardStop = () => {
    if (!currentTrip) return;
    const targetStop = stopsList.find((s) => s.id === selectedStopId);
    if (!targetStop) {
      showError('Select a Stop', 'Please select a specific stop first to execute bulk boarding.');
      return;
    }

    const studentsAtStop = manifest.filter(
      (s) => s.pickupStopId === targetStop.id && s.boardingStatus === 'EXPECTED'
    );

    if (studentsAtStop.length === 0) {
      info('Nothing Pending', 'No pending expected students at this stop.');
      return;
    }

    setBulkBoardTarget({
      stopId: targetStop.id,
      stopName: targetStop.name,
      students: studentsAtStop,
    });
  };

  const handleConfirmBulkBoard = () => {
    if (!currentTrip || !bulkBoardTarget) return;
    bulkBoardTarget.students.forEach((st) => {
      transportTripService.recordStudentBoarding(
        currentTrip.id,
        st.studentId,
        bulkBoardTarget.stopId,
        bulkBoardTarget.stopName,
        'MANUAL_CONSOLE'
      );
    });
    const count = bulkBoardTarget.students.length;
    const stopName = bulkBoardTarget.stopName;
    setBulkBoardTarget(null);
    success('Bulk Boarding Complete', `Marked ${count} student(s) boarded at ${stopName}.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Trip Selector Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Transport Boarding & Drop-Off Console</h2>
            <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              Trip Roster Manifest
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time student boarding checkpoints, verified drop-offs, no-show logging, and guardian handovers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Trip Selector */}
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
            <Bus className="w-4 h-4 text-slate-500" />
            <select
              value={selectedTripId}
              onChange={(e) => {
                setSelectedTripId(e.target.value);
                setSelectedStopId('ALL');
              }}
              className="bg-transparent text-slate-800 text-xs font-bold focus:outline-hidden cursor-pointer"
            >
              {allTrips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.routeCode} ({t.direction === 'PICKUP' ? 'AM Pickup' : 'PM Dropoff'}) - Bus {t.vehicleFleetNumber}
                </option>
              ))}
            </select>
          </div>

          {onOpenMobileTerminal && currentTrip && (
            <button
              onClick={() => onOpenMobileTerminal(currentTrip)}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Open Driver Terminal
            </button>
          )}
        </div>
      </div>

      {currentTrip ? (
        <>
          {/* Trip Summary Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Total Assigned</span>
              <span className="text-xl font-black text-slate-900 mt-1 block">{manifest.length}</span>
              <span className="text-[10px] text-slate-400">Enrolled passengers</span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-emerald-700 block">Boarded</span>
              <span className="text-xl font-black text-emerald-700 mt-1 block">
                {manifest.filter((s) => s.boardingStatus === 'BOARDED').length}
              </span>
              <span className="text-[10px] text-emerald-600">On-board bus</span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-amber-700 block">Pending Expected</span>
              <span className="text-xl font-black text-amber-700 mt-1 block">
                {manifest.filter((s) => s.boardingStatus === 'EXPECTED').length}
              </span>
              <span className="text-[10px] text-amber-600">Awaiting arrival</span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-rose-700 block">No-Shows</span>
              <span className="text-xl font-black text-rose-700 mt-1 block">
                {manifest.filter((s) => s.boardingStatus === 'NO_SHOW').length}
              </span>
              <span className="text-[10px] text-rose-600">Missed / Absent</span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-blue-700 block">Dropped Off</span>
              <span className="text-xl font-black text-blue-700 mt-1 block">
                {
                  manifest.filter(
                    (s) => s.dropoffStatus === 'DROPPED_OFF' || s.dropoffStatus === 'ALTERNATE_AUTHORIZED'
                  ).length
                }
              </span>
              <span className="text-[10px] text-blue-600">Safely delivered</span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold text-purple-700 block">Trip Direction</span>
              <span className="text-sm font-bold text-purple-900 mt-1.5 block">
                {currentTrip.direction === 'PICKUP' ? 'Morning Pickup' : 'Afternoon Dropoff'}
              </span>
              <span className="text-[10px] text-purple-600">
                Driver: {currentTrip.driverName.split(' ')[0]}
              </span>
            </div>
          </div>

          {/* Filter Bar & Stop Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Filter by Stop:</span>
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-xl pb-1">
                <button
                  onClick={() => setSelectedStopId('ALL')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedStopId === 'ALL'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Stops ({manifest.length})
                </button>
                {stopsList.map((stop) => {
                  const count = manifest.filter(
                    (s) =>
                      (currentTrip.direction === 'PICKUP' ? s.pickupStopId : s.dropoffStopId) === stop.id
                  ).length;
                  return (
                    <button
                      key={stop.id}
                      onClick={() => setSelectedStopId(stop.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        selectedStopId === stop.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {stop.name} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedStopId !== 'ALL' && currentTrip.direction === 'PICKUP' && (
              <button
                onClick={handleBulkBoardStop}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                Board All at This Stop
              </button>
            )}
          </div>

          {/* Search and Status Filters */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search passenger by student name, roll number, or class..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 text-slate-700 text-xs rounded-xl px-3 py-2 font-medium"
            >
              <option value="ALL">All Statuses</option>
              {currentTrip.direction === 'PICKUP' ? (
                <>
                  <option value="EXPECTED">Expected</option>
                  <option value="BOARDED">Boarded</option>
                  <option value="NO_SHOW">No-Show</option>
                  <option value="MISSED">Missed</option>
                  <option value="EXCUSED">Excused</option>
                </>
              ) : (
                <>
                  <option value="NOT_DROPPED">Not Dropped</option>
                  <option value="DROPPED_OFF">Dropped Off</option>
                  <option value="ALTERNATE_AUTHORIZED">Alternate Handover</option>
                </>
              )}
            </select>
          </div>

          {/* Student Manifest Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {filteredStudents.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                No students found matching current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-4">Student & Class</th>
                      <th className="py-3 px-3">Pickup & Drop-off Stops</th>
                      <th className="py-3 px-3">Boarding Status</th>
                      <th className="py-3 px-3">Drop-Off Status</th>
                      <th className="py-3 px-3">Timestamp & Method</th>
                      <th className="py-3 px-4 text-right">Attendance Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredStudents.map((student) => {
                      return (
                        <tr key={student.studentId} className="hover:bg-slate-50/70 transition-colors">
                          {/* Student & Class */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs shrink-0">
                                {student.studentName.charAt(0)}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">{student.studentName}</div>
                                <div className="text-[11px] text-slate-500">
                                  {student.className} • Roll #{student.rollNumber || '—'}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Stops */}
                          <td className="py-3.5 px-3">
                            <div className="text-[11px] space-y-0.5">
                              <div className="flex items-center gap-1 text-slate-700">
                                <span className="font-semibold text-slate-500">Pickup:</span>
                                <span>{student.pickupStopName}</span>
                              </div>
                              <div className="flex items-center gap-1 text-slate-500">
                                <span className="font-semibold text-slate-400">Dropoff:</span>
                                <span>{student.dropoffStopName}</span>
                              </div>
                            </div>
                          </td>

                          {/* Boarding Status */}
                          <td className="py-3.5 px-3">
                            {student.boardingStatus === 'BOARDED' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                Boarded
                              </span>
                            ) : student.boardingStatus === 'NO_SHOW' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-bold text-[11px]">
                                <XCircle className="w-3 h-3 text-rose-600" />
                                No-Show
                              </span>
                            ) : student.boardingStatus === 'MISSED' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[11px]">
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                Missed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium text-[11px]">
                                <Clock className="w-3 h-3 text-slate-400" />
                                Expected
                              </span>
                            )}
                          </td>

                          {/* Drop-Off Status */}
                          <td className="py-3.5 px-3">
                            {student.dropoffStatus === 'DROPPED_OFF' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-[11px]">
                                <CheckCircle2 className="w-3 h-3 text-blue-600" />
                                Dropped Off
                              </span>
                            ) : student.dropoffStatus === 'ALTERNATE_AUTHORIZED' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold text-[11px]">
                                <ShieldCheck className="w-3 h-3 text-purple-600" />
                                Alternate Handover
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">Not Dropped</span>
                            )}
                          </td>

                          {/* Timestamp & Method */}
                          <td className="py-3.5 px-3 text-[11px] text-slate-500">
                            {student.boardingTime ? (
                              <div>
                                <span className="font-semibold text-slate-700">{student.boardingTime}</span>
                                <span className="text-[10px] text-slate-400 block">
                                  {student.boardingMethod?.replace('_', ' ')}
                                </span>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {student.boardingStatus !== 'BOARDED' && (
                                <button
                                  onClick={() =>
                                    handleBoardStudent(
                                      student.studentId,
                                      student.pickupStopId,
                                      student.pickupStopName
                                    )
                                  }
                                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                                  title="Mark as Boarded"
                                >
                                  Board
                                </button>
                              )}

                              {student.boardingStatus === 'EXPECTED' && (
                                <button
                                  onClick={() =>
                                    handleNoShowStudent(
                                      student.studentId,
                                      student.pickupStopId,
                                      student.pickupStopName
                                    )
                                  }
                                  className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] border border-rose-200 cursor-pointer"
                                  title="Mark as No-Show"
                                >
                                  No-Show
                                </button>
                              )}

                              {student.boardingStatus === 'BOARDED' && student.dropoffStatus === 'NOT_DROPPED' && (
                                <>
                                  <button
                                    onClick={() =>
                                      handleDropoffStudent(
                                        student.studentId,
                                        student.dropoffStopId,
                                        student.dropoffStopName
                                      )
                                    }
                                    className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] cursor-pointer"
                                    title="Mark as Dropped Off"
                                  >
                                    Drop Off
                                  </button>

                                  <button
                                    onClick={() => setAlternateStudent(student)}
                                    className="px-2 py-1 rounded bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold text-[11px] border border-purple-200 cursor-pointer"
                                    title="Alternate Handover"
                                  >
                                    Alternate
                                  </button>
                                </>
                              )}

                              <button
                                onClick={() => {
                                  setCorrectionStudent(student);
                                  setCorrectionType('BOARDING');
                                  setNewStatus('BOARDED');
                                }}
                                className="px-1.5 py-1 text-slate-400 hover:text-slate-700 text-[10px] underline cursor-pointer"
                                title="Correct Attendance Record"
                              >
                                Edit
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500 text-xs">
          Please select or generate a trip to access student boarding manifests.
        </div>
      )}

      {/* Alternate Handover Verification Modal */}
      {alternateStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Authorized Alternate Handover</h3>
                <p className="text-xs text-slate-500">
                  Verify recipient identity for <strong>{alternateStudent.studentName}</strong>
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Recipient / Guardian Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Fatima Tariq (Aunt)"
                  value={alternatePersonName}
                  onChange={(e) => setAlternatePersonName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Relationship to Student</label>
                <select
                  value={alternateRelationship}
                  onChange={(e) => setAlternateRelationship(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                >
                  <option value="Grandparent">Grandparent</option>
                  <option value="Aunt / Uncle">Aunt / Uncle</option>
                  <option value="Designated Chauffeur">Designated Chauffeur</option>
                  <option value="Authorized Family Friend">Authorized Family Friend</option>
                  <option value="Emergency Contact">Emergency Contact</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Phone Number / Identity Details</label>
                <input
                  type="text"
                  placeholder="+92 300 1234567"
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Verification Note / ID Checked</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Parent called school office to authorize pickup; CNIC verified."
                  value={alternateNotes}
                  onChange={(e) => setAlternateNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setAlternateStudent(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAlternateHandover}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-700 hover:bg-purple-800 text-white transition-colors"
              >
                Verify & Handover Student
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Status Correction Audit Modal */}
      {correctionStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Attendance Status Correction</h3>
              <p className="text-xs text-slate-500">
                Audited modification for <strong>{correctionStudent.studentName}</strong>
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Event</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCorrectionType('BOARDING')}
                    className={`flex-1 py-1.5 rounded-lg border font-bold text-xs ${
                      correctionType === 'BOARDING'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Boarding Status
                  </button>
                  <button
                    type="button"
                    onClick={() => setCorrectionType('DROPOFF')}
                    className={`flex-1 py-1.5 rounded-lg border font-bold text-xs ${
                      correctionType === 'DROPOFF'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Drop-off Status
                  </button>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">New Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                >
                  {correctionType === 'BOARDING' ? (
                    <>
                      <option value="BOARDED">BOARDED</option>
                      <option value="EXPECTED">EXPECTED</option>
                      <option value="NO_SHOW">NO_SHOW</option>
                      <option value="MISSED">MISSED</option>
                      <option value="EXCUSED">EXCUSED</option>
                    </>
                  ) : (
                    <>
                      <option value="DROPPED_OFF">DROPPED_OFF</option>
                      <option value="NOT_DROPPED">NOT_DROPPED</option>
                      <option value="ALTERNATE_AUTHORIZED">ALTERNATE_AUTHORIZED</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Reason for Correction (Audited)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Parent verified student boarded with cousin, clerical error fix"
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setCorrectionStudent(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmCorrection}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
              >
                Save Correction
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No-Show Note Modal */}
      {noShowTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Record Student No-Show</h3>
            <p className="text-xs text-slate-500">
              Stop: <strong>{noShowTarget.stopName}</strong>
            </p>
            <div>
              <label className="font-semibold text-slate-700 block mb-1 text-xs">No-Show Note</label>
              <input
                type="text"
                value={noShowReason}
                onChange={(e) => setNoShowReason(e.target.value)}
                placeholder="e.g. Student absent from stop at arrival time"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setNoShowTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmNoShow}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors"
              >
                Confirm No-Show
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Boarding Confirmation Modal */}
      {bulkBoardTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Confirm Bulk Boarding</h3>
            <p className="text-xs text-slate-600">
              Mark all <strong>{bulkBoardTarget.students.length}</strong> expected student(s) as boarded at{' '}
              <strong>{bulkBoardTarget.stopName}</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setBulkBoardTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBulkBoard}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                Confirm Bulk Boarding
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

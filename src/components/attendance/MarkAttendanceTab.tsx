import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  Lock,
  Unlock,
  AlertCircle,
  Save,
  Send,
  Sparkles,
  Info,
  Calendar,
  Check,
  Search,
  MessageSquare,
  Wifi,
  WifiOff,
  Download,
  Database,
  CloudUpload,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { AttendanceStatus, AttendanceType } from '../../types/attendance';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { attendanceService } from '../../services/attendance/attendanceService';
import { attendanceSettingsService } from '../../services/attendance/attendanceSettingsService';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { networkStatusService } from '../../services/attendance/offline/networkStatusService';
import { offlineRosterCacheService } from '../../services/attendance/offline/offlineRosterCacheService';
import { offlineAttendanceService } from '../../services/attendance/offline/offlineAttendanceService';
import { syncQueueService } from '../../services/attendance/offline/syncQueueService';

interface MarkAttendanceTabProps {
  session: UserSession | null;
  initialClassId?: string;
  initialSectionId?: string;
  initialDate?: string;
  onRequestCorrection?: (recordId: string) => void;
}

interface StudentRowState {
  studentId: string;
  enrollmentId: string;
  studentName: string;
  admissionNumber: string;
  rollNumber: string;
  avatarUrl?: string;
  status: AttendanceStatus;
  notes: string;
  checkInTime?: string;
  checkOutTime?: string;
  isConfidentialNote: boolean;
  recordId?: string;
}

export const MarkAttendanceTab: React.FC<MarkAttendanceTabProps> = ({
  session,
  initialClassId,
  initialSectionId,
  initialDate,
  onRequestCorrection,
}) => {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );
  const [selectedYearId, setSelectedYearId] = useState<string>(
    academicYearService.getCurrentAcademicYear()?.id || 'ay_2026_2027'
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDate || new Date().toISOString().split('T')[0]
  );
  const [selectedClassId, setSelectedClassId] = useState<string>(initialClassId || 'cls_g10');
  const [selectedSectionId, setSelectedSectionId] = useState<string>(initialSectionId || 'sec_10a');
  const [attendanceType, setAttendanceType] = useState<AttendanceType>('daily');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Loaded students table state
  const [studentRows, setStudentRows] = useState<StudentRowState[]>([]);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isCaching, setIsCaching] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(networkStatusService.isOnline());
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [activeNoteStudentId, setActiveNoteStudentId] = useState<string | null>(null);

  // Administrative unlock modal state
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState<boolean>(false);
  const [unlockReason, setUnlockReason] = useState<string>('');

  // Subscribe to network changes
  useEffect(() => {
    const unsubNet = networkStatusService.subscribe((_state, online) => {
      setIsOnline(online);
    });
    return () => unsubNet();
  }, []);

  // Fetch classes and sections
  const academicYears = useMemo(() => academicYearService.getAcademicYears(), []);
  const classes = useMemo(() => classSectionService.getClasses(), []);
  const sections = useMemo(() => {
    return classSectionService.getSections({ classId: selectedClassId, campusId: selectedCampusId });
  }, [selectedClassId, selectedCampusId]);

  // Adjust section if selection changes
  useEffect(() => {
    if (sections.length > 0 && !sections.some((s) => s.id === selectedSectionId)) {
      setSelectedSectionId(sections[0].id);
    }
  }, [sections, selectedSectionId]);

  // Check existing session
  const currentSession = useMemo(() => {
    return attendanceService.findSession(
      'org_the_great_garden',
      selectedCampusId,
      selectedYearId,
      selectedClassId,
      selectedSectionId,
      selectedDate,
      attendanceType
    );
  }, [selectedCampusId, selectedYearId, selectedClassId, selectedSectionId, selectedDate, attendanceType]);

  const isLocked = currentSession?.status === 'locked';
  const isSubmitted = currentSession?.status === 'submitted';

  // Permission check
  const permCheck = useMemo(() => {
    return attendanceService.verifyMarkingPermission(selectedClassId, selectedSectionId, session);
  }, [selectedClassId, selectedSectionId, session]);

  // Settings
  const settings = useMemo(() => {
    return attendanceSettingsService.getSettings(selectedCampusId);
  }, [selectedCampusId]);

  // Pre-cache roster helper
  const handleCacheRoster = async () => {
    try {
      setIsCaching(true);
      const res = await offlineRosterCacheService.cacheRoster(
        'org_the_great_garden',
        selectedCampusId,
        selectedYearId,
        selectedClassId,
        selectedSectionId
      );
      if (res) {
        setFeedbackMessage({
          type: 'success',
          message: `Class roster cached locally for offline use (${res.totalStudents} students).`,
        });
      }
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', message: err.message || 'Failed to cache roster.' });
    } finally {
      setIsCaching(false);
    }
  };

  // Load student roster and existing records
  useEffect(() => {
    let isMounted = true;

    const loadRosterAndRecords = async () => {
      if (!selectedClassId || !selectedSectionId || !selectedYearId) return;

      if (networkStatusService.isOnline()) {
        const roster = studentEnrollmentService.getRoster(
          selectedYearId,
          selectedCampusId,
          selectedClassId,
          selectedSectionId,
          session
        );

        const activeStudents = roster?.students?.filter((s) => s.enrollmentStatus === 'active') || [];

        // Query existing records for this session/date
        const { records: existingRecords } = attendanceService.getRecords({
          campusId: selectedCampusId,
          academicYearId: selectedYearId,
          classId: selectedClassId,
          sectionId: selectedSectionId,
          date: selectedDate,
          attendanceType,
          pageSize: 500,
        });

        const rows: StudentRowState[] = activeStudents.map((std) => {
          const existing = existingRecords.find((r) => r.studentId === std.studentId);
          return {
            studentId: std.studentId,
            enrollmentId: std.enrollmentId,
            studentName: std.studentName,
            admissionNumber: std.admissionNumber,
            rollNumber: std.rollNumber,
            avatarUrl: std.studentAvatarUrl,
            status: existing?.status || 'present',
            notes: existing?.notes || '',
            checkInTime: existing?.checkInTime || '07:45',
            checkOutTime: existing?.checkOutTime || '15:30',
            isConfidentialNote: existing?.isConfidentialNote || false,
            recordId: existing?.id,
          };
        });

        rows.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));

        if (isMounted) {
          setStudentRows(rows);
          setFeedbackMessage(null);
        }

        // Silently refresh offline cache in IndexedDB in the background
        offlineRosterCacheService
          .cacheRoster(
            'org_the_great_garden',
            selectedCampusId,
            selectedYearId,
            selectedClassId,
            selectedSectionId
          )
          .catch(() => {});
      } else {
        // Device is OFFLINE: Load from IndexedDB Roster Cache
        const cached = await offlineRosterCacheService.getCachedRoster(
          'org_the_great_garden',
          selectedCampusId,
          selectedYearId,
          selectedClassId,
          selectedSectionId
        );

        if (cached && isMounted) {
          const rows: StudentRowState[] = cached.students.map((std) => ({
            studentId: std.studentId,
            enrollmentId: std.enrollmentId,
            studentName: std.studentName,
            admissionNumber: std.admissionNumber,
            rollNumber: std.rollNumber,
            avatarUrl: std.avatarUrl,
            status: 'present',
            notes: '',
            checkInTime: '07:45',
            checkOutTime: '15:30',
            isConfidentialNote: false,
          }));

          rows.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }));
          setStudentRows(rows);
          setFeedbackMessage({
            type: 'success',
            message: `Loaded ${cached.students.length} students from offline cache. Changes will sync automatically when back online.`,
          });
        }
      }
    };

    loadRosterAndRecords();

    return () => {
      isMounted = false;
    };
  }, [selectedCampusId, selectedYearId, selectedClassId, selectedSectionId, selectedDate, attendanceType, session, isOnline]);

  // Handle single student status change
  const handleStatusChange = (studentId: string, newStatus: AttendanceStatus) => {
    if (isLocked) return;
    setStudentRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, status: newStatus } : row))
    );
  };

  // Mark all as present
  const handleMarkAllPresent = () => {
    if (isLocked) return;
    setStudentRows((prev) => prev.map((row) => ({ ...row, status: 'present' })));
  };

  // Mark all as absent
  const handleMarkAllAbsent = () => {
    if (isLocked) return;
    setStudentRows((prev) => prev.map((row) => ({ ...row, status: 'absent' })));
  };

  // Save / Submit attendance
  const handleSave = async (action: 'save_draft' | 'submit' | 'lock') => {
    if (!permCheck.allowed) {
      setFeedbackMessage({ type: 'error', message: permCheck.reason || 'Permission denied.' });
      return;
    }

    try {
      setIsSaving(true);

      if (networkStatusService.isOnline()) {
        // ONLINE: Save to in-memory attendance service and update offline cache
        attendanceService.saveAttendance(
          {
            organizationId: 'org_the_great_garden',
            campusId: selectedCampusId,
            academicYearId: selectedYearId,
            classId: selectedClassId,
            sectionId: selectedSectionId,
            date: selectedDate,
            attendanceType,
            action,
            records: studentRows.map((r) => ({
              studentId: r.studentId,
              enrollmentId: r.enrollmentId,
              status: r.status,
              notes: r.notes,
              checkInTime: r.checkInTime,
              checkOutTime: r.checkOutTime,
              isConfidentialNote: r.isConfidentialNote,
            })),
          },
          session
        );

        const msg =
          action === 'lock'
            ? 'Attendance register finalized and locked successfully.'
            : action === 'submit'
            ? 'Attendance roll call submitted and parent notification alerts dispatched.'
            : 'Attendance draft saved successfully.';

        setFeedbackMessage({ type: 'success', message: msg });
      } else {
        // OFFLINE: Save via offline attendance service into IndexedDB and queue
        const currentClassObj = classes.find((c) => c.id === selectedClassId);
        const currentSecObj = sections.find((s) => s.id === selectedSectionId);

        await offlineAttendanceService.saveAttendanceOffline({
          organizationId: 'org_the_great_garden',
          campusId: selectedCampusId,
          academicYearId: selectedYearId,
          classId: selectedClassId,
          sectionId: selectedSectionId,
          date: selectedDate,
          attendanceType,
          action,
          lockReason: action === 'lock' ? 'End-of-day register locked' : undefined,
          records: studentRows.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            checkInTime: r.checkInTime,
            checkOutTime: r.checkOutTime,
            notes: r.notes,
            isConfidentialNote: r.isConfidentialNote,
          })),
        });

        setFeedbackMessage({
          type: 'success',
          message: 'Offline mode — attendance saved to local device. It will automatically sync when connection returns.',
        });
      }
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', message: err.message || 'Failed to save attendance.' });
    } finally {
      setIsSaving(false);
    }
  };

  // Administrative Unlock Override
  const handleUnlockOverride = () => {
    if (!currentSession) return;
    if (!unlockReason.trim()) {
      setFeedbackMessage({ type: 'error', message: 'Please provide a valid administrative reason to unlock.' });
      return;
    }

    try {
      attendanceService.overrideSessionLock(currentSession.id, unlockReason, session);
      setIsUnlockModalOpen(false);
      setUnlockReason('');
      setFeedbackMessage({ type: 'success', message: 'Attendance register unlocked for modification.' });
    } catch (err: any) {
      setFeedbackMessage({ type: 'error', message: err.message || 'Failed to unlock session.' });
    }
  };

  // Filtered rows by search query
  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return studentRows;
    const q = searchQuery.toLowerCase().trim();
    return studentRows.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.admissionNumber.toLowerCase().includes(q) ||
        r.rollNumber.toLowerCase().includes(q)
    );
  }, [studentRows, searchQuery]);

  // Aggregate stats
  const stats = useMemo(() => {
    const total = studentRows.length;
    const present = studentRows.filter((r) => r.status === 'present').length;
    const absent = studentRows.filter((r) => r.status === 'absent').length;
    const late = studentRows.filter((r) => r.status === 'late').length;
    const excused = studentRows.filter((r) => r.status === 'excused' || r.status === 'medical').length;
    const halfDay = studentRows.filter((r) => r.status === 'half_day').length;
    const rate = total > 0 ? Math.round(((present + late + excused) / total) * 1000) / 10 : 0;
    return { total, present, absent, late, excused, halfDay, rate };
  }, [studentRows]);

  const canOverrideLock =
    session?.activeRole === 'super_admin' ||
    session?.activeRole === 'school_admin' ||
    session?.activeRole === 'principal';

  return (
    <div className="space-y-6">
      {/* Session Filter Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 flex-1">
            {/* Campus */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Campus</label>
              <Select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                options={[
                  { value: 'campus_tgg_main', label: 'Main Campus' },
                  { value: 'campus_tgg_junior', label: 'Junior Campus' },
                ]}
                disabled={Boolean(session?.campusId && session.activeRole !== 'super_admin')}
              />
            </div>

            {/* Academic Year */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Academic Year</label>
              <Select
                value={selectedYearId}
                onChange={(e) => setSelectedYearId(e.target.value)}
                options={academicYears.map((ay) => ({
                  value: ay.id,
                  label: ay.name,
                }))}
              />
            </div>

            {/* Class */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Class</label>
              <Select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                options={classes.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </div>

            {/* Section */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-600">Section</label>
                <button
                  type="button"
                  onClick={handleCacheRoster}
                  disabled={isCaching}
                  className="text-[10px] text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1 cursor-pointer"
                  title="Download and pre-cache this section roster to IndexedDB for offline marking"
                >
                  <Download className={`w-3 h-3 ${isCaching ? 'animate-bounce' : ''}`} />
                  <span>Cache Roster</span>
                </button>
              </div>
              <Select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                options={sections.map((s) => ({
                  value: s.id,
                  label: s.name,
                }))}
              />
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm h-[38px]">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent border-none text-slate-700 text-sm focus:outline-none w-full cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Offline Mode Alert */}
        {!isOnline && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg text-amber-700">
                <WifiOff className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-950">Offline Roll Call Mode</h4>
                <p className="text-xs text-amber-800">
                  You are taking attendance offline. Records will be saved securely to local IndexedDB and synchronized automatically once network connectivity is restored.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Lock / Status Notice Banner */}
        {isLocked ? (
          <div className="bg-slate-100 border border-slate-300 rounded-xl p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-200 rounded-lg text-slate-700">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Attendance Session Locked</h4>
                <p className="text-xs text-slate-600">
                  This register was locked on {currentSession?.lockedAt ? new Date(currentSession.lockedAt).toLocaleDateString() : 'N/A'}. 
                  {currentSession?.lockReason && ` (${currentSession.lockReason})`}
                </p>
              </div>
            </div>
            {canOverrideLock && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsUnlockModalOpen(true)}
                className="flex items-center gap-1.5 text-amber-700 border-amber-300 bg-amber-50 hover:bg-amber-100"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Admin Unlock</span>
              </Button>
            )}
          </div>
        ) : isSubmitted ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg text-emerald-700">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-emerald-950">Attendance Submitted</h4>
                <p className="text-xs text-emerald-700">
                  Marked by {currentSession?.markedByName} at {currentSession?.submittedAt ? new Date(currentSession.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}.
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Feedback Alert */}
        {feedbackMessage && (
          <div
            className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            {feedbackMessage.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackMessage.message}</span>
          </div>
        )}
      </div>

      {/* Roster Controls & Live Counters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Quick Batch Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleMarkAllPresent}
            disabled={isLocked}
            className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
          >
            <Check className="w-3.5 h-3.5 mr-1" /> Mark All Present
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleMarkAllAbsent}
            disabled={isLocked}
            className="text-rose-700 border-rose-200 hover:bg-rose-50"
          >
            <XCircle className="w-3.5 h-3.5 mr-1" /> Mark All Absent
          </Button>

          <div className="h-6 w-px bg-slate-200 hidden md:block"></div>

          {/* Search box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search student or roll..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs w-56 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Live Counters */}
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
            P: {stats.present}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
            A: {stats.absent}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
            L: {stats.late}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
            E: {stats.excused}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-bold">
            Rate: {stats.rate}%
          </span>
        </div>
      </div>

      {/* Student List Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="font-semibold text-slate-700">No active students found</p>
            <p className="text-xs">Ensure student enrollments are active for this class & section in the current year.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs">
                  <th className="py-3 px-4 w-16">Roll</th>
                  <th className="py-3 px-4">Student Details</th>
                  <th className="py-3 px-4 text-center">Status Action</th>
                  <th className="py-3 px-4 text-center">Time In / Out</th>
                  <th className="py-3 px-4">Notes & Remarks</th>
                  {isLocked && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row) => {
                  return (
                    <tr
                      key={row.studentId}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        row.status === 'absent' ? 'bg-rose-50/20' : row.status === 'late' ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      {/* Roll Number */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-700 text-xs">
                        {row.rollNumber || '—'}
                      </td>

                      {/* Student Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {row.avatarUrl ? (
                            <img
                              src={row.avatarUrl}
                              alt={row.studentName}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                              {row.studentName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-slate-900 text-sm">{row.studentName}</div>
                            <div className="text-xs text-slate-500 font-mono">{row.admissionNumber}</div>
                          </div>
                        </div>
                      </td>

                      {/* One-Click Status Selector */}
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex rounded-lg p-1 bg-slate-100 border border-slate-200 gap-1">
                          {/* Present Button */}
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleStatusChange(row.studentId, 'present')}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                              row.status === 'present'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            P
                          </button>

                          {/* Absent Button */}
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleStatusChange(row.studentId, 'absent')}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                              row.status === 'absent'
                                ? 'bg-rose-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            A
                          </button>

                          {/* Late Button */}
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleStatusChange(row.studentId, 'late')}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                              row.status === 'late'
                                ? 'bg-amber-500 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            L
                          </button>

                          {/* Excused Button */}
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleStatusChange(row.studentId, 'excused')}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                              row.status === 'excused'
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            E
                          </button>

                          {/* Half Day */}
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleStatusChange(row.studentId, 'half_day')}
                            className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${
                              row.status === 'half_day'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            HD
                          </button>
                        </div>
                      </td>

                      {/* Time Check-in/out */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-600 font-mono">
                          <input
                            type="time"
                            value={row.checkInTime || ''}
                            disabled={isLocked || row.status === 'absent'}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStudentRows((prev) =>
                                prev.map((r) => (r.studentId === row.studentId ? { ...r, checkInTime: val } : r))
                              );
                            }}
                            className="border border-slate-200 rounded px-1.5 py-0.5 text-xs bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:opacity-40"
                          />
                        </div>
                      </td>

                      {/* Notes / Remarks */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder={
                              row.status === 'absent'
                                ? 'Reason for absence...'
                                : row.status === 'late'
                                ? 'Reason for tardiness...'
                                : 'Optional remarks...'
                            }
                            value={row.notes}
                            disabled={isLocked}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStudentRows((prev) =>
                                prev.map((r) => (r.studentId === row.studentId ? { ...r, notes: val } : r))
                              );
                            }}
                            className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs w-full focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-50"
                          />
                        </div>
                      </td>

                      {/* Correction Request trigger if session is locked */}
                      {isLocked && (
                        <td className="py-3 px-4 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (row.recordId && onRequestCorrection) {
                                onRequestCorrection(row.recordId);
                              }
                            }}
                            className="text-xs text-blue-700 border-blue-200 hover:bg-blue-50"
                          >
                            Request Correction
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sticky Action Footer */}
      <div className="sticky bottom-4 bg-white/95 backdrop-blur border border-slate-200 p-4 rounded-xl shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <Info className="w-4 h-4 text-slate-400" />
          <span>
            {stats.total} total students enrolled. Ready to finalize daily register for{' '}
            <strong className="text-slate-900">{selectedDate}</strong>.
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            disabled={isLocked || isSaving}
            onClick={() => handleSave('save_draft')}
            className="flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> {isOnline ? 'Save Draft' : 'Save Offline Draft'}
          </Button>

          <Button
            variant="primary"
            disabled={isLocked || isSaving}
            onClick={() => handleSave('submit')}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800"
          >
            {isOnline ? <Send className="w-4 h-4" /> : <CloudUpload className="w-4 h-4" />}
            <span>{isOnline ? 'Submit Attendance' : 'Submit to Offline Queue'}</span>
          </Button>

          {canOverrideLock && (
            <Button
              variant="secondary"
              disabled={isLocked || isSaving}
              onClick={() => handleSave('lock')}
              className="flex items-center gap-1.5"
            >
              <Lock className="w-4 h-4" /> {isOnline ? 'Finalize & Lock' : 'Lock Offline Register'}
            </Button>
          )}
        </div>
      </div>

      {/* Administrative Unlock Modal */}
      {isUnlockModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-amber-700">
              <div className="p-2.5 bg-amber-100 rounded-xl">
                <Unlock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Admin Session Unlock</h3>
                <p className="text-xs text-slate-500">Authorized administrative override</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Unlocking this attendance session allows immediate modification. All edits will be stamped with your administrative ID in the immutable security audit log.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrative Justification <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                placeholder="State the reason for unlocking this finalized register..."
                value={unlockReason}
                onChange={(e) => setUnlockReason(e.target.value)}
                className="w-full text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsUnlockModalOpen(false);
                  setUnlockReason('');
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleUnlockOverride}
                className="bg-amber-600 hover:bg-amber-700 text-white"
              >
                Confirm Unlock
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

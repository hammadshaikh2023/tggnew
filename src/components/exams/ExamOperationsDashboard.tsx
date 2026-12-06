/**
 * The Great Garden School OS - Phase 11B
 * Master Exam Operations & Scheduling Dashboard
 * Operational control center for examination sessions, room allocations, invigilator rosters,
 * 2D seating plans, conflict radar, and immutable version snapshots.
 */

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Building,
  UserCheck,
  Grid,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Sparkles,
  Send,
  Layers,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  ArrowRight,
  Printer,
  RefreshCw,
  FileText,
  Users,
  ChevronRight,
  Info,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { UserSession } from '../../types/auth';
import {
  ExamSession,
  ExamRoomAllocation,
  ExamInvigilatorAssignment,
  ExamConflict,
  ExamOperationalChange,
  ExamScheduleVersion,
  TeacherInvigilatorWorkload,
} from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { assessmentService } from '../../services/exams/assessmentService';
import { studentService } from '../../services/students/studentService';
import { teacherService } from '../../services/teachers/teacherService';

// Subcomponents
import { ExamSessionModal } from './ExamSessionModal';
import { ExamRoomAllocationModal } from './ExamRoomAllocationModal';
import { ExamInvigilatorModal } from './ExamInvigilatorModal';
import { ExamSeatingPlanModal } from './ExamSeatingPlanModal';
import { ExamConflictResolutionModal } from './ExamConflictResolutionModal';
import { ExamOperationalChangeModal } from './ExamOperationalChangeModal';
import { ExamPublishModal } from './ExamPublishModal';
import { ExamVersionDiffModal } from './ExamVersionDiffModal';
import { useToast } from '../ui/Toast';

type OperationsViewMode =
  | 'matrix'
  | 'sessions'
  | 'rooms'
  | 'invigilators'
  | 'conflicts'
  | 'changes'
  | 'student_slips';

interface ExamOperationsDashboardProps {
  session: UserSession;
  initialAssessmentId?: string;
}

export const ExamOperationsDashboard: React.FC<ExamOperationsDashboardProps> = ({
  session,
  initialAssessmentId,
}) => {
  const { success, error: showError, info } = useToast();
  const assessments = assessmentService.getAssessments();
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(
    initialAssessmentId || assessments[0]?.id || ''
  );
  const [confirmAutoScheduleOpen, setConfirmAutoScheduleOpen] = useState(false);
  const [sessionIdToDelete, setSessionIdToDelete] = useState<string | null>(null);

  const activeAssessment = assessments.find((a) => a.id === selectedAssessmentId);

  // View Mode
  const [viewMode, setViewMode] = useState<OperationsViewMode>('matrix');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Modals state
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<ExamSession | null>(null);

  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [targetSessionForRoom, setTargetSessionForRoom] = useState<ExamSession | null>(null);

  const [invigilatorModalOpen, setInvigilatorModalOpen] = useState(false);
  const [targetSessionForInv, setTargetSessionForInv] = useState<ExamSession | null>(null);

  const [seatingModalOpen, setSeatingModalOpen] = useState(false);
  const [targetSessionForSeating, setTargetSessionForSeating] = useState<ExamSession | null>(null);
  const [targetAllocationForSeating, setTargetAllocationForSeating] = useState<ExamRoomAllocation | null>(null);

  const [conflictModalOpen, setConflictModalOpen] = useState(false);
  const [inspectingConflict, setInspectingConflict] = useState<ExamConflict | null>(null);

  const [changeModalOpen, setChangeModalOpen] = useState(false);
  const [targetSessionForChange, setTargetSessionForChange] = useState<ExamSession | null>(null);

  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [diffModalOpen, setDiffModalOpen] = useState(false);

  // Refresh trigger
  const [refreshCount, setRefreshCount] = useState(0);
  const triggerRefresh = () => setRefreshCount((c) => c + 1);

  // Data queries
  const examSessions = useMemo(() => {
    return examSchedulingService.getSessions(
      selectedAssessmentId ? { assessmentId: selectedAssessmentId } : undefined
    );
  }, [selectedAssessmentId, refreshCount]);

  const conflicts = useMemo(() => {
    return examSchedulingService.getConflicts(
      selectedAssessmentId ? { assessmentId: selectedAssessmentId } : undefined
    );
  }, [selectedAssessmentId, refreshCount]);

  const criticalConflicts = conflicts.filter((c) => c.severity === 'critical' && !c.isWaived);
  const warningConflicts = conflicts.filter((c) => c.severity === 'warning' && !c.isWaived);

  const roomAllocations = useMemo(() => {
    return examSessions.flatMap((s) => examSchedulingService.getRoomAllocations(s.id));
  }, [examSessions, refreshCount]);

  const invigilators = useMemo(() => {
    return examSessions.flatMap((s) => examSchedulingService.getInvigilatorAssignments(s.id));
  }, [examSessions, refreshCount]);

  const operationalChanges = useMemo(() => {
    return examSchedulingService.getOperationalChanges();
  }, [refreshCount]);

  const teacherWorkloads = useMemo(() => {
    return examSchedulingService.getTeacherWorkload();
  }, [refreshCount]);

  const readiness = useMemo(() => {
    if (!selectedAssessmentId) return null;
    return examSchedulingService.evaluateAssessmentReadiness(selectedAssessmentId);
  }, [selectedAssessmentId, refreshCount]);

  const scheduleVersions = useMemo(() => {
    if (!selectedAssessmentId) return [];
    return examSchedulingService.getScheduleVersions(selectedAssessmentId);
  }, [selectedAssessmentId, refreshCount]);

  // Filtered Sessions
  const filteredSessions = useMemo(() => {
    return examSessions.filter((s) => {
      const matchesSearch =
        s.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.subjectCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.componentName && s.componentName.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesDate = !dateFilter || s.sessionDate === dateFilter;
      return matchesSearch && matchesDate;
    });
  }, [examSessions, searchQuery, dateFilter]);

  // Grouped sessions by date for Matrix View
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, ExamSession[]>();
    const sorted = [...filteredSessions].sort((a, b) =>
      a.sessionDate === b.sessionDate
        ? a.startTime.localeCompare(b.startTime)
        : a.sessionDate.localeCompare(b.sessionDate)
    );
    sorted.forEach((s) => {
      const existing = map.get(s.sessionDate) || [];
      existing.push(s);
      map.set(s.sessionDate, existing);
    });
    return map;
  }, [filteredSessions]);

  // Operations
  const handleAutoSchedule = () => {
    if (!selectedAssessmentId) return;
    setConfirmAutoScheduleOpen(true);
  };

  const confirmAutoSchedule = () => {
    if (!selectedAssessmentId) return;
    try {
      examSchedulingService.autoScheduleAssessment(
        selectedAssessmentId,
        {
          startDate: activeAssessment?.startDate || new Date().toISOString().split('T')[0],
          dailyStartTime: '09:00',
          breakMinutesBetweenPapers: 30,
          skipWeekends: true,
          defaultRoomId: 'room_auditorium_a',
        },
        session
      );
      setConfirmAutoScheduleOpen(false);
      success('Auto-schedule complete', `Generated exam session slots for ${activeAssessment?.name || 'assessment'}.`);
      triggerRefresh();
    } catch (err: any) {
      setConfirmAutoScheduleOpen(false);
      showError('Auto-scheduling failed', err.message || 'Unable to generate slots.');
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessionIdToDelete(sessionId);
  };

  const confirmDeleteSession = () => {
    if (!sessionIdToDelete) return;
    try {
      examSchedulingService.deleteSession(sessionIdToDelete, session);
      setSessionIdToDelete(null);
      info('Session removed', 'Examination session deleted from timetable.');
      triggerRefresh();
    } catch (err: any) {
      setSessionIdToDelete(null);
      showError('Delete failed', err.message || 'Failed to delete session.');
    }
  };

  const handleRunConflictRadar = () => {
    if (!selectedAssessmentId) return;
    examSchedulingService.runConflictCheckForAssessment(selectedAssessmentId);
    info('Conflict Radar Refreshed', 'Scanned sessions, halls, and faculty leave rosters.');
    triggerRefresh();
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Context Picker */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
              <Calendar className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Exam Scheduling & Hall Operations
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Phase 11B • Multi-Session Timetables, Room Allocations, Invigilation Rosters & 2D Seating Plans
              </p>
            </div>
          </div>
        </div>

        {/* Assessment Dropdown & High-Level Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[240px]">
            <Select
              value={selectedAssessmentId}
              onChange={(e) => setSelectedAssessmentId(e.target.value)}
              className="text-xs font-semibold"
            >
              {assessments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.academicYearName})
                </option>
              ))}
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAutoSchedule}
            className="text-xs"
            title="Automatically generate daily exam slots for all subjects"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Auto-Schedule
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDiffModalOpen(true)}
            className="text-xs"
            disabled={scheduleVersions.length < 2}
            title={scheduleVersions.length < 2 ? 'Requires at least 2 schedule versions' : 'Compare schedule versions'}
          >
            <Layers className="w-3.5 h-3.5 mr-1 text-blue-600" />
            Versions ({scheduleVersions.length})
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setPublishModalOpen(true)}
            className="text-xs bg-emerald-600 hover:bg-emerald-700"
          >
            <Send className="w-3.5 h-3.5 mr-1" />
            Publish Schedule
          </Button>
        </div>
      </div>

      {/* Operational Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Metric 1: Sessions */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Exam Sessions</span>
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{examSessions.length}</span>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
              <Badge variant="emerald">
                {examSessions.filter((s) => s.status === 'published').length} Published
              </Badge>
              <Badge variant="amber">
                {examSessions.filter((s) => s.status !== 'published').length} Draft
              </Badge>
            </div>
          </div>
        </div>

        {/* Metric 2: Room Coverage */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Hall Coverage</span>
            <Building className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{roomAllocations.length}</span>
            <p className="text-[11px] text-slate-500 mt-1">
              Allocated across {Array.from(new Set(roomAllocations.map((r) => r.roomId))).length} unique halls
            </p>
          </div>
        </div>

        {/* Metric 3: Invigilators */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Invigilation Duties</span>
            <UserCheck className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{invigilators.length}</span>
            <p className="text-[11px] text-purple-700 mt-1 font-semibold">
              {Array.from(new Set(invigilators.map((i) => i.teacherId))).length} faculty members rostered
            </p>
          </div>
        </div>

        {/* Metric 4: Conflict Radar */}
        <div
          onClick={() => setViewMode('conflicts')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between cursor-pointer hover:border-amber-300 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Conflict Radar</span>
            <ShieldAlert
              className={`w-4 h-4 ${
                criticalConflicts.length > 0 ? 'text-red-600 animate-pulse' : 'text-emerald-600'
              }`}
            />
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl font-black ${
                  criticalConflicts.length > 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {criticalConflicts.length}
              </span>
              <span className="text-xs text-slate-400 font-semibold">
                critical • {warningConflicts.length} warnings
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 font-medium">
              Click to view conflict radar →
            </p>
          </div>
        </div>

        {/* Metric 5: Readiness Score */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[10px]">Readiness Score</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <span
              className={`text-2xl font-black ${
                readiness?.isReady ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {readiness?.overallScore || 0}%
            </span>
            <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div
                className={`h-full ${
                  readiness?.isReady ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
                style={{ width: `${readiness?.overallScore || 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Critical Conflict Banner Alert if any */}
      {criticalConflicts.length > 0 && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-red-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center text-red-600 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-red-900">
                {criticalConflicts.length} Critical Operational Conflict(s) Detected
              </p>
              <p className="text-[11px] text-red-700">
                Room double bookings, faculty leave clashes, or overlapping candidate exams require resolution before publishing.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRunConflictRadar}
              className="text-xs border-red-300 text-red-800 bg-white hover:bg-red-50"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Re-Scan
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setViewMode('conflicts')}
              className="text-xs bg-red-600 hover:bg-red-700"
            >
              Resolve Conflicts Now
            </Button>
          </div>
        </div>
      )}

      {/* Navigation View Mode Tabs & Search Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-200 pb-3">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setViewMode('matrix')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'matrix'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Schedule Matrix
          </button>

          <button
            onClick={() => setViewMode('sessions')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'sessions'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Sessions Table ({examSessions.length})
          </button>

          <button
            onClick={() => setViewMode('rooms')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'rooms'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            Hall Allocations & 2D Seating
          </button>

          <button
            onClick={() => setViewMode('invigilators')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'invigilators'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Invigilator Roster & Workload
          </button>

          <button
            onClick={() => setViewMode('conflicts')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'conflicts'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Conflict Radar
            {conflicts.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-red-100 text-red-800 font-black">
                {conflicts.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setViewMode('changes')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'changes'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Operational Changes ({operationalChanges.length})
          </button>

          <button
            onClick={() => setViewMode('student_slips')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              viewMode === 'student_slips'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            Student Admission Slips
          </button>
        </div>

        {/* Search & New Session Button */}
        <div className="flex items-center gap-2">
          <div className="relative w-48">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <Input
              type="text"
              placeholder="Search subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-xs py-1.5"
            />
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingSession(null);
              setSessionModalOpen(true);
            }}
            className="text-xs bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            New Session
          </Button>
        </div>
      </div>

      {/* VIEW 1: Schedule Matrix / Interactive Calendar */}
      {viewMode === 'matrix' && (
        <div className="space-y-4">
          {sessionsByDate.size === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <Calendar className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">No Exam Sessions Scheduled</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Schedule your first examination subject session or use Auto-Schedule to build a complete timetable.
              </p>
              <div className="flex items-center justify-center gap-2 mt-4">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setSessionModalOpen(true)}
                >
                  Create Exam Session
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAutoSchedule}
                >
                  Auto-Schedule Series
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from(sessionsByDate.entries()).map(([dateStr, sessions]) => {
                const d = new Date(dateStr);
                const dayName = d.toLocaleDateString(undefined, { weekday: 'long' });
                const fullDate = d.toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <div
                    key={dateStr}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
                  >
                    {/* Date Column Header */}
                    <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
                          {dayName}
                        </span>
                        <p className="text-sm font-extrabold">{fullDate}</p>
                      </div>
                      <Badge variant="blue" className="bg-slate-800 text-slate-200 border-slate-700">
                        {sessions.length} Paper(s)
                      </Badge>
                    </div>

                    {/* Sessions inside this Date */}
                    <div className="p-3 space-y-3 flex-1 divide-y divide-slate-100">
                      {sessions.map((sess) => {
                        const sRooms = roomAllocations.filter((r) => r.sessionId === sess.id);
                        const sInvs = invigilators.filter((i) => i.sessionId === sess.id);
                        const sConflicts = conflicts.filter(
                          (c) => c.sessionId === sess.id && !c.isWaived
                        );

                        return (
                          <div key={sess.id} className="pt-2 first:pt-0 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-extrabold text-xs text-slate-900">
                                    {sess.subjectName}
                                  </span>
                                  {sess.componentName && (
                                    <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-semibold">
                                      {sess.componentName}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-emerald-600" />
                                  {sess.startTime} – {sess.endTime} ({sess.durationMinutes}m)
                                  {sess.durationOverrideReason && (
                                    <span className="text-amber-600 font-bold" title="Duration Override Active">
                                      *
                                    </span>
                                  )}
                                </p>
                              </div>

                              <Badge
                                variant={
                                  sess.status === 'published'
                                    ? 'emerald'
                                    : sess.status === 'scheduled'
                                    ? 'blue'
                                    : 'amber'
                                }
                              >
                                {sess.status}
                              </Badge>
                            </div>

                            {/* Rooms & Invigilator Badges */}
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              {sRooms.length > 0 ? (
                                sRooms.map((rm) => (
                                  <span
                                    key={rm.id}
                                    className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200 flex items-center gap-1"
                                  >
                                    <Building className="w-3 h-3 text-slate-500" />
                                    {rm.roomName} ({rm.allocatedCount} seats)
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-red-600 font-semibold flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" /> No Room Allocated
                                </span>
                              )}

                              {sInvs.length > 0 ? (
                                sInvs.map((inv) => (
                                  <span
                                    key={inv.id}
                                    className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded-md border border-purple-200 flex items-center gap-1"
                                  >
                                    <UserCheck className="w-3 h-3 text-purple-600" />
                                    {inv.teacherName.split(' ')[0]}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-amber-600 font-semibold flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" /> No Invigilator
                                </span>
                              )}
                            </div>

                            {/* Conflict Alert indicator on item */}
                            {sConflicts.length > 0 && (
                              <div
                                onClick={() => {
                                  setInspectingConflict(sConflicts[0]);
                                  setConflictModalOpen(true);
                                }}
                                className="p-1.5 bg-red-50 border border-red-200 rounded text-[10px] text-red-800 font-semibold flex items-center justify-between cursor-pointer hover:bg-red-100"
                              >
                                <span className="flex items-center gap-1 truncate">
                                  <ShieldAlert className="w-3 h-3 text-red-600 shrink-0" />
                                  {sConflicts[0].title}
                                </span>
                                <span className="text-red-600 underline">Inspect</span>
                              </div>
                            )}

                            {/* Actions bar for session */}
                            <div className="flex items-center justify-end gap-1 pt-1">
                              <button
                                onClick={() => {
                                  setTargetSessionForRoom(sess);
                                  setRoomModalOpen(true);
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                                title="Allocate Room"
                              >
                                <Building className="w-3 h-3" />
                                <span>Hall</span>
                              </button>

                              <button
                                onClick={() => {
                                  setTargetSessionForInv(sess);
                                  setInvigilatorModalOpen(true);
                                }}
                                className="p-1 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                                title="Assign Invigilator"
                              >
                                <UserCheck className="w-3 h-3" />
                                <span>Invigilator</span>
                              </button>

                              <button
                                onClick={() => {
                                  setTargetSessionForChange(sess);
                                  setChangeModalOpen(true);
                                }}
                                className="p-1 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                                title="Request Operational Change"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Change</span>
                              </button>

                              <button
                                onClick={() => {
                                  setEditingSession(sess);
                                  setSessionModalOpen(true);
                                }}
                                className="p-1 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                title="Edit Session"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>

                              <button
                                onClick={() => handleDeleteSession(sess.id)}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                title="Delete Session"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: Tabular Sessions Table */}
      {viewMode === 'sessions' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Comprehensive Examination Session Roster</span>
              <Badge variant="blue">{filteredSessions.length} Total Sessions</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Complete inventory of paper dates, durations, room assignments, invigilators, and operational status.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="p-3">Paper / Subject</th>
                    <th className="p-3">Date & Time Window</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Examination Hall(s)</th>
                    <th className="p-3">Faculty Invigilators</th>
                    <th className="p-3">Cohort</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredSessions.map((sess) => {
                    const sRooms = roomAllocations.filter((r) => r.sessionId === sess.id);
                    const sInvs = invigilators.filter((i) => i.sessionId === sess.id);

                    return (
                      <tr key={sess.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3">
                          <p className="font-bold text-slate-900">{sess.subjectName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {sess.subjectCode} {sess.componentName ? `• ${sess.componentName}` : ''}
                          </p>
                        </td>
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{sess.sessionDate}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {sess.startTime} – {sess.endTime}
                          </p>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-slate-700">{sess.durationMinutes} min</span>
                          {sess.durationOverrideReason && (
                            <Badge variant="amber" className="block text-[9px] mt-0.5">
                              Override
                            </Badge>
                          )}
                        </td>
                        <td className="p-3">
                          {sRooms.length > 0 ? (
                            <div className="space-y-1">
                              {sRooms.map((rm) => (
                                <div key={rm.id} className="flex items-center gap-1 text-[11px]">
                                  <Building className="w-3 h-3 text-slate-400" />
                                  <span className="font-semibold text-slate-800">{rm.roomName}</span>
                                  <span className="text-slate-500">({rm.allocatedCount} seats)</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setTargetSessionForRoom(sess);
                                setRoomModalOpen(true);
                              }}
                              className="text-red-600 hover:underline font-semibold text-[11px]"
                            >
                              + Allocate Hall
                            </button>
                          )}
                        </td>
                        <td className="p-3">
                          {sInvs.length > 0 ? (
                            <div className="space-y-1">
                              {sInvs.map((inv) => (
                                <div key={inv.id} className="flex items-center gap-1 text-[11px]">
                                  <UserCheck className="w-3 h-3 text-purple-600" />
                                  <span className="text-slate-800 font-medium">
                                    {inv.teacherName}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setTargetSessionForInv(sess);
                                setInvigilatorModalOpen(true);
                              }}
                              className="text-amber-600 hover:underline font-semibold text-[11px]"
                            >
                              + Assign Invigilator
                            </button>
                          )}
                        </td>
                        <td className="p-3 text-slate-600 font-medium">
                          {sess.classNames.join(', ')}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={
                              sess.status === 'published'
                                ? 'emerald'
                                : sess.status === 'scheduled'
                                ? 'blue'
                                : 'amber'
                            }
                          >
                            {sess.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingSession(sess);
                                setSessionModalOpen(true);
                              }}
                              className="h-7 px-2 text-[11px]"
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setTargetSessionForChange(sess);
                                setChangeModalOpen(true);
                              }}
                              className="h-7 px-2 text-[11px]"
                            >
                              Change
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* VIEW 3: Room Allocations & 2D Seating Viewer */}
      {viewMode === 'rooms' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roomAllocations.map((alloc) => {
              const sess = examSessions.find((s) => s.id === alloc.sessionId);
              const plans = examSchedulingService.getSeatingPlansForSession(alloc.sessionId);
              const plan = plans.find((p) => p.roomId === alloc.roomId);

              return (
                <Card key={alloc.id} className="overflow-hidden">
                  <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-extrabold">{alloc.roomName}</h4>
                      <p className="text-[11px] text-slate-400">
                        {alloc.buildingName} • Room {alloc.roomNumber}
                      </p>
                    </div>
                    <Badge variant="emerald">{alloc.capacity} Desks</Badge>
                  </div>

                  <CardContent className="p-4 space-y-3">
                    <div className="text-xs space-y-1">
                      <span className="font-bold text-slate-900 block">
                        {sess?.subjectName || 'Exam Session'}
                      </span>
                      <p className="text-slate-500">
                        {sess?.sessionDate} ({sess?.startTime}–{sess?.endTime})
                      </p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Allocated Candidates:</span>
                        <span className="font-bold text-slate-900">
                          {alloc.allocatedCount} / {alloc.capacity}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((alloc.allocatedCount / alloc.capacity) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                        <span>Seating Plan Status:</span>
                        <span
                          className={`font-semibold ${
                            plan?.isLocked ? 'text-purple-700' : plan ? 'text-emerald-700' : 'text-amber-600'
                          }`}
                        >
                          {plan?.isLocked ? 'Locked (Official)' : plan ? 'Generated (Draft)' : 'Not Generated'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          if (sess) {
                            setTargetSessionForSeating(sess);
                            setTargetAllocationForSeating(alloc);
                            setSeatingModalOpen(true);
                          }
                        }}
                        className="w-full text-xs"
                      >
                        <Grid className="w-3.5 h-3.5 mr-1" />
                        {plan ? 'Open 2D Seating Grid' : 'Generate Seating Plan'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 4: Invigilators Roster & Faculty Workload */}
      {viewMode === 'invigilators' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>Faculty Examination Duties & Invigilation Workload</span>
                <Badge variant="purple">{teacherWorkloads.length} Faculty Members Monitored</Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Real-time tracking of exam invigilation sessions, total supervised hours, approved leave clashes, and daily duty ceilings.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="p-3">Faculty Member</th>
                      <th className="p-3">Assigned Duties</th>
                      <th className="p-3">Total Supervision</th>
                      <th className="p-3">Supervision Dates</th>
                      <th className="p-3">Leave & Clash Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {teacherWorkloads.map((w) => (
                      <tr key={w.teacherId} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3">
                          <p className="font-bold text-slate-900">{w.teacherName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">ID: {w.teacherCode}</p>
                        </td>
                        <td className="p-3">
                          <span className="font-extrabold text-sm text-slate-800">
                            {w.assignedSessionsCount}
                          </span>{' '}
                          <span className="text-slate-500">duties</span>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{w.totalHours} hrs</td>
                        <td className="p-3 text-slate-600 text-[11px]">
                          {w.datesAssigned.length > 0 ? (
                            w.datesAssigned.join(', ')
                          ) : (
                            <span className="text-slate-400 italic">No duties assigned</span>
                          )}
                        </td>
                        <td className="p-3">
                          {w.isOnLeave ? (
                            <Badge variant="red">Leave Conflict</Badge>
                          ) : w.hasOverlappingSessions ? (
                            <Badge variant="amber">Overlap Warning</Badge>
                          ) : (
                            <Badge variant="emerald">Clear / Available</Badge>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              success('Duty Slip Generated', `Invigilation assignment slip prepared for ${w.teacherName}.`);
                            }}
                            className="h-7 px-2 text-[11px]"
                          >
                            <Printer className="w-3 h-3 mr-1" /> Duty Slip
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* VIEW 5: Conflict Radar & Resolution */}
      {viewMode === 'conflicts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Real-Time Conflict Radar Engine</h3>
              <p className="text-xs text-slate-500">
                Detects double booking, invigilator leave collisions, room capacity overages, and student overlap.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRunConflictRadar}
              className="text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Re-Scan Radar
            </Button>
          </div>

          {conflicts.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800">Clear Skies: Zero Operational Conflicts</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No overlapping student examinations, room double bookings, or invigilator leave collisions detected across active series.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {conflicts.map((cnf) => (
                <div
                  key={cnf.id}
                  className={`p-4 rounded-xl border ${
                    cnf.isWaived
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : cnf.severity === 'critical'
                      ? 'bg-red-50/70 border-red-200'
                      : 'bg-amber-50/70 border-amber-200'
                  } flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3`}
                >
                  <div className="flex items-start gap-3">
                    <ShieldAlert
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        cnf.isWaived
                          ? 'text-slate-400'
                          : cnf.severity === 'critical'
                          ? 'text-red-600'
                          : 'text-amber-600'
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{cnf.title}</span>
                        <Badge
                          variant={
                            cnf.isWaived ? 'slate' : cnf.severity === 'critical' ? 'red' : 'amber'
                          }
                        >
                          {cnf.isWaived ? 'WAIVED' : cnf.severity.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{cnf.description}</p>
                      {cnf.isWaived && (
                        <p className="text-[11px] text-purple-700 mt-1 font-semibold">
                          Waiver reason: "{cnf.waivedReason}" by {cnf.waivedBy}
                        </p>
                      )}
                    </div>
                  </div>

                  {!cnf.isWaived && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setInspectingConflict(cnf);
                        setConflictModalOpen(true);
                      }}
                      className="text-xs shrink-0 bg-white"
                    >
                      Inspect / Waive
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 6: Operational Changes Log */}
      {viewMode === 'changes' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Operational Changes & Rescheduling Audit Trail</span>
              <Badge variant="emerald">{operationalChanges.length} Recorded Changes</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Immutable log of room relocations, timetable shifts, invigilator substitutions, and candidate broadcasts.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {operationalChanges.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                No operational changes recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <th className="p-3">Change Title & Type</th>
                      <th className="p-3">Previous State</th>
                      <th className="p-3">Modified Value</th>
                      <th className="p-3">Justification Reason</th>
                      <th className="p-3">Requested By</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {operationalChanges.map((chg) => (
                      <tr key={chg.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3">
                          <p className="font-bold text-slate-900">{chg.title}</p>
                          <Badge variant="blue" className="text-[10px] mt-0.5">
                            {chg.changeType}
                          </Badge>
                        </td>
                        <td className="p-3 text-slate-500 line-through">{chg.previousValue}</td>
                        <td className="p-3 font-bold text-emerald-800">{chg.newValue}</td>
                        <td className="p-3 text-slate-600 max-w-xs">{chg.reason}</td>
                        <td className="p-3 text-slate-600">
                          {chg.requestedBy}
                          <span className="block text-[10px] text-slate-400">
                            {new Date(chg.requestedAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="p-3">
                          <Badge variant={chg.status === 'APPROVED' ? 'emerald' : 'amber'}>
                            {chg.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* VIEW 7: Student Timetable & Admission Slip Preview */}
      {viewMode === 'student_slips' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Candidate Admission Slip & Examination Hall Ticket</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="text-xs"
              >
                <Printer className="w-3.5 h-3.5 mr-1" />
                Print Sample Hall Ticket
              </Button>
            </CardTitle>
            <CardDescription className="text-xs">
              Live preview of candidate hall ticket containing verified seat numbers, hall locations, and entry rules.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="max-w-2xl mx-auto border-2 border-slate-900 rounded-2xl p-6 bg-white space-y-5">
              {/* Slip Header */}
              <div className="text-center border-b-2 border-slate-900 pb-4">
                <h2 className="text-lg font-black tracking-tight uppercase text-slate-900">
                  The Great Garden School — Hall Ticket
                </h2>
                <p className="text-xs font-bold text-emerald-800">
                  {activeAssessment?.name || 'Official Examination Series'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Academic Year 2026–2027 • Term 1 Assessment
                </p>
              </div>

              {/* Candidate Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Candidate Name
                  </span>
                  <span className="font-extrabold text-slate-800">Alexander Vance</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Roll Number
                  </span>
                  <span className="font-mono font-bold text-slate-800">G10-01</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Admission #
                  </span>
                  <span className="font-mono font-bold text-slate-800">ADM-2026-084</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Class & Section
                  </span>
                  <span className="font-bold text-slate-800">Grade 10-A (Honors)</span>
                </div>
              </div>

              {/* Timetable Table */}
              <table className="w-full text-left text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                    <th className="p-2 border-r border-slate-300">Date</th>
                    <th className="p-2 border-r border-slate-300">Time</th>
                    <th className="p-2 border-r border-slate-300">Subject Paper</th>
                    <th className="p-2 border-r border-slate-300">Hall</th>
                    <th className="p-2 text-center">Seat #</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {examSessions.map((sess, idx) => {
                    const alloc = roomAllocations.find((r) => r.sessionId === sess.id);
                    return (
                      <tr key={sess.id}>
                        <td className="p-2 border-r border-slate-300 font-semibold text-slate-800">
                          {sess.sessionDate}
                        </td>
                        <td className="p-2 border-r border-slate-300 font-mono text-slate-600">
                          {sess.startTime}–{sess.endTime}
                        </td>
                        <td className="p-2 border-r border-slate-300 font-bold text-slate-900">
                          {sess.subjectName}
                        </td>
                        <td className="p-2 border-r border-slate-300 text-slate-700">
                          {alloc?.roomName || 'Auditorium Hall A'}
                        </td>
                        <td className="p-2 text-center font-mono font-bold text-emerald-800">
                          A-0{idx + 1}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Rules & Signatures */}
              <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
                <p className="font-bold text-slate-700">Important Instructions for Candidates:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>Candidates must be seated 15 minutes prior to commencement of examination.</li>
                  <li>Hall tickets and school identification cards must be placed on desk corner.</li>
                  <li>Mobile phones and programmable electronic devices are strictly prohibited.</li>
                </ul>
              </div>

              <div className="pt-6 flex justify-between items-end text-xs text-slate-700 font-bold">
                <div className="text-center">
                  <div className="w-32 border-b border-slate-400 mb-1" />
                  <span>Candidate Signature</span>
                </div>
                <div className="text-center">
                  <div className="w-32 border-b border-slate-400 mb-1" />
                  <span>Controller of Examinations</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* MODALS */}
      {sessionModalOpen && (
        <ExamSessionModal
          isOpen={sessionModalOpen}
          onClose={() => {
            setSessionModalOpen(false);
            setEditingSession(null);
          }}
          session={session}
          existingSession={editingSession}
          onSaved={() => triggerRefresh()}
        />
      )}

      {roomModalOpen && targetSessionForRoom && (
        <ExamRoomAllocationModal
          isOpen={roomModalOpen}
          onClose={() => {
            setRoomModalOpen(false);
            setTargetSessionForRoom(null);
          }}
          session={session}
          examSession={targetSessionForRoom}
          onAllocated={() => triggerRefresh()}
        />
      )}

      {invigilatorModalOpen && targetSessionForInv && (
        <ExamInvigilatorModal
          isOpen={invigilatorModalOpen}
          onClose={() => {
            setInvigilatorModalOpen(false);
            setTargetSessionForInv(null);
          }}
          session={session}
          examSession={targetSessionForInv}
          onAssigned={() => triggerRefresh()}
        />
      )}

      {seatingModalOpen && targetSessionForSeating && targetAllocationForSeating && (
        <ExamSeatingPlanModal
          isOpen={seatingModalOpen}
          onClose={() => {
            setSeatingModalOpen(false);
            setTargetSessionForSeating(null);
            setTargetAllocationForSeating(null);
          }}
          session={session}
          examSession={targetSessionForSeating}
          allocation={targetAllocationForSeating}
        />
      )}

      {conflictModalOpen && inspectingConflict && (
        <ExamConflictResolutionModal
          isOpen={conflictModalOpen}
          onClose={() => {
            setConflictModalOpen(false);
            setInspectingConflict(null);
          }}
          session={session}
          conflict={inspectingConflict}
          onResolved={() => triggerRefresh()}
        />
      )}

      {changeModalOpen && targetSessionForChange && (
        <ExamOperationalChangeModal
          isOpen={changeModalOpen}
          onClose={() => {
            setChangeModalOpen(false);
            setTargetSessionForChange(null);
          }}
          session={session}
          examSession={targetSessionForChange}
          onCreated={() => triggerRefresh()}
        />
      )}

      {publishModalOpen && (
        <ExamPublishModal
          isOpen={publishModalOpen}
          onClose={() => setPublishModalOpen(false)}
          session={session}
          assessmentId={selectedAssessmentId}
          onPublished={() => triggerRefresh()}
        />
      )}

      {diffModalOpen && (
        <ExamVersionDiffModal
          isOpen={diffModalOpen}
          onClose={() => setDiffModalOpen(false)}
          assessmentId={selectedAssessmentId}
        />
      )}

      {/* Auto-Schedule Confirmation Modal */}
      {confirmAutoScheduleOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Confirm Auto-Schedule</h3>
            <p className="text-xs text-slate-600">
              Auto-schedule will generate exam session slots for all included subjects in{' '}
              <span className="font-semibold text-slate-900">&quot;{activeAssessment?.name}&quot;</span>. Proceed?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirmAutoScheduleOpen(false)}>
                Cancel
              </Button>
              <Button type="button" variant="primary" size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={confirmAutoSchedule}>
                Generate Slots
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Session Confirmation Modal */}
      {sessionIdToDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Remove Exam Session</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to remove this examination session and its associated slot?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setSessionIdToDelete(null)}>
                Cancel
              </Button>
              <Button type="button" variant="primary" size="sm" className="bg-rose-600 hover:bg-rose-700" onClick={confirmDeleteSession}>
                Remove Session
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

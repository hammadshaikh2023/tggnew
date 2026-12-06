import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Layers,
  User,
  Building,
  Plus,
  Copy,
  GitCompare,
  Lock,
  Download,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Printer,
  ChevronRight,
  Filter,
} from 'lucide-react';
import {
  TimetableSlotModel,
  TimetablePeriod,
  TimetableBreak,
  TimetableWorkingDay,
  TimetableVersionModel,
  TimetableConflictRecord,
  CreateTimetableSlotPayload,
  UpdateTimetableSlotPayload,
  MoveTimetableSlotPayload,
  PublishTimetableVersionPayload,
  RoomModel,
  Weekday,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { classSectionService } from '../../services/academic/classSectionService';
import { teacherService } from '../../services/teachers/teacherService';
import { timetableService } from '../../services/timetable/timetableService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

// Child components
import { WeeklyTimetableGrid } from './WeeklyTimetableGrid';
import { SubjectCoveragePanel } from './SubjectCoveragePanel';
import { TimetableSlotModal } from './TimetableSlotModal';
import { CopyTimetableModal } from './CopyTimetableModal';
import { MoveSlotModal } from './MoveSlotModal';
import { PublishVersionModal } from './PublishVersionModal';
import { VersionDiffModal } from './VersionDiffModal';

interface TimetableBuilderTabProps {
  session: UserSession;
  campusId: string;
  academicYearId: string;
  versions: TimetableVersionModel[];
  periods: TimetablePeriod[];
  breaks: TimetableBreak[];
  workingDays: TimetableWorkingDay[];
  rooms: RoomModel[];
  conflicts: TimetableConflictRecord[];
  onReload: () => void;
  showToast: (msg: string) => void;
}

export const TimetableBuilderTab: React.FC<TimetableBuilderTabProps> = ({
  session,
  campusId,
  academicYearId,
  versions,
  periods,
  breaks,
  workingDays,
  rooms,
  conflicts,
  onReload,
  showToast,
}) => {
  // Catalogs
  const classes = useMemo(() => classSectionService.getClasses(), []);
  const sections = useMemo(() => classSectionService.getSections(), []);
  const teachers = useMemo(() => {
    const res = teacherService.getTeachers({ campusId: campusId || 'all', page: 1, pageSize: 200 });
    return res.teachers;
  }, [campusId]);

  // Selected Version (default to active version, else first draft)
  const activeVersion = versions.find((v) => v.status === 'active');
  const [selectedVersionId, setSelectedVersionId] = useState<string>(
    activeVersion?.id || versions[0]?.id || 'ver_fall_2026_draft'
  );

  // View Mode: 'section' | 'teacher' | 'room'
  const [viewPerspective, setViewPerspective] = useState<'section' | 'teacher' | 'room'>('section');

  // Selected filters
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const classSections = useMemo(
    () => sections.filter((s) => s.classId === selectedClassId),
    [sections, selectedClassId]
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    classSections[0]?.id || sections[0]?.id || ''
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id || '');

  // Modal states
  const [isSlotModalOpen, setIsSlotModalOpen] = useState<boolean>(false);
  const [slotToEdit, setSlotToEdit] = useState<TimetableSlotModel | null>(null);
  const [slotDefaultDay, setSlotDefaultDay] = useState<Weekday>('monday');
  const [slotDefaultPeriodId, setSlotDefaultPeriodId] = useState<string>('');

  const [isCopyModalOpen, setIsCopyModalOpen] = useState<boolean>(false);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState<boolean>(false);
  const [slotToMove, setSlotToMove] = useState<TimetableSlotModel | null>(null);

  const [isPublishModalOpen, setIsPublishModalOpen] = useState<boolean>(false);
  const [isDiffModalOpen, setIsDiffModalOpen] = useState<boolean>(false);

  // Keep section selected when class changes
  const handleClassChange = (clsId: string) => {
    setSelectedClassId(clsId);
    const secs = sections.filter((s) => s.classId === clsId);
    if (secs.length > 0) {
      setSelectedSectionId(secs[0].id);
    }
  };

  // Get current version slots from service
  const currentVersion = versions.find((v) => v.id === selectedVersionId);
  const isVersionDraft = currentVersion?.status === 'draft';

  // Filter slots based on active perspective
  const filteredSlots = useMemo(() => {
    const allVersionSlots = timetableService.getSlots({
      organizationId: session.organizationId,
      campusId,
      academicYearId,
      timetableVersionId: selectedVersionId,
    });

    if (viewPerspective === 'section') {
      return allVersionSlots.filter((s) => s.sectionId === selectedSectionId);
    } else if (viewPerspective === 'teacher') {
      return allVersionSlots.filter((s) => s.teacherId === selectedTeacherId);
    } else {
      return allVersionSlots.filter((s) => s.roomId === selectedRoomId);
    }
  }, [
    session.organizationId,
    campusId,
    academicYearId,
    selectedVersionId,
    viewPerspective,
    selectedSectionId,
    selectedTeacherId,
    selectedRoomId,
    conflicts, // triggers recompute on conflict updates
  ]);

  // Section Coverage data (only for section perspective)
  const coverageData = useMemo(() => {
    if (viewPerspective !== 'section' || !selectedSectionId || !selectedClassId) return null;
    return timetableService.getSubjectCoverage(
      campusId,
      academicYearId,
      selectedVersionId,
      selectedClassId,
      selectedSectionId
    );
  }, [viewPerspective, campusId, academicYearId, selectedVersionId, selectedClassId, selectedSectionId, filteredSlots]);

  // Section details
  const currentSection = sections.find((s) => s.id === selectedSectionId);
  const currentTeacher = teachers.find((t) => t.id === selectedTeacherId);
  const currentRoom = rooms.find((r) => r.id === selectedRoomId);

  // Actions
  const handleOpenAddSlot = (day: Weekday, periodId: string) => {
    setSlotToEdit(null);
    setSlotDefaultDay(day);
    setSlotDefaultPeriodId(periodId);
    setIsSlotModalOpen(true);
  };

  const handleOpenEditSlot = (slot: TimetableSlotModel) => {
    setSlotToEdit(slot);
    setIsSlotModalOpen(true);
  };

  const handleOpenMoveSlot = (slot: TimetableSlotModel) => {
    setSlotToMove(slot);
    setIsMoveModalOpen(true);
  };

  const handleDuplicateSlot = (slot: TimetableSlotModel) => {
    timetableService.duplicateSlot(
      {
        sourceSlotId: slot.id,
        targetDayOfWeek: slot.dayOfWeek,
        targetPeriodId: periods.find((p) => p.id !== slot.periodId)?.id || slot.periodId,
      },
      session
    );
    onReload();
    showToast(`Duplicated ${slot.subjectName} slot.`);
  };

  const handleDeleteSlot = (slotId: string) => {
    timetableService.deleteSlot(slotId, session);
    onReload();
    showToast('Deleted timetable slot.');
  };

  const handleSaveSlot = (payload: CreateTimetableSlotPayload | UpdateTimetableSlotPayload) => {
    if (slotToEdit) {
      timetableService.updateSlot(slotToEdit.id, payload as UpdateTimetableSlotPayload, session);
      showToast('Updated timetable slot.');
    } else {
      timetableService.createSlot(payload as CreateTimetableSlotPayload, session);
      showToast('Assigned timetable slot.');
    }
    onReload();
  };

  const handleMoveSlot = (payload: MoveTimetableSlotPayload) => {
    timetableService.moveSlot(payload, session);
    onReload();
    showToast('Rescheduled timetable slot.');
  };

  const handleCopyDay = (payload: {
    sourceDay: Weekday;
    targetDay: Weekday;
    overwriteExisting: boolean;
  }) => {
    const res = timetableService.copyDay(
      {
        organizationId: session.organizationId,
        campusId,
        academicYearId,
        timetableVersionId: selectedVersionId,
        classId: selectedClassId,
        sectionId: selectedSectionId,
        sourceDay: payload.sourceDay,
        targetDay: payload.targetDay,
        overwriteExisting: payload.overwriteExisting,
      },
      session
    );
    onReload();
    showToast(`Replicated ${res.copiedCount} slots from ${payload.sourceDay} to ${payload.targetDay}.`);
  };

  const handleCopySection = (payload: {
    sourceSectionId: string;
    targetSectionId: string;
    overwriteExisting: boolean;
  }) => {
    const res = timetableService.copySectionTimetable(
      {
        campusId,
        classId: selectedClassId,
        timetableVersionId: selectedVersionId,
        sourceSectionId: payload.sourceSectionId,
        targetSectionId: payload.targetSectionId,
        overwriteExisting: payload.overwriteExisting,
      },
      session
    );
    onReload();
    showToast(`Replicated ${res.copiedCount} slots to destination section.`);
  };

  const handlePublishVersion = (payload: PublishTimetableVersionPayload) => {
    timetableService.publishVersionWithGate(payload, session);
    onReload();
    showToast(`Activated ${currentVersion?.name || 'master version'}.`);
  };

  const handleQuickAssignSubject = (subjectId: string, subjectName: string) => {
    setSlotToEdit(null);
    setSlotDefaultDay('monday');
    setSlotDefaultPeriodId(periods[0]?.id || '');
    setIsSlotModalOpen(true);
  };

  const handlePrintTimetable = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = ['Day', 'Period', 'Class', 'Section', 'Subject', 'Teacher', 'Room', 'Lab'];
    const rows = filteredSlots.map((s) => [
      s.dayOfWeek,
      s.periodName || s.periodId,
      s.className,
      s.sectionName,
      s.subjectName,
      s.teacherName,
      s.roomName,
      s.isLabSession ? 'Yes' : 'No',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Timetable_${viewPerspective}_${currentSection?.name || 'Schedule'}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exported timetable schedule to CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Control Toolbar Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Version Selector & Status Badge */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                Working Version:
              </span>
              <select
                value={selectedVersionId}
                onChange={(e) => setSelectedVersionId(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
              >
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} (v{v.versionNumber} • {v.status.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <Badge
              variant={
                currentVersion?.status === 'active'
                  ? 'emerald'
                  : currentVersion?.status === 'draft'
                  ? 'blue'
                  : 'neutral'
              }
              size="xs"
            >
              {currentVersion?.status?.toUpperCase()}
            </Badge>

            {isVersionDraft && (
              <span className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md font-bold">
                Live sandbox editing enabled
              </span>
            )}
          </div>

          {/* Master Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDiffModalOpen(true)}
              leftIcon={<GitCompare className="w-3.5 h-3.5" />}
            >
              Compare Diff
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCopyModalOpen(true)}
              leftIcon={<Copy className="w-3.5 h-3.5" />}
            >
              Replicate / Clone
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              CSV
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintTimetable}
              leftIcon={<Printer className="w-3.5 h-3.5" />}
            >
              Print
            </Button>

            {isVersionDraft && currentVersion && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsPublishModalOpen(true)}
                leftIcon={<Lock className="w-3.5 h-3.5" />}
              >
                Publish Version
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={() => handleOpenAddSlot('monday', periods[0]?.id || '')}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Assign Slot
            </Button>
          </div>
        </div>

        {/* View Perspective & Scope Filters */}
        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Mode Switcher */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setViewPerspective('section')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                viewPerspective === 'section'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-emerald-600" />
              Class & Section
            </button>
            <button
              type="button"
              onClick={() => setViewPerspective('teacher')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                viewPerspective === 'teacher'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5 text-emerald-600" />
              Teacher View
            </button>
            <button
              type="button"
              onClick={() => setViewPerspective('room')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                viewPerspective === 'room'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building className="w-3.5 h-3.5 text-emerald-600" />
              Room Occupancy
            </button>
          </div>

          {/* Perspective-Specific Selector */}
          <div className="flex flex-wrap items-center gap-3">
            {viewPerspective === 'section' && (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Class:</span>
                  <select
                    value={selectedClassId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Section:</span>
                  <select
                    value={selectedSectionId}
                    onChange={(e) => setSelectedSectionId(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                  >
                    {classSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name} ({sec.enrolledCount || 0} students)
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {viewPerspective === 'teacher' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Instructor:</span>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {viewPerspective === 'room' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Facility / Room:</span>
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (Room {r.roomNumber}, {r.capacity} seats)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Total Slot Count Tag */}
            <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-xl">
              {filteredSlots.length} Periods Scheduled
            </span>
          </div>
        </div>
      </div>

      {/* Curriculum Subject Coverage Panel (Only for Section perspective) */}
      {viewPerspective === 'section' && (
        <SubjectCoveragePanel
          coverageData={coverageData}
          onQuickAssignSubject={handleQuickAssignSubject}
        />
      )}

      {/* Main Weekly Timetable Grid */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-black text-slate-900">
              {viewPerspective === 'section' &&
                `${currentSection?.className || ''} ${currentSection?.name || ''} Master Weekly Schedule`}
              {viewPerspective === 'teacher' &&
                `${currentTeacher?.fullName || 'Faculty'} Instructional Schedule`}
              {viewPerspective === 'room' &&
                `${currentRoom?.name || 'Room'} (${currentRoom?.roomNumber || ''}) Occupancy Grid`}
            </h3>
            <span className="text-xs text-slate-500">
              ({workingDays.filter((w) => w.isWorkingDay).length} active days)
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-semibold">
            Click any empty cell to schedule a period
          </span>
        </div>

        <WeeklyTimetableGrid
          workingDays={workingDays}
          periods={periods}
          breaks={breaks}
          slots={filteredSlots}
          conflicts={conflicts}
          onAddSlot={handleOpenAddSlot}
          onEditSlot={handleOpenEditSlot}
          onMoveSlot={handleOpenMoveSlot}
          onDuplicateSlot={handleDuplicateSlot}
          onDeleteSlot={handleDeleteSlot}
          readonly={!isVersionDraft}
        />
      </div>

      {/* Modals */}
      {isSlotModalOpen && (
        <TimetableSlotModal
          isOpen={isSlotModalOpen}
          onClose={() => setIsSlotModalOpen(false)}
          onSave={handleSaveSlot}
          initialSlot={slotToEdit}
          defaultDay={slotDefaultDay}
          defaultPeriodId={slotDefaultPeriodId}
          defaultClassId={selectedClassId}
          defaultSectionId={selectedSectionId}
          campusId={campusId}
          academicYearId={academicYearId}
          versionId={selectedVersionId}
          session={session}
        />
      )}

      {isCopyModalOpen && (
        <CopyTimetableModal
          isOpen={isCopyModalOpen}
          onClose={() => setIsCopyModalOpen(false)}
          onCopyDay={handleCopyDay}
          onCopySection={handleCopySection}
          currentClassId={selectedClassId}
          currentSectionId={selectedSectionId}
        />
      )}

      {isMoveModalOpen && slotToMove && (
        <MoveSlotModal
          isOpen={isMoveModalOpen}
          onClose={() => setIsMoveModalOpen(false)}
          onMove={handleMoveSlot}
          slot={slotToMove}
          periods={periods}
          rooms={rooms}
        />
      )}

      {isPublishModalOpen && currentVersion && (
        <PublishVersionModal
          isOpen={isPublishModalOpen}
          onClose={() => setIsPublishModalOpen(false)}
          onPublish={handlePublishVersion}
          version={currentVersion}
          activeVersion={activeVersion}
        />
      )}

      {isDiffModalOpen && (
        <VersionDiffModal
          isOpen={isDiffModalOpen}
          onClose={() => setIsDiffModalOpen(false)}
          baseVersionId={activeVersion?.id || versions[0]?.id || selectedVersionId}
          targetVersionId={selectedVersionId}
          versions={versions}
        />
      )}
    </div>
  );
};

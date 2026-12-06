import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpen,
  User,
  Building,
  Calendar,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  TimetableSlotModel,
  CreateTimetableSlotPayload,
  UpdateTimetableSlotPayload,
  TimetableConflictRecord,
  TimetablePeriod,
  RoomModel,
  Weekday,
} from '../../types/timetable';
import { timetableService } from '../../services/timetable/timetableService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { teacherService } from '../../services/teachers/teacherService';
import { academicAssignmentService } from '../../services/academic/academicAssignmentService';
import { UserSession } from '../../types/auth';

interface TimetableSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: CreateTimetableSlotPayload | UpdateTimetableSlotPayload) => void;
  initialSlot?: TimetableSlotModel | null;
  defaultDay?: Weekday;
  defaultPeriodId?: string;
  defaultClassId?: string;
  defaultSectionId?: string;
  campusId: string;
  academicYearId: string;
  versionId: string;
  session: UserSession;
}

const WEEKDAYS: { id: Weekday; label: string }[] = [
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
  { id: 'saturday', label: 'Saturday' },
  { id: 'sunday', label: 'Sunday' },
];

export const TimetableSlotModal: React.FC<TimetableSlotModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialSlot,
  defaultDay = 'monday',
  defaultPeriodId,
  defaultClassId,
  defaultSectionId,
  campusId,
  academicYearId,
  versionId,
  session,
}) => {
  const isEditing = !!initialSlot;

  // Catalog data
  const classes = useMemo(() => classSectionService.getClasses(), []);
  const sections = useMemo(() => classSectionService.getSections(), []);
  const allSubjects = useMemo(() => subjectService.getSubjects(), []);
  const periods = useMemo(
    () =>
      timetableService
        .getPeriods(session.organizationId, campusId, academicYearId)
        .filter((p) => p.status === 'active' && p.type === 'teaching'),
    [session.organizationId, campusId, academicYearId]
  );
  const rooms = useMemo(
    () => timetableService.getRooms(session.organizationId, campusId),
    [session.organizationId, campusId]
  );
  const teachers = useMemo(() => {
    const res = teacherService.getTeachers({ campusId: campusId || 'all', page: 1, pageSize: 200 });
    return res.teachers;
  }, [campusId]);

  // Form states
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialSlot?.classId || defaultClassId || classes[0]?.id || ''
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    initialSlot?.sectionId || defaultSectionId || ''
  );
  const [selectedDay, setSelectedDay] = useState<Weekday>(
    initialSlot?.dayOfWeek || defaultDay
  );
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    initialSlot?.periodId || defaultPeriodId || periods[0]?.id || ''
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    initialSlot?.subjectId || ''
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    initialSlot?.teacherId || ''
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    initialSlot?.roomId || ''
  );
  const [isLabSession, setIsLabSession] = useState<boolean>(
    initialSlot?.isLabSession || false
  );
  const [isElective, setIsElective] = useState<boolean>(
    initialSlot?.isElective || false
  );
  const [isCoTeaching, setIsCoTeaching] = useState<boolean>(
    initialSlot?.isCoTeaching || false
  );
  const [notes, setNotes] = useState<string>(initialSlot?.notes || '');
  const [color, setColor] = useState<string>(
    initialSlot?.subjectColor || initialSlot?.color || '#3b82f6'
  );

  // Available sections for chosen class
  const classSections = useMemo(
    () => sections.filter((s) => s.classId === selectedClassId),
    [sections, selectedClassId]
  );

  // Sync section if class changes
  useEffect(() => {
    if (classSections.length > 0) {
      if (!classSections.some((s) => s.id === selectedSectionId)) {
        setSelectedSectionId(classSections[0].id);
      }
    }
  }, [selectedClassId, classSections]);

  // Curriculum assignments for chosen section
  const curriculumAssignments = useMemo(() => {
    if (!selectedClassId || !selectedSectionId) return [];
    return academicAssignmentService.getAssignments({
      campusId,
      academicYearId,
      classId: selectedClassId,
      sectionId: selectedSectionId,
    });
  }, [campusId, academicYearId, selectedClassId, selectedSectionId]);

  // Auto-fill teacher & default color when subject changes
  const handleSubjectChange = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    const assigned = curriculumAssignments.find((a) => a.subjectId === subjectId);
    if (assigned?.teacherId) {
      setSelectedTeacherId(assigned.teacherId);
    }
    const subj = allSubjects.find((s) => s.id === subjectId);
    if (subj?.isLabRequired) {
      setIsLabSession(true);
    }
    if (subj?.category === 'Elective') {
      setIsElective(true);
    }
  };

  // Pre-populate on initialSlot or default
  useEffect(() => {
    if (initialSlot) {
      setSelectedClassId(initialSlot.classId);
      setSelectedSectionId(initialSlot.sectionId);
      setSelectedDay(initialSlot.dayOfWeek);
      setSelectedPeriodId(initialSlot.periodId);
      setSelectedSubjectId(initialSlot.subjectId);
      setSelectedTeacherId(initialSlot.teacherId);
      setSelectedRoomId(initialSlot.roomId);
      setIsLabSession(!!initialSlot.isLabSession);
      setIsElective(!!initialSlot.isElective);
      setIsCoTeaching(!!initialSlot.isCoTeaching);
      setNotes(initialSlot.notes || '');
      setColor(initialSlot.subjectColor || initialSlot.color || '#3b82f6');
    } else {
      if (defaultClassId) setSelectedClassId(defaultClassId);
      if (defaultSectionId) setSelectedSectionId(defaultSectionId);
      if (defaultDay) setSelectedDay(defaultDay);
      if (defaultPeriodId) setSelectedPeriodId(defaultPeriodId);
    }
  }, [initialSlot, defaultDay, defaultPeriodId, defaultClassId, defaultSectionId]);

  // Real-time Pre-flight Collision Detection Check
  const candidateSlot: Partial<TimetableSlotModel> = useMemo(() => {
    const cls = classes.find((c) => c.id === selectedClassId);
    const sec = sections.find((s) => s.id === selectedSectionId);
    const subj = allSubjects.find((s) => s.id === selectedSubjectId);
    const tch = teachers.find((t) => t.id === selectedTeacherId);
    const rm = rooms.find((r) => r.id === selectedRoomId);
    const prd = periods.find((p) => p.id === selectedPeriodId);

    return {
      organizationId: session.organizationId,
      campusId,
      academicYearId,
      timetableVersionId: versionId,
      classId: selectedClassId,
      className: cls?.name,
      sectionId: selectedSectionId,
      sectionName: sec?.name,
      subjectId: selectedSubjectId,
      subjectName: subj?.name,
      teacherId: selectedTeacherId,
      teacherName: tch?.fullName,
      roomId: selectedRoomId,
      roomName: rm?.name,
      periodId: selectedPeriodId,
      periodName: prd?.name,
      dayOfWeek: selectedDay,
      isLabSession,
      enrolledStudentsCount: sec?.enrolledCount || 30,
    };
  }, [
    session.organizationId,
    campusId,
    academicYearId,
    versionId,
    selectedClassId,
    selectedSectionId,
    selectedSubjectId,
    selectedTeacherId,
    selectedRoomId,
    selectedPeriodId,
    selectedDay,
    isLabSession,
    classes,
    sections,
    allSubjects,
    teachers,
    rooms,
    periods,
  ]);

  const preflightIssues: TimetableConflictRecord[] = useMemo(() => {
    if (!isOpen || !selectedPeriodId || !selectedDay) return [];
    return timetableService.checkSlotConflicts(candidateSlot, initialSlot?.id);
  }, [isOpen, candidateSlot, initialSlot?.id]);

  const blockingErrors = preflightIssues.filter((i) => i.severity === 'error');
  const warnings = preflightIssues.filter((i) => i.severity === 'warning');

  // Selected details
  const currentRoom = rooms.find((r) => r.id === selectedRoomId);
  const currentPeriod = periods.find((p) => p.id === selectedPeriodId);
  const currentSection = sections.find((s) => s.id === selectedSectionId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !selectedSectionId || !selectedSubjectId || !selectedTeacherId || !selectedRoomId) {
      return;
    }

    if (isEditing && initialSlot) {
      onSave({
        dayOfWeek: selectedDay,
        periodId: selectedPeriodId,
        subjectId: selectedSubjectId,
        teacherId: selectedTeacherId,
        roomId: selectedRoomId,
        isLabSession,
        isElective,
        isCoTeaching,
        notes,
        color,
        subjectColor: color,
      });
    } else {
      onSave({
        organizationId: session.organizationId,
        campusId,
        academicYearId,
        timetableVersionId: versionId,
        dayOfWeek: selectedDay,
        periodId: selectedPeriodId,
        classId: selectedClassId,
        sectionId: selectedSectionId,
        subjectId: selectedSubjectId,
        teacherId: selectedTeacherId,
        roomId: selectedRoomId,
        isLabSession,
        isElective,
        isCoTeaching,
        notes,
        color,
        subjectColor: color,
        status: 'draft',
      });
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Modify Scheduled Slot' : 'Assign Timetable Slot'}
      description="Schedule instructional lecture, lab, or tutorial period with automatic conflict validation."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6 pt-2">
        {/* Pre-flight Conflict Alerts Banner */}
        {blockingErrors.length > 0 && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-rose-900">
                Scheduling Collision Detected ({blockingErrors.length})
              </h4>
              <ul className="text-xs text-rose-700 space-y-0.5 list-disc list-inside">
                {blockingErrors.map((err, idx) => (
                  <li key={idx}>
                    <span className="font-semibold">{err.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {warnings.length > 0 && blockingErrors.length === 0 && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-amber-900">
                Institutional Policy Notice ({warnings.length})
              </h4>
              <ul className="text-xs text-amber-700 space-y-0.5 list-disc list-inside">
                {warnings.map((w, idx) => (
                  <li key={idx}>
                    <span>{w.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Section Scope & Day/Period Picker */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Class & Section */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-600" />
              Target Class & Section
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Class / Grade
                </label>
                <select
                  value={selectedClassId}
                  disabled={isEditing}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600 disabled:bg-slate-100"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Section
                </label>
                <select
                  value={selectedSectionId}
                  disabled={isEditing}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600 disabled:bg-slate-100"
                >
                  {classSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name} ({sec.enrolledCount || 0} students)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Day & Period */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-600" />
              Schedule Timing
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Day of Week
                </label>
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value as Weekday)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600 capitalize"
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Academic Period
                </label>
                <select
                  value={selectedPeriodId}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                >
                  {periods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.startTime} - {p.endTime})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Academic Details: Subject, Teacher, Room */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Subject */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                Subject Course
              </span>
              {curriculumAssignments.length > 0 && (
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                  Curriculum synced
                </span>
              )}
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
              required
            >
              <option value="">-- Select Subject --</option>
              {allSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          {/* Assigned Faculty Teacher */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-slate-500" />
              Instructor / Teacher
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
              required
            >
              <option value="">-- Select Teacher --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} ({t.employeeId})
                </option>
              ))}
            </select>
          </div>

          {/* Room / Facility */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-slate-500" />
                Physical Facility / Room
              </span>
              {currentRoom && (
                <span className="text-[10px] text-slate-500 font-semibold">
                  Cap: {currentRoom.capacity} seats
                </span>
              )}
            </label>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
              required
            >
              <option value="">-- Select Room --</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} (Room {r.roomNumber}, {r.capacity} seats, {r.roomType})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mode Toggles & Options */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isLabSession}
                onChange={(e) => setIsLabSession(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-xs font-bold text-slate-800">
                Practical / Lab Session
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isElective}
                onChange={(e) => setIsElective(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-xs font-bold text-slate-800">
                Elective Track
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isCoTeaching}
                onChange={(e) => setIsCoTeaching(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-xs font-bold text-slate-800">
                Co-Teaching / Joint Class
              </span>
            </label>
          </div>

          {/* Color tag */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Color Tag:</span>
            <div className="flex items-center gap-1.5">
              {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#64748b'].map(
                (c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      color === c ? 'scale-115 border-slate-900 shadow-xs' : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                )
              )}
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Instructional Schedule Notes (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Bring scientific calculator, Chapter 4 lab experiment..."
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-emerald-600"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            disabled={
              blockingErrors.length > 0 ||
              !selectedClassId ||
              !selectedSectionId ||
              !selectedSubjectId ||
              !selectedTeacherId ||
              !selectedRoomId
            }
          >
            {isEditing ? 'Save Changes' : 'Confirm Slot Assignment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

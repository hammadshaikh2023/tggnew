import React, { useState, useEffect } from 'react';
import {
  User,
  Calendar,
  Clock,
  Building,
  UserCheck,
  Printer,
  Download,
  AlertTriangle,
  Sliders,
  CheckCircle2,
  Sparkles,
  BookOpen,
  ArrowRightLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import {
  TimetableSlotModel,
  Weekday,
  TeacherAvailabilityProfile,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import { teacherService } from '../../services/teachers/teacherService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ReassignTeacherModal } from './ReassignTeacherModal';
import { EditTeacherAvailabilityModal } from './EditTeacherAvailabilityModal';

interface TeacherTimetableTabProps {
  campusId: string;
  academicYearId: string;
  session: UserSession | null;
  onSelectSlot?: (slot: TimetableSlotModel) => void;
}

export const TeacherTimetableTab: React.FC<TeacherTimetableTabProps> = ({
  campusId,
  academicYearId,
  session,
  onSelectSlot,
}) => {
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('tch_001');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [reassignSlot, setReassignSlot] = useState<TimetableSlotModel | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Load all teachers for this campus
  const teachersRes = teacherService.getTeachers({
    campusId: campusId || 'all',
    page: 1,
    pageSize: 100,
  });
  const allTeachers = teachersRes.teachers;

  // Filter teachers list
  const filteredTeachers = allTeachers.filter((t) => {
    const matchesDept =
      departmentFilter === 'all' || t.departmentId === departmentFilter;
    const matchesSearch =
      t.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.employeeId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.departmentName?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesSearch;
  });

  // Ensure valid selected teacher
  useEffect(() => {
    if (!filteredTeachers.some((t) => t.id === selectedTeacherId) && filteredTeachers.length > 0) {
      setSelectedTeacherId(filteredTeachers[0].id);
    }
  }, [departmentFilter, searchQuery]);

  // Selected teacher object
  const currentTeacher = allTeachers.find((t) => t.id === selectedTeacherId) || allTeachers[0];

  // Derived Matrix for selected teacher (Single source of truth!)
  const scheduleData = currentTeacher
    ? teacherTimetableService.getTeacherScheduleMatrix(
        currentTeacher.id,
        campusId,
        academicYearId
      )
    : null;

  // Workload analysis
  const workload = currentTeacher
    ? teacherTimetableService.getTeacherWorkload(currentTeacher.id, campusId, academicYearId)
    : null;

  // Availability profile
  const profile = currentTeacher
    ? teacherTimetableService.getProfileByTeacherId(currentTeacher.id, campusId, academicYearId)
    : null;

  const weekdaysList: { key: Weekday; label: string }[] = [
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
  ];

  const handlePrintSchedule = () => {
    window.print();
  };

  const handleExportJSON = () => {
    if (!currentTeacher || !scheduleData) return;
    const exportPayload = {
      teacher: {
        id: currentTeacher.id,
        name: currentTeacher.fullName,
        employeeId: currentTeacher.employeeId,
        department: currentTeacher.departmentName,
      },
      workload,
      profile,
      schedule: scheduleData.matrix,
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Timetable_${currentTeacher.fullName.replace(/\s+/g, '_')}_2026.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Faculty Selection & Filter Toolbar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" />
              Faculty Timetable & Schedule Inspector
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Derived dynamically from canonical timetable slots and academic class assignments.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportJSON}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export JSON
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintSchedule}
              leftIcon={<Printer className="w-3.5 h-3.5" />}
            >
              Print Grid
            </Button>
            {profile && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsEditProfileOpen(true)}
                leftIcon={<Sliders className="w-3.5 h-3.5" />}
              >
                Edit Availability Profile
              </Button>
            )}
          </div>
        </div>

        {/* Search & Department Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-slate-100">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search faculty by name or ID..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full pb-1 sm:pb-0">
            <button
              onClick={() => setDepartmentFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                departmentFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Departments
            </button>
            <button
              onClick={() => setDepartmentFilter('dept_stem')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                departmentFilter === 'dept_stem'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Science & STEM
            </button>
            <button
              onClick={() => setDepartmentFilter('dept_math')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                departmentFilter === 'dept_math'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Mathematics
            </button>
            <button
              onClick={() => setDepartmentFilter('dept_humanities')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                departmentFilter === 'dept_humanities'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Humanities
            </button>
            <button
              onClick={() => setDepartmentFilter('dept_arts')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                departmentFilter === 'dept_arts'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Arts & Design
            </button>
          </div>
        </div>

        {/* Teacher Chips Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {filteredTeachers.map((tch) => {
            const isSelected = tch.id === selectedTeacherId;
            const tchWorkload = teacherTimetableService.getTeacherWorkload(
              tch.id,
              campusId,
              academicYearId
            );

            return (
              <button
                key={tch.id}
                onClick={() => setSelectedTeacherId(tch.id)}
                className={`p-2 rounded-2xl border text-left transition-all shrink-0 flex items-center gap-2.5 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/80 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center font-bold text-slate-700 text-xs overflow-hidden shrink-0">
                  {tch.avatarUrl ? (
                    <img
                      src={tch.avatarUrl}
                      alt={tch.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    tch.fullName.charAt(0)
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 whitespace-nowrap">
                    {tch.fullName}
                  </div>
                  <div className="text-[10px] text-slate-500 flex items-center gap-1.5">
                    <span>{tch.departmentName?.split(' ')[0] || 'Faculty'}</span>
                    <span>•</span>
                    <span
                      className={`font-mono font-bold ${
                        tchWorkload.status === 'exceeded'
                          ? 'text-rose-600'
                          : tchWorkload.status === 'near_capacity'
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {tchWorkload.weeklyPeriodsAssigned}/{tchWorkload.maxWeeklyLimit}p
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Teacher Profile Summary & Workload Metrics Bar */}
      {currentTeacher && workload && profile && (
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 border-2 border-emerald-300 flex items-center justify-center font-black text-emerald-800 text-lg overflow-hidden shrink-0">
                {currentTeacher.avatarUrl ? (
                  <img
                    src={currentTeacher.avatarUrl}
                    alt={currentTeacher.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  currentTeacher.fullName.charAt(0)
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-black text-slate-900 tracking-tight">
                    {currentTeacher.fullName}
                  </h2>
                  <Badge variant="emerald" size="xs">
                    {currentTeacher.departmentName}
                  </Badge>
                  {profile.isPartTime && (
                    <Badge variant="amber" size="xs">
                      Part-Time ({profile.workingDays.length} Days)
                    </Badge>
                  )}
                  {workload.status === 'exceeded' && (
                    <Badge variant="rose" size="xs" className="flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Over Capacity
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {currentTeacher.designationName || 'Senior Faculty'} • Employee ID:{' '}
                  <span className="font-mono">{currentTeacher.employeeId}</span> • Contracted:{' '}
                  {profile.workingDays.map((d) => d.substring(0, 3).toUpperCase()).join(', ')}
                </p>
              </div>
            </div>

            {/* Quick Metrics Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">
                  Assigned Load
                </span>
                <span className="text-sm font-black text-slate-900">
                  {workload.weeklyPeriodsAssigned}{' '}
                  <span className="text-xs text-slate-400 font-normal">
                    / {workload.maxWeeklyLimit} prds
                  </span>
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">
                  Utilization
                </span>
                <span
                  className={`text-sm font-black ${
                    workload.utilizationPercentage > 100
                      ? 'text-rose-600'
                      : workload.utilizationPercentage >= 85
                      ? 'text-amber-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {workload.utilizationPercentage}%
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">
                  Free Prep Time
                </span>
                <span className="text-sm font-black text-emerald-700">
                  {workload.freePeriodsCount} prds/wk
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">
                  Consecutive
                </span>
                <span
                  className={`text-sm font-black ${
                    workload.consecutiveViolations.length > 0
                      ? 'text-rose-600'
                      : 'text-slate-900'
                  }`}
                >
                  {workload.consecutiveViolations.length > 0 ? (
                    <span className="flex items-center justify-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                      {workload.consecutiveViolations.length} Alert(s)
                    </span>
                  ) : (
                    'Optimal'
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Weekly Grid View */}
      {scheduleData && currentTeacher && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span className="font-black text-xs uppercase tracking-wider">
                Weekly Instructional Schedule • {currentTeacher.fullName}
              </span>
            </div>
            <span className="text-[11px] text-emerald-400 font-mono">
              {scheduleData.totalAssignedPeriods} Teaching Periods •{' '}
              {scheduleData.totalFreePeriods} Free Prep Slots
            </span>
          </div>

          <div className="p-4 overflow-x-auto">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 min-w-[760px]">
              {weekdaysList.map(({ key, label }) => {
                const dayItems = scheduleData.matrix[key] || [];
                const isWorkingDay = profile?.workingDays.includes(key);

                return (
                  <div
                    key={key}
                    className={`rounded-2xl border flex flex-col overflow-hidden ${
                      isWorkingDay
                        ? 'border-slate-200 bg-slate-50/50'
                        : 'border-slate-200 bg-slate-100 opacity-60'
                    }`}
                  >
                    {/* Day Column Header */}
                    <div className="p-3 bg-slate-800 text-white flex items-center justify-between text-xs font-bold">
                      <span>{label}</span>
                      <span className="text-[10px] text-emerald-400 font-mono">
                        {dayItems.filter((i) => i.slot).length} classes
                      </span>
                    </div>

                    <div className="p-2.5 space-y-2 flex-1 min-h-[420px]">
                      {!isWorkingDay && (
                        <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400">
                          <span className="text-xs font-bold">Non-Working Day</span>
                          <span className="text-[10px] text-slate-400 mt-1">
                            Contracted off-campus
                          </span>
                        </div>
                      )}

                      {isWorkingDay &&
                        dayItems.map((item) => {
                          // Break or Recess Period
                          if (item.isBreak) {
                            return (
                              <div
                                key={item.periodId}
                                className="py-1.5 px-2.5 bg-amber-50 border border-amber-200/80 rounded-xl text-[10px] font-bold text-amber-800 flex items-center justify-between"
                              >
                                <span>{item.breakName || 'Break / Recess'}</span>
                                <span className="font-mono text-[9px] text-amber-600">
                                  {item.startTime} - {item.endTime}
                                </span>
                              </div>
                            );
                          }

                          // Active Teaching Slot
                          if (item.slot) {
                            const slot = item.slot;
                            return (
                              <div
                                key={item.periodId}
                                className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-2 shadow-xs transition-all hover:shadow-md hover:border-emerald-300"
                              >
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-extrabold text-emerald-800 uppercase tracking-wider">
                                    P{slot.periodOrder} • {slot.startTime} - {slot.endTime}
                                  </span>
                                  {slot.isLabSession && (
                                    <span className="px-1.5 py-0.5 bg-purple-100 text-purple-800 rounded font-bold text-[9px]">
                                      Lab
                                    </span>
                                  )}
                                </div>

                                <div>
                                  <h4 className="font-black text-slate-900 text-xs leading-tight">
                                    {slot.subjectName}
                                  </h4>
                                  <p className="text-[11px] font-bold text-slate-600 mt-0.5">
                                    {slot.className} - {slot.sectionName}
                                  </p>
                                </div>

                                <div className="pt-1 border-t border-emerald-200/60 flex items-center justify-between text-[10px] text-slate-500">
                                  <span className="flex items-center gap-1 font-medium text-slate-600">
                                    <Building className="w-3 h-3 text-emerald-700" />
                                    {slot.roomName}
                                  </span>
                                  <button
                                    onClick={() => setReassignSlot(slot)}
                                    className="px-2 py-0.5 bg-white border border-emerald-300 rounded-lg text-[9px] font-bold text-emerald-800 hover:bg-emerald-100 transition-colors flex items-center gap-1"
                                    title="Reassign this slot to another teacher"
                                  >
                                    <UserCheck className="w-2.5 h-2.5" /> Reassign
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          // Free Preparation Period
                          return (
                            <div
                              key={item.periodId}
                              className={`p-2.5 rounded-2xl border text-[11px] transition-all ${
                                item.preference === 'unavailable'
                                  ? 'bg-rose-50/60 border-rose-200 text-rose-800'
                                  : item.preference === 'preferred'
                                  ? 'bg-emerald-50/30 border-emerald-200 text-emerald-800'
                                  : item.preference === 'discouraged'
                                  ? 'bg-amber-50/40 border-amber-200 text-amber-800'
                                  : 'bg-white border-dashed border-slate-300 text-slate-400'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[9px]">
                                <span className="font-bold uppercase tracking-wider text-slate-400">
                                  P{item.periodSequence} • {item.startTime}
                                </span>
                                {item.preference === 'unavailable' ? (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-200 text-rose-800 font-extrabold text-[8px] uppercase">
                                    Unavailable
                                  </span>
                                ) : item.preference === 'preferred' ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-800 font-extrabold text-[8px] uppercase">
                                    Preferred
                                  </span>
                                ) : (
                                  <span className="text-slate-400 font-mono text-[9px]">Free</span>
                                )}
                              </div>
                              <div className="mt-1 text-xs font-semibold text-slate-600">
                                {item.preference === 'unavailable'
                                  ? item.availabilityReason || 'Faculty Off Period'
                                  : 'Preparation & Planning'}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Reassign Faculty Modal */}
      {reassignSlot && (
        <ReassignTeacherModal
          slot={reassignSlot}
          session={session}
          onClose={() => setReassignSlot(null)}
          onSuccess={() => {
            setReassignSlot(null);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}

      {/* Edit Availability Profile Modal */}
      {isEditProfileOpen && profile && (
        <EditTeacherAvailabilityModal
          profile={profile}
          session={session}
          onClose={() => setIsEditProfileOpen(false)}
          onSave={() => {
            setIsEditProfileOpen(false);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
};

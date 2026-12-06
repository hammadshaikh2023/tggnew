import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Filter,
  Clock,
  MapPin,
  Users,
  AlertTriangle,
  CheckCircle2,
  CalendarCheck,
  Building2,
  Eye,
  Trash2,
  Edit2,
  Sparkles,
  ShieldAlert,
  X,
  List,
  Grid,
  Layers,
  Flag,
  Coffee,
  School,
  GraduationCap,
  CalendarDays,
} from 'lucide-react';
import {
  AcademicCalendarEvent,
  AcademicYearModel,
  CalendarEventType,
  CalendarVisibility,
  CalendarPriority,
  CreateCalendarEventPayload,
  CalendarConflictWarning,
} from '../../types/academic';
import { UserSession } from '../../types/auth';
import { academicCalendarService } from '../../services/academic/academicCalendarService';
import { academicYearService } from '../../services/academic/academicYearService';
import { SEED_CAMPUSES } from '../../db/seeds';
import { useToast } from '../ui/Toast';

interface AcademicCalendarViewProps {
  session: UserSession;
  selectedAcademicYearId?: string;
  onOpenHolidays?: () => void;
  onOpenSettings?: () => void;
}

type CalendarViewMode = 'month' | 'week' | 'agenda';

export const AcademicCalendarView: React.FC<AcademicCalendarViewProps> = ({
  session,
  selectedAcademicYearId,
  onOpenHolidays,
  onOpenSettings,
}) => {
  const academicYears = useMemo(
    () => academicYearService.getAcademicYears(session.organizationId),
    [session.organizationId]
  );

  const [activeYearId, setActiveYearId] = useState<string>(() => {
    if (selectedAcademicYearId) return selectedAcademicYearId;
    const active = academicYears.find((y) => y.status === 'active');
    return active ? active.id : academicYears[0]?.id || '';
  });

  const currentYear = useMemo(() => {
    return academicYears.find((y) => y.id === activeYearId) || academicYears[0];
  }, [academicYears, activeYearId]);

  // Calendar Navigation State
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    // If active AY exists and today is outside AY dates, default to AY start date
    const now = new Date();
    return now;
  });

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all');
  const [campusFilter, setCampusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Events from Service
  const [events, setEvents] = useState<AcademicCalendarEvent[]>(() => {
    return academicCalendarService.getEvents(session.organizationId, session.activeRole, {
      academicYearId: activeYearId,
    });
  });

  const { toast } = useToast();

  // Modals & Panels
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AcademicCalendarEvent | null>(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState<AcademicCalendarEvent | null>(null);
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState<AcademicCalendarEvent | null>(null);
  const [conflictWarnings, setConflictWarnings] = useState<CalendarConflictWarning[]>([]);

  useEffect(() => {
    if (selectedAcademicYearId && selectedAcademicYearId !== activeYearId) {
      setActiveYearId(selectedAcademicYearId);
    }
  }, [selectedAcademicYearId]);

  // Form State
  const [formData, setFormData] = useState<CreateCalendarEventPayload>({
    academicYearId: activeYearId,
    title: '',
    description: '',
    eventType: 'school_event',
    startDate: '',
    endDate: '',
    startTime: '09:00',
    endTime: '15:00',
    allDay: false,
    campusScope: 'all',
    campusId: undefined,
    visibility: 'entire_school',
    priority: 'normal',
    location: '',
    color: '#059669',
  });
  const [formError, setFormError] = useState<string | null>(null);

  const refreshEvents = (yearOverride = activeYearId) => {
    const list = academicCalendarService.getEvents(session.organizationId, session.activeRole, {
      academicYearId: yearOverride,
      campusId: campusFilter !== 'all' ? campusFilter : undefined,
      eventType: eventTypeFilter !== 'all' ? (eventTypeFilter as CalendarEventType) : undefined,
      search: searchQuery,
    });
    setEvents(list);
  };

  useEffect(() => {
    refreshEvents(activeYearId);
  }, [activeYearId, campusFilter, eventTypeFilter, searchQuery, session.organizationId, session.activeRole]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (activeYearId && e.academicYearId !== activeYearId) return false;
      if (campusFilter !== 'all' && e.campusScope !== 'all' && e.campusId !== campusFilter) return false;
      if (eventTypeFilter !== 'all' && e.eventType !== eventTypeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          e.title.toLowerCase().includes(q) ||
          (e.description && e.description.toLowerCase().includes(q)) ||
          (e.location && e.location.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [events, activeYearId, campusFilter, eventTypeFilter, searchQuery]);

  // Date Navigation Handlers
  const handlePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000));
    } else {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getTime() + 7 * 24 * 60 * 60 * 1000));
    } else {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Month Grid Calculation
  const monthDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const days: {
      date: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      isWeekend: boolean;
      events: AcademicCalendarEvent[];
    }[] = [];

    const todayStr = new Date().toISOString().split('T')[0];

    // Previous month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      const dateObj = new Date(year, month - 1, dayNum);
      const dateStr = dateObj.toISOString().split('T')[0];
      const dayOfWeek = dateObj.getDay();

      const dayEvents = filteredEvents.filter(
        (e) => e.startDate <= dateStr && e.endDate >= dateStr
      );

      days.push({
        date: dateStr,
        dayNumber: dayNum,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        events: dayEvents,
      });
    }

    // Current month days
    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(year, month, d);
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayOfWeek = dateObj.getDay();

      const dayEvents = filteredEvents.filter(
        (e) => e.startDate <= dateStr && e.endDate >= dateStr
      );

      days.push({
        date: dateStr,
        dayNumber: d,
        isCurrentMonth: true,
        isToday: dateStr === todayStr,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        events: dayEvents,
      });
    }

    // Next month padding to round up to 35 or 42 grid cells
    const remaining = (7 - (days.length % 7)) % 7;
    for (let n = 1; n <= remaining; n++) {
      const dateObj = new Date(year, month + 1, n);
      const dateStr = dateObj.toISOString().split('T')[0];
      const dayOfWeek = dateObj.getDay();

      const dayEvents = filteredEvents.filter(
        (e) => e.startDate <= dateStr && e.endDate >= dateStr
      );

      days.push({
        date: dateStr,
        dayNumber: n,
        isCurrentMonth: false,
        isToday: dateStr === todayStr,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        events: dayEvents,
      });
    }

    return days;
  }, [currentDate, filteredEvents]);

  // Week Days Calculation
  const weekDays = useMemo(() => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    startOfWeek.setDate(startOfWeek.getDate() - day); // Sunday

    const days = [];
    const todayStr = new Date().toISOString().split('T')[0];

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];

      const dayEvents = filteredEvents.filter(
        (e) => e.startDate <= dateStr && e.endDate >= dateStr
      );

      days.push({
        date: dateStr,
        dateObj: d,
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNumber: d.getDate(),
        isToday: dateStr === todayStr,
        isWeekend: i === 0 || i === 6,
        events: dayEvents,
      });
    }
    return days;
  }, [currentDate, filteredEvents]);

  // Modal Handlers
  const handleOpenCreateModal = (targetDate?: string) => {
    setEditingEvent(null);
    const defaultDate = targetDate || new Date().toISOString().split('T')[0];
    setFormData({
      academicYearId: activeYearId,
      title: '',
      description: '',
      eventType: 'school_event',
      startDate: defaultDate,
      endDate: defaultDate,
      startTime: '09:00',
      endTime: '15:00',
      allDay: false,
      campusScope: 'all',
      campusId: undefined,
      visibility: 'entire_school',
      priority: 'normal',
      location: '',
      color: academicCalendarService.getDefaultColorForType('school_event'),
    });
    setConflictWarnings([]);
    setFormError(null);
    setIsEventModalOpen(true);
  };

  const handleOpenEditModal = (event: AcademicCalendarEvent) => {
    setEditingEvent(event);
    setFormData({
      academicYearId: event.academicYearId,
      termId: event.termId,
      title: event.title,
      description: event.description || '',
      eventType: event.eventType,
      startDate: event.startDate,
      endDate: event.endDate,
      startTime: event.startTime || '09:00',
      endTime: event.endTime || '15:00',
      allDay: event.allDay,
      campusScope: event.campusScope,
      campusId: event.campusId,
      visibility: event.visibility,
      priority: event.priority,
      location: event.location || '',
      color: event.color || academicCalendarService.getDefaultColorForType(event.eventType),
    });
    setConflictWarnings([]);
    setFormError(null);
    setSelectedEventDetail(null);
    setIsEventModalOpen(true);
  };

  // Form input changes + real-time conflict checking
  const handleFormDataChange = (updated: Partial<CreateCalendarEventPayload>) => {
    const next = { ...formData, ...updated };
    if (updated.eventType) {
      next.color = academicCalendarService.getDefaultColorForType(updated.eventType);
    }
    setFormData(next);

    if (next.startDate && next.endDate && next.eventType) {
      const warnings = academicCalendarService.detectConflicts(session.organizationId, {
        academicYearId: next.academicYearId,
        startDate: next.startDate,
        endDate: next.endDate,
        eventType: next.eventType,
        campusId: next.campusId,
      });
      setConflictWarnings(warnings);
    }
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (editingEvent) {
      const res = academicCalendarService.updateEvent(
        session.organizationId,
        editingEvent.id,
        formData,
        session
      );
      if (!res.success) {
        setFormError(res.error || 'Failed to update calendar event.');
        return;
      }
    } else {
      const res = academicCalendarService.createEvent(
        session.organizationId,
        formData,
        session
      );
      if (!res.success) {
        setFormError(res.error || 'Failed to create calendar event.');
        return;
      }
    }

    setIsEventModalOpen(false);
    toast.success(
      editingEvent ? 'Event Updated' : 'Event Scheduled',
      `"${formData.title}" saved on academic calendar.`
    );
    refreshEvents(formData.academicYearId || activeYearId);
  };

  const handleDeleteEvent = (event: AcademicCalendarEvent) => {
    setConfirmDeleteEvent(event);
  };

  const handleConfirmDeleteEvent = () => {
    if (!confirmDeleteEvent) return;
    const res = academicCalendarService.deleteEvent(session.organizationId, confirmDeleteEvent.id, session);
    if (!res.success) {
      toast.error('Delete Failed', res.error || 'Failed to delete calendar event.');
    } else {
      toast.success('Event Removed', `"${confirmDeleteEvent.title}" deleted.`);
      setSelectedEventDetail(null);
      refreshEvents();
    }
    setConfirmDeleteEvent(null);
  };

  const getEventBadgeClass = (type: CalendarEventType) => {
    switch (type) {
      case 'school_day':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'public_holiday':
      case 'holiday':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'half_day':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'campus_closure':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'exam':
        return 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
      case 'parent_meeting':
        return 'bg-violet-100 text-violet-800 border-violet-300';
      case 'teacher_training':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'staff_meeting':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'sports_day':
        return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'school_event':
        return 'bg-cyan-100 text-cyan-800 border-cyan-300';
      case 'admission_day':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'result_day':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'orientation':
        return 'bg-teal-100 text-teal-800 border-teal-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const formatEventTypeLabel = (type: CalendarEventType) => {
    return type
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  return (
    <div className="space-y-6">
      {/* Top Header & View Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Left: Navigation and Date */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={handlePrev}
              className="p-1.5 rounded-md hover:bg-white text-slate-700 transition"
              title="Previous"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-1 rounded-md text-xs font-bold hover:bg-white text-slate-800 transition"
            >
              Today
            </button>
            <button
              onClick={handleNext}
              className="p-1.5 rounded-md hover:bg-white text-slate-700 transition"
              title="Next"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-xl font-bold text-slate-900 min-w-[200px]">
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
        </div>

        {/* Middle: View Mode Tabs */}
        <div className="flex items-center justify-center bg-slate-100 p-1 rounded-lg border border-slate-200 self-center">
          <button
            onClick={() => setViewMode('month')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              viewMode === 'month' ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Month
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              viewMode === 'week' ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Week
          </button>
          <button
            onClick={() => setViewMode('agenda')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition ${
              viewMode === 'agenda' ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Agenda List
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {onOpenHolidays && (
            <button
              onClick={onOpenHolidays}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-orange-50 text-orange-800 border border-orange-200 hover:bg-orange-100 transition flex items-center gap-1.5"
            >
              <Coffee className="w-3.5 h-3.5 text-orange-600" />
              Manage Holidays
            </button>
          )}

          <button
            onClick={() => handleOpenCreateModal()}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Event
          </button>
        </div>
      </div>

      {/* Filter Ribbon */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search event title or venue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Event Type Filter */}
          <select
            value={eventTypeFilter}
            onChange={(e) => setEventTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Event Types</option>
            <option value="school_day">School Day</option>
            <option value="public_holiday">Public Holiday</option>
            <option value="holiday">Holiday Break</option>
            <option value="half_day">Half Day</option>
            <option value="campus_closure">Campus Closure</option>
            <option value="exam">Examinations</option>
            <option value="parent_meeting">Parent Meeting</option>
            <option value="teacher_training">Teacher Training</option>
            <option value="staff_meeting">Staff Meeting</option>
            <option value="sports_day">Sports Gala</option>
            <option value="school_event">School Event</option>
            <option value="admission_day">Admission Open Day</option>
            <option value="result_day">Result Publication</option>
            <option value="orientation">Orientation</option>
          </select>

          {/* Campus Filter */}
          <select
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Campuses</option>
            {SEED_CAMPUSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortName}
              </option>
            ))}
          </select>

          {/* Academic Year filter */}
          <select
            value={activeYearId}
            onChange={(e) => {
              const nextYearId = e.target.value;
              setActiveYearId(nextYearId);
              refreshEvents(nextYearId);
            }}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {academicYears.map((ay) => (
              <option key={ay.id} value={ay.id}>
                {ay.name} ({ay.code})
              </option>
            ))}
          </select>
        </div>

        <div className="text-slate-500 font-medium">
          Showing <span className="font-bold text-slate-800">{filteredEvents.length}</span> events
        </div>
      </div>

      {/* MONTH VIEW */}
      {viewMode === 'month' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Day of week headers */}
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center font-bold text-xs text-slate-600">
            {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day, idx) => (
              <div
                key={day}
                className={`py-2.5 border-r last:border-r-0 border-slate-200 ${
                  idx === 0 || idx === 6 ? 'text-slate-400 bg-slate-100/50' : ''
                }`}
              >
                <span className="hidden sm:inline">{day}</span>
                <span className="sm:hidden">{day.slice(0, 3)}</span>
              </div>
            ))}
          </div>

          {/* Month Cells Grid */}
          <div className="grid grid-cols-7 auto-rows-fr border-slate-200">
            {monthDays.map((day, idx) => (
              <div
                key={day.date + idx}
                onClick={() => handleOpenCreateModal(day.date)}
                className={`min-h-[110px] p-1.5 sm:p-2 border-r border-b border-slate-200 flex flex-col transition cursor-pointer hover:bg-emerald-50/30 ${
                  !day.isCurrentMonth
                    ? 'bg-slate-50/50 text-slate-400'
                    : day.isWeekend
                    ? 'bg-slate-50/40 text-slate-600'
                    : 'bg-white text-slate-900'
                } ${day.isToday ? 'bg-emerald-50/40 ring-1 ring-emerald-500 inset-0' : ''}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center ${
                      day.isToday
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : !day.isCurrentMonth
                        ? 'text-slate-400'
                        : 'text-slate-700'
                    }`}
                  >
                    {day.dayNumber}
                  </span>

                  {day.events.length > 3 && (
                    <span className="text-[10px] text-slate-400 font-semibold">
                      +{day.events.length - 2} more
                    </span>
                  )}
                </div>

                {/* Event Chips */}
                <div className="space-y-1 overflow-y-auto max-h-[85px] no-scrollbar">
                  {day.events.slice(0, 3).map((evt) => (
                    <div
                      key={evt.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEventDetail(evt);
                      }}
                      style={{ borderLeftColor: evt.color || '#059669' }}
                      className="px-1.5 py-0.5 rounded text-[11px] font-medium truncate border-l-2 bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1 shadow-2xs cursor-pointer"
                      title={`${evt.title} (${evt.startTime || 'All day'})`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: evt.color }} />
                      <span className="truncate">{evt.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {viewMode === 'week' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center font-bold text-xs text-slate-700">
            {weekDays.map((day) => (
              <div
                key={day.date}
                className={`py-3 border-r last:border-r-0 border-slate-200 ${
                  day.isToday ? 'bg-emerald-50 text-emerald-900' : ''
                }`}
              >
                <div>{day.dayName}</div>
                <div
                  className={`text-base font-extrabold mx-auto mt-0.5 w-7 h-7 rounded-full flex items-center justify-center ${
                    day.isToday ? 'bg-emerald-600 text-white' : 'text-slate-800'
                  }`}
                >
                  {day.dayNumber}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 min-h-[450px] divide-x divide-slate-200">
            {weekDays.map((day) => (
              <div
                key={day.date}
                onClick={() => handleOpenCreateModal(day.date)}
                className={`p-2 space-y-2 cursor-pointer hover:bg-emerald-50/20 transition ${
                  day.isToday ? 'bg-emerald-50/20' : day.isWeekend ? 'bg-slate-50/40' : 'bg-white'
                }`}
              >
                {day.events.map((evt) => (
                  <div
                    key={evt.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEventDetail(evt);
                    }}
                    className="p-2 rounded-lg border bg-white shadow-2xs hover:shadow-md transition cursor-pointer space-y-1"
                    style={{ borderLeftColor: evt.color || '#059669', borderLeftWidth: '4px' }}
                  >
                    <div className="text-xs font-bold text-slate-900 line-clamp-2">{evt.title}</div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-500">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{evt.allDay ? 'All Day' : `${evt.startTime} - ${evt.endTime}`}</span>
                    </div>
                    <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-semibold border ${getEventBadgeClass(evt.eventType)}`}>
                      {formatEventTypeLabel(evt.eventType)}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AGENDA / LIST VIEW */}
      {viewMode === 'agenda' && (
        <div className="space-y-3">
          {filteredEvents.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
              <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">No Events Scheduled</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                No calendar events match the current date and filter parameters.
              </p>
              <button
                onClick={() => handleOpenCreateModal()}
                className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
              >
                Schedule New Event
              </button>
            </div>
          ) : (
            filteredEvents.map((evt) => (
              <div
                key={evt.id}
                onClick={() => setSelectedEventDetail(evt)}
                className="bg-white p-4 rounded-xl border border-slate-200 hover:border-emerald-300 hover:shadow-md transition cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  {/* Date box */}
                  <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[10px] uppercase font-bold text-slate-500">
                      {new Date(evt.startDate).toLocaleDateString('en-US', { month: 'short' })}
                    </span>
                    <span className="text-lg font-extrabold text-slate-900 leading-none">
                      {new Date(evt.startDate).getDate()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-bold text-slate-900">{evt.title}</h4>
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${getEventBadgeClass(evt.eventType)}`}>
                        {formatEventTypeLabel(evt.eventType)}
                      </span>
                      {evt.priority === 'urgent' && (
                        <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] font-bold uppercase tracking-wider">
                          Urgent
                        </span>
                      )}
                    </div>

                    {evt.description && <p className="text-xs text-slate-500 line-clamp-1">{evt.description}</p>}

                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {evt.startDate}
                          {evt.endDate !== evt.startDate ? ` \u2192 ${evt.endDate}` : ''} •{' '}
                          {evt.allDay ? 'All Day' : `${evt.startTime} - ${evt.endTime}`}
                        </span>
                      </div>

                      {evt.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{evt.location}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-1 text-slate-500">
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                        <span>Visible to: {evt.visibility.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditModal(evt);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                    title="Edit Event"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteEvent(evt);
                    }}
                    className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition"
                    title="Delete Event"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* EVENT DETAIL DRAWER / MODAL */}
      {selectedEventDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-lg text-white flex items-center justify-center font-bold"
                  style={{ backgroundColor: selectedEventDetail.color || '#059669' }}
                >
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{selectedEventDetail.title}</h3>
                  <span className={`inline-block px-2 py-0.2 rounded text-[10px] font-semibold border ${getEventBadgeClass(selectedEventDetail.eventType)}`}>
                    {formatEventTypeLabel(selectedEventDetail.eventType)}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedEventDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              {selectedEventDetail.description && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-700">
                  {selectedEventDetail.description}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-[11px] text-slate-500 font-medium">Dates & Times</div>
                  <div className="font-semibold text-slate-900">
                    {selectedEventDetail.startDate}
                    {selectedEventDetail.endDate !== selectedEventDetail.startDate ? ` \u2192 ${selectedEventDetail.endDate}` : ''}
                  </div>
                  <div className="text-slate-500">
                    {selectedEventDetail.allDay ? 'All Day Event' : `${selectedEventDetail.startTime} - ${selectedEventDetail.endTime}`}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg border border-slate-200">
                  <div className="text-[11px] text-slate-500 font-medium">Campus & Scope</div>
                  <div className="font-semibold text-slate-900">
                    {selectedEventDetail.campusScope === 'all' ? 'All Campuses (Enterprise)' : selectedEventDetail.campusName || 'Specific Campus'}
                  </div>
                  <div className="text-slate-500">Target: {selectedEventDetail.visibility.replace('_', ' ')}</div>
                </div>
              </div>

              {selectedEventDetail.location && (
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>Venue: <strong>{selectedEventDetail.location}</strong></span>
                </div>
              )}

              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                Created by {selectedEventDetail.createdByName || 'Administrator'} • ID: {selectedEventDetail.id}
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => handleDeleteEvent(selectedEventDetail)}
                className="px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition"
              >
                Delete Event
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenEditModal(selectedEventDetail)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition"
                >
                  Edit Details
                </button>
                <button
                  onClick={() => setSelectedEventDetail(null)}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT EVENT MODAL */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-lg text-white flex items-center justify-center font-bold"
                  style={{ backgroundColor: formData.color || '#059669' }}
                >
                  <CalendarIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {editingEvent ? 'Edit Calendar Event' : 'Add Calendar Event'}
                  </h3>
                  <p className="text-xs text-slate-500">Configure academic dates, times, and visibility permissions.</p>
                </div>
              </div>
              <button
                onClick={() => setIsEventModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Conflict Warnings Engine Alert */}
              {conflictWarnings.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    Conflict Detection Warning
                  </div>
                  {conflictWarnings.map((w, idx) => (
                    <div key={idx} className="text-xs text-amber-800 flex items-start gap-1.5">
                      <span>•</span>
                      <span>{w.message}</span>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Event Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Term 1 Comprehensive Examinations"
                  value={formData.title}
                  onChange={(e) => handleFormDataChange({ title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Event Type</label>
                  <select
                    value={formData.eventType}
                    onChange={(e) => handleFormDataChange({ eventType: e.target.value as CalendarEventType })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="school_event">School Event</option>
                    <option value="school_day">Regular School Day</option>
                    <option value="public_holiday">Public Holiday</option>
                    <option value="holiday">Holiday Recess</option>
                    <option value="half_day">Half Day</option>
                    <option value="campus_closure">Campus Closure</option>
                    <option value="exam">Examination Block</option>
                    <option value="parent_meeting">Parent-Teacher Meeting</option>
                    <option value="teacher_training">Teacher Training / In-Service</option>
                    <option value="staff_meeting">Staff Meeting</option>
                    <option value="sports_day">Sports Day</option>
                    <option value="admission_day">Admissions Open House</option>
                    <option value="result_day">Result Publication Day</option>
                    <option value="orientation">Orientation</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Visibility Audience</label>
                  <select
                    value={formData.visibility}
                    onChange={(e) => handleFormDataChange({ visibility: e.target.value as CalendarVisibility })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="entire_school">Entire School (Public)</option>
                    <option value="campus">Campus Level</option>
                    <option value="parents">Parents & Guardians</option>
                    <option value="teachers">Teachers Only</option>
                    <option value="students">Students Only</option>
                    <option value="staff_only">Staff & Administrators Only</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => handleFormDataChange({ startDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={(e) => handleFormDataChange({ endDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* All Day Toggle & Time Inputs */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={formData.allDay}
                    onChange={(e) => handleFormDataChange({ allDay: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  All Day Event
                </label>

                {!formData.allDay && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">Start Time</label>
                      <input
                        type="time"
                        value={formData.startTime}
                        onChange={(e) => handleFormDataChange({ startTime: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-0.5">End Time</label>
                      <input
                        type="time"
                        value={formData.endTime}
                        onChange={(e) => handleFormDataChange({ endTime: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Scope</label>
                  <select
                    value={formData.campusScope}
                    onChange={(e) =>
                      handleFormDataChange({
                        campusScope: e.target.value as 'all' | 'specific',
                        campusId: e.target.value === 'all' ? undefined : SEED_CAMPUSES[0].id,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="all">All Campuses</option>
                    <option value="specific">Specific Campus</option>
                  </select>
                </div>

                {formData.campusScope === 'specific' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Target Campus</label>
                    <select
                      value={formData.campusId}
                      onChange={(e) => handleFormDataChange({ campusId: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      {SEED_CAMPUSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => handleFormDataChange({ priority: e.target.value as CalendarPriority })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="low">Low Priority</option>
                      <option value="normal">Normal</option>
                      <option value="high">High Priority</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Location / Venue</label>
                <input
                  type="text"
                  placeholder="e.g. Main Auditorium or Sports Ground"
                  value={formData.location}
                  onChange={(e) => handleFormDataChange({ location: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description & Notes</label>
                <textarea
                  rows={2}
                  placeholder="Detailed schedule notes, attire, or instructions..."
                  value={formData.description}
                  onChange={(e) => handleFormDataChange({ description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition shadow-xs"
                >
                  {editingEvent ? 'Save Changes' : 'Schedule Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-APP DELETE EVENT CONFIRMATION MODAL */}
      {confirmDeleteEvent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">Delete Calendar Event</h3>
                <p className="text-xs text-slate-600">
                  Remove <strong className="text-slate-900">&quot;{confirmDeleteEvent.title}&quot;</strong> from the institutional calendar?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmDeleteEvent(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteEvent}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

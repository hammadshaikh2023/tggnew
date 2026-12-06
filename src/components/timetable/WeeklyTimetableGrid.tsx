import React from 'react';
import {
  Plus,
  Edit2,
  Move,
  Copy,
  Trash2,
  AlertTriangle,
  Coffee,
  Clock,
  Building,
  User,
  Sparkles,
} from 'lucide-react';
import {
  TimetableSlotModel,
  TimetablePeriod,
  TimetableBreak,
  TimetableWorkingDay,
  Weekday,
  TimetableConflictRecord,
} from '../../types/timetable';
import { Badge } from '../ui/Badge';

interface WeeklyTimetableGridProps {
  workingDays: TimetableWorkingDay[];
  periods: TimetablePeriod[];
  breaks: TimetableBreak[];
  slots: TimetableSlotModel[];
  conflicts: TimetableConflictRecord[];
  onAddSlot: (day: Weekday, periodId: string) => void;
  onEditSlot: (slot: TimetableSlotModel) => void;
  onMoveSlot: (slot: TimetableSlotModel) => void;
  onDuplicateSlot: (slot: TimetableSlotModel) => void;
  onDeleteSlot: (slotId: string) => void;
  readonly?: boolean;
}

export const WeeklyTimetableGrid: React.FC<WeeklyTimetableGridProps> = ({
  workingDays,
  periods,
  breaks,
  slots,
  conflicts,
  onAddSlot,
  onEditSlot,
  onMoveSlot,
  onDuplicateSlot,
  onDeleteSlot,
  readonly = false,
}) => {
  // Filter only active working days, ordered Mon -> Fri/Sat
  const activeDays = workingDays
    .filter((d) => d.isWorkingDay)
    .sort((a, b) => a.dayNumber - b.dayNumber);

  // Combine teaching periods & breaks into an integrated ordered schedule timeline
  type TimelineRow =
    | { type: 'period'; data: TimetablePeriod; startTime: string; sequence: number }
    | { type: 'break'; data: TimetableBreak; startTime: string; sequence: number };

  const timelineRows: TimelineRow[] = [
    ...periods
      .filter((p) => p.status === 'active')
      .map((p) => ({
        type: 'period' as const,
        data: p,
        startTime: p.startTime,
        sequence: p.sequence,
      })),
    ...breaks
      .filter((b) => b.status === 'active')
      .map((b) => ({
        type: 'break' as const,
        data: b,
        startTime: b.startTime,
        sequence: b.sequence,
      })),
  ].sort((a, b) => {
    if (a.startTime === b.startTime) return a.sequence - b.sequence;
    return a.startTime.localeCompare(b.startTime);
  });

  // Helper to find conflicts associated with a slot
  const getSlotConflicts = (slotId: string) => {
    return conflicts.filter((c) => c.slotId === slotId && c.status === 'unresolved');
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[850px]">
          {/* Header Days */}
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-black text-slate-700 tracking-wider">
              <th className="p-3.5 w-32 border-r border-slate-200 text-center uppercase">
                <div className="flex items-center justify-center gap-1.5 text-slate-500">
                  <Clock className="w-4 h-4" />
                  <span>Period</span>
                </div>
              </th>
              {activeDays.map((day) => {
                const dayKey = day.dayOfWeek.toLowerCase() as Weekday;
                const daySlots = slots.filter(
                  (s) => s.dayOfWeek.toLowerCase() === dayKey
                );
                return (
                  <th
                    key={day.id}
                    className="p-3.5 text-center border-r border-slate-200 last:border-r-0 min-w-[150px]"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="capitalize text-slate-900 font-extrabold text-sm">
                        {day.dayName}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-700">
                        {daySlots.length}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Body Timeline Rows */}
          <tbody className="divide-y divide-slate-200">
            {timelineRows.map((row, rowIdx) => {
              if (row.type === 'break') {
                const brk = row.data;
                return (
                  <tr key={`break-${brk.id}`} className="bg-amber-50/40 border-y border-amber-200/60">
                    <td className="p-3 border-r border-slate-200 text-center bg-amber-100/40">
                      <div className="text-xs font-bold text-amber-900 flex items-center justify-center gap-1">
                        <Coffee className="w-3.5 h-3.5 text-amber-700" />
                        <span>{brk.name}</span>
                      </div>
                      <div className="text-[11px] font-semibold text-amber-700 mt-0.5">
                        {brk.startTime} - {brk.endTime}
                      </div>
                    </td>
                    <td
                      colSpan={activeDays.length}
                      className="p-3 text-center text-xs font-bold text-amber-800 tracking-wider uppercase bg-amber-50/30"
                    >
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs">
                        <Coffee className="w-3.5 h-3.5" />
                        {brk.name} ({brk.startTime} – {brk.endTime})
                      </span>
                    </td>
                  </tr>
                );
              }

              // Normal teaching period
              const period = row.data;
              return (
                <tr key={`period-${period.id}`} className="hover:bg-slate-50/30 transition-colors">
                  {/* Period Time Column */}
                  <td className="p-3 border-r border-slate-200 text-center bg-slate-50/60">
                    <div className="text-xs font-extrabold text-slate-900">
                      {period.name}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                      {period.startTime} - {period.endTime}
                    </div>
                    <div className="mt-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200/80 text-slate-600">
                        {period.durationMinutes || 45}m
                      </span>
                    </div>
                  </td>

                  {/* Days Cells */}
                  {activeDays.map((day) => {
                    const dayKey = day.dayOfWeek.toLowerCase() as Weekday;
                    const slot = slots.find(
                      (s) =>
                        s.dayOfWeek.toLowerCase() === dayKey && s.periodId === period.id
                    );
                    const slotConflicts = slot ? getSlotConflicts(slot.id) : [];
                    const hasError = slotConflicts.some((c) => c.severity === 'error');
                    const hasWarning = slotConflicts.some((c) => c.severity === 'warning');

                    return (
                      <td
                        key={`${day.id}-${period.id}`}
                        className="p-2 border-r border-slate-200 last:border-r-0 align-top h-28 relative group transition-all"
                      >
                        {slot ? (
                          // Scheduled Slot Card
                          <div
                            className={`h-full rounded-2xl p-2.5 border shadow-2xs transition-all relative flex flex-col justify-between ${
                              hasError
                                ? 'bg-rose-50/90 border-rose-300 ring-2 ring-rose-400'
                                : hasWarning
                                ? 'bg-amber-50/90 border-amber-300'
                                : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
                            }`}
                            style={{
                              borderLeftWidth: '5px',
                              borderLeftColor: hasError
                                ? '#e11d48'
                                : slot.subjectColor || slot.color || '#3b82f6',
                            }}
                          >
                            <div>
                              {/* Subject Header + Flags */}
                              <div className="flex items-start justify-between gap-1">
                                <span className="text-xs font-black text-slate-900 line-clamp-1">
                                  {slot.subjectName}
                                </span>

                                {hasError ? (
                                  <span
                                    title={slotConflicts.map((c) => c.message).join('\n')}
                                    className="p-0.5 rounded text-rose-600 animate-pulse shrink-0"
                                  >
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                  </span>
                                ) : slot.isLabSession ? (
                                  <span className="px-1 py-0.2 rounded text-[9px] font-black uppercase bg-indigo-100 text-indigo-700 shrink-0">
                                    Lab
                                  </span>
                                ) : null}
                              </div>

                              {/* Teacher Info */}
                              <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mt-1 truncate">
                                <User className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{slot.teacherName}</span>
                              </div>

                              {/* Room & Facility */}
                              <div className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 mt-0.5">
                                <Building className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{slot.roomName}</span>
                              </div>
                            </div>

                            {/* Hover Quick Actions Toolbar */}
                            {!readonly && (
                              <div className="mt-2 pt-1 border-t border-slate-100 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => onEditSlot(slot)}
                                  className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  title="Edit slot details"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onMoveSlot(slot)}
                                  className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  title="Reschedule / Move slot"
                                >
                                  <Move className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDuplicateSlot(slot)}
                                  className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  title="Duplicate to another period"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteSlot(slot.id)}
                                  className="p-1 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                                  title="Remove slot"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          // Empty Cell Click-to-Assign
                          !readonly && (
                            <button
                              type="button"
                              onClick={() => onAddSlot(dayKey, period.id)}
                              className="w-full h-full rounded-2xl border-2 border-dashed border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-emerald-700 transition-all cursor-pointer group/btn"
                            >
                              <Plus className="w-4 h-4 group-hover/btn:scale-120 transition-transform" />
                              <span className="text-[10px] font-bold opacity-0 group-hover/btn:opacity-100 transition-opacity">
                                Assign
                              </span>
                            </button>
                          )
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

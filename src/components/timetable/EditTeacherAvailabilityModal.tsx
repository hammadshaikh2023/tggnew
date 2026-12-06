import React, { useState } from 'react';
import { X, ShieldCheck, Clock, Calendar, Check, AlertCircle, Save } from 'lucide-react';
import {
  TeacherAvailabilityProfile,
  Weekday,
  TeacherAvailabilityPreference,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import { timetableService } from '../../services/timetable/timetableService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface EditTeacherAvailabilityModalProps {
  profile: TeacherAvailabilityProfile;
  session: UserSession | null;
  onClose: () => void;
  onSave: (updatedProfile: TeacherAvailabilityProfile) => void;
}

export const EditTeacherAvailabilityModal: React.FC<EditTeacherAvailabilityModalProps> = ({
  profile,
  session,
  onClose,
  onSave,
}) => {
  const [maxWeekly, setMaxWeekly] = useState<number>(profile.maxWeeklyPeriods || 24);
  const [maxDaily, setMaxDaily] = useState<number>(profile.maxDailyPeriods || 5);
  const [maxConsecutive, setMaxConsecutive] = useState<number>(profile.maxConsecutivePeriods || 3);
  const [minFree, setMinFree] = useState<number>(profile.minFreePeriodsPerWeek || 5);
  const [workingDays, setWorkingDays] = useState<Weekday[]>(
    profile.workingDays || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
  );
  const [isPartTime, setIsPartTime] = useState<boolean>(profile.isPartTime || false);
  const [notes, setNotes] = useState<string>(profile.notes || '');

  // Slot-level preferences
  const [slots, setSlots] = useState(profile.slots ? [...profile.slots] : []);

  const periods = timetableService
    .getPeriods(profile.organizationId, profile.campusId, profile.academicYearId)
    .filter((p) => p.type === 'teaching')
    .sort((a, b) => a.sequence - b.sequence);

  const weekdaysList: { key: Weekday; label: string }[] = [
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
  ];

  const toggleWorkingDay = (day: Weekday) => {
    if (workingDays.includes(day)) {
      if (workingDays.length <= 1) return; // Must have at least 1 day
      setWorkingDays(workingDays.filter((d) => d !== day));
    } else {
      setWorkingDays([...workingDays, day]);
    }
  };

  const getSlotPreference = (day: Weekday, periodId: string): TeacherAvailabilityPreference => {
    const found = slots.find(
      (s) => s.dayOfWeek.toLowerCase() === day.toLowerCase() && s.periodId === periodId
    );
    return found ? found.preference : 'available';
  };

  const cycleSlotPreference = (day: Weekday, periodId: string, periodName: string, seq: number) => {
    const current = getSlotPreference(day, periodId);
    let next: TeacherAvailabilityPreference = 'available';
    if (current === 'available') next = 'preferred';
    else if (current === 'preferred') next = 'discouraged';
    else if (current === 'discouraged') next = 'unavailable';
    else if (current === 'unavailable') next = 'available';

    const index = slots.findIndex(
      (s) => s.dayOfWeek.toLowerCase() === day.toLowerCase() && s.periodId === periodId
    );

    const updatedSlots = [...slots];
    if (next === 'available') {
      if (index >= 0) updatedSlots.splice(index, 1);
    } else {
      const newSlot = {
        dayOfWeek: day,
        periodId,
        periodName,
        periodSequence: seq,
        preference: next,
        reason: next === 'unavailable' ? 'Administrative profile restriction' : undefined,
      };
      if (index >= 0) {
        updatedSlots[index] = newSlot;
      } else {
        updatedSlots.push(newSlot);
      }
    }
    setSlots(updatedSlots);
  };

  const handleSave = () => {
    if (!session) return;
    const updated: TeacherAvailabilityProfile = {
      ...profile,
      maxWeeklyPeriods: maxWeekly,
      maxDailyPeriods: maxDaily,
      maxConsecutivePeriods: maxConsecutive,
      minFreePeriodsPerWeek: minFree,
      workingDays,
      isPartTime,
      notes,
      slots,
      updatedAt: new Date().toISOString(),
    };

    const saved = teacherTimetableService.saveProfile(updated, session);
    onSave(saved);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm tracking-tight text-white">
                Faculty Availability Profile & Workload Caps
              </h3>
              <p className="text-[11px] text-slate-400">
                {profile.teacherName} ({profile.teacherCode || 'Faculty'})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
          {/* Workload Limits Grid */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              Instructional Workload Boundaries
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 block">
                  Max Weekly Periods
                </label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={maxWeekly}
                  onChange={(e) => setMaxWeekly(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 block">
                  Max Daily Periods
                </label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={maxDaily}
                  onChange={(e) => setMaxDaily(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 block">
                  Max Consecutive Periods
                </label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={maxConsecutive}
                  onChange={(e) => setMaxConsecutive(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 block">
                  Min Free Prep Periods
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={minFree}
                  onChange={(e) => setMinFree(Number(e.target.value))}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Contracted Working Days */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                Contracted Instructional Days
              </h4>
              <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={isPartTime}
                  onChange={(e) => setIsPartTime(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Part-Time Contract Status
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {weekdaysList.map(({ key, label }) => {
                const isActive = workingDays.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleWorkingDay(key)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                    }`}
                  >
                    {isActive && <Check className="w-3.5 h-3.5" />}
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Period Availability Matrix */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                Period Preference & Restriction Grid
              </h4>
              <span className="text-[10px] text-slate-500">
                Click any cell to cycle: Available ➔ Preferred ➔ Discouraged ➔ Unavailable
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-center border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-extrabold text-slate-500 uppercase">
                    <th className="py-1.5 px-2 text-left">Period</th>
                    {weekdaysList.map((w) => (
                      <th key={w.key} className="py-1.5 px-2">
                        {w.label.substring(0, 3)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {periods.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-100/60">
                      <td className="py-2 px-2 text-left font-bold text-slate-800 whitespace-nowrap">
                        {p.name.split(' ')[0]} <span className="text-[10px] text-slate-400">({p.startTime})</span>
                      </td>
                      {weekdaysList.map((w) => {
                        const isWorkingDay = workingDays.includes(w.key);
                        if (!isWorkingDay) {
                          return (
                            <td key={w.key} className="p-1">
                              <div className="py-1.5 px-1 bg-slate-200/80 rounded-lg text-[9px] text-slate-400 font-bold">
                                Off
                              </div>
                            </td>
                          );
                        }

                        const pref = getSlotPreference(w.key, p.id);
                        let badgeClass = 'bg-white text-slate-600 border-slate-200';
                        let label = 'Available';

                        if (pref === 'preferred') {
                          badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
                          label = 'Preferred';
                        } else if (pref === 'discouraged') {
                          badgeClass = 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
                          label = 'Discouraged';
                        } else if (pref === 'unavailable') {
                          badgeClass = 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
                          label = 'Unavailable';
                        }

                        return (
                          <td key={w.key} className="p-1">
                            <button
                              type="button"
                              onClick={() => cycleSlotPreference(w.key, p.id, p.name, p.sequence)}
                              className={`w-full py-1.5 px-1 border rounded-lg text-[10px] transition-all hover:scale-105 active:scale-95 ${badgeClass}`}
                            >
                              {label}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-4 text-[10px] text-slate-500 pt-1">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-white border border-slate-300" /> Available
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-emerald-200 border border-emerald-400" /> Preferred
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-amber-200 border border-amber-400" /> Discouraged
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-rose-200 border border-rose-400" /> Unavailable
              </span>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              Institutional Notes / Special Accommodation
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g. Department Chair commitments, research fellowship, approved health accommodation..."
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save Availability Profile
          </Button>
        </div>
      </div>
    </div>
  );
};

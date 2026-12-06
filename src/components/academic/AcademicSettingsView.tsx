import React, { useState } from 'react';
import {
  Settings,
  Clock,
  Calendar,
  ShieldCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  Building2,
  Lock,
} from 'lucide-react';
import { AcademicCalendarSettings, Weekday } from '../../types/academic';
import { UserSession } from '../../types/auth';
import { academicCalendarService } from '../../services/academic/academicCalendarService';
import { useToast } from '../ui/Toast';

interface AcademicSettingsViewProps {
  session: UserSession;
}

const DAYS_OF_WEEK: { id: Weekday; name: string }[] = [
  { id: 'monday', name: 'Monday' },
  { id: 'tuesday', name: 'Tuesday' },
  { id: 'wednesday', name: 'Wednesday' },
  { id: 'thursday', name: 'Thursday' },
  { id: 'friday', name: 'Friday' },
  { id: 'saturday', name: 'Saturday' },
  { id: 'sunday', name: 'Sunday' },
];

export const AcademicSettingsView: React.FC<AcademicSettingsViewProps> = ({ session }) => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<AcademicCalendarSettings>(() =>
    academicCalendarService.getSettings(session.organizationId)
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleToggleDay = (dayId: Weekday) => {
    const isWorking = settings.workingDays.includes(dayId);
    let newWorking: Weekday[];
    let newWeekend: Weekday[];

    if (isWorking) {
      newWorking = settings.workingDays.filter((d) => d !== dayId);
      newWeekend = settings.weekendDays.includes(dayId)
        ? settings.weekendDays
        : [...settings.weekendDays, dayId];
    } else {
      newWorking = [...settings.workingDays, dayId];
      newWeekend = settings.weekendDays.filter((d) => d !== dayId);
    }

    setSettings({
      ...settings,
      workingDays: newWorking,
      weekendDays: newWeekend,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = academicCalendarService.updateSettings(session.organizationId, settings, session);
    if (res.success && res.data) {
      setSettings(res.data);
      setSavedSuccess(true);
      toast.success('Operational Settings Saved', 'Working days and academic calendar policies updated.');
      setTimeout(() => setSavedSuccess(false), 3000);
    } else {
      toast.error('Save Failed', 'Could not persist academic calendar settings.');
    }
  };

  return (
    <div className="w-full max-w-6xl space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Academic & Calendar Operational Settings</h3>
              <p className="text-xs text-slate-500">
                Institutional policies governing academic timetables, working days, and historical data locking.
              </p>
            </div>
          </div>

          {savedSuccess && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Settings Saved
            </div>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Working Days Config */}
          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-800">
              Institutional Working Days & Weekends
            </label>
            <p className="text-xs text-slate-500">
              Select standard instructional days. Non-selected days will be designated as weekend recesses on timetables and calendars.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 pt-1">
              {DAYS_OF_WEEK.map((d) => {
                const isWorking = settings.workingDays.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleToggleDay(d.id)}
                    className={`p-3 rounded-xl border text-center transition ${
                      isWorking
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs font-bold'
                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 font-medium'
                    }`}
                  >
                    <div className="text-xs">{d.name}</div>
                    <div className="text-[10px] uppercase tracking-wider opacity-80 mt-0.5">
                      {isWorking ? 'Working' : 'Weekend'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Schedule Hours */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
            {/* Standard Daily Timings */}
            <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Clock className="w-4 h-4 text-emerald-600" />
                Standard School Day Timings
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={settings.defaultSchoolStartTime}
                    onChange={(e) => setSettings({ ...settings, defaultSchoolStartTime: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Dismissal Time</label>
                  <input
                    type="time"
                    value={settings.defaultSchoolEndTime}
                    onChange={(e) => setSettings({ ...settings, defaultSchoolEndTime: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Half Day Timings */}
            <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Clock className="w-4 h-4 text-amber-600" />
                Half Day / Early Dismissal Timings
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Start Time (Inherited)</label>
                  <input
                    type="time"
                    value={settings.defaultSchoolStartTime}
                    onChange={(e) => setSettings({ ...settings, defaultSchoolStartTime: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Early Dismissal Time</label>
                  <input
                    type="time"
                    value={settings.halfDayDefaultEndTime}
                    onChange={(e) => setSettings({ ...settings, halfDayDefaultEndTime: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Academic Governance Policies */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Academic Governance & Conflict Policies
            </h4>

            <div className="space-y-2">
              {/* Auto Lock Closed AY */}
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={settings.autoLockClosedAcademicYears}
                  onChange={(e) => setSettings({ ...settings, autoLockClosedAcademicYears: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Strict Historical Data Lock on Closed Academic Sessions
                  </div>
                  <div className="text-xs text-slate-500">
                    When an academic year is marked as Closed or Archived, terms, enrollments, and calendar events are locked against modification by normal staff.
                  </div>
                </div>
              </label>

              {/* Warn On Holiday Clash */}
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={settings.holidayConflictWarning}
                  onChange={(e) => setSettings({ ...settings, holidayConflictWarning: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Real-time Holiday Conflict Detection
                  </div>
                  <div className="text-xs text-slate-500">
                    Proactively warn coordinators if exams, events, or school days are scheduled during holiday recesses.
                  </div>
                </div>
              </label>

              {/* Campus Closure Warning */}
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={settings.campusClosureWarning}
                  onChange={(e) => setSettings({ ...settings, campusClosureWarning: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Campus Closure Collision Guard
                  </div>
                  <div className="text-xs text-slate-500">
                    Warn administrators before scheduling academic activities on dates marked as full campus closures.
                  </div>
                </div>
              </label>

              {/* Allow Overlapping Terms */}
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                <input
                  type="checkbox"
                  checked={settings.allowOverlappingTerms}
                  onChange={(e) => setSettings({ ...settings, allowOverlappingTerms: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Allow Overlapping Academic Terms
                  </div>
                  <div className="text-xs text-slate-500">
                    Allow parallel term schedules for specialized modular cohorts (default is strict non-overlapping periods).
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition shadow-xs flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save Operational Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

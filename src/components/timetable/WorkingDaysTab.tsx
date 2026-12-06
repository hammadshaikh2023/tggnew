import React, { useState } from 'react';
import { Calendar, Clock, CheckCircle2, Save, RotateCcw, AlertCircle } from 'lucide-react';
import { TimetableWorkingDay, DayOfWeek, WorkingDayStatus } from '../../types/timetable';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface WorkingDaysTabProps {
  workingDays: TimetableWorkingDay[];
  onSaveDays: (updatedDays: TimetableWorkingDay[]) => void;
  campusName?: string;
}

export const WorkingDaysTab: React.FC<WorkingDaysTabProps> = ({
  workingDays,
  onSaveDays,
  campusName = 'Main Campus',
}) => {
  const [days, setDays] = useState<TimetableWorkingDay[]>(workingDays);
  const [hasChanges, setHasChanges] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync if prop updates
  React.useEffect(() => {
    setDays(workingDays);
  }, [workingDays]);

  const handleToggleEnable = (id: string) => {
    setDays((prev) =>
      prev.map((d) => {
        if (d.id === id) {
          const nextEnabled = !d.enabled;
          return {
            ...d,
            enabled: nextEnabled,
            status: nextEnabled ? 'working' : 'non_working',
          };
        }
        return d;
      })
    );
    setHasChanges(true);
    setSaveSuccess(false);
  };

  const handleStatusChange = (id: string, status: WorkingDayStatus) => {
    setDays((prev) =>
      prev.map((d) => {
        if (d.id === id) {
          return {
            ...d,
            status,
            enabled: status === 'working' || status === 'half_day' || status === 'custom',
          };
        }
        return d;
      })
    );
    setHasChanges(true);
    setSaveSuccess(false);
  };

  const handleFieldChange = (id: string, field: keyof TimetableWorkingDay, value: any) => {
    setDays((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
    );
    setHasChanges(true);
    setSaveSuccess(false);
  };

  const handleSave = () => {
    onSaveDays(days);
    setHasChanges(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleReset = () => {
    setDays(workingDays);
    setHasChanges(false);
  };

  const activeCount = days.filter((d) => d.enabled && d.status !== 'non_working').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" />
            Working Days & Instructional Operating Hours
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure active school days, bell schedule bounds, and daily period quotas for {campusName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasChanges && (
            <Button variant="outline" size="sm" onClick={handleReset} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
              Reset
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            disabled={!hasChanges}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save Day Configurations
          </Button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Working days and operational schedule successfully saved to local system and audit log.</span>
        </div>
      )}

      {/* Overview Stat Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl">
          <span className="text-xs font-semibold text-emerald-800">Active Instructional Days</span>
          <div className="text-xl font-black text-emerald-950 mt-1">{activeCount} of 7 Days</div>
          <p className="text-[11px] text-emerald-700 mt-0.5">Mandated academic operations</p>
        </div>

        <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-2xl">
          <span className="text-xs font-semibold text-blue-800">Standard School Hours</span>
          <div className="text-xl font-black text-blue-950 mt-1">08:00 – 15:00</div>
          <p className="text-[11px] text-blue-700 mt-0.5">7.0 Total Operational Hours / day</p>
        </div>

        <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-2xl">
          <span className="text-xs font-semibold text-purple-800">Academic Calendar Sync</span>
          <div className="text-xl font-black text-purple-950 mt-1">Phase 7A Connected</div>
          <p className="text-[11px] text-purple-700 mt-0.5">Overrides apply on public holidays & breaks</p>
        </div>
      </div>

      {/* Days Configuration Cards */}
      <div className="space-y-3">
        {days.map((day) => {
          const isWorking = day.enabled && day.status !== 'non_working';
          return (
            <div
              key={day.id}
              className={`p-5 rounded-2xl border transition-all ${
                isWorking
                  ? 'bg-white border-slate-200 shadow-xs'
                  : 'bg-slate-50 border-slate-200/80 opacity-75'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left: Day Title & Switch */}
                <div className="flex items-center gap-3 min-w-[200px]">
                  <input
                    type="checkbox"
                    checked={day.enabled}
                    onChange={() => handleToggleEnable(day.id)}
                    className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 cursor-pointer"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      {day.dayName}
                      {day.status === 'half_day' && (
                        <Badge variant="amber" size="xs">
                          Half Day
                        </Badge>
                      )}
                      {day.status === 'non_working' && (
                        <Badge variant="slate" size="xs">
                          Off / Weekend
                        </Badge>
                      )}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isWorking ? 'Instructional Schedule Enabled' : 'No Academic Classes Scheduled'}
                    </p>
                  </div>
                </div>

                {/* Middle: Controls */}
                {isWorking && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">Status Type</label>
                      <select
                        value={day.status}
                        onChange={(e) => handleStatusChange(day.id, e.target.value as WorkingDayStatus)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:outline-emerald-600"
                      >
                        <option value="working">Full Working Day</option>
                        <option value="half_day">Half Day (Early Dismissal)</option>
                        <option value="optional">Optional / Study Day</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">Start Time</label>
                      <input
                        type="time"
                        value={day.startTime || '08:00'}
                        onChange={(e) => handleFieldChange(day.id, 'startTime', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold focus:outline-emerald-600"
                      >
                      </input>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">End Time</label>
                      <input
                        type="time"
                        value={day.endTime || '15:00'}
                        onChange={(e) => handleFieldChange(day.id, 'endTime', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold focus:outline-emerald-600"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">Periods Quota</label>
                      <input
                        type="number"
                        min="1"
                        max="12"
                        value={day.expectedPeriodsCount || 8}
                        onChange={(e) =>
                          handleFieldChange(day.id, 'expectedPeriodsCount', Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold focus:outline-emerald-600"
                      />
                    </div>
                  </div>
                )}

                {/* Right: Notes / Assembly */}
                {isWorking && (
                  <div className="w-full lg:w-48">
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Special Notes</label>
                    <input
                      type="text"
                      value={day.notes || ''}
                      onChange={(e) => handleFieldChange(day.id, 'notes', e.target.value)}
                      placeholder="e.g. Morning Assembly at 08:00"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:outline-emerald-600"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

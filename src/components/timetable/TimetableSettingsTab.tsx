import React, { useState } from 'react';
import { Settings, Save, CheckCircle2, Sliders, Bell, Users, Building, ShieldCheck } from 'lucide-react';
import { TimetableSettingsModel, SchedulingMode } from '../../types/timetable';
import { Button } from '../ui/Button';

interface TimetableSettingsTabProps {
  settings: TimetableSettingsModel;
  onSaveSettings: (updated: Partial<TimetableSettingsModel>) => void;
  campusName?: string;
}

export const TimetableSettingsTab: React.FC<TimetableSettingsTabProps> = ({
  settings,
  onSaveSettings,
  campusName = 'Main Campus',
}) => {
  const [formData, setFormData] = useState<TimetableSettingsModel>(settings);
  const [saveSuccess, setSaveSuccess] = useState(false);

  React.useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleChange = (field: keyof TimetableSettingsModel, val: any) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
    setSaveSuccess(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-600" />
            Timetable Engine & Campus Policy Parameters
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Global scheduling duration thresholds, conflict enforcement modes, and teacher workload constraints for {campusName}.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleSubmit}
          leftIcon={<Save className="w-4 h-4" />}
        >
          Save Settings
        </Button>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Timetable configuration parameters updated and audit entry recorded.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Timing and Duration Parameters */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
            <Sliders className="w-4 h-4 text-emerald-600" />
            Operational Hours & Period Limits
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Default School Start Time</label>
              <input
                type="time"
                value={formData.defaultSchoolStartTime}
                onChange={(e) => handleChange('defaultSchoolStartTime', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Default School End Time</label>
              <input
                type="time"
                value={formData.defaultSchoolEndTime}
                onChange={(e) => handleChange('defaultSchoolEndTime', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Scheduling Engine Mode</label>
              <select
                value={formData.schedulingMode}
                onChange={(e) => handleChange('schedulingMode', e.target.value as SchedulingMode)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="standard">Standard Daily Periods</option>
                <option value="block">Block Scheduling (Long Labs)</option>
                <option value="modular">Modular / Flexible Timing</option>
                <option value="rotating">Rotating A/B Day Schedule</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Default Period Duration (Mins)
              </label>
              <input
                type="number"
                min="20"
                max="120"
                value={formData.defaultPeriodDurationMinutes}
                onChange={(e) => handleChange('defaultPeriodDurationMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Minimum Period Duration (Mins)
              </label>
              <input
                type="number"
                min="15"
                max="60"
                value={formData.minimumPeriodDurationMinutes}
                onChange={(e) => handleChange('minimumPeriodDurationMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Maximum Period Duration (Mins)
              </label>
              <input
                type="number"
                min="45"
                max="180"
                value={formData.maximumPeriodDurationMinutes}
                onChange={(e) => handleChange('maximumPeriodDurationMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>
          </div>
        </div>

        {/* Workload & Policy Limits */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
            <Users className="w-4 h-4 text-blue-600" />
            Teacher Workload & Faculty Limits
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Max Consecutive Teaching Periods
              </label>
              <input
                type="number"
                min="1"
                max="8"
                value={formData.maxConsecutiveTeachingPeriods}
                onChange={(e) => handleChange('maxConsecutiveTeachingPeriods', Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Warns if a teacher is assigned more than this number of sequential classes without a free slot.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Max Daily Teaching Periods Per Teacher
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={formData.maxDailyTeachingPeriodsPerTeacher}
                onChange={(e) => handleChange('maxDailyTeachingPeriodsPerTeacher', Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Institutional maximum teaching workload per faculty member in a single day.
              </p>
            </div>
          </div>
        </div>

        {/* Collision Checking Toggles */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            Automatic Integrity & Conflict Checking Toggles
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.enableTeacherConflictChecking}
                onChange={(e) => handleChange('enableTeacherConflictChecking', e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Teacher Double Booking Checking</span>
                <span className="text-[11px] text-slate-500">Prevent assigning one teacher to 2 classes at the same time.</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.enableSectionConflictChecking}
                onChange={(e) => handleChange('enableSectionConflictChecking', e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Class / Section Collision Checking</span>
                <span className="text-[11px] text-slate-500">Prevent scheduling conflicting periods for the same student cohort.</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.enableRoomConflictChecking}
                onChange={(e) => handleChange('enableRoomConflictChecking', e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Room Double Booking Checking</span>
                <span className="text-[11px] text-slate-500">Ensure physical classrooms and labs are not booked simultaneously.</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.enableCapacityChecking}
                onChange={(e) => handleChange('enableCapacityChecking', e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Room Seating Capacity Check</span>
                <span className="text-[11px] text-slate-500">Flag error if student section count exceeds room seats.</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isRoomUsageRequired}
                onChange={(e) => handleChange('isRoomUsageRequired', e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Require Room for All Teaching Slots</span>
                <span className="text-[11px] text-slate-500">Mandate assigning a physical classroom or lab to every period.</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.bellChimeEnabled}
                onChange={(e) => handleChange('bellChimeEnabled', e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Automated Bell Chime Indicator</span>
                <span className="text-[11px] text-slate-500">Enable visual timer chime at period transition marks.</span>
              </div>
            </label>
          </div>
        </div>
      </form>
    </div>
  );
};

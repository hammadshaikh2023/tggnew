import React, { useState, useMemo } from 'react';
import {
  Settings,
  Save,
  CheckCircle,
  AlertCircle,
  Clock,
  ShieldCheck,
  Bell,
  Eye,
  Calendar,
  Lock,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { AttendanceSettings } from '../../types/attendance';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { attendanceSettingsService } from '../../services/attendance/attendanceSettingsService';

interface AttendanceSettingsTabProps {
  session: UserSession | null;
}

export const AttendanceSettingsTab: React.FC<AttendanceSettingsTabProps> = ({ session }) => {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );

  const initialSettings = useMemo(() => {
    return attendanceSettingsService.getSettings(selectedCampusId);
  }, [selectedCampusId]);

  const [formState, setFormState] = useState<AttendanceSettings>(initialSettings);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Sync state when campus changes
  React.useEffect(() => {
    setFormState(attendanceSettingsService.getSettings(selectedCampusId));
    setFeedback(null);
  }, [selectedCampusId]);

  const handleWorkingDayToggle = (dayIso: number) => {
    setFormState((prev) => {
      const exists = prev.schoolWorkingDays.includes(dayIso);
      const nextDays = exists
        ? prev.schoolWorkingDays.filter((d) => d !== dayIso)
        : [...prev.schoolWorkingDays, dayIso].sort();
      return { ...prev, schoolWorkingDays: nextDays };
    });
  };

  const handleSave = () => {
    try {
      setIsSaving(true);
      attendanceSettingsService.updateSettings(formState, selectedCampusId, session);
      setFeedback({
        type: 'success',
        message: 'Institutional attendance calculation policies saved and applied across campus.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to update attendance settings.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const daysOfWeek = [
    { iso: 1, label: 'Monday' },
    { iso: 2, label: 'Tuesday' },
    { iso: 3, label: 'Wednesday' },
    { iso: 4, label: 'Thursday' },
    { iso: 5, label: 'Friday' },
    { iso: 6, label: 'Saturday' },
    { iso: 7, label: 'Sunday' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Attendance Policies & Thresholds</h3>
          <p className="text-xs text-slate-500">
            Configure institutional calculation formulas, auto-lock policies, notifications, and portal visibility.
          </p>
        </div>

        <div className="w-56">
          <Select
            value={selectedCampusId}
            onChange={(e) => setSelectedCampusId(e.target.value)}
            options={[
              { value: 'campus_tgg_main', label: 'Main Campus (Rules)' },
              { value: 'campus_tgg_junior', label: 'Junior School Campus' },
            ]}
            disabled={Boolean(session?.campusId && session.activeRole !== 'super_admin')}
          />
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-sm flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Settings Form Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Working Schedule & Timings */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span>School Working Days & Timings</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Instructional Working Days
            </label>
            <div className="flex flex-wrap gap-2">
              {daysOfWeek.map((day) => {
                const isSelected = formState.schoolWorkingDays.includes(day.iso);
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => handleWorkingDayToggle(day.iso)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tardy / Late Threshold
              </label>
              <input
                type="time"
                value={formState.lateThresholdTime}
                onChange={(e) => setFormState({ ...formState, lateThresholdTime: e.target.value })}
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">Arrival after this time is marked Late</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Half-Day Threshold
              </label>
              <input
                type="time"
                value={formState.halfDayThresholdTime}
                onChange={(e) => setFormState({ ...formState, halfDayThresholdTime: e.target.value })}
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">Departure before this counts as Half Day</p>
            </div>
          </div>
        </div>

        {/* Card 2: Calculation & Percentage Formulas */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Attendance Rate Calculation Formulas</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Excused Absence Behavior
            </label>
            <Select
              value={formState.excusedStatusBehavior}
              onChange={(e) => setFormState({ ...formState, excusedStatusBehavior: e.target.value as any })}
              options={[
                { value: 'counts_as_present', label: 'Counts as Present (Full credit)' },
                { value: 'excluded_from_denominator', label: 'Excluded from Denominator (Pro-rated)' },
                { value: 'marked_as_absence', label: 'Counts as Absence in Rate' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minimum Required Rate (%)
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={formState.minimumAttendanceThresholdPercentage}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    minimumAttendanceThresholdPercentage: parseInt(e.target.value, 10) || 75,
                  })
                }
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">Threshold for good academic standing</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Late Penalty Multiplier
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="1"
                value={formState.latePenaltyWeight}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    latePenaltyWeight: parseFloat(e.target.value) || 1,
                  })
                }
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">1.0 = full credit, 0.5 = half credit</p>
            </div>
          </div>
        </div>

        {/* Card 3: Locking & Security Policies */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
            <Lock className="w-4 h-4 text-emerald-600" />
            <span>Locking & Modification Limits</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Auto-Lock Interval (Hours)
              </label>
              <input
                type="number"
                min={0}
                max={168}
                value={formState.autoLockAfterHours}
                onChange={(e) =>
                  setFormState({ ...formState, autoLockAfterHours: parseInt(e.target.value, 10) || 24 })
                }
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">Hours after submission before auto-lock</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Past Date Marking Limit (Days)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={formState.allowPastDateMarkingDays}
                onChange={(e) =>
                  setFormState({ ...formState, allowPastDateMarkingDays: parseInt(e.target.value, 10) || 7 })
                }
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">Days in past teachers can mark</p>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.correctionApprovalRequired}
                onChange={(e) => setFormState({ ...formState, correctionApprovalRequired: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Require Admin Approval for Attendance Corrections</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.allowFutureDateMarking}
                onChange={(e) => setFormState({ ...formState, allowFutureDateMarking: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Allow Future Date Advance Marking</span>
            </label>
          </div>
        </div>

        {/* Card 4: Portal Visibility & Notification Alerts */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
            <Bell className="w-4 h-4 text-emerald-600" />
            <span>Alerts & Stakeholder Visibility</span>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.parentVisibility}
                onChange={(e) => setFormState({ ...formState, parentVisibility: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Show Real-Time Attendance in Parent Portal</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.studentVisibility}
                onChange={(e) => setFormState({ ...formState, studentVisibility: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Show Attendance Summary in Student Portal</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.sendNotificationOnAbsence}
                onChange={(e) => setFormState({ ...formState, sendNotificationOnAbsence: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Dispatch Automated SMS/Push on Unexcused Absence</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formState.sendNotificationOnLate}
                onChange={(e) => setFormState({ ...formState, sendNotificationOnLate: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Dispatch Notification Alert on Late Arrival / Tardy</span>
            </label>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end pt-2">
        <Button
          variant="primary"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 px-6 bg-emerald-700 hover:bg-emerald-800"
        >
          <Save className="w-4 h-4" /> Save Policy Changes
        </Button>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Layers,
  Plus,
  Building2,
  Users,
  CheckCircle2,
  AlertCircle,
  Moon,
  Sun,
  ShieldCheck,
} from 'lucide-react';
import { WorkShift, WorkSchedule } from '../../../types/workforceOperations';
import { Department } from '../../../types/teacher';
import { Employee } from '../../../types/employee';
import { UserSession } from '../../../types/auth';
import { workScheduleService } from '../../../services/hr/workScheduleService';
import { employeeService } from '../../../services/hr/employeeService';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface SchedulesShiftsTabProps {
  session: UserSession | null;
}

export const SchedulesShiftsTab: React.FC<SchedulesShiftsTabProps> = ({ session }) => {
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Modals
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  // Shift Form
  const [shiftCode, setShiftCode] = useState('');
  const [shiftName, setShiftName] = useState('');
  const [shiftStartTime, setShiftStartTime] = useState('08:00');
  const [shiftEndTime, setShiftEndTime] = useState('16:00');
  const [shiftGraceMinutes, setShiftGraceMinutes] = useState(15);
  const [shiftBreakMinutes, setShiftBreakMinutes] = useState(60);
  const [shiftIsOvernight, setShiftIsOvernight] = useState(false);
  const [shiftOvertimeEligible, setShiftOvertimeEligible] = useState(true);

  // Schedule Form
  const [schedName, setSchedName] = useState('');
  const [schedShiftId, setSchedShiftId] = useState('');
  const [schedScope, setSchedScope] = useState<'ORGANIZATION' | 'CAMPUS' | 'DEPARTMENT' | 'EMPLOYEE'>('DEPARTMENT');
  const [schedDeptId, setSchedDeptId] = useState('');
  const [schedEmpId, setSchedEmpId] = useState('');
  const [schedDays, setSchedDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const loadData = () => {
    setShifts(workScheduleService.getShifts());
    setSchedules(workScheduleService.getSchedules());
    setDepartments(employeeService.getDepartments());
    const emps = employeeService.getAllEmployees();
    setEmployees(emps);
    if (!schedShiftId && shifts.length > 0) {
      setSchedShiftId(shifts[0].id);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateShift = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      workScheduleService.createShift(
        {
          organizationId: session?.organizationId || 'org_the_great_garden',
          name: shiftName,
          code: shiftCode || `SHIFT-${Date.now().toString().slice(-4)}`,
          startTime: shiftStartTime,
          endTime: shiftEndTime,
          gracePeriodMinutes: Number(shiftGraceMinutes),
          halfDayThresholdMinutes: 240,
          expectedDailyMinutes: 480,
          minimumFullDayMinutes: 360,
          breakDurationMinutes: Number(shiftBreakMinutes),
          isOvernight: shiftIsOvernight,
          overtimeEligible: shiftOvertimeEligible,
          applicableCategories: ['TEACHING', 'ADMINISTRATIVE', 'SUPPORT', 'OPERATIONS_MAINTENANCE'],
          status: 'ACTIVE',
        },
        session
      );
      setIsShiftModalOpen(false);
      setShiftName('');
      setShiftCode('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to create work shift');
    }
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const shift = shifts.find((s) => s.id === schedShiftId) || shifts[0];
    const dept = departments.find((d) => d.id === schedDeptId);
    const emp = employees.find((e) => e.id === schedEmpId);

    try {
      workScheduleService.createSchedule(
        {
          organizationId: session?.organizationId || 'org_the_great_garden',
          campusId: session?.campusId || 'campus_tgg_main',
          name: schedName || `${shift.name} Schedule`,
          shiftId: shift.id,
          shiftName: shift.name,
          workingDays: schedDays,
          effectiveFrom: '2026-08-01',
          scope: schedScope,
          departmentId: schedScope === 'DEPARTMENT' ? schedDeptId : undefined,
          departmentName: schedScope === 'DEPARTMENT' ? dept?.name : undefined,
          employeeId: schedScope === 'EMPLOYEE' ? schedEmpId : undefined,
          employeeName: schedScope === 'EMPLOYEE' ? emp?.fullName : undefined,
          status: 'ACTIVE',
        },
        session
      );
      setIsScheduleModalOpen(false);
      setSchedName('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to create work schedule assignment');
    }
  };

  const toggleDay = (day: number) => {
    setSchedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-6">
      {/* Shifts Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Work Shifts Configuration</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Standard, split, and overnight shifts with grace periods, break deductions, and overtime eligibility.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsShiftModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Work Shift
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shifts.map((shift) => (
            <Card key={shift.id} className="p-4 border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                  {shift.code}
                </span>
                <div className="flex items-center gap-1.5">
                  {shift.isOvernight && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                      <Moon className="w-3 h-3" /> Overnight
                    </span>
                  )}
                  <Badge variant="emerald" size="xs">
                    {shift.status}
                  </Badge>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900">{shift.name}</h4>
                <div className="flex items-center gap-1.5 font-mono text-xs text-slate-700 font-semibold mt-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {shift.startTime} - {shift.endTime}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Grace Window</span>
                  <span className="font-semibold text-slate-800">{shift.gracePeriodMinutes} mins</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Break Deduct</span>
                  <span className="font-semibold text-slate-800">{shift.breakDurationMinutes} mins</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Overtime</span>
                  <span className="font-semibold text-slate-800">
                    {shift.overtimeEligible ? 'Eligible' : 'Exempt'}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Schedules Section */}
      <div className="space-y-3 pt-4 border-t border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Assigned Work Schedules</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Hierarchical schedule rules: Employee specific override &gt; Department schedule &gt; Campus &gt; Organization default.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsScheduleModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Assign Schedule
          </Button>
        </div>

        <Card className="overflow-hidden border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Schedule Name</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Target Entity</th>
                  <th className="py-3 px-4">Assigned Shift</th>
                  <th className="py-3 px-4">Working Days</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedules.map((sched) => (
                  <tr key={sched.id} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {sched.name}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[10px] uppercase font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                        {sched.scope}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {sched.scope === 'ORGANIZATION' && 'Entire Institution'}
                      {sched.scope === 'CAMPUS' && 'Campus Scope'}
                      {sched.scope === 'DEPARTMENT' && (sched.departmentName || 'Department')}
                      {sched.scope === 'EMPLOYEE' && (sched.employeeName || 'Specific Staff')}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {sched.shiftName}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        {dayNames.map((dName, idx) => {
                          const isWorking = sched.workingDays.includes(idx);
                          return (
                            <span
                              key={dName}
                              className={`text-[9px] font-bold px-1 py-0.5 rounded ${
                                isWorking
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'text-slate-300'
                              }`}
                            >
                              {dName}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="emerald" size="xs">
                        {sched.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Create Shift Modal */}
      {isShiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-slate-900">
              Create New Work Shift
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Define operational hours, grace tolerance, and break rules.
            </p>

            <form onSubmit={handleCreateShift} className="space-y-4 mt-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shift Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Science Lab Staff"
                    value={shiftName}
                    onChange={(e) => setShiftName(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shift Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SHIFT-LAB-01"
                    value={shiftCode}
                    onChange={(e) => setShiftCode(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={shiftStartTime}
                    onChange={(e) => setShiftStartTime(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={shiftEndTime}
                    onChange={(e) => setShiftEndTime(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Grace Window (Mins)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={shiftGraceMinutes}
                    onChange={(e) => setShiftGraceMinutes(Number(e.target.value))}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Break Duration (Mins)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="180"
                    value={shiftBreakMinutes}
                    onChange={(e) => setShiftBreakMinutes(Number(e.target.value))}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shiftIsOvernight}
                    onChange={(e) => setShiftIsOvernight(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Crosses Midnight (Overnight)
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shiftOvertimeEligible}
                    onChange={(e) => setShiftOvertimeEligible(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Overtime Tracking
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsShiftModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Shift
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Schedule Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-base font-bold text-slate-900">
              Assign Work Schedule
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bind shifts and working days to organizational entities.
            </p>

            <form onSubmit={handleCreateSchedule} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Schedule Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Science Dept Standard Week"
                  value={schedName}
                  onChange={(e) => setSchedName(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Shift
                </label>
                <select
                  value={schedShiftId}
                  onChange={(e) => setSchedShiftId(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.startTime} - {s.endTime})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assignment Scope
                </label>
                <select
                  value={schedScope}
                  onChange={(e) => setSchedScope(e.target.value as any)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="DEPARTMENT">Department Level</option>
                  <option value="CAMPUS">Campus Wide</option>
                  <option value="ORGANIZATION">Organization Default</option>
                  <option value="EMPLOYEE">Specific Individual</option>
                </select>
              </div>

              {schedScope === 'DEPARTMENT' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Department
                  </label>
                  <select
                    value={schedDeptId}
                    onChange={(e) => setSchedDeptId(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {schedScope === 'EMPLOYEE' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Employee
                  </label>
                  <select
                    value={schedEmpId}
                    onChange={(e) => setSchedEmpId(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Select Employee</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName} ({emp.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Scheduled Working Days
                </label>
                <div className="flex items-center gap-1.5">
                  {dayNames.map((dName, idx) => {
                    const isSelected = schedDays.includes(idx);
                    return (
                      <button
                        type="button"
                        key={dName}
                        onClick={() => toggleDay(idx)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {dName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsScheduleModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Apply Schedule
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building,
  Users,
  Search,
  Filter,
  Eye,
  Calendar,
} from 'lucide-react';
import {
  TeacherWorkloadAnalysis,
  Weekday,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface TeacherWorkloadTabProps {
  campusId: string;
  academicYearId: string;
  session: UserSession | null;
  onInspectTeacher?: (teacherId: string) => void;
}

export const TeacherWorkloadTab: React.FC<TeacherWorkloadTabProps> = ({
  campusId,
  academicYearId,
  session,
  onInspectTeacher,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');

  const summary = teacherTimetableService.getWorkloadSummary(campusId, academicYearId);
  const workloads = teacherTimetableService.getAllTeachersWorkload(campusId, academicYearId);

  const filteredWorkloads = workloads.filter((w) => {
    const matchesSearch =
      w.teacherName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.teacherCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.departmentName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || w.status === statusFilter;
    const matchesDept = departmentFilter === 'all' || w.departmentId === departmentFilter;
    return matchesSearch && matchesStatus && matchesDept;
  });

  const weekdaysList: Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          Faculty Workload & Instructional Capacity Dashboard
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time workload balance tracking, consecutive period limits, preparation intervals, and departmental quotas.
        </p>

        {/* Global Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mt-4">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Total Faculty
            </span>
            <span className="text-lg font-black text-slate-900">{summary.totalTeachers}</span>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Assigned Periods
            </span>
            <span className="text-lg font-black text-emerald-700">
              {summary.totalWeeklyTeachingPeriods}
            </span>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Avg per Teacher
            </span>
            <span className="text-lg font-black text-slate-900">
              {summary.averagePeriodsPerTeacher} <span className="text-xs text-slate-400 font-normal">p/wk</span>
            </span>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Optimal Load
            </span>
            <span className="text-lg font-black text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {summary.optimalWorkloadCount}
            </span>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Near Capacity
            </span>
            <span className="text-lg font-black text-amber-600">
              {summary.nearCapacityCount}
            </span>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Capacity Exceeded
            </span>
            <span className="text-lg font-black text-rose-600 flex items-center gap-1">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              {summary.exceededWorkloadCount}
            </span>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Consecutive Alerts
            </span>
            <span className="text-lg font-black text-slate-800">
              {summary.consecutiveViolationsTotal}
            </span>
          </div>
        </div>
      </div>

      {/* Department Summaries Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {summary.departmentSummaries.map((dept) => (
          <div
            key={dept.departmentId}
            className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-slate-900 uppercase tracking-tight">
                {dept.departmentName}
              </span>
              <Badge variant="emerald" size="xs">
                {dept.teacherCount} Faculty
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Total Periods</span>
                <span className="font-bold text-slate-900">{dept.totalPeriodsAssigned} prds</span>
              </div>
              <div className="p-2 bg-slate-50 rounded-xl">
                <span className="text-[10px] text-slate-400 block">Avg Load</span>
                <span className="font-bold text-emerald-700">{dept.averagePeriods} prds/tch</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Highest Load:</span>
              <span className="font-bold text-slate-800">
                {dept.highestLoadTeacher} ({dept.highestLoadPeriods}p)
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Faculty Workload Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <span className="font-black text-xs uppercase tracking-wider">
              Faculty Workload Distribution Roster
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-bold text-white focus:outline-emerald-500"
            >
              <option value="all">All Load Statuses</option>
              <option value="optimal">Optimal</option>
              <option value="near_capacity">Near Capacity</option>
              <option value="exceeded">Exceeded Capacity</option>
              <option value="under_allocated">Under-Allocated</option>
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search faculty..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-emerald-500 placeholder-slate-400"
              />
            </div>
          </div>
        </div>

        <div className="p-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                <th className="py-2.5 px-3">Faculty Member</th>
                <th className="py-2.5 px-3">Weekly Assigned</th>
                <th className="py-2.5 px-3">Utilization</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Daily Load Distribution</th>
                <th className="py-2.5 px-3">Consecutive Limit</th>
                <th className="py-2.5 px-3">Prep Time</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredWorkloads.map((w) => (
                <tr key={w.teacherId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900">{w.teacherName}</div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-1.5">
                      <span>{w.departmentName}</span>
                      <span>•</span>
                      <span className="font-mono">{w.teacherCode}</span>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <span className="font-bold text-slate-900">
                      {w.weeklyPeriodsAssigned}{' '}
                      <span className="text-slate-400 font-normal">/ {w.maxWeeklyLimit} prds</span>
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    <div className="w-24 space-y-1">
                      <div className="flex justify-between text-[10px] font-mono font-bold">
                        <span>{w.utilizationPercentage}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            w.utilizationPercentage > 100
                              ? 'bg-rose-600'
                              : w.utilizationPercentage >= 85
                              ? 'bg-amber-500'
                              : 'bg-emerald-600'
                          }`}
                          style={{ width: `${Math.min(100, w.utilizationPercentage)}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    {w.status === 'optimal' && (
                      <Badge variant="emerald" size="xs">
                        Optimal
                      </Badge>
                    )}
                    {w.status === 'near_capacity' && (
                      <Badge variant="amber" size="xs">
                        Near Capacity
                      </Badge>
                    )}
                    {w.status === 'exceeded' && (
                      <Badge variant="rose" size="xs">
                        Exceeded
                      </Badge>
                    )}
                    {w.status === 'under_allocated' && (
                      <Badge variant="slate" size="xs">
                        Under-Allocated
                      </Badge>
                    )}
                  </td>

                  {/* Daily Load Distribution Chips */}
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1">
                      {weekdaysList.map((d) => {
                        const load = w.dailyLoads[d] || 0;
                        const isOverDaily = load > w.maxDailyLimit;
                        return (
                          <div
                            key={d}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              isOverDaily
                                ? 'bg-rose-100 text-rose-800 font-extrabold'
                                : load > 0
                                ? 'bg-slate-100 text-slate-700'
                                : 'bg-slate-50 text-slate-400'
                            }`}
                            title={`${d.toUpperCase()}: ${load} periods scheduled`}
                          >
                            {d.substring(0, 1).toUpperCase()}:{load}
                          </div>
                        );
                      })}
                    </div>
                  </td>

                  {/* Consecutive Violations */}
                  <td className="py-3 px-3">
                    {w.consecutiveViolations.length > 0 ? (
                      <Badge variant="rose" size="xs" className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        {w.consecutiveViolations[0].periodCount} in row ({w.consecutiveViolations[0].dayOfWeek.substring(0, 3)})
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-emerald-700 font-medium">✓ Safe</span>
                    )}
                  </td>

                  {/* Free Prep Periods */}
                  <td className="py-3 px-3 font-bold text-slate-700">
                    {w.freePeriodsCount} prds/wk
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-3 text-right">
                    {onInspectTeacher && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => onInspectTeacher(w.teacherId)}
                        leftIcon={<Eye className="w-3 h-3" />}
                      >
                        Inspect
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

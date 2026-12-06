import React, { useMemo } from 'react';
import {
  Briefcase,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Users,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  FileText,
  Calendar,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherLeaveService } from '../../../services/teachers/teacherLeaveService';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';

interface LeaveDashboardTabProps {
  session: UserSession | null;
  selectedCampus: string;
  onNavigateTab: (tabId: string) => void;
  onOpenApplyModal: () => void;
}

export const LeaveDashboardTab: React.FC<LeaveDashboardTabProps> = ({
  session,
  selectedCampus,
  onNavigateTab,
  onOpenApplyModal,
}) => {
  const requests = useMemo(
    () => teacherLeaveService.getRequests({ campusId: selectedCampus }),
    [selectedCampus]
  );

  const pendingRequests = useMemo(
    () => requests.filter((r) => ['Submitted', 'Under Review'].includes(r.status)),
    [requests]
  );

  const substituteAlerts = useMemo(
    () => teacherLeaveService.getSubstituteAlerts(selectedCampus, 'Unassigned'),
    [selectedCampus]
  );

  const deptCoverages = useMemo(
    () => teacherLeaveService.getDepartmentCoverage(selectedCampus),
    [selectedCampus]
  );

  const activeLeavesCount = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return requests.filter((r) => r.status === 'Approved' && r.startDate <= today && r.endDate >= today).length;
  }, [requests]);

  const kpis = [
    {
      title: 'Pending Approvals',
      value: pendingRequests.length,
      subtext: pendingRequests.length > 0 ? 'Requires administrative review' : 'All reviews clear',
      icon: Clock,
      color: pendingRequests.length > 0 ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-slate-50 text-slate-700 border-slate-200',
    },
    {
      title: 'Faculty on Leave Today',
      value: activeLeavesCount,
      subtext: 'Scheduled authorized absence',
      icon: Briefcase,
      color: 'bg-blue-50 text-blue-700 border-blue-100',
    },
    {
      title: 'Unassigned Substitutes',
      value: substituteAlerts.length,
      subtext: substituteAlerts.length > 0 ? 'Timetable periods impacted' : 'All classes staffed',
      icon: ShieldAlert,
      color: substituteAlerts.length > 0 ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-50 text-slate-700 border-slate-200',
    },
    {
      title: 'Total Requests (Year)',
      value: requests.length,
      subtext: `${requests.filter((r) => r.status === 'Approved').length} Approved`,
      icon: FileText,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner Action */}
      <div className="bg-gradient-to-r from-teal-800 to-slate-900 text-white rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
            Faculty Quotas & Leave Operations
          </span>
          <h2 className="text-xl font-bold mt-1">Teacher Leave Management & Staffing Coverage</h2>
          <p className="text-teal-100 text-xs mt-1 max-w-2xl">
            Configure institutional faculty leave policies, review time-off applications, audit quota balances, and allocate substitute coverage for timetable integrity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenApplyModal}
            leftIcon={<Briefcase className="w-4 h-4" />}
          >
            Apply for Faculty Leave
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="bg-teal-950/40 border-teal-400/50 text-white hover:bg-teal-700/60"
            onClick={() => onNavigateTab('coverage')}
          >
            Substitute Coverage
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className={`p-4 rounded-2xl border ${kpi.color} shadow-xs flex flex-col justify-between transition-all hover:scale-[1.01]`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold opacity-80 uppercase tracking-wider line-clamp-1">{kpi.title}</span>
                <Icon className="w-4 h-4 opacity-70" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black">{kpi.value}</span>
                <p className="text-[10px] opacity-75 font-semibold mt-0.5">{kpi.subtext}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2 Columns: Department Coverage & Pending Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Department Staffing Coverage */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Academic Department Staffing Capacity</h3>
              <p className="text-slate-500 text-xs">Available active faculty capacity accounting for approved leaves.</p>
            </div>
            <Badge variant="teal" size="sm">
              <TrendingUp className="w-3.5 h-3.5 mr-1 inline" /> Real-time Capacity
            </Badge>
          </div>

          <div className="divide-y divide-slate-100">
            {deptCoverages.map((dept) => (
              <div key={dept.departmentId} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{dept.departmentName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({dept.totalTeachers} Faculty)</span>
                    {dept.criticalCoverageAlert && (
                      <Badge variant="rose" size="sm">
                        <AlertTriangle className="w-3 h-3 mr-1 inline" /> Low Coverage
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    <strong className="text-emerald-700 font-semibold">{dept.availableTeachers} Available</strong> • {dept.teachersOnLeave} on Leave
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-36 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        dept.coveragePercentage >= 90
                          ? 'bg-emerald-500'
                          : dept.coveragePercentage >= 75
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${dept.coveragePercentage}%` }}
                    />
                  </div>
                  <span className="font-mono font-bold text-slate-700 w-10 text-right">{dept.coveragePercentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col: Pending Leave Approvals */}
        <div className="space-y-5">
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h4 className="font-bold text-xs text-slate-900">Pending Review ({pendingRequests.length})</h4>
              </div>
              {pendingRequests.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('requests')}
                  className="text-teal-700 font-bold text-[11px] hover:underline flex items-center gap-0.5"
                >
                  Review All <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            {pendingRequests.length === 0 ? (
              <p className="text-slate-400 text-xs py-6 text-center">No pending faculty leave applications.</p>
            ) : (
              <div className="space-y-2.5">
                {pendingRequests.slice(0, 3).map((req) => (
                  <div key={req.id} className="p-3 bg-amber-50/60 border border-amber-200 rounded-2xl text-xs space-y-1.5">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-bold text-slate-900">{req.teacherName}</span>
                        <p className="text-[10px] text-slate-500">{req.departmentName}</p>
                      </div>
                      <Badge variant="amber" size="sm">{req.leaveTypeName}</Badge>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <span>{req.startDate} to {req.endDate}</span> • <strong>{req.totalDays} Working Day{req.totalDays > 1 ? 's' : ''}</strong>
                    </div>
                    <p className="text-[11px] text-slate-600 italic">"{req.reason}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

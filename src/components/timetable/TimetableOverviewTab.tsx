import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Building,
  ShieldAlert,
  Sparkles,
  ArrowRight,
  Layers,
  FileSpreadsheet,
  CheckCircle,
} from 'lucide-react';
import {
  TimetableReadinessScore,
  TimetableMetrics,
  BellScheduleItem,
  TimetableVersionModel,
} from '../../types/timetable';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { BellScheduleVisualizer } from './BellScheduleVisualizer';

interface TimetableOverviewTabProps {
  readiness: TimetableReadinessScore;
  metrics: TimetableMetrics;
  bellSchedule: BellScheduleItem[];
  activeVersion?: TimetableVersionModel;
  onNavigateTab: (tabKey: string) => void;
  onRunAudit: () => void;
  schoolStartTime: string;
  schoolEndTime: string;
}

export const TimetableOverviewTab: React.FC<TimetableOverviewTabProps> = ({
  readiness,
  metrics,
  bellSchedule,
  activeVersion,
  onNavigateTab,
  onRunAudit,
  schoolStartTime,
  schoolEndTime,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Readiness Score Card */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-6 rounded-3xl shadow-xl border border-slate-700/50">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Timetable Engine Phase 10A
              </span>
              {activeVersion && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {activeVersion.name} (v{activeVersion.versionNumber})
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Institutional Scheduling Readiness
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Master timetable parameters, bell sequences, room capacities, and collision prevention rules must be fully synchronized before initiating automated teacher allocations and slot assignments.
            </p>
          </div>

          {/* Score Meter Radial / Ring Box */}
          <div className="flex items-center gap-5 bg-white/10 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-white/10 shrink-0 w-full lg:w-auto justify-between lg:justify-start">
            <div className="text-center">
              <div className="text-4xl sm:text-5xl font-black text-emerald-400">
                {readiness.overallScore}%
              </div>
              <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">
                Foundation Score
              </div>
            </div>

            <div className="h-12 w-px bg-white/20" />

            <div className="space-y-1.5 text-left">
              <div className="flex items-center gap-1.5">
                {readiness.isReadyForAssignments ? (
                  <Badge variant="emerald" size="sm" className="font-bold flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Ready for Allocations
                  </Badge>
                ) : (
                  <Badge variant="amber" size="sm" className="font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Setup Required
                  </Badge>
                )}
              </div>
              <p className="text-[11px] text-slate-300">
                {readiness.unresolvedErrorsCount === 0
                  ? 'Zero blocking conflicts detected'
                  : `${readiness.unresolvedErrorsCount} blocking issue(s) need attention`}
              </p>
            </div>
          </div>
        </div>

        {/* Readiness Checklist Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6 pt-6 border-t border-white/10">
          {readiness.checklist.map((item) => (
            <div
              key={item.key}
              onClick={() => {
                if (item.key === 'working_days') onNavigateTab('working_days');
                else if (item.key === 'periods') onNavigateTab('periods');
                else if (item.key === 'breaks') onNavigateTab('breaks');
                else if (item.key === 'rooms') onNavigateTab('rooms');
                else if (item.key === 'rules') onNavigateTab('rules');
                else if (item.key === 'conflicts') onNavigateTab('conflicts');
              }}
              className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer hover:bg-white/10 ${
                item.passed
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-amber-500/10 border-amber-500/30'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                {item.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <div className="truncate">
                  <p className="text-xs font-bold text-white truncate">{item.label}</p>
                  <p className="text-[11px] text-slate-300 truncate">{item.details}</p>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => onNavigateTab('working_days')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Working Days</span>
            <Calendar className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-black text-slate-900">{metrics.totalWorkingDays} / 7</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Instructional Days</p>
        </div>

        <div
          onClick={() => onNavigateTab('periods')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Daily Periods</span>
            <Clock className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-black text-slate-900">{metrics.totalPeriods}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">{metrics.totalTeachingMinutesPerDay}m Teaching / day</p>
        </div>

        <div
          onClick={() => onNavigateTab('breaks')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Breaks / Recess</span>
            <Layers className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-black text-slate-900">{metrics.totalBreaks}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Recess & Lunch Slots</p>
        </div>

        <div
          onClick={() => onNavigateTab('rooms')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Rooms & Labs</span>
            <Building className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-black text-slate-900">{metrics.totalRooms}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">{metrics.totalSeatingCapacity} Total Seats</p>
        </div>

        <div
          onClick={() => onNavigateTab('rules')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Weekly Slots</span>
            <FileSpreadsheet className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl font-black text-slate-900">{metrics.totalWeeklyScheduleSlots}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Schedulable Units</p>
        </div>

        <div
          onClick={() => onNavigateTab('conflicts')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Clash Center</span>
            <ShieldAlert
              className={`w-4 h-4 ${
                metrics.blockingErrorsCount > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-400'
              }`}
            />
          </div>
          <div
            className={`text-xl font-black ${
              metrics.blockingErrorsCount > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {metrics.unresolvedConflictsCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {metrics.blockingErrorsCount} Errors / {metrics.warningsCount} Warnings
          </p>
        </div>
      </div>

      {/* Live Bell Schedule Visualizer */}
      <BellScheduleVisualizer
        items={bellSchedule}
        schoolStartTime={schoolStartTime}
        schoolEndTime={schoolEndTime}
      />

      {/* Quick Launchpad & Engine Integration Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Integrity Verification & Audit Engine
          </h4>
          <p className="text-xs text-slate-500">
            Run automated diagnostics across periods, rooms, and bell breaks to ensure full compliance with Phase 10A foundation standards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onNavigateTab('templates_versions')}>
            View Version Registry
          </Button>
          <Button variant="primary" size="sm" onClick={onRunAudit}>
            Run Integrity Audit
          </Button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
  Plus,
  Flame,
  Award,
  BarChart3,
} from 'lucide-react';
import { SubjectCoverageItem, SectionTimetableCompleteness } from '../../types/timetable';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface SubjectCoveragePanelProps {
  coverageData: SectionTimetableCompleteness | null;
  onQuickAssignSubject?: (subjectId: string, subjectName: string) => void;
}

export const SubjectCoveragePanel: React.FC<SubjectCoveragePanelProps> = ({
  coverageData,
  onQuickAssignSubject,
}) => {
  if (!coverageData) return null;

  const items = coverageData.subjectCoverage || coverageData.coverageItems || [];
  const requiredTotal = coverageData.totalWeeklyPeriodsRequired || 0;
  const scheduledTotal =
    coverageData.totalWeeklyPeriodsScheduled || coverageData.totalScheduledPeriods || 0;
  const completionPercentage =
    requiredTotal > 0 ? Math.min(100, Math.round((scheduledTotal / requiredTotal) * 100)) : 100;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-4">
      {/* Header with Section Scope and Completeness Percentage */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-slate-900 tracking-tight uppercase">
              Curriculum Quota & Coverage
            </span>
            <Badge
              variant={
                completionPercentage === 100
                  ? 'emerald'
                  : completionPercentage >= 70
                  ? 'blue'
                  : 'amber'
              }
              size="xs"
            >
              {completionPercentage}% Fulfilled
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {coverageData.className} — {coverageData.sectionName}: {scheduledTotal} of{' '}
            {requiredTotal} required weekly periods allocated.
          </p>
        </div>

        {/* Global Progress Track */}
        <div className="flex items-center gap-3 w-full sm:w-64">
          <div className="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                completionPercentage === 100
                  ? 'bg-emerald-500'
                  : completionPercentage >= 70
                  ? 'bg-blue-500'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
          <span className="text-xs font-black text-slate-800 shrink-0">
            {scheduledTotal}/{requiredTotal}
          </span>
        </div>
      </div>

      {/* Subject Chips Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {items.map((item) => {
          const req = item.requiredWeeklyPeriods || item.requiredPeriods || 0;
          const sch = item.scheduledWeeklyPeriods || item.scheduledPeriods || 0;
          const diff = sch - req;
          const isComplete = diff === 0 && req > 0;
          const isOver = diff > 0;
          const isUnder = diff < 0;

          return (
            <div
              key={item.subjectId}
              className={`p-3 rounded-2xl border transition-all ${
                isComplete
                  ? 'bg-emerald-50/40 border-emerald-200/80'
                  : isOver
                  ? 'bg-amber-50/40 border-amber-200/80'
                  : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {item.subjectName}
                    </span>
                    {item.isLabRequired && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-indigo-100 text-indigo-700">
                        Lab
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                    <span>{item.subjectCode}</span>
                    <span>•</span>
                    <span className="truncate">{item.assignedTeacherName || 'Unassigned'}</span>
                  </div>
                </div>

                <Badge
                  variant={isComplete ? 'emerald' : isOver ? 'amber' : 'neutral'}
                  size="xs"
                >
                  {sch}/{req}
                </Badge>
              </div>

              {/* Progress mini bar */}
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <div className="flex-1 bg-slate-200/80 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isComplete ? 'bg-emerald-600' : isOver ? 'bg-amber-500' : 'bg-blue-600'
                    }`}
                    style={{
                      width: `${req > 0 ? Math.min(100, Math.round((sch / req) * 100)) : 100}%`,
                    }}
                  />
                </div>

                {isUnder && onQuickAssignSubject && (
                  <button
                    type="button"
                    onClick={() => onQuickAssignSubject(item.subjectId, item.subjectName)}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5 shrink-0 bg-emerald-100/70 hover:bg-emerald-200 px-1.5 py-0.5 rounded-md transition-colors"
                    title="Schedule next period"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                )}
                {isComplete && (
                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Met
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

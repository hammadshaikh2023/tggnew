import React from 'react';
import { Clock, Coffee, BookOpen, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { BellScheduleItem } from '../../types/timetable';
import { Badge } from '../ui/Badge';

interface BellScheduleVisualizerProps {
  items: BellScheduleItem[];
  schoolStartTime?: string;
  schoolEndTime?: string;
  title?: string;
}

export const BellScheduleVisualizer: React.FC<BellScheduleVisualizerProps> = ({
  items,
  schoolStartTime = '08:00',
  schoolEndTime = '15:00',
  title = 'Live Daily Bell Schedule Timeline',
}) => {
  if (items.length === 0) {
    return (
      <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl">
        <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-600">No bell schedule periods configured for this day.</p>
        <p className="text-xs text-slate-400 mt-1">Add academic periods and breaks to visualize the instructional day.</p>
      </div>
    );
  }

  // Detect gaps or overlaps between consecutive items
  const timelineIssues: { index: number; type: 'gap' | 'overlap'; message: string }[] = [];
  for (let i = 0; i < items.length - 1; i++) {
    const current = items[i];
    const next = items[i + 1];
    if (current.endTime > next.startTime) {
      timelineIssues.push({
        index: i,
        type: 'overlap',
        message: `Overlap between ${current.shortName} (${current.endTime}) and ${next.shortName} (${next.startTime})`,
      });
    } else if (current.endTime < next.startTime) {
      // small gap detected
      const [cH, cM] = current.endTime.split(':').map(Number);
      const [nH, nM] = next.startTime.split(':').map(Number);
      const gapMins = nH * 60 + nM - (cH * 60 + cM);
      if (gapMins > 5) {
        timelineIssues.push({
          index: i,
          type: 'gap',
          message: `${gapMins} min transition gap between ${current.shortName} and ${next.shortName}`,
        });
      }
    }
  }

  const totalTeachingMinutes = items
    .filter((i) => i.itemType === 'period' && i.periodType === 'teaching')
    .reduce((acc, curr) => acc + curr.durationMinutes, 0);

  const totalBreakMinutes = items
    .filter((i) => i.itemType === 'break')
    .reduce((acc, curr) => acc + curr.durationMinutes, 0);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" />
            {title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Operating window: <span className="font-semibold text-slate-700">{schoolStartTime} – {schoolEndTime}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <Badge variant="emerald" size="sm">
            {totalTeachingMinutes}m Teaching ({Math.round((totalTeachingMinutes / 60) * 10) / 10}h)
          </Badge>
          <Badge variant="amber" size="sm">
            {totalBreakMinutes}m Intermissions
          </Badge>
          {timelineIssues.length === 0 ? (
            <Badge variant="slate" size="sm" className="bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Continuous Flow
            </Badge>
          ) : (
            <Badge variant="rose" size="sm" className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> {timelineIssues.length} Timing Warning(s)
            </Badge>
          )}
        </div>
      </div>

      {/* Issues alert banner if any */}
      {timelineIssues.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
          <p className="font-bold flex items-center gap-1.5 text-amber-950">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Schedule Timing Insights:
          </p>
          <ul className="list-disc list-inside space-y-0.5 text-amber-800">
            {timelineIssues.map((issue, idx) => (
              <li key={idx}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Visual Timeline Bar */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Timeline Distribution
        </div>
        <div className="w-full h-8 bg-slate-100 rounded-xl overflow-hidden flex p-0.5 gap-0.5 border border-slate-200/80">
          {items.map((item) => {
            const isBreak = item.itemType === 'break';
            return (
              <div
                key={item.id}
                style={{ flexGrow: Math.max(item.durationMinutes, 10) }}
                className={`h-full rounded-lg text-[10px] font-bold flex items-center justify-center text-center px-1 truncate transition-transform hover:scale-[1.02] cursor-default ${
                  isBreak
                    ? 'bg-amber-100 text-amber-900 border border-amber-300/70'
                    : item.periodType === 'assembly'
                    ? 'bg-purple-100 text-purple-900 border border-purple-300/70'
                    : item.periodType === 'homeroom'
                    ? 'bg-slate-200 text-slate-800 border border-slate-300'
                    : 'bg-emerald-100 text-emerald-950 border border-emerald-300/70'
                }`}
                title={`${item.name}: ${item.startTime} - ${item.endTime} (${item.durationMinutes} mins)`}
              >
                {item.shortName} ({item.durationMinutes}m)
              </div>
            );
          })}
        </div>
      </div>

      {/* Chronological Grid Items */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
        {items.map((item, idx) => {
          const isBreak = item.itemType === 'break';
          return (
            <div
              key={item.id}
              className={`p-3 rounded-xl border flex flex-col justify-between transition-all hover:shadow-xs ${
                isBreak
                  ? 'bg-amber-50/70 border-amber-200'
                  : item.periodType === 'assembly'
                  ? 'bg-purple-50/70 border-purple-200'
                  : item.periodType === 'homeroom'
                  ? 'bg-slate-50 border-slate-200'
                  : 'bg-emerald-50/50 border-emerald-200/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isBreak ? (
                    <Coffee className="w-3.5 h-3.5 text-amber-600" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                  )}
                  <span className="font-bold text-xs text-slate-900 truncate">
                    {item.shortName}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-slate-500 uppercase px-1.5 py-0.5 bg-white/80 rounded-md border border-slate-200/60">
                  #{idx + 1}
                </span>
              </div>

              <div className="mt-2">
                <p className="text-xs font-semibold text-slate-700 truncate">{item.name}</p>
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-600 font-medium">
                  <span>{item.startTime} – {item.endTime}</span>
                  <span className="font-bold text-slate-800">{item.durationMinutes} min</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

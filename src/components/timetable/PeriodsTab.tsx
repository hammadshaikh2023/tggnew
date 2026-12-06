import React, { useState } from 'react';
import {
  Clock,
  Plus,
  ArrowUpDown,
  Edit2,
  Trash2,
  Archive,
  BookOpen,
  Filter,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { TimetablePeriod, PeriodType } from '../../types/timetable';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { PeriodModal } from './PeriodModal';

interface PeriodsTabProps {
  periods: TimetablePeriod[];
  onCreatePeriod: (periodData: Partial<TimetablePeriod>) => void;
  onUpdatePeriod: (id: string, periodData: Partial<TimetablePeriod>) => void;
  onDeletePeriod: (id: string) => void;
  onReorderPeriods: (orderedIds: string[]) => void;
}

export const PeriodsTab: React.FC<PeriodsTabProps> = ({
  periods,
  onCreatePeriod,
  onUpdatePeriod,
  onDeletePeriod,
  onReorderPeriods,
}) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<TimetablePeriod | null>(null);

  const filteredPeriods = periods.filter((p) => {
    if (filterType !== 'all' && p.type !== filterType) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchCode = p.code.toLowerCase().includes(q);
      const matchShort = p.shortName.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchShort) return false;
    }
    return true;
  });

  const handleOpenCreate = () => {
    setEditingPeriod(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (period: TimetablePeriod) => {
    setEditingPeriod(period);
    setIsModalOpen(true);
  };

  const handleSaveModal = (data: Partial<TimetablePeriod>) => {
    if (editingPeriod) {
      onUpdatePeriod(editingPeriod.id, data);
    } else {
      onCreatePeriod(data);
    }
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= periods.length) return;

    const newOrder = [...periods];
    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIdx];
    newOrder[targetIdx] = temp;

    onReorderPeriods(newOrder.map((p) => p.id));
  };

  const totalTeachingMinutes = periods
    .filter((p) => p.type === 'teaching' && p.status === 'active')
    .reduce((acc, curr) => acc + curr.durationMinutes, 0);

  const getPeriodTypeBadge = (type: PeriodType) => {
    switch (type) {
      case 'teaching':
        return <Badge variant="emerald" size="xs">Teaching</Badge>;
      case 'assembly':
        return <Badge variant="purple" size="xs">Assembly</Badge>;
      case 'homeroom':
        return <Badge variant="blue" size="xs">Homeroom</Badge>;
      case 'activity':
        return <Badge variant="amber" size="xs">Activity</Badge>;
      case 'prep':
        return <Badge variant="slate" size="xs">Prep</Badge>;
      default:
        return <Badge variant="slate" size="xs">{type}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Action Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-600" />
            Bell Schedule Periods Catalog
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Define daily instructional teaching slots, homeroom blocks, durations, and timing sequences.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleOpenCreate} leftIcon={<Plus className="w-4 h-4" />}>
            Add Period Slot
          </Button>
        </div>
      </div>

      {/* Stats and Filter Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-emerald-800">Total Periods</span>
            <div className="text-xl font-black text-emerald-950 mt-0.5">{periods.length} Daily Slots</div>
          </div>
          <Badge variant="emerald" size="sm">
            {periods.filter((p) => p.status === 'active').length} Active
          </Badge>
        </div>

        <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-800">Daily Teaching Time</span>
            <div className="text-xl font-black text-blue-950 mt-0.5">
              {totalTeachingMinutes} Minutes ({Math.round((totalTeachingMinutes / 60) * 10) / 10} hrs)
            </div>
          </div>
          <Clock className="w-5 h-5 text-blue-600 opacity-60" />
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-600">Average Duration</span>
            <div className="text-xl font-black text-slate-900 mt-0.5">
              {periods.length > 0 ? Math.round(totalTeachingMinutes / periods.length) : 0} Minutes
            </div>
          </div>
          <BookOpen className="w-5 h-5 text-slate-500 opacity-60" />
        </div>
      </div>

      {/* Toolbar Filter */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search period by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-64 px-3 py-1.5 border border-slate-300 rounded-xl text-xs font-medium focus:outline-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Type:
          </span>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
          >
            <option value="all">All Types</option>
            <option value="teaching">Teaching / Academic</option>
            <option value="assembly">Assembly</option>
            <option value="homeroom">Homeroom</option>
            <option value="activity">Extracurricular</option>
            <option value="prep">Prep / Free</option>
          </select>
        </div>
      </div>

      {/* Periods Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4 w-12 text-center">Seq</th>
                <th className="py-3.5 px-4">Period Name & Code</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Time Window</th>
                <th className="py-3.5 px-4">Duration</th>
                <th className="py-3.5 px-4">Applicable Days</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPeriods.map((period, index) => (
                <tr key={period.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                        {period.sequence}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">{period.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[10px] text-slate-400">{period.code}</span>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          {period.shortName}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4">{getPeriodTypeBadge(period.type)}</td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{period.startTime} – {period.endTime}</span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-700">{period.durationMinutes} min</span>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1 flex-wrap">
                      {period.daysOfWeek.map((d) => (
                        <span
                          key={d}
                          className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase"
                        >
                          {d.slice(0, 3)}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <Badge
                      variant={
                        period.status === 'active'
                          ? 'emerald'
                          : period.status === 'inactive'
                          ? 'slate'
                          : 'rose'
                      }
                      size="xs"
                      className="capitalize"
                    >
                      {period.status}
                    </Badge>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        title="Move Up"
                        onClick={() => handleMove(index, 'up')}
                        disabled={index === 0}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        title="Move Down"
                        onClick={() => handleMove(index, 'down')}
                        disabled={index === filteredPeriods.length - 1}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        title="Edit Period"
                        onClick={() => handleOpenEdit(period)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        title="Delete Period"
                        onClick={() => onDeletePeriod(period.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Period Modal */}
      <PeriodModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveModal}
        initialData={editingPeriod}
        defaultSequence={periods.length + 1}
      />
    </div>
  );
};

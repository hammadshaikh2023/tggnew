import React, { useState } from 'react';
import { Coffee, Plus, Edit2, Trash2, Clock, Layers } from 'lucide-react';
import { TimetableBreak } from '../../types/timetable';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { BreakModal } from './BreakModal';

interface BreaksTabProps {
  breaks: TimetableBreak[];
  onCreateBreak: (breakData: Partial<TimetableBreak>) => void;
  onUpdateBreak: (id: string, breakData: Partial<TimetableBreak>) => void;
  onDeleteBreak: (id: string) => void;
}

export const BreaksTab: React.FC<BreaksTabProps> = ({
  breaks,
  onCreateBreak,
  onUpdateBreak,
  onDeleteBreak,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBreak, setEditingBreak] = useState<TimetableBreak | null>(null);

  const handleOpenCreate = () => {
    setEditingBreak(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (brk: TimetableBreak) => {
    setEditingBreak(brk);
    setIsModalOpen(true);
  };

  const handleSaveModal = (data: Partial<TimetableBreak>) => {
    if (editingBreak) {
      onUpdateBreak(editingBreak.id, data);
    } else {
      onCreateBreak(data);
    }
  };

  const totalBreakMinutes = breaks
    .filter((b) => b.status === 'active')
    .reduce((acc, curr) => acc + curr.durationMinutes, 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Coffee className="w-5 h-5 text-amber-600" />
            Intermission & Break Schedule Slots
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure morning tea, lunch intervals, cafeteria access windows, and prayer/recess breaks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleOpenCreate} leftIcon={<Plus className="w-4 h-4" />}>
            Add Break Slot
          </Button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-amber-800">Total Intermissions</span>
            <div className="text-xl font-black text-amber-950 mt-0.5">{breaks.length} Scheduled Slots</div>
          </div>
          <Coffee className="w-5 h-5 text-amber-600" />
        </div>

        <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-emerald-800">Daily Recess Duration</span>
            <div className="text-xl font-black text-emerald-950 mt-0.5">{totalBreakMinutes} Total Minutes</div>
          </div>
          <Clock className="w-5 h-5 text-emerald-600" />
        </div>
      </div>

      {/* Break Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {breaks.map((b) => (
          <div
            key={b.id}
            className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4 hover:border-amber-300 transition-all"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{b.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[10px] text-slate-400">{b.code}</span>
                    <Badge variant="amber" size="xs">
                      {b.shortName}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  title="Edit Break"
                  onClick={() => handleOpenEdit(b)}
                  className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg hover:bg-amber-50 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  title="Delete Break"
                  onClick={() => onDeleteBreak(b.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Time slot & duration */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs font-semibold">
              <div className="flex items-center gap-2 text-slate-800">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{b.startTime} – {b.endTime}</span>
              </div>
              <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                {b.durationMinutes} Minutes
              </span>
            </div>

            {/* Applicable Days */}
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Applicable Days
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {b.applicableDays.map((d) => (
                  <span
                    key={d}
                    className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold uppercase"
                  >
                    {d.slice(0, 3)}
                  </span>
                ))}
              </div>
            </div>

            {b.notes && (
              <p className="text-xs text-slate-500 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                "{b.notes}"
              </p>
            )}
          </div>
        ))}
      </div>

      <BreakModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveModal}
        initialData={editingBreak}
        defaultSequence={breaks.length + 1}
      />
    </div>
  );
};

import React, { useState } from 'react';
import { X, Clock, BookOpen, Layers } from 'lucide-react';
import { TimetablePeriod, PeriodType, DayOfWeek } from '../../types/timetable';
import { Button } from '../ui/Button';

interface PeriodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (periodData: Partial<TimetablePeriod>) => void;
  initialData?: TimetablePeriod | null;
  defaultSequence?: number;
}

const ALL_DAYS: { key: DayOfWeek; label: string }[] = [
  { key: 'monday', label: 'Mon' },
  { key: 'tuesday', label: 'Tue' },
  { key: 'wednesday', label: 'Wed' },
  { key: 'thursday', label: 'Thu' },
  { key: 'friday', label: 'Fri' },
  { key: 'saturday', label: 'Sat' },
  { key: 'sunday', label: 'Sun' },
];

export const PeriodModal: React.FC<PeriodModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  defaultSequence = 1,
}) => {
  const [name, setName] = useState(initialData?.name || `Period ${defaultSequence}`);
  const [shortName, setShortName] = useState(initialData?.shortName || `P${defaultSequence}`);
  const [code, setCode] = useState(initialData?.code || `PERIOD-${defaultSequence}`);
  const [type, setType] = useState<PeriodType>(initialData?.type || 'teaching');
  const [startTime, setStartTime] = useState(initialData?.startTime || '08:00');
  const [endTime, setEndTime] = useState(initialData?.endTime || '08:45');
  const [sequence, setSequence] = useState<number>(initialData?.sequence || defaultSequence);
  const [daysOfWeek, setDaysOfWeek] = useState<DayOfWeek[]>(
    initialData?.daysOfWeek || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
  );
  const [color, setColor] = useState(initialData?.color || '#059669');
  const [description, setDescription] = useState(initialData?.description || '');
  const [status, setStatus] = useState<'active' | 'inactive' | 'archived'>(initialData?.status || 'active');

  if (!isOpen) return null;

  const calculateDuration = (start: string, end: string) => {
    const [sH, sM] = start.split(':').map(Number);
    const [eH, eM] = end.split(':').map(Number);
    const diff = eH * 60 + eM - (sH * 60 + sM);
    return Math.max(0, diff);
  };

  const currentDuration = calculateDuration(startTime, endTime);

  const toggleDay = (day: DayOfWeek) => {
    if (daysOfWeek.includes(day)) {
      setDaysOfWeek(daysOfWeek.filter((d) => d !== day));
    } else {
      setDaysOfWeek([...daysOfWeek, day]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      shortName,
      code,
      type,
      startTime,
      endTime,
      sequence: Number(sequence),
      daysOfWeek,
      color,
      description,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {initialData ? 'Edit Academic Period' : 'Add New Period'}
              </h3>
              <p className="text-xs text-slate-500">Configure bell timing and teaching slot attributes</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Period Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Period 1, Morning Lecture"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Short Code / Tag *</label>
              <input
                type="text"
                required
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. P1"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Period Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PeriodType)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              >
                <option value="teaching">Teaching / Academic</option>
                <option value="assembly">Assembly / Gathering</option>
                <option value="homeroom">Homeroom / Advisory</option>
                <option value="activity">Extracurricular Activity</option>
                <option value="prep">Teacher Prep / Free</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sequence #</label>
              <input
                type="number"
                min="1"
                max="20"
                value={sequence}
                onChange={(e) => setSequence(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          {/* Time pickers */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Time Slot & Duration</span>
              <span className="text-emerald-700 font-extrabold bg-emerald-100 px-2 py-0.5 rounded-md">
                {currentDuration} Minutes
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Start Time (24h)</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">End Time (24h)</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>
            </div>
            {currentDuration <= 0 && (
              <p className="text-[11px] font-semibold text-rose-600">
                End time must be later than start time.
              </p>
            )}
          </div>

          {/* Applicable days */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Applicable Days</label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DAYS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => toggleDay(d.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    daysOfWeek.includes(d.key)
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes regarding this timetable period block..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-emerald-600 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={currentDuration <= 0}>
              {initialData ? 'Update Period' : 'Save Period'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

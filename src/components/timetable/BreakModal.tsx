import React, { useState } from 'react';
import { X, Coffee } from 'lucide-react';
import { TimetableBreak, DayOfWeek } from '../../types/timetable';
import { Button } from '../ui/Button';

interface BreakModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (breakData: Partial<TimetableBreak>) => void;
  initialData?: TimetableBreak | null;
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

export const BreakModal: React.FC<BreakModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  defaultSequence = 1,
}) => {
  const [name, setName] = useState(initialData?.name || 'Recess / Lunch Break');
  const [shortName, setShortName] = useState(initialData?.shortName || 'Lunch');
  const [code, setCode] = useState(initialData?.code || `BRK-${defaultSequence}`);
  const [startTime, setStartTime] = useState(initialData?.startTime || '12:00');
  const [endTime, setEndTime] = useState(initialData?.endTime || '12:45');
  const [sequence, setSequence] = useState<number>(initialData?.sequence || defaultSequence);
  const [applicableDays, setApplicableDays] = useState<DayOfWeek[]>(
    initialData?.applicableDays || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
  );
  const [notes, setNotes] = useState(initialData?.notes || '');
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
    if (applicableDays.includes(day)) {
      setApplicableDays(applicableDays.filter((d) => d !== day));
    } else {
      setApplicableDays([...applicableDays, day]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      shortName,
      code,
      startTime,
      endTime,
      sequence: Number(sequence),
      applicableDays,
      notes,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 my-8 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                {initialData ? 'Edit Intermission Break' : 'Add Intermission / Break'}
              </h3>
              <p className="text-xs text-slate-500">Configure snack, lunch, or faculty interval periods</p>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Break Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Lunch & Intermission"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Short Name / Label *</label>
              <input
                type="text"
                required
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. Lunch"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sequence Position</label>
              <input
                type="number"
                min="1"
                max="10"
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
              <span>Intermission Timing</span>
              <span className="text-amber-800 font-extrabold bg-amber-100 px-2 py-0.5 rounded-md">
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
                    applicableDays.includes(d.key)
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Description / Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Break Notes / Dining Area</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Main dining hall service and outdoor quadrangle access"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-emerald-600 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={currentDuration <= 0}>
              {initialData ? 'Update Break' : 'Save Break'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

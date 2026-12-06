import React, { useState, useMemo } from 'react';
import { Copy, ArrowRight, AlertTriangle, CheckCircle2, Layers, Calendar } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Weekday } from '../../types/timetable';
import { classSectionService } from '../../services/academic/classSectionService';

interface CopyTimetableModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCopyDay: (payload: {
    sourceDay: Weekday;
    targetDay: Weekday;
    overwriteExisting: boolean;
  }) => void;
  onCopySection: (payload: {
    sourceSectionId: string;
    targetSectionId: string;
    overwriteExisting: boolean;
  }) => void;
  currentClassId: string;
  currentSectionId: string;
  currentDay?: Weekday;
}

const WEEKDAYS: { id: Weekday; label: string }[] = [
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
  { id: 'saturday', label: 'Saturday' },
];

export const CopyTimetableModal: React.FC<CopyTimetableModalProps> = ({
  isOpen,
  onClose,
  onCopyDay,
  onCopySection,
  currentClassId,
  currentSectionId,
  currentDay = 'monday',
}) => {
  const [copyMode, setCopyMode] = useState<'day' | 'section'>('day');

  // Day mode
  const [sourceDay, setSourceDay] = useState<Weekday>(currentDay);
  const [targetDay, setTargetDay] = useState<Weekday>('tuesday');
  const [overwriteDay, setOverwriteDay] = useState<boolean>(true);

  // Section mode
  const sections = useMemo(() => classSectionService.getSections(), []);
  const [targetSectionId, setTargetSectionId] = useState<string>(
    sections.find((s) => s.id !== currentSectionId)?.id || ''
  );
  const [overwriteSection, setOverwriteSection] = useState<boolean>(false);

  const sourceSection = sections.find((s) => s.id === currentSectionId);
  const targetSection = sections.find((s) => s.id === targetSectionId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (copyMode === 'day') {
      if (sourceDay === targetDay) return;
      onCopyDay({
        sourceDay,
        targetDay,
        overwriteExisting: overwriteDay,
      });
    } else {
      if (!targetSectionId || targetSectionId === currentSectionId) return;
      onCopySection({
        sourceSectionId: currentSectionId,
        targetSectionId,
        overwriteExisting: overwriteSection,
      });
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Replicate / Clone Timetable Schedule"
      description="Efficiently replicate schedules across instructional days or duplicate a master section pattern to other sections."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-6 pt-2">
        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setCopyMode('day')}
            className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              copyMode === 'day'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-emerald-600" />
            Copy Day to Day
          </button>
          <button
            type="button"
            onClick={() => setCopyMode('section')}
            className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              copyMode === 'section'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            Clone Whole Section
          </button>
        </div>

        {/* Day-to-Day Mode */}
        {copyMode === 'day' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Source Day
                </label>
                <select
                  value={sourceDay}
                  onChange={(e) => setSourceDay(e.target.value as Weekday)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600 capitalize"
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-5">
                <ArrowRight className="w-5 h-5 text-slate-400" />
              </div>

              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Target Day
                </label>
                <select
                  value={targetDay}
                  onChange={(e) => setTargetDay(e.target.value as Weekday)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600 capitalize"
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d.id} value={d.id} disabled={d.id === sourceDay}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={overwriteDay}
                onChange={(e) => setOverwriteDay(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 mt-0.5 focus:ring-emerald-500"
              />
              <div>
                <span className="text-xs font-bold text-amber-900 block">
                  Overwrite Existing Slots on Target Day
                </span>
                <span className="text-[11px] text-amber-700 block mt-0.5">
                  If selected, any previously scheduled periods on {targetDay} will be replaced.
                </span>
              </div>
            </label>
          </div>
        )}

        {/* Section-to-Section Mode */}
        {copyMode === 'section' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Source Template Section
                </label>
                <div className="px-3 py-2.5 bg-slate-200 text-slate-800 text-xs font-bold rounded-xl">
                  {sourceSection?.className} — {sourceSection?.name} (Current active section)
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Target Destination Section
                </label>
                <select
                  value={targetSectionId}
                  onChange={(e) => setTargetSectionId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                  required
                >
                  <option value="">-- Choose target section --</option>
                  {sections
                    .filter((s) => s.id !== currentSectionId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.className} — {s.name} ({s.enrolledCount || 0} students)
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={overwriteSection}
                onChange={(e) => setOverwriteSection(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 mt-0.5 focus:ring-emerald-500"
              />
              <div>
                <span className="text-xs font-bold text-amber-900 block">
                  Overwrite Existing Slots in Target Section
                </span>
                <span className="text-[11px] text-amber-700 block mt-0.5">
                  Wipes prior timetable slots in {targetSection?.name || 'target section'} and replicates the source schedule.
                </span>
              </div>
            </label>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            disabled={copyMode === 'day' ? sourceDay === targetDay : !targetSectionId}
          >
            Execute Replication
          </Button>
        </div>
      </form>
    </Modal>
  );
};

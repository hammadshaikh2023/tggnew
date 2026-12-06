import React, { useState, useMemo } from 'react';
import { Clock, Calendar, Building, AlertTriangle } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import {
  TimetableSlotModel,
  MoveTimetableSlotPayload,
  TimetablePeriod,
  RoomModel,
  Weekday,
} from '../../types/timetable';
import { timetableService } from '../../services/timetable/timetableService';

interface MoveSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMove: (payload: MoveTimetableSlotPayload) => void;
  slot: TimetableSlotModel;
  periods: TimetablePeriod[];
  rooms: RoomModel[];
}

const WEEKDAYS: { id: Weekday; label: string }[] = [
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
  { id: 'saturday', label: 'Saturday' },
];

export const MoveSlotModal: React.FC<MoveSlotModalProps> = ({
  isOpen,
  onClose,
  onMove,
  slot,
  periods,
  rooms,
}) => {
  const [targetDay, setTargetDay] = useState<Weekday>(slot.dayOfWeek);
  const [targetPeriodId, setTargetPeriodId] = useState<string>(slot.periodId);
  const [targetRoomId, setTargetRoomId] = useState<string>(slot.roomId);

  // Pre-flight check
  const candidateSlot = useMemo(() => {
    const period = periods.find((p) => p.id === targetPeriodId);
    const room = rooms.find((r) => r.id === targetRoomId);
    return {
      ...slot,
      dayOfWeek: targetDay,
      periodId: targetPeriodId,
      periodName: period?.name,
      roomId: targetRoomId,
      roomName: room?.name,
    };
  }, [slot, targetDay, targetPeriodId, targetRoomId, periods, rooms]);

  const conflicts = useMemo(() => {
    if (!isOpen) return [];
    return timetableService.checkSlotConflicts(candidateSlot, slot.id);
  }, [isOpen, candidateSlot, slot.id]);

  const blockingErrors = conflicts.filter((c) => c.severity === 'error');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onMove({
      slotId: slot.id,
      targetDayOfWeek: targetDay,
      targetPeriodId,
      targetRoomId,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Move / Reschedule Slot"
      description={`Reschedule ${slot.subjectName} (${slot.className} ${slot.sectionName})`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5 pt-2">
        {/* Collision Warning */}
        {blockingErrors.length > 0 && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-700">
              <span className="font-bold block text-rose-900">
                Reschedule Collision Detected:
              </span>
              {blockingErrors[0]?.message}
            </div>
          </div>
        )}

        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              Target Day of Week
            </label>
            <select
              value={targetDay}
              onChange={(e) => setTargetDay(e.target.value as Weekday)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 capitalize focus:outline-emerald-600"
            >
              {WEEKDAYS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Target Academic Period
            </label>
            <select
              value={targetPeriodId}
              onChange={(e) => setTargetPeriodId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
            >
              {periods
                .filter((p) => p.type === 'teaching')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.startTime} - {p.endTime})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-slate-500" />
              Assigned Room (Optional Change)
            </label>
            <select
              value={targetRoomId}
              onChange={(e) => setTargetRoomId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} (Room {r.roomNumber}, {r.capacity} seats)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            disabled={blockingErrors.length > 0}
          >
            Confirm Reschedule
          </Button>
        </div>
      </form>
    </Modal>
  );
};

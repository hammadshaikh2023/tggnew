/**
 * The Great Garden School OS - Phase 11B
 * Exam Room Allocation Modal
 * Maps exam sessions to physical campus rooms with capacity checks and section grouping.
 */

import React, { useState } from 'react';
import {
  Building,
  CheckCircle2,
  AlertTriangle,
  Users,
  ShieldAlert,
  Info,
  Layers,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { ExamSession, ExamRoomAllocation } from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { timetableService } from '../../services/timetable/timetableService';
import { UserSession } from '../../types/auth';

interface ExamRoomAllocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  examSession: ExamSession;
  onAllocated: (allocation: ExamRoomAllocation) => void;
}

export const ExamRoomAllocationModal: React.FC<ExamRoomAllocationModalProps> = ({
  isOpen,
  onClose,
  session,
  examSession,
  onAllocated,
}) => {
  const rooms = timetableService.getRooms(session.organizationId);
  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.id || '');
  const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>(examSession.sectionIds);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);
  const existingAllocationsForSession = examSchedulingService.getRoomAllocations(examSession.id);

  // Calculate student count target
  const targetStudentCount = examSession.totalEligibleStudents || 34;
  const roomCapacity = selectedRoom?.capacity || 0;
  const isOverCapacity = targetStudentCount > roomCapacity;
  const capacityUtilization = roomCapacity > 0 ? Math.round((targetStudentCount / roomCapacity) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedRoom) {
      setError('Please select an examination room from the campus inventory.');
      return;
    }

    try {
      setIsSubmitting(true);
      const allocation = examSchedulingService.allocateRoom(
        {
          sessionId: examSession.id,
          roomId: selectedRoom.id,
          sectionIds: selectedSectionIds,
          notes: notes.trim() || undefined,
        },
        session
      );
      onAllocated(allocation);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to allocate room.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Allocate Examination Room"
      subtitle={`Assigning hall for ${examSession.subjectName} (${examSession.sessionDate} ${examSession.startTime}-${examSession.endTime})`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Room Picker */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Campus Room / Examination Hall *
          </label>
          <Select
            value={selectedRoomId}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            className="w-full text-xs"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.roomNumber}) — Cap: {r.capacity} | {r.building}, {r.floor} ({r.roomType})
              </option>
            ))}
          </Select>
        </div>

        {/* Room Details & Capacity Indicator */}
        {selectedRoom && (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">{selectedRoom.name}</p>
                <p className="text-[11px] text-slate-500">
                  Room {selectedRoom.roomNumber} • {selectedRoom.building}, {selectedRoom.floor}
                </p>
              </div>
              <Badge variant={selectedRoom.roomType === 'auditorium' ? 'purple' : 'blue'}>
                {selectedRoom.roomType}
              </Badge>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  Capacity Utilization:
                </span>
                <span
                  className={`font-bold ${
                    isOverCapacity ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {targetStudentCount} / {roomCapacity} seats ({capacityUtilization}%)
                </span>
              </div>

              {/* Utilization Bar */}
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isOverCapacity
                      ? 'bg-red-500'
                      : capacityUtilization > 85
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, capacityUtilization)}%` }}
                />
              </div>

              {isOverCapacity && (
                <p className="text-[11px] text-red-600 font-medium flex items-center gap-1 pt-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Warning: Student cohort exceeds room capacity by {targetStudentCount - roomCapacity} desks.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Existing Allocations for this Session */}
        {existingAllocationsForSession.length > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
            <p className="font-semibold mb-1 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-amber-600" />
              Existing Room Allocations for This Session:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-800">
              {existingAllocationsForSession.map((a) => (
                <li key={a.id}>
                  {a.roomName} ({a.allocatedCount} students allocated)
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Operational Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Room Setup & Acoustic/Special Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Audio monitors active for listening exam; desks placed with 1.5m spacing."
            className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Allocating Room...' : 'Confirm Room Allocation'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

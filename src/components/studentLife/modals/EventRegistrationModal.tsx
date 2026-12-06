import React, { useState } from 'react';
import { X, Calendar, UserCheck } from 'lucide-react';
import { StudentLifeEvent } from '../../../types/studentLife';
import { studentLifeEventService } from '../../../services/studentLife/studentLifeEventService';
import { studentService } from '../../../services/students/studentService';
import { UserSession } from '../../../types/auth';

interface EventRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegistered: () => void;
  events: StudentLifeEvent[];
  preselectedEventId?: string;
  session?: UserSession | null;
}

export const EventRegistrationModal: React.FC<EventRegistrationModalProps> = ({
  isOpen,
  onClose,
  onRegistered,
  events,
  preselectedEventId,
  session,
}) => {
  const [selectedEventId, setSelectedEventId] = useState(preselectedEventId || events[0]?.id || '');
  const [selectedStudentId, setSelectedStudentId] = useState('std_001');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const allStudents = studentService.getAllStudents();
  const selectedEvent = events.find((e) => e.id === selectedEventId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedEventId) {
      setError('Please select an event.');
      return;
    }
    if (!selectedStudentId) {
      setError('Please select a student.');
      return;
    }

    try {
      studentLifeEventService.registerForEvent(
        {
          eventId: selectedEventId,
          studentId: selectedStudentId,
        },
        session
      );
      onRegistered();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to register for event.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Event Registration</h2>
              <p className="text-xs text-slate-500">Register student for student life programs</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Event
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.eventName} ({ev.registeredCount}/{ev.capacity || '∞'} · {new Date(ev.startDateTime).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          {selectedEvent && (
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">{selectedEvent.eventName}</div>
              <div>Location: {selectedEvent.location}</div>
              <div>
                Time: {new Date(selectedEvent.startDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                {new Date(selectedEvent.endDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div>Organizer: {selectedEvent.organizerName}</div>
              {selectedEvent.allowedGrades && (
                <div className="text-amber-700 font-medium">Eligible: {selectedEvent.allowedGrades.join(', ')}</div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Student to Register
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
            >
              {allStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber} · {s.gradeLevel})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Confirm Registration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

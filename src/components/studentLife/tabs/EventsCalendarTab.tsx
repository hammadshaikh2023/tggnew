import React, { useState } from 'react';
import { Calendar, MapPin, Users, CheckCircle, Plus, Clock } from 'lucide-react';
import { StudentLifeEvent, EventRegistration } from '../../../types/studentLife';
import { studentLifeEventService } from '../../../services/studentLife/studentLifeEventService';
import { UserSession } from '../../../types/auth';
import { EventRegistrationModal } from '../modals/EventRegistrationModal';

interface EventsCalendarTabProps {
  session?: UserSession | null;
}

export const EventsCalendarTab: React.FC<EventsCalendarTabProps> = ({ session }) => {
  const [events, setEvents] = useState<StudentLifeEvent[]>(() => studentLifeEventService.getAllEvents());
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || '');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  const selectedEvent = events.find((e) => e.id === selectedEventId);
  const registrations = studentLifeEventService.getRegistrations(selectedEventId);

  const refreshData = () => {
    setEvents(studentLifeEventService.getAllEvents());
  };

  const handleCheckIn = (regId: string) => {
    try {
      studentLifeEventService.checkInStudent(regId, 'MANUAL_ROSTER', session);
      refreshData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Student Life Events & Activities Calendar</h2>
          <p className="text-xs text-slate-500">
            Inter-house championships, club showcases, summits, and live attendance check-ins
          </p>
        </div>
        <button
          onClick={() => setIsRegisterModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Register Student for Event
        </button>
      </div>

      {/* Events Schedule Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {events.map((ev) => {
          const isSelected = ev.id === selectedEventId;
          const percentFilled = ev.capacity > 0 ? Math.round((ev.registeredCount / ev.capacity) * 100) : 0;
          return (
            <div
              key={ev.id}
              onClick={() => setSelectedEventId(ev.id)}
              className={`p-5 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'border-purple-600 bg-purple-50/30 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {ev.type.replace('_', ' ')}
                </span>
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${
                    ev.status === 'REGISTRATION_OPEN'
                      ? 'text-emerald-700'
                      : ev.status === 'SCHEDULED'
                      ? 'text-blue-700'
                      : 'text-slate-500'
                  }`}
                >
                  {ev.status.replace('_', ' ')}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900">{ev.eventName}</h3>
              <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ev.description}</p>

              <div className="my-3 space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {new Date(ev.startDateTime).toLocaleDateString([], {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    ·{' '}
                    {new Date(ev.startDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate">{ev.location}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>Lead: {ev.facultyLeadName}</span>
                </div>
              </div>

              {ev.capacity > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Attendance Roster</span>
                    <span className="font-mono tabular-nums font-medium text-slate-700">
                      {ev.registeredCount} / {ev.capacity} registered
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        percentFilled >= 90 ? 'bg-amber-500' : 'bg-purple-600'
                      }`}
                      style={{ width: `${Math.min(percentFilled, 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Event Attendee Check-In Roster */}
      {selectedEvent && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {selectedEvent.eventName} — Registered Attendees ({registrations.length})
              </h3>
              <p className="text-xs text-slate-500">
                Check-in participants on arrival to substantiate official co-curricular transcripts
              </p>
            </div>
            <div className="text-xs font-mono font-medium text-slate-700">
              Checked In: {selectedEvent.attendedCount} / {selectedEvent.registeredCount}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Student Name</th>
                  <th className="py-2.5 px-4">Admission #</th>
                  <th className="py-2.5 px-4">Grade</th>
                  <th className="py-2.5 px-4">Registration Date</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{reg.studentName}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{reg.admissionNumber}</td>
                    <td className="py-3 px-4 text-slate-600">{reg.gradeLevel}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {new Date(reg.registrationDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {reg.status === 'ATTENDED' ? (
                        <span className="font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Checked In
                        </span>
                      ) : (
                        <span className="text-slate-600 font-medium">{reg.status}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {reg.status !== 'ATTENDED' && (
                        <button
                          onClick={() => handleCheckIn(reg.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                        >
                          Check In
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {registrations.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                      No student registrations recorded for this event yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Registration Modal */}
      <EventRegistrationModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onRegistered={refreshData}
        events={events}
        preselectedEventId={selectedEventId}
        session={session}
      />
    </div>
  );
};

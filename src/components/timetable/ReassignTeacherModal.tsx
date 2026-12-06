import React, { useState } from 'react';
import { X, UserCheck, AlertTriangle, CheckCircle2, UserX, Clock, Building, Calendar } from 'lucide-react';
import { TimetableSlotModel } from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface ReassignTeacherModalProps {
  slot: TimetableSlotModel | null;
  session: UserSession | null;
  onClose: () => void;
  onSuccess: (updatedSlot: TimetableSlotModel) => void;
}

export const ReassignTeacherModal: React.FC<ReassignTeacherModalProps> = ({
  slot,
  session,
  onClose,
  onSuccess,
}) => {
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!slot) return null;

  const candidates = teacherTimetableService.getEligibleReplacementTeachers(slot.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherId) {
      setErrorMsg('Please select a replacement faculty member.');
      return;
    }
    if (!session) {
      setErrorMsg('User session required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const updated = teacherTimetableService.reassignSlotTeacher(
        {
          slotId: slot.id,
          newTeacherId: selectedTeacherId,
          reason: reason || 'Administrative faculty reallocation',
        },
        session
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to reassign faculty.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm tracking-tight text-white">
                Reassign Slot Faculty Member
              </h3>
              <p className="text-[11px] text-slate-400">
                Transfer teaching responsibility for this instructional period to another teacher
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Target Slot Information Card */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Target Instructional Period
              </span>
              <Badge variant="emerald" size="xs">
                {slot.dayOfWeek.toUpperCase()} • {slot.periodName}
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Class / Section</span>
                <span className="font-bold text-slate-900">
                  {slot.className} - {slot.sectionName}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Subject</span>
                <span className="font-bold text-emerald-700">{slot.subjectName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Timing</span>
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {slot.startTime} - {slot.endTime}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Current Room</span>
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  <Building className="w-3 h-3 text-slate-400" />
                  {slot.roomName}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">Currently Assigned Faculty:</span>
              <span className="font-extrabold text-slate-900">{slot.teacherName}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Candidate Teacher Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800">
              Select Replacement Faculty Member <span className="text-rose-500">*</span>
            </label>
            <p className="text-[11px] text-slate-500">
              Filtered to faculty in campus directory. Period availability and workload status are computed in real time.
            </p>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {candidates.map(({ teacher, isFree, currentLoad, maxLimit, availabilityPreference, conflictWarning }) => {
                const isSelected = selectedTeacherId === teacher.id;
                const isUnavailable = !isFree || availabilityPreference === 'unavailable';

                return (
                  <div
                    key={teacher.id}
                    onClick={() => setSelectedTeacherId(teacher.id)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                        : isUnavailable
                        ? 'border-slate-200 bg-slate-50 opacity-75 hover:bg-slate-100'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">
                            {teacher.fullName}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {teacher.employeeId}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{teacher.departmentName}</span>
                          <span>•</span>
                          <span>
                            Load: {currentLoad} / {maxLimit} prds/wk
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      {isFree && availabilityPreference !== 'unavailable' ? (
                        <Badge variant="emerald" size="xs" className="flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Available
                        </Badge>
                      ) : (
                        <Badge variant="rose" size="xs" className="flex items-center gap-1">
                          <UserX className="w-3 h-3" /> {conflictWarning || 'Unavailable'}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}

              {candidates.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-400 italic">
                  No other faculty members found in this campus.
                </div>
              )}
            </div>
          </div>

          {/* Reassignment Reason */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              Reason / Change Notes <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Faculty medical leave coverage, department curriculum swap..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
            />
            <p className="text-[10px] text-slate-500">
              Both teachers will be notified automatically with these notes upon completion.
            </p>
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={onClose} type="button">
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={!selectedTeacherId || isSubmitting}
              leftIcon={<UserCheck className="w-4 h-4" />}
            >
              {isSubmitting ? 'Reassigning...' : 'Confirm Reassignment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * The Great Garden School OS - Phase 11B
 * Exam Invigilator Assignment Modal
 * Assigns faculty to examination halls with workload monitoring and leave clash warnings.
 */

import React, { useState } from 'react';
import {
  UserCheck,
  AlertTriangle,
  Calendar,
  Clock,
  Building,
  CheckCircle2,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import {
  ExamSession,
  ExamInvigilatorAssignment,
  InvigilatorRole,
} from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { teacherService } from '../../services/teachers/teacherService';
import { teacherLeaveService } from '../../services/teachers/teacherLeaveService';
import { UserSession } from '../../types/auth';

interface ExamInvigilatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  examSession: ExamSession;
  onAssigned: (assignment: ExamInvigilatorAssignment) => void;
}

export const ExamInvigilatorModal: React.FC<ExamInvigilatorModalProps> = ({
  isOpen,
  onClose,
  session,
  examSession,
  onAssigned,
}) => {
  const teachers = teacherService.getAllTeachers();
  const roomAllocations = examSchedulingService.getRoomAllocations(examSession.id);
  const workloads = examSchedulingService.getTeacherWorkload();

  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id || '');
  const [selectedRole, setSelectedRole] = useState<InvigilatorRole>('PRIMARY_INVIGILATOR');
  const [selectedAllocationId, setSelectedAllocationId] = useState(
    roomAllocations[0]?.id || ''
  );
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTeacher = teachers.find((t) => t.id === selectedTeacherId);
  const teacherWorkload = workloads.find((w) => w.teacherId === selectedTeacherId);

  // Check approved leave clash
  const leaves = selectedTeacher
    ? teacherLeaveService.getRequests({ teacherId: selectedTeacher.id })
    : [];
  const leaveClash = leaves.find(
    (l) =>
      l.status === 'Approved' &&
      l.startDate <= examSession.sessionDate &&
      l.endDate >= examSession.sessionDate
  );

  const [overrideLeaveClash, setOverrideLeaveClash] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedTeacher) {
      setError('Please select a teacher for invigilation duty.');
      return;
    }

    if (leaveClash && !overrideLeaveClash) {
      setError(
        `Faculty alert: ${selectedTeacher.fullName} has an approved ${leaveClash.leaveTypeName} leave on ${examSession.sessionDate}. Check "Confirm Override" below to proceed.`
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const assignment = examSchedulingService.assignInvigilator(
        {
          sessionId: examSession.id,
          teacherId: selectedTeacher.id,
          role: selectedRole,
          roomAllocationId: selectedAllocationId || undefined,
          notes: notes.trim() || undefined,
        },
        session
      );
      onAssigned(assignment);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to assign invigilator.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Appoint Exam Invigilator"
      subtitle={`Assign faculty duty for ${examSession.subjectName} (${examSession.sessionDate} ${examSession.startTime}-${examSession.endTime})`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Teacher Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Faculty Member *
          </label>
          <Select
            value={selectedTeacherId}
            onChange={(e) => setSelectedTeacherId(e.target.value)}
            className="w-full text-xs"
          >
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName} ({t.employeeId}) — {t.departmentName}
              </option>
            ))}
          </Select>
        </div>

        {/* Teacher Status & Duty Load Card */}
        {selectedTeacher && (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">{selectedTeacher.fullName}</p>
                <p className="text-[11px] text-slate-500">
                  {selectedTeacher.designationName || 'Faculty'} • {selectedTeacher.departmentName}
                </p>
              </div>
              <Badge variant="blue">ID: {selectedTeacher.employeeId}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-xs">
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-slate-500 text-[10px] block font-medium">Assigned Exam Duties</span>
                <span className="font-bold text-slate-800">
                  {teacherWorkload?.assignedSessionsCount || 0} session(s)
                </span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                <span className="text-slate-500 text-[10px] block font-medium">Total Duty Hours</span>
                <span className="font-bold text-slate-800">
                  {teacherWorkload?.totalHours || 0} hrs
                </span>
              </div>
            </div>

            {/* Leave Alert */}
            {leaveClash && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg space-y-2 text-xs text-red-800">
                <div className="flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Approved Leave Conflict Detected</p>
                    <p className="text-[11px] text-red-700">
                      Faculty has approved {leaveClash.leaveTypeName} from {leaveClash.startDate} to {leaveClash.endDate}.
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[11px] font-semibold text-red-900 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={overrideLeaveClash}
                    onChange={(e) => setOverrideLeaveClash(e.target.checked)}
                    className="rounded border-red-300 text-red-600"
                  />
                  <span>Confirm Override: Assign duty despite approved leave</span>
                </label>
              </div>
            )}
          </div>
        )}

        {/* Role & Room Assignment */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Invigilation Role *
            </label>
            <Select
              value={selectedRole}
              onChange={(e: any) => setSelectedRole(e.target.value)}
              className="w-full text-xs"
            >
              <option value="PRIMARY_INVIGILATOR">Primary Invigilator (Lead)</option>
              <option value="ASSISTANT_INVIGILATOR">Assistant / Floor Invigilator</option>
              <option value="RELIEF_INVIGILATOR">Relief / Standby Invigilator</option>
              <option value="CHIEF_SUPERINTENDENT">Chief Superintendent</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Designated Hall / Room
            </label>
            <Select
              value={selectedAllocationId}
              onChange={(e) => setSelectedAllocationId(e.target.value)}
              className="w-full text-xs"
              disabled={roomAllocations.length === 0}
            >
              {roomAllocations.length === 0 ? (
                <option value="">No rooms allocated yet</option>
              ) : (
                roomAllocations.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.roomName} ({a.allocatedCount} students)
                  </option>
                ))
              )}
            </Select>
          </div>
        </div>

        {/* Duty Instructions */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Specific Invigilation Instructions
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Receive question packets at 08:30 from Exam Cell; verify student hall tickets at entrance."
            className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Assigning Duty...' : 'Confirm Invigilator Assignment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

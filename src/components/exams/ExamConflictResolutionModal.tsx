/**
 * The Great Garden School OS - Phase 11B
 * Exam Conflict Radar & Resolution Modal
 * Comprehensive conflict detection review, automatic remedies, and audited administrative waivers.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Calendar,
  Clock,
  Building,
  UserCheck,
  Check,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { ExamConflict, WaiveConflictPayload } from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { UserSession } from '../../types/auth';

interface ExamConflictResolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  conflict: ExamConflict;
  onResolved: () => void;
}

export const ExamConflictResolutionModal: React.FC<ExamConflictResolutionModalProps> = ({
  isOpen,
  onClose,
  session,
  conflict,
  onResolved,
}) => {
  const [waiveReason, setWaiveReason] = useState('');
  const [isWaiving, setIsWaiving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleWaive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waiveReason.trim()) {
      setError('A formal justification reason is required to waive an operational conflict.');
      return;
    }

    try {
      setIsWaiving(true);
      examSchedulingService.waiveConflict(
        {
          conflictId: conflict.id,
          reason: waiveReason.trim(),
        },
        session
      );
      onResolved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record waiver.');
    } finally {
      setIsWaiving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Exam Scheduling Conflict Inspector"
      subtitle="Examine conflict root cause, automated fix, or record an authorized administrative waiver"
      size="md"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Conflict Overview Card */}
        <div
          className={`p-4 rounded-xl border ${
            conflict.severity === 'critical'
              ? 'bg-red-50/70 border-red-200'
              : 'bg-amber-50/70 border-amber-200'
          } space-y-2`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert
                className={`w-5 h-5 ${
                  conflict.severity === 'critical' ? 'text-red-600' : 'text-amber-600'
                }`}
              />
              <h4 className="text-xs font-bold text-slate-900">{conflict.title}</h4>
            </div>
            <Badge variant={conflict.severity === 'critical' ? 'red' : 'amber'}>
              {conflict.severity.toUpperCase()}
            </Badge>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">{conflict.description}</p>

          <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
            <div>
              <span className="font-semibold block text-slate-800">Target Session:</span>
              <span>{conflict.sessionTitle}</span>
            </div>
            <div>
              <span className="font-semibold block text-slate-800">Conflict Date:</span>
              <span>{conflict.date}</span>
            </div>
          </div>
        </div>

        {/* Recommended Action */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
          <p className="font-bold text-slate-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Recommended Corrective Action
          </p>
          <p className="text-slate-600">
            {conflict.type === 'INVIGILATOR_LEAVE' &&
              'Reassign invigilation duty to a standby faculty member or department relief invigilator.'}
            {conflict.type === 'ROOM_OVERLAP' &&
              'Reschedule one of the colliding sessions to an alternate examination hall with equivalent seating capacity.'}
            {conflict.type === 'CAPACITY_EXCEEDED' &&
              'Split candidate cohort into two examination halls or reallocate to Main Auditorium Hall A.'}
            {conflict.type === 'STUDENT_OVERLAP' &&
              'Adjust start time or day of the session to guarantee zero overlap for shared cohort students.'}
            {conflict.type === 'HOLIDAY_CONFLICT' &&
              'Shift session to next instructional working day pursuant to institutional academic calendar.'}
            {!['INVIGILATOR_LEAVE', 'ROOM_OVERLAP', 'CAPACITY_EXCEEDED', 'STUDENT_OVERLAP', 'HOLIDAY_CONFLICT'].includes(conflict.type) &&
              'Review operational parameters and adjust session time or room allocation.'}
          </p>
        </div>

        {/* Waive Form */}
        <form onSubmit={handleWaive} className="space-y-3 pt-1">
          <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              Administrative Conflict Waiver & Audit Trail
            </div>
            <p className="text-[11px] text-amber-800">
              Waiving suppresses blocking warnings for publication. A formal audit log entry with your name ({session.fullName}) will be permanently attached to this assessment schedule.
            </p>
            <div>
              <label className="block text-[10px] font-bold uppercase text-amber-950 mb-1">
                Mandatory Waiver Justification *
              </label>
              <Input
                type="text"
                placeholder="e.g., Authorized by Principal; candidate cohort staggered by 30 mins; alternate room reserved."
                value={waiveReason}
                onChange={(e) => setWaiveReason(e.target.value)}
                className="text-xs bg-white"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <Button type="button" variant="outline" onClick={onClose} disabled={isWaiving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isWaiving}>
              {isWaiving ? 'Recording Waiver...' : 'Record Authorized Waiver'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

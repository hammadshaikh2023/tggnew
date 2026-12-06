/**
 * The Great Garden School OS - Phase 11B
 * Exam Schedule Version Diff & Snapshot Comparator Modal
 * Compares two exam schedule versions side-by-side highlighting additions, moves,
 * room relocations, and invigilator substitutions.
 */

import React, { useState } from 'react';
import {
  Layers,
  ArrowRight,
  PlusCircle,
  MinusCircle,
  Clock,
  Building,
  UserCheck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { ExamScheduleVersion, VersionDiff } from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';

interface ExamVersionDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  assessmentId: string;
}

export const ExamVersionDiffModal: React.FC<ExamVersionDiffModalProps> = ({
  isOpen,
  onClose,
  assessmentId,
}) => {
  const versions = examSchedulingService.getScheduleVersions(assessmentId);

  const [versionAId, setVersionAId] = useState(versions[1]?.id || versions[0]?.id || '');
  const [versionBId, setVersionBId] = useState(versions[0]?.id || '');

  const versionA = versions.find((v) => v.id === versionAId);
  const versionB = versions.find((v) => v.id === versionBId);

  const diff: VersionDiff =
    versionAId && versionBId
      ? examSchedulingService.compareVersions(versionAId, versionBId)
      : {
          sessionsAdded: [],
          sessionsRemoved: [],
          sessionsMoved: [],
          roomsChanged: [],
          invigilatorsChanged: [],
        };

  const hasChanges =
    diff.sessionsAdded.length > 0 ||
    diff.sessionsRemoved.length > 0 ||
    diff.sessionsMoved.length > 0 ||
    diff.roomsChanged.length > 0 ||
    diff.invigilatorsChanged.length > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Schedule Version Audit & Diff Inspector"
      subtitle="Compare immutable schedule snapshots to verify operational adjustments and change history"
      size="lg"
    >
      <div className="space-y-4">
        {/* Version Pickers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Baseline Version (Earlier)
            </label>
            <Select
              value={versionAId}
              onChange={(e) => setVersionAId(e.target.value)}
              className="w-full text-xs"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  Version {v.versionNumber} — {new Date(v.createdAt).toLocaleDateString()}
                </option>
              ))}
            </Select>
            {versionA && (
              <p className="text-[11px] text-slate-600 mt-1.5 italic">
                "{versionA.changeSummary}"
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Comparison Version (Target / Latest)
            </label>
            <Select
              value={versionBId}
              onChange={(e) => setVersionBId(e.target.value)}
              className="w-full text-xs"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  Version {v.versionNumber} — {new Date(v.createdAt).toLocaleDateString()}
                </option>
              ))}
            </Select>
            {versionB && (
              <p className="text-[11px] text-slate-600 mt-1.5 italic">
                "{versionB.changeSummary}"
              </p>
            )}
          </div>
        </div>

        {/* Diff Content */}
        {!hasChanges ? (
          <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-800">Identical Schedule Snapshots</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              There are no detectable modifications between Version {versionA?.versionNumber} and Version {versionB?.versionNumber}.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Added Sessions */}
            {diff.sessionsAdded.length > 0 && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1 text-xs">
                <p className="font-bold text-emerald-950 flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4 text-emerald-600" />
                  Sessions Added in Target Version ({diff.sessionsAdded.length})
                </p>
                <div className="space-y-1 pt-1">
                  {diff.sessionsAdded.map((s) => (
                    <div
                      key={s.id}
                      className="p-2 bg-white rounded border border-emerald-200 flex justify-between items-center"
                    >
                      <span className="font-semibold text-emerald-900">
                        {s.subjectName} ({s.componentName || s.subjectCode})
                      </span>
                      <Badge variant="emerald">
                        {s.sessionDate} • {s.startTime}–{s.endTime}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shifted / Moved Sessions */}
            {diff.sessionsMoved.length > 0 && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl space-y-1 text-xs">
                <p className="font-bold text-blue-950 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-600" />
                  Sessions Rescheduled / Shifted ({diff.sessionsMoved.length})
                </p>
                <div className="space-y-1 pt-1">
                  {diff.sessionsMoved.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-white rounded border border-blue-200 flex justify-between items-center"
                    >
                      <span className="font-semibold text-blue-900">{m.session.subjectName}</span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-slate-400 line-through">{m.oldDate}</span>
                        <ArrowRight className="w-3 h-3 text-blue-500" />
                        <span className="font-bold text-blue-800">{m.newDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Room Relocations */}
            {diff.roomsChanged.length > 0 && (
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl space-y-1 text-xs">
                <p className="font-bold text-purple-950 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-purple-600" />
                  Examination Hall / Room Relocations ({diff.roomsChanged.length})
                </p>
                <div className="space-y-1 pt-1">
                  {diff.roomsChanged.map((r, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-white rounded border border-purple-200 flex justify-between items-center"
                    >
                      <span className="font-semibold text-purple-900">{r.sessionTitle}</span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-slate-400 line-through">{r.oldRoom}</span>
                        <ArrowRight className="w-3 h-3 text-purple-500" />
                        <span className="font-bold text-purple-800">{r.newRoom}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Invigilator Changes */}
            {diff.invigilatorsChanged.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-xs">
                <p className="font-bold text-amber-950 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-amber-600" />
                  Faculty Invigilator Substitutions ({diff.invigilatorsChanged.length})
                </p>
                <div className="space-y-1 pt-1">
                  {diff.invigilatorsChanged.map((i, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-white rounded border border-amber-200 flex justify-between items-center"
                    >
                      <span className="font-semibold text-amber-900">{i.sessionTitle}</span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-slate-400 line-through">{i.oldInvigilator}</span>
                        <ArrowRight className="w-3 h-3 text-amber-500" />
                        <span className="font-bold text-amber-800">{i.newInvigilator}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            Close Inspector
          </Button>
        </div>
      </div>
    </Modal>
  );
};

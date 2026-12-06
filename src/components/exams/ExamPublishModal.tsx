/**
 * The Great Garden School OS - Phase 11B
 * Exam Schedule Publishing & Readiness Verification Modal
 * Validates 6-point readiness checklist, builds immutable version snapshot,
 * and authorizes timetable release to student and parent portals.
 */

import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  ShieldCheck,
  Calendar,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ExamReadinessResult, ExamScheduleVersion } from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { assessmentService } from '../../services/exams/assessmentService';
import { UserSession } from '../../types/auth';

interface ExamPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  assessmentId: string;
  onPublished: (version: ExamScheduleVersion) => void;
}

export const ExamPublishModal: React.FC<ExamPublishModalProps> = ({
  isOpen,
  onClose,
  session,
  assessmentId,
  onPublished,
}) => {
  const assessment = assessmentService.getAssessmentById(assessmentId);
  const readiness: ExamReadinessResult = examSchedulingService.evaluateAssessmentReadiness(assessmentId);

  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePublish = () => {
    if (!readiness.isReady) {
      setError('Cannot publish schedule until all blocking validation criteria are satisfied.');
      return;
    }

    try {
      setIsPublishing(true);
      const version = examSchedulingService.publishSchedule(assessmentId, session);
      onPublished(version);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to publish schedule.');
    } finally {
      setIsPublishing(false);
    }
  };

  const checks = [
    {
      title: 'Complete Curriculum Scheduling',
      description: 'All assessment subjects and components have assigned date and timing windows.',
      passed: readiness.details.allSubjectsScheduled,
    },
    {
      title: 'Examination Hall & Room Allocations',
      description: 'Physical campus rooms are allocated with verified capacity limits.',
      passed: readiness.details.allRoomsAllocated,
    },
    {
      title: 'Faculty Invigilator Coverage',
      description: 'Primary invigilators are appointed for all examination halls.',
      passed: readiness.details.allInvigilatorsAssigned,
    },
    {
      title: 'Candidate Seating Plans',
      description: 'Desk numbers and seating grids have been compiled for all rooms.',
      passed: readiness.details.seatingGenerated,
    },
    {
      title: 'Conflict Radar Clearance',
      description: 'Zero unresolved critical room, student, or invigilator leave collisions.',
      passed: readiness.details.zeroCriticalConflicts,
    },
    {
      title: 'Candidate Enrollment Verification',
      description: 'Eligible student cohort lists are confirmed against academic rosters.',
      passed: readiness.details.studentEligibilityConfirmed,
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Publish Official Examination Schedule"
      subtitle={`Authorizing formal schedule release for ${assessment?.name || 'Assessment'}`}
      size="md"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Readiness Score Card */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">Pre-Publication Readiness Score</span>
            <span
              className={`font-black text-sm ${
                readiness.isReady ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {readiness.overallScore}% Completed
            </span>
          </div>

          <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                readiness.isReady
                  ? 'bg-emerald-600'
                  : readiness.overallScore > 60
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${readiness.overallScore}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-500">
            {readiness.passedChecks} of {readiness.totalChecks} operational criteria met.
          </p>
        </div>

        {/* Checklist */}
        <div className="space-y-2 divide-y divide-slate-100">
          {checks.map((c, idx) => (
            <div key={idx} className="pt-2 flex items-start gap-2.5 text-xs">
              {c.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p
                  className={`font-semibold ${
                    c.passed ? 'text-slate-800' : 'text-red-700'
                  }`}
                >
                  {c.title}
                </p>
                <p className="text-[11px] text-slate-500">{c.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Blocking Errors if any */}
        {readiness.blockingErrors.length > 0 && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-1 text-xs text-red-800">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              Publication Blockers:
            </p>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-red-700">
              {readiness.blockingErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Warnings if any */}
        {readiness.warnings.length > 0 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-xs text-amber-800">
            <p className="font-bold flex items-center gap-1.5">
              <Info className="w-4 h-4 text-amber-600" />
              Advisory Notices (Non-Blocking):
            </p>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-700">
              {readiness.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Publication Consequence Notice */}
        {readiness.isReady && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1 text-xs text-emerald-900">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Ready for Official Release
            </p>
            <p className="text-[11px] text-emerald-800">
              Publishing will capture an immutable version snapshot, lock operational editing, and release student hall tickets to candidate and parent accounts.
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose} disabled={isPublishing}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handlePublish}
            disabled={!readiness.isReady || isPublishing}
          >
            {isPublishing ? 'Publishing Schedule...' : 'Formally Publish Schedule'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

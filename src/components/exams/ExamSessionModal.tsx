/**
 * The Great Garden School OS - Phase 11B
 * Exam Session Creator & Duration Override Modal
 */

import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  BookOpen,
  Building,
  AlertTriangle,
  Info,
  ShieldCheck,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { ExamSession, CreateExamSessionPayload } from '../../types/examScheduling';
import { examSchedulingService } from '../../services/exams/examSchedulingService';
import { assessmentService } from '../../services/exams/assessmentService';
import { UserSession } from '../../types/auth';

interface ExamSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  existingSession?: ExamSession | null;
  onSaved: (savedSession: ExamSession) => void;
}

export const ExamSessionModal: React.FC<ExamSessionModalProps> = ({
  isOpen,
  onClose,
  session,
  existingSession,
  onSaved,
}) => {
  const assessments = assessmentService.getAssessments();
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(
    existingSession?.assessmentId || assessments[0]?.id || ''
  );

  const selectedAssessment = assessments.find((a) => a.id === selectedAssessmentId);
  const subjects = selectedAssessment?.subjects || [];

  const [selectedSubjectId, setSelectedSubjectId] = useState(
    existingSession?.subjectId || subjects[0]?.subjectId || ''
  );

  const selectedSubject = subjects.find((s) => s.subjectId === selectedSubjectId);
  const components = selectedSubject?.components || [];

  const [selectedComponentId, setSelectedComponentId] = useState(
    existingSession?.componentId || (components[0]?.id || '')
  );

  const selectedComponent = components.find((c) => c.id === selectedComponentId);

  const [sessionDate, setSessionDate] = useState(
    existingSession?.sessionDate || new Date().toISOString().split('T')[0]
  );
  const [startTime, setStartTime] = useState(existingSession?.startTime || '09:00');
  const [durationMinutes, setDurationMinutes] = useState(
    existingSession?.durationMinutes || selectedComponent?.duration || 90
  );
  const [sessionType, setSessionType] = useState<'written' | 'practical' | 'oral' | 'online'>(
    existingSession?.sessionType || 'written'
  );
  const [specialInstructions, setSpecialInstructions] = useState(
    existingSession?.specialInstructions || ''
  );

  // Duration Override Controls
  const standardDuration = selectedComponent?.duration || 90;
  const isDurationOverridden = durationMinutes !== standardDuration;
  const [durationOverrideReason, setDurationOverrideReason] = useState(
    existingSession?.durationOverrideReason || ''
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const computedEndTime = examSchedulingService.calculateEndTime(startTime, durationMinutes);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedAssessment) {
      setError('Please select an assessment.');
      return;
    }
    if (!selectedSubject) {
      setError('Please select a subject.');
      return;
    }
    if (!sessionDate) {
      setError('Please select an examination date.');
      return;
    }
    if (isDurationOverridden && !durationOverrideReason.trim()) {
      setError('A formal justification reason is required whenever standard duration is overridden.');
      return;
    }

    try {
      setIsSubmitting(true);

      if (existingSession) {
        const updated = examSchedulingService.updateSession(
          existingSession.id,
          {
            sessionDate,
            startTime,
            durationMinutes,
            originalDurationMinutes: standardDuration,
            durationOverrideReason: isDurationOverridden ? durationOverrideReason : undefined,
            durationOverrideAuthorizedBy: isDurationOverridden ? session.fullName : undefined,
            sessionType,
            specialInstructions,
          },
          session
        );
        onSaved(updated);
      } else {
        const payload: CreateExamSessionPayload = {
          organizationId: session.organizationId,
          campusId: session.campusId || 'campus_tgg_main',
          academicYearId: selectedAssessment.academicYearId,
          termId: selectedAssessment.termId,
          assessmentId: selectedAssessment.id,
          assessmentName: selectedAssessment.name,
          assessmentCode: selectedAssessment.code,
          subjectId: selectedSubject.subjectId,
          subjectName: selectedSubject.subjectName,
          subjectCode: selectedSubject.subjectCode,
          componentId: selectedComponent?.id,
          componentName: selectedComponent?.name,
          componentCode: selectedComponent?.code,
          classIds: selectedAssessment.classId ? [selectedAssessment.classId] : ['class_grade_10'],
          classNames: selectedAssessment.className ? [selectedAssessment.className] : ['Grade 10'],
          sectionIds: selectedAssessment.sectionIds || ['sec_10_a', 'sec_10_b'],
          sectionNames: selectedAssessment.sectionNames || ['Section 10-A', 'Section 10-B'],
          sessionDate,
          startTime,
          durationMinutes,
          originalDurationMinutes: standardDuration,
          durationOverrideReason: isDurationOverridden ? durationOverrideReason : undefined,
          durationOverrideAuthorizedBy: isDurationOverridden ? session.fullName : undefined,
          sessionType,
          specialInstructions,
        };
        const created = examSchedulingService.createSession(payload, session);
        onSaved(created);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save exam session.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={existingSession ? 'Edit Exam Session' : 'Schedule New Exam Session'}
      subtitle="Define subject timetable slot, duration constraints, and student cohort allocation"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Assessment & Subject Hierarchy */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assessment / Examination Series *
            </label>
            <Select
              value={selectedAssessmentId}
              onChange={(e) => {
                setSelectedAssessmentId(e.target.value);
                const a = assessments.find((asm) => asm.id === e.target.value);
                if (a && a.subjects.length > 0) {
                  setSelectedSubjectId(a.subjects[0].subjectId);
                }
              }}
              disabled={!!existingSession}
              className="w-full text-xs"
            >
              {assessments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.code})
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assessment Subject *
            </label>
            <Select
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                const s = subjects.find((sb) => sb.subjectId === e.target.value);
                if (s && s.components && s.components.length > 0) {
                  setSelectedComponentId(s.components[0].id);
                  setDurationMinutes(s.components[0].duration || 90);
                }
              }}
              disabled={!!existingSession}
              className="w-full text-xs"
            >
              {subjects.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.subjectName} ({s.subjectCode})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Component & Type if applicable */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {components.length > 0 ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paper / Subject Component
              </label>
              <Select
                value={selectedComponentId}
                onChange={(e) => {
                  setSelectedComponentId(e.target.value);
                  const c = components.find((comp) => comp.id === e.target.value);
                  if (c?.duration) setDurationMinutes(c.duration);
                  if (c?.componentType) {
                    setSessionType(
                      c.componentType === 'PRACTICAL'
                        ? 'practical'
                        : c.componentType === 'ORAL'
                        ? 'oral'
                        : 'written'
                    );
                  }
                }}
                className="w-full text-xs"
              >
                {components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}) — {c.duration}m
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Examination Format / Type
              </label>
              <Select
                value={sessionType}
                onChange={(e: any) => setSessionType(e.target.value)}
                className="w-full text-xs"
              >
                <option value="written">Written / Theory Examination</option>
                <option value="practical">Laboratory / Practical Demonstration</option>
                <option value="oral">Oral / Viva Voce Examination</option>
                <option value="online">Computer-Based / Online Test</option>
              </Select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Examination Date *
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <Input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="pl-8 text-xs"
                required
              />
            </div>
          </div>
        </div>

        {/* Time Slot & Duration */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              Timing & Duration Calculator
            </h4>
            <span className="text-[11px] text-slate-500 font-medium">
              Calculated Window: <strong className="text-slate-800">{startTime} – {computedEndTime}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Start Time (24h)
              </label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Duration (Minutes)
              </label>
              <Input
                type="number"
                min={15}
                max={360}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Computed End Time
              </label>
              <Input
                type="time"
                value={computedEndTime}
                disabled
                className="text-xs bg-slate-100 font-bold text-slate-700"
              />
            </div>
          </div>

          {isDurationOverridden && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2 mt-2">
              <div className="flex items-center gap-2 text-amber-800 text-xs font-semibold">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Duration Override Active (Standard: {standardDuration} mins)</span>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-amber-900 uppercase mb-1">
                  Administrative Justification Reason *
                </label>
                <Input
                  type="text"
                  placeholder="e.g., Authorized +15 mins for Extended Reading & Question Analysis"
                  value={durationOverrideReason}
                  onChange={(e) => setDurationOverrideReason(e.target.value)}
                  className="text-xs bg-white"
                  required
                />
              </div>
            </div>
          )}
        </div>

        {/* Candidate Target Banner */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between text-xs text-blue-900">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            <div>
              <p className="font-semibold">Candidate Cohort Allocation</p>
              <p className="text-[11px] text-blue-700">
                {selectedAssessment?.className || 'Grade 10'} •{' '}
                {selectedAssessment?.sectionNames?.join(', ') || 'Section 10-A, Section 10-B'}
              </p>
            </div>
          </div>
          <Badge variant="blue">Eligible: ~34 Students</Badge>
        </div>

        {/* Special Instructions */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Special Examination Instructions & Candidate Logistics
          </label>
          <textarea
            rows={2}
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value)}
            placeholder="e.g., Scientific calculators permitted; formula booklet provided; strictly no smartwatches or digital devices."
            className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting
              ? 'Saving Session...'
              : existingSession
              ? 'Update Exam Session'
              : 'Create Exam Session'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

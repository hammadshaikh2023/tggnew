/**
 * The Great Garden School OS - Teacher Submission Review & Grading Modal (Phase 9B)
 * Comprehensive review workbench featuring student dossier, attempt comparisons,
 * file previews, interactive criterion rubric evaluation, instant letter grade resolution,
 * structured pedagogical feedback, confidential private notes, and grade corrections.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Award,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ExternalLink,
  Lock,
  MessageSquare,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Send,
  History,
  Info,
  Clock,
  User,
  Check,
  Edit3,
} from 'lucide-react';
import { HomeworkModel } from '../../types/homework';
import {
  HomeworkSubmission,
  HomeworkRubric,
  HomeworkRubricScore,
  ClassRosterSubmissionItem,
} from '../../types/homeworkSubmission';
import { homeworkSubmissionService } from '../../services/homework/homeworkSubmissionService';
import { homeworkRubricService } from '../../services/homework/homeworkRubricService';
import { HomeworkGradingService } from '../../services/homework/homeworkGradingService';
import { authService } from '../../services/auth/authService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

interface TeacherSubmissionReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  submissionId: string | null;
  homework: HomeworkModel;
  roster?: ClassRosterSubmissionItem[];
  onNavigateSubmission?: (direction: 'next' | 'prev') => void;
  onGradingComplete?: (updated: HomeworkSubmission) => void;
}

export const TeacherSubmissionReviewModal: React.FC<TeacherSubmissionReviewModalProps> = ({
  isOpen,
  onClose,
  submissionId,
  homework,
  roster = [],
  onNavigateSubmission,
  onGradingComplete,
}) => {
  const session = authService.getSession();
  const [submission, setSubmission] = useState<HomeworkSubmission | null>(null);
  const [selectedAttemptIndex, setSelectedAttemptIndex] = useState<number>(0);
  const [rubric, setRubric] = useState<HomeworkRubric | null>(null);
  const [rubricScores, setRubricScores] = useState<Record<string, { levelId: string; points: number }>>({});

  // Review Form States
  const [marksInput, setMarksInput] = useState<string>('');
  const [generalFeedback, setGeneralFeedback] = useState<string>('');
  const [strengths, setStrengths] = useState<string>('');
  const [improvements, setImprovements] = useState<string>('');
  const [nextSteps, setNextSteps] = useState<string>('');
  const [privateNotes, setPrivateNotes] = useState<string>('');

  // Resubmission Sub-modal state
  const [showResubmissionModal, setShowResubmissionModal] = useState(false);
  const [resubmissionReason, setResubmissionReason] = useState('Key requirements missing');
  const [resubmissionInstructions, setResubmissionInstructions] = useState('');
  const [resubmissionDeadline, setResubmissionDeadline] = useState('');

  // Grade Correction Sub-modal state
  const [showGradeCorrectionModal, setShowGradeCorrectionModal] = useState(false);
  const [correctionReason, setCorrectionReason] = useState('');
  const [newCorrectedMarks, setNewCorrectedMarks] = useState('');

  // Submission / Action states
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Load submission and rubric
  useEffect(() => {
    if (isOpen && submissionId) {
      try {
        const sub = homeworkSubmissionService.getSubmissionById(submissionId, session);
        setSubmission(sub);

        if (sub) {
          setSelectedAttemptIndex(Math.max(0, sub.attempts.length - 1));

          if (sub.finalMarks !== undefined && sub.finalMarks !== null) {
            setMarksInput(sub.finalMarks.toString());
          } else if (sub.latestReview?.marksAwarded !== undefined) {
            setMarksInput(sub.latestReview.marksAwarded.toString());
          } else {
            setMarksInput('');
          }

          if (sub.latestReview?.feedback) {
            setGeneralFeedback(sub.latestReview.feedback.generalFeedback || '');
            setStrengths(sub.latestReview.feedback.strengths || '');
            setImprovements(sub.latestReview.feedback.improvements || '');
            setNextSteps(sub.latestReview.feedback.nextSteps || '');
          } else {
            setGeneralFeedback('');
            setStrengths('');
            setImprovements('');
            setNextSteps('');
          }

          setPrivateNotes(sub.latestReview?.privateNotes || '');

          // Load Rubric
          if (homework.rubricId) {
            const rub = homeworkRubricService.getRubricById(homework.rubricId);
            setRubric(rub || null);

            // Populate rubric scores from existing review snapshot if available
            if (sub.latestReview?.rubricSnapshot?.scores) {
              const scoreMap: Record<string, { levelId: string; points: number }> = {};
              sub.latestReview.rubricSnapshot.scores.forEach((sc) => {
                scoreMap[sc.criterionId] = { levelId: sc.selectedLevelId, points: sc.pointsAwarded };
              });
              setRubricScores(scoreMap);
            }
          }
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to load submission.');
      }
    }
  }, [isOpen, submissionId, homework.rubricId]);

  if (!isOpen || !submissionId) return null;

  const currentAttempt = submission?.attempts[selectedAttemptIndex];
  const maxMarks = homework.maxMarks || 100;
  const numericMarks = parseFloat(marksInput);
  const calculatedPercentage = !isNaN(numericMarks)
    ? HomeworkGradingService.calculatePercentage(numericMarks, maxMarks)
    : 0;
  const calculatedGrade = !isNaN(numericMarks)
    ? HomeworkGradingService.resolveLetterGrade(calculatedPercentage)
    : '—';
  const isPassing = !isNaN(numericMarks)
    ? HomeworkGradingService.isPassingScore(numericMarks, maxMarks, homework.passMarks)
    : true;

  // Handle Rubric Criteria Click
  const handleSelectRubricLevel = (criterionId: string, levelId: string, points: number) => {
    const nextScores = {
      ...rubricScores,
      [criterionId]: { levelId, points },
    };
    setRubricScores(nextScores);

    // Auto-calculate scaled marks
    if (rubric) {
      const scoresArray: HomeworkRubricScore[] = Object.entries(nextScores).map(([critId, val]) => {
        const crit = rubric.criteria.find((c) => c.id === critId);
        const lvl = crit?.levels.find((l) => l.id === (val as { levelId: string; points: number }).levelId);
        return {
          criterionId: critId,
          criterionTitle: crit?.title || '',
          selectedLevelId: (val as { levelId: string; points: number }).levelId,
          selectedLevelName: lvl?.name || '',
          pointsAwarded: (val as { levelId: string; points: number }).points,
          maxPoints: crit?.maxPoints || 5,
        };
      });

      const convertedMarks = homeworkRubricService.convertRubricScoreToMarks(
        scoresArray,
        rubric.totalMaxPoints,
        maxMarks
      );
      setMarksInput(convertedMarks.toString());
    }
  };

  // Quick Score Presets
  const handleQuickPreset = (percentageRatio: number) => {
    const marks = Math.round(maxMarks * percentageRatio);
    setMarksInput(marks.toString());
  };

  // Finalize Grade
  const handleGradeSubmission = async () => {
    setIsSubmittingReview(true);
    setErrorMessage(null);
    try {
      const valMarks = parseFloat(marksInput);
      if (isNaN(valMarks)) {
        throw new Error('Please enter a valid numeric mark.');
      }

      const scoresArray: HomeworkRubricScore[] | undefined = rubric
        ? Object.entries(rubricScores).map(([critId, val]) => {
            const crit = rubric.criteria.find((c) => c.id === critId);
            const lvl = crit?.levels.find((l) => l.id === (val as { levelId: string; points: number }).levelId);
            return {
              criterionId: critId,
              criterionTitle: crit?.title || '',
              selectedLevelId: (val as { levelId: string; points: number }).levelId,
              selectedLevelName: lvl?.name || '',
              pointsAwarded: (val as { levelId: string; points: number }).points,
              maxPoints: crit?.maxPoints || 5,
            };
          })
        : undefined;

      const updated = homeworkSubmissionService.reviewSubmission(
        {
          submissionId: submission!.id,
          action: 'grade',
          marksAwarded: valMarks,
          generalFeedback,
          strengths,
          improvements,
          nextSteps,
          privateNotes,
          rubricScores: scoresArray,
        },
        session
      );

      setSubmission(updated);
      setSuccessToast(`Submission for ${updated.studentName} graded: ${valMarks}/${maxMarks} (${updated.finalGrade})`);
      setTimeout(() => setSuccessToast(null), 3000);

      if (onGradingComplete) onGradingComplete(updated);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to grade submission.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Request Resubmission
  const handleExecuteResubmissionRequest = async () => {
    setIsSubmittingReview(true);
    setErrorMessage(null);
    try {
      const updated = homeworkSubmissionService.reviewSubmission(
        {
          submissionId: submission!.id,
          action: 'request_resubmission',
          generalFeedback: generalFeedback || resubmissionInstructions,
          privateNotes,
          resubmissionReason,
          resubmissionInstructions,
          resubmissionNewDeadline: resubmissionDeadline || undefined,
        },
        session
      );

      setSubmission(updated);
      setShowResubmissionModal(false);
      setSuccessToast(`Resubmission requested for ${updated.studentName}.`);
      setTimeout(() => setSuccessToast(null), 3000);

      if (onGradingComplete) onGradingComplete(updated);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to request resubmission.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Grade Correction Execution
  const handleExecuteGradeCorrection = async () => {
    setIsSubmittingReview(true);
    setErrorMessage(null);
    try {
      const marks = parseFloat(newCorrectedMarks);
      if (isNaN(marks)) {
        throw new Error('Please enter a valid numeric mark for grade correction.');
      }

      const updated = homeworkSubmissionService.correctGrade(
        {
          submissionId: submission!.id,
          newMarks: marks,
          reason: correctionReason,
        },
        session
      );

      setSubmission(updated);
      setMarksInput(marks.toString());
      setShowGradeCorrectionModal(false);
      setCorrectionReason('');
      setSuccessToast(`Grade corrected to ${marks}/${maxMarks} (${updated.finalGrade}).`);
      setTimeout(() => setSuccessToast(null), 3000);

      if (onGradingComplete) onGradingComplete(updated);
    } catch (err: any) {
      setErrorMessage(err.message || 'Grade correction failed.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-7xl max-h-[95vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Top Workbench Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold shrink-0">
              <Award className="w-6 h-6" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                  Review Workbench
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-xs text-slate-300">
                  {homework.subjectName} ({homework.subjectCode})
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-xs text-slate-300">
                  Grade {homework.className} - {homework.sectionName}
                </span>
              </div>
              <h2 className="text-lg font-bold text-white truncate">{homework.title}</h2>
            </div>
          </div>

          {/* Top Actions: Prev / Next Student */}
          <div className="flex items-center gap-2">
            {onNavigateSubmission && roster.length > 1 && (
              <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700">
                <button
                  onClick={() => onNavigateSubmission('prev')}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-700 transition-colors"
                  title="Previous Student"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs px-2 text-slate-300 font-medium">Student Roster</span>
                <button
                  onClick={() => onNavigateSubmission('next')}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-700 transition-colors"
                  title="Next Student"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Messages Bar */}
        {errorMessage && (
          <div className="px-6 py-2.5 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successToast && (
          <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Student Dossier Strip */}
        <div className="px-6 py-3 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between flex-wrap gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <img
              src={submission?.studentAvatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
              alt={submission?.studentName}
              className="w-10 h-10 rounded-full border-2 border-white shadow-sm object-cover"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900">{submission?.studentName}</h3>
                <Badge
                  variant={
                    submission?.status === 'graded'
                      ? 'emerald'
                      : submission?.status === 'resubmission_requested'
                      ? 'amber'
                      : submission?.lateStatus === 'late'
                      ? 'rose'
                      : 'blue'
                  }
                  size="sm"
                >
                  {submission?.status === 'graded'
                    ? `Graded: ${submission.finalMarks}/${maxMarks} (${submission.finalGrade})`
                    : submission?.status === 'resubmission_requested'
                    ? 'Resubmission Requested'
                    : submission?.status === 'submitted'
                    ? 'Submitted (Needs Review)'
                    : submission?.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Adm No: <strong>{submission?.studentAdmissionNumber}</strong> • Roll: <strong>{submission?.studentRollNumber}</strong> • Ref: <code>{submission?.referenceCode}</code>
              </p>
            </div>
          </div>

          {/* Attempt Selector Switcher */}
          {submission?.attempts && submission.attempts.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                <History className="w-3.5 h-3.5" /> Attempts:
              </span>
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                {submission.attempts.map((att, idx) => (
                  <button
                    key={att.id}
                    onClick={() => setSelectedAttemptIndex(idx)}
                    className={cn(
                      'px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer',
                      selectedAttemptIndex === idx
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    )}
                  >
                    Attempt #{att.attemptNumber}
                    {att.lateStatus === 'late' && (
                      <span className="ml-1 text-[10px] text-amber-400 font-normal">[Late]</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Split Workbench Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* ========================================================================= */}
          {/* LEFT PANEL: STUDENT SUBMISSION CONTENT (6 cols) */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 p-6 overflow-y-auto space-y-6 bg-slate-50/50">
            {/* Attempt Details & Timestamp */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-700">
                  Submitted:{' '}
                  <strong>
                    {currentAttempt?.submittedAt ? new Date(currentAttempt.submittedAt).toLocaleString() : 'Draft Only'}
                  </strong>
                </span>
              </div>

              {currentAttempt?.lateStatus === 'late' || currentAttempt?.lateStatus === 'very_late' ? (
                <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-md font-bold text-xs border border-rose-200">
                  <AlertTriangle className="w-3.5 h-3.5" /> Late by {currentAttempt.minutesLate} mins
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md font-bold text-xs border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submitted On Time
                </span>
              )}
            </div>

            {/* Student Note / Comment */}
            {currentAttempt?.studentComment && (
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-950 text-xs space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-blue-600" /> Note from Student:
                </p>
                <p className="text-blue-900 italic pl-5">"{currentAttempt.studentComment}"</p>
              </div>
            )}

            {/* Written Answer Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Written Response / Solutions
                </h4>
                <span className="text-[11px] text-slate-400">
                  {currentAttempt?.textAnswer ? `${currentAttempt.textAnswer.length} characters` : 'No text response'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm text-sm text-slate-800 whitespace-pre-line leading-relaxed font-sans min-h-[140px]">
                {currentAttempt?.textAnswer || (
                  <span className="text-slate-400 italic">Student did not provide written text in this attempt.</span>
                )}
              </div>
            </div>

            {/* Attached Worksheets & Files */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-600" />
                Submitted Files & Artifacts ({currentAttempt?.files?.length || 0})
              </h4>

              {currentAttempt?.files && currentAttempt.files.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentAttempt.files.map((file) => (
                    <a
                      key={file.id}
                      href={file.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 hover:shadow-md transition-all text-left group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {file.mimeCategory?.slice(0, 3) || 'DOC'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 truncate">
                            {file.fileName}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {(file.fileSize / 1024).toFixed(1)} KB • Click to open
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0 ml-2" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic p-3 bg-white rounded-xl border border-slate-200">
                  No files uploaded for this attempt.
                </p>
              )}
            </div>

            {/* External Links */}
            {currentAttempt?.links && currentAttempt.links.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Submitted External Links ({currentAttempt.links.length})
                </h4>
                <div className="space-y-1.5">
                  {currentAttempt.links.map((lnk) => (
                    <a
                      key={lnk.id}
                      href={lnk.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-500 transition-all text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ExternalLink className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-slate-900 truncate">{lnk.title}</span>
                        <span className="text-slate-400 truncate">({lnk.url})</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-2" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Prior Review Feedback History if Multi-Attempt */}
            {submission?.reviewHistory && submission.reviewHistory.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-slate-500" />
                  Previous Feedback Given ({submission.reviewHistory.length}):
                </h4>
                <div className="space-y-2">
                  {submission.reviewHistory.map((rev) => (
                    <div key={rev.id} className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Attempt #{rev.attemptNumber} Review by {rev.reviewerName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(rev.reviewedAt).toLocaleDateString()}
                        </span>
                      </div>
                      {rev.feedback.generalFeedback && (
                        <p className="text-slate-600">{rev.feedback.generalFeedback}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* RIGHT PANEL: ASSESSMENT, RUBRIC SCORING & FEEDBACK WORKSPACE (6 cols) */}
          {/* ========================================================================= */}
          <div className="lg:col-span-6 p-6 overflow-y-auto space-y-6 bg-white">
            {/* Score & Letter Grade Banner */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between flex-wrap gap-4 shadow-md">
              <div className="flex items-center gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Marks Awarded
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={maxMarks}
                      step={0.5}
                      value={marksInput}
                      onChange={(e) => setMarksInput(e.target.value)}
                      placeholder="0"
                      className="w-20 bg-slate-800 text-white font-mono font-bold text-xl px-3 py-1.5 rounded-xl border border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-center"
                    />
                    <span className="text-slate-400 font-bold text-lg">/ {maxMarks}</span>
                  </div>
                </div>

                <div className="h-10 w-px bg-slate-800" />

                <div className="space-y-1 text-center">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Percentage
                  </label>
                  <p className="text-xl font-bold font-mono text-emerald-400">
                    {calculatedPercentage}%
                  </p>
                </div>

                <div className="h-10 w-px bg-slate-800" />

                <div className="space-y-1 text-center">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Letter Grade
                  </label>
                  <p className="text-xl font-bold font-mono text-emerald-400">
                    {calculatedGrade}
                  </p>
                </div>
              </div>

              {/* Grade Correction Button if already finalized */}
              {submission?.finalMarks !== undefined && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNewCorrectedMarks(submission.finalMarks?.toString() || '');
                    setShowGradeCorrectionModal(true);
                  }}
                  className="bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 text-xs gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Correct Grade
                </Button>
              )}
            </div>

            {/* Quick Marks Presets */}
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="text-slate-500 font-semibold">Quick Presets:</span>
              {[
                { label: '100% (A+)', ratio: 1.0 },
                { label: '90% (A-)', ratio: 0.9 },
                { label: '80% (B-)', ratio: 0.8 },
                { label: '75% (C+)', ratio: 0.75 },
                { label: '60% (D)', ratio: 0.6 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => handleQuickPreset(preset.ratio)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Interactive Rubric Evaluator */}
            {rubric && (
              <div className="space-y-3 p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                      Rubric: {rubric.title}
                    </h4>
                  </div>
                  <span className="text-xs font-semibold text-emerald-800">
                    Max: {rubric.totalMaxPoints} pts
                  </span>
                </div>

                <div className="space-y-3">
                  {rubric.criteria.map((crit) => {
                    const selected = rubricScores[crit.id];
                    return (
                      <div key={crit.id} className="p-3 bg-white rounded-xl border border-emerald-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-800">{crit.title}</p>
                          <span className="text-[11px] font-bold text-emerald-700">
                            {selected ? `${selected.points} / ${crit.maxPoints} pts` : `Max ${crit.maxPoints} pts`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">{crit.description}</p>

                        {/* Level Chips */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                          {crit.levels.map((lvl) => {
                            const isSelected = selected?.levelId === lvl.id;
                            return (
                              <button
                                key={lvl.id}
                                onClick={() => handleSelectRubricLevel(crit.id, lvl.id, lvl.points)}
                                className={cn(
                                  'p-2 rounded-lg text-left text-xs transition-all border cursor-pointer',
                                  isSelected
                                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                )}
                              >
                                <p className="font-bold truncate">{lvl.title}</p>
                                <p className={cn('text-[10px]', isSelected ? 'text-emerald-100' : 'text-slate-500')}>
                                  {lvl.points} pts
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pedagogical Feedback Fields */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  General Evaluator Feedback
                </label>
                <textarea
                  value={generalFeedback}
                  onChange={(e) => setGeneralFeedback(e.target.value)}
                  rows={3}
                  placeholder="Provide high-level academic appraisal and qualitative review of the submission..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    Key Strengths Observed
                  </label>
                  <textarea
                    value={strengths}
                    onChange={(e) => setStrengths(e.target.value)}
                    rows={2}
                    placeholder="e.g. Thorough laboratory diagrams, clear step-by-step calculations..."
                    className="w-full rounded-xl border border-emerald-200 bg-emerald-50/20 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Areas for Improvement
                  </label>
                  <textarea
                    value={improvements}
                    onChange={(e) => setImprovements(e.target.value)}
                    rows={2}
                    placeholder="e.g. Include units on final answers, elaborate on reaction rates..."
                    className="w-full rounded-xl border border-amber-200 bg-amber-50/20 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                  Recommended Next Steps / Remediation
                </label>
                <input
                  type="text"
                  value={nextSteps}
                  onChange={(e) => setNextSteps(e.target.value)}
                  placeholder="e.g. Practice Chapter 4 exercises #12-18 before the Friday seminar."
                  className="w-full rounded-xl border border-blue-200 bg-blue-50/20 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Private Faculty Notes (Strictly Hidden from Student and Parent) */}
              <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-slate-600" />
                    Private Faculty Note
                  </label>
                  <span className="text-[10px] text-slate-500 font-semibold bg-white px-2 py-0.5 rounded border border-slate-200">
                    Confidential • Redacted from Student/Parent
                  </span>
                </div>
                <input
                  type="text"
                  value={privateNotes}
                  onChange={(e) => setPrivateNotes(e.target.value)}
                  placeholder="Internal teacher reflection or follow-up note (e.g. Discuss with parent during conference)..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-slate-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowResubmissionModal(true)}
              className="text-amber-700 border-amber-300 hover:bg-amber-50 text-xs gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Request Resubmission
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmittingReview}>
              Close Workbench
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleGradeSubmission}
              disabled={isSubmittingReview || !marksInput.trim()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-bold px-5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmittingReview ? 'Grading...' : 'Save & Finalize Grade'}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* RESUBMISSION REQUEST MODAL */}
      {showResubmissionModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Request Resubmission from Student
              </h3>
              <p className="text-xs text-slate-500">
                Allow <strong>{submission?.studentName}</strong> to submit a revised attempt.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Reason for Request:</label>
                <select
                  value={resubmissionReason}
                  onChange={(e) => setResubmissionReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="Key requirements missing">Key requirements missing</option>
                  <option value="File format corrupted or unreadable">File format corrupted or unreadable</option>
                  <option value="Needs substantial corrections in calculations">Needs substantial corrections in calculations</option>
                  <option value="Plagiarism / Academic integrity check">Plagiarism / Academic integrity check</option>
                  <option value="Other faculty guidance">Other faculty guidance</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Specific Instructions for Next Attempt:</label>
                <textarea
                  value={resubmissionInstructions}
                  onChange={(e) => setResubmissionInstructions(e.target.value)}
                  rows={3}
                  placeholder="Tell student exactly what to revise before resubmitting..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Extended Resubmission Deadline (Optional):</label>
                <input
                  type="datetime-local"
                  value={resubmissionDeadline}
                  onChange={(e) => setResubmissionDeadline(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setShowResubmissionModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteResubmissionRequest}
                className="bg-amber-600 hover:bg-amber-700 text-white"
              >
                Send Request
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* GRADE CORRECTION AUDITED MODAL */}
      {showGradeCorrectionModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto">
              <Edit3 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Audited Grade Correction
              </h3>
              <p className="text-xs text-slate-500">
                Modifying finalized marks for <strong>{submission?.studentName}</strong>
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
              <span className="text-slate-500">Current Final Marks:</span>
              <strong className="text-slate-900 font-mono text-sm">{submission?.finalMarks} / {maxMarks} ({submission?.finalGrade})</strong>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">New Corrected Marks:</label>
                <input
                  type="number"
                  min={0}
                  max={maxMarks}
                  value={newCorrectedMarks}
                  onChange={(e) => setNewCorrectedMarks(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Audit Reason for Correction:</label>
                <textarea
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  rows={3}
                  placeholder="e.g. Re-evaluated laboratory step 3 per student explanation..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setShowGradeCorrectionModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteGradeCorrection}
                disabled={!newCorrectedMarks || !correctionReason.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Apply Audited Correction
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  Send,
  Clipboard,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  AlertCircle,
  FileEdit,
  History,
  TrendingUp,
  Clock,
  User,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  AttendanceEligibilityStatus,
  BulkMarksRow,
  MarkLifecycleStatus,
  MarksSheetSummary,
  MarksStatisticalAnomaly,
  StudentComponentMark,
} from '../../types/marks';
import { marksService } from '../../services/exams/marksService';
import { assessmentService } from '../../services/exams/assessmentService';
import { MarksCalculationEngine } from '../../services/exams/marksCalculationEngine';
import { gradingSchemeService } from '../../services/exams/gradingSchemeService';
import { UserSession } from '../../types/auth';
import { MarksBulkPasteModal } from './MarksBulkPasteModal';
import { MarksCorrectionsModal } from './MarksCorrectionsModal';
import { MarksPrintView } from './MarksPrintView';
import { useToast } from '../ui/Toast';

interface MarksEntryRegisterProps {
  session: UserSession;
  initialAssessmentId?: string;
  initialSubjectId?: string;
  initialComponentId?: string;
}

export const MarksEntryRegister: React.FC<MarksEntryRegisterProps> = ({
  session,
  initialAssessmentId,
  initialSubjectId,
  initialComponentId,
}) => {
  const [assessments, setAssessments] = useState(assessmentService.getAssessments());
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(
    initialAssessmentId || assessments[0]?.id || ''
  );
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialSubjectId || '');
  const [selectedComponentId, setSelectedComponentId] = useState<string>(initialComponentId || '');

  const [registerMarks, setRegisterMarks] = useState<StudentComponentMark[]>([]);
  const [summary, setSummary] = useState<MarksSheetSummary | null>(null);
  const [anomalies, setAnomalies] = useState<MarksStatisticalAnomaly[]>([]);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'>('IDLE');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const { success, error: showError, warning } = useToast();

  // Modals state
  const [bulkPasteOpen, setBulkPasteOpen] = useState(false);
  const [correctionModalMark, setCorrectionModalMark] = useState<StudentComponentMark | null>(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const isReviewerOrAdmin =
    session.primaryRole === 'super_admin' ||
    session.primaryRole === 'school_admin' ||
    session.primaryRole === 'principal' ||
    session.activeRole === 'super_admin' ||
    session.activeRole === 'school_admin' ||
    session.activeRole === 'principal';

  // Selected assessment object
  const currentAssessment = assessments.find((a) => a.id === selectedAssessmentId);
  const subjects = currentAssessment?.subjects.filter((s) => s.included) || [];
  const currentSubject = subjects.find((s) => s.subjectId === selectedSubjectId);
  const components = currentSubject?.componentMode === 'WITH_COMPONENTS' ? currentSubject.components || [] : [];
  const currentComponent = components.find((c) => c.id === selectedComponentId);

  const maximumMarks = currentComponent?.maximumMarks || currentSubject?.maximumMarks || 100;
  const passingMarks = currentComponent?.passingMarks || currentSubject?.passingMarks || 40;

  // Set initial subject and component if not selected
  useEffect(() => {
    if (subjects.length > 0 && !subjects.some((s) => s.subjectId === selectedSubjectId)) {
      setSelectedSubjectId(subjects[0].subjectId);
    }
  }, [selectedAssessmentId, subjects]);

  useEffect(() => {
    if (components.length > 0 && !components.some((c) => c.id === selectedComponentId)) {
      setSelectedComponentId(components[0].id);
    } else if (components.length === 0) {
      setSelectedComponentId('');
    }
  }, [selectedSubjectId, components]);

  // Load register data
  const loadRegister = () => {
    if (!selectedAssessmentId || !selectedSubjectId) return;

    const marks = marksService.getMarksForRegister({
      assessmentId: selectedAssessmentId,
      subjectId: selectedSubjectId,
      componentId: selectedComponentId || undefined,
      classId: currentAssessment?.classId,
    });
    setRegisterMarks(marks);

    const sum = marksService.getMarksSheetSummary({
      assessmentId: selectedAssessmentId,
      subjectId: selectedSubjectId,
      componentId: selectedComponentId || undefined,
      classId: currentAssessment?.classId,
    });
    setSummary(sum);

    const anoms = marksService.getStatisticalAnomalies(
      selectedAssessmentId,
      selectedSubjectId,
      selectedComponentId || undefined
    );
    setAnomalies(anoms);
  };

  useEffect(() => {
    loadRegister();
  }, [selectedAssessmentId, selectedSubjectId, selectedComponentId]);

  useEffect(() => {
    const unsub = marksService.subscribe(loadRegister);
    return () => unsub();
  }, [selectedAssessmentId, selectedSubjectId, selectedComponentId]);

  // Handle Mark value change
  const handleMarkChange = (markId: string, valStr: string) => {
    const markIndex = registerMarks.findIndex((m) => m.id === markId);
    if (markIndex === -1) return;

    const newMarks = [...registerMarks];
    const item = { ...newMarks[markIndex] };

    const errors = { ...validationErrors };

    if (valStr.trim() === '') {
      item.rawMarks = undefined;
      item.percentage = undefined;
      item.gradeCode = undefined;
      item.isPassing = undefined;
      delete errors[markId];
    } else {
      const num = parseFloat(valStr);
      if (isNaN(num)) {
        errors[markId] = 'Invalid number';
      } else if (num < 0) {
        errors[markId] = 'Cannot be negative';
      } else if (num > maximumMarks) {
        errors[markId] = `Exceeds max (${maximumMarks})`;
      } else {
        delete errors[markId];
        item.rawMarks = num;

        // Recalculate live
        const scheme = gradingSchemeService.getGradingSchemeById(currentAssessment?.gradingSchemeId || '');
        item.percentage = MarksCalculationEngine.calculatePercentage(num, maximumMarks);
        const resolvedGrade = MarksCalculationEngine.resolveGradeBand(item.percentage, scheme);
        item.gradeCode = resolvedGrade.gradeCode;
        item.gradeName = resolvedGrade.gradeName;
        item.gradePoint = resolvedGrade.gradePoint;
        item.isPassing = num >= passingMarks && resolvedGrade.isPassing;
      }
    }

    newMarks[markIndex] = item;
    setRegisterMarks(newMarks);
    setValidationErrors(errors);
  };

  // Handle Attendance status toggle
  const handleAttendanceChange = (markId: string, status: AttendanceEligibilityStatus) => {
    const markIndex = registerMarks.findIndex((m) => m.id === markId);
    if (markIndex === -1) return;

    const newMarks = [...registerMarks];
    const item = { ...newMarks[markIndex] };
    item.attendanceStatus = status;

    if (status === 'ABSENT') {
      item.rawMarks = undefined;
      item.percentage = undefined;
      item.gradeCode = 'AB';
      item.isPassing = false;
    } else if (status === 'EXCUSED') {
      item.rawMarks = undefined;
      item.percentage = undefined;
      item.gradeCode = 'EXC';
      item.isPassing = true;
    } else if (status === 'EXEMPT') {
      item.rawMarks = undefined;
      item.percentage = undefined;
      item.gradeCode = 'EXM';
      item.isPassing = true;
    }

    newMarks[markIndex] = item;
    setRegisterMarks(newMarks);
  };

  // Remarks change
  const handleRemarksChange = (markId: string, remarks: string) => {
    const markIndex = registerMarks.findIndex((m) => m.id === markId);
    if (markIndex === -1) return;

    const newMarks = [...registerMarks];
    newMarks[markIndex].teacherRemarks = remarks;
    setRegisterMarks(newMarks);
  };

  // Save Draft action
  const handleSaveDraft = () => {
    setSaveStatus('SAVING');
    const res = marksService.saveMarksDraft(registerMarks, session);
    if (res.success) {
      setSaveStatus('SAVED');
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      success('Draft saved', 'Student marks saved to draft register.');
      setTimeout(() => setSaveStatus('IDLE'), 2500);
      loadRegister();
    } else {
      setSaveStatus('ERROR');
      showError('Save error', res.errors.join(' '));
    }
  };

  // Submit Marks for review
  const handleSubmitMarks = () => {
    const unentered = registerMarks.filter((m) => m.attendanceStatus === 'PRESENT' && m.rawMarks === undefined);
    if (unentered.length > 0) {
      showError(
        'Incomplete mark sheet',
        `${unentered.length} student(s) marked Present have no entered score.`
      );
      return;
    }
    setConfirmSubmitOpen(true);
  };

  const confirmSubmitMarks = () => {
    setConfirmSubmitOpen(false);
    // Save draft first
    marksService.saveMarksDraft(registerMarks, session);

    const res = marksService.submitMarks(
      {
        assessmentId: selectedAssessmentId,
        subjectId: selectedSubjectId,
        componentId: selectedComponentId || undefined,
        classId: currentAssessment?.classId,
      },
      session
    );

    if (res.success) {
      success('Mark sheet submitted', `Submitted ${res.submittedCount} marks for Exam Controller review.`);
      loadRegister();
    } else {
      showError('Submission error', res.errors.join(', '));
    }
  };

  // Bulk Quick helpers
  const handleMarkAllPresent = () => {
    const updated = registerMarks.map((m) => ({
      ...m,
      attendanceStatus: 'PRESENT' as AttendanceEligibilityStatus,
    }));
    setRegisterMarks(updated);
  };

  const handleMarkRemainingAbsent = () => {
    const updated = registerMarks.map((m) => {
      if (m.rawMarks === undefined && m.attendanceStatus === 'PRESENT') {
        return {
          ...m,
          attendanceStatus: 'ABSENT' as AttendanceEligibilityStatus,
          gradeCode: 'AB',
          isPassing: false,
        };
      }
      return m;
    });
    setRegisterMarks(updated);
  };

  const handleFillPassingMarks = () => {
    const updated = registerMarks.map((m) => {
      if (m.attendanceStatus === 'PRESENT' && m.rawMarks === undefined) {
        const scheme = gradingSchemeService.getGradingSchemeById(currentAssessment?.gradingSchemeId || '');
        const pct = MarksCalculationEngine.calculatePercentage(passingMarks, maximumMarks);
        const resolved = MarksCalculationEngine.resolveGradeBand(pct, scheme);
        return {
          ...m,
          rawMarks: passingMarks,
          percentage: pct,
          gradeCode: resolved.gradeCode,
          isPassing: true,
        };
      }
      return m;
    });
    setRegisterMarks(updated);
  };

  // Bulk Paste callback
  const handleApplyBulkPaste = (rows: BulkMarksRow[]) => {
    const res = marksService.bulkImportMarks(
      rows,
      {
        assessmentId: selectedAssessmentId,
        subjectId: selectedSubjectId,
        componentId: selectedComponentId || undefined,
        classId: currentAssessment?.classId || 'class_grade_10',
        sectionId: 'sec_10a',
      },
      session
    );

    if (res.success) {
      success('Bulk scores imported', `Applied ${res.importedCount} scores from spreadsheet paste.`);
      loadRegister();
    } else {
      warning('Import completed with warnings', res.errors.join(' '));
      loadRegister();
    }
  };

  // Keyboard navigation between rows
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, currentIndex: number) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = currentIndex + 1;
      if (nextIndex < registerMarks.length) {
        const nextId = registerMarks[nextIndex].id;
        inputRefs.current[nextId]?.focus();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = currentIndex - 1;
      if (prevIndex >= 0) {
        const prevId = registerMarks[prevIndex].id;
        inputRefs.current[prevId]?.focus();
      }
    }
  };

  const isSheetLocked = summary?.overallStatus === 'LOCKED';
  const isSheetSubmitted = summary?.overallStatus === 'SUBMITTED' || summary?.overallStatus === 'APPROVED';

  return (
    <div className="space-y-6">
      {/* Top Selector Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Assessment Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Assessment
            </label>
            <select
              value={selectedAssessmentId}
              onChange={(e) => setSelectedAssessmentId(e.target.value)}
              className="text-xs font-semibold p-2 border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-indigo-500 max-w-xs truncate"
            >
              {assessments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.className})
                </option>
              ))}
            </select>
          </div>

          {/* Subject Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Subject
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="text-xs font-semibold p-2 border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-indigo-500 max-w-xs truncate"
            >
              {subjects.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.subjectName} ({s.subjectCode})
                </option>
              ))}
            </select>
          </div>

          {/* Component Selector (if applicable) */}
          {components.length > 0 && (
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Paper Component
              </label>
              <select
                value={selectedComponentId}
                onChange={(e) => setSelectedComponentId(e.target.value)}
                className="text-xs font-semibold p-2 border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-indigo-500 max-w-xs truncate"
              >
                {components.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (Max {c.maximumMarks}, Pass {c.passingMarks})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setBulkPasteOpen(true)}
            disabled={isSheetLocked}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Clipboard className="w-3.5 h-3.5" /> Bulk Paste
          </button>

          <button
            onClick={() => setPrintModalOpen(true)}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Sheet
          </button>

          <button
            onClick={() => {
              const csv = marksService.exportMarksRegisterCsv({
                assessmentId: selectedAssessmentId,
                subjectId: selectedSubjectId,
                componentId: selectedComponentId || undefined,
              });
              const blob = new Blob([csv], { type: 'text/csv' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `marks_register_${selectedSubjectId}.csv`;
              a.click();
            }}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* Sheet Summary Banner & Metrics */}
      {summary && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-500 block">Register Status</span>
              <span
                className={`inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded-full text-[11px] ${
                  summary.overallStatus === 'LOCKED'
                    ? 'bg-slate-800 text-white'
                    : summary.overallStatus === 'APPROVED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : summary.overallStatus === 'SUBMITTED'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                {summary.overallStatus === 'LOCKED' && <Lock className="w-3 h-3" />}
                {summary.overallStatus}
              </span>
            </div>

            <div className="border-l border-slate-200 pl-4">
              <span className="text-slate-500 block">Enrolled Roster</span>
              <strong className="text-slate-800 text-sm font-mono">{summary.totalEligible} Students</strong>
            </div>

            <div className="border-l border-slate-200 pl-4">
              <span className="text-slate-500 block">Entered</span>
              <strong className="text-slate-800 text-sm font-mono">{summary.enteredCount} ({summary.completionPercentage}%)</strong>
            </div>

            <div className="border-l border-slate-200 pl-4">
              <span className="text-slate-500 block">Mean Score</span>
              <strong className="text-indigo-700 text-sm font-mono">{summary.averageMarks}%</strong>
            </div>

            <div className="border-l border-slate-200 pl-4">
              <span className="text-slate-500 block">Pass Rate</span>
              <strong className="text-emerald-700 text-sm font-mono">{summary.passRate}%</strong>
            </div>
          </div>

          {/* Save Draft / Submit Controls */}
          <div className="flex items-center gap-3">
            {lastSavedTime && (
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Draft saved at {lastSavedTime}
              </span>
            )}

            {!isSheetLocked && (
              <>
                <button
                  onClick={handleSaveDraft}
                  disabled={saveStatus === 'SAVING'}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saveStatus === 'SAVING' ? 'Saving...' : saveStatus === 'SAVED' ? 'Saved ✓' : 'Save Draft'}
                </button>

                {!isSheetSubmitted && (
                  <button
                    onClick={handleSubmitMarks}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" /> Submit for Review
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Quick Helper Tools Ribbon */}
      {!isSheetLocked && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
          <div className="flex items-center gap-2 text-slate-600 font-medium">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span>Quick Batch Tools:</span>
            <button
              onClick={handleMarkAllPresent}
              className="px-2 py-0.5 bg-white hover:bg-slate-100 border border-slate-200 rounded text-slate-700 font-semibold"
            >
              Mark All Present
            </button>
            <button
              onClick={handleMarkRemainingAbsent}
              className="px-2 py-0.5 bg-white hover:bg-slate-100 border border-slate-200 rounded text-slate-700 font-semibold"
            >
              Mark Remaining Absent
            </button>
            <button
              onClick={handleFillPassingMarks}
              className="px-2 py-0.5 bg-white hover:bg-slate-100 border border-slate-200 rounded text-slate-700 font-semibold"
            >
              Fill Passing Marks ({passingMarks})
            </button>
          </div>

          <div className="text-slate-400 text-[11px]">
            Navigation: Press <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded font-mono">Tab</kbd> or <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded font-mono">Enter</kbd> to jump rows
          </div>
        </div>
      )}

      {/* Main Interactive Gradebook Register Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3.5 w-12">#</th>
                <th className="p-3.5 w-24">Roll No</th>
                <th className="p-3.5">Student Name</th>
                <th className="p-3.5 w-32">Attendance</th>
                <th className="p-3.5 w-36">Raw Score (Max {maximumMarks})</th>
                <th className="p-3.5 w-24">% Score</th>
                <th className="p-3.5 w-24">Grade</th>
                <th className="p-3.5 w-24">Result</th>
                <th className="p-3.5">Instructor Remarks</th>
                <th className="p-3.5 text-right w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {registerMarks.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400">
                    No enrolled students found for this assessment configuration.
                  </td>
                </tr>
              ) : (
                registerMarks.map((m, idx) => {
                  const errorMsg = validationErrors[m.id];
                  const isPresent = m.attendanceStatus === 'PRESENT';
                  const isOutlier = anomalies.some((a) => a.markId === m.id || a.studentId === m.studentId);
                  const isRowLocked = m.isLocked || isSheetLocked;

                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        errorMsg ? 'bg-rose-50/30' : isOutlier ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      {/* Row Index */}
                      <td className="p-3.5 font-mono text-slate-400 text-[11px]">{idx + 1}</td>

                      {/* Roll Number */}
                      <td className="p-3.5 font-mono font-semibold text-slate-800">
                        {m.rollNumber}
                      </td>

                      {/* Student Name */}
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">{m.studentName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">Adm: {m.admissionNumber}</div>
                      </td>

                      {/* Attendance Toggle */}
                      <td className="p-3.5">
                        <select
                          value={m.attendanceStatus}
                          disabled={isRowLocked}
                          onChange={(e) =>
                            handleAttendanceChange(m.id, e.target.value as AttendanceEligibilityStatus)
                          }
                          className={`text-xs p-1.5 font-medium rounded-lg border focus:ring-1 ${
                            m.attendanceStatus === 'PRESENT'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : m.attendanceStatus === 'ABSENT'
                              ? 'bg-rose-50 text-rose-800 border-rose-200 font-bold'
                              : 'bg-amber-50 text-amber-800 border-amber-200 font-bold'
                          }`}
                        >
                          <option value="PRESENT">Present</option>
                          <option value="ABSENT">Absent (AB)</option>
                          <option value="EXCUSED">Excused (EXC)</option>
                          <option value="EXEMPT">Exempt (EXM)</option>
                        </select>
                      </td>

                      {/* Raw Score Input with Inline Validation */}
                      <td className="p-3.5">
                        {isPresent ? (
                          <div>
                            <input
                              ref={(el) => (inputRefs.current[m.id] = el)}
                              type="number"
                              step="0.5"
                              min="0"
                              max={maximumMarks}
                              value={m.rawMarks !== undefined ? m.rawMarks : ''}
                              disabled={isRowLocked}
                              onChange={(e) => handleMarkChange(m.id, e.target.value)}
                              onKeyDown={(e) => handleKeyDown(e, idx)}
                              placeholder={`0 - ${maximumMarks}`}
                              className={`w-28 text-xs font-mono font-bold p-2 border rounded-lg focus:ring-2 ${
                                errorMsg
                                  ? 'border-rose-400 bg-rose-50 text-rose-800 focus:ring-rose-500'
                                  : 'border-slate-300 bg-white text-slate-800 focus:ring-indigo-500'
                              } disabled:bg-slate-100 disabled:text-slate-500`}
                            />
                            {errorMsg && <p className="text-[10px] text-rose-600 font-medium mt-0.5">{errorMsg}</p>}
                          </div>
                        ) : (
                          <span className="font-mono text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                            {m.attendanceStatus}
                          </span>
                        )}
                      </td>

                      {/* Calculated Percentage */}
                      <td className="p-3.5 font-mono text-xs">
                        {m.percentage !== undefined ? (
                          <span className="font-bold text-slate-800">{m.percentage}%</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Resolved Letter Grade */}
                      <td className="p-3.5">
                        {m.gradeCode ? (
                          <span
                            className={`px-2 py-0.5 rounded font-bold font-mono text-[11px] ${
                              m.isPassing
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {m.gradeCode}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Pass / Fail Status */}
                      <td className="p-3.5 font-semibold text-[11px]">
                        {m.attendanceStatus !== 'PRESENT' ? (
                          <span className="text-slate-400">{m.attendanceStatus}</span>
                        ) : m.isPassing === true ? (
                          <span className="text-emerald-700">PASS</span>
                        ) : m.isPassing === false ? (
                          <span className="text-rose-700">FAIL</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Instructor Remarks */}
                      <td className="p-3.5">
                        <input
                          type="text"
                          value={m.teacherRemarks || ''}
                          disabled={isRowLocked}
                          onChange={(e) => handleRemarksChange(m.id, e.target.value)}
                          placeholder="Optional feedback..."
                          className="w-full text-xs p-1.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
                        />
                      </td>

                      {/* Action Menu (Correction, Override, History) */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {isOutlier && (
                            <span
                              title="Score deviates significantly from class mean"
                              className="p-1 text-amber-600 bg-amber-50 rounded"
                            >
                              <TrendingUp className="w-3.5 h-3.5" />
                            </span>
                          )}

                          <button
                            onClick={() => setCorrectionModalMark(m)}
                            title="Request formal Marks Correction"
                            className="p-1.5 text-slate-400 hover:text-amber-700 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <FileEdit className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Paste Modal */}
      <MarksBulkPasteModal
        isOpen={bulkPasteOpen}
        onClose={() => setBulkPasteOpen(false)}
        maximumMarks={maximumMarks}
        onApply={handleApplyBulkPaste}
      />

      {/* Marks Correction Modal */}
      <MarksCorrectionsModal
        isOpen={correctionModalMark !== null}
        onClose={() => setCorrectionModalMark(null)}
        mark={correctionModalMark}
        onSubmit={(payload) => {
          marksService.requestCorrection(payload, session);
          success('Correction requested', 'Marks correction request submitted for Exam Controller review.');
          loadRegister();
        }}
      />

      {/* Print View Modal */}
      <MarksPrintView
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        summary={summary}
        marks={registerMarks}
      />

      {/* Submit Mark Sheet Confirmation Modal */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Submit Mark Sheet for Review</h3>
            <p className="text-xs text-slate-600">
              Submit this mark sheet for formal Exam Controller review? Regular editing will be locked after submission.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSubmitMarks}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                Submit for Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

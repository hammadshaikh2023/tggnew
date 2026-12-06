import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Minus,
  Layers,
  ChevronRight,
  Sparkles,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  Save,
  X,
  FileText,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  FormativeGradebookRow,
  StudentOutcomeCell,
  MasteryScale,
  OutcomeDomain,
} from '../../../types/learningOutcomes';
import { formativeGradebookService } from '../../../services/lms/formativeGradebookService';
import { competencyEvidenceService } from '../../../services/lms/competencyEvidenceService';

interface FormativeGradebookTabProps {
  session: UserSession;
}

const MASTERY_BADGE_STYLES: Record<MasteryScale, { bg: string; text: string; label: string }> = {
  ADVANCED: { bg: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-800', text: 'text-emerald-800 dark:text-emerald-300', label: 'Advanced' },
  PROFICIENT: { bg: 'bg-indigo-100 dark:bg-indigo-950/70 border-indigo-300 dark:border-indigo-800', text: 'text-indigo-800 dark:text-indigo-300', label: 'Proficient' },
  DEVELOPING: { bg: 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-800', text: 'text-amber-800 dark:text-amber-300', label: 'Developing' },
  EMERGING: { bg: 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800', text: 'text-rose-800 dark:text-rose-300', label: 'Emerging' },
  NOT_ASSESSED: { bg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700', text: 'text-slate-500 dark:text-slate-400', label: 'Not Assessed' },
};

export const FormativeGradebookTab: React.FC<FormativeGradebookTabProps> = ({ session }) => {
  const [gradebookData, setGradebookData] = useState<ReturnType<typeof formativeGradebookService.getGradebook> | null>(null);
  const [selectedSubject, setSelectedSubject] = useState('sub-science-08');
  const [selectedGrade, setSelectedGrade] = useState('grade-08');
  const [searchStudent, setSearchStudent] = useState('');

  // Cell Drawer / Modal
  const [activeCell, setActiveCell] = useState<{
    student: FormativeGradebookRow;
    cell: StudentOutcomeCell;
  } | null>(null);
  const [editLevel, setEditLevel] = useState<MasteryScale>('PROFICIENT');
  const [editPercentage, setEditPercentage] = useState(80);
  const [editFeedback, setEditFeedback] = useState('');

  const loadData = () => {
    const data = formativeGradebookService.getGradebook(
      session.organizationId,
      session.campusId || 'campus-main',
      {
        subjectId: selectedSubject,
        gradeId: selectedGrade,
      }
    );
    setGradebookData(data);
  };

  useEffect(() => {
    loadData();
  }, [session, selectedSubject, selectedGrade]);

  const handleOpenCell = (student: FormativeGradebookRow, cell: StudentOutcomeCell) => {
    setActiveCell({ student, cell });
    setEditLevel(cell.currentLevel === 'NOT_ASSESSED' ? 'PROFICIENT' : cell.currentLevel);
    setEditPercentage(cell.scorePercentage || 75);
    setEditFeedback(cell.latestFeedback);
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCell) return;

    formativeGradebookService.updateOutcomeGrade(
      activeCell.student.studentId,
      activeCell.cell.outcomeId,
      editLevel,
      editPercentage,
      editFeedback,
      session
    );

    setActiveCell(null);
    loadData();
  };

  if (!gradebookData) return null;

  const filteredRows = gradebookData.rows.filter((r) =>
    r.studentName.toLowerCase().includes(searchStudent.toLowerCase()) ||
    r.rollNumber.toLowerCase().includes(searchStudent.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Banner & Class Stats */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Formative Gradebook & Competency Matrix
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Curricular progress matrix tracking authentic student evidence against discrete learning outcomes without global labeling.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              aria-label="Filter by subject"
              className="text-xs font-semibold px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="sub-science-08">Integrated Sciences (Grade 8)</option>
              <option value="sub-math-08">Mathematics (Grade 8)</option>
            </select>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              aria-label="Filter by grade"
              className="text-xs font-semibold px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="grade-08">Grade 8 - Section A</option>
              <option value="grade-07">Grade 7 - Section A</option>
            </select>
          </div>
        </div>

        {/* Aggregate Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-xs text-slate-500 block">Class Progress</span>
            <span className="text-lg font-bold text-slate-900 dark:text-white">
              {gradebookData.classStats.averageProgress}%
            </span>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 block">Advanced Masteries</span>
            <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
              {gradebookData.classStats.masteryBreakdown.ADVANCED}
            </span>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl">
            <span className="text-xs text-indigo-700 dark:text-indigo-400 block">Proficient Masteries</span>
            <span className="text-lg font-bold text-indigo-700 dark:text-indigo-400">
              {gradebookData.classStats.masteryBreakdown.PROFICIENT}
            </span>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl">
            <span className="text-xs text-amber-700 dark:text-amber-400 block">Developing</span>
            <span className="text-lg font-bold text-amber-700 dark:text-amber-400">
              {gradebookData.classStats.masteryBreakdown.DEVELOPING}
            </span>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-xs text-slate-500 block">Total Evidences</span>
            <span className="text-lg font-bold text-slate-700 dark:text-slate-300">
              {gradebookData.classStats.totalEvidencesCollected}
            </span>
          </div>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchStudent}
            onChange={(e) => setSearchStudent(e.target.value)}
            placeholder="Filter students by name or roll number..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Gradebook Matrix Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <th className="py-3.5 px-4 font-bold sticky left-0 bg-slate-50 dark:bg-slate-800 z-10 w-48 border-r border-slate-200 dark:border-slate-700">
                  Student Roster
                </th>
                <th className="py-3.5 px-3 font-bold text-center w-24 border-r border-slate-200 dark:border-slate-700">
                  Progress
                </th>
                {gradebookData.outcomes.map((outc) => (
                  <th
                    key={outc.id}
                    className="py-3.5 px-4 font-bold min-w-[200px] border-r border-slate-200 dark:border-slate-700"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">
                        {outc.code}
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {outc.domain.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] font-normal text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                      {outc.title}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.map((student) => (
                <tr
                  key={student.studentId}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Student Column */}
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xs font-bold shrink-0">
                        {student.studentName.charAt(0)}
                      </div>
                      <div>
                        <span className="block leading-tight">{student.studentName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {student.rollNumber}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Aggregate Progress Bar */}
                  <td className="py-3 px-3 text-center border-r border-slate-200 dark:border-slate-700">
                    <span className="font-bold font-mono text-slate-800 dark:text-slate-200">
                      {student.aggregateProgressPercentage}%
                    </span>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 rounded-full mt-1 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${student.aggregateProgressPercentage}%` }}
                      />
                    </div>
                  </td>

                  {/* Outcome Cells */}
                  {gradebookData.outcomes.map((outc) => {
                    const cell = student.outcomeScores[outc.id];
                    if (!cell) {
                      return (
                        <td key={outc.id} className="py-3 px-3 text-center text-slate-400 border-r border-slate-200 dark:border-slate-700">
                          —
                        </td>
                      );
                    }
                    const badge = MASTERY_BADGE_STYLES[cell.currentLevel];
                    return (
                      <td
                        key={outc.id}
                        onClick={() => handleOpenCell(student, cell)}
                        className="py-2.5 px-3 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors"
                      >
                        <div className={`p-2 rounded-lg border ${badge.bg} flex items-center justify-between gap-2 shadow-2xs`}>
                          <div>
                            <span className={`font-bold text-xs ${badge.text}`}>
                              {badge.label}
                            </span>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {cell.scorePercentage > 0 && (
                                <span className="font-mono font-semibold">{cell.scorePercentage}%</span>
                              )}
                              {cell.evidenceCount > 0 && (
                                <span>{cell.evidenceCount} evd</span>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0">
                            {cell.trend === 'UPWARD' && (
                              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                            )}
                            {cell.trend === 'NEEDS_SUPPORT' && (
                              <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                            )}
                            {cell.trend === 'STABLE' && (
                              <Minus className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CELL DETAIL & EDIT MODAL / DRAWER */}
      {activeCell && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div>
                <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {activeCell.cell.outcomeCode}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {activeCell.student.studentName} — Formative Evaluation
                </h3>
              </div>
              <button
                onClick={() => setActiveCell(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGrade} className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Outcome Context */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {activeCell.cell.outcomeTitle}
                </span>
                <p className="text-[11px] text-slate-500">
                  Pedagogical Domain: <strong>{activeCell.cell.domain.replace('_', ' ')}</strong> | Last Assessed: {activeCell.cell.lastAssessedDate}
                </p>
              </div>

              {/* Linked Evidence Preview */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Connected Authentic Evidence ({activeCell.cell.evidenceIds.length})
                </h4>
                {activeCell.cell.evidenceIds.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No formal evidence uploaded yet. Direct teacher observation calibration applied.</p>
                ) : (
                  <div className="space-y-2">
                    {activeCell.cell.evidenceIds.map((evdId) => {
                      const evd = competencyEvidenceService.getEvidenceById(evdId);
                      if (!evd) return null;
                      return (
                        <div
                          key={evd.id}
                          className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800 dark:text-slate-100">{evd.title}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 font-semibold text-indigo-700 dark:text-indigo-300">
                              {evd.evidenceType}
                            </span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">{evd.observationNotes}</p>
                          {evd.attachments.length > 0 && (
                            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block pt-1">
                              📎 {evd.attachments.length} work sample artifact(s) attached
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Edit Grade & Mastery */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Calibrated Mastery Scale *
                    </label>
                    <select
                      value={editLevel}
                      onChange={(e) => setEditLevel(e.target.value as MasteryScale)}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                    >
                      <option value="ADVANCED">ADVANCED (Exemplary)</option>
                      <option value="PROFICIENT">PROFICIENT (Standard Met)</option>
                      <option value="DEVELOPING">DEVELOPING (Emerging Competency)</option>
                      <option value="EMERGING">EMERGING (Early Progress)</option>
                      <option value="NOT_ASSESSED">NOT ASSESSED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Score Percentage (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editPercentage}
                      onChange={(e) => setEditPercentage(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pedagogical Observation & Formative Feedback
                  </label>
                  <textarea
                    rows={3}
                    value={editFeedback}
                    onChange={(e) => setEditFeedback(e.target.value)}
                    placeholder="Specific growth-oriented observation on this outcome..."
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveCell(null)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  Save Outcome Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

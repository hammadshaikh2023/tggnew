/**
 * The Great Garden School OS - Phase 11D
 * Student Academic Results & Report Card Portal View
 * Enforces strict portal constraint: displays only PUBLISHED results.
 */

import React, { useState, useEffect } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  FileSpreadsheet,
  GraduationCap,
  Info,
  Lock,
  Printer,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { StudentTermResult, StudentTranscript } from '../../../types/results';
import { resultService } from '../../../services/exams/resultService';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Card } from '../../ui/Card';
import { ReportCardPrintModal } from '../../exams/results/ReportCardPrintModal';
import { TranscriptPrintModal } from '../../exams/results/TranscriptPrintModal';

interface StudentResultViewProps {
  studentId?: string;
  studentName?: string;
}

export const StudentResultView: React.FC<StudentResultViewProps> = ({
  studentId = 'std_001',
  studentName = 'Lucas Lawrence',
}) => {
  const [publishedResults, setPublishedResults] = useState<StudentTermResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<StudentTermResult | null>(null);
  const [isPrintReportCardOpen, setIsPrintReportCardOpen] = useState(false);
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [transcript, setTranscript] = useState<StudentTranscript | null>(null);

  const loadStudentData = () => {
    // Queries only published results for this student
    const list = resultService.getPublishedResultsForStudent(studentId);
    setPublishedResults(list);
    if (list.length > 0 && !selectedResult) {
      setSelectedResult(list[0]);
    }
    const tr = resultService.getTranscriptForStudent(studentId);
    setTranscript(tr);
  };

  useEffect(() => {
    loadStudentData();
    const unsub = resultService.subscribe(() => {
      loadStudentData();
    });
    return unsub;
  }, [studentId]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Official Academic Results & Transcripts</h2>
              <p className="text-xs text-slate-500">
                Official institutional grade records verified by the Office of Academic Examination.
              </p>
            </div>
          </div>
        </div>

        {selectedResult && (
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (transcript) setIsTranscriptOpen(true);
              }}
              leftIcon={<GraduationCap className="w-4 h-4 text-purple-600" />}
            >
              Academic Transcript
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsPrintReportCardOpen(true)}
              leftIcon={<Printer className="w-4 h-4" />}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Print Report Card
            </Button>
          </div>
        )}
      </div>

      {/* No Published Results Notice */}
      {publishedResults.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center border border-amber-200">
            <Clock className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-slate-900">Results Pending Official Publication</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Examination marks for the current period are undergoing formal Controller of Examinations verification and grading scheme consolidation. You will receive an instant notification once published.
            </p>
          </div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-mono">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Institutional Security Protocol: Unapproved grades remain confidential</span>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Term Selection Selector (if multiple terms published) */}
          {publishedResults.length > 1 && (
            <div className="flex items-center space-x-2 overflow-x-auto pb-1">
              <span className="text-xs font-bold text-slate-500 uppercase mr-2">Select Term:</span>
              {publishedResults.map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => setSelectedResult(pr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedResult?.id === pr.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                  }`}
                >
                  {pr.periodName} ({pr.academicYearName})
                </button>
              ))}
            </div>
          )}

          {selectedResult && (
            <>
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <Card className="p-4 border-slate-200">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Overall Percentage
                  </span>
                  <span className="text-2xl font-black text-emerald-600 font-mono mt-0.5 block">
                    {selectedResult.overallPercentage}%
                  </span>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Total: {selectedResult.totalRawMarks} / {selectedResult.totalMaxMarks} Marks
                  </span>
                </Card>

                <Card className="p-4 border-slate-200">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Letter Grade & GPA
                  </span>
                  <span className="text-2xl font-black text-purple-700 font-mono mt-0.5 block">
                    {selectedResult.overallGradeCode} ({selectedResult.gpa.toFixed(2)})
                  </span>
                  <span className="text-[11px] text-purple-700 font-medium mt-1 block">
                    Standard 4.0 Scale
                  </span>
                </Card>

                <Card className="p-4 border-slate-200">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Class Standing
                  </span>
                  <span className="text-2xl font-black text-slate-900 font-mono mt-0.5 block">
                    Rank #{selectedResult.rankInClass || 1}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    In {selectedResult.className} ({selectedResult.sectionName})
                  </span>
                </Card>

                <Card className="p-4 border-slate-200">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                    Promotion Status
                  </span>
                  <span className="text-base font-bold text-emerald-700 mt-2 block flex items-center gap-1">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    {selectedResult.passFailStatus}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Earned {selectedResult.earnedCredits} / {selectedResult.totalCredits} Credits
                  </span>
                </Card>
              </div>

              {/* Subject Breakdown Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    Subject-wise Academic Performance Breakdown
                  </h3>
                  <Badge variant="emerald" size="xs">
                    OFFICIALLY PUBLISHED • V{selectedResult.version}.0
                  </Badge>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px] tracking-wider font-bold">
                      <tr>
                        <th className="p-3">Course / Subject</th>
                        <th className="p-3 text-center">Code</th>
                        <th className="p-3 text-center">Credits</th>
                        <th className="p-3 text-right">Max Marks</th>
                        <th className="p-3 text-right">Marks Obtained</th>
                        <th className="p-3 text-right">Score %</th>
                        <th className="p-3 text-center">Letter Grade</th>
                        <th className="p-3 text-center">Grade Point</th>
                        <th className="p-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {selectedResult.subjectResults.map((sub) => (
                        <tr key={sub.subjectId} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-900">
                            {sub.subjectName}
                          </td>
                          <td className="p-3 text-center font-mono text-slate-500">
                            {sub.subjectCode}
                          </td>
                          <td className="p-3 text-center font-semibold text-slate-700">
                            {sub.credits}
                          </td>
                          <td className="p-3 text-right font-mono text-slate-500">
                            {sub.totalMaximumMarks}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">
                            {sub.totalRawMarks}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-700">
                            {sub.percentage}%
                          </td>
                          <td className="p-3 text-center">
                            <span className="font-bold text-purple-700 text-xs px-2 py-0.5 rounded-full bg-purple-50">
                              {sub.gradeCode}
                            </span>
                          </td>
                          <td className="p-3 text-center font-mono font-semibold text-slate-800">
                            {sub.gradePoint.toFixed(1)}
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                sub.isPassing
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {sub.passStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Report Card Modal */}
      <ReportCardPrintModal
        isOpen={isPrintReportCardOpen}
        onClose={() => setIsPrintReportCardOpen(false)}
        result={selectedResult}
      />

      {/* Transcript Modal */}
      <TranscriptPrintModal
        isOpen={isTranscriptOpen}
        onClose={() => setIsTranscriptOpen(false)}
        transcript={transcript}
      />
    </div>
  );
};

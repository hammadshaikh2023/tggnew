/**
 * The Great Garden School OS - Phase 11D
 * Parent Portal - Published Academic Results & Official Report Cards
 * Strictly displays PUBLISHED results with official report card print & transcript modal.
 */

import React, { useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck,
  FileText,
  GraduationCap,
  Printer,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { UserSession } from '../../../types/auth';
import { resultService } from '../../../services/exams/resultService';
import { StudentTermResult, StudentTranscript } from '../../../types/results';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { ReportCardPrintModal } from '../../exams/results/ReportCardPrintModal';
import { TranscriptPrintModal } from '../../exams/results/TranscriptPrintModal';

interface ParentExamsViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentExamsView: React.FC<ParentExamsViewProps> = ({
  child,
  session,
}) => {
  // Query only published results for this child from resultService
  const targetStudentId = child.id === 'std_001' ? 'std_lucas_lawrence' : child.id;
  const publishedResults: StudentTermResult[] = resultService.getPublishedResultsForStudent(targetStudentId);

  // Modal State
  const [selectedResultForPrint, setSelectedResultForPrint] = useState<StudentTermResult | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [selectedTranscript, setSelectedTranscript] = useState<StudentTranscript | null>(null);
  const [isTranscriptModalOpen, setIsTranscriptModalOpen] = useState(false);

  const handleOpenTranscript = () => {
    const tr = resultService.getTranscriptForStudent(targetStudentId);
    if (tr) {
      setSelectedTranscript(tr);
      setIsTranscriptModalOpen(true);
    }
  };

  const handleOpenReportCard = (res: StudentTermResult) => {
    setSelectedResultForPrint(res);
    setIsPrintModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600" />
            Official Academic Results & Grade Reports
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified academic performance records, official report card cards & cumulative transcripts for {child.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenTranscript}
            leftIcon={<GraduationCap className="w-4 h-4 text-purple-600" />}
          >
            Official Transcript
          </Button>

          <Badge variant="emerald" size="sm">
            Cumulative GPA: {child.gpa.toFixed(2)}
          </Badge>
        </div>
      </div>

      {/* No Published Results Notice */}
      {publishedResults.length === 0 ? (
        <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center border border-amber-200">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">No Published Results Currently Available</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Results for current ongoing terms are currently in verification by the Examination Board. Once officially approved and published, they will immediately be accessible here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {publishedResults.map((exam) => (
            <Card key={exam.id} className="overflow-hidden border-slate-200 shadow-xs">
              <CardHeader className="bg-slate-50/80 border-b border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-mono">
                      {exam.periodName} • {exam.academicYearName}
                    </span>
                    {exam.rankInClass && (
                      <Badge variant="purple" size="xs">
                        Class Rank: #{exam.rankInClass}
                      </Badge>
                    )}
                    <span className="text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">
                      {exam.passFailStatus}
                    </span>
                  </div>
                  <CardTitle className="text-base mt-1.5 font-bold text-slate-900">
                    {exam.className} ({exam.sectionName}) — Comprehensive Evaluation
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    Published: {new Date(exam.publishedAt || exam.calculatedAt).toLocaleDateString()} • Version {exam.version}.0
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right mr-1">
                    <p className="text-xl font-black text-emerald-700 font-mono">{exam.overallPercentage}%</p>
                    <span className="text-xs font-bold text-purple-700">
                      Grade: {exam.overallGradeCode} (GPA: {exam.gpa.toFixed(2)})
                    </span>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenReportCard(exam)}
                    leftIcon={<Printer className="w-3.5 h-3.5" />}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    View / Print Report Card
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                {/* Subject Breakdown Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Subject</th>
                        <th className="p-2.5 text-center">Code</th>
                        <th className="p-2.5 text-center">Credits</th>
                        <th className="p-2.5 text-right">Max Marks</th>
                        <th className="p-2.5 text-right">Marks Obtained</th>
                        <th className="p-2.5 text-right">Percentage</th>
                        <th className="p-2.5 text-center">Grade</th>
                        <th className="p-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {exam.subjectResults.map((sub) => (
                        <tr key={sub.subjectId} className="hover:bg-slate-50/60">
                          <td className="p-2.5 font-bold text-slate-900">{sub.subjectName}</td>
                          <td className="p-2.5 font-mono text-slate-400 text-center">{sub.subjectCode}</td>
                          <td className="p-2.5 text-center font-medium">{sub.credits}</td>
                          <td className="p-2.5 text-right font-mono text-slate-500">{sub.totalMaximumMarks}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-900">{sub.totalRawMarks}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-emerald-700">{sub.percentage}%</td>
                          <td className="p-2.5 text-center font-bold text-purple-700">{sub.gradeCode}</td>
                          <td className="p-2.5 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                sub.isPassing ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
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

                {/* Performance Summary Banner */}
                <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-center justify-between text-xs text-emerald-900">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Earned <strong>{exam.earnedCredits}</strong> out of {exam.totalCredits} academic credits this term.
                    </span>
                  </div>
                  <span className="font-semibold text-emerald-800 font-mono">
                    Attendance Record: {exam.attendanceRate || 96.5}%
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Print Report Card Modal */}
      <ReportCardPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          setSelectedResultForPrint(null);
        }}
        result={selectedResultForPrint}
      />

      {/* Print Transcript Modal */}
      <TranscriptPrintModal
        isOpen={isTranscriptModalOpen}
        onClose={() => {
          setIsTranscriptModalOpen(false);
          setSelectedTranscript(null);
        }}
        transcript={selectedTranscript}
      />
    </div>
  );
};

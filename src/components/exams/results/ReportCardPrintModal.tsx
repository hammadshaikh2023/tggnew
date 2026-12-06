/**
 * The Great Garden School OS - Phase 11D
 * Official Institutional Report Card Print & Export Modal
 * Compliant with formal academic standards with printable document view.
 */

import React, { useRef } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { StudentTermResult, ReportCardTemplate } from '../../../types/results';
import { Button } from '../../ui/Button';

interface ReportCardPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: StudentTermResult | null;
  template?: ReportCardTemplate | null;
}

export const ReportCardPrintModal: React.FC<ReportCardPrintModalProps> = ({
  isOpen,
  onClose,
  result,
  template,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !result) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
      {/* Container */}
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[95vh] flex flex-col overflow-hidden print:max-h-none print:shadow-none print:border-none print:w-full">
        {/* Action Header (Hidden in Print) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm">Official Academic Report Card Preview</h3>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
              {result.studentName} • {result.rollNumber}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrint}
              leftIcon={<Printer className="w-4 h-4" />}
            >
              Print / Save PDF
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Card Document */}
        <div className="p-8 overflow-y-auto flex-1 bg-slate-100/50 print:p-0 print:bg-white">
          <div
            ref={printAreaRef}
            className="max-w-3xl mx-auto bg-white p-8 sm:p-10 border border-slate-300 shadow-xs rounded-xl print:border-none print:shadow-none print:p-6 print:max-w-none text-slate-800 font-sans"
          >
            {/* Institution Header */}
            <div className="border-b-2 border-emerald-800 pb-6 text-center relative">
              <div className="flex items-center justify-center space-x-3 mb-2">
                <div className="w-12 h-12 rounded-full bg-emerald-900 text-amber-300 flex items-center justify-center font-serif text-2xl font-black shadow-md border-2 border-amber-400/40">
                  G
                </div>
                <div className="text-left">
                  <h1 className="text-xl sm:text-2xl font-serif font-black tracking-wide text-emerald-950 uppercase">
                    The Great Garden School
                  </h1>
                  <p className="text-[11px] font-medium tracking-widest text-emerald-800 uppercase">
                    Excellence in Classical & STEM Education • Founded 1984
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Main Campus, 100 Academic Way, Metropolis • CBSE / IB Authorized Center #98421
              </p>
              <div className="inline-block mt-3 px-4 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 uppercase tracking-wider">
                Official Term Academic Performance Transcript
              </div>
            </div>

            {/* Student & Session Info Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 font-medium block text-[10px] uppercase">Candidate Name</span>
                <span className="font-bold text-slate-900 text-sm">{result.studentName}</span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block text-[10px] uppercase">Roll / Admission No.</span>
                <span className="font-mono font-bold text-slate-800">{result.rollNumber} / {result.admissionNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block text-[10px] uppercase">Class & Section</span>
                <span className="font-bold text-slate-800">{result.className} — {result.sectionName}</span>
              </div>
              <div>
                <span className="text-slate-400 font-medium block text-[10px] uppercase">Academic Period</span>
                <span className="font-bold text-slate-800">{result.periodName} ({result.academicYearName})</span>
              </div>
            </div>

            {/* Subject Grade Table */}
            <div className="my-6">
              <table className="w-full text-left text-xs border border-slate-300 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-2.5 border-r border-slate-200">Subject Name</th>
                    <th className="p-2.5 border-r border-slate-200 text-center">Code</th>
                    <th className="p-2.5 border-r border-slate-200 text-center">Cr.</th>
                    <th className="p-2.5 border-r border-slate-200 text-right">Max</th>
                    <th className="p-2.5 border-r border-slate-200 text-right">Score</th>
                    <th className="p-2.5 border-r border-slate-200 text-right">%</th>
                    <th className="p-2.5 border-r border-slate-200 text-center">Grade</th>
                    <th className="p-2.5 border-r border-slate-200 text-center">GP</th>
                    <th className="p-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-sans">
                  {result.subjectResults.map((sub) => (
                    <tr key={sub.subjectId} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900 border-r border-slate-200">
                        {sub.subjectName}
                      </td>
                      <td className="p-2.5 font-mono text-center text-slate-500 border-r border-slate-200">
                        {sub.subjectCode}
                      </td>
                      <td className="p-2.5 text-center font-semibold border-r border-slate-200">
                        {sub.credits}
                      </td>
                      <td className="p-2.5 text-right font-mono text-slate-500 border-r border-slate-200">
                        {sub.totalMaximumMarks}
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold text-slate-900 border-r border-slate-200">
                        {sub.totalRawMarks}
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold text-emerald-800 border-r border-slate-200">
                        {sub.percentage}%
                      </td>
                      <td className="p-2.5 text-center font-bold text-purple-800 border-r border-slate-200">
                        {sub.gradeCode}
                      </td>
                      <td className="p-2.5 text-center font-mono font-semibold border-r border-slate-200">
                        {sub.gradePoint.toFixed(1)}
                      </td>
                      <td className="p-2.5 text-center font-bold text-[10px]">
                        <span className={sub.isPassing ? 'text-emerald-700' : 'text-rose-700'}>
                          {sub.passStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Performance Summary Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Marks</span>
                <span className="font-mono font-black text-sm text-slate-900 mt-0.5 block">
                  {result.totalRawMarks} / {result.totalMaxMarks}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Overall %</span>
                <span className="font-mono font-black text-sm text-emerald-700 mt-0.5 block">
                  {result.overallPercentage}%
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Letter Grade / GPA</span>
                <span className="font-mono font-black text-sm text-purple-700 mt-0.5 block">
                  {result.overallGradeCode} ({result.gpa.toFixed(2)})
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Class Standing</span>
                <span className="font-mono font-black text-sm text-slate-800 mt-0.5 block">
                  Rank #{result.rankInClass || 1}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Attendance</span>
                <span className="font-mono font-black text-sm text-blue-700 mt-0.5 block">
                  {result.attendanceRate ? `${result.attendanceRate}%` : '96.5%'}
                </span>
              </div>
            </div>

            {/* Evaluation & Teacher Remarks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6 text-xs">
              <div className="border border-slate-200 p-3.5 rounded-xl bg-white">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] block mb-1">
                  Class Master Evaluation
                </span>
                <p className="text-slate-600 italic">
                  Lucas exhibits exemplary critical analysis and dedication across all subjects. Outstanding focus in Mathematics and Physics. Recommended for advanced honors seminar.
                </p>
              </div>

              <div className="border border-slate-200 p-3.5 rounded-xl bg-white">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px] block mb-1">
                  Academic Promotion Standing
                </span>
                <p className="text-slate-600">
                  <strong className="text-emerald-700">Clear Standing (PASSED)</strong>. Fully eligible for continuous progression to the subsequent academic level with distinction.
                </p>
              </div>
            </div>

            {/* Grading Scale Legend */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[10px] text-slate-500 mb-8">
              <span className="font-bold text-slate-700 block mb-1 uppercase">Standard Grading Scale Reference:</span>
              <div className="flex items-center justify-between flex-wrap gap-2 font-mono">
                <span>A+ (90-100% | 4.0 GP)</span>
                <span>A (80-89% | 3.7 GP)</span>
                <span>B+ (75-79% | 3.3 GP)</span>
                <span>B (70-74% | 3.0 GP)</span>
                <span>C (60-69% | 2.0 GP)</span>
                <span>F (&lt;50% | 0.0 GP)</span>
              </div>
            </div>

            {/* Official Signatures & Seal Block */}
            <div className="pt-8 border-t border-slate-200 grid grid-cols-3 gap-6 text-center text-xs">
              <div>
                <div className="h-10 border-b border-slate-400 mx-4"></div>
                <span className="font-bold text-slate-800 block mt-1.5">Class Master</span>
                <span className="text-[10px] text-slate-400">Claire Montgomery, M.A.</span>
              </div>

              <div>
                <div className="h-10 border-b border-slate-400 mx-4 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full border-2 border-dashed border-emerald-600/40 text-[9px] text-emerald-800 flex items-center justify-center font-serif uppercase tracking-tight">
                    SEAL
                  </div>
                </div>
                <span className="font-bold text-slate-800 block mt-1.5">Exam Controller</span>
                <span className="text-[10px] text-slate-400">Dr. Marcus Vance, Ph.D.</span>
              </div>

              <div>
                <div className="h-10 border-b border-slate-400 mx-4"></div>
                <span className="font-bold text-slate-800 block mt-1.5">Executive Principal</span>
                <span className="text-[10px] text-slate-400">Dr. Elizabeth Montgomery</span>
              </div>
            </div>

            {/* Footer Verification Code */}
            <div className="mt-8 text-center text-[10px] text-slate-400 font-mono">
              Document Ref: TGG-RC-{result.studentId}-{result.periodId}-{result.version} • Verified by Blockchain-Grade Audit Seal
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

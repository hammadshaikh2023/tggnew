import React from 'react';
import { Printer, X, Award, School } from 'lucide-react';
import { MarksSheetSummary, StudentComponentMark } from '../../types/marks';

interface MarksPrintViewProps {
  isOpen: boolean;
  onClose: () => void;
  summary: MarksSheetSummary | null;
  marks: StudentComponentMark[];
}

export const MarksPrintView: React.FC<MarksPrintViewProps> = ({
  isOpen,
  onClose,
  summary,
  marks,
}) => {
  if (!isOpen || !summary) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full flex flex-col overflow-hidden my-8 print:shadow-none print:border-none print:m-0 print:max-w-none print:w-full">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-50 print:hidden">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Official Marks Register — Print Preview
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> Print Document
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 sm:p-12 space-y-6 text-slate-800 bg-white font-serif print:p-6 print:text-black">
          {/* Header */}
          <div className="text-center border-b-2 border-slate-800 pb-5">
            <div className="flex items-center justify-center gap-2 mb-1">
              <School className="w-8 h-8 text-slate-800" />
              <h1 className="text-2xl font-bold tracking-tight uppercase font-sans">
                The Great Garden School
              </h1>
            </div>
            <p className="text-xs uppercase tracking-widest text-slate-600 font-sans">
              Office of the Examination Controller & Academic Council
            </p>
            <h2 className="text-lg font-bold mt-3 font-sans underline">
              OFFICIAL ASSESSMENT MARKS REGISTER & GRADEBOOK
            </h2>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans print:bg-transparent print:border-slate-400">
            <div>
              <span className="text-slate-500 block">Assessment:</span>
              <strong className="text-slate-900">{summary.assessmentName}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Subject:</span>
              <strong className="text-slate-900">{summary.subjectName}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Component:</span>
              <strong className="text-slate-900">{summary.componentName || 'Complete Subject Paper'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Class & Section:</span>
              <strong className="text-slate-900">{summary.className} — {summary.sectionName}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Total Eligible:</span>
              <strong>{summary.totalEligible} Students</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Marks Entered:</span>
              <strong>{summary.enteredCount} Students</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Pass Rate:</span>
              <strong className="text-emerald-700">{summary.passRate}%</strong>
            </div>
            <div>
              <span className="text-slate-500 block">Register Status:</span>
              <span className="uppercase font-bold text-slate-800">{summary.overallStatus}</span>
            </div>
          </div>

          {/* Marks Table */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs border-collapse font-sans">
              <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase print:bg-slate-200">
                <tr>
                  <th className="p-2 border-r border-slate-300">#</th>
                  <th className="p-2 border-r border-slate-300">Roll No</th>
                  <th className="p-2 border-r border-slate-300">Adm No</th>
                  <th className="p-2 border-r border-slate-300">Student Name</th>
                  <th className="p-2 border-r border-slate-300 text-center">Status</th>
                  <th className="p-2 border-r border-slate-300 text-right">Raw Marks</th>
                  <th className="p-2 border-r border-slate-300 text-right">Max</th>
                  <th className="p-2 border-r border-slate-300 text-right">% Score</th>
                  <th className="p-2 border-r border-slate-300 text-center">Grade</th>
                  <th className="p-2 text-center">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {marks.map((m, idx) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="p-2 border-r border-slate-200 font-mono text-slate-500">{idx + 1}</td>
                    <td className="p-2 border-r border-slate-200 font-mono font-semibold">{m.rollNumber}</td>
                    <td className="p-2 border-r border-slate-200 font-mono text-slate-500">{m.admissionNumber}</td>
                    <td className="p-2 border-r border-slate-200 font-medium text-slate-900">{m.studentName}</td>
                    <td className="p-2 border-r border-slate-200 text-center">
                      {m.attendanceStatus === 'PRESENT' ? 'P' : m.attendanceStatus}
                    </td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono font-bold">
                      {m.rawMarks !== undefined ? m.rawMarks : '-'}
                    </td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono">{m.maximumMarks}</td>
                    <td className="p-2 border-r border-slate-200 text-right font-mono">
                      {m.percentage !== undefined ? `${m.percentage}%` : '-'}
                    </td>
                    <td className="p-2 border-r border-slate-200 text-center font-bold">{m.gradeCode || '-'}</td>
                    <td className="p-2 text-center font-semibold">
                      {m.attendanceStatus !== 'PRESENT' ? (
                        <span className="text-slate-500">{m.attendanceStatus}</span>
                      ) : m.isPassing ? (
                        <span className="text-emerald-700">PASS</span>
                      ) : (
                        <span className="text-rose-700">FAIL</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Statistical Summary Box */}
          <div className="flex items-center justify-between text-xs p-3 border border-slate-300 rounded-lg bg-slate-50 font-sans print:bg-transparent">
            <div>Average Score: <strong>{summary.averageMarks}%</strong></div>
            <div>Median Score: <strong>{summary.medianMarks}%</strong></div>
            <div>Highest: <strong>{summary.highestMarks}%</strong></div>
            <div>Lowest: <strong>{summary.lowestMarks}%</strong></div>
            <div>Passed: <strong>{summary.passCount}</strong></div>
            <div>Failed: <strong>{summary.failCount}</strong></div>
          </div>

          {/* Signatures & Certification */}
          <div className="pt-12 grid grid-cols-3 gap-8 text-center text-xs font-sans">
            <div className="border-t border-slate-800 pt-2">
              <p className="font-bold">Course Instructor / Teacher</p>
              <p className="text-slate-500 text-[11px]">Signature & Date</p>
            </div>
            <div className="border-t border-slate-800 pt-2">
              <p className="font-bold">Academic Coordinator</p>
              <p className="text-slate-500 text-[11px]">Signature & Date</p>
            </div>
            <div className="border-t border-slate-800 pt-2">
              <p className="font-bold">Exam Controller / Principal</p>
              <p className="text-slate-500 text-[11px]">Official Seal & Stamp</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

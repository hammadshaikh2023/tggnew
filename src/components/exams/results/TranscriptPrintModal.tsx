/**
 * The Great Garden School OS - Phase 11D
 * Official Multi-Term Academic Transcript Modal
 * Cumulative multi-period academic history, CGPA, graduation standing & registrar seal.
 */

import React, { useRef } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Download,
  GraduationCap,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { StudentTranscript } from '../../../types/results';
import { Button } from '../../ui/Button';

interface TranscriptPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  transcript: StudentTranscript | null;
}

export const TranscriptPrintModal: React.FC<TranscriptPrintModalProps> = ({
  isOpen,
  onClose,
  transcript,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !transcript) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[95vh] flex flex-col overflow-hidden print:max-h-none print:shadow-none print:border-none print:w-full">
        {/* Modal Toolbar (Hidden in Print) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm">Official Academic Transcript Record</h3>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
              {transcript.studentName} ({transcript.admissionNumber})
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

        {/* Printable Transcript Document */}
        <div className="p-8 overflow-y-auto flex-1 bg-slate-100/50 print:p-0 print:bg-white">
          <div
            ref={printAreaRef}
            className="max-w-3xl mx-auto bg-white p-8 sm:p-10 border border-slate-300 shadow-xs rounded-xl print:border-none print:shadow-none print:p-6 print:max-w-none text-slate-800 font-sans"
          >
            {/* Header */}
            <div className="border-b-2 border-slate-900 pb-5 text-center">
              <div className="flex items-center justify-center space-x-3 mb-2">
                <div className="w-12 h-12 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-serif text-2xl font-black">
                  G
                </div>
                <div className="text-left">
                  <h1 className="text-xl sm:text-2xl font-serif font-black tracking-wide text-slate-900 uppercase">
                    The Great Garden School
                  </h1>
                  <p className="text-[10px] font-bold tracking-widest text-slate-600 uppercase">
                    Office of the Registrar • Cumulative Academic Transcript
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Official Document of Record • Valid only with embossed seal and registrar signature
              </p>
            </div>

            {/* Candidate Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Student Name</span>
                <span className="font-bold text-slate-900 text-sm">{transcript.studentName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Admission Number</span>
                <span className="font-mono font-bold text-slate-800">{transcript.admissionNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Enrollment Date</span>
                <span className="font-bold text-slate-800">{transcript.enrollmentDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Current Standing</span>
                <span className="font-bold text-emerald-800 uppercase">{transcript.academicStanding}</span>
              </div>
            </div>

            {/* Cumulative Summary Matrix */}
            <div className="my-5 p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-3 gap-4 text-center">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Cumulative GPA</span>
                <span className="text-2xl font-black text-purple-700 font-mono mt-0.5 block">
                  {transcript.cumulativeGpa.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-400">4.0 Unweighted Scale</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Cumulative Credits</span>
                <span className="text-2xl font-black text-slate-900 font-mono mt-0.5 block">
                  {transcript.cumulativeCredits.toFixed(1)}
                </span>
                <span className="text-[10px] text-slate-400">Earned Toward Diploma</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Overall Percentage</span>
                <span className="text-2xl font-black text-emerald-700 font-mono mt-0.5 block">
                  {transcript.cumulativePercentage.toFixed(1)}%
                </span>
                <span className="text-[10px] text-slate-400">Weighted Average</span>
              </div>
            </div>

            {/* Multi-Period Course History */}
            <div className="space-y-6 my-6">
              {transcript.termsHistory.map((term, tIdx) => (
                <div key={term.periodId || tIdx} className="space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-300">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-slate-900">
                        {term.periodName} ({term.academicYearName})
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-600 font-medium">
                        {term.className} ({term.sectionName})
                      </span>
                    </div>

                    <div className="flex items-center space-x-3 text-xs font-mono">
                      <span>Term GPA: <strong>{term.termGpa.toFixed(2)}</strong></span>
                      <span>Cr: <strong>{term.earnedCredits}</strong></span>
                      <span className="text-emerald-700 font-bold">{term.passFailStatus}</span>
                    </div>
                  </div>

                  <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                    <thead className="bg-slate-100 text-slate-600 text-[10px] uppercase font-bold">
                      <tr>
                        <th className="p-2 border-r border-slate-200">Course Code</th>
                        <th className="p-2 border-r border-slate-200">Course Title</th>
                        <th className="p-2 border-r border-slate-200 text-center">Cr.</th>
                        <th className="p-2 border-r border-slate-200 text-right">% Score</th>
                        <th className="p-2 border-r border-slate-200 text-center">Grade</th>
                        <th className="p-2 text-center">GP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {term.subjects.map((sub, sIdx) => (
                        <tr key={sub.subjectCode || sIdx} className="hover:bg-slate-50/70">
                          <td className="p-2 font-mono text-slate-500 border-r border-slate-200">{sub.subjectCode}</td>
                          <td className="p-2 font-semibold text-slate-900 border-r border-slate-200">{sub.subjectName}</td>
                          <td className="p-2 text-center border-r border-slate-200">{sub.credits}</td>
                          <td className="p-2 text-right font-mono font-bold text-slate-800 border-r border-slate-200">{sub.percentage}%</td>
                          <td className="p-2 text-center font-bold text-purple-700 border-r border-slate-200">{sub.gradeCode}</td>
                          <td className="p-2 text-center font-mono">{sub.gradePoint.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>

            {/* Official Certification & Registrar Seal */}
            <div className="pt-8 border-t border-slate-300 grid grid-cols-2 gap-8 text-xs mt-10">
              <div>
                <span className="font-bold text-slate-700 block mb-1 uppercase text-[10px]">Academic Certification</span>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  This official academic transcript certifies that the candidate has completed all designated curriculum units in accordance with institutional accreditation criteria.
                </p>
              </div>

              <div className="text-center">
                <div className="h-12 border-b border-slate-400 mx-8 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-400 text-[9px] text-slate-500 flex items-center justify-center font-serif">
                    REGISTRAR
                  </div>
                </div>
                <span className="font-bold text-slate-900 block mt-2">Dr. Alistair Finch, Ed.D.</span>
                <span className="text-[10px] text-slate-400">Registrar & Dean of Academic Records</span>
              </div>
            </div>

            <div className="mt-8 text-center text-[10px] text-slate-400 font-mono">
              Official Transcript ID: {transcript.id} • Issued: {new Date(transcript.generatedAt).toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

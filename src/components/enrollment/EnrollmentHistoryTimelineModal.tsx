import React, { useMemo } from 'react';
import {
  X,
  History,
  GraduationCap,
  Calendar,
  Building2,
  Layers,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { studentService } from '../../services/students/studentService';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { EnrollmentTimelineEntry } from '../../types/enrollment';

interface EnrollmentHistoryTimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string;
}

export const EnrollmentHistoryTimelineModal: React.FC<EnrollmentHistoryTimelineModalProps> = ({
  isOpen,
  onClose,
  studentId,
}) => {
  const student = useMemo(() => studentService.getStudentById(studentId), [studentId]);
  const history: EnrollmentTimelineEntry[] = useMemo(() => {
    if (!studentId) return [];
    return studentEnrollmentService.getEnrollmentHistoryForStudent(studentId);
  }, [studentId]);

  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Student Academic History Timeline</h2>
              <p className="text-xs text-slate-400">Complete multi-year enrollment and class placement journey</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Student Profile Card */}
        <div className="p-6 pb-2">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <img
                src={student.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={student.fullName}
                className="w-12 h-12 rounded-2xl object-cover border border-slate-200"
              />
              <div>
                <h3 className="text-sm font-bold text-slate-900">{student.fullName}</h3>
                <p className="text-xs text-slate-500 font-mono">
                  Adm: {student.admissionNumber} • Gender: {student.gender || 'N/A'}
                </p>
              </div>
            </div>

            <div className="text-right">
              <Badge variant="blue" size="sm">
                {student.gradeLevel || 'Current Active'}
              </Badge>
              <p className="text-[11px] text-slate-400 font-mono mt-1">{student.academicYear}</p>
            </div>
          </div>
        </div>

        {/* Timeline Records */}
        <div className="p-6 pt-3 max-h-96 overflow-y-auto">
          <div className="relative border-l-2 border-slate-200 ml-4 pl-6 space-y-6">
            {history.length > 0 ? (
              history.map((entry, idx) => {
                const isCurrent = entry.isCurrent;
                return (
                  <div key={entry.id} className="relative group">
                    {/* Circle Indicator */}
                    <div
                      className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 bg-white flex items-center justify-center ${
                        isCurrent
                          ? 'border-emerald-500 bg-emerald-500 ring-4 ring-emerald-100'
                          : 'border-slate-400'
                      }`}
                    />

                    {/* Entry Card */}
                    <div
                      className={`p-4 rounded-2xl border transition ${
                        isCurrent
                          ? 'border-emerald-200 bg-emerald-50/50 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900 font-mono">
                            {entry.academicYear}
                          </span>
                          {isCurrent && (
                            <Badge variant="emerald" size="xs">
                              Current Session
                            </Badge>
                          )}
                        </div>
                        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
                          Roll #{entry.rollNumber}
                        </span>
                      </div>

                      <p className="text-sm font-bold text-slate-800">
                        {entry.className} — {entry.sectionName}
                      </p>

                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          {entry.campusName}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {entry.startDate} {entry.endDate ? `to ${entry.endDate}` : '(Present)'}
                        </span>
                      </div>

                      {entry.reason && (
                        <p className="text-xs text-slate-600 bg-slate-100/70 p-2 rounded-xl mt-2 italic">
                          {entry.reason}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-xs text-slate-400 py-6 text-center">
                No historical enrollments found for this student.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import { Users, Search, Phone, Mail, GraduationCap, ShieldCheck, HeartPulse, Sparkles } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Badge } from '../../ui/Badge';
import { Student } from '../../../types/student';

interface TeacherMyStudentsViewProps {
  session: UserSession | null;
}

export const TeacherMyStudentsView: React.FC<TeacherMyStudentsViewProps> = ({ session }) => {
  const teacher = teacherPortalService.getTeacherForSession(session);
  const students = teacher ? teacherPortalService.getAuthorizedStudents(teacher.id, session) : [];

  const [search, setSearch] = useState('');
  const [selectedSection, setSelectedSection] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (selectedSection !== 'all' && !s.classSectionName.toLowerCase().includes(selectedSection.toLowerCase())) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.rollNumber.toLowerCase().includes(q) ||
          s.admissionNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, search, selectedSection]);

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Enrolled Student Cohorts ({filteredStudents.length})</h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Authorized student rosters for your assigned classes. Confidential financial notes are restricted.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search by student name, roll number, or admission ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-slate-400" />}
          />
        </div>
        <div className="sm:w-64">
          <Select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            options={[
              { value: 'all', label: 'All My Classes' },
              { value: '10-A', label: 'Section 10-A (Honors)' },
              { value: '10-B', label: 'Section 10-B' },
              { value: '11', label: 'Section 11-Advanced' },
            ]}
          />
        </div>
      </div>

      {/* Students Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStudents.map((st) => (
          <div
            key={st.id}
            onClick={() => setSelectedStudent(st)}
            className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 transition-all shadow-xs cursor-pointer flex items-center gap-3.5"
          >
            <img
              src={st.avatarUrl}
              alt={st.fullName}
              className="w-12 h-12 rounded-xl object-cover ring-2 ring-emerald-50 shrink-0"
            />
            <div className="flex-1 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-sm text-slate-900 truncate">{st.fullName}</h4>
                <Badge variant="emerald" size="sm">{st.gradeLevel}</Badge>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Roll <span className="font-mono font-bold text-slate-700">#{st.rollNumber}</span> • {st.classSectionName}
              </p>
              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                <span>Guardian: {st.guardians?.[0]?.guardian?.fullName || 'Parent'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Student Quick Dossier Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img
                  src={selectedStudent.avatarUrl}
                  alt={selectedStudent.fullName}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-emerald-100"
                />
                <div>
                  <h3 className="font-bold text-base text-slate-900">{selectedStudent.fullName}</h3>
                  <span className="text-xs text-emerald-700 font-semibold">{selectedStudent.classSectionName}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p><strong>Roll Number:</strong> {selectedStudent.rollNumber}</p>
                <p><strong>Admission ID:</strong> {selectedStudent.admissionNumber}</p>
                <p><strong>Gender:</strong> {selectedStudent.gender}</p>
                <p><strong>Blood Group:</strong> {selectedStudent.medicalProfile?.bloodGroup || 'O+'}</p>
              </div>

              {selectedStudent.medicalProfile?.allergies && selectedStudent.medicalProfile.allergies.length > 0 && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900">
                  <strong>Allergy Alert:</strong> {selectedStudent.medicalProfile.allergies.join(', ')}
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <p className="font-bold text-slate-800">Primary Guardian Contact:</p>
                <p>{selectedStudent.guardians?.[0]?.guardian?.fullName || 'Guardian'} ({selectedStudent.guardians?.[0]?.relationship || 'Parent'})</p>
                <p className="font-mono text-emerald-700 font-semibold">{selectedStudent.guardians?.[0]?.guardian?.phone || '+1 (555) 000-0000'}</p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

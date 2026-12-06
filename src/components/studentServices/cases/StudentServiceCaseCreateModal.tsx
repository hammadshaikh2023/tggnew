import React, { useState } from 'react';
import { X, FileText, User, AlertTriangle, Calendar, Building, Sparkles } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentServiceCase,
  StudentServiceCaseType,
  CaseSeverity,
  ConfidentialityLevel,
  CaseReportingSource,
} from '../../../types/studentServices';
import { studentServiceCaseService } from '../../../services/studentServices/studentServiceCaseService';
import { studentService } from '../../../services/students/studentService';

interface StudentServiceCaseCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  campusId?: string;
  onCreated: (newCase: StudentServiceCase) => void;
}

export const StudentServiceCaseCreateModal: React.FC<StudentServiceCaseCreateModalProps> = ({
  isOpen,
  onClose,
  session,
  campusId,
  onCreated,
}) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  // Retrieve students for selector
  const availableStudents = studentService.getStudents({
    campusId: effectiveCampusId,
  }).students;

  const [selectedStudentId, setSelectedStudentId] = useState(availableStudents[0]?.id || '');
  const [caseType, setCaseType] = useState<StudentServiceCaseType>('BEHAVIOR');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState<CaseSeverity>('MODERATE');
  const [reportingSource, setReportingSource] = useState<CaseReportingSource>('TEACHER');
  const [reportingStaffName, setReportingStaffName] = useState(session?.fullName || '');
  const [confidentialityLevel, setConfidentialityLevel] = useState<ConfidentialityLevel>('RESTRICTED');
  const [summary, setSummary] = useState('');
  const [dueDate, setDueDate] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim() || !category.trim()) {
      alert('Please fill out the category and case summary.');
      return;
    }

    const student = availableStudents.find((s) => s.id === selectedStudentId) || availableStudents[0];
    if (!student) {
      alert('No student selected.');
      return;
    }

    const newCase = studentServiceCaseService.createCase(
      {
        organizationId: student.organizationId,
        campusId: student.campusId,
        campusName: student.campusName,
        studentId: student.id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        academicYearId: 'ay_2026_27',
        academicYearName: student.academicYear || '2026-2027',
        gradeLevel: student.gradeLevel,
        className: student.gradeLevel,
        sectionName: student.classSectionName,
        caseType,
        category: category.trim(),
        severity,
        status: 'OPEN',
        openedAt: new Date().toISOString(),
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
        assignedUserId: session?.userId,
        assignedUserName: session?.fullName,
        assignedRole: session?.activeRole,
        assignedDepartment: 'STUDENT_SERVICES',
        reportingSource,
        reportingStaffName: reportingStaffName.trim(),
        confidentialityLevel,
        summary: summary.trim(),
        reopeningEligibility: true,
      },
      session
    );

    onCreated(newCase);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Open Student Service Case</h2>
            <p className="text-xs text-slate-400 mt-0.5">Centralized, auditable student welfare or discipline case record</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-700">
          {/* Student Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Student *</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 text-xs font-medium"
            >
              {availableStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber}) · {s.gradeLevel} · {s.campusName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Case Type *</label>
              <select
                value={caseType}
                onChange={(e) => setCaseType(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="BEHAVIOR">BEHAVIOR</option>
                <option value="DISCIPLINE">DISCIPLINE</option>
                <option value="WELFARE">WELFARE</option>
                <option value="ATTENDANCE_SUPPORT">ATTENDANCE_SUPPORT</option>
                <option value="PEER_CONFLICT">PEER_CONFLICT</option>
                <option value="ACADEMIC_SUPPORT">ACADEMIC_SUPPORT</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Operational Severity *</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="LOW">LOW</option>
                <option value="MODERATE">MODERATE</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Category / Reason *</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Repeated Classroom Disruption, Peer Conflict Mediation, Attendance Truancy"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reporting Source</label>
              <select
                value={reportingSource}
                onChange={(e) => setReportingSource(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
              >
                <option value="TEACHER">TEACHER</option>
                <option value="COORDINATOR">COORDINATOR</option>
                <option value="STUDENT_SERVICES">STUDENT_SERVICES</option>
                <option value="LEADERSHIP">LEADERSHIP</option>
                <option value="PARENT">PARENT</option>
                <option value="SELF">SELF</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reporting Staff / Source Name</label>
              <input
                type="text"
                value={reportingStaffName}
                onChange={(e) => setReportingStaffName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Confidentiality Level</label>
            <select
              value={confidentialityLevel}
              onChange={(e) => setConfidentialityLevel(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
            >
              <option value="RESTRICTED">RESTRICTED (Student Services & Assigned Staff)</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL (Designated Leads & Pastoral Only)</option>
              <option value="GENERAL_INTERNAL">GENERAL_INTERNAL (Authorized Campus Staff)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Case Summary & Initial Observations *</label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Provide an objective, non-speculative factual summary of the circumstances leading to opening this case..."
              rows={4}
              className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs shadow-xs"
            >
              Create Case File
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

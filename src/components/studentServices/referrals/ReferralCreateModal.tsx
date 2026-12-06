import React, { useState } from 'react';
import { X, UserCheck, AlertTriangle } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentServiceReferral,
  ReferralUrgency,
  ReferralDestination,
} from '../../../types/studentServices';
import { studentReferralService } from '../../../services/studentServices/studentReferralService';
import { studentService } from '../../../services/students/studentService';

interface ReferralCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  campusId?: string;
  onCreated: () => void;
}

export const ReferralCreateModal: React.FC<ReferralCreateModalProps> = ({
  isOpen,
  onClose,
  session,
  campusId,
  onCreated,
}) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const availableStudents = studentService.getStudents({ campusId: effectiveCampusId }).students;
  const [selectedStudentId, setSelectedStudentId] = useState(availableStudents[0]?.id || '');
  const [destinationDepartment, setDestinationDepartment] = useState<ReferralDestination>('STUDENT_SERVICES');
  const [urgency, setUrgency] = useState<ReferralUrgency>('ROUTINE');
  const [reason, setReason] = useState('');
  const [specificConcerns, setSpecificConcerns] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || !specificConcerns.trim()) {
      alert('Please fill out the reason and specific concerns.');
      return;
    }

    const student = availableStudents.find((s) => s.id === selectedStudentId) || availableStudents[0];
    if (!student) return;

    studentReferralService.submitReferral(
      {
        organizationId: student.organizationId,
        campusId: student.campusId,
        campusName: student.campusName,
        studentId: student.id,
        studentName: student.fullName,
        admissionNumber: student.admissionNumber,
        gradeLevel: student.gradeLevel,
        className: student.gradeLevel,
        sectionName: student.classSectionName,
        referredByUserId: session?.userId || 'usr_staff',
        referredByUserName: session?.fullName || 'Staff Member',
        referredByRole: session?.activeRole || 'teacher',
        destinationDepartment,
        reason: reason.trim(),
        specificConcerns: specificConcerns.trim(),
        urgency,
      },
      session
    );

    onCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Submit Student Service Referral</h2>
            <p className="text-xs text-slate-400 mt-0.5">Formal referral to pastoral, discipline, or student welfare staff</p>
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
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Student *</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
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
              <label className="block font-semibold text-slate-700 mb-1">Destination Department *</label>
              <select
                value={destinationDepartment}
                onChange={(e) => setDestinationDepartment(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="STUDENT_SERVICES">Student Services (General)</option>
                <option value="DISCIPLINE_COORDINATOR">Discipline Coordinator</option>
                <option value="SAFEGUARDING_LEAD">Safeguarding Lead</option>
                <option value="COUNSELOR">Counselor / Pastoral</option>
                <option value="ATTENDANCE_SUPPORT">Attendance Support</option>
                <option value="ACADEMIC_SUPPORT">Academic Support</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Urgency Level *</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
              >
                <option value="ROUTINE">ROUTINE (Standard 5-day review)</option>
                <option value="PRIORITY">PRIORITY (Within 48 hours)</option>
                <option value="URGENT">URGENT (Within 24 hours)</option>
                <option value="IMMEDIATE_SAFETY">IMMEDIATE SAFETY (Immediate action)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Referral Reason Summary *</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Chronic tardiness, sudden withdrawal in class, peer conflict"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Specific Factual Concerns & Context *</label>
            <textarea
              value={specificConcerns}
              onChange={(e) => setSpecificConcerns(e.target.value)}
              placeholder="Describe specific observed events and context factually..."
              rows={4}
              className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs"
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
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs"
            >
              Submit Referral
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

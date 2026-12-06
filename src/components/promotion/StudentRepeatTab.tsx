/**
 * The Great Garden School OS - Student Repeat & Retention Management (Phase 7E)
 * Dedicated workflow for retaining students, capturing parental consent,
 * academic remediation justifications, committee approvals, and placement.
 */

import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  UserCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Users,
  Calendar,
  Layers,
  Sparkles,
  Plus,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { UserSession } from '../../types/auth';
import { RepeatReasonCategory, RepeatStudentPayload } from '../../types/promotion';
import { studentService } from '../../services/students/studentService';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { promotionService } from '../../services/academic/promotionService';

interface StudentRepeatTabProps {
  session: UserSession;
}

export const StudentRepeatTab: React.FC<StudentRepeatTabProps> = ({ session }) => {
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);

  // Search & Selection
  const [searchStudentQuery, setSearchStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Form State
  const [targetYearId, setTargetYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [targetClassId, setTargetClassId] = useState<string>('');
  const [targetSectionId, setTargetSectionId] = useState<string>('');
  const [assignedRollNumber, setAssignedRollNumber] = useState<string>('');
  const [reasonCategory, setReasonCategory] = useState<RepeatReasonCategory>('academic_performance');
  const [detailedReason, setDetailedReason] = useState<string>('');
  const [parentConsent, setParentConsent] = useState<boolean>(true);
  const [committeeApproved, setCommitteeApproved] = useState<boolean>(true);
  const [remediationPlan, setRemediationPlan] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filter students for search
  const searchedStudents = useMemo(() => {
    if (!searchStudentQuery.trim()) return [];
    const res = studentService.getStudents({
      page: 1,
      pageSize: 10,
      search: searchStudentQuery,
      status: 'active',
    });
    return res.students.slice(0, 5);
  }, [searchStudentQuery]);

  const selectedStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return studentService.getStudentById(selectedStudentId);
  }, [selectedStudentId]);

  const activeEnrollment = useMemo(() => {
    if (!selectedStudentId) return null;
    return studentEnrollmentService.getActiveEnrollmentForStudent(selectedStudentId);
  }, [selectedStudentId]);

  // When active enrollment is found, auto-fill current class
  React.useEffect(() => {
    if (activeEnrollment) {
      setTargetClassId(activeEnrollment.classId);
    }
  }, [activeEnrollment]);

  // Available sections for target class
  const targetSections = useMemo(() => {
    if (!targetClassId) return [];
    return classSectionService.getSections({
      academicYearId: targetYearId,
      classId: targetClassId,
    });
  }, [targetYearId, targetClassId]);

  // Repeat history records
  const repeatHistory = useMemo(() => {
    return promotionService.getPromotionHistory({
      decision: 'repeat',
    }, session);
  }, [session, successMessage]);

  const handleSelectStudent = (student: any) => {
    setSelectedStudentId(student.id);
    setSearchStudentQuery('');
    setSuccessMessage(null);
    setErrorMessage(null);
  };

  const handleExecuteRepeat = () => {
    if (!selectedStudent || !activeEnrollment) {
      setErrorMessage('Please select an active student for retention processing.');
      return;
    }

    if (!targetSectionId) {
      setErrorMessage('Please specify a target section for the repeat academic year.');
      return;
    }

    if (!detailedReason.trim()) {
      setErrorMessage('A detailed retention justification is required for institutional records.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    setTimeout(() => {
      const payload: RepeatStudentPayload = {
        studentId: selectedStudent.id,
        currentEnrollmentId: activeEnrollment.id,
        targetAcademicYearId: targetYearId,
        targetClassId,
        targetSectionId,
        assignedRollNumber: assignedRollNumber || activeEnrollment.rollNumber,
        repeatReasonCategory: reasonCategory,
        detailedReason: detailedReason.trim(),
        parentConsentReceived: parentConsent,
        committeeApproved,
        notes: remediationPlan ? `Remediation Plan: ${remediationPlan}` : undefined,
      };

      const res = promotionService.executeStudentRepeat(payload, session);
      setIsSubmitting(false);

      if (res.success) {
        setSuccessMessage(`Academic repeat successfully processed for ${selectedStudent.fullName}. Historical enrollment preserved.`);
        setSelectedStudentId(null);
        setDetailedReason('');
        setRemediationPlan('');
      } else {
        setErrorMessage(res.error || 'Failed to process student retention.');
      }
    }, 450);
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-amber-600" />
            Student Retention & Repeat Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Formalize academic grade retention, remediation plans, and parental consent logs while preserving past records.
          </p>
        </div>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-3 text-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="font-bold">{successMessage}</p>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-center gap-3 text-xs">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
          <p className="font-bold">{errorMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Retention Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-slate-200 shadow-sm bg-white">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                1. Select Student for Retention
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {!selectedStudent ? (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <Input
                      placeholder="Search student by name, admission ID (e.g. TGG-2026)..."
                      value={searchStudentQuery}
                      onChange={(e) => setSearchStudentQuery(e.target.value)}
                      className="pl-9 text-xs"
                    />
                  </div>

                  {searchedStudents.length > 0 && (
                    <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white shadow-lg overflow-hidden">
                      {searchedStudents.map((stu) => (
                        <div
                          key={stu.id}
                          onClick={() => handleSelectStudent(stu)}
                          className="p-3 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs">
                              {stu.fullName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{stu.fullName}</p>
                              <p className="text-slate-500 text-[11px]">
                                {stu.admissionNumber} • {stu.gradeLevel || 'Enrolled'}
                              </p>
                            </div>
                          </div>
                          <Button size="sm" variant="outline" className="text-xs h-7">
                            Select Student
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-sm">
                      {selectedStudent.fullName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{selectedStudent.fullName}</h4>
                      <p className="text-xs text-slate-500">
                        {selectedStudent.admissionNumber} • Current Grade: <strong>{activeEnrollment ? `${activeEnrollment.className} (${activeEnrollment.sectionName})` : 'Unassigned'}</strong>
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedStudentId(null)}
                    className="text-xs text-slate-600"
                  >
                    Change Student
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {selectedStudent && (
            <Card className="border-slate-200 shadow-sm bg-white">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-amber-600" />
                  2. Retention & Target Academic Placement
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Target Academic Year
                    </label>
                    <Select
                      value={targetYearId}
                      onChange={(e) => setTargetYearId(e.target.value)}
                      className="w-full text-xs"
                    >
                      {academicYears.map((ay) => (
                        <option key={ay.id} value={ay.id} disabled={ay.status === 'closed'}>
                          {ay.name} ({ay.status.toUpperCase()})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Repeat Class Level
                    </label>
                    <Select
                      value={targetClassId}
                      onChange={(e) => setTargetClassId(e.target.value)}
                      className="w-full text-xs"
                    >
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} ({cls.code})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Target Section <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={targetSectionId}
                      onChange={(e) => setTargetSectionId(e.target.value)}
                      className="w-full text-xs"
                    >
                      <option value="">Select Section</option>
                      {targetSections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name} (Cap: {sec.capacity || 'Unlimited'})
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Retention Reason Category <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={reasonCategory}
                      onChange={(e) => setReasonCategory(e.target.value as RepeatReasonCategory)}
                      className="w-full text-xs font-bold"
                    >
                      <option value="academic_performance">Academic Performance Shortfall</option>
                      <option value="attendance_shortage">Attendance Shortfall (&lt; Threshold)</option>
                      <option value="medical_leave">Medical Leave / Extended Absence</option>
                      <option value="parent_request">Parental / Family Request</option>
                      <option value="disciplinary">Disciplinary Committee Determination</option>
                      <option value="developmental">Developmental Readiness</option>
                      <option value="curriculum_gap">Curriculum Transfer Gap</option>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Assigned Roll Number (Optional)
                    </label>
                    <Input
                      value={assignedRollNumber}
                      onChange={(e) => setAssignedRollNumber(e.target.value)}
                      placeholder="e.g. 09A-15 (Leave blank to keep current)"
                      className="text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Formal Justification Statement <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={detailedReason}
                    onChange={(e) => setDetailedReason(e.target.value)}
                    placeholder="Provide full pedagogical or administrative justification for retaining this student in grade..."
                    rows={3}
                    className="w-full text-xs rounded-lg border border-slate-200 p-2.5 focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Remediation Plan & Academic Targets
                  </label>
                  <Input
                    value={remediationPlan}
                    onChange={(e) => setRemediationPlan(e.target.value)}
                    placeholder="e.g. Weekly math tutoring, quarterly progress review with homeroom advisor..."
                    className="text-xs"
                  />
                </div>

                <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 space-y-2">
                  <label className="flex items-center gap-2 text-xs text-slate-800 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={parentConsent}
                      onChange={(e) => setParentConsent(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span>Parental / Guardian Consent Form signed and archived in student dossier</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-800 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={committeeApproved}
                      onChange={(e) => setCommitteeApproved(e.target.checked)}
                      className="rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span>Academic Committee Review & Principal Authorization verified</span>
                  </label>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleExecuteRepeat}
                    disabled={isSubmitting || !targetSectionId || !detailedReason.trim()}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-9 px-5 shadow-sm"
                  >
                    <RotateCcw className="w-4 h-4 mr-1.5" />
                    Authorize & Enroll Student for Repeat Year
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Retention Policy Sidebar */}
        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm bg-white">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Institutional Retention Standards
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 text-xs text-slate-600 space-y-3">
              <p className="leading-relaxed">
                Academic retention creates a <strong>new distinct enrollment record</strong> for the upcoming session while cleanly preserving the original year as completed historical record.
              </p>
              <div className="space-y-2 border-t border-slate-100 pt-2 text-[11px]">
                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1" />
                  <span>Immutable historical audit trail maintained.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1" />
                  <span>No overwriting of past grades or attendance records.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1" />
                  <span>Parental notification dispatched upon registration.</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Retention Log List */}
          <Card className="border-slate-200 shadow-sm bg-white">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-500" />
                Recent Retention Records ({repeatHistory.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3 divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {repeatHistory.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No student retentions recorded yet.</p>
              ) : (
                repeatHistory.map((rec) => (
                  <div key={rec.id} className="py-2.5 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-slate-900">{rec.studentName}</p>
                      <span className="text-[10px] text-slate-400 font-mono">{rec.admissionNumber}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <span>{rec.fromClassName}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      <strong className="text-slate-700">{rec.toClassName} ({rec.toSectionName})</strong>
                    </p>
                    <p className="text-[10px] text-slate-400 truncate" title={rec.notes}>
                      {rec.notes || 'Academic retention processed.'}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

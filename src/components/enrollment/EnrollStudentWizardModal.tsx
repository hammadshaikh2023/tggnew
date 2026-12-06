import React, { useState, useMemo } from 'react';
import {
  X,
  GraduationCap,
  Users,
  Calendar,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  Building2,
  Hash,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { studentService } from '../../services/students/studentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { authService } from '../../services/auth/authService';
import { Student } from '../../types/student';
import { EnrollmentType, EnrollmentStatus } from '../../types/enrollment';

interface EnrollStudentWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  preselectedStudentId?: string;
  preselectedSectionId?: string;
}

export const EnrollStudentWizardModal: React.FC<EnrollStudentWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  preselectedStudentId,
  preselectedSectionId,
}) => {
  const session = authService.getSession();
  const allStudents = useMemo(() => studentService.getStudents({ page: 1, pageSize: 200 }, session).students, [session]);
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);
  const sections = useMemo(() => classSectionService.getSections(session), [session]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form state
  const [selectedStudentId, setSelectedStudentId] = useState<string>(preselectedStudentId || '');
  const [studentSearch, setStudentSearch] = useState('');
  const [academicYearId, setAcademicYearId] = useState<string>(currentYear?.id || academicYears[0]?.id || 'ay_2026_2027');
  const [campusId, setCampusId] = useState<string>(session?.campusId || 'campus_tgg_main');
  const [classId, setClassId] = useState<string>(classes[0]?.id || 'cls_g10');
  const [sectionId, setSectionId] = useState<string>(preselectedSectionId || '');
  const [rollNumber, setRollNumber] = useState('');
  const [autoRoll, setAutoRoll] = useState(true);
  const [enrollmentType, setEnrollmentType] = useState<EnrollmentType>('new_admission');
  const [status, setStatus] = useState<EnrollmentStatus>('active');
  const [enrollmentDate, setEnrollmentDate] = useState(new Date().toISOString().split('T')[0]);
  const [effectiveStartDate, setEffectiveStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [house, setHouse] = useState('Emerald Falcon');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [transportEnrolled, setTransportEnrolled] = useState(false);
  const [hostelResident, setHostelResident] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Available sections for chosen class & year
  const filteredSections = useMemo(() => {
    return sections.filter(
      (s) =>
        s.classId === classId &&
        (!academicYearId || s.academicYearId === academicYearId) &&
        (!campusId || s.campusId === campusId)
    );
  }, [sections, classId, academicYearId, campusId]);

  // Selected student object
  const selectedStudent = useMemo(() => {
    return allStudents.find((s) => s.id === selectedStudentId) || null;
  }, [allStudents, selectedStudentId]);

  // Target section object
  const selectedSection = useMemo(() => {
    return sections.find((s) => s.id === sectionId) || null;
  }, [sections, sectionId]);

  // Filter students for step 1
  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return allStudents.slice(0, 8);
    const q = studentSearch.toLowerCase().trim();
    return allStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q)
    );
  }, [allStudents, studentSearch]);

  if (!isOpen) return null;

  const handleNext = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!selectedStudentId) {
        setErrorMsg('Please select a student to proceed with enrollment.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!academicYearId || !campusId) {
        setErrorMsg('Please select both an Academic Session and Campus.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!classId || !sectionId) {
        setErrorMsg('Please select both a Class and Section.');
        return;
      }
      // Check section capacity notice
      if (selectedSection && selectedSection.enrolledCount >= selectedSection.capacity) {
        setErrorMsg(`Notice: Section ${selectedSection.name} is currently at full capacity (${selectedSection.enrolledCount}/${selectedSection.capacity}). Override approval required.`);
      }
      setStep(4);
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    if (step > 1) {
      setStep((prev) => (prev - 1) as any);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      studentEnrollmentService.enrollStudent(
        {
          studentId: selectedStudentId,
          academicYearId,
          campusId,
          classId,
          sectionId,
          rollNumber: autoRoll ? undefined : rollNumber,
          status,
          enrollmentDate,
          effectiveStartDate,
          enrollmentType,
          reason,
          notes,
          house,
          transportEnrolled,
          hostelResident,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to enroll student. Please check input parameters.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Academic Enrollment Wizard</h2>
              <p className="text-xs text-slate-400">Step {step} of 4 • Student Placement & Section Allocation</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator Progress Bar */}
        <div className="grid grid-cols-4 border-b border-slate-100 bg-slate-50 text-[11px] font-bold">
          <div className={`p-2.5 text-center border-r border-slate-200 flex items-center justify-center gap-1.5 ${step >= 1 ? 'text-emerald-700 bg-emerald-50/70 font-black' : 'text-slate-400'}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step >= 1 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>1</span>
            <span>Student</span>
          </div>
          <div className={`p-2.5 text-center border-r border-slate-200 flex items-center justify-center gap-1.5 ${step >= 2 ? 'text-emerald-700 bg-emerald-50/70 font-black' : 'text-slate-400'}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step >= 2 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>2</span>
            <span>Session & Campus</span>
          </div>
          <div className={`p-2.5 text-center border-r border-slate-200 flex items-center justify-center gap-1.5 ${step >= 3 ? 'text-emerald-700 bg-emerald-50/70 font-black' : 'text-slate-400'}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step >= 3 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>3</span>
            <span>Class & Section</span>
          </div>
          <div className={`p-2.5 text-center flex items-center justify-center gap-1.5 ${step >= 4 ? 'text-emerald-700 bg-emerald-50/70 font-black' : 'text-slate-400'}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step >= 4 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>4</span>
            <span>Roll & Confirm</span>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Body Content by Step */}
        <div className="p-6">
          {/* STEP 1: SELECT STUDENT */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Find Registered Student
                </label>
                <Input
                  placeholder="Search by full name, admission number (e.g. TGG-2026-0842)..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredStudents.map((st) => {
                  const isSelected = selectedStudentId === st.id;
                  const activeEnr = studentEnrollmentService.getActiveEnrollmentForStudent(st.id);
                  return (
                    <div
                      key={st.id}
                      onClick={() => setSelectedStudentId(st.id)}
                      className={`p-3 rounded-2xl border transition flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={st.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                          alt={st.fullName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <p className="text-sm font-bold text-slate-900">{st.fullName}</p>
                          <p className="text-xs text-slate-500 font-mono">
                            Adm: {st.admissionNumber} • Current: {st.gradeLevel || 'Unassigned'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        {activeEnr ? (
                          <Badge variant="blue" size="xs">
                            Active in {activeEnr.className}
                          </Badge>
                        ) : (
                          <Badge variant="emerald" size="xs">
                            Ready to Place
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: SESSION & CAMPUS */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3">
                <img
                  src={selectedStudent?.avatarUrl}
                  alt={selectedStudent?.fullName}
                  className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                />
                <div>
                  <p className="text-xs font-bold text-slate-900">{selectedStudent?.fullName}</p>
                  <p className="text-[11px] text-slate-500">Adm: {selectedStudent?.admissionNumber}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Academic Session</label>
                <Select
                  value={academicYearId}
                  onChange={(e) => setAcademicYearId(e.target.value)}
                  options={academicYears.map((ay) => ({
                    value: ay.id,
                    label: `${ay.name} (${ay.status.toUpperCase()}) ${ay.isCurrent ? '• Active Year' : ''}`,
                  }))}
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Enrolling for the target academic term.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Operating Campus</label>
                <Select
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  options={[
                    { value: 'campus_tgg_main', label: 'Main Campus (West Wing & High School)' },
                    { value: 'campus_tgg_junior', label: 'North Valley Junior Campus (Primary & EY)' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Enrollment Type</label>
                <Select
                  value={enrollmentType}
                  onChange={(e) => setEnrollmentType(e.target.value as EnrollmentType)}
                  options={[
                    { value: 'new_admission', label: 'New Admission (Fresh Intake)' },
                    { value: 'academic_promotion', label: 'Annual Academic Promotion' },
                    { value: 'section_change', label: 'Section Change / Re-balancing' },
                    { value: 'class_transfer', label: 'Class Level Adjustment' },
                    { value: 'campus_transfer', label: 'Campus Relocation Transfer' },
                    { value: 're_enrollment', label: 'Re-enrollment (Returning Student)' },
                    { value: 'special_placement', label: 'Special Needs / Talent Placement' },
                  ]}
                />
              </div>
            </div>
          )}

          {/* STEP 3: CLASS & SECTION */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Grade / Class</label>
                <Select
                  value={classId}
                  onChange={(e) => {
                    setClassId(e.target.value);
                    setSectionId('');
                  }}
                  options={classes.map((c) => ({
                    value: c.id,
                    label: `${c.name} (${c.academicLevelName || 'Academic Level'})`,
                  }))}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Section Cohort</label>
                {filteredSections.length > 0 ? (
                  <div className="space-y-2">
                    {filteredSections.map((sec) => {
                      const isSelected = sectionId === sec.id;
                      const isFull = sec.enrolledCount >= sec.capacity;
                      return (
                        <div
                          key={sec.id}
                          onClick={() => setSectionId(sec.id)}
                          className={`p-3.5 rounded-2xl border transition flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                              : isFull
                              ? 'border-amber-200 bg-amber-50/40 hover:border-amber-300'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-slate-900">{sec.name}</p>
                              <Badge variant={isFull ? 'amber' : 'emerald'} size="xs">
                                Code: {sec.code}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Faculty Lead: {sec.primaryClassTeacherName || 'Assigned Lead'} • Room {sec.roomNumber || 'N/A'}
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="text-xs font-bold font-mono text-slate-700">
                              {sec.enrolledCount} / {sec.capacity}
                            </span>
                            <p className="text-[10px] text-slate-400">
                              {isFull ? 'Capacity Reached' : `${sec.capacity - sec.enrolledCount} seats left`}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                    No active sections found for this class in this academic session. Please configure a section first.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: ROLL NUMBER, DATES & CONFIRM */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Roll Number Assignment</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="autoRoll"
                      checked={autoRoll}
                      onChange={(e) => setAutoRoll(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <label htmlFor="autoRoll" className="text-xs text-slate-700 cursor-pointer">
                      Auto-generate sequential roll
                    </label>
                  </div>
                  {!autoRoll && (
                    <Input
                      placeholder="e.g. 10A-14"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      className="mt-2"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Student House</label>
                  <Select
                    value={house}
                    onChange={(e) => setHouse(e.target.value)}
                    options={[
                      { value: 'Emerald Falcon', label: 'Emerald Falcon (Green)' },
                      { value: 'Sapphire Eagle', label: 'Sapphire Eagle (Blue)' },
                      { value: 'Ruby Lion', label: 'Ruby Lion (Red)' },
                      { value: 'Gold Phoenix', label: 'Gold Phoenix (Gold)' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Enrollment Date</label>
                  <Input
                    type="date"
                    value={enrollmentDate}
                    onChange={(e) => setEnrollmentDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Effective Start Date</label>
                  <Input
                    type="date"
                    value={effectiveStartDate}
                    onChange={(e) => setEffectiveStartDate(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Initial Placement Status</label>
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EnrollmentStatus)}
                  options={[
                    { value: 'active', label: 'Active & Confirmed' },
                    { value: 'pending', label: 'Pending (Verification in Progress)' },
                    { value: 'draft', label: 'Draft Placement' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Placement Notes / Justification</label>
                <Input
                  placeholder="Optional admission officer notes, scholarship flags, or special accommodations..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Summary Card */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-xs space-y-1.5">
                <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Enrollment Summary Confirmation
                </p>
                <p className="text-emerald-800">
                  Student: <span className="font-bold">{selectedStudent?.fullName}</span> ({selectedStudent?.admissionNumber})
                </p>
                <p className="text-emerald-800">
                  Placement: <span className="font-bold">{classes.find((c) => c.id === classId)?.name} • {selectedSection?.name}</span>
                </p>
                <p className="text-emerald-800">
                  Session: <span className="font-bold">{academicYears.find((y) => y.id === academicYearId)?.name}</span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          {step > 1 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleBack}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
          )}

          {step < 4 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={handleNext}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Continue
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmit}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Complete Enrollment
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

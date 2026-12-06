import React, { useState } from 'react';
import {
  User,
  ArrowLeft,
  Briefcase,
  GraduationCap,
  BookOpen,
  Users,
  Calendar,
  Clock,
  FileText,
  Award,
  Share2,
  Lock,
  Mail,
  Phone,
  MapPin,
  CheckCircle,
  AlertCircle,
  Plus,
  Trash2,
  Edit,
  Download,
  Upload,
  ShieldCheck,
  Star,
  Activity,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { Teacher } from '../../types/teacher';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { teacherService } from '../../services/teachers/teacherService';
import { teacherPortalService } from '../../services/teachers/teacherPortalService';
import { auditService } from '../../services/audit/auditService';
import { authService } from '../../services/auth/authService';

// Child modals
import { TeacherSubjectAssignModal } from './TeacherSubjectAssignModal';
import { TeacherClassAssignModal } from './TeacherClassAssignModal';
import { TeacherLeaveModal } from './TeacherLeaveModal';
import { TeacherDocumentModal } from './TeacherDocumentModal';

interface TeacherProfileViewProps {
  teacher: Teacher;
  onBack: () => void;
  onRefresh: () => void;
}

type ProfileTab =
  | 'overview'
  | 'employment'
  | 'qualifications'
  | 'subjects'
  | 'classes'
  | 'students'
  | 'timetable'
  | 'attendance'
  | 'homework'
  | 'exams'
  | 'materials'
  | 'communication'
  | 'leave'
  | 'performance'
  | 'documents'
  | 'activity';

export const TeacherProfileView: React.FC<TeacherProfileViewProps> = ({
  teacher,
  onBack,
  onRefresh,
}) => {
  const session = authService.getSession();
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');

  // Modals state
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);

  // Timetable, Attendance, Leave, Students data
  const timetable = teacherService.getTeacherTimetable(teacher.id);
  const attendanceLogs = teacherService.getTeacherAttendance(teacher.id);
  const leaveBalances = teacherService.getLeaveBalances(teacher.id);
  const leaveRequests = teacherService.getLeaveRequests(teacher.id);
  const performanceReviews = teacherService.getTeacherPerformance(teacher.id);
  const studyMaterials = teacherService.getStudyMaterials(teacher.id);
  const homeworkItems = teacherService.getHomeworkItems(teacher.id);
  const authorizedStudents = teacherPortalService.getAuthorizedStudents(teacher.id, session);
  const auditLogs = auditService.getLogs({
    searchQuery: teacher.id,
  });

  const handleArchive = () => {
    if (confirm(`Are you sure you want to change ${teacher.fullName}'s status to Inactive?`)) {
      teacherService.archiveTeacher(teacher.id, session);
      onRefresh();
    }
  };

  const handleRestore = () => {
    teacherService.restoreTeacher(teacher.id, session);
    onRefresh();
  };

  const tabsList: Array<{ id: ProfileTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'employment', label: 'Employment' },
    { id: 'qualifications', label: 'Qualifications' },
    { id: 'subjects', label: 'Subjects', count: teacher.assignedSubjects.length },
    { id: 'classes', label: 'Classes', count: teacher.assignedClasses.length },
    { id: 'students', label: 'Students', count: authorizedStudents.length },
    { id: 'timetable', label: 'Timetable', count: timetable.length },
    { id: 'attendance', label: 'Attendance' },
    { id: 'homework', label: 'Homework', count: homeworkItems.length },
    { id: 'exams', label: 'Exams' },
    { id: 'materials', label: 'Materials', count: studyMaterials.length },
    { id: 'communication', label: 'Communication' },
    { id: 'leave', label: 'Leave', count: leaveRequests.length },
    { id: 'performance', label: 'Performance', count: performanceReviews.length },
    { id: 'documents', label: 'Documents', count: teacher.documents?.length || 0 },
    { id: 'activity', label: 'Activity' },
  ];

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onBack}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
          >
            Back to Faculty Roster
          </Button>
          <div className="h-5 w-px bg-slate-200 hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500 font-semibold bg-slate-100 px-2 py-0.5 rounded-md">
              {teacher.employeeId}
            </span>
            <Badge variant="emerald" size="sm">
              {teacher.campusName}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSubjectModalOpen(true)}
            leftIcon={<BookOpen className="w-4 h-4" />}
          >
            Assign Subject
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsClassModalOpen(true)}
            leftIcon={<Users className="w-4 h-4" />}
          >
            Assign Class
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsLeaveModalOpen(true)}
            leftIcon={<Clock className="w-4 h-4" />}
          >
            Log Leave
          </Button>
          {teacher.employmentStatus === 'Active' ? (
            <Button variant="danger" size="sm" onClick={handleArchive}>
              Archive
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={handleRestore}>
              Restore Active
            </Button>
          )}
        </div>
      </div>

      {/* Hero Dossier Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-28 bg-linear-to-r from-emerald-700 via-teal-700 to-emerald-900 relative">
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
        </div>

        <div className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 -mt-14 mb-4">
            <div className="flex items-end gap-4">
              <img
                src={teacher.avatarUrl}
                alt={teacher.fullName}
                className="w-24 h-24 rounded-2xl object-cover ring-4 ring-white shadow-md bg-white shrink-0"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900">{teacher.fullName}</h1>
                  <Badge variant={teacher.employmentStatus === 'Active' ? 'emerald' : 'rose'} size="sm">
                    {teacher.employmentStatus}
                  </Badge>
                  <Badge variant="blue" size="sm">
                    {teacher.employmentType}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  {teacher.designationName} • <span className="text-emerald-700 font-semibold">{teacher.departmentName}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-500 font-medium pt-2 sm:pt-0">
              <div className="flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{teacher.workEmail}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{teacher.phone}</span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-4 border-t border-slate-100">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">Weekly Periods</span>
              <span className="text-lg font-black text-slate-900">{teacher.weeklyPeriodsCount || 14}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">Attendance Rate</span>
              <span className="text-lg font-black text-emerald-600">{teacher.attendanceRate || 98.4}%</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">Assigned Classes</span>
              <span className="text-lg font-black text-blue-600">{teacher.assignedClasses.length}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">Assigned Students</span>
              <span className="text-lg font-black text-indigo-600">{authorizedStudents.length}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">Leave Balance</span>
              <span className="text-lg font-black text-amber-600">
                {leaveBalances.reduce((sum, b) => sum + b.remaining, 0)} days
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">Faculty Rating</span>
              <div className="flex items-center gap-1 mt-0.5">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="text-sm font-black text-slate-900">4.9 / 5.0</span>
              </div>
            </div>
          </div>
        </div>

        {/* 16 Tabs Sub-Navigation */}
        <div className="px-6 border-t border-slate-200 bg-slate-50/50 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1 min-w-max py-2">
            {tabsList.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isActive ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Contents */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs min-h-[420px]">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6 text-xs animate-in fade-in duration-150">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Demographics & Contact */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-600" />
                  Personal Information
                </h3>
                <div className="space-y-2 text-slate-600">
                  <p><strong className="text-slate-800">Date of Birth:</strong> {teacher.dateOfBirth}</p>
                  <p><strong className="text-slate-800">Gender:</strong> {teacher.gender}</p>
                  <p><strong className="text-slate-800">Nationality:</strong> {teacher.nationality}</p>
                  <p><strong className="text-slate-800">Personal Email:</strong> {teacher.email}</p>
                  <p><strong className="text-slate-800">Address:</strong> {teacher.address?.street}, {teacher.address?.city}, {teacher.address?.state}</p>
                </div>
              </div>

              {/* Employment Profile */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-blue-600" />
                  Institutional Placement
                </h3>
                <div className="space-y-2 text-slate-600">
                  <p><strong className="text-slate-800">Department:</strong> {teacher.departmentName}</p>
                  <p><strong className="text-slate-800">Designation:</strong> {teacher.designationName}</p>
                  <p><strong className="text-slate-800">Joining Date:</strong> {teacher.joiningDate}</p>
                  <p><strong className="text-slate-800">Contract End:</strong> {teacher.contractEndDate || 'Permanent'}</p>
                  <p><strong className="text-slate-800">Reporting Manager:</strong> {teacher.reportingManagerName || 'Principal Dr. Hawthorne'}</p>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  Emergency Protocols
                </h3>
                <div className="space-y-2 text-slate-600">
                  <p><strong className="text-slate-800">Contact Person:</strong> {teacher.emergencyContact?.name || 'Thomas Jenkins'}</p>
                  <p><strong className="text-slate-800">Relationship:</strong> {teacher.emergencyContact?.relationship || 'Spouse'}</p>
                  <p><strong className="text-slate-800">Emergency Phone:</strong> {teacher.emergencyContact?.phone || '+1 (555) 849-2099'}</p>
                  <p><strong className="text-slate-800">Portal Access:</strong> {teacher.portalAccessEnabled ? 'Enabled (Active)' : 'Disabled'}</p>
                </div>
              </div>
            </div>

            {/* Teaching Bio & Philosophy */}
            <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
              <h3 className="font-bold text-emerald-950 text-sm mb-1.5">Teaching Philosophy & Bio</h3>
              <p className="text-emerald-900 text-xs leading-relaxed">
                {teacher.bio ||
                  'Dedicated educator committed to inquiry-based learning, rigorous STEM laboratories, and mentoring scholars for collegiate leadership.'}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: EMPLOYMENT */}
        {activeTab === 'employment' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <h3 className="font-bold text-slate-900 text-sm">Employment Dossier & Contract Records</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <p><strong className="text-slate-800">Employee ID:</strong> {teacher.employeeId}</p>
                <p><strong className="text-slate-800">Campus Assignment:</strong> {teacher.campusName}</p>
                <p><strong className="text-slate-800">Department:</strong> {teacher.departmentName}</p>
                <p><strong className="text-slate-800">Designation / Title:</strong> {teacher.designationName}</p>
                <p><strong className="text-slate-800">Employment Type:</strong> {teacher.employmentType}</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <p><strong className="text-slate-800">Official Work Email:</strong> {teacher.workEmail}</p>
                <p><strong className="text-slate-800">Joining Date:</strong> {teacher.joiningDate}</p>
                <p><strong className="text-slate-800">Contract Start Date:</strong> {teacher.contractStartDate || teacher.joiningDate}</p>
                <p><strong className="text-slate-800">Contract Renewal Date:</strong> {teacher.contractEndDate || 'Rolling Contract'}</p>
                <p><strong className="text-slate-800">Status:</strong> <Badge variant="emerald" size="sm">{teacher.employmentStatus}</Badge></p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: QUALIFICATIONS */}
        {activeTab === 'qualifications' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Academic Qualifications & Credentials</h3>
                <p className="text-slate-500 text-[11px]">Degrees, postgraduate qualifications, and professional board licenses.</p>
              </div>
              <Badge variant="blue" size="sm">{teacher.highestQualification}</Badge>
            </div>

            <div className="space-y-3">
              {teacher.qualifications && teacher.qualifications.length > 0 ? (
                teacher.qualifications.map((q) => (
                  <div key={q.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">{q.degree}</h4>
                        <p className="text-slate-600 text-[11px]">{q.institution} • {q.fieldOfStudy}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-800">{q.yearCompleted}</span>
                      {q.gradeOrGpa && <p className="text-[10px] text-emerald-700 font-semibold">{q.gradeOrGpa}</p>}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl text-slate-500 italic">
                  Highest Degree on Record: {teacher.highestQualification} ({teacher.yearsOfExperience} years experience)
                </div>
              )}
            </div>

            <h4 className="font-bold text-slate-900 text-xs pt-3">Certifications & Accreditations</h4>
            <div className="space-y-2">
              {teacher.certifications && teacher.certifications.length > 0 ? (
                teacher.certifications.map((c) => (
                  <div key={c.id} className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                    <div>
                      <h5 className="font-bold text-emerald-950">{c.title}</h5>
                      <span className="text-[10px] text-emerald-700 font-medium">{c.issuingOrganization} • Credential ID: {c.credentialId || 'N/A'}</span>
                    </div>
                    <Badge variant="emerald" size="sm">Valid Thru {c.expiryDate || 'Permanent'}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 italic">No additional specialty certifications listed.</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: SUBJECTS */}
        {activeTab === 'subjects' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Assigned Curriculum Subjects</h3>
                <p className="text-slate-500 text-[11px]">Active subject allocations for Academic Year 2026-2027.</p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsSubjectModalOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Allocate Subject
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {teacher.assignedSubjects.map((sub) => (
                <div
                  key={sub.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 transition-all shadow-xs space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {sub.subjectCode}
                    </span>
                    <Badge variant="blue" size="sm">{sub.periodsPerWeek} Periods/Wk</Badge>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{sub.subjectName}</h4>
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      {sub.gradeLevel} • <strong className="text-slate-700">{sub.classSectionName}</strong>
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                    <span>AY {sub.academicYearName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        teacherService.removeSubjectAssignment(teacher.id, sub.id, session);
                        onRefresh();
                      }}
                      className="text-rose-500 hover:text-rose-700 font-semibold"
                    >
                      Unassign
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: CLASSES */}
        {activeTab === 'classes' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Class & Homeroom Cohort Responsibilities</h3>
                <p className="text-slate-500 text-[11px]">Sections, homeroom supervision, and class teacher allocations.</p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsClassModalOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Assign Class
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {teacher.assignedClasses.map((cls) => (
                <div
                  key={cls.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 transition-all shadow-xs space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-base text-slate-900">{cls.classSectionName}</span>
                    <Badge variant={cls.isPrimaryClassTeacher ? 'emerald' : 'slate'} size="sm">
                      {cls.role}
                    </Badge>
                  </div>

                  <div className="space-y-1 text-slate-600 text-[11px]">
                    <p><strong className="text-slate-800">Grade Level:</strong> {cls.gradeLevel}</p>
                    <p><strong className="text-slate-800">Assigned Room:</strong> {cls.roomNumber || 'TBD'}</p>
                    <p><strong className="text-slate-800">Primary Class Teacher:</strong> {cls.isPrimaryClassTeacher ? 'Yes (Official Roster Lead)' : 'No'}</p>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        teacherService.removeClassAssignment(teacher.id, cls.classSectionId);
                        onRefresh();
                      }}
                      className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold"
                    >
                      Remove Assignment
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: STUDENTS */}
        {activeTab === 'students' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Authorized Student Rosters ({authorizedStudents.length})</h3>
                <p className="text-slate-500 text-[11px]">Enrolled students in this faculty member's assigned classes.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="pb-2">Student</th>
                    <th className="pb-2">Roll No</th>
                    <th className="pb-2">Class Cohort</th>
                    <th className="pb-2">Gender</th>
                    <th className="pb-2">Emergency Contact</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {authorizedStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 flex items-center gap-2.5">
                        <img
                          src={st.avatarUrl}
                          alt={st.fullName}
                          className="w-7 h-7 rounded-lg object-cover"
                        />
                        <span className="font-bold text-slate-800">{st.fullName}</span>
                      </td>
                      <td className="py-2.5 font-mono font-semibold text-slate-600">{st.rollNumber}</td>
                      <td className="py-2.5 font-medium text-slate-700">{st.classSectionName}</td>
                      <td className="py-2.5 text-slate-600">{st.gender}</td>
                      <td className="py-2.5 text-slate-600">{st.guardians?.[0]?.guardian?.fullName || 'Guardian'}</td>
                      <td className="py-2.5">
                        <Badge variant="emerald" size="sm">{st.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: TIMETABLE */}
        {activeTab === 'timetable' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Weekly Teaching Timetable Matrix</h3>
                <p className="text-slate-500 text-[11px]">Scheduled periods, class hours, and designated laboratories.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold text-[11px]">
                    <th className="p-2.5 border border-slate-200">Day</th>
                    <th className="p-2.5 border border-slate-200">Period</th>
                    <th className="p-2.5 border border-slate-200">Time</th>
                    <th className="p-2.5 border border-slate-200">Class Cohort</th>
                    <th className="p-2.5 border border-slate-200">Subject</th>
                    <th className="p-2.5 border border-slate-200">Room</th>
                  </tr>
                </thead>
                <tbody>
                  {timetable.map((tt) => (
                    <tr key={tt.id} className="hover:bg-emerald-50/40 transition-colors">
                      <td className="p-2.5 border border-slate-200 font-bold text-slate-900">{tt.dayOfWeek}</td>
                      <td className="p-2.5 border border-slate-200 font-mono font-semibold">{tt.periodName}</td>
                      <td className="p-2.5 border border-slate-200 font-mono text-slate-600">{tt.startTime} - {tt.endTime}</td>
                      <td className="p-2.5 border border-slate-200 font-semibold text-emerald-800">{tt.classSectionName}</td>
                      <td className="p-2.5 border border-slate-200 text-slate-800">{tt.subjectName}</td>
                      <td className="p-2.5 border border-slate-200 font-mono text-slate-500">{tt.roomNumber}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 8: ATTENDANCE */}
        {activeTab === 'attendance' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Faculty Attendance & Biometric Ingress</h3>
                <p className="text-slate-500 text-[11px]">Verified biometric turnstile check-in logs and monthly compliance.</p>
              </div>
              <Badge variant="emerald" size="sm">{teacher.attendanceRate}% Present</Badge>
            </div>

            <div className="space-y-2">
              {attendanceLogs.map((att) => (
                <div key={att.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                      <CheckCircle className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{att.date}</p>
                      <span className="text-[10px] text-slate-500 font-mono">
                        Check-in: {att.checkInTime} • Check-out: {att.checkOutTime || 'Active'} • {att.workingHours} hrs
                      </span>
                    </div>
                  </div>
                  <Badge variant="emerald" size="sm">{att.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 9: HOMEWORK */}
        {activeTab === 'homework' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <h3 className="font-bold text-slate-900 text-sm">Homework Assignments & Submissions</h3>
            <div className="space-y-3">
              {homeworkItems.map((hw) => (
                <div key={hw.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-bold text-slate-900 text-sm">{hw.title}</h4>
                    <Badge variant="blue" size="sm">{hw.status}</Badge>
                  </div>
                  <p className="text-slate-600 text-[11px]">{hw.description}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-200">
                    <span>Due: {hw.dueDate} • Marks: {hw.totalMarks}</span>
                    <span className="font-bold text-emerald-700">
                      {hw.submissionsCount} / {hw.totalStudents} Submissions ({Math.round((hw.submissionsCount / hw.totalStudents) * 100)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 10: EXAMS */}
        {activeTab === 'exams' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <h3 className="font-bold text-slate-900 text-sm">Assessments & Examination Schedule</h3>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
              <h4 className="font-bold text-blue-950">Mid-Term Assessment 2026</h4>
              <p className="text-blue-800 text-[11px]">
                Scheduled for Section 10-A (Honors) — Advanced Biology Exam on September 24, 2026.
              </p>
              <Badge variant="blue" size="sm">Gradebook Link Ready</Badge>
            </div>
          </div>
        )}

        {/* TAB 11: MATERIALS */}
        {activeTab === 'materials' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <h3 className="font-bold text-slate-900 text-sm">Published Digital Study Materials & Slides</h3>
            <div className="space-y-2">
              {studyMaterials.map((mat) => (
                <div key={mat.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-emerald-600" />
                    <div>
                      <p className="font-bold text-slate-800">{mat.title}</p>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {mat.classSectionName} • {mat.downloadsCount} downloads
                      </span>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />}>
                    Download
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 12: COMMUNICATION */}
        {activeTab === 'communication' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <h3 className="font-bold text-slate-900 text-sm">Parent & Administrative Communication</h3>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center py-8 text-slate-500">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="font-semibold">Integrated Messaging Channel</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Direct parent inquiries and administrative notices are synchronized with the central portal.
              </p>
            </div>
          </div>
        )}

        {/* TAB 13: LEAVE */}
        {activeTab === 'leave' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Leave Balances & Absence Requests</h3>
                <p className="text-slate-500 text-[11px]">Annual quotas, utilized days, and pending review requests.</p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsLeaveModalOpen(true)}
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Apply / Record Leave
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {leaveBalances.map((b) => (
                <div key={b.leaveTypeId} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="font-bold text-slate-700 block mb-1">{b.leaveTypeName}</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl font-black text-emerald-700">{b.remaining}</span>
                    <span className="text-[10px] text-slate-400 font-bold">/ {b.totalAllowed} days left</span>
                  </div>
                </div>
              ))}
            </div>

            <h4 className="font-bold text-slate-900 text-xs pt-3">Leave Request History</h4>
            <div className="space-y-2">
              {leaveRequests.map((req) => (
                <div key={req.id} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{req.leaveTypeName}</span>
                      <Badge variant={req.status === 'Approved' ? 'emerald' : req.status === 'Pending' ? 'amber' : 'rose'} size="sm">
                        {req.status}
                      </Badge>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {req.startDate} to {req.endDate} ({req.totalDays} day{req.totalDays > 1 ? 's' : ''}) • Reason: {req.reason}
                    </p>
                  </div>
                  {req.reviewedByName && (
                    <span className="text-[10px] text-slate-400 italic">Reviewed by {req.reviewedByName}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 14: PERFORMANCE */}
        {activeTab === 'performance' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <h3 className="font-bold text-slate-900 text-sm">Faculty Performance Reviews & Classroom Evaluations</h3>
            {performanceReviews.map((rev) => (
              <div key={rev.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{rev.period} ({rev.academicYear})</h4>
                    <span className="text-[10px] text-slate-500">Evaluated by {rev.reviewerName}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < rev.overallRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-slate-700 italic bg-white p-3 rounded-xl border border-slate-200">
                  "{rev.observationNotes}"
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="font-bold text-emerald-950 block mb-1">Key Strengths</span>
                    <ul className="list-disc list-inside text-[11px] text-emerald-900 space-y-0.5">
                      {rev.strengths.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-200">
                    <span className="font-bold text-blue-950 block mb-1">Pedagogical Goals</span>
                    <ul className="list-disc list-inside text-[11px] text-blue-900 space-y-0.5">
                      {rev.goals.map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 15: DOCUMENTS */}
        {activeTab === 'documents' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Confidential HR & Credential Documents</h3>
                <p className="text-slate-500 text-[11px]">Degrees, signed employment contracts, background checks, and ID proofs.</p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsDocModalOpen(true)}
                leftIcon={<Upload className="w-4 h-4" />}
              >
                Upload Document
              </Button>
            </div>

            <div className="space-y-2">
              {teacher.documents && teacher.documents.length > 0 ? (
                teacher.documents.map((doc) => (
                  <div key={doc.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{doc.title}</span>
                          <Badge variant="emerald" size="sm">Verified Record</Badge>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {doc.fileName} • {(doc.fileSize / 1024 / 1024).toFixed(2)} MB • {new Date(doc.uploadedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />}>
                      Download
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-400 italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  No verified documents uploaded yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 16: ACTIVITY */}
        {activeTab === 'activity' && (
          <div className="space-y-4 text-xs animate-in fade-in duration-150">
            <h3 className="font-bold text-slate-900 text-sm">Security & Administrative Activity Trail</h3>
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    <div>
                      <span className="font-bold text-slate-800">{log.action}</span>
                      <p className="text-[11px] text-slate-600">{log.changesSummary}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                    <p className="text-[10px] text-slate-500 font-semibold">{log.actorName}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Operational Modals */}
      <TeacherSubjectAssignModal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        teacher={teacher}
        onSuccess={onRefresh}
      />

      <TeacherClassAssignModal
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        teacher={teacher}
        onSuccess={onRefresh}
      />

      <TeacherLeaveModal
        isOpen={isLeaveModalOpen}
        onClose={() => setIsLeaveModalOpen(false)}
        teacher={teacher}
        onSuccess={onRefresh}
      />

      <TeacherDocumentModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        teacher={teacher}
        onSuccess={onRefresh}
      />
    </div>
  );
};

import React, { useState } from 'react';
import {
  User,
  GraduationCap,
  Calendar,
  FileText,
  DollarSign,
  Clock,
  Bell,
  MessageSquare,
  FileCheck,
  LifeBuoy,
  ShieldCheck,
  Activity,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Download,
  Lock,
  Smartphone,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { ParentProfile, ParentRelationshipType } from '../../types/parent';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { parentService } from '../../services/parents/parentService';
import { parentPortalService } from '../../services/parents/parentPortalService';
import { studentService } from '../../services/students/studentService';
import { UserSession } from '../../types/auth';

interface ParentProfileViewProps {
  parentId: string;
  onBack: () => void;
  session: UserSession | null;
}

export const ParentProfileView: React.FC<ParentProfileViewProps> = ({
  parentId,
  onBack,
  session,
}) => {
  const [parent, setParent] = useState<ParentProfile | null>(() =>
    parentService.getParentById(parentId, session)
  );

  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'children'
    | 'attendance'
    | 'homework'
    | 'exams'
    | 'fees'
    | 'timetable'
    | 'notices'
    | 'communication'
    | 'documents'
    | 'requests'
    | 'pickups'
    | 'activity'
  >('overview');

  // Modals
  const [isLinkChildOpen, setIsLinkChildOpen] = useState(false);
  const [selectedStudentToLink, setSelectedStudentToLink] = useState('');
  const [linkRelation, setLinkRelation] = useState<ParentRelationshipType>('Mother');
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState('report_card');

  // Refresh helper
  const reload = () => {
    const updated = parentService.getParentById(parentId, session);
    setParent(updated);
  };

  if (!parent) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-slate-800">Parent Record Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">
          The requested parent dossier could not be retrieved or is restricted.
        </p>
        <Button variant="outline" size="sm" onClick={onBack} className="mt-4">
          Return to Directory
        </Button>
      </div>
    );
  }

  // Linked children data
  const primaryChild = parent.relationships[0]?.student;
  const primaryStudentId = primaryChild?.id || 'std_001';

  // Sub-service queries
  const attendanceData = parentPortalService.getChildAttendance(primaryStudentId, session);
  const homeworkData = parentPortalService.getChildHomework(primaryStudentId, session);
  const examData = parentPortalService.getChildExamResults(primaryStudentId, session);
  const feeData = parentPortalService.getChildFees(primaryStudentId, session);
  const timetableData = parentPortalService.getChildTimetable(primaryStudentId, session);
  const parentDocs = parentService.getDocumentsForParent(parent.id);
  const parentRequests = parentService.getRequestsForParent(parent.id);
  const parentPickups = parentService.getPickupsForParent(parent.id);
  const activeSessions = parentService.getActiveSessions(parent.id);

  // Link child handler
  const handleLinkChild = () => {
    if (!selectedStudentToLink) return;
    parentService.linkStudentToParent(
      parent.id,
      selectedStudentToLink,
      linkRelation,
      {
        isPrimaryGuardian: true,
        isEmergencyContact: true,
        canPickup: true,
        canReceiveNotifications: true,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: true,
      },
      session
    );
    setIsLinkChildOpen(false);
    setSelectedStudentToLink('');
    reload();
  };

  const handleUnlink = (studentId: string) => {
    if (confirm('Are you sure you want to detach this student from the parent profile?')) {
      parentService.unlinkStudentFromParent(parent.id, studentId, session);
      reload();
    }
  };

  const handleUploadDoc = () => {
    if (!docTitle.trim()) return;
    parentService.uploadDocument(
      {
        organizationId: parent.organizationId,
        campusId: parent.campusId,
        parentId: parent.id,
        studentId: primaryChild?.id,
        studentName: primaryChild?.fullName,
        title: docTitle.trim(),
        documentType: docType as any,
        fileName: `${docTitle.toLowerCase().replace(/\s+/g, '_')}.pdf`,
        fileSize: 1240000,
        mimeType: 'application/pdf',
        uploadedByUserId: session?.userId || 'usr_admin_01',
        uploadedByUserName: session?.fullName || 'Staff Administrator',
        isVerified: true,
        verifiedBy: session?.fullName || 'Staff Administrator',
        verifiedAt: new Date().toISOString(),
        securityLevel: 'parent_student',
        downloadUrl: '/api/documents/download',
      },
      session
    );
    setIsUploadDocOpen(false);
    setDocTitle('');
    reload();
  };

  const availableStudents = studentService
    .getStudents({ page: 1, pageSize: 50 }, session)
    .students.filter((s) => !parent.relationships.some((r) => r.studentId === s.id));

  const TABS = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'children', label: `Children (${parent.relationships.length})`, icon: GraduationCap },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'homework', label: 'Homework', icon: FileText },
    { id: 'exams', label: 'Exams & Results', icon: FileCheck },
    { id: 'fees', label: 'Fees & Finance', icon: DollarSign },
    { id: 'timetable', label: 'Timetable', icon: Clock },
    { id: 'notices', label: 'Notices', icon: Bell },
    { id: 'communication', label: 'Messages', icon: MessageSquare },
    { id: 'documents', label: `Documents (${parentDocs.length})`, icon: FileCheck },
    { id: 'requests', label: `Requests (${parentRequests.length})`, icon: LifeBuoy },
    { id: 'pickups', label: `Pickups (${parentPickups.length})`, icon: ShieldCheck },
    { id: 'activity', label: 'Security & Sessions', icon: Activity },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <button
              onClick={onBack}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
              title="Return to Directory"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-2xl flex items-center justify-center shadow-md ring-4 ring-emerald-50 shrink-0">
              {parent.avatarUrl ? (
                <img
                  src={parent.avatarUrl}
                  alt={parent.fullName}
                  className="w-full h-full rounded-2xl object-cover"
                />
              ) : (
                `${parent.firstName[0]}${parent.lastName[0]}`
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-slate-900">{parent.fullName}</h1>
                <Badge variant="slate" size="sm">
                  {parent.primaryRelationship}
                </Badge>
                <Badge
                  variant={
                    parent.status === 'Active'
                      ? 'emerald'
                      : parent.status === 'Pending'
                      ? 'amber'
                      : 'rose'
                  }
                  size="sm"
                  dot
                >
                  {parent.status}
                </Badge>
                <Badge variant="blue" size="sm">
                  {parent.campusName}
                </Badge>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-500 mt-2 flex-wrap">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {parent.email}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {parent.phone}
                </span>
                <span className="flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  {parent.occupation || 'Parent / Guardian'}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {parent.city}, {parent.state}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end lg:self-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLinkChildOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Link Student
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsUploadDocOpen(true)}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Add Document
            </Button>
          </div>
        </div>

        {/* 13 Tab Navigation */}
        <div className="flex items-center gap-1 mt-6 pt-4 border-t border-slate-100 overflow-x-auto scrollbar-thin">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="p-4">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Linked Children</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{parent.relationships.length}</p>
                <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">Active Enrolled</span>
              </Card>
              <Card className="p-4">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Avg Attendance</span>
                <p className="text-2xl font-black text-emerald-600 mt-1">97.5%</p>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Past 30 Days</span>
              </Card>
              <Card className="p-4">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Pending Tasks</span>
                <p className="text-2xl font-black text-blue-600 mt-1">2 Due</p>
                <span className="text-[10px] text-slate-400 mt-0.5 block">Homework problem sets</span>
              </Card>
              <Card className="p-4">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Fee Clearance</span>
                <p className="text-2xl font-black text-purple-600 mt-1">100%</p>
                <span className="text-[10px] text-purple-600 font-semibold mt-0.5 block">Cleared to date</span>
              </Card>
            </div>

            {/* Linked Children Dossier Cards */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle>Enrolled Sibling Profiles</CardTitle>
                  <CardDescription>Academic status, grade level, and relationship privileges.</CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setIsLinkChildOpen(true)}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Child Link
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {parent.relationships.map((rel) => {
                  const student = rel.student;
                  return (
                    <div
                      key={rel.id}
                      className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-xs">
                            {student?.firstName[0] || 'S'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-slate-900">
                                {student?.fullName || 'Enrolled Student'}
                              </h4>
                              <Badge variant="slate" size="xs">
                                {rel.relationship}
                              </Badge>
                              {rel.isPrimaryGuardian && (
                                <Badge variant="emerald" size="xs">
                                  Primary Guardian
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {student?.gradeLevel} • Adm: {student?.admissionNumber} • Roll: {student?.rollNumber}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant="blue" size="xs">
                            {student?.campusName || 'Main Campus'}
                          </Badge>
                          <button
                            onClick={() => handleUnlink(rel.studentId)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-lg"
                            title="Unlink student"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Permissions Chips */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-200/60">
                        {rel.canPickup && (
                          <span className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                            ✓ Pickup
                          </span>
                        )}
                        {rel.canViewAttendance && (
                          <span className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                            ✓ Attendance
                          </span>
                        )}
                        {rel.canViewResults && (
                          <span className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                            ✓ Results
                          </span>
                        )}
                        {rel.canViewFees && (
                          <span className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                            ✓ Billing
                          </span>
                        )}
                        {rel.canCommunicate && (
                          <span className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                            ✓ Messages
                          </span>
                        )}
                        {rel.isEmergencyContact && (
                          <span className="text-[10px] font-semibold bg-rose-50 border border-rose-200 text-rose-700 px-2 py-0.5 rounded-md">
                            🚨 Emergency Contact
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Demographic Details */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Guardian Dossier</CardTitle>
                <CardDescription>Personal and official contact records.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Full Name</span>
                  <span className="font-bold text-slate-800">{parent.fullName}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Gender</span>
                  <span className="font-bold text-slate-800">{parent.gender || 'Not specified'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Primary Email</span>
                  <span className="font-bold text-slate-800">{parent.email}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Phone</span>
                  <span className="font-bold text-slate-800">{parent.phone}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Alternate Phone</span>
                  <span className="font-bold text-slate-800">{parent.alternatePhone || 'None'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Occupation</span>
                  <span className="font-bold text-slate-800">{parent.occupation || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Employer</span>
                  <span className="font-bold text-slate-800">{parent.employer || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Address</span>
                  <span className="font-bold text-slate-800 text-right">
                    {parent.address}, {parent.city}, {parent.state}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">Channel Preference</span>
                  <Badge variant="slate" size="xs">
                    {parent.communicationPreference.toUpperCase()}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Portal Security */}
            <Card className="p-5 bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h4 className="text-xs font-bold text-white">Parent Portal Status</h4>
              </div>
              <p className="text-[11px] text-slate-300">
                Guardian has full access enabled. Last authenticated on{' '}
                {parent.lastLoginAt ? new Date(parent.lastLoginAt).toLocaleDateString() : 'Active session'}.
              </p>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-700">
                <Badge variant="emerald" size="xs">
                  2FA: {parent.isTwoFactorEnabled ? 'Enabled' : 'Disabled'}
                </Badge>
                <Badge variant="blue" size="xs">
                  Role: Parent
                </Badge>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: CHILDREN */}
      {activeTab === 'children' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Linked Children & Permission Matrix</CardTitle>
              <CardDescription>
                Customize granular visibility gates for each linked student.
              </CardDescription>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsLinkChildOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Link Enrolled Student
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {parent.relationships.map((rel) => (
              <div
                key={rel.id}
                className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 font-black flex items-center justify-center text-sm">
                      {rel.student?.firstName[0] || 'S'}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {rel.student?.fullName || 'Student'}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {rel.student?.gradeLevel} • Section: {rel.student?.classSectionName} • Adm:{' '}
                        {rel.student?.admissionNumber}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => handleUnlink(rel.studentId)}
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    Unlink
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-slate-400 block text-[10px]">Academic Attendance</span>
                    <span className="font-bold text-slate-800">
                      {rel.canViewAttendance ? 'Authorized (Live)' : 'Restricted'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-slate-400 block text-[10px]">Exams & Report Cards</span>
                    <span className="font-bold text-slate-800">
                      {rel.canViewResults ? 'Authorized (Full)' : 'Restricted'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-slate-400 block text-[10px]">Fee Billing & Invoices</span>
                    <span className="font-bold text-slate-800">
                      {rel.canViewFees ? 'Authorized (Pay Online)' : 'Restricted'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-slate-400 block text-[10px]">Campus Gate Pickup</span>
                    <span className="font-bold text-slate-800">
                      {rel.canPickup ? 'Authorized Pass' : 'Restricted'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: ATTENDANCE */}
      {activeTab === 'attendance' && (
        <Card>
          <CardHeader>
            <CardTitle>Child Academic Attendance Records</CardTitle>
            <CardDescription>Daily check-in timestamps, excuses, and monthly trend analysis.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {attendanceData ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 bg-emerald-50 rounded-xl text-center">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase">Present Days</span>
                    <p className="text-xl font-black text-emerald-700 mt-0.5">{attendanceData.presentDays}</p>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-xl text-center">
                    <span className="text-[10px] font-bold text-rose-800 uppercase">Absent Days</span>
                    <p className="text-xl font-black text-rose-700 mt-0.5">{attendanceData.absentDays}</p>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-xl text-center">
                    <span className="text-[10px] font-bold text-amber-800 uppercase">Late Check-ins</span>
                    <p className="text-xl font-black text-amber-700 mt-0.5">{attendanceData.lateDays}</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-xl text-center">
                    <span className="text-[10px] font-bold text-blue-800 uppercase">Excused Medical</span>
                    <p className="text-xl font-black text-blue-700 mt-0.5">{attendanceData.excusedDays}</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-xl text-center">
                    <span className="text-[10px] font-bold text-purple-800 uppercase">Overall Rate</span>
                    <p className="text-xl font-black text-purple-700 mt-0.5">
                      {attendanceData.attendancePercentage}%
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {attendanceData.recentLogs.map((log, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50">
                      <div>
                        <span className="font-bold text-slate-800">{log.date}</span>
                        <span className="text-slate-400 ml-2">({log.day})</span>
                        {log.remarks && <p className="text-[11px] text-slate-500 mt-0.5">{log.remarks}</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500 text-[11px]">
                          {log.checkInTime ? `${log.checkInTime} – ${log.checkOutTime}` : 'All-day'}
                        </span>
                        <Badge
                          variant={
                            log.status === 'Present'
                              ? 'emerald'
                              : log.status === 'Late'
                              ? 'amber'
                              : log.status === 'Excused'
                              ? 'blue'
                              : 'rose'
                          }
                          size="xs"
                        >
                          {log.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-400 text-center py-4">No attendance data linked.</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: HOMEWORK */}
      {activeTab === 'homework' && (
        <Card>
          <CardHeader>
            <CardTitle>Child Active Homework & Problem Sets</CardTitle>
            <CardDescription>Subject assignments, due dates, and grading feedback.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {homeworkData.map((hw) => (
              <div key={hw.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">
                      {hw.subjectName}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900">{hw.title}</h4>
                  </div>
                  <Badge
                    variant={
                      hw.status === 'Graded'
                        ? 'purple'
                        : hw.status === 'Submitted'
                        ? 'blue'
                        : hw.status === 'Pending'
                        ? 'amber'
                        : 'rose'
                    }
                    size="xs"
                  >
                    {hw.status}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">{hw.description}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-200">
                  <span>Assigned by: {hw.teacherName}</span>
                  <span>Due: {hw.dueDate}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 5: EXAMS & RESULTS */}
      {activeTab === 'exams' && (
        <Card>
          <CardHeader>
            <CardTitle>Exams & Academic Progress Assessment</CardTitle>
            <CardDescription>Term assessment scorecards and verified progress certificates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {examData.map((ex) => (
              <div key={ex.id} className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{ex.examName}</h4>
                    <p className="text-xs text-slate-500">
                      {ex.term} • Rank: {ex.rankInClass} • Overall GPA: {ex.overallGpa}
                    </p>
                  </div>
                  <Badge variant="emerald" size="sm">
                    {ex.grade}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {ex.subjects.map((sub, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block truncate">{sub.subjectName}</span>
                      <p className="font-bold text-slate-800 mt-1">
                        {sub.obtainedMarks} / {sub.maxMarks}
                      </p>
                      <Badge variant="blue" size="xs" className="mt-1">
                        Grade: {sub.grade}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 6: FEES */}
      {activeTab === 'fees' && (
        <Card>
          <CardHeader>
            <CardTitle>Fee Statements & Invoices</CardTitle>
            <CardDescription>Term tuition schedules, payment history, and receipt downloads.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {feeData && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Annual Tuition</span>
                    <p className="text-xl font-black text-slate-900 mt-0.5">${feeData.totalAnnualFee}</p>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl">
                    <span className="text-[10px] text-emerald-800 uppercase font-bold">Total Paid</span>
                    <p className="text-xl font-black text-emerald-700 mt-0.5">${feeData.totalPaid}</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-xl">
                    <span className="text-[10px] text-blue-800 uppercase font-bold">Outstanding Balance</span>
                    <p className="text-xl font-black text-blue-700 mt-0.5">${feeData.totalOutstanding}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {feeData.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{inv.title}</span>
                          <span className="font-mono text-[10px] text-slate-400">({inv.invoiceNumber})</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Amount: ${inv.amount} • Due Date: {inv.dueDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={inv.status === 'paid' ? 'emerald' : 'amber'} size="xs">
                          {inv.status.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 7: TIMETABLE */}
      {activeTab === 'timetable' && (
        <Card>
          <CardHeader>
            <CardTitle>Child Weekly Academic Timetable</CardTitle>
            <CardDescription>Daily class periods, instructor assignments, and room locations.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {timetableData.slice(0, 3).map((day, idx) => (
              <div key={idx} className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800">{day.dayName}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  {day.periods.map((p, pIdx) => (
                    <div
                      key={pIdx}
                      className={`p-2.5 rounded-xl border text-xs ${
                        p.isBreak
                          ? 'bg-amber-50/60 border-amber-200 text-amber-800'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400 block">
                        {p.startTime} - {p.endTime}
                      </span>
                      <p className="font-bold truncate mt-0.5">{p.subject}</p>
                      {!p.isBreak && (
                        <p className="text-[10px] text-slate-500 truncate">
                          {p.teacher} • {p.room}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 8: NOTICES */}
      {activeTab === 'notices' && (
        <Card>
          <CardHeader>
            <CardTitle>Parent Broadcast Notices & Bulletins</CardTitle>
            <CardDescription>Targeted announcements from school leadership and administration.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {parentPortalService.getNotices().map((not) => (
              <div key={not.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-start justify-between">
                  <h4 className="text-xs font-bold text-slate-900">{not.title}</h4>
                  <Badge variant={not.priority === 'urgent' ? 'rose' : 'blue'} size="xs">
                    {not.priority.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">{not.message}</p>
                <div className="text-[10px] text-slate-400 pt-1">Published: {not.publishDate}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 9: COMMUNICATION */}
      {activeTab === 'communication' && (
        <Card>
          <CardHeader>
            <CardTitle>Direct Messages with Teachers</CardTitle>
            <CardDescription>Historical conversations regarding academic feedback and welfare.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {parentPortalService.getMessagesForParent(parent.id).map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-2xl border space-y-2 text-xs ${
                  msg.isFromParent
                    ? 'bg-emerald-50/60 border-emerald-200 ml-8'
                    : 'bg-slate-50 border-slate-200 mr-8'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{msg.senderName}</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(msg.sentAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-slate-700">{msg.body}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 10: DOCUMENTS */}
      {activeTab === 'documents' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Verified Parent & Student Documents</CardTitle>
              <CardDescription>
                Official PDF certificates, custody agreements, and report cards.
              </CardDescription>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsUploadDocOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Upload Document
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {parentDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <FileCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-900">{doc.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {doc.documentType} • {(doc.fileSize / 1024 / 1024).toFixed(2)} MB • Verified by{' '}
                      {doc.verifiedBy || 'Staff'}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="xs" leftIcon={<Download className="w-3.5 h-3.5" />}>
                  Download
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 11: REQUESTS */}
      {activeTab === 'requests' && (
        <Card>
          <CardHeader>
            <CardTitle>Submitted Parent Requests & Inquiries</CardTitle>
            <CardDescription>Formal leave applications, certificate requests, and tickets.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {parentRequests.map((req) => (
              <div key={req.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">
                      {req.category.replace('_', ' ')}
                    </span>
                    <h4 className="font-bold text-slate-900">{req.subject}</h4>
                  </div>
                  <Badge
                    variant={
                      req.status === 'Approved'
                        ? 'emerald'
                        : req.status === 'In Progress'
                        ? 'blue'
                        : 'amber'
                    }
                    size="xs"
                  >
                    {req.status}
                  </Badge>
                </div>
                <p className="text-slate-600">{req.description}</p>
                {req.staffResponse && (
                  <div className="p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-emerald-900">
                    <span className="font-bold block text-[10px]">Staff Response:</span>
                    {req.staffResponse}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 12: PICKUPS */}
      {activeTab === 'pickups' && (
        <Card>
          <CardHeader>
            <CardTitle>Gate Pickup Authorizations</CardTitle>
            <CardDescription>Authorized emergency and regular pickup persons.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {parentPickups.map((pick) => (
              <div
                key={pick.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div>
                  <h4 className="font-bold text-slate-900">{pick.authorizedPersonName}</h4>
                  <p className="text-[11px] text-slate-500">
                    Relationship: {pick.relationship} • Phone: {pick.phone}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{pick.notes}</p>
                </div>
                <Badge variant="emerald" size="xs">
                  {pick.authorizationStatus}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 13: SECURITY */}
      {activeTab === 'activity' && (
        <Card>
          <CardHeader>
            <CardTitle>Active Device Sessions & Login Security</CardTitle>
            <CardDescription>Review authenticated hardware sessions and revoke devices.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeSessions.map((sess) => (
              <div
                key={sess.id}
                className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-slate-400 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-900">
                      {sess.deviceName} {sess.isCurrentDevice && '(Current Device)'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {sess.browser} • {sess.location} • IP: {sess.ipAddress}
                    </p>
                  </div>
                </div>
                {!sess.isCurrentDevice && (
                  <Button variant="outline" size="xs" className="text-rose-600 hover:bg-rose-50">
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Link Child Modal */}
      <Modal
        isOpen={isLinkChildOpen}
        onClose={() => setIsLinkChildOpen(false)}
        title="Link Student to Guardian"
        description="Establish formal guardianship link with admission records."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsLinkChildOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleLinkChild}>
              Confirm Linkage
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Select Student</label>
            <select
              value={selectedStudentToLink}
              onChange={(e) => setSelectedStudentToLink(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
            >
              <option value="">-- Choose enrolled student --</option>
              {availableStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.gradeLevel} - {s.admissionNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Relationship</label>
            <select
              value={linkRelation}
              onChange={(e) => setLinkRelation(e.target.value as any)}
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
            >
              <option value="Mother">Mother</option>
              <option value="Father">Father</option>
              <option value="Legal Guardian">Legal Guardian</option>
              <option value="Grandparent">Grandparent</option>
              <option value="Uncle/Aunt">Uncle / Aunt</option>
              <option value="Sibling">Sibling</option>
            </select>
          </div>
        </div>
      </Modal>

      {/* Upload Document Modal */}
      <Modal
        isOpen={isUploadDocOpen}
        onClose={() => setIsUploadDocOpen(false)}
        title="Upload Verified Document"
        description="Attach PDF files to parent record."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsUploadDocOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleUploadDoc}>
              Upload Document
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Document Title"
            placeholder="e.g. Official Custody Order / Report Card"
            required
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
          />
          <div>
            <label className="block font-bold text-slate-700 mb-1">Document Category</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
            >
              <option value="report_card">Progress Report Card</option>
              <option value="admission_document">Admission Agreement</option>
              <option value="fee_invoice">Fee Receipt / Invoice</option>
              <option value="custody_order">Legal Custody Order</option>
              <option value="certificate">Bonafide Certificate</option>
              <option value="other">Other Official Document</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
};

import React, { useState, useMemo, useEffect } from 'react';
import {
  GraduationCap,
  Users,
  Layers,
  ArrowRightLeft,
  Hash,
  Sparkles,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building2,
  Calendar,
  Download,
  Printer,
  History,
  FileCheck2,
  UserPlus,
  BarChart3,
  ShieldCheck,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { authService } from '../../services/auth/authService';
import {
  StudentEnrollmentRecord,
  EnrollmentStatus,
  EnrollmentType,
  EnrollmentStatsSummary,
  EnrollmentChangeRequest,
} from '../../types/enrollment';
import { EnrollStudentWizardModal } from './EnrollStudentWizardModal';
import { BulkEnrollmentModal } from './BulkEnrollmentModal';
import { StudentTransferModal } from './StudentTransferModal';
import { EnrollmentHistoryTimelineModal } from './EnrollmentHistoryTimelineModal';
import { ClassSectionRostersView } from './ClassSectionRostersView';
import { RollNumberManagementView } from './RollNumberManagementView';

export type EnrollmentTabKey =
  | 'directory'
  | 'rosters'
  | 'roll_numbers'
  | 'transfers'
  | 'requests'
  | 'analytics';

export const StudentAcademicEnrollmentHub: React.FC = () => {
  const session = authService.getSession();
  const academicYears = useMemo(() => academicYearService.getAcademicYears(session), [session]);
  const currentYear = useMemo(() => academicYearService.getCurrentAcademicYear(), []);
  const classes = useMemo(() => classSectionService.getClasses(session), [session]);
  const sections = useMemo(() => classSectionService.getSections(session), [session]);

  const [activeTab, setActiveTab] = useState<EnrollmentTabKey>('directory');
  const [refreshKey, setRefreshKey] = useState(0);

  // Filters for Directory Tab
  const [search, setSearch] = useState('');
  const [selectedYearId, setSelectedYearId] = useState<string>(currentYear?.id || 'ay_2026_2027');
  const [selectedCampusId, setSelectedCampusId] = useState<string>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardPreselectedSection, setWizardPreselectedSection] = useState<string | undefined>(undefined);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [transferTargetEnrollment, setTransferTargetEnrollment] = useState<StudentEnrollmentRecord | null>(null);
  const [timelineStudentId, setTimelineStudentId] = useState<string | null>(null);

  // Status message state
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dynamic statistics
  const stats: EnrollmentStatsSummary = useMemo(() => {
    return studentEnrollmentService.getStatsSummary(
      selectedYearId === 'all' ? undefined : selectedYearId,
      session
    );
  }, [selectedYearId, refreshKey, session]);

  // Filtered enrollments for directory
  const paginatedResult = useMemo(() => {
    return studentEnrollmentService.getEnrollments(
      {
        page,
        pageSize,
        search,
        academicYearId: selectedYearId === 'all' ? undefined : selectedYearId,
        campusId: selectedCampusId === 'all' ? undefined : selectedCampusId,
        classId: selectedClassId === 'all' ? undefined : selectedClassId,
        sectionId: selectedSectionId === 'all' ? undefined : selectedSectionId,
        status: selectedStatus === 'all' ? undefined : (selectedStatus as EnrollmentStatus),
        enrollmentType: selectedType === 'all' ? undefined : (selectedType as EnrollmentType),
        sortBy: 'rollNumber',
        sortDirection: 'asc',
      },
      session
    );
  }, [
    page,
    pageSize,
    search,
    selectedYearId,
    selectedCampusId,
    selectedClassId,
    selectedSectionId,
    selectedStatus,
    selectedType,
    refreshKey,
    session,
  ]);

  // Change requests
  const changeRequests: EnrollmentChangeRequest[] = useMemo(() => {
    return studentEnrollmentService.getChangeRequests({
      academicYearId: selectedYearId === 'all' ? undefined : selectedYearId,
    }, session);
  }, [selectedYearId, refreshKey, session]);

  // Listen for background data changes
  useEffect(() => {
    const unsub = studentEnrollmentService.subscribe(() => {
      setRefreshKey((k) => k + 1);
    });
    return unsub;
  }, []);

  const handleOpenWizard = (sectionId?: string) => {
    setWizardPreselectedSection(sectionId);
    setIsWizardOpen(true);
  };

  const handleApproveRequest = (requestId: string) => {
    try {
      studentEnrollmentService.reviewChangeRequest(
        requestId,
        'approved',
        'Approved by Academic Dean',
        session
      );
      setToastMessage({ type: 'success', text: 'Enrollment change request approved.' });
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err.message || 'Failed to approve request.' });
    }
  };

  const handleRejectRequest = (requestId: string) => {
    try {
      studentEnrollmentService.reviewChangeRequest(
        requestId,
        'rejected',
        'Rejected due to section capacity constraint',
        session
      );
      setToastMessage({ type: 'success', text: 'Enrollment change request rejected.' });
    } catch (err: any) {
      setToastMessage({ type: 'error', text: err.message || 'Failed to reject request.' });
    }
  };

  const tabs: { key: EnrollmentTabKey; label: string; icon: React.ElementType; badge?: string | number }[] = [
    { key: 'directory', label: 'Enrollment Directory', icon: Users, badge: stats.totalEnrolled },
    { key: 'rosters', label: 'Class & Section Rosters', icon: Layers },
    { key: 'roll_numbers', label: 'Roll Number Sequencer', icon: Hash },
    { key: 'transfers', label: 'Transfers & History', icon: ArrowRightLeft },
    { key: 'requests', label: 'Change Approvals', icon: FileCheck2, badge: stats.pendingRequests > 0 ? stats.pendingRequests : undefined },
    { key: 'analytics', label: 'Capacity Analytics', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      {/* Module Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold tracking-wide uppercase">
              Phase 7D Active
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">
              Student Academic Enrollments, Section Rosters & Roll Management
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
            Academic Enrollment & Section Management
          </h1>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsBulkOpen(true)}
            leftIcon={<Users className="w-4 h-4 text-blue-600" />}
          >
            Bulk Batch Enrollment
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleOpenWizard()}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Enroll Student Wizard
          </Button>
        </div>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center justify-between animate-in fade-in ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            )}
            <span className="font-medium">{toastMessage.text}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="p-1 hover:opacity-75 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Enrolled</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 font-mono">{stats.totalEnrolled}</h3>
              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                {stats.activeEnrollments} Active in Classrooms
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Capacity Occupancy</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 font-mono">
                {stats.occupancyPercentage}%
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {stats.totalCapacity - stats.totalEnrolled} Open Seats Available
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Transfers & Shifts</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 font-mono">
                {stats.transferredEnrollments}
              </h3>
              <p className="text-[11px] text-purple-600 font-semibold mt-0.5">
                {stats.pendingRequests} Pending Approvals
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <ArrowRightLeft className="w-6 h-6" />
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-white border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unassigned Intake</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1 font-mono">
                {stats.unassignedCount}
              </h3>
              <p className="text-[11px] text-amber-600 font-semibold mt-0.5">
                Requires Section Placement
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
          </div>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 border-b border-slate-200 pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-2xl transition border-b-2 -mb-px ${
                isActive
                  ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50 shadow-2xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    isActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT: DIRECTORY */}
      {activeTab === 'directory' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <Card className="p-4 bg-white border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Search Students</label>
                <Input
                  placeholder="Search name, admission #, or roll #..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  leftIcon={<Search className="w-3.5 h-3.5 text-slate-400" />}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session</label>
                <Select
                  value={selectedYearId}
                  onChange={(e) => {
                    setSelectedYearId(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Sessions' },
                    ...academicYears.map((ay) => ({ value: ay.id, label: ay.name })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Class / Grade</label>
                <Select
                  value={selectedClassId}
                  onChange={(e) => {
                    setSelectedClassId(e.target.value);
                    setSelectedSectionId('all');
                    setPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Classes' },
                    ...classes.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Enrollment Status</label>
                <Select
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Statuses' },
                    { value: 'active', label: 'Active Placements' },
                    { value: 'transferred', label: 'Transferred Out' },
                    { value: 'pending', label: 'Pending Verification' },
                    { value: 'withdrawn', label: 'Withdrawn' },
                  ]}
                />
              </div>
            </div>
          </Card>

          {/* Directory Table */}
          <Card className="overflow-hidden border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[11px]">
                    <th className="py-3.5 px-4 w-20">Roll #</th>
                    <th className="py-3.5 px-4">Student Profile</th>
                    <th className="py-3.5 px-4">Admission #</th>
                    <th className="py-3.5 px-4">Class & Section</th>
                    <th className="py-3.5 px-4">Academic Session</th>
                    <th className="py-3.5 px-4">House / Flags</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedResult.enrollments.length > 0 ? (
                    paginatedResult.enrollments.map((enr) => (
                      <tr key={enr.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4 font-mono font-black text-slate-900 bg-slate-50/50">
                          {enr.rollNumber || '—'}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                enr.studentAvatarUrl ||
                                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
                              }
                              alt={enr.studentName}
                              className="w-9 h-9 rounded-xl object-cover border border-slate-200"
                            />
                            <div>
                              <p className="font-bold text-slate-900 text-sm">{enr.studentName}</p>
                              <p className="text-[10px] text-slate-400 font-mono">
                                Placed: {enr.enrollmentDate}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-slate-700">{enr.admissionNumber}</td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{enr.className}</div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            {enr.sectionName} (Lead: {enr.primaryClassTeacherName || 'TBD'})
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-medium text-slate-700">
                          {enr.academicYearName}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge variant="neutral" size="xs">
                              {enr.house || 'Emerald Falcon'}
                            </Badge>
                            {enr.transportEnrolled && (
                              <Badge variant="blue" size="xs">
                                Bus
                              </Badge>
                            )}
                            {enr.hostelResident && (
                              <Badge variant="purple" size="xs">
                                Hostel
                              </Badge>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <Badge
                            variant={
                              enr.status === 'active'
                                ? 'emerald'
                                : enr.status === 'transferred'
                                ? 'purple'
                                : enr.status === 'pending'
                                ? 'amber'
                                : 'rose'
                            }
                            size="xs"
                          >
                            {enr.status.toUpperCase()}
                          </Badge>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => setTimelineStudentId(enr.studentId)}
                              title="Academic Placement History"
                            >
                              <History className="w-3.5 h-3.5 text-slate-500" />
                            </Button>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => setTransferTargetEnrollment(enr)}
                              title="Transfer to Another Section or Class"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5 text-purple-600" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400 text-xs">
                        No student enrollment records found matching the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing {paginatedResult.enrollments.length} of {paginatedResult.total} student enrollments
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="font-bold text-slate-700">
                  Page {page} of {paginatedResult.totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={page >= paginatedResult.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB CONTENT: CLASS & SECTION ROSTERS */}
      {activeTab === 'rosters' && (
        <ClassSectionRostersView onOpenEnrollWizard={(secId) => handleOpenWizard(secId)} />
      )}

      {/* TAB CONTENT: ROLL NUMBER SEQUENCER */}
      {activeTab === 'roll_numbers' && <RollNumberManagementView />}

      {/* TAB CONTENT: TRANSFERS & CHANGE AUDIT */}
      {activeTab === 'transfers' && (
        <div className="space-y-4">
          <Card className="p-6 bg-white border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Student Transfers & Reassignment Trail</h3>
            <p className="text-xs text-slate-500 mb-4">
              Historical record of all student relocations across sections, grade levels, and campuses.
            </p>

            <div className="space-y-3">
              {paginatedResult.enrollments
                .filter((e) => e.status === 'transferred' || e.enrollmentType === 'section_change')
                .map((enr) => (
                  <div
                    key={enr.id}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                        <ArrowRightLeft className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{enr.studentName}</p>
                        <p className="text-slate-500 font-mono">
                          Adm: {enr.admissionNumber} • Prior Placement: {enr.className} ({enr.sectionName})
                        </p>
                        {enr.reason && (
                          <p className="text-slate-600 italic mt-0.5">Reason: {enr.reason}</p>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <Badge variant="purple" size="xs">
                        {enr.enrollmentType.replace('_', ' ').toUpperCase()}
                      </Badge>
                      <p className="text-[11px] text-slate-400 font-mono mt-1">
                        Effective: {enr.effectiveEndDate || enr.enrollmentDate}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB CONTENT: CHANGE REQUEST APPROVALS */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <Card className="p-6 bg-white border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Section Reassignment & Enrollment Requests
                </h3>
                <p className="text-xs text-slate-500">
                  Manage pending requests from teachers, parents, and admission officers.
                </p>
              </div>
              <Badge variant="amber" size="sm">
                {changeRequests.filter((r) => r.status === 'pending').length} Pending Review
              </Badge>
            </div>

            <div className="space-y-3">
              {changeRequests.length > 0 ? (
                changeRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{req.studentName}</span>
                        <Badge
                          variant={
                            req.status === 'pending'
                              ? 'amber'
                              : req.status === 'approved'
                              ? 'emerald'
                              : 'rose'
                          }
                          size="xs"
                        >
                          {req.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        <span className="font-semibold">Request:</span> Move from {req.currentSectionName} →{' '}
                        <span className="font-bold text-purple-700">{req.targetSectionName}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 italic">Reason: "{req.reason}"</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">
                        Submitted by {req.requestedByName} ({req.requestedByRole}) on {new Date(req.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => handleApproveRequest(req.id)}
                          leftIcon={<Check className="w-3.5 h-3.5" />}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleRejectRequest(req.id)}
                          leftIcon={<X className="w-3.5 h-3.5" />}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No active enrollment change requests found.
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB CONTENT: CAPACITY ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-6 bg-white border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Class Occupancy Distribution</h3>
            <div className="space-y-4">
              {classes.map((cls) => {
                const clsSections = sections.filter((s) => s.classId === cls.id);
                const totalCap = clsSections.reduce((sum, s) => sum + s.capacity, 0);
                const totalEnr = clsSections.reduce((sum, s) => sum + s.enrolledCount, 0);
                const pct = totalCap > 0 ? Math.round((totalEnr / totalCap) * 100) : 0;
                return (
                  <div key={cls.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{cls.name}</span>
                      <span className="font-mono text-slate-600 font-semibold">
                        {totalEnr} / {totalCap} seats ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${pct >= 90 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-6 bg-white border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Intake & Enrollment Channels</h3>
            <div className="space-y-3">
              {[
                { label: 'Fresh Admissions (Intake)', count: 620, color: 'bg-emerald-500' },
                { label: 'Annual Academic Promotions', count: 1120, color: 'bg-blue-500' },
                { label: 'Lateral / Mid-Year Transfers', count: 48, color: 'bg-purple-500' },
                { label: 'Special Placement & Support', count: 24, color: 'bg-amber-500' },
              ].map((channel, i) => (
                <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${channel.color}`} />
                    <span className="font-semibold text-slate-800">{channel.label}</span>
                  </div>
                  <span className="font-bold font-mono text-slate-900">{channel.count}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* MODALS */}
      {isWizardOpen && (
        <EnrollStudentWizardModal
          isOpen={isWizardOpen}
          onClose={() => setIsWizardOpen(false)}
          onSuccess={() => {
            setRefreshKey((k) => k + 1);
            setToastMessage({ type: 'success', text: 'Student enrolled successfully!' });
          }}
          preselectedSectionId={wizardPreselectedSection}
        />
      )}

      {isBulkOpen && (
        <BulkEnrollmentModal
          isOpen={isBulkOpen}
          onClose={() => setIsBulkOpen(false)}
          onSuccess={() => {
            setRefreshKey((k) => k + 1);
            setToastMessage({ type: 'success', text: 'Bulk enrollment completed successfully!' });
          }}
        />
      )}

      {transferTargetEnrollment && (
        <StudentTransferModal
          isOpen={!!transferTargetEnrollment}
          onClose={() => setTransferTargetEnrollment(null)}
          onSuccess={() => {
            setRefreshKey((k) => k + 1);
            setToastMessage({ type: 'success', text: 'Student transferred successfully!' });
          }}
          enrollment={transferTargetEnrollment}
        />
      )}

      {timelineStudentId && (
        <EnrollmentHistoryTimelineModal
          isOpen={!!timelineStudentId}
          onClose={() => setTimelineStudentId(null)}
          studentId={timelineStudentId}
        />
      )}
    </div>
  );
};

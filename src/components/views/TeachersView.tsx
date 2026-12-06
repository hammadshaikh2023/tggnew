import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Download,
  Building,
  Award,
  BookOpen,
  Calendar,
  Clock,
  MoreVertical,
  CheckCircle,
  AlertCircle,
  Eye,
  Trash2,
  Edit,
  Mail,
  Phone,
  LayoutGrid,
  List,
  Sparkles,
  ShieldCheck,
  CheckSquare,
  Square,
  ChevronRight,
  ArrowRight,
  Briefcase,
} from 'lucide-react';
import { Teacher, Department, Designation, TeacherLeaveRequest } from '../../types/teacher';
import { teacherService } from '../../services/teachers/teacherService';
import { authService } from '../../services/auth/authService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { StatusBadge } from '../ui/StatusBadge';

// Child components & Modals
import { AddTeacherWizardModal } from '../teachers/AddTeacherWizardModal';
import { TeacherProfileView } from '../teachers/TeacherProfileView';
import { DepartmentModal } from '../teachers/DepartmentModal';
import { DesignationModal } from '../teachers/DesignationModal';
import { TeacherExportModal } from '../teachers/TeacherExportModal';
import { TeacherSubjectAssignModal } from '../teachers/TeacherSubjectAssignModal';
import { TeacherClassAssignModal } from '../teachers/TeacherClassAssignModal';
import { TeacherLeaveModal } from '../teachers/TeacherLeaveModal';

// Phase 8B: Leave Management Tabs
import { LeaveDashboardTab } from '../teachers/leave/LeaveDashboardTab';
import { LeaveRequestsTab } from '../teachers/leave/LeaveRequestsTab';
import { LeaveTypesTab } from '../teachers/leave/LeaveTypesTab';
import { LeaveBalancesTab } from '../teachers/leave/LeaveBalancesTab';
import { SubstituteCoverageTab } from '../teachers/leave/SubstituteCoverageTab';

type ActiveMainTab = 'roster' | 'departments' | 'designations' | 'leaves';
type ActiveLeaveSubTab = 'overview' | 'requests' | 'types' | 'balances' | 'coverage';

export const TeachersView: React.FC = () => {
  const session = authService.getSession();
  const [activeMainTab, setActiveMainTab] = useState<ActiveMainTab>('roster');

  // Selected teacher for deep dossier view
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);

  // Modals state
  const [isAddWizardOpen, setIsAddWizardOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isDesigModalOpen, setIsDesigModalOpen] = useState(false);
  const [selectedDeptForEdit, setSelectedDeptForEdit] = useState<Department | null>(null);
  const [selectedDesigForEdit, setSelectedDesigForEdit] = useState<Designation | null>(null);

  // Quick Action Modals
  const [assignSubjectTeacher, setAssignSubjectTeacher] = useState<Teacher | null>(null);
  const [assignClassTeacher, setAssignClassTeacher] = useState<Teacher | null>(null);
  const [leaveReviewRequest, setLeaveReviewRequest] = useState<TeacherLeaveRequest | null>(null);

  // Leave Subtab & Apply modal state
  const [activeLeaveSubTab, setActiveLeaveSubTab] = useState<ActiveLeaveSubTab>('overview');
  const [isLeaveApplyModalOpen, setIsLeaveApplyModalOpen] = useState(false);

  // Filters State
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [desigFilter, setDesigFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  // Selected teacher IDs for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Data Loading
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey((prev) => prev + 1);

  const departments = useMemo(() => teacherService.getDepartments(), [refreshKey]);
  const designations = useMemo(() => teacherService.getDesignations(), [refreshKey]);
  const leaveRequests = useMemo(() => teacherService.getLeaveRequests(), [refreshKey]);

  const teacherQueryResult = useMemo(() => {
    return teacherService.getTeachers(
      {
        campusId: campusFilter !== 'all' ? campusFilter : undefined,
        departmentId: deptFilter !== 'all' ? deptFilter : undefined,
        designationId: desigFilter !== 'all' ? desigFilter : undefined,
        employmentType: typeFilter !== 'all' ? (typeFilter as any) : undefined,
        employmentStatus: statusFilter !== 'all' ? (statusFilter as any) : undefined,
        search: search.trim() || undefined,
        page,
        pageSize,
      },
      session
    );
  }, [campusFilter, deptFilter, desigFilter, typeFilter, statusFilter, search, page, refreshKey, session]);

  const teachers = teacherQueryResult.teachers;
  const totalTeachers = teacherQueryResult.total;
  const totalPages = teacherQueryResult.totalPages;

  // Selected Teacher for Dossier
  const selectedTeacher = useMemo(() => {
    if (!selectedTeacherId) return null;
    return teacherService.getTeacherById(selectedTeacherId);
  }, [selectedTeacherId, refreshKey]);

  // Bulk selection handlers
  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSelectAllOnPage = () => {
    const pageIds = teachers.map((t) => t.id);
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(selectedIds.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...pageIds])));
    }
  };

  const handleBulkStatusChange = (status: 'Active' | 'On Leave' | 'Inactive') => {
    if (selectedIds.length === 0) return;
    if (confirm(`Change status to ${status} for ${selectedIds.length} faculty member(s)?`)) {
      teacherService.bulkUpdateStatus(selectedIds, status, session);
      setSelectedIds([]);
      triggerRefresh();
    }
  };

  // If viewing single teacher dossier
  if (selectedTeacher) {
    return (
      <TeacherProfileView
        teacher={selectedTeacher}
        onBack={() => setSelectedTeacherId(null)}
        onRefresh={triggerRefresh}
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="emerald" size="sm">Phase 5 Module</Badge>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Faculty & Staff OS</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Faculty Management</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Comprehensive faculty administration, 9-step credentialing wizard, 16-tab dossiers, departments, and timetable matrix.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExportModalOpen(true)}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export Roster
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddWizardOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Onboard Faculty
          </Button>
        </div>
      </div>

      {/* Main Top Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveMainTab('roster')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'roster'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Faculty Directory</span>
          <Badge variant="emerald" size="sm">{totalTeachers}</Badge>
        </button>

        <button
          onClick={() => setActiveMainTab('departments')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'departments'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Departments</span>
          <Badge variant="slate" size="sm">{departments.length}</Badge>
        </button>

        <button
          onClick={() => setActiveMainTab('designations')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'designations'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Designations</span>
          <Badge variant="slate" size="sm">{designations.length}</Badge>
        </button>

        <button
          onClick={() => setActiveMainTab('leaves')}
          className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'leaves'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Leave Approvals</span>
          <Badge variant="amber" size="sm">
            {leaveRequests.filter((l) => l.status === 'Pending').length} Pending
          </Badge>
        </button>
      </div>

      {/* TAB 1: FACULTY DIRECTORY & ROSTER */}
      {activeMainTab === 'roster' && (
        <div className="space-y-4">
          {/* Advanced Multi-Filter Toolbar */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2">
                <Input
                  placeholder="Search by faculty name, employee ID, email, or subject..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  leftIcon={<Search className="w-4 h-4 text-slate-400" />}
                />
              </div>

              <Select
                value={campusFilter}
                onChange={(e) => {
                  setCampusFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Campuses' },
                  { value: 'campus_tgg_main', label: 'Main Campus' },
                  { value: 'campus_tgg_junior', label: 'Junior Campus' },
                ]}
              />

              <Select
                value={deptFilter}
                onChange={(e) => {
                  setDeptFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Departments' },
                  ...departments.map((d) => ({ value: d.id, label: d.name })),
                ]}
              />

              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'Active', label: 'Active' },
                  { value: 'On Leave', label: 'On Leave' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Inactive', label: 'Inactive' },
                ]}
              />
            </div>

            {/* View Mode & Bulk Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                {selectedIds.length > 0 && (
                  <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-2xl border border-emerald-200">
                    <span className="font-bold text-emerald-900">{selectedIds.length} Selected</span>
                    <button
                      onClick={() => handleBulkStatusChange('Active')}
                      className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-semibold text-[11px] hover:bg-emerald-700"
                    >
                      Set Active
                    </button>
                    <button
                      onClick={() => handleBulkStatusChange('On Leave')}
                      className="px-2 py-0.5 rounded-md bg-amber-500 text-white font-semibold text-[11px] hover:bg-amber-600"
                    >
                      Set On Leave
                    </button>
                    <button
                      onClick={() => handleBulkStatusChange('Inactive')}
                      className="px-2 py-0.5 rounded-md bg-slate-600 text-white font-semibold text-[11px] hover:bg-slate-700"
                    >
                      Archive
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Table View"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Grid Cards View"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* TABLE VIEW */}
          {viewMode === 'table' ? (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-4 w-8">
                        <button
                          type="button"
                          onClick={handleSelectAllOnPage}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          {teachers.length > 0 && teachers.every((t) => selectedIds.includes(t.id)) ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </th>
                      <th className="py-3 px-4">Educator Profile</th>
                      <th className="py-3 px-4">Employee ID</th>
                      <th className="py-3 px-4">Department & Rank</th>
                      <th className="py-3 px-4">Assigned Classes</th>
                      <th className="py-3 px-4">Weekly Load</th>
                      <th className="py-3 px-4">Attendance</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teachers.map((t) => {
                      const isSelected = selectedIds.includes(t.id);

                      return (
                        <tr
                          key={t.id}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            isSelected ? 'bg-emerald-50/30' : ''
                          }`}
                        >
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleSelect(t.id)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-300" />
                              )}
                            </button>
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={t.avatarUrl}
                                alt={t.fullName}
                                className="w-10 h-10 rounded-xl object-cover ring-2 ring-emerald-50"
                              />
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedTeacherId(t.id)}
                                  className="font-bold text-slate-900 hover:text-emerald-700 text-left transition-colors"
                                >
                                  {t.fullName}
                                </button>
                                <p className="text-[10px] text-slate-400 font-mono">{t.workEmail}</p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4 font-mono font-bold text-slate-600">
                            {t.employeeId}
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-800 block">{t.departmentName}</span>
                            <span className="text-[10px] text-slate-500 font-medium">{t.designationName}</span>
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1">
                              {t.assignedClasses.map((c) => (
                                <span
                                  key={c.id}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold border border-slate-200"
                                >
                                  {c.classSectionName}
                                </span>
                              ))}
                              {t.assignedClasses.length === 0 && (
                                <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-800">{t.weeklyPeriodsCount || 14}</span>
                            <span className="text-[10px] text-slate-400 block font-normal">periods/wk</span>
                          </td>

                          <td className="py-3 px-4 font-bold text-emerald-700">
                            {t.attendanceRate || 98.5}%
                          </td>

                          <td className="py-3 px-4">
                            <Badge
                              variant={
                                t.employmentStatus === 'Active'
                                  ? 'emerald'
                                  : t.employmentStatus === 'On Leave'
                                  ? 'amber'
                                  : 'rose'
                              }
                              size="sm"
                            >
                              {t.employmentStatus}
                            </Badge>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedTeacherId(t.id)}
                                leftIcon={<Eye className="w-3.5 h-3.5" />}
                              >
                                View Dossier
                              </Button>
                              <button
                                type="button"
                                onClick={() => setAssignSubjectTeacher(t)}
                                title="Allocate Subject"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                              >
                                <BookOpen className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setAssignClassTeacher(t)}
                                title="Assign Class"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                              >
                                <Users className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing <strong>{teachers.length}</strong> of <strong>{totalTeachers}</strong> faculty members
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  >
                    Previous
                  </Button>
                  <span className="font-bold text-slate-700">
                    Page {page} of {totalPages || 1}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            /* GRID CARDS VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {teachers.map((t) => (
                <div
                  key={t.id}
                  className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={t.avatarUrl}
                          alt={t.fullName}
                          className="w-12 h-12 rounded-2xl object-cover ring-2 ring-emerald-50"
                        />
                        <div>
                          <button
                            type="button"
                            onClick={() => setSelectedTeacherId(t.id)}
                            className="font-bold text-base text-slate-900 hover:text-emerald-700 text-left transition-colors"
                          >
                            {t.fullName}
                          </button>
                          <p className="text-xs text-emerald-700 font-semibold">{t.designationName}</p>
                        </div>
                      </div>

                      <Badge
                        variant={t.employmentStatus === 'Active' ? 'emerald' : 'rose'}
                        size="sm"
                      >
                        {t.employmentStatus}
                      </Badge>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                      <p><strong className="text-slate-800">Employee ID:</strong> {t.employeeId}</p>
                      <p><strong className="text-slate-800">Department:</strong> {t.departmentName}</p>
                      <p><strong className="text-slate-800">Campus:</strong> {t.campusName}</p>
                      <p><strong className="text-slate-800">Email:</strong> {t.workEmail}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-emerald-700">
                      {t.attendanceRate || 98.5}% Attendance
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setSelectedTeacherId(t.id)}
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                    >
                      Dossier
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DEPARTMENTS */}
      {activeMainTab === 'departments' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-3xl border border-slate-200">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Academic Departments & Leadership</h3>
              <p className="text-slate-500 text-xs mt-0.5">Manage departmental divisions, codes, and assign Heads of Department (HODs).</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setSelectedDeptForEdit(null);
                setIsDeptModalOpen(true);
              }}
              leftIcon={<Building className="w-4 h-4" />}
            >
              Add Department
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <div key={dept.id} className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {dept.code}
                    </span>
                    <Badge variant="blue" size="sm">{dept.campusId === 'campus_tgg_main' ? 'Main Campus' : 'Junior Campus'}</Badge>
                  </div>

                  <h4 className="font-bold text-base text-slate-900">{dept.name}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{dept.description || 'Core academic curriculum division.'}</p>

                  <div className="mt-3 p-2.5 bg-slate-50 rounded-xl text-xs space-y-1">
                    <p><strong className="text-slate-800">Head of Dept:</strong> {dept.headOfDepartmentName || 'Unassigned'}</p>
                    <p><strong className="text-slate-800">Faculty Count:</strong> {dept.teacherCount || 0} Instructors</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedDeptForEdit(dept);
                      setIsDeptModalOpen(true);
                    }}
                    leftIcon={<Edit className="w-3.5 h-3.5" />}
                  >
                    Edit Department
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: DESIGNATIONS */}
      {activeMainTab === 'designations' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-3xl border border-slate-200">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Faculty Designations & Academic Ranks</h3>
              <p className="text-slate-500 text-xs mt-0.5">Define faculty hierarchies, job responsibilities, and ranking codes.</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setSelectedDesigForEdit(null);
                setIsDesigModalOpen(true);
              }}
              leftIcon={<Award className="w-4 h-4" />}
            >
              Add Designation
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {designations.map((desig) => (
              <div key={desig.id} className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                      {desig.code}
                    </span>
                    <Badge variant="slate" size="sm">{desig.departmentName || 'All Departments'}</Badge>
                  </div>

                  <h4 className="font-bold text-base text-slate-900">{desig.name}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{desig.description || 'Instructional appointment.'}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedDesigForEdit(desig);
                      setIsDesigModalOpen(true);
                    }}
                    leftIcon={<Edit className="w-3.5 h-3.5" />}
                  >
                    Edit Designation
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: LEAVE SUITE */}
      {activeMainTab === 'leaves' && (
        <div className="space-y-6">
          {/* Subtabs Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 scrollbar-none">
            {[
              { id: 'overview', label: 'Overview & KPIs' },
              { id: 'requests', label: 'Leave Applications' },
              { id: 'types', label: 'Leave Policies' },
              { id: 'balances', label: 'Quota Balances & Adjustments' },
              { id: 'coverage', label: 'Substitute Coverage' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveLeaveSubTab(st.id as ActiveLeaveSubTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  activeLeaveSubTab === st.id
                    ? 'bg-teal-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Subtab Content */}
          {activeLeaveSubTab === 'overview' && (
            <LeaveDashboardTab
              session={session}
              selectedCampus={campusFilter === 'all' ? 'campus_tgg_main' : campusFilter}
              onNavigateTab={(tabId) => setActiveLeaveSubTab(tabId as ActiveLeaveSubTab)}
              onOpenApplyModal={() => {
                setActiveLeaveSubTab('requests');
                setIsLeaveApplyModalOpen(true);
              }}
            />
          )}

          {activeLeaveSubTab === 'requests' && (
            <LeaveRequestsTab
              session={session}
              selectedCampus={campusFilter === 'all' ? 'campus_tgg_main' : campusFilter}
              isApplyModalOpen={isLeaveApplyModalOpen}
              onCloseApplyModal={() => setIsLeaveApplyModalOpen(false)}
              onOpenApplyModal={() => setIsLeaveApplyModalOpen(true)}
            />
          )}

          {activeLeaveSubTab === 'types' && (
            <LeaveTypesTab session={session} />
          )}

          {activeLeaveSubTab === 'balances' && (
            <LeaveBalancesTab
              session={session}
              selectedCampus={campusFilter === 'all' ? 'campus_tgg_main' : campusFilter}
            />
          )}

          {activeLeaveSubTab === 'coverage' && (
            <SubstituteCoverageTab
              session={session}
              selectedCampus={campusFilter === 'all' ? 'campus_tgg_main' : campusFilter}
            />
          )}
        </div>
      )}

      {/* MODALS */}
      <AddTeacherWizardModal
        isOpen={isAddWizardOpen}
        onClose={() => setIsAddWizardOpen(false)}
        onSuccess={() => {
          triggerRefresh();
        }}
      />

      <DepartmentModal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        department={selectedDeptForEdit}
        onSuccess={triggerRefresh}
      />

      <DesignationModal
        isOpen={isDesigModalOpen}
        onClose={() => setIsDesigModalOpen(false)}
        designation={selectedDesigForEdit}
        onSuccess={triggerRefresh}
      />

      <TeacherExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        teachers={teachers}
      />

      <TeacherSubjectAssignModal
        isOpen={!!assignSubjectTeacher}
        onClose={() => setAssignSubjectTeacher(null)}
        teacher={assignSubjectTeacher}
        onSuccess={triggerRefresh}
      />

      <TeacherClassAssignModal
        isOpen={!!assignClassTeacher}
        onClose={() => setAssignClassTeacher(null)}
        teacher={assignClassTeacher}
        onSuccess={triggerRefresh}
      />

      <TeacherLeaveModal
        isOpen={!!leaveReviewRequest}
        onClose={() => setLeaveReviewRequest(null)}
        reviewRequest={leaveReviewRequest}
        onSuccess={triggerRefresh}
      />
    </div>
  );
};

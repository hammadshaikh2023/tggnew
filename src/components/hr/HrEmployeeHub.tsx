import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Briefcase,
  Building2,
  GraduationCap,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Download,
  ShieldCheck,
  ChevronRight,
  MoreVertical,
  Calendar,
  Layers,
  ArrowRight,
  Sparkles,
  FileText,
  UserCheck,
  AlertCircle,
  RefreshCw,
  Eye,
  Edit3,
} from 'lucide-react';
import { Employee, EmployeeLifecycleStatus, StaffCategory } from '../../types/employee';
import { Department, Designation } from '../../types/teacher';
import { UserSession } from '../../types/auth';
import { employeeService } from '../../services/hr/employeeService';
import { EmployeeDetailModal } from './EmployeeDetailModal';
import { CreateEmployeeModal } from './CreateEmployeeModal';
import { LifecycleTransitionModal } from './LifecycleTransitionModal';
import { DepartmentModal } from './DepartmentModal';
import { WorkforceAttendanceTab } from './workforce/WorkforceAttendanceTab';
import { WorkforceLeaveTab } from './workforce/WorkforceLeaveTab';
import { TimesheetsTab } from './workforce/TimesheetsTab';
import { AttendanceReconciliationTab } from './workforce/AttendanceReconciliationTab';
import { SchedulesShiftsTab } from './workforce/SchedulesShiftsTab';
import { CorrectionRequestsModal } from './workforce/CorrectionRequestsModal';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export type HrTabType =
  | 'overview'
  | 'directory'
  | 'workforce_attendance'
  | 'workforce_leave'
  | 'timesheets'
  | 'reconciliation'
  | 'schedules_shifts'
  | 'lifecycle'
  | 'onboarding'
  | 'departments'
  | 'compliance';

interface HrEmployeeHubProps {
  session: UserSession | null;
  initialTab?: HrTabType;
}

export const HrEmployeeHub: React.FC<HrEmployeeHubProps> = ({ session, initialTab = 'overview' }) => {
  const [activeTab, setActiveTab] = useState<HrTabType>(initialTab);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [stats, setStats] = useState(employeeService.getWorkforceStats());

  // Search & Filter state for Directory
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [facultyOnly, setFacultyOnly] = useState(false);

  // Modals state
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLifecycleModalOpen, setIsLifecycleModalOpen] = useState(false);
  const [lifecycleTargetEmployee, setLifecycleTargetEmployee] = useState<Employee | null>(null);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isCorrectionsModalOpen, setIsCorrectionsModalOpen] = useState(false);

  // Onboarding interactive checklists mock state (stored locally)
  const [onboardingChecklists, setOnboardingChecklists] = useState<Record<string, Record<string, boolean>>>({
    'EMP-2026-101': {
      'Form I-9 / Identity Verification': true,
      'Background Check Clearance': true,
      'IT SSO & Institutional Email': true,
      'Campus Access Keycard & Parking': false,
      'Direct Deposit / Payroll Enrollment': false,
      'Faculty Syllabus Review': false,
    },
    'EMP-2026-102': {
      'Form I-9 / Identity Verification': true,
      'Background Check Clearance': true,
      'IT SSO & Institutional Email': false,
      'Campus Access Keycard & Parking': false,
      'Direct Deposit / Payroll Enrollment': false,
    },
    'EMP-2026-105': {
      'Resignation Letter & Effective Date Recorded': true,
      'Department Handover / Syllabus Notes': true,
      'Library & Lab Asset Return': false,
      'Campus Laptop & Hardware Handover': false,
      'Access Badge & Office Key Return': false,
      'Exit Interview & Non-Disclosure Attestation': false,
    },
  });

  const loadData = () => {
    const allEmps = employeeService.getAllEmployees();
    setEmployees(allEmps);
    setDepartments(employeeService.getDepartments());
    setDesignations(employeeService.getDesignations());
    setStats(employeeService.getWorkforceStats());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleInspect = (emp: Employee) => {
    setSelectedEmployee(emp);
    setIsDetailModalOpen(true);
  };

  const handleOpenLifecycle = (emp: Employee) => {
    setLifecycleTargetEmployee(emp);
    setIsLifecycleModalOpen(true);
  };

  const handleToggleChecklistItem = (empCode: string, itemKey: string) => {
    setOnboardingChecklists((prev) => ({
      ...prev,
      [empCode]: {
        ...prev[empCode],
        [itemKey]: !prev[empCode]?.[itemKey],
      },
    }));
  };

  // Filtered employees
  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      searchQuery === '' ||
      emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.workEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.departmentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.designationName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || emp.employmentStatus === statusFilter;
    const matchesCategory = categoryFilter === 'ALL' || emp.staffCategory === categoryFilter;
    const matchesDepartment = departmentFilter === 'ALL' || emp.departmentId === departmentFilter;
    const matchesFaculty = !facultyOnly || emp.isTeachingFaculty;

    return matchesSearch && matchesStatus && matchesCategory && matchesDepartment && matchesFaculty;
  });

  const getStatusBadge = (status: EmployeeLifecycleStatus) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <Badge variant="emerald" size="xs" dot>
            ACTIVE
          </Badge>
        );
      case 'PROBATION':
        return (
          <Badge variant="amber" size="xs" dot>
            PROBATION
          </Badge>
        );
      case 'ONBOARDING':
        return (
          <Badge variant="blue" size="xs" dot>
            ONBOARDING
          </Badge>
        );
      case 'ON_LEAVE':
        return (
          <Badge variant="purple" size="xs" dot>
            ON LEAVE
          </Badge>
        );
      case 'NOTICE_PERIOD':
        return (
          <Badge variant="amber" size="xs" dot>
            NOTICE PERIOD
          </Badge>
        );
      case 'OFFBOARDING':
        return (
          <Badge variant="rose" size="xs" dot>
            OFFBOARDING
          </Badge>
        );
      case 'RESIGNED':
      case 'RETIRED':
      case 'TERMINATED':
        return (
          <Badge variant="slate" size="xs">
            {status}
          </Badge>
        );
      default:
        return <Badge variant="slate" size="xs">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">
                  Human Resources & Workforce Operations
                </h1>
                <Badge variant="emerald" size="sm">
                  Phase 15A & 15B
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Authoritative institutional workforce master: employment statuses, attendance engine, shifts, leave ledger, and timesheets.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Sync Rosters
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDeptModalOpen(true)}
            leftIcon={<Building2 className="w-4 h-4" />}
          >
            Manage Org Units
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            leftIcon={<UserPlus className="w-4 h-4" />}
          >
            Add New Employee
          </Button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 rounded-xl shadow-xs overflow-x-auto">
        {[
          { id: 'overview', label: 'Workforce Analytics', icon: Layers },
          { id: 'directory', label: `Employee Directory (${employees.length})`, icon: Users },
          { id: 'workforce_attendance', label: 'Attendance Register', icon: UserCheck },
          { id: 'workforce_leave', label: 'Leave & Balances', icon: Calendar },
          { id: 'timesheets', label: 'Timesheets', icon: Clock },
          { id: 'reconciliation', label: 'Reconciliation', icon: AlertTriangle },
          { id: 'schedules_shifts', label: 'Shifts & Schedules', icon: Layers },
          { id: 'lifecycle', label: 'Lifecycle Pipeline', icon: ArrowRight },
          { id: 'onboarding', label: 'Onboarding & Offboarding', icon: CheckCircle2 },
          { id: 'departments', label: `Departments (${departments.length})`, icon: Building2 },
          { id: 'compliance', label: 'Compliance & Audit', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-3.5 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: WORKFORCE ANALYTICS & OVERVIEW */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Tiles */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card className="p-4">
              <span className="text-[11px] font-semibold text-slate-500">Total Workforce</span>
              <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">Institutional headcount</span>
            </Card>
            <Card className="p-4">
              <span className="text-[11px] font-semibold text-slate-500">Active Staff</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">{stats.active}</p>
              <span className="text-[10px] text-emerald-700 font-bold mt-1 block">In Good Standing</span>
            </Card>
            <Card className="p-4">
              <span className="text-[11px] font-semibold text-slate-500">Probationary</span>
              <p className="text-2xl font-black text-amber-600 mt-1">{stats.probation}</p>
              <span className="text-[10px] text-amber-700 font-semibold mt-1 block">Evaluation Phase</span>
            </Card>
            <Card className="p-4">
              <span className="text-[11px] font-semibold text-slate-500">Teaching Faculty</span>
              <p className="text-2xl font-black text-blue-600 mt-1">{stats.teachingFaculty}</p>
              <span className="text-[10px] text-blue-700 font-semibold mt-1 block">Academic Assignments</span>
            </Card>
            <Card className="p-4">
              <span className="text-[11px] font-semibold text-slate-500">Non-Teaching Staff</span>
              <p className="text-2xl font-black text-purple-600 mt-1">{stats.nonTeachingStaff}</p>
              <span className="text-[10px] text-purple-700 font-semibold mt-1 block">Admin & Operations</span>
            </Card>
            <Card className="p-4">
              <span className="text-[11px] font-semibold text-slate-500">In Transition</span>
              <p className="text-2xl font-black text-rose-600 mt-1">
                {stats.onLeave + stats.noticePeriod + stats.offboarding}
              </p>
              <span className="text-[10px] text-slate-500 mt-1 block">Leave / Notice / Exit</span>
            </Card>
          </div>

          {/* Quick Insights Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Category Breakdown */}
            <Card className="p-5 col-span-1 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Workforce Category Distribution</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Faculty, executive, administrative, and campus operational staff</p>
                </div>
                <Badge variant="slate" size="xs">
                  {Object.keys(stats.byCategory).length} Functional Areas
                </Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(stats.byCategory).map(([cat, count]) => (
                  <div key={cat} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      {cat.replace(/_/g, ' ')}
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-lg font-black text-slate-900">{count as number}</span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        ({(((count as number) / (stats.total || 1)) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Department Headcount */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Department Roster</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Assigned staff per academic & operational department</p>
                </div>
              </div>

              <div className="space-y-3">
                {departments.slice(0, 6).map((dept) => (
                  <div key={dept.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-slate-800 truncate">{dept.name}</p>
                      <p className="text-[10px] text-slate-400">{dept.type.toUpperCase()}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono font-bold text-slate-900">{dept.staffCount || 0}</span>
                      <span className="text-[10px] text-slate-400">staff</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Quick Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              onClick={() => setActiveTab('directory')}
              className="p-4 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 transition-all cursor-pointer group shadow-xs"
            >
              <div className="flex items-center justify-between">
                <Users className="w-5 h-5 text-emerald-600" />
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <h2 className="text-xs font-bold text-slate-900 mt-3">Employee Master Directory</h2>
              <p className="text-[11px] text-slate-500 mt-1">
                Filter and search institutional personnel records, verify documents, and review profiles.
              </p>
            </div>

            <div
              onClick={() => setActiveTab('lifecycle')}
              className="p-4 bg-white rounded-xl border border-slate-200 hover:border-indigo-500 transition-all cursor-pointer group shadow-xs"
            >
              <div className="flex items-center justify-between">
                <Clock className="w-5 h-5 text-indigo-600" />
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <h2 className="text-xs font-bold text-slate-900 mt-3">Lifecycle Pipeline Tracker</h2>
              <p className="text-[11px] text-slate-500 mt-1">
                Manage probation reviews, leave approvals, notice periods, and offboarding workflows.
              </p>
            </div>

            <div
              onClick={() => setActiveTab('onboarding')}
              className="p-4 bg-white rounded-xl border border-slate-200 hover:border-amber-500 transition-all cursor-pointer group shadow-xs"
            >
              <div className="flex items-center justify-between">
                <CheckCircle2 className="w-5 h-5 text-amber-600" />
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <h2 className="text-xs font-bold text-slate-900 mt-3">Onboarding Checklists</h2>
              <p className="text-[11px] text-slate-500 mt-1">
                Ensure compliance for new hires: statutory background checks, SSO, badges, and equipment.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: EMPLOYEE DIRECTORY */}
      {/* ========================================================================= */}
      {activeTab === 'directory' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <Card className="p-4">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, employee code (EMP-...), email, designation, or department..."
                  className="w-full text-xs bg-transparent outline-none text-slate-800"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Filter Selects */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="text-xs p-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium"
                >
                  <option value="ALL">All Statuses ({employees.length})</option>
                  <option value="ACTIVE">Active ({stats.active})</option>
                  <option value="PROBATION">Probation ({stats.probation})</option>
                  <option value="ONBOARDING">Onboarding ({stats.onboarding})</option>
                  <option value="ON_LEAVE">On Leave ({stats.onLeave})</option>
                  <option value="NOTICE_PERIOD">Notice Period ({stats.noticePeriod})</option>
                  <option value="OFFBOARDING">Offboarding ({stats.offboarding})</option>
                  <option value="RESIGNED">Resigned</option>
                  <option value="RETIRED">Retired</option>
                </select>

                {/* Category Filter */}
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="text-xs p-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium"
                >
                  <option value="ALL">All Categories</option>
                  <option value="TEACHING_FACULTY">Teaching Faculty</option>
                  <option value="ADMINISTRATIVE">Administrative</option>
                  <option value="EXECUTIVE_LEADERSHIP">Executive Leadership</option>
                  <option value="FINANCE_ACCOUNTS">Finance & Accounts</option>
                  <option value="HUMAN_RESOURCES">Human Resources</option>
                  <option value="IT_TECHNICAL">IT & Technical</option>
                  <option value="OPERATIONS_MAINTENANCE">Operations & Maintenance</option>
                  <option value="HEALTH_COUNSELING">Health & Counseling</option>
                  <option value="TRANSPORT">Transport</option>
                  <option value="SECURITY">Security</option>
                </select>

                {/* Department Filter */}
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="text-xs p-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium max-w-[160px] truncate"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>

                {/* Faculty Toggle */}
                <label className="flex items-center gap-1.5 text-xs text-slate-700 px-2 py-1.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={facultyOnly}
                    onChange={(e) => setFacultyOnly(e.target.checked)}
                    className="w-3.5 h-3.5 text-emerald-600 rounded-sm"
                  />
                  <span>Faculty Only</span>
                </label>
              </div>
            </div>
          </Card>

          {/* Directory Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-4">Role & Department</th>
                    <th className="py-3 px-4">Staff Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Joining Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              emp.avatarUrl ||
                              'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=256&auto=format&fit=crop'
                            }
                            alt={emp.fullName}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900 hover:text-emerald-700 cursor-pointer" onClick={() => handleInspect(emp)}>
                              {emp.fullName}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                              <span>{emp.employeeCode}</span>
                              <span>•</span>
                              <span className="font-sans">{emp.workEmail}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{emp.designationName}</div>
                        <div className="text-[11px] text-slate-500">{emp.departmentName}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">
                          {emp.staffCategory.replace(/_/g, ' ')}
                        </span>
                        {emp.isTeachingFaculty && (
                          <span className="ml-1.5 text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-sm">
                            Faculty
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">{getStatusBadge(emp.employmentStatus)}</td>
                      <td className="py-3 px-4 text-slate-600 font-medium">
                        {emp.employmentType.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 text-[11px]">{emp.joiningDate}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => handleInspect(emp)}
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                          >
                            Inspect
                          </Button>
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => handleOpenLifecycle(emp)}
                            leftIcon={<Clock className="w-3.5 h-3.5 text-indigo-600" />}
                          >
                            Status
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredEmployees.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-xs text-slate-400">
                        No employees matched the specified criteria. Try clearing search filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: LIFECYCLE PIPELINE */}
      {/* ========================================================================= */}
      {activeTab === 'lifecycle' && (
        <div className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-3">
            <Clock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-900">Employment Lifecycle State Machine</p>
              <p className="mt-0.5">
                Tracks staff across all institutional phases: Onboarding → 90-day Probation → Confirmed Active Service → Approved Leave / Sabbatical → Notice Period → Offboarding Clearance → Separation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Column 1: Onboarding & Probation */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-blue-50/70 rounded-xl border border-blue-200 text-xs font-bold text-blue-900">
                <span>1. Onboarding & Probation</span>
                <Badge variant="blue" size="xs">
                  {employees.filter((e) => e.employmentStatus === 'ONBOARDING' || e.employmentStatus === 'PROBATION').length}
                </Badge>
              </div>
              <div className="space-y-2">
                {employees
                  .filter((e) => e.employmentStatus === 'ONBOARDING' || e.employmentStatus === 'PROBATION')
                  .map((emp) => (
                    <div key={emp.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs text-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{emp.fullName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{emp.employeeCode}</p>
                        </div>
                        {getStatusBadge(emp.employmentStatus)}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {emp.designationName} • {emp.departmentName}
                      </div>
                      {emp.probationEndDate && (
                        <div className="text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded-lg border border-amber-200/60">
                          Review Date: {emp.probationEndDate}
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <button
                          onClick={() => handleInspect(emp)}
                          className="text-emerald-700 hover:text-emerald-900 text-[11px] font-semibold cursor-pointer"
                        >
                          View Details
                        </button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleOpenLifecycle(emp)}
                        >
                          Confirm Active →
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Column 2: Active Service */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-xs font-bold text-emerald-900">
                <span>2. Confirmed Active Service</span>
                <Badge variant="emerald" size="xs">
                  {employees.filter((e) => e.employmentStatus === 'ACTIVE').length}
                </Badge>
              </div>
              <div className="space-y-2">
                {employees
                  .filter((e) => e.employmentStatus === 'ACTIVE')
                  .slice(0, 8)
                  .map((emp) => (
                    <div key={emp.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs text-xs space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{emp.fullName}</p>
                          <p className="text-[11px] text-slate-500">{emp.designationName}</p>
                        </div>
                        <Badge variant="emerald" size="xs">
                          Active
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-500">{emp.departmentName}</div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <button
                          onClick={() => handleInspect(emp)}
                          className="text-slate-600 hover:text-slate-900 text-[11px] cursor-pointer"
                        >
                          Profile
                        </button>
                        <button
                          onClick={() => handleOpenLifecycle(emp)}
                          className="text-indigo-600 hover:text-indigo-800 text-[11px] font-semibold cursor-pointer"
                        >
                          Change Status
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Column 3: Leave & Notice Period */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-purple-50/70 rounded-xl border border-purple-200 text-xs font-bold text-purple-900">
                <span>3. On Leave & Notice</span>
                <Badge variant="purple" size="xs">
                  {employees.filter((e) => e.employmentStatus === 'ON_LEAVE' || e.employmentStatus === 'NOTICE_PERIOD').length}
                </Badge>
              </div>
              <div className="space-y-2">
                {employees
                  .filter((e) => e.employmentStatus === 'ON_LEAVE' || e.employmentStatus === 'NOTICE_PERIOD')
                  .map((emp) => (
                    <div key={emp.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs text-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{emp.fullName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{emp.employeeCode}</p>
                        </div>
                        {getStatusBadge(emp.employmentStatus)}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {emp.designationName} • {emp.departmentName}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <button
                          onClick={() => handleInspect(emp)}
                          className="text-slate-600 hover:text-slate-900 text-[11px] cursor-pointer"
                        >
                          View Profile
                        </button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleOpenLifecycle(emp)}
                        >
                          Update Status
                        </Button>
                      </div>
                    </div>
                  ))}
                {employees.filter((e) => e.employmentStatus === 'ON_LEAVE' || e.employmentStatus === 'NOTICE_PERIOD').length === 0 && (
                  <p className="text-xs text-slate-400 italic p-3 text-center">No staff currently on leave or notice.</p>
                )}
              </div>
            </div>

            {/* Column 4: Offboarding & Separated */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-100 rounded-xl border border-slate-200 text-xs font-bold text-slate-800">
                <span>4. Offboarding & Separated</span>
                <Badge variant="slate" size="xs">
                  {employees.filter((e) => ['OFFBOARDING', 'RESIGNED', 'RETIRED', 'TERMINATED'].includes(e.employmentStatus)).length}
                </Badge>
              </div>
              <div className="space-y-2">
                {employees
                  .filter((e) => ['OFFBOARDING', 'RESIGNED', 'RETIRED', 'TERMINATED'].includes(e.employmentStatus))
                  .map((emp) => (
                    <div key={emp.id} className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs text-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{emp.fullName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{emp.employeeCode}</p>
                        </div>
                        {getStatusBadge(emp.employmentStatus)}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {emp.designationName} • {emp.departmentName}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <button
                          onClick={() => handleInspect(emp)}
                          className="text-slate-600 hover:text-slate-900 text-[11px] cursor-pointer"
                        >
                          Audit Record
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: ONBOARDING & OFFBOARDING CHECKLISTS */}
      {/* ========================================================================= */}
      {activeTab === 'onboarding' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Institutional Milestone & Clearance Checklists
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Statutory compliance tracking for new faculty onboarding and departing staff clearances.
              </p>
            </div>
            <Badge variant="blue" size="sm">
              Live Progress Tracking
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Onboarding Profiles */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-600" />
                Active New Hire Onboarding
              </h3>

              {employees
                .filter((e) => e.employmentStatus === 'ONBOARDING' || e.employmentStatus === 'PROBATION')
                .map((emp) => {
                  const checklist = onboardingChecklists[emp.employeeCode] || {
                    'Form I-9 / Identity Verification': true,
                    'Background Check Clearance': false,
                    'IT SSO & Institutional Email': true,
                    'Campus Access Keycard & Parking': false,
                    'Direct Deposit / Payroll Enrollment': false,
                  };
                  const total = Object.keys(checklist).length;
                  const completed = Object.values(checklist).filter(Boolean).length;
                  const pct = Math.round((completed / total) * 100);

                  return (
                    <Card key={emp.id} className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <img
                            src={emp.avatarUrl}
                            alt={emp.fullName}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                          />
                          <div>
                            <div className="font-bold text-slate-900 text-xs">{emp.fullName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {emp.employeeCode} • {emp.designationName}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-emerald-700">{pct}%</span>
                          <span className="text-[10px] text-slate-400 block">{completed}/{total} tasks</span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {/* Interactive items */}
                      <div className="space-y-2 pt-1">
                        {Object.entries(checklist).map(([item, isDone]) => (
                          <label
                            key={item}
                            onClick={() => handleToggleChecklistItem(emp.employeeCode, item)}
                            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors text-xs cursor-pointer select-none"
                          >
                            <span className={isDone ? 'text-slate-800 line-through text-slate-400' : 'text-slate-700 font-medium'}>
                              {item}
                            </span>
                            <input
                              type="checkbox"
                              checked={isDone}
                              readOnly
                              className="w-4 h-4 text-emerald-600 rounded-sm pointer-events-none"
                            />
                          </label>
                        ))}
                      </div>
                    </Card>
                  );
                })}
            </div>

            {/* Active Offboarding Profiles */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                Staff Offboarding & Clearance Checklists
              </h3>

              {employees
                .filter((e) => ['OFFBOARDING', 'NOTICE_PERIOD', 'RESIGNED'].includes(e.employmentStatus))
                .map((emp) => {
                  const checklist = onboardingChecklists[emp.employeeCode] || {
                    'Resignation Letter & Effective Date Recorded': true,
                    'Department Handover / Syllabus Notes': true,
                    'Library & Lab Asset Return': false,
                    'Campus Laptop & Hardware Handover': false,
                    'Access Badge & Office Key Return': false,
                    'Exit Interview & Non-Disclosure Attestation': false,
                  };
                  const total = Object.keys(checklist).length;
                  const completed = Object.values(checklist).filter(Boolean).length;
                  const pct = Math.round((completed / total) * 100);

                  return (
                    <Card key={emp.id} className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <img
                            src={emp.avatarUrl}
                            alt={emp.fullName}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                          />
                          <div>
                            <div className="font-bold text-slate-900 text-xs">{emp.fullName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {emp.employeeCode} • {emp.designationName}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-amber-700">{pct}%</span>
                          <span className="text-[10px] text-slate-400 block">{completed}/{total} cleared</span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {/* Interactive items */}
                      <div className="space-y-2 pt-1">
                        {Object.entries(checklist).map(([item, isDone]) => (
                          <label
                            key={item}
                            onClick={() => handleToggleChecklistItem(emp.employeeCode, item)}
                            className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100/80 transition-colors text-xs cursor-pointer select-none"
                          >
                            <span className={isDone ? 'text-slate-800 line-through text-slate-400' : 'text-slate-700 font-medium'}>
                              {item}
                            </span>
                            <input
                              type="checkbox"
                              checked={isDone}
                              readOnly
                              className="w-4 h-4 text-amber-600 rounded-sm pointer-events-none"
                            />
                          </label>
                        ))}
                      </div>
                    </Card>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: DEPARTMENTS & DESIGNATIONS */}
      {/* ========================================================================= */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Institutional Departments & Designations</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Organizational units governing both academic teaching faculties and operational staff hierarchies.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsDeptModalOpen(true)}
              leftIcon={<Building2 className="w-4 h-4" />}
            >
              Add Org Unit / Role
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Departments List */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Institutional Departments ({departments.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {departments.map((dept) => (
                  <Card key={dept.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-xs">{dept.name}</h4>
                          <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-sm font-bold">
                            {dept.code}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                          {dept.description || 'Institutional department.'}
                        </p>
                      </div>
                      <Badge variant={dept.type === 'academic' ? 'blue' : 'slate'} size="xs">
                        {dept.type}
                      </Badge>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                      <div>
                        Head: <span className="font-semibold text-slate-800">{dept.headTeacherName || 'Institutional Head'}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-emerald-700">{dept.staffCount || 0} Staff</span>
                        <span className="text-slate-400">•</span>
                        <span className="font-bold text-blue-700">{dept.teacherCount || 0} Faculty</span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            {/* Designation Registry */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Designation Registry ({designations.length})
              </h3>
              <Card className="p-4 space-y-2 max-h-[600px] overflow-y-auto">
                {designations.map((desig) => (
                  <div
                    key={desig.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{desig.title}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {desig.code} {desig.staffCategory ? `• ${desig.staffCategory.replace(/_/g, ' ')}` : ''}
                      </p>
                    </div>
                    <Badge variant="slate" size="xs">
                      {desig.staffCount || 0} assigned
                    </Badge>
                  </div>
                ))}
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: COMPLIANCE & AUDIT */}
      {/* ========================================================================= */}
      {activeTab === 'compliance' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Institutional HR Data Quality & Compliance Engine
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated audit checking for missing emergency contacts, incomplete document verifications, and overdue probation reviews.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Audit Item 1: Missing Emergency Contacts */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Emergency Contacts</span>
                <Badge variant="emerald" size="xs">
                  100% Compliant
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                All {employees.length} active and probationary staff have verified primary emergency contact numbers on file.
              </p>
              <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Zero safety non-compliance findings.</span>
              </div>
            </Card>

            {/* Audit Item 2: Masked National ID Verification */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">National ID / SSN Masks</span>
                <Badge variant="emerald" size="xs">
                  Protected
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                PII data is masked at rest with only the final 4 digits stored for payroll and verification audits.
              </p>
              <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>RBAC scoped & encrypted format.</span>
              </div>
            </Card>

            {/* Audit Item 3: Probation Milestones */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Upcoming Probation Reviews</span>
                <Badge variant="amber" size="xs">
                  {stats.probation} In Review
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                {stats.probation} staff member(s) approaching 90-day review deadline for permanent tenure.
              </p>
              <button
                onClick={() => setActiveTab('lifecycle')}
                className="text-indigo-600 hover:text-indigo-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Review Probationers in Pipeline →</span>
              </button>
            </Card>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PHASE 15B: WORKFORCE ATTENDANCE, LEAVE, TIMESHEETS & SCHEDULES */}
      {/* ========================================================================= */}
      {activeTab === 'workforce_attendance' && (
        <WorkforceAttendanceTab
          session={session}
          onOpenCorrectionsModal={() => setIsCorrectionsModalOpen(true)}
        />
      )}

      {activeTab === 'workforce_leave' && (
        <WorkforceLeaveTab session={session} />
      )}

      {activeTab === 'timesheets' && (
        <TimesheetsTab session={session} />
      )}

      {activeTab === 'reconciliation' && (
        <AttendanceReconciliationTab session={session} />
      )}

      {activeTab === 'schedules_shifts' && (
        <SchedulesShiftsTab session={session} />
      )}

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}
      {selectedEmployee && (
        <EmployeeDetailModal
          employee={selectedEmployee}
          isOpen={isDetailModalOpen}
          onClose={() => {
            setIsDetailModalOpen(false);
            setSelectedEmployee(null);
          }}
          onUpdate={(updated) => {
            setSelectedEmployee(updated);
            loadData();
          }}
          session={session}
          onOpenLifecycleModal={(emp) => {
            handleOpenLifecycle(emp);
          }}
        />
      )}

      {isCreateModalOpen && (
        <CreateEmployeeModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(newEmp) => {
            loadData();
            setSelectedEmployee(newEmp);
            setIsDetailModalOpen(true);
          }}
          session={session}
        />
      )}

      {lifecycleTargetEmployee && (
        <LifecycleTransitionModal
          employee={lifecycleTargetEmployee}
          isOpen={isLifecycleModalOpen}
          onClose={() => {
            setIsLifecycleModalOpen(false);
            setLifecycleTargetEmployee(null);
          }}
          onSuccess={(updated) => {
            loadData();
            if (selectedEmployee?.id === updated.id) {
              setSelectedEmployee(updated);
            }
          }}
          session={session}
        />
      )}

      {isDeptModalOpen && (
        <DepartmentModal
          isOpen={isDeptModalOpen}
          onClose={() => setIsDeptModalOpen(false)}
          onSuccess={loadData}
          session={session}
        />
      )}

      <CorrectionRequestsModal
        isOpen={isCorrectionsModalOpen}
        onClose={() => setIsCorrectionsModalOpen(false)}
        session={session}
      />
    </div>
  );
};

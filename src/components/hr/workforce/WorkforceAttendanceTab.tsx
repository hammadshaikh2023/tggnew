import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Search,
  Filter,
  Download,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  RefreshCw,
  Plus,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  FileText,
  Smartphone,
  ChevronRight,
} from 'lucide-react';
import {
  EmployeeAttendance,
  EmployeeAttendanceStatus,
  AttendanceSource,
  WorkforceCoverageSummary,
} from '../../../types/workforceOperations';
import { Employee, StaffCategory } from '../../../types/employee';
import { UserSession } from '../../../types/auth';
import { workforceAttendanceService } from '../../../services/hr/workforceAttendanceService';
import { employeeService } from '../../../services/hr/employeeService';
import { workScheduleService } from '../../../services/hr/workScheduleService';
import { Card } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface WorkforceAttendanceTabProps {
  session: UserSession | null;
  onOpenCorrectionsModal: () => void;
}

export const WorkforceAttendanceTab: React.FC<WorkforceAttendanceTabProps> = ({
  session,
  onOpenCorrectionsModal,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [records, setRecords] = useState<EmployeeAttendance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [coverageSummary, setCoverageSummary] = useState<WorkforceCoverageSummary | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal states
  const [isMarkModalOpen, setIsMarkModalOpen] = useState(false);
  const [markTargetEmployee, setMarkTargetEmployee] = useState<Employee | null>(null);
  const [markStatus, setMarkStatus] = useState<EmployeeAttendanceStatus>('PRESENT');
  const [markCheckIn, setMarkCheckIn] = useState('08:00');
  const [markCheckOut, setMarkCheckOut] = useState('16:00');
  const [markNotes, setMarkNotes] = useState('');

  // Self-Service Clock Simulation Modal
  const [isKioskModalOpen, setIsKioskModalOpen] = useState(false);
  const [kioskEmployeeId, setKioskEmployeeId] = useState('');
  const [kioskAction, setKioskAction] = useState<'check_in' | 'check_out'>('check_in');
  const [kioskTime, setKioskTime] = useState(
    new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })
  );
  const [kioskMessage, setKioskMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = () => {
    const recs = workforceAttendanceService.getRecords({
      date: selectedDate,
      organizationId: session?.organizationId || 'org_the_great_garden',
    });
    setRecords(recs);
    setEmployees(employeeService.getAllEmployees());
    const coverage = workforceAttendanceService.getStaffingCoverageSummary(
      selectedDate,
      session?.campusId || 'campus_tgg_main',
      session?.organizationId || 'org_the_great_garden'
    );
    setCoverageSummary(coverage);
  };

  useEffect(() => {
    loadData();
    const unsub = workforceAttendanceService.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, [selectedDate, session]);

  const departments = employeeService.getDepartments();

  // Combine employees with their attendance records on selectedDate
  const employeeRoster = employees.map((emp) => {
    const record = records.find((r) => r.employeeId === emp.id);
    const { shift } = workScheduleService.resolveEmployeeShift(
      emp.id,
      emp.departmentId,
      emp.campusId,
      selectedDate,
      emp.staffCategory
    );
    return {
      employee: emp,
      record,
      shift,
    };
  });

  const filteredRoster = employeeRoster.filter(({ employee, record }) => {
    const matchesSearch =
      searchQuery === '' ||
      employee.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      employee.employeeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      employee.departmentName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDept = departmentFilter === 'ALL' || employee.departmentId === departmentFilter;
    const matchesCategory = categoryFilter === 'ALL' || employee.staffCategory === categoryFilter;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'UNMARKED' && !record) ||
      (record && record.attendanceStatus === statusFilter);

    return matchesSearch && matchesDept && matchesCategory && matchesStatus;
  });

  const handleOpenMarkModal = (emp: Employee, existingRecord?: EmployeeAttendance) => {
    setMarkTargetEmployee(emp);
    if (existingRecord) {
      setMarkStatus(existingRecord.attendanceStatus);
      setMarkCheckIn(existingRecord.checkInTime || '08:00');
      setMarkCheckOut(existingRecord.checkOutTime || '16:00');
      setMarkNotes(existingRecord.notes || '');
    } else {
      setMarkStatus('PRESENT');
      setMarkCheckIn('08:00');
      setMarkCheckOut('16:00');
      setMarkNotes('');
    }
    setIsMarkModalOpen(true);
  };

  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!markTargetEmployee) return;

    try {
      workforceAttendanceService.markAttendance(
        {
          organizationId: markTargetEmployee.organizationId,
          campusId: markTargetEmployee.campusId,
          employeeId: markTargetEmployee.id,
          date: selectedDate,
          status: markStatus,
          checkInTime: ['PRESENT', 'LATE', 'HALF_DAY'].includes(markStatus) ? markCheckIn : undefined,
          checkOutTime: ['PRESENT', 'LATE', 'HALF_DAY'].includes(markStatus) ? markCheckOut : undefined,
          source: 'ADMIN_ENTRY',
          notes: markNotes,
        },
        session
      );
      setIsMarkModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to save attendance record');
    }
  };

  const handleKioskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setKioskMessage(null);
    try {
      if (kioskAction === 'check_in') {
        workforceAttendanceService.selfServiceCheckIn(kioskEmployeeId, kioskTime, 'Kiosk Self-Service');
        setKioskMessage({ type: 'success', text: `Successfully checked in at ${kioskTime}` });
      } else {
        workforceAttendanceService.selfServiceCheckOut(kioskEmployeeId, kioskTime, 'Kiosk Self-Service');
        setKioskMessage({ type: 'success', text: `Successfully checked out at ${kioskTime}` });
      }
      loadData();
      setTimeout(() => {
        setIsKioskModalOpen(false);
        setKioskMessage(null);
      }, 1200);
    } catch (err: any) {
      setKioskMessage({ type: 'error', text: err.message || 'Operation failed' });
    }
  };

  const handleRunAudit = () => {
    const items = workforceAttendanceService.runReconciliationAudit(
      selectedDate,
      session?.campusId || 'campus_tgg_main',
      session?.organizationId || 'org_the_great_garden'
    );
    alert(`Reconciliation audit completed for ${selectedDate}. ${items.length} exception(s) detected.`);
  };

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Employee Code',
      'Employee Name',
      'Department',
      'Category',
      'Scheduled Shift',
      'Status',
      'Check In',
      'Check Out',
      'Late (Mins)',
      'Worked (Hours)',
      'Overtime (Mins)',
      'Source',
    ];
    const rows = filteredRoster.map(({ employee, record, shift }) => [
      `"${selectedDate}"`,
      `"${employee.employeeCode}"`,
      `"${employee.fullName}"`,
      `"${employee.departmentName}"`,
      `"${employee.staffCategory}"`,
      `"${shift.name}"`,
      `"${record?.attendanceStatus || 'UNMARKED'}"`,
      `"${record?.checkInTime || ''}"`,
      `"${record?.checkOutTime || ''}"`,
      `"${record?.lateMinutes || 0}"`,
      `"${((record?.workedMinutes || 0) / 60).toFixed(1)}"`,
      `"${record?.overtimeMinutes || 0}"`,
      `"${record?.source || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Workforce_Attendance_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status?: EmployeeAttendanceStatus) => {
    if (!status) {
      return (
        <Badge variant="slate" size="xs">
          UNMARKED
        </Badge>
      );
    }
    switch (status) {
      case 'PRESENT':
        return (
          <Badge variant="emerald" size="xs" dot>
            PRESENT
          </Badge>
        );
      case 'LATE':
        return (
          <Badge variant="amber" size="xs" dot>
            LATE
          </Badge>
        );
      case 'HALF_DAY':
        return (
          <Badge variant="blue" size="xs" dot>
            HALF DAY
          </Badge>
        );
      case 'ON_LEAVE':
        return (
          <Badge variant="purple" size="xs" dot>
            ON LEAVE
          </Badge>
        );
      case 'ABSENT':
        return (
          <Badge variant="rose" size="xs" dot>
            ABSENT
          </Badge>
        );
      case 'REMOTE':
      case 'WORK_FROM_HOME':
        return (
          <Badge variant="indigo" size="xs">
            REMOTE
          </Badge>
        );
      case 'FIELD_WORK':
        return (
          <Badge variant="cyan" size="xs">
            FIELD WORK
          </Badge>
        );
      case 'HOLIDAY':
      case 'WEEKEND':
        return (
          <Badge variant="slate" size="xs">
            {status}
          </Badge>
        );
      default:
        return (
          <Badge variant="slate" size="xs">
            {status}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3.5 border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500">Scheduled Workforce</span>
          <p className="text-xl font-bold text-slate-900 mt-1">
            {coverageSummary?.totalEmployees || employees.length}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Active headcount</span>
        </Card>

        <Card className="p-3.5 border-slate-200">
          <span className="text-[11px] font-semibold text-emerald-700">Present On Campus</span>
          <p className="text-xl font-bold text-emerald-700 mt-1">
            {coverageSummary?.presentCount || 0}
          </p>
          <span className="text-[10px] text-emerald-600 mt-0.5 block">
            {coverageSummary?.coveragePercentage || 0}% coverage rate
          </span>
        </Card>

        <Card className="p-3.5 border-slate-200">
          <span className="text-[11px] font-semibold text-purple-700">Approved Leave</span>
          <p className="text-xl font-bold text-purple-700 mt-1">
            {coverageSummary?.onLeaveCount || 0}
          </p>
          <span className="text-[10px] text-purple-600 mt-0.5 block">Vouchers on file</span>
        </Card>

        <Card className="p-3.5 border-slate-200">
          <span className="text-[11px] font-semibold text-rose-700">Absences</span>
          <p className="text-xl font-bold text-rose-700 mt-1">
            {coverageSummary?.absentCount || 0}
          </p>
          <span className="text-[10px] text-rose-500 mt-0.5 block">Unexcused / Missing</span>
        </Card>

        <Card className="p-3.5 border-slate-200">
          <span className="text-[11px] font-semibold text-cyan-700">Teaching Faculty</span>
          <p className="text-xl font-bold text-cyan-700 mt-1">
            {coverageSummary?.teachingCoverage.available || 0} /{' '}
            {coverageSummary?.teachingCoverage.totalTeachers || 0}
          </p>
          <span className="text-[10px] text-cyan-600 mt-0.5 block">
            {coverageSummary?.teachingCoverage.onLeave || 0} on leave
          </span>
        </Card>

        <Card className="p-3.5 border-slate-200 bg-slate-50">
          <span className="text-[11px] font-semibold text-slate-600">Reconciliation</span>
          <div className="mt-1 flex items-center justify-between">
            <Button
              variant="outline"
              size="xs"
              onClick={handleRunAudit}
              leftIcon={<ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />}
            >
              Run Audit
            </Button>
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Detect discrepancies</span>
        </Card>
      </div>

      {/* Action Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
            <Calendar className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600">Register Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs font-semibold text-slate-800 bg-transparent border-0 focus:ring-0 p-0 cursor-pointer"
            />
          </div>

          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, code, dept..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Categories</option>
            <option value="TEACHING">Teaching Faculty</option>
            <option value="ADMINISTRATIVE">Administrative</option>
            <option value="SUPPORT_OPERATIONS">Support / Facility</option>
            <option value="SPECIALIZED_STAFF">Specialized Staff</option>
            <option value="EXECUTIVE_LEADERSHIP">Leadership</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="PRESENT">Present</option>
            <option value="LATE">Late</option>
            <option value="HALF_DAY">Half Day</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="ABSENT">Absent</option>
            <option value="REMOTE">Remote</option>
            <option value="UNMARKED">Unmarked</option>
          </select>
        </div>

        <div className="flex items-center gap-2 self-end lg:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setKioskEmployeeId(employees[0]?.id || '');
              setIsKioskModalOpen(true);
            }}
            leftIcon={<Smartphone className="w-4 h-4 text-emerald-600" />}
          >
            Clock Kiosk / Self-Service
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenCorrectionsModal}
            leftIcon={<FileText className="w-4 h-4" />}
          >
            Corrections Queue
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Main Attendance Table */}
      <Card className="overflow-hidden border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-700 border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Department & Category</th>
                <th className="py-3 px-4">Scheduled Shift</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Check-In</th>
                <th className="py-3 px-4">Check-Out</th>
                <th className="py-3 px-4">Lateness / Early</th>
                <th className="py-3 px-4">Worked Hours</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRoster.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    No employees matched the specified filters for this date.
                  </td>
                </tr>
              ) : (
                filteredRoster.map(({ employee, record, shift }) => {
                  const workedHours = record?.workedMinutes
                    ? (record.workedMinutes / 60).toFixed(1)
                    : '--';
                  return (
                    <tr
                      key={employee.id}
                      className="hover:bg-slate-50/75 transition-colors group"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[11px]">
                            {employee.fullName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{employee.fullName}</p>
                            <p className="text-[10px] text-slate-400">
                              {employee.employeeCode}
                              {employee.isTeachingFaculty && (
                                <span className="ml-1.5 inline-block text-[9px] font-medium text-cyan-600 bg-cyan-50 px-1 rounded">
                                  Faculty
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">{employee.departmentName}</p>
                        <p className="text-[10px] text-slate-400">{employee.designationName}</p>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <div>
                            <p className="font-medium text-slate-800">{shift.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {shift.startTime} - {shift.endTime}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">{getStatusBadge(record?.attendanceStatus)}</td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-slate-800 font-medium">
                          {record?.checkInTime || '--:--'}
                        </span>
                        {record?.source && (
                          <span className="block text-[9px] text-slate-400">
                            via {record.source.replace(/_/g, ' ').toLowerCase()}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-slate-800 font-medium">
                          {record?.checkOutTime || '--:--'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {record && record.lateMinutes > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                            <AlertTriangle className="w-3 h-3" />
                            +{record.lateMinutes}m Late
                          </span>
                        ) : record && record.earlyDepartureMinutes > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
                            -{record.earlyDepartureMinutes}m Early
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">On Time</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900">{workedHours}h</span>
                        {record && record.overtimeMinutes > 0 && (
                          <span className="ml-1 text-[10px] font-medium text-emerald-600">
                            (+{record.overtimeMinutes}m OT)
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => handleOpenMarkModal(employee, record)}
                          >
                            {record ? 'Edit' : 'Mark'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mark / Edit Attendance Modal */}
      {isMarkModalOpen && markTargetEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-lg font-bold text-slate-900">
              Record Attendance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {markTargetEmployee.fullName} ({markTargetEmployee.employeeCode}) • {selectedDate}
            </p>

            <form onSubmit={handleSaveAttendance} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attendance Status
                </label>
                <select
                  value={markStatus}
                  onChange={(e) => setMarkStatus(e.target.value as EmployeeAttendanceStatus)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="PRESENT">Present</option>
                  <option value="LATE">Late Arrival</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="ON_LEAVE">On Leave (Approved)</option>
                  <option value="ABSENT">Absent (Unexcused)</option>
                  <option value="EXCUSED">Excused Absence</option>
                  <option value="REMOTE">Remote / WFH</option>
                  <option value="FIELD_WORK">Field Work / External Duty</option>
                </select>
              </div>

              {['PRESENT', 'LATE', 'HALF_DAY', 'REMOTE', 'FIELD_WORK'].includes(markStatus) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Check-In Time
                    </label>
                    <input
                      type="time"
                      value={markCheckIn}
                      onChange={(e) => setMarkCheckIn(e.target.value)}
                      className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Check-Out Time
                    </label>
                    <input
                      type="time"
                      value={markCheckOut}
                      onChange={(e) => setMarkCheckOut(e.target.value)}
                      className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Operational Notes & Reason
                </label>
                <textarea
                  rows={2}
                  value={markNotes}
                  onChange={(e) => setMarkNotes(e.target.value)}
                  placeholder="e.g. Administrative adjustment, traffic delay, campus duty..."
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsMarkModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Attendance
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Kiosk / Self-Service Clock Simulation Modal */}
      {isKioskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Self-Service Clock Terminal
                </h2>
                <p className="text-[11px] text-slate-500">
                  Simulate mobile PWA or tablet biometric attendance check-in / check-out
                </p>
              </div>
            </div>

            {kioskMessage && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold mt-4 ${
                  kioskMessage.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {kioskMessage.text}
              </div>
            )}

            <form onSubmit={handleKioskSubmit} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Employee Identity
                </label>
                <select
                  value={kioskEmployeeId}
                  onChange={(e) => setKioskEmployeeId(e.target.value)}
                  className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.employeeCode} - {emp.departmentName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Clock Action
                  </label>
                  <select
                    value={kioskAction}
                    onChange={(e) => setKioskAction(e.target.value as any)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="check_in">Clock In (Arrival)</option>
                    <option value="check_out">Clock Out (Departure)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Terminal Timestamp
                  </label>
                  <input
                    type="time"
                    value={kioskTime}
                    onChange={(e) => setKioskTime(e.target.value)}
                    className="w-full text-xs py-2 px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 leading-relaxed border border-slate-100">
                <span className="font-semibold text-slate-700">Security Rule:</span> Timestamps are validated against assigned work shifts. Lateness past shift grace period is automatically detected. If the employee is teaching faculty, academic registers stay bidirectionally synchronized.
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsKioskModalOpen(false)}
                >
                  Close
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Confirm Clock Event
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Search,
  Filter,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherAttendanceService } from '../../../services/teachers/teacherAttendanceService';
import { teacherService } from '../../../services/teachers/teacherService';
import {
  TeacherAttendanceRecordItem,
  TeacherAttendanceStatus,
} from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface TeacherAttendanceHistoryTabProps {
  session: UserSession | null;
  selectedCampus: string;
}

export const TeacherAttendanceHistoryTab: React.FC<TeacherAttendanceHistoryTabProps> = ({
  session,
  selectedCampus,
}) => {
  const [departmentId, setDepartmentId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<TeacherAttendanceStatus | 'all'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [selectedRecord, setSelectedRecord] = useState<TeacherAttendanceRecordItem | null>(null);

  const departments = useMemo(() => teacherService.getDepartments(), []);

  const historyResult = useMemo(() => {
    return teacherAttendanceService.getRecords(
      {
        campusId: selectedCampus,
        departmentId,
        status: statusFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: searchQuery || undefined,
        page,
        pageSize: 12,
      },
      session
    );
  }, [selectedCampus, departmentId, statusFilter, startDate, endDate, searchQuery, page, session]);

  const handleExportCsv = () => {
    const csv = teacherAttendanceService.exportAttendanceToCsv({
      campusId: selectedCampus,
      departmentId,
      status: statusFilter,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      search: searchQuery || undefined,
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Faculty_Attendance_History_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const getStatusBadge = (status: TeacherAttendanceStatus) => {
    switch (status) {
      case 'present':
        return <Badge variant="emerald" size="sm">PRESENT</Badge>;
      case 'absent':
        return <Badge variant="rose" size="sm">ABSENT</Badge>;
      case 'late':
        return <Badge variant="amber" size="sm">LATE</Badge>;
      case 'half_day':
        return <Badge variant="purple" size="sm">HALF DAY</Badge>;
      case 'on_leave':
        return <Badge variant="blue" size="sm">ON LEAVE</Badge>;
      case 'excused':
        return <Badge variant="indigo" size="sm">EXCUSED</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status.toUpperCase()}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Search & Multi-Filter Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by faculty name, employee code, or department..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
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

        {/* Secondary Filter Row */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <div>
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setPage(1);
              }}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="half_day">Half Day</option>
              <option value="on_leave">On Leave</option>
              <option value="excused">Excused</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[11px] font-semibold">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="py-1 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[11px] font-semibold">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="py-1 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold"
            />
          </div>

          {(departmentId !== 'all' || statusFilter !== 'all' || startDate || endDate || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setDepartmentId('all');
                setStatusFilter('all');
                setStartDate('');
                setEndDate('');
                setSearchQuery('');
                setPage(1);
              }}
              className="text-[11px] text-emerald-700 hover:underline font-bold ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* History Log Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Faculty Member</th>
                <th className="py-3.5 px-4">Department & Designation</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Times</th>
                <th className="py-3.5 px-4">Notes / Details</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {historyResult.records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No teacher attendance records found matching current criteria.
                  </td>
                </tr>
              ) : (
                historyResult.records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{r.date}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={r.teacherAvatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                          alt={r.teacherName}
                          className="w-7 h-7 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <p className="font-bold text-slate-900 leading-tight">{r.teacherName}</p>
                          <p className="text-[10px] font-mono text-slate-400">{r.employeeId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{r.departmentName}</p>
                      <p className="text-[10px] text-slate-400">{r.designationName}</p>
                    </td>
                    <td className="py-3 px-4 text-center">{getStatusBadge(r.status)}</td>
                    <td className="py-3 px-4 text-center font-mono text-[11px] text-slate-600">
                      {r.checkInTime ? `${r.checkInTime} ${r.checkOutTime ? `- ${r.checkOutTime}` : ''}` : '-'}
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate">
                      {r.notes ? (
                        <span className="text-slate-600 truncate block text-[11px]">{r.notes}</span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedRecord(r)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-semibold">
          <span>
            Showing {(page - 1) * historyResult.pageSize + (historyResult.records.length > 0 ? 1 : 0)} to{' '}
            {Math.min(page * historyResult.pageSize, historyResult.total)} of {historyResult.total} entries
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
            >
              Previous
            </Button>
            <span className="px-2 font-bold text-slate-800">
              Page {page} of {historyResult.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= historyResult.totalPages}
              onClick={() => setPage((p) => Math.min(historyResult.totalPages, p + 1))}
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Detail Inspection Modal */}
      {selectedRecord && (
        <Modal
          isOpen={!!selectedRecord}
          onClose={() => setSelectedRecord(null)}
          title={`Faculty Attendance Record: ${selectedRecord.teacherName}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Employee ID</span>
                <p className="font-mono font-bold text-slate-800">{selectedRecord.employeeId}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Date</span>
                <p className="font-bold text-slate-800">{selectedRecord.date}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Department</span>
                <p className="font-semibold text-slate-800">{selectedRecord.departmentName}</p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Recorded Status</span>
                <div>{getStatusBadge(selectedRecord.status)}</div>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Turnstile / Biometric Ingress</span>
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <p>Check-In: <strong className="font-mono">{selectedRecord.checkInTime || 'N/A'}</strong></p>
                <p>Check-Out: <strong className="font-mono">{selectedRecord.checkOutTime || 'N/A'}</strong></p>
              </div>
              {selectedRecord.notes && (
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Administrative Notes</span>
                  <p className="text-slate-800 mt-0.5">{selectedRecord.notes}</p>
                </div>
              )}
            </div>

            <div className="text-[11px] text-slate-400 space-y-0.5">
              <p>Marked By: {selectedRecord.markedByName} on {new Date(selectedRecord.markedAt).toLocaleString()}</p>
              {selectedRecord.updatedByName && (
                <p>Last Modified By: {selectedRecord.updatedByName} on {new Date(selectedRecord.updatedAt!).toLocaleString()}</p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedRecord(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

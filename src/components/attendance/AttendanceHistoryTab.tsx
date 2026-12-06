import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Download,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle,
  XCircle,
  FileText,
  User,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { AttendanceStatus } from '../../types/attendance';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { attendanceService } from '../../services/attendance/attendanceService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { attendanceCalculationService } from '../../services/attendance/attendanceCalculationService';

interface AttendanceHistoryTabProps {
  session: UserSession | null;
  onRequestCorrection?: (recordId: string) => void;
}

export const AttendanceHistoryTab: React.FC<AttendanceHistoryTabProps> = ({
  session,
  onRequestCorrection,
}) => {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );
  const [selectedYearId, setSelectedYearId] = useState<string>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<AttendanceStatus | 'all'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 15;

  const academicYears = useMemo(() => academicYearService.getAcademicYears(), []);
  const classes = useMemo(() => classSectionService.getClasses(), []);
  const sections = useMemo(() => {
    return classSectionService.getSections({
      classId: selectedClassId !== 'all' ? selectedClassId : undefined,
      campusId: selectedCampusId,
    });
  }, [selectedClassId, selectedCampusId]);

  // Query records
  const paginatedResult = useMemo(() => {
    return attendanceService.getRecords(
      {
        campusId: selectedCampusId,
        academicYearId: selectedYearId !== 'all' ? selectedYearId : undefined,
        classId: selectedClassId !== 'all' ? selectedClassId : undefined,
        sectionId: selectedSectionId !== 'all' ? selectedSectionId : undefined,
        status: selectedStatus,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: searchQuery || undefined,
        page: currentPage,
        pageSize,
      },
      session
    );
  }, [
    selectedCampusId,
    selectedYearId,
    selectedClassId,
    selectedSectionId,
    selectedStatus,
    startDate,
    endDate,
    searchQuery,
    currentPage,
    session,
  ]);

  const handleExport = (format: 'csv' | 'json') => {
    const exportResult = attendanceService.exportAttendance(
      {
        campusId: selectedCampusId,
        academicYearId: selectedYearId !== 'all' ? selectedYearId : undefined,
        classId: selectedClassId !== 'all' ? selectedClassId : undefined,
        sectionId: selectedSectionId !== 'all' ? selectedSectionId : undefined,
        status: selectedStatus,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: searchQuery || undefined,
      },
      format,
      session
    );

    const blob = new Blob([exportResult.data], { type: exportResult.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportResult.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {/* Search Box */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Search Records</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Student name, admission #, roll..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs w-full focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
            <Select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value as any);
                setCurrentPage(1);
              }}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'present', label: 'Present' },
                { value: 'absent', label: 'Absent' },
                { value: 'late', label: 'Late' },
                { value: 'excused', label: 'Excused' },
                { value: 'half_day', label: 'Half Day' },
              ]}
            />
          </div>

          {/* Class Filter */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Class</label>
            <Select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setSelectedSectionId('all');
                setCurrentPage(1);
              }}
              options={[{ value: 'all', label: 'All Classes' }, ...classes.map((c) => ({ value: c.id, label: c.name }))]}
            />
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            Found <strong className="text-slate-800">{paginatedResult.total}</strong> attendance log records
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('csv')}
              className="flex items-center gap-1.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('json')}
              className="flex items-center gap-1.5 text-xs"
            >
              <FileText className="w-3.5 h-3.5" /> Export JSON
            </Button>
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Class & Section</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Time In / Out</th>
                <th className="py-3 px-4">Remarks</th>
                <th className="py-3 px-4">Logged By</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedResult.records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 text-sm">
                    No attendance records match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedResult.records.map((rec) => {
                  const statusColors = attendanceCalculationService.getStatusColor(rec.status);

                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {rec.date}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {rec.studentAvatarUrl ? (
                            <img
                              src={rec.studentAvatarUrl}
                              alt={rec.studentName}
                              className="w-7 h-7 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                              {rec.studentName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-slate-900 text-xs">{rec.studentName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {rec.rollNumber ? `Roll ${rec.rollNumber}` : rec.admissionNumber}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        <div>{rec.className}</div>
                        <div className="text-[11px] text-slate-500">{rec.sectionName}</div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusColors.bg} ${statusColors.border}`}
                        >
                          {rec.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-xs text-slate-600">
                        {rec.checkInTime || '—'} {rec.checkOutTime ? `→ ${rec.checkOutTime}` : ''}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {rec.notes || <span className="text-slate-300 italic">None</span>}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <div>{rec.markedByName}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(rec.markedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onRequestCorrection && onRequestCorrection(rec.id)}
                          className="text-xs text-blue-700 hover:bg-blue-50"
                        >
                          Correct
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {paginatedResult.totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <div>
              Page <strong>{paginatedResult.page}</strong> of <strong>{paginatedResult.totalPages}</strong>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= paginatedResult.totalPages}
                onClick={() => setCurrentPage((p) => Math.min(paginatedResult.totalPages, p + 1))}
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

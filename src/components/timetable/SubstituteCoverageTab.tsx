import React, { useState } from 'react';
import {
  UserCheck,
  Calendar,
  Clock,
  Building,
  AlertTriangle,
  CheckCircle2,
  Search,
  Filter,
  UserX,
  X,
  Plus,
} from 'lucide-react';
import { SubstituteCoverageRecord } from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import { teacherService } from '../../services/teachers/teacherService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface SubstituteCoverageTabProps {
  campusId: string;
  academicYearId: string;
  session: UserSession | null;
}

export const SubstituteCoverageTab: React.FC<SubstituteCoverageTabProps> = ({
  campusId,
  academicYearId,
  session,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [assigningRecord, setAssigningRecord] = useState<SubstituteCoverageRecord | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string>('');
  const [subNotes, setSubNotes] = useState<string>('');
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const records = teacherTimetableService.getSubstituteCoverageRecords(campusId, academicYearId);

  const filteredRecords = records.filter((r) => {
    const matchesSearch =
      r.absentTeacherName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.className.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.assignedSubstituteTeacherName &&
        r.assignedSubstituteTeacherName.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const pendingCoverageCount = records.filter((r) => r.status === 'coverage_required').length;

  // Teachers available for substitution
  const teachersRes = teacherService.getTeachers({ campusId, page: 1, pageSize: 100 });
  const allTeachers = teachersRes.teachers.filter((t) => t.employmentStatus === 'Active');

  const handleConfirmAssign = () => {
    if (!assigningRecord || !selectedSubId || !session) return;
    try {
      teacherTimetableService.assignSubstituteCoverage(
        assigningRecord.id,
        selectedSubId,
        subNotes || 'Assigned substitute teacher for absent faculty member.',
        session
      );
      setAssigningRecord(null);
      setSelectedSubId('');
      setSubNotes('');
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'Failed to assign substitute.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            Substitute Coverage Foundation (Leave & Absence Integration)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-referenced with Phase 8B approved faculty leaves to pinpoint classes requiring substitute instruction.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {pendingCoverageCount > 0 ? (
            <Badge variant="rose" size="sm" className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> {pendingCoverageCount} Period(s) Need Coverage
            </Badge>
          ) : (
            <Badge variant="emerald" size="sm" className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> All Absences Covered
            </Badge>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by teacher, subject, class..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Periods ({records.length})
          </button>
          <button
            onClick={() => setStatusFilter('coverage_required')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'coverage_required'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Coverage Required ({pendingCoverageCount})
          </button>
          <button
            onClick={() => setStatusFilter('assigned')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'assigned'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Assigned
          </button>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <span className="font-black text-xs uppercase tracking-wider">
            Instructional Periods Requiring Substitute Supervision
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            Derived from TeacherLeaveService
          </span>
        </div>

        <div className="p-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                <th className="py-2.5 px-3">Date & Slot</th>
                <th className="py-2.5 px-3">Absent Faculty</th>
                <th className="py-2.5 px-3">Leave Type</th>
                <th className="py-2.5 px-3">Class & Subject</th>
                <th className="py-2.5 px-3">Assigned Substitute</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900">
                      {rec.date} ({rec.dayOfWeek.substring(0, 3).toUpperCase()})
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {rec.periodName} • {rec.startTime} - {rec.endTime}
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900">{rec.absentTeacherName}</div>
                  </td>

                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                      {rec.leaveTypeName || 'Medical / Personal'}
                    </span>
                  </td>

                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900">{rec.subjectName}</div>
                    <div className="text-[10px] text-slate-500">
                      {rec.className} {rec.sectionName} • {rec.roomName}
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    {rec.assignedSubstituteTeacherName ? (
                      <span className="font-bold text-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {rec.assignedSubstituteTeacherName}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic text-[11px]">Unassigned</span>
                    )}
                  </td>

                  <td className="py-3 px-3">
                    {rec.status === 'coverage_required' ? (
                      <Badge variant="rose" size="xs">
                        Coverage Required
                      </Badge>
                    ) : (
                      <Badge variant="emerald" size="xs">
                        Substitute Assigned
                      </Badge>
                    )}
                  </td>

                  <td className="py-3 px-3 text-right">
                    {rec.status === 'coverage_required' ? (
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={() => {
                          setAssigningRecord(rec);
                          setSelectedSubId('');
                          setSubNotes('');
                        }}
                        leftIcon={<UserCheck className="w-3 h-3" />}
                      >
                        Assign Sub
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setAssigningRecord(rec);
                          setSelectedSubId(rec.assignedSubstituteTeacherId || '');
                          setSubNotes(rec.notes || '');
                        }}
                      >
                        Change Sub
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredRecords.length === 0 && (
            <div className="p-8 text-center text-slate-400 italic text-xs">
              No substitute coverage allocations found. Faculty attendance is currently fully accommodated.
            </div>
          )}
        </div>
      </div>

      {/* Assign Substitute Modal */}
      {assigningRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-xs tracking-tight">Assign Substitute Faculty</h3>
              <button
                onClick={() => setAssigningRecord(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">
                  Period Details
                </span>
                <div className="font-bold text-slate-900">
                  {assigningRecord.date} • {assigningRecord.periodName} ({assigningRecord.startTime} -{' '}
                  {assigningRecord.endTime})
                </div>
                <div className="text-slate-600">
                  {assigningRecord.className} {assigningRecord.sectionName} • {assigningRecord.subjectName}
                </div>
                <div className="text-slate-500 text-[11px]">
                  Absent Faculty: <span className="font-bold">{assigningRecord.absentTeacherName}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">
                  Select Substitute Faculty Member <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedSubId}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
                >
                  <option value="">-- Choose available faculty member --</option>
                  {allTeachers
                    .filter((t) => t.id !== assigningRecord.absentTeacherId)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.departmentName}) - {t.employeeId}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">
                  Substitute Instruction Notes / Lesson Plan
                </label>
                <textarea
                  value={subNotes}
                  onChange={(e) => setSubNotes(e.target.value)}
                  rows={3}
                  placeholder="e.g. Students will complete Textbook Chapter 4 exercises in Curie Lab..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAssigningRecord(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!selectedSubId}
                  onClick={handleConfirmAssign}
                >
                  Confirm Assignment & Notify
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

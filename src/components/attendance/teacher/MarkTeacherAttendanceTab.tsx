import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Building2,
  Users,
  CheckCircle,
  Save,
  Send,
  Lock,
  Unlock,
  AlertCircle,
  CheckCircle2,
  Clock,
  Briefcase,
  Search,
  Filter,
  Check,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherAttendanceService } from '../../../services/teachers/teacherAttendanceService';
import { teacherService } from '../../../services/teachers/teacherService';
import {
  TeacherAttendanceSession,
  TeacherAttendanceRecordItem,
  TeacherAttendanceStatus,
} from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface MarkTeacherAttendanceTabProps {
  session: UserSession | null;
  selectedCampus: string;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  onChangeCampus: (campus: string) => void;
}

export const MarkTeacherAttendanceTab: React.FC<MarkTeacherAttendanceTabProps> = ({
  session,
  selectedCampus,
  selectedDate,
  onChangeDate,
  onChangeCampus,
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Attendance session & draft state
  const [currentSession, setCurrentSession] = useState<TeacherAttendanceSession | null>(null);
  const [rosterRecords, setRosterRecords] = useState<TeacherAttendanceRecordItem[]>([]);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Modals
  const [isMarkAllModalOpen, setIsMarkAllModalOpen] = useState<boolean>(false);
  const [isLockModalOpen, setIsLockModalOpen] = useState<boolean>(false);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState<boolean>(false);
  const [lockReason, setLockReason] = useState<string>('End-of-day official daily faculty register closure');
  const [unlockReason, setUnlockReason] = useState<string>('');

  const departments = useMemo(() => teacherService.getDepartments(), []);

  // Load session data when date, campus or department changes
  useEffect(() => {
    loadSession();
  }, [selectedCampus, selectedDate, selectedDepartment]);

  const loadSession = () => {
    try {
      const result = teacherAttendanceService.getOrCreateDailySession(
        selectedCampus === 'all' ? 'campus_tgg_main' : selectedCampus,
        selectedDate,
        'ay_2026_2027',
        selectedDepartment,
        session
      );
      setCurrentSession(result.session);
      setRosterRecords(result.records);
    } catch (err: any) {
      setFeedbackMsg({ text: err.message || 'Failed to load teacher roster', type: 'error' });
    }
  };

  const isLocked = currentSession?.status === 'locked';

  // Handle single record status change
  const handleStatusChange = (teacherId: string, status: TeacherAttendanceStatus) => {
    if (isLocked) return;
    setRosterRecords((prev) =>
      prev.map((rec) => {
        if (rec.teacherId !== teacherId) return rec;
        return {
          ...rec,
          status,
          checkInTime: status === 'present' && !rec.checkInTime ? '08:00' : rec.checkInTime,
        };
      })
    );
  };

  // Handle single record notes / time change
  const handleRecordUpdate = (
    teacherId: string,
    field: keyof TeacherAttendanceRecordItem,
    value: any
  ) => {
    if (isLocked) return;
    setRosterRecords((prev) =>
      prev.map((rec) => (rec.teacherId === teacherId ? { ...rec, [field]: value } : rec))
    );
  };

  // Mark all present
  const handleConfirmMarkAllPresent = () => {
    if (isLocked) return;
    setRosterRecords((prev) =>
      prev.map((rec) => ({
        ...rec,
        status: rec.status === 'on_leave' ? 'on_leave' : 'present',
        checkInTime: rec.checkInTime || '08:00',
      }))
    );
    setIsMarkAllModalOpen(false);
    setFeedbackMsg({ text: 'All active faculty marked Present.', type: 'success' });
  };

  // Save / Submit / Lock actions
  const handleSaveAttendance = (action: 'save_draft' | 'submit' | 'lock') => {
    try {
      setIsSaving(true);
      setFeedbackMsg(null);

      const payload = {
        organizationId: 'org_the_great_garden',
        campusId: selectedCampus === 'all' ? 'campus_tgg_main' : selectedCampus,
        academicYearId: 'ay_2026_2027',
        date: selectedDate,
        departmentId: selectedDepartment,
        action,
        records: rosterRecords.map((r) => ({
          teacherId: r.teacherId,
          status: r.status,
          notes: r.notes,
          checkInTime: r.checkInTime,
          checkOutTime: r.checkOutTime,
          isConfidentialNote: r.isConfidentialNote,
        })),
        lockReason: action === 'lock' ? lockReason : undefined,
      };

      const result = teacherAttendanceService.saveTeacherAttendance(payload, session);
      setCurrentSession(result.session);

      const msg =
        action === 'lock'
          ? 'Teacher attendance session successfully LOCKED.'
          : action === 'submit'
          ? 'Teacher attendance submitted successfully.'
          : 'Draft saved successfully.';

      setFeedbackMsg({ text: msg, type: 'success' });
      if (action === 'lock') setIsLockModalOpen(false);
    } catch (err: any) {
      setFeedbackMsg({ text: err.message || 'Error saving attendance.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  // Unlock override
  const handleUnlockOverride = () => {
    if (!currentSession || !unlockReason.trim()) {
      setFeedbackMsg({ text: 'Please provide a documented justification for unlocking.', type: 'error' });
      return;
    }

    try {
      const updated = teacherAttendanceService.unlockSessionOverride(
        currentSession.id,
        unlockReason,
        session
      );
      setCurrentSession(updated);
      setIsUnlockModalOpen(false);
      setUnlockReason('');
      setFeedbackMsg({ text: 'Session unlocked via administrative override.', type: 'success' });
    } catch (err: any) {
      setFeedbackMsg({ text: err.message || 'Unlock override failed.', type: 'error' });
    }
  };

  // Filter roster
  const filteredRoster = useMemo(() => {
    return rosterRecords.filter((rec) => {
      if (selectedDepartment !== 'all' && rec.departmentId !== selectedDepartment) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchName = rec.teacherName.toLowerCase().includes(q);
        const matchEmp = rec.employeeId.toLowerCase().includes(q);
        const matchDept = rec.departmentName.toLowerCase().includes(q);
        return matchName || matchEmp || matchDept;
      }
      return true;
    });
  }, [rosterRecords, selectedDepartment, searchQuery]);

  // Quick stats
  const presentCount = rosterRecords.filter((r) => r.status === 'present').length;
  const absentCount = rosterRecords.filter((r) => r.status === 'absent').length;
  const lateCount = rosterRecords.filter((r) => r.status === 'late').length;
  const onLeaveCount = rosterRecords.filter((r) => r.status === 'on_leave').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Session State Banner & Control Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Attendance Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => onChangeDate(e.target.value)}
                  className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Campus Location
              </label>
              <select
                value={selectedCampus}
                onChange={(e) => onChangeCampus(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="campus_tgg_main">Main Campus (Senior & Middle)</option>
                <option value="campus_tgg_junior">Junior Campus (Primary)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Department
              </label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Session Status & Primary Action Group */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 mr-2">
              <span className="text-xs text-slate-500 font-semibold">Session Status:</span>
              <Badge
                variant={
                  currentSession?.status === 'locked'
                    ? 'rose'
                    : currentSession?.status === 'submitted'
                    ? 'emerald'
                    : 'amber'
                }
                size="md"
              >
                {currentSession?.status === 'locked' && <Lock className="w-3.5 h-3.5 mr-1 inline" />}
                {currentSession?.status ? currentSession.status.toUpperCase() : 'DRAFT'}
              </Badge>
            </div>

            {isLocked ? (
              <Button
                variant="outline"
                size="sm"
                className="text-rose-700 border-rose-200 hover:bg-rose-50"
                onClick={() => setIsUnlockModalOpen(true)}
                leftIcon={<Unlock className="w-3.5 h-3.5" />}
              >
                Unlock Override
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsMarkAllModalOpen(true)}
                  leftIcon={<CheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
                >
                  Mark All Present
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={isSaving}
                  onClick={() => handleSaveAttendance('save_draft')}
                  leftIcon={<Save className="w-3.5 h-3.5" />}
                >
                  Save Draft
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  isLoading={isSaving}
                  onClick={() => handleSaveAttendance('submit')}
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                >
                  Submit Register
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="border-slate-300 text-slate-700 hover:bg-slate-100"
                  onClick={() => setIsLockModalOpen(true)}
                  leftIcon={<Lock className="w-3.5 h-3.5" />}
                >
                  Lock Session
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Feedback Alert */}
        {feedbackMsg && (
          <div
            className={`p-3.5 rounded-2xl text-xs flex items-center gap-2.5 font-semibold ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
        )}

        {/* Live Counters */}
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" />
            <span>Eligible Roster: {rosterRecords.length}</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span>Present: {presentCount}</span>
          </div>
          <div className="flex items-center gap-1.5 text-rose-700">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
            <span>Absent: {absentCount}</span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-700">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            <span>Late: {lateCount}</span>
          </div>
          <div className="flex items-center gap-1.5 text-blue-700">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
            <span>On Leave: {onLeaveCount}</span>
          </div>
        </div>
      </div>

      {/* Roster Search Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search faculty by name, employee code, or department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-xs"
          />
        </div>
        <span className="text-xs text-slate-500 font-semibold">
          Showing {filteredRoster.length} of {rosterRecords.length} faculty
        </span>
      </div>

      {/* Faculty Attendance Register Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50/80 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200 tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Faculty Member</th>
                <th className="py-3.5 px-4">Department & Designation</th>
                <th className="py-3.5 px-4 text-center">Attendance Status</th>
                <th className="py-3.5 px-4 text-center">Ingress / Times</th>
                <th className="py-3.5 px-4">Administrative Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredRoster.map((rec) => {
                const statuses: { id: TeacherAttendanceStatus; label: string; bg: string; activeBg: string }[] = [
                  { id: 'present', label: 'P', bg: 'hover:bg-emerald-50 text-slate-600', activeBg: 'bg-emerald-600 text-white font-bold shadow-xs' },
                  { id: 'absent', label: 'A', bg: 'hover:bg-rose-50 text-slate-600', activeBg: 'bg-rose-600 text-white font-bold shadow-xs' },
                  { id: 'late', label: 'L', bg: 'hover:bg-amber-50 text-slate-600', activeBg: 'bg-amber-600 text-white font-bold shadow-xs' },
                  { id: 'half_day', label: 'HD', bg: 'hover:bg-purple-50 text-slate-600', activeBg: 'bg-purple-600 text-white font-bold shadow-xs' },
                  { id: 'excused', label: 'EX', bg: 'hover:bg-indigo-50 text-slate-600', activeBg: 'bg-indigo-600 text-white font-bold shadow-xs' },
                  { id: 'on_leave', label: 'LVE', bg: 'hover:bg-blue-50 text-slate-600', activeBg: 'bg-blue-600 text-white font-bold shadow-xs' },
                ];

                return (
                  <tr
                    key={rec.teacherId}
                    className={`hover:bg-slate-50/70 transition-colors ${
                      rec.status === 'absent' ? 'bg-rose-50/30' : rec.status === 'on_leave' ? 'bg-blue-50/30' : ''
                    }`}
                  >
                    {/* Faculty Profile */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={rec.teacherAvatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                          alt={rec.teacherName}
                          className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-2xs"
                        />
                        <div>
                          <p className="font-bold text-slate-900 leading-tight">{rec.teacherName}</p>
                          <p className="text-[10px] font-mono text-slate-400 mt-0.5">{rec.employeeId}</p>
                        </div>
                      </div>
                    </td>

                    {/* Department & Role */}
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800 leading-tight">{rec.departmentName}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{rec.designationName}</p>
                    </td>

                    {/* Status Toggles */}
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1 border border-slate-200/80">
                        {statuses.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            disabled={isLocked}
                            onClick={() => handleStatusChange(rec.teacherId, st.id)}
                            className={`w-7 h-7 rounded-lg text-xs transition-all flex items-center justify-center ${
                              rec.status === st.id ? st.activeBg : st.bg
                            } ${isLocked ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
                            title={st.id.toUpperCase()}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>
                    </td>

                    {/* Check In / Out */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <input
                          type="time"
                          disabled={isLocked}
                          value={rec.checkInTime || ''}
                          onChange={(e) => handleRecordUpdate(rec.teacherId, 'checkInTime', e.target.value)}
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-mono text-slate-800 disabled:bg-slate-100"
                        />
                        <span className="text-slate-400 text-xs">-</span>
                        <input
                          type="time"
                          disabled={isLocked}
                          value={rec.checkOutTime || ''}
                          onChange={(e) => handleRecordUpdate(rec.teacherId, 'checkOutTime', e.target.value)}
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-mono text-slate-800 disabled:bg-slate-100"
                        />
                      </div>
                    </td>

                    {/* Notes & Confidential Flag */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          disabled={isLocked}
                          placeholder="e.g. Lab duty, transit delay..."
                          value={rec.notes || ''}
                          onChange={(e) => handleRecordUpdate(rec.teacherId, 'notes', e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-800 placeholder-slate-400 disabled:bg-slate-100"
                        />
                        <label className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            disabled={isLocked}
                            checked={rec.isConfidentialNote || false}
                            onChange={(e) =>
                              handleRecordUpdate(rec.teacherId, 'isConfidentialNote', e.target.checked)
                            }
                            className="rounded text-emerald-600 focus:ring-emerald-500"
                          />
                          HR Confidential
                        </label>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mark All Modal */}
      <Modal
        isOpen={isMarkAllModalOpen}
        onClose={() => setIsMarkAllModalOpen(false)}
        title="Confirm Mark All Present"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to mark all <strong>{rosterRecords.length}</strong> eligible faculty members as{' '}
            <strong>Present (08:00 Check-in)</strong> for {selectedDate}?
          </p>
          <p className="text-[11px] text-slate-500 italic">
            Faculty currently on approved leave will retain their "On Leave" designation.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsMarkAllModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleConfirmMarkAllPresent}>
              Yes, Mark All Present
            </Button>
          </div>
        </div>
      </Modal>

      {/* Lock Session Modal */}
      <Modal
        isOpen={isLockModalOpen}
        onClose={() => setIsLockModalOpen(false)}
        title="Lock Teacher Attendance Session"
      >
        <div className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900">
            <strong>Notice:</strong> Once locked, daily records cannot be modified without formal administrative override and audit justification.
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Official Closure Reason</label>
            <input
              type="text"
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsLockModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => handleSaveAttendance('lock')}>
              Confirm & Lock Session
            </Button>
          </div>
        </div>
      </Modal>

      {/* Unlock Session Modal */}
      <Modal
        isOpen={isUnlockModalOpen}
        onClose={() => setIsUnlockModalOpen(false)}
        title="Administrative Unlock Override"
      >
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-900">
            <strong>Security Notice:</strong> Unlocking an official attendance register generates an immutable audit entry. Please specify a verifiable administrative justification.
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Documented Justification <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Correcting retroactive ingress scan error for Science faculty after turnstile maintenance..."
              value={unlockReason}
              onChange={(e) => setUnlockReason(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsUnlockModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleUnlockOverride}>
              Execute Unlock Override
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

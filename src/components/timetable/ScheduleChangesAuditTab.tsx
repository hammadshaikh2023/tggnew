/**
 * The Great Garden School OS - Schedule Changes & Operational Overrides Tab (Phase 10D)
 * Comprehensive manager for:
 * 1. Date-Specific Operational Overrides (Cancellations, Room Relocations, Substitutions)
 * 2. Immutable Schedule Modifications Audit Trail (Historical reassignments, period moves, swaps)
 */

import React, { useState, useEffect } from 'react';
import {
  History,
  ArrowRightLeft,
  Building,
  Clock,
  UserCheck,
  Search,
  Filter,
  Calendar,
  AlertCircle,
  Plus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Bell,
  Trash2,
  MapPin,
  User,
  Sparkles,
} from 'lucide-react';
import {
  TeacherScheduleChangeRecord,
  TeacherScheduleChangeType,
  TimetableOperationalOverride,
  TimetableOperationalChangeType,
  Weekday,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import { timetableOverrideService } from '../../services/timetable/timetableOverrideService';
import { timetableService } from '../../services/timetable/timetableService';
import { teacherService } from '../../services/teachers/teacherService';
import { classSectionService } from '../../services/academic/classSectionService';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';

interface ScheduleChangesAuditTabProps {
  campusId: string;
  academicYearId: string;
  session: UserSession | null;
}

export const ScheduleChangesAuditTab: React.FC<ScheduleChangesAuditTabProps> = ({
  campusId,
  academicYearId,
  session,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'overrides' | 'audit_trail'>('overrides');

  // Overrides State
  const [overrides, setOverrides] = useState<TimetableOperationalOverride[]>([]);
  const [overrideSearch, setOverrideSearch] = useState<string>('');
  const [overrideTypeFilter, setOverrideTypeFilter] = useState<string>('all');
  const [overrideStatusFilter, setOverrideStatusFilter] = useState<string>('active');

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec_10a');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('prd_main_1');
  const [selectedChangeType, setSelectedChangeType] = useState<TimetableOperationalChangeType>('room_changed');
  const [replacementTeacherId, setReplacementTeacherId] = useState<string>('');
  const [replacementRoomId, setReplacementRoomId] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [publicNote, setPublicNote] = useState<string>('');
  const [notifyStakeholders, setNotifyStakeholders] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [formWarnings, setFormWarnings] = useState<string[]>([]);

  // Audit Trail State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const loadData = () => {
    const list = timetableOverrideService.getOverrides({
      campusId,
      academicYearId,
    });
    setOverrides(list);
  };

  useEffect(() => {
    loadData();
    const unsub = timetableOverrideService.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, [campusId, academicYearId]);

  // Available metadata for dropdowns
  const sections = classSectionService.getSections({ campusId });
  const teachers = teacherService.getAllTeachers(campusId);
  const rooms = timetableService.getRooms('org_the_great_garden', campusId);
  const periods = timetableService.getPeriods('org_the_great_garden', campusId, academicYearId)
    .filter((p) => p.status === 'active');

  // Handle Validation in Modal
  const handleValidateForm = () => {
    const dateObj = new Date(selectedDate + 'T12:00:00Z');
    const weekdayNames: Weekday[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayOfWeek: Weekday = weekdayNames[dateObj.getUTCDay()];

    const res = timetableOverrideService.validateReplacementAvailability({
      date: selectedDate,
      periodId: selectedPeriodId,
      campusId,
      dayOfWeek,
      replacementTeacherId: replacementTeacherId || undefined,
      replacementRoomId: replacementRoomId || undefined,
    });

    if (!res.valid) {
      setFormError(res.errors[0]);
    } else {
      setFormError(null);
    }
    setFormWarnings(res.warnings);
  };

  const handleCreateOverride = () => {
    if (!session) return;
    setFormError(null);

    const section = classSectionService.getSectionById(selectedSectionId);

    const res = timetableOverrideService.createOverride(
      {
        organizationId: 'org_the_great_garden',
        campusId,
        academicYearId,
        date: selectedDate,
        classId: section?.classId || 'cls_g10',
        sectionId: selectedSectionId,
        periodId: selectedPeriodId,
        changeType: selectedChangeType,
        replacementTeacherId: replacementTeacherId || undefined,
        replacementRoomId: replacementRoomId || undefined,
        reason: reason || 'Administrative operational adjustment',
        publicNote: publicNote || undefined,
        notifyStakeholders,
      },
      session
    );

    if (!res.success) {
      setFormError(res.error || 'Failed to create operational change.');
      return;
    }

    setIsCreateModalOpen(false);
    // Reset form
    setReason('');
    setPublicNote('');
    setReplacementRoomId('');
    setReplacementTeacherId('');
    setFormError(null);
    setFormWarnings([]);
  };

  const handleRevoke = (id: string) => {
    if (!session) return;
    const confirmRevoke = window.confirm('Are you sure you want to revoke this operational override? Canonical recurring schedule will be restored for this date.');
    if (confirmRevoke) {
      timetableOverrideService.revokeOverride(id, 'Revoked by school admin', session);
    }
  };

  // Filtered Overrides
  const filteredOverrides = overrides.filter((o) => {
    const matchesSearch =
      !overrideSearch ||
      o.className.toLowerCase().includes(overrideSearch.toLowerCase()) ||
      o.sectionName.toLowerCase().includes(overrideSearch.toLowerCase()) ||
      (o.originalSubjectName && o.originalSubjectName.toLowerCase().includes(overrideSearch.toLowerCase())) ||
      (o.reason && o.reason.toLowerCase().includes(overrideSearch.toLowerCase()));

    const matchesType = overrideTypeFilter === 'all' || o.changeType === overrideTypeFilter;
    const matchesStatus = overrideStatusFilter === 'all' || o.status === overrideStatusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  // Audit Trail changes
  const changes = teacherTimetableService.getScheduleChanges({ campusId });
  const filteredChanges = changes.filter((c) => {
    const matchesSearch =
      c.teacherName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.className.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.changedByName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || c.changeType === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-tab Switcher */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600" />
              <span>Timetable Changes & Operational Overrides</span>
            </h3>
            <Badge variant="emerald" size="sm">Phase 10D Active</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage date-specific cancellations, room relocations, and faculty substitutions without altering recurring master templates.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setActiveSubTab('overrides')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer',
                activeSubTab === 'overrides'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Date Overrides ({overrides.filter((o) => o.status === 'active').length})
            </button>
            <button
              onClick={() => setActiveSubTab('audit_trail')}
              className={cn(
                'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer',
                activeSubTab === 'audit_trail'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Master Audit Trail ({changes.length})
            </button>
          </div>

          {activeSubTab === 'overrides' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setFormError(null);
                setFormWarnings([]);
                setIsCreateModalOpen(true);
              }}
              className="text-xs gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Override</span>
            </Button>
          )}
        </div>
      </div>

      {/* SUB-TAB 1: OPERATIONAL OVERRIDES */}
      {activeSubTab === 'overrides' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={overrideSearch}
                onChange={(e) => setOverrideSearch(e.target.value)}
                placeholder="Search by class, section, subject, or reason..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600 focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={overrideTypeFilter}
                onChange={(e) => setOverrideTypeFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium"
              >
                <option value="all">All Change Types</option>
                <option value="cancelled">Cancelled</option>
                <option value="room_changed">Room Changed</option>
                <option value="substitute_assigned">Substitute Assigned</option>
                <option value="teacher_changed">Teacher Changed</option>
                <option value="period_changed">Period Changed</option>
              </select>

              <select
                value={overrideStatusFilter}
                onChange={(e) => setOverrideStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="revoked">Revoked</option>
              </select>
            </div>
          </div>

          {/* Overrides List */}
          <div className="space-y-3">
            {filteredOverrides.map((ovr) => {
              const isCancelled = ovr.changeType === 'cancelled';
              const isRoomChanged = ovr.changeType === 'room_changed';
              const isSub = ovr.changeType === 'substitute_assigned' || ovr.changeType === 'teacher_changed';
              const isRevoked = ovr.status === 'revoked';

              return (
                <div
                  key={ovr.id}
                  className={cn(
                    'bg-white rounded-2xl p-4 border transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4',
                    isRevoked
                      ? 'border-slate-200 opacity-60 bg-slate-50/50'
                      : isCancelled
                      ? 'border-rose-200 bg-rose-50/10'
                      : isRoomChanged
                      ? 'border-amber-200 bg-amber-50/10'
                      : 'border-purple-200 bg-purple-50/10'
                  )}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 font-bold',
                        isRevoked
                          ? 'bg-slate-200 text-slate-600'
                          : isCancelled
                          ? 'bg-rose-100 text-rose-700'
                          : isRoomChanged
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-purple-100 text-purple-800'
                      )}
                    >
                      <span className="text-[10px] uppercase font-semibold leading-none">{ovr.dayOfWeek.substring(0, 3)}</span>
                      <span className="text-xs font-bold leading-tight mt-0.5">{ovr.date.substring(5)}</span>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          {ovr.className} ({ovr.sectionName}) • {ovr.periodName}
                        </h4>
                        <Badge
                          variant={
                            isRevoked
                              ? 'slate'
                              : isCancelled
                              ? 'rose'
                              : isRoomChanged
                              ? 'amber'
                              : 'purple'
                          }
                          size="sm"
                        >
                          {ovr.changeType.replace('_', ' ')}
                        </Badge>
                        {isRevoked && (
                          <Badge variant="rose" size="sm">REVOKED</Badge>
                        )}
                      </div>

                      {/* Details */}
                      <p className="text-xs text-slate-700 font-medium mt-1">
                        {ovr.publicNote || ovr.reason}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1.5">
                        {ovr.originalSubjectName && (
                          <span>Subject: <strong>{ovr.originalSubjectName}</strong></span>
                        )}
                        {ovr.replacementRoomName && (
                          <span className="flex items-center gap-1 text-amber-800 font-medium">
                            <MapPin className="w-3.5 h-3.5" />
                            Relocated to: <strong>{ovr.replacementRoomName}</strong>
                            {ovr.originalRoomName && <span className="text-slate-400 font-normal ml-0.5">(was {ovr.originalRoomName})</span>}
                          </span>
                        )}
                        {ovr.replacementTeacherName && (
                          <span className="flex items-center gap-1 text-purple-800 font-medium">
                            <User className="w-3.5 h-3.5" />
                            Substitute: <strong>{ovr.replacementTeacherName}</strong>
                            {ovr.originalTeacherName && <span className="text-slate-400 font-normal ml-0.5">(for {ovr.originalTeacherName})</span>}
                          </span>
                        )}
                        <span>Created by: {ovr.createdByName}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    {!isRevoked && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRevoke(ovr.id)}
                        className="text-xs text-rose-600 hover:bg-rose-50 border-rose-200 gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Revoke</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredOverrides.length === 0 && (
              <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
                No operational timetable overrides found matching your criteria.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: MASTER AUDIT TRAIL */}
      {activeSubTab === 'audit_trail' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
            {filteredChanges.map((record) => (
              <div
                key={record.id}
                className="p-4 rounded-xl border border-slate-200 hover:border-slate-300 transition-all bg-slate-50/60 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Badge variant="purple" size="xs">
                      {record.changeType.replace('_', ' ')}
                    </Badge>
                    <span className="font-bold text-xs text-slate-900">
                      {record.className} {record.sectionName} • {record.subjectName}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 font-mono">
                    {new Date(record.timestamp).toLocaleString()}
                  </div>
                </div>

                {/* Before vs After Visualizer */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase text-slate-400 block tracking-wider">
                      Original Allocation
                    </span>
                    <div className="space-y-0.5 font-medium text-slate-700">
                      <div>
                        Faculty: <span className="font-bold text-slate-900">{record.previousState.teacherName || record.teacherName}</span>
                      </div>
                      {record.previousState.dayOfWeek && (
                        <div>Slot: <span className="font-bold text-slate-900">{record.previousState.dayOfWeek.toUpperCase()} • {record.previousState.periodName || 'Period'}</span></div>
                      )}
                      {record.previousState.roomName && (
                        <div>Room: <span className="font-bold text-slate-900">{record.previousState.roomName}</span></div>
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-800 block tracking-wider">
                      Updated Allocation
                    </span>
                    <div className="space-y-0.5 font-medium text-slate-700">
                      <div>
                        Faculty: <span className="font-black text-emerald-800">{record.newState.teacherName || record.teacherName}</span>
                      </div>
                      {record.newState.dayOfWeek && (
                        <div>Slot: <span className="font-bold text-emerald-800">{record.newState.dayOfWeek.toUpperCase()} • {record.newState.periodName || 'Period'}</span></div>
                      )}
                      {record.newState.roomName && (
                        <div>Room: <span className="font-bold text-emerald-800">{record.newState.roomName}</span></div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div>
                    <span className="font-bold text-slate-700">Reason:</span> <span className="italic text-slate-800">{record.reason || 'None specified'}</span>
                  </div>
                  <div>
                    Modified by: <span className="font-bold text-slate-700">{record.changedByName}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE OPERATIONAL OVERRIDE MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Create Operational Override</h3>
                  <p className="text-[11px] text-slate-500">Schedule a date-specific change without modifying recurring templates.</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {formWarnings.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
                {formWarnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3.5 text-xs">
              {/* Target Date */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Effective Date *</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    handleValidateForm();
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>

              {/* Class Section & Period */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Class Section *</label>
                  <select
                    value={selectedSectionId}
                    onChange={(e) => {
                      setSelectedSectionId(e.target.value);
                      handleValidateForm();
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  >
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.className} – {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Period *</label>
                  <select
                    value={selectedPeriodId}
                    onChange={(e) => {
                      setSelectedPeriodId(e.target.value);
                      handleValidateForm();
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  >
                    {periods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.startTime} - {p.endTime})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Change Type */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Change Type *</label>
                <select
                  value={selectedChangeType}
                  onChange={(e) => {
                    setSelectedChangeType(e.target.value as TimetableOperationalChangeType);
                    handleValidateForm();
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  <option value="room_changed">Room Relocation (Temporary Classroom Move)</option>
                  <option value="cancelled">Session Cancellation (Class Suspended)</option>
                  <option value="substitute_assigned">Substitute Faculty Assignment</option>
                  <option value="teacher_changed">Teacher Reassignment (This Date)</option>
                  <option value="period_changed">Time Period Adjustment</option>
                </select>
              </div>

              {/* Replacement Room if room_changed */}
              {(selectedChangeType === 'room_changed' || selectedChangeType === 'special_schedule') && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Replacement Room / Venue</label>
                  <select
                    value={replacementRoomId}
                    onChange={(e) => {
                      setReplacementRoomId(e.target.value);
                      handleValidateForm();
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  >
                    <option value="">Select replacement room...</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} (Cap: {r.capacity})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Replacement Teacher if substitute or teacher_changed */}
              {(selectedChangeType === 'substitute_assigned' || selectedChangeType === 'teacher_changed') && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Substitute / Replacement Faculty</label>
                  <select
                    value={replacementTeacherId}
                    onChange={(e) => {
                      setReplacementTeacherId(e.target.value);
                      handleValidateForm();
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                  >
                    <option value="">Select faculty member...</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.departmentName || 'Faculty'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Reason */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Administrative Reason</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Campus maintenance, guest lecture, staff medical leave..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>

              {/* Public Note for Students & Parents */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Public Note (Visible to Students & Parents)</label>
                <textarea
                  value={publicNote}
                  onChange={(e) => setPublicNote(e.target.value)}
                  rows={2}
                  placeholder="Friendly student/parent-facing notice text..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>

              {/* Stakeholder Notification Checkbox */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={notifyStakeholders}
                  onChange={(e) => setNotifyStakeholders(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-slate-700 font-medium">
                  Dispatch instant portal notice to enrolled students & parents
                </span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleCreateOverride}
                className="text-xs"
              >
                Save Operational Change
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

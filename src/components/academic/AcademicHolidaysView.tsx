import React, { useState, useMemo, useEffect } from 'react';
import {
  Coffee,
  Plus,
  Search,
  Calendar,
  Building2,
  Users,
  Briefcase,
  GraduationCap,
  Edit2,
  Trash2,
  AlertTriangle,
  X,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { HolidayModel, HolidayType, CreateHolidayPayload } from '../../types/academic';
import { UserSession } from '../../types/auth';
import { academicCalendarService } from '../../services/academic/academicCalendarService';
import { academicYearService } from '../../services/academic/academicYearService';
import { SEED_CAMPUSES } from '../../db/seeds';
import { useToast } from '../ui/Toast';

interface AcademicHolidaysViewProps {
  session: UserSession;
  selectedAcademicYearId?: string;
}

export const AcademicHolidaysView: React.FC<AcademicHolidaysViewProps> = ({
  session,
  selectedAcademicYearId,
}) => {
  const academicYears = useMemo(
    () => academicYearService.getAcademicYears(session.organizationId),
    [session.organizationId]
  );

  const [activeYearId, setActiveYearId] = useState<string>(() => {
    if (selectedAcademicYearId) return selectedAcademicYearId;
    const active = academicYears.find((y) => y.status === 'active');
    return active ? active.id : academicYears[0]?.id || '';
  });

  const [campusFilter, setCampusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [holidays, setHolidays] = useState<HolidayModel[]>(() => {
    return academicCalendarService.getHolidays(session.organizationId, {
      academicYearId: activeYearId,
    });
  });

  const { toast } = useToast();

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<HolidayModel | null>(null);
  const [confirmDeleteHoliday, setConfirmDeleteHoliday] = useState<HolidayModel | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateHolidayPayload>({
    academicYearId: activeYearId,
    name: '',
    type: 'public_holiday',
    startDate: '',
    endDate: '',
    description: '',
    campusScope: 'all',
    campusId: undefined,
    affectsStaff: true,
    affectsStudents: true,
  });

  useEffect(() => {
    if (selectedAcademicYearId && selectedAcademicYearId !== activeYearId) {
      setActiveYearId(selectedAcademicYearId);
    }
  }, [selectedAcademicYearId]);

  const refreshList = (ayId = activeYearId) => {
    const list = academicCalendarService.getHolidays(session.organizationId, {
      academicYearId: ayId,
      campusId: campusFilter !== 'all' ? campusFilter : undefined,
      search: searchQuery,
    });
    setHolidays(list);
  };

  useEffect(() => {
    refreshList(activeYearId);
  }, [activeYearId, campusFilter, searchQuery, session.organizationId]);

  const handleYearChange = (newYearId: string) => {
    setActiveYearId(newYearId);
    refreshList(newYearId);
  };

  const handleOpenCreate = () => {
    setEditingHoliday(null);
    setFormData({
      academicYearId: activeYearId,
      name: '',
      type: 'public_holiday',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      description: '',
      campusScope: 'all',
      campusId: undefined,
      affectsStaff: true,
      affectsStudents: true,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (h: HolidayModel) => {
    setEditingHoliday(h);
    setFormData({
      academicYearId: h.academicYearId,
      name: h.name,
      type: h.type,
      startDate: h.startDate,
      endDate: h.endDate,
      description: h.description || '',
      campusScope: h.campusScope,
      campusId: h.campusId,
      affectsStaff: h.affectsStaff,
      affectsStudents: h.affectsStudents,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (editingHoliday) {
      const res = academicCalendarService.updateHoliday(
        session.organizationId,
        editingHoliday.id,
        formData,
        session
      );
      if (!res.success) {
        setFormError(res.error || 'Failed to update holiday.');
        return;
      }
    } else {
      const res = academicCalendarService.createHoliday(
        session.organizationId,
        { ...formData, academicYearId: activeYearId },
        session
      );
      if (!res.success) {
        setFormError(res.error || 'Failed to create holiday.');
        return;
      }
    }

    setIsModalOpen(false);
    toast.success(
      editingHoliday ? 'Holiday Updated' : 'Holiday Created',
      `"${formData.name}" saved.`
    );
    refreshList();
  };

  const handleDelete = (h: HolidayModel) => {
    setConfirmDeleteHoliday(h);
  };

  const handleConfirmDeleteHoliday = () => {
    if (!confirmDeleteHoliday) return;
    const res = academicCalendarService.deleteHoliday(session.organizationId, confirmDeleteHoliday.id, session);
    if (!res.success) {
      toast.error('Delete Failed', res.error || 'Failed to delete holiday.');
    } else {
      toast.success('Holiday Deleted', `"${confirmDeleteHoliday.name}" removed.`);
      refreshList();
    }
    setConfirmDeleteHoliday(null);
  };

  const getHolidayTypeLabel = (type: HolidayType) => {
    switch (type) {
      case 'public_holiday':
        return 'Public / National Holiday';
      case 'religious_holiday':
        return 'Religious Observance';
      case 'term_break':
        return 'Term Recess';
      case 'seasonal_break':
        return 'Seasonal Break';
      case 'school_declared':
        return 'School Declared Holiday';
      case 'emergency_closure':
        return 'Emergency Closure';
      default:
        return 'Holiday';
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Ribbon */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Year Selector */}
          <select
            value={activeYearId}
            onChange={(e) => handleYearChange(e.target.value)}
            className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            {academicYears.map((ay) => (
              <option key={ay.id} value={ay.id}>
                {ay.name} ({ay.code})
              </option>
            ))}
          </select>

          {/* Campus Filter */}
          <select
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Campuses</option>
            {SEED_CAMPUSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortName}
              </option>
            ))}
          </select>

          {/* Search */}
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search holiday name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition shadow-xs flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Holiday Break
        </button>
      </div>

      {/* Holidays Grid / List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {holidays.length === 0 ? (
          <div className="col-span-2 bg-white p-12 text-center rounded-xl border border-slate-200">
            <Coffee className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800">No Holidays Configured</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Configure institution holidays, religious leaves, and term breaks for the academic calendar.
            </p>
            <button
              onClick={handleOpenCreate}
              className="mt-4 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
            >
              Add First Holiday
            </button>
          </div>
        ) : (
          holidays.map((h) => (
            <div
              key={h.id}
              className="bg-white p-5 rounded-xl border border-slate-200 hover:border-orange-300 hover:shadow-md transition space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-slate-900">{h.name}</h4>
                    <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-800 text-[11px] font-semibold border border-orange-200">
                      {getHolidayTypeLabel(h.type)}
                    </span>
                  </div>
                  {h.description && (
                    <p className="text-xs text-slate-500 line-clamp-1">{h.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(h)}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(h)}
                    className="p-1 rounded text-red-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600 pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-orange-500" />
                  <span>
                    {h.startDate}
                    {h.endDate !== h.startDate ? ` \u2192 ${h.endDate}` : ''}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-slate-500">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>{h.campusScope === 'all' ? 'All Campuses' : 'Campus Specific'}</span>
                </div>
              </div>

              {/* Applicability Badges */}
              <div className="flex items-center gap-2 text-[11px]">
                {h.affectsStudents && (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <GraduationCap className="w-3 h-3" /> Students Off
                  </span>
                )}
                {h.affectsStaff && (
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Staff Off
                  </span>
                )}
                {!h.affectsStaff && (
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    Staff Working / In-Service
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* CREATE / EDIT HOLIDAY MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center">
                  <Coffee className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {editingHoliday ? 'Edit Holiday' : 'Add Holiday / Break'}
                  </h3>
                  <p className="text-xs text-slate-500">Configure institutional holiday dates.</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Holiday Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Thanksgiving & Fall Break"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Holiday Classification</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as HolidayType })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                >
                  <option value="public_holiday">Public / National Holiday</option>
                  <option value="religious_holiday">Religious Holiday</option>
                  <option value="term_break">Term Break / Recess</option>
                  <option value="seasonal_break">Seasonal Break (Summer/Winter)</option>
                  <option value="school_declared">School Declared Holiday</option>
                  <option value="emergency_closure">Emergency Closure</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-700">Applicability</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.affectsStudents}
                      onChange={(e) => setFormData({ ...formData, affectsStudents: e.target.checked })}
                      className="rounded text-orange-600 focus:ring-orange-500"
                    />
                    Applies to Students
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.affectsStaff}
                      onChange={(e) => setFormData({ ...formData, affectsStaff: e.target.checked })}
                      className="rounded text-orange-600 focus:ring-orange-500"
                    />
                    Applies to Staff
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional background or community greetings..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition shadow-xs"
                >
                  {editingHoliday ? 'Save Changes' : 'Create Holiday'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-APP DELETE HOLIDAY CONFIRMATION MODAL */}
      {confirmDeleteHoliday && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">Delete Holiday</h3>
                <p className="text-xs text-slate-600">
                  Remove <strong className="text-slate-900">&quot;{confirmDeleteHoliday.name}&quot;</strong> from the holiday calendar?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmDeleteHoliday(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteHoliday}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

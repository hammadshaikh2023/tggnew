import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Lock,
  Archive,
  Clock,
  Building2,
  ChevronRight,
  Edit2,
  Trash2,
  AlertTriangle,
  Layers,
  Sparkles,
  Check,
  X,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  Info,
  CalendarCheck,
  CheckSquare,
} from 'lucide-react';
import { AcademicYearModel, AcademicYearStatus, CreateAcademicYearPayload } from '../../types/academic';
import { UserSession } from '../../types/auth';
import { academicYearService } from '../../services/academic/academicYearService';
import { academicCalendarService } from '../../services/academic/academicCalendarService';
import { SEED_CAMPUSES } from '../../db/seeds';
import { useToast } from '../ui/Toast';

interface AcademicYearsViewProps {
  session: UserSession;
  onNavigateToTerms?: (academicYearId: string) => void;
  onNavigateToCalendar?: (academicYearId: string) => void;
}

export const AcademicYearsView: React.FC<AcademicYearsViewProps> = ({
  session,
  onNavigateToTerms,
  onNavigateToCalendar,
}) => {
  const [academicYears, setAcademicYears] = useState<AcademicYearModel[]>(() =>
    academicYearService.getAcademicYears(session.organizationId)
  );
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [campusFilter, setCampusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const { toast } = useToast();

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYearModel | null>(null);
  const [detailYear, setDetailYear] = useState<AcademicYearModel | null>(null);
  const [activateConflictModal, setActivateConflictModal] = useState<{
    targetYear: AcademicYearModel;
    conflictingYearName: string;
  } | null>(null);
  const [confirmYearAction, setConfirmYearAction] = useState<{
    year: AcademicYearModel;
    action: 'closed' | 'archived' | 'delete';
  } | null>(null);

  // Form State
  const [formData, setFormData] = useState<CreateAcademicYearPayload>({
    name: '',
    code: '',
    startDate: '',
    endDate: '',
    description: '',
    campusScope: 'all',
    campusIds: [],
  });
  const [formError, setFormError] = useState<string | null>(null);

  const refreshList = () => {
    const data = academicYearService.getAcademicYears(session.organizationId, {
      campusId: campusFilter !== 'all' ? campusFilter : undefined,
      status: statusFilter !== 'all' ? (statusFilter as AcademicYearStatus) : undefined,
      search: searchQuery,
    });
    setAcademicYears(data);
    if (detailYear) {
      const refreshedDetail = academicYearService.getAcademicYearById(session.organizationId, detailYear.id);
      setDetailYear(refreshedDetail);
    }
  };

  const filteredYears = useMemo(() => {
    return academicYears.filter((ay) => {
      if (statusFilter !== 'all' && ay.status !== statusFilter) return false;
      if (campusFilter !== 'all') {
        if (ay.campusScope !== 'all' && (!ay.campusIds || !ay.campusIds.includes(campusFilter))) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          ay.name.toLowerCase().includes(q) ||
          ay.code.toLowerCase().includes(q) ||
          (ay.description && ay.description.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [academicYears, statusFilter, campusFilter, searchQuery]);

  const activeYear = useMemo(() => {
    return academicYears.find((ay) => ay.status === 'active');
  }, [academicYears]);

  const handleOpenCreateModal = () => {
    setEditingYear(null);
    setFormData({
      name: '',
      code: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 330 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      description: '',
      campusScope: 'all',
      campusIds: [],
    });
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (ay: AcademicYearModel) => {
    setEditingYear(ay);
    setFormData({
      name: ay.name,
      code: ay.code,
      startDate: ay.startDate,
      endDate: ay.endDate,
      description: ay.description || '',
      campusScope: ay.campusScope,
      campusIds: ay.campusIds || [],
    });
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const handleSaveAcademicYear = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (editingYear) {
      const res = academicYearService.updateAcademicYear(
        session.organizationId,
        editingYear.id,
        formData,
        session
      );
      if (!res.success) {
        setFormError(res.error || 'Failed to update academic year.');
        return;
      }
    } else {
      const res = academicYearService.createAcademicYear(
        session.organizationId,
        formData,
        session
      );
      if (!res.success) {
        setFormError(res.error || 'Failed to create academic year.');
        return;
      }
    }

    setIsCreateModalOpen(false);
    toast.success(
      editingYear ? 'Academic Year Updated' : 'Academic Year Created',
      `Saved "${formData.name}" (${formData.code}).`
    );
    refreshList();
  };

  const handleActivate = (ay: AcademicYearModel, force = false) => {
    const res = academicYearService.changeStatus(
      session.organizationId,
      ay.id,
      'active',
      session,
      force
    );

    if (!res.success) {
      if (res.activeConflict) {
        setActivateConflictModal({
          targetYear: ay,
          conflictingYearName: res.activeConflict.conflictingYearName,
        });
      } else {
        toast.error('Activation Failed', res.error || 'Could not activate academic year.');
      }
      return;
    }

    setActivateConflictModal(null);
    toast.success('Academic Session Activated', `"${ay.name}" is now the active academic year.`);
    refreshList();
  };

  const handleStatusChange = (ay: AcademicYearModel, newStatus: AcademicYearStatus) => {
    if (newStatus === 'active') {
      handleActivate(ay);
      return;
    }

    if (newStatus === 'closed' || newStatus === 'archived') {
      setConfirmYearAction({ year: ay, action: newStatus });
      return;
    }

    const res = academicYearService.changeStatus(session.organizationId, ay.id, newStatus, session);
    if (!res.success) {
      toast.error('Status Update Failed', res.error || 'Failed to change status.');
    } else {
      toast.success('Status Updated', `"${ay.name}" updated to ${newStatus}.`);
      refreshList();
    }
  };

  const handleDelete = (ay: AcademicYearModel) => {
    setConfirmYearAction({ year: ay, action: 'delete' });
  };

  const handleExecuteConfirmedYearAction = () => {
    if (!confirmYearAction) return;
    const { year, action } = confirmYearAction;
    if (action === 'delete') {
      const res = academicYearService.deleteAcademicYear(session.organizationId, year.id, session);
      if (!res.success) {
        toast.error('Delete Failed', res.error || 'Failed to delete academic year.');
      } else {
        toast.success('Academic Year Deleted', `"${year.name}" has been removed.`);
        refreshList();
      }
    } else {
      const res = academicYearService.changeStatus(session.organizationId, year.id, action, session);
      if (!res.success) {
        toast.error('Status Update Failed', res.error || 'Failed to change status.');
      } else {
        toast.success(
          action === 'closed' ? 'Session Closed' : 'Session Archived',
          `"${year.name}" has been marked as ${action}.`
        );
        refreshList();
      }
    }
    setConfirmYearAction(null);
  };

  const getStatusBadge = (status: AcademicYearStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Active Session
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3" />
            Scheduled
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            Drafting
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Lock className="w-3 h-3 text-slate-500" />
            Closed / Locked
          </span>
        );
      case 'archived':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-600 border border-zinc-200">
            <Archive className="w-3 h-3" />
            Archived
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Active Session Summary */}
      {activeYear ? (
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-950 text-white rounded-2xl p-6 shadow-md border border-emerald-700/50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-medium tracking-wide uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Current Operational Academic Session
              </div>
              <h2 className="text-2xl font-bold tracking-tight">{activeYear.name}</h2>
              <p className="text-emerald-100/90 text-sm max-w-2xl">
                {activeYear.description || 'Primary active academic year governing term schedules, attendance roll calls, and grading periods.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="bg-white/10 backdrop-blur-xs rounded-xl px-4 py-2 text-center border border-white/10">
                <div className="text-xs text-emerald-200 font-medium">Date Range</div>
                <div className="text-sm font-semibold">
                  {activeYear.startDate} &rarr; {activeYear.endDate}
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-xs rounded-xl px-4 py-2 text-center border border-white/10">
                <div className="text-xs text-emerald-200 font-medium">Terms / Periods</div>
                <div className="text-sm font-semibold">{activeYear.termsCount || 0} Configured</div>
              </div>

              <button
                onClick={() => setDetailYear(activeYear)}
                className="px-4 py-2 rounded-xl bg-white text-emerald-900 font-semibold text-sm hover:bg-emerald-50 transition shadow-sm flex items-center gap-1.5"
              >
                View Checklist
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-semibold text-sm">No Active Academic Year Configured</div>
              <div className="text-xs text-amber-700">Please activate an academic year so classes and timetables can operate.</div>
            </div>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition"
          >
            Create Year
          </button>
        </div>
      )}

      {/* Control Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search session or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="scheduled">Scheduled</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed / Locked</option>
            <option value="archived">Archived</option>
          </select>

          {/* Campus Filter */}
          <select
            value={campusFilter}
            onChange={(e) => setCampusFilter(e.target.value)}
            className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Campus Scopes</option>
            {SEED_CAMPUSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortName}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="w-full md:w-auto px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition shadow-xs flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Academic Year
        </button>
      </div>

      {/* Academic Years List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredYears.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800">No Academic Years Found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              No academic years match the current filters. Create a new academic session to get started.
            </p>
            <button
              onClick={handleOpenCreateModal}
              className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Add Academic Year
            </button>
          </div>
        ) : (
          filteredYears.map((ay) => {
            const isClosed = ay.status === 'closed';
            const isActive = ay.status === 'active';

            return (
              <div
                key={ay.id}
                className={`bg-white rounded-xl border transition-all hover:shadow-md p-5 ${
                  isActive
                    ? 'border-emerald-500/80 ring-1 ring-emerald-500/30'
                    : isClosed
                    ? 'border-slate-200 bg-slate-50/50'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left info */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-lg font-bold text-slate-900">{ay.name}</h3>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-semibold border border-slate-200">
                        {ay.code}
                      </span>
                      {getStatusBadge(ay.status)}
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-1 max-w-xl">
                      {ay.description || 'Academic session timeframe and governance.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-medium">Duration:</span> {ay.startDate} &rarr; {ay.endDate}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-medium">Terms:</span> {ay.termsCount || 0} Periods
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-medium">Campus Scope:</span>{' '}
                        {ay.campusScope === 'all' ? 'All Campuses (Enterprise)' : `${ay.campusIds?.length || 0} Campuses`}
                      </div>

                      {ay.isLocked && (
                        <div className="flex items-center gap-1 text-slate-500">
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="italic">Historical Lock Active</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Right */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    <button
                      onClick={() => setDetailYear(ay)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition flex items-center gap-1"
                    >
                      <Info className="w-3.5 h-3.5" />
                      Checklist & Details
                    </button>

                    {onNavigateToTerms && (
                      <button
                        onClick={() => onNavigateToTerms(ay.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition flex items-center gap-1"
                      >
                        <Layers className="w-3.5 h-3.5 text-emerald-600" />
                        Manage Terms ({ay.termsCount || 0})
                      </button>
                    )}

                    {onNavigateToCalendar && (
                      <button
                        onClick={() => onNavigateToCalendar(ay.id)}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-semibold transition flex items-center gap-1"
                      >
                        <CalendarCheck className="w-3.5 h-3.5 text-blue-600" />
                        Calendar
                      </button>
                    )}

                    {/* Status Transitions */}
                    {!isActive && ay.status !== 'archived' && (
                      <button
                        onClick={() => handleActivate(ay)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Activate
                      </button>
                    )}

                    {isActive && (
                      <button
                        onClick={() => handleStatusChange(ay, 'closed')}
                        className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold transition flex items-center gap-1"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Close Session
                      </button>
                    )}

                    {ay.status === 'closed' && (
                      <button
                        onClick={() => handleStatusChange(ay, 'archived')}
                        className="px-3 py-1.5 rounded-lg bg-zinc-200 hover:bg-zinc-300 text-zinc-700 text-xs font-semibold transition flex items-center gap-1"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Archive
                      </button>
                    )}

                    {/* Edit */}
                    {!isClosed && (
                      <button
                        onClick={() => handleOpenEditModal(ay)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                        title="Edit Academic Year"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}

                    {/* Delete for draft */}
                    {ay.status === 'draft' && (
                      <button
                        onClick={() => handleDelete(ay)}
                        className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition"
                        title="Delete Academic Year"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {editingYear ? 'Edit Academic Year' : 'Create New Academic Year'}
                  </h3>
                  <p className="text-xs text-slate-500">Define academic session dates and campus scoping.</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAcademicYear} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Year Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026–2027"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026-27"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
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
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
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
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Campus Scope <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs ${
                    formData.campusScope === 'all' ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold' : 'border-slate-200'
                  }`}>
                    <input
                      type="radio"
                      name="campusScope"
                      checked={formData.campusScope === 'all'}
                      onChange={() => setFormData({ ...formData, campusScope: 'all', campusIds: [] })}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    All Campuses (Entire Org)
                  </label>

                  <label className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs ${
                    formData.campusScope === 'specific' ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold' : 'border-slate-200'
                  }`}>
                    <input
                      type="radio"
                      name="campusScope"
                      checked={formData.campusScope === 'specific'}
                      onChange={() => setFormData({ ...formData, campusScope: 'specific' })}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    Specific Campuses
                  </label>
                </div>
              </div>

              {formData.campusScope === 'specific' && (
                <div className="space-y-1.5 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <label className="block text-xs font-semibold text-slate-700">Select Applicable Campuses</label>
                  <div className="space-y-1">
                    {SEED_CAMPUSES.map((campus) => (
                      <label key={campus.id} className="flex items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={formData.campusIds?.includes(campus.id)}
                          onChange={(e) => {
                            const prev = formData.campusIds || [];
                            const next = e.target.checked
                              ? [...prev, campus.id]
                              : prev.filter((id) => id !== campus.id);
                            setFormData({ ...formData, campusIds: next });
                          }}
                          className="rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        {campus.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description & Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional operational remarks or session theme..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition shadow-xs"
                >
                  {editingYear ? 'Save Changes' : 'Create Academic Year'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACTIVATION CONFLICT WARNING MODAL */}
      {activateConflictModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold text-slate-900">Switch Active Academic Session</h3>
              <p className="text-xs text-slate-600">
                Academic Year <strong className="text-slate-900">"{activateConflictModal.conflictingYearName}"</strong> is currently active.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div className="font-semibold flex items-center gap-1.5 text-amber-800">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700" />
                Impact of activating "{activateConflictModal.targetYear.name}":
              </div>
              <ul className="list-disc list-inside space-y-1 text-amber-800/90 pl-1">
                <li>"{activateConflictModal.conflictingYearName}" will be automatically marked as <strong>Closed</strong>.</li>
                <li>Historical records for the previous year will be locked against deletion.</li>
                <li>"{activateConflictModal.targetYear.name}" will become the live active year for roll calls and schedules.</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setActivateConflictModal(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleActivate(activateConflictModal.targetYear, true)}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition shadow-xs"
              >
                Confirm & Activate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL / CHECKLIST MODAL */}
      {detailYear && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg text-slate-900">{detailYear.name}</h3>
                    {getStatusBadge(detailYear.status)}
                  </div>
                  <p className="text-xs text-slate-500 font-mono">Code: {detailYear.code} • {detailYear.startDate} to {detailYear.endDate}</p>
                </div>
              </div>
              <button
                onClick={() => setDetailYear(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Checklist header */}
              {(() => {
                const checklist = academicYearService.getAcademicYearChecklist(session.organizationId, detailYear.id);
                return (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Phase 7A Setup Checklist
                        </span>
                        <span className="text-xs font-bold text-emerald-700">
                          {checklist.progressPercent}% Phase 7A Complete
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full transition-all duration-500 rounded-full"
                          style={{ width: `${checklist.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {checklist.steps.map((step) => {
                        const isDone = step.status === 'completed';
                        const isFuture = step.status === 'future_phase';

                        return (
                          <div
                            key={step.id}
                            className={`p-3.5 rounded-xl border flex items-center justify-between ${
                              isDone
                                ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                                : isFuture
                                ? 'bg-slate-50/70 border-slate-200 text-slate-500'
                                : 'bg-amber-50/60 border-amber-200 text-amber-950'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                  isDone
                                    ? 'bg-emerald-600 text-white'
                                    : isFuture
                                    ? 'bg-slate-200 text-slate-500'
                                    : 'bg-amber-500 text-white'
                                }`}
                              >
                                {isDone ? <Check className="w-4 h-4" /> : isFuture ? '—' : '!'}
                              </div>

                              <div>
                                <div className="text-sm font-semibold text-slate-800">{step.title}</div>
                                <div className="text-xs text-slate-500">{step.description}</div>
                              </div>
                            </div>

                            <div>
                              {isDone ? (
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                                  Configured
                                </span>
                              ) : isFuture ? (
                                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-200 text-slate-600">
                                  {step.phaseLabel || 'Upcoming'}
                                </span>
                              ) : (
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                                  Pending
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Terms for this Year */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    Terms & Semesters in {detailYear.name}
                  </h4>
                  {onNavigateToTerms && (
                    <button
                      onClick={() => {
                        setDetailYear(null);
                        onNavigateToTerms(detailYear.id);
                      }}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 flex items-center gap-1"
                    >
                      Open Full Terms Manager
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {detailYear.terms && detailYear.terms.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {detailYear.terms.map((t) => (
                      <div key={t.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                          <span>{t.sequence}. {t.name}</span>
                          <span className="font-mono text-slate-500">{t.code}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {t.startDate} &rarr; {t.endDate}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-lg text-center border border-dashed border-slate-200">
                    No terms configured yet. Click "Manage Terms" to set up trimesters or semesters.
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                onClick={() => setDetailYear(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IN-APP CLOSE / ARCHIVE / DELETE CONFIRMATION MODAL */}
      {confirmYearAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  confirmYearAction.action === 'delete'
                    ? 'bg-red-100 text-red-600'
                    : 'bg-amber-100 text-amber-600'
                }`}
              >
                {confirmYearAction.action === 'delete' ? (
                  <Trash2 className="w-5 h-5" />
                ) : confirmYearAction.action === 'closed' ? (
                  <Lock className="w-5 h-5" />
                ) : (
                  <Archive className="w-5 h-5" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {confirmYearAction.action === 'delete'
                    ? 'Delete Academic Year'
                    : confirmYearAction.action === 'closed'
                    ? 'Close Academic Session'
                    : 'Archive Academic Year'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {confirmYearAction.action === 'delete'
                    ? `Permanently delete academic year "${confirmYearAction.year.name}"? This action cannot be undone.`
                    : confirmYearAction.action === 'closed'
                    ? `Close "${confirmYearAction.year.name}"? Historical terms, enrollments and calendar events will be locked against casual deletion.`
                    : `Archive academic year "${confirmYearAction.year.name}"? It will be hidden from active operational pickers.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmYearAction(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteConfirmedYearAction}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg transition shadow-xs ${
                  confirmYearAction.action === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-slate-800 hover:bg-slate-900'
                }`}
              >
                {confirmYearAction.action === 'delete'
                  ? 'Confirm Delete'
                  : confirmYearAction.action === 'closed'
                  ? 'Confirm Close'
                  : 'Confirm Archive'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

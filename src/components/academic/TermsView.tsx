import React, { useState, useMemo, useEffect } from 'react';
import {
  Layers,
  Plus,
  Calendar,
  Clock,
  ArrowUp,
  ArrowDown,
  Edit2,
  Trash2,
  CheckCircle2,
  Lock,
  Archive,
  AlertTriangle,
  FileCheck,
  ChevronRight,
  X,
  Info,
  Building2,
} from 'lucide-react';
import {
  AcademicTermModel,
  AcademicYearModel,
  AcademicPeriodType,
  TermStatus,
  CreateTermPayload,
  UpdateTermPayload,
} from '../../types/academic';
import { UserSession } from '../../types/auth';
import { academicYearService } from '../../services/academic/academicYearService';
import { useToast } from '../ui/Toast';

interface TermsViewProps {
  session: UserSession;
  selectedAcademicYearId?: string;
  onSelectAcademicYear?: (ayId: string) => void;
}

export const TermsView: React.FC<TermsViewProps> = ({
  session,
  selectedAcademicYearId,
  onSelectAcademicYear,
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

  const currentYear = useMemo(() => {
    return academicYears.find((y) => y.id === activeYearId) || academicYears[0];
  }, [academicYears, activeYearId]);

  const [terms, setTerms] = useState<AcademicTermModel[]>(() => {
    return currentYear ? academicYearService.getTerms(session.organizationId, currentYear.id) : [];
  });

  const { toast } = useToast();

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState<AcademicTermModel | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmTermAction, setConfirmTermAction] = useState<{
    term: AcademicTermModel;
    action: 'delete' | 'closed' | 'archived';
  } | null>(null);

  useEffect(() => {
    if (selectedAcademicYearId && selectedAcademicYearId !== activeYearId) {
      setActiveYearId(selectedAcademicYearId);
      setTerms(academicYearService.getTerms(session.organizationId, selectedAcademicYearId));
    }
  }, [selectedAcademicYearId, session.organizationId]);

  // Form State
  const [formData, setFormData] = useState<CreateTermPayload>({
    academicYearId: activeYearId,
    name: '',
    code: '',
    type: 'term',
    startDate: '',
    endDate: '',
    sequence: 1,
    description: '',
    examinationPeriod: undefined,
  });

  const [hasExamPeriod, setHasExamPeriod] = useState(false);
  const [examStart, setExamStart] = useState('');
  const [examEnd, setExamEnd] = useState('');
  const [examName, setExamName] = useState('');

  const refreshTerms = (ayId = activeYearId) => {
    const list = academicYearService.getTerms(session.organizationId, ayId);
    setTerms(list);
  };

  const handleYearChange = (newYearId: string) => {
    setActiveYearId(newYearId);
    if (onSelectAcademicYear) {
      onSelectAcademicYear(newYearId);
    }
    refreshTerms(newYearId);
  };

  const handleOpenCreate = () => {
    if (!currentYear) return;
    setEditingTerm(null);
    setFormData({
      academicYearId: currentYear.id,
      name: '',
      code: '',
      type: 'term',
      startDate: currentYear.startDate,
      endDate: currentYear.endDate,
      sequence: terms.length + 1,
      description: '',
      examinationPeriod: undefined,
    });
    setHasExamPeriod(false);
    setExamStart('');
    setExamEnd('');
    setExamName('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (term: AcademicTermModel) => {
    setEditingTerm(term);
    setFormData({
      academicYearId: term.academicYearId,
      name: term.name,
      code: term.code,
      type: term.type,
      startDate: term.startDate,
      endDate: term.endDate,
      sequence: term.sequence,
      description: term.description || '',
      examinationPeriod: term.examinationPeriod,
    });

    if (term.examinationPeriod) {
      setHasExamPeriod(true);
      setExamStart(term.examinationPeriod.startDate);
      setExamEnd(term.examinationPeriod.endDate);
      setExamName(term.examinationPeriod.name || '');
    } else {
      setHasExamPeriod(false);
      setExamStart('');
      setExamEnd('');
      setExamName('');
    }

    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const examPeriodData = hasExamPeriod && examStart && examEnd
      ? { startDate: examStart, endDate: examEnd, name: examName.trim() || undefined }
      : undefined;

    if (editingTerm) {
      const payload: UpdateTermPayload = {
        name: formData.name,
        code: formData.code,
        type: formData.type,
        startDate: formData.startDate,
        endDate: formData.endDate,
        sequence: formData.sequence,
        description: formData.description,
        examinationPeriod: examPeriodData,
      };

      const res = academicYearService.updateTerm(session.organizationId, editingTerm.id, payload, session);
      if (!res.success) {
        setFormError(res.error || 'Failed to update term.');
        return;
      }
    } else {
      const payload: CreateTermPayload = {
        ...formData,
        academicYearId: activeYearId,
        examinationPeriod: examPeriodData,
      };

      const res = academicYearService.createTerm(session.organizationId, payload, session);
      if (!res.success) {
        setFormError(res.error || 'Failed to create term.');
        return;
      }
    }

    setIsModalOpen(false);
    toast.success(
      editingTerm ? 'Term Updated' : 'Term Created',
      `Saved "${formData.name}" (${formData.code}).`
    );
    refreshTerms();
  };

  const handleMoveSequence = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= terms.length) return;

    const newOrder = [...terms];
    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIdx];
    newOrder[targetIdx] = temp;

    const orderedIds = newOrder.map((t) => t.id);
    academicYearService.reorderTerms(session.organizationId, activeYearId, orderedIds, session);
    refreshTerms();
  };

  const handleStatusChange = (term: AcademicTermModel, status: TermStatus) => {
    if (status === 'closed' || status === 'archived') {
      setConfirmTermAction({ term, action: status });
      return;
    }
    const res = academicYearService.changeTermStatus(session.organizationId, term.id, status, session);
    if (!res.success) {
      toast.error('Status Update Failed', res.error || 'Failed to change term status.');
    } else {
      toast.success('Term Status Updated', `"${term.name}" is now ${status}.`);
      refreshTerms();
    }
  };

  const handleDelete = (term: AcademicTermModel) => {
    setConfirmTermAction({ term, action: 'delete' });
  };

  const handleExecuteConfirmTermAction = () => {
    if (!confirmTermAction) return;
    const { term, action } = confirmTermAction;
    if (action === 'delete') {
      const res = academicYearService.deleteTerm(session.organizationId, term.id, session);
      if (!res.success) {
        toast.error('Delete Failed', res.error || 'Failed to delete term.');
      } else {
        toast.success('Term Deleted', `"${term.name}" (${term.code}) removed.`);
        refreshTerms();
      }
    } else {
      const res = academicYearService.changeTermStatus(session.organizationId, term.id, action, session);
      if (!res.success) {
        toast.error('Status Update Failed', res.error || 'Failed to change term status.');
      } else {
        toast.success(
          action === 'closed' ? 'Term Closed' : 'Term Archived',
          `"${term.name}" is now ${action}.`
        );
        refreshTerms();
      }
    }
    setConfirmTermAction(null);
  };

  const getStatusBadge = (status: TermStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active Term
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3" />
            Scheduled
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            Draft
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Lock className="w-3 h-3 text-slate-500" />
            Closed
          </span>
        );
      case 'archived':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-600 border border-zinc-200">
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
      {/* Session Selector Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Selected Academic Session</span>
            {currentYear?.status === 'active' && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                Active
              </span>
            )}
            {currentYear?.isLocked && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium flex items-center gap-1">
                <Lock className="w-3 h-3 text-slate-500" />
                Locked
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <select
              value={activeYearId}
              onChange={(e) => handleYearChange(e.target.value)}
              className="text-lg font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              {academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name} ({ay.code}) — {ay.status.toUpperCase()}
                </option>
              ))}
            </select>

            {currentYear && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
                <span>Boundaries:</span>
                <span className="font-mono font-medium text-slate-700">
                  {currentYear.startDate} &rarr; {currentYear.endDate}
                </span>
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleOpenCreate}
          disabled={currentYear?.isLocked}
          className={`px-4 py-2 rounded-lg text-white text-sm font-semibold transition shadow-xs flex items-center gap-2 ${
            currentYear?.isLocked
              ? 'bg-slate-300 cursor-not-allowed text-slate-500'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          <Plus className="w-4 h-4" />
          Add Term / Semester
        </button>
      </div>

      {/* Terms List */}
      <div className="space-y-4">
        {terms.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200">
            <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800">No Terms Configured</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Configure trimesters, semesters, or quarters for {currentYear?.name} to structure grading and attendance windows.
            </p>
            <button
              onClick={handleOpenCreate}
              disabled={currentYear?.isLocked}
              className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              Add First Term
            </button>
          </div>
        ) : (
          terms.map((term, index) => {
            const isFirst = index === 0;
            const isLast = index === terms.length - 1;
            const isClosed = term.status === 'closed';

            return (
              <div
                key={term.id}
                className={`bg-white rounded-xl border transition-all p-5 shadow-xs ${
                  term.status === 'active'
                    ? 'border-emerald-500/80 ring-1 ring-emerald-500/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Sequence badge and Title */}
                  <div className="flex items-start gap-3.5">
                    {/* Sequence Badge + Up/Down arrows */}
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                        {term.sequence}
                      </div>

                      <div className="flex items-center gap-0.5 mt-1.5">
                        <button
                          onClick={() => handleMoveSequence(index, 'up')}
                          disabled={isFirst || currentYear?.isLocked}
                          className="p-0.5 rounded text-slate-400 hover:text-slate-800 disabled:opacity-20 disabled:hover:text-slate-400"
                          title="Move Term Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveSequence(index, 'down')}
                          disabled={isLast || currentYear?.isLocked}
                          className="p-0.5 rounded text-slate-400 hover:text-slate-800 disabled:opacity-20 disabled:hover:text-slate-400"
                          title="Move Term Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-bold text-slate-900">{term.name}</h4>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-mono font-semibold border border-slate-200">
                          {term.code}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-xs font-medium uppercase tracking-wider">
                          {term.type}
                        </span>
                        {getStatusBadge(term.status)}
                      </div>

                      {term.description && (
                        <p className="text-xs text-slate-500">{term.description}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-medium">Term Dates:</span> {term.startDate} &rarr; {term.endDate}
                        </div>

                        {term.examinationPeriod && (
                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 font-medium">
                            <FileCheck className="w-3.5 h-3.5 text-rose-600" />
                            <span>
                              {term.examinationPeriod.name || 'Exam Window'}: {term.examinationPeriod.startDate} &rarr; {term.examinationPeriod.endDate}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions Right */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    {term.status !== 'active' && term.status !== 'archived' && (
                      <button
                        onClick={() => handleStatusChange(term, 'active')}
                        disabled={currentYear?.status !== 'active'}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
                          currentYear?.status !== 'active'
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                        }`}
                        title={currentYear?.status !== 'active' ? 'Parent academic year must be active first.' : 'Activate term'}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Activate Term
                      </button>
                    )}

                    {term.status === 'active' && (
                      <button
                        onClick={() => handleStatusChange(term, 'closed')}
                        className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold transition flex items-center gap-1"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Close Term
                      </button>
                    )}

                    {term.status === 'closed' && (
                      <button
                        onClick={() => handleStatusChange(term, 'archived')}
                        className="px-3 py-1.5 rounded-lg bg-zinc-200 hover:bg-zinc-300 text-zinc-700 text-xs font-semibold transition flex items-center gap-1"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Archive
                      </button>
                    )}

                    {!isClosed && !currentYear?.isLocked && (
                      <button
                        onClick={() => handleOpenEdit(term)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                        title="Edit Term"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}

                    {term.status === 'draft' && (
                      <button
                        onClick={() => handleDelete(term)}
                        className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition"
                        title="Delete Term"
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

      {/* CREATE / EDIT TERM MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {editingTerm ? 'Edit Term / Semester' : 'Add New Term / Period'}
                  </h3>
                  <p className="text-xs text-slate-500">For academic session {currentYear?.name}</p>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Term Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Term 1 (Autumn)"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Term Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. T1-2026"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Period Structure Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as AcademicPeriodType })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="term">Term (Trimester / Term)</option>
                    <option value="semester">Semester</option>
                    <option value="quarter">Quarter</option>
                    <option value="custom">Custom Period</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sequence Order</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={formData.sequence}
                    onChange={(e) => setFormData({ ...formData, sequence: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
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

              {/* Examination Window (Optional) */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={hasExamPeriod}
                    onChange={(e) => setHasExamPeriod(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  Configure Scheduled Examination Window for this Term
                </label>

                {hasExamPeriod && (
                  <div className="space-y-2 pt-1">
                    <div>
                      <input
                        type="text"
                        placeholder="Exam Block Name (e.g. Mid-Term Assessments or Final Exams)"
                        value={examName}
                        onChange={(e) => setExamName(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">Exam Start</label>
                        <input
                          type="date"
                          value={examStart}
                          onChange={(e) => setExamStart(e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-0.5">Exam End</label>
                        <input
                          type="date"
                          value={examEnd}
                          onChange={(e) => setExamEnd(e.target.value)}
                          className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Description</label>
                <textarea
                  rows={2}
                  placeholder="Optional remarks on this academic interval..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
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
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition shadow-xs"
                >
                  {editingTerm ? 'Save Changes' : 'Create Term'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IN-APP CONFIRM TERM ACTION MODAL */}
      {confirmTermAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  confirmTermAction.action === 'delete'
                    ? 'bg-red-100 text-red-600'
                    : 'bg-amber-100 text-amber-600'
                }`}
              >
                {confirmTermAction.action === 'delete' ? (
                  <Trash2 className="w-5 h-5" />
                ) : confirmTermAction.action === 'closed' ? (
                  <Lock className="w-5 h-5" />
                ) : (
                  <Archive className="w-5 h-5" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {confirmTermAction.action === 'delete'
                    ? 'Delete Academic Term'
                    : confirmTermAction.action === 'closed'
                    ? 'Close Academic Term'
                    : 'Archive Academic Term'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {confirmTermAction.action === 'delete'
                    ? `Delete term "${confirmTermAction.term.name}" (${confirmTermAction.term.code})?`
                    : confirmTermAction.action === 'closed'
                    ? `Close "${confirmTermAction.term.name}"? Once closed, dates and grading periods are locked.`
                    : `Archive "${confirmTermAction.term.name}"? It will move to historical archives.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmTermAction(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteConfirmTermAction}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg transition shadow-xs ${
                  confirmTermAction.action === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-slate-800 hover:bg-slate-900'
                }`}
              >
                {confirmTermAction.action === 'delete'
                  ? 'Confirm Delete'
                  : confirmTermAction.action === 'closed'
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

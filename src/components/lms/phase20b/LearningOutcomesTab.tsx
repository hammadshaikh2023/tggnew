import React, { useState, useEffect } from 'react';
import {
  Target,
  Plus,
  Search,
  BookOpen,
  History,
  Link as LinkIcon,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
  X,
  Save,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  LearningOutcome,
  OutcomeDomain,
  OutcomeLevel,
  OutcomeStatus,
  OutcomeMapping,
} from '../../../types/learningOutcomes';
import { learningOutcomeService } from '../../../services/lms/learningOutcomeService';
import { outcomeAnalyticsService } from '../../../services/lms/outcomeAnalyticsService';

interface LearningOutcomesTabProps {
  session: UserSession;
}

const DOMAINS: OutcomeDomain[] = [
  'KNOWLEDGE',
  'UNDERSTANDING',
  'APPLICATION',
  'ANALYSIS',
  'COMMUNICATION',
  'PROBLEM_SOLVING',
  'PRACTICAL_SKILL',
  'COLLABORATION',
  'CREATIVE_WORK',
  'DIGITAL_LITERACY',
  'OTHER',
];

const LEVELS: OutcomeLevel[] = ['INTRODUCTORY', 'DEVELOPING', 'PROFICIENT', 'ADVANCED'];

export const LearningOutcomesTab: React.FC<LearningOutcomesTabProps> = ({ session }) => {
  const [outcomes, setOutcomes] = useState<LearningOutcome[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<OutcomeDomain | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<OutcomeStatus | 'ALL'>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingOutcome, setEditingOutcome] = useState<LearningOutcome | null>(null);
  const [viewHistoryOutcome, setViewHistoryOutcome] = useState<LearningOutcome | null>(null);
  const [mappingOutcome, setMappingOutcome] = useState<LearningOutcome | null>(null);

  // Form State
  const [formCode, setFormCode] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDomain, setFormDomain] = useState<OutcomeDomain>('UNDERSTANDING');
  const [formLevel, setFormLevel] = useState<OutcomeLevel>('PROFICIENT');
  const [formStatus, setFormStatus] = useState<OutcomeStatus>('ACTIVE');
  const [changeSummary, setChangeSummary] = useState('');

  // Mapping Form State
  const [mapCourseName, setMapCourseName] = useState('Middle School Biology & Ecology');
  const [mapLessonTitle, setMapLessonTitle] = useState('Cellular Respiration in Living Organisms');
  const [mapActivityTitle, setMapActivityTitle] = useState('Yeast Fermentation & Respiration Observation Lab');
  const [mapWeight, setMapWeight] = useState('50');
  const [currentMappings, setCurrentMappings] = useState<OutcomeMapping[]>([]);

  const loadData = () => {
    const list = learningOutcomeService.getAllOutcomes(session.organizationId, session.campusId, {
      domain: selectedDomain === 'ALL' ? undefined : selectedDomain,
      status: selectedStatus === 'ALL' ? undefined : selectedStatus,
      search: search.trim() || undefined,
    });
    setOutcomes(list);
  };

  useEffect(() => {
    loadData();
  }, [session, selectedDomain, selectedStatus, search]);

  const coverageReport = outcomeAnalyticsService.getOutcomeCoverageReport(
    session.organizationId,
    session.campusId || 'campus-main',
    {}
  );

  const handleOpenCreate = () => {
    setEditingOutcome(null);
    setFormCode(`SCI-8-LO-0${outcomes.length + 1}`);
    setFormTitle('');
    setFormDescription('');
    setFormDomain('UNDERSTANDING');
    setFormLevel('PROFICIENT');
    setFormStatus('ACTIVE');
    setChangeSummary('');
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (outc: LearningOutcome) => {
    setEditingOutcome(outc);
    setFormCode(outc.code);
    setFormTitle(outc.title);
    setFormDescription(outc.description);
    setFormDomain(outc.domain);
    setFormLevel(outc.level);
    setFormStatus(outc.status);
    setChangeSummary('');
    setIsCreateModalOpen(true);
  };

  const handleSaveOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formCode.trim()) return;

    if (editingOutcome) {
      learningOutcomeService.updateOutcome(
        editingOutcome.id,
        {
          code: formCode.trim(),
          title: formTitle.trim(),
          description: formDescription.trim(),
          domain: formDomain,
          level: formLevel,
          status: formStatus,
        },
        session,
        changeSummary.trim() || undefined
      );
    } else {
      learningOutcomeService.createOutcome(
        {
          organizationId: session.organizationId,
          campusId: session.campusId || 'campus-main',
          academicYearId: 'ay-2025-2026',
          subjectId: 'sub-science-08',
          subjectName: 'Integrated Sciences',
          gradeId: 'grade-08',
          gradeName: 'Grade 8',
          curriculumReferenceId: 'cur-stem-core',
          code: formCode.trim(),
          title: formTitle.trim(),
          description: formDescription.trim(),
          domain: formDomain,
          level: formLevel,
          status: formStatus,
          effectiveFrom: new Date().toISOString(),
          effectiveTo: null,
          createdBy: session.fullName || session.userId,
        },
        session
      );
    }

    setIsCreateModalOpen(false);
    loadData();
  };

  const handleOpenMapping = (outc: LearningOutcome) => {
    setMappingOutcome(outc);
    const maps = learningOutcomeService.getMappingsForOutcome(outc.id);
    setCurrentMappings(maps);
  };

  const handleAddMapping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mappingOutcome) return;

    learningOutcomeService.createMapping(
      {
        outcomeId: mappingOutcome.id,
        subjectId: mappingOutcome.subjectId,
        gradeId: mappingOutcome.gradeId,
        courseId: 'crs-sci-801',
        courseName: mapCourseName,
        lessonTitle: mapLessonTitle,
        activityTitle: mapActivityTitle,
        weight: Number(mapWeight) || 50,
      },
      session
    );

    const updated = learningOutcomeService.getMappingsForOutcome(mappingOutcome.id);
    setCurrentMappings(updated);
  };

  const handleDeleteMapping = (mapId: string) => {
    learningOutcomeService.deleteMapping(mapId);
    if (mappingOutcome) {
      setCurrentMappings(learningOutcomeService.getMappingsForOutcome(mappingOutcome.id));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Coverage Metrics */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Target className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Standards-based Learning Outcomes
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Curricular competency statements, objective versioning, lesson mapping & factual coverage tracking.
            </p>
          </div>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Learning Outcome
          </button>
        </div>

        {/* Coverage Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-xs text-slate-500 block">Total Defined</span>
            <span className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {coverageReport.totalOutcomes}
            </span>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 block">Curriculum Mapped</span>
            <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
              {coverageReport.mappedOutcomes} ({coverageReport.coveragePercentage}%)
            </span>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl">
            <span className="text-xs text-indigo-700 dark:text-indigo-400 block">With Evidence</span>
            <span className="text-lg font-bold text-indigo-700 dark:text-indigo-400">
              {coverageReport.outcomesWithEvidence}
            </span>
          </div>
          <div className="p-3 bg-cyan-50 dark:bg-cyan-950/40 rounded-xl">
            <span className="text-xs text-cyan-700 dark:text-cyan-400 block">Recent Evidence (30d)</span>
            <span className="text-lg font-bold text-cyan-700 dark:text-cyan-400">
              {coverageReport.outcomesWithRecentEvidence}
            </span>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl">
            <span className="text-xs text-amber-700 dark:text-amber-400 block">Pending Mapping</span>
            <span className="text-lg font-bold text-amber-700 dark:text-amber-400">
              {coverageReport.unmappedOutcomes}
            </span>
          </div>
          <div className="p-3 bg-violet-50 dark:bg-violet-950/40 rounded-xl">
            <span className="text-xs text-violet-700 dark:text-violet-400 block">Without Evidence</span>
            <span className="text-lg font-bold text-violet-700 dark:text-violet-400">
              {coverageReport.outcomesWithoutEvidence}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by outcome code (SCI-8-LO-01), title, or keywords..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={selectedDomain}
          onChange={(e) => setSelectedDomain(e.target.value as OutcomeDomain | 'ALL')}
          aria-label="Filter by pedagogical domain"
          className="text-sm px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium"
        >
          <option value="ALL">All Domains</option>
          {DOMAINS.map((d) => (
            <option key={d} value={d}>
              {d.replace('_', ' ')}
            </option>
          ))}
        </select>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as OutcomeStatus | 'ALL')}
          aria-label="Filter by outcome status"
          className="text-sm px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="DRAFT">DRAFT</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      {/* Outcomes List */}
      <div className="grid grid-cols-1 gap-4">
        {outcomes.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <Target className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">
              No learning outcomes found
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Get started by defining standardized outcome criteria and mapping them to units and lessons.
            </p>
          </div>
        ) : (
          outcomes.map((outc) => {
            const mappings = learningOutcomeService.getMappingsForOutcome(outc.id);
            return (
              <div
                key={outc.id}
                className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors shadow-2xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        {outc.code}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        v{outc.version}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                        {outc.domain.replace('_', ' ')}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                        {outc.level}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono ml-auto">
                        {outc.outcomeNumber}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white pt-1">
                      {outc.title}
                    </h3>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {outc.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-2">
                      <span>Subject: <strong className="text-slate-700 dark:text-slate-300">{outc.subjectName || 'Science'}</strong></span>
                      <span>Grade: <strong className="text-slate-700 dark:text-slate-300">{outc.gradeName || 'Grade 8'}</strong></span>
                      <span>Created by: <strong className="text-slate-700 dark:text-slate-300">{outc.createdBy}</strong></span>
                      <span className="flex items-center gap-1">
                        <LinkIcon className="w-3.5 h-3.5 text-indigo-500" />
                        Mapped to {mappings.length} lesson activities
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex sm:flex-col items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleOpenMapping(outc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-semibold cursor-pointer w-full justify-center"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      Map Lessons
                    </button>
                    {outc.versionHistory && outc.versionHistory.length > 0 && (
                      <button
                        onClick={() => setViewHistoryOutcome(outc)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-semibold cursor-pointer w-full justify-center"
                      >
                        <History className="w-3.5 h-3.5" />
                        Versions ({outc.versionHistory.length})
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenEdit(outc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer w-full justify-center"
                    >
                      Edit
                    </button>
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
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-600" />
                {editingOutcome ? `Edit Learning Outcome (${editingOutcome.code})` : 'New Learning Outcome'}
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOutcome} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Standard Outcome Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="e.g. SCI-8-LO-03"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pedagogical Domain
                  </label>
                  <select
                    value={formDomain}
                    onChange={(e) => setFormDomain(e.target.value as OutcomeDomain)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Outcome Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Kinetic Energy and Velocity Calculations"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Competency Statement & Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Clearly articulate what the student will know, understand, and demonstrate..."
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mastery Benchmark Level
                  </label>
                  <select
                    value={formLevel}
                    onChange={(e) => setFormLevel(e.target.value as OutcomeLevel)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Lifecycle Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as OutcomeStatus)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
              </div>

              {editingOutcome && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/60">
                  <label className="block text-xs font-bold text-amber-800 dark:text-amber-300 mb-1">
                    Material Change Summary (Triggers Version Bump)
                  </label>
                  <input
                    type="text"
                    value={changeSummary}
                    onChange={(e) => setChangeSummary(e.target.value)}
                    placeholder="Brief rationale for this version update..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700"
                  />
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 block mt-1">
                    Material changes preserve previous versions in historical assessment audits.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  Save Outcome
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERSION HISTORY MODAL */}
      {viewHistoryOutcome && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                Version History: {viewHistoryOutcome.code}
              </h3>
              <button
                onClick={() => setViewHistoryOutcome(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl border border-indigo-200 dark:border-indigo-800">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  Current Active: Version {viewHistoryOutcome.version}
                </span>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 mt-1">
                  {viewHistoryOutcome.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {viewHistoryOutcome.description}
                </p>
              </div>

              {viewHistoryOutcome.versionHistory?.map((vh) => (
                <div
                  key={vh.version}
                  className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Version {vh.version} Archive
                    </span>
                    <span>{new Date(vh.changedAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">
                    {vh.previousTitle}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{vh.previousDescription}</p>
                  <div className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-2 italic">
                    Reason: {vh.changeSummary} (by {vh.changedBy})
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PEDAGOGICAL MAPPINGS MODAL */}
      {mappingOutcome && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 text-indigo-600" />
                  Map Outcome: {mappingOutcome.code}
                </h3>
                <span className="text-xs text-slate-500">{mappingOutcome.title}</span>
              </div>
              <button
                onClick={() => setMappingOutcome(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Existing Mappings */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Connected Lessons & Activities ({currentMappings.length})
                </h4>
                {currentMappings.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No courses or activities currently mapped.</p>
                ) : (
                  <div className="space-y-2">
                    {currentMappings.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {m.lessonTitle || 'Lesson'}
                          </span>
                          <p className="text-slate-500">
                            Activity: <strong>{m.activityTitle || 'Observation Lab'}</strong> | Course: {m.courseName}
                          </p>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400">
                            Outcome Weight: {m.weight}%
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteMapping(m.id)}
                          className="text-rose-500 hover:text-rose-700 font-semibold cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Mapping Form */}
              <form onSubmit={handleAddMapping} className="p-4 bg-indigo-50/50 dark:bg-slate-800/40 rounded-xl border border-indigo-100 dark:border-slate-700 space-y-3">
                <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                  Connect New Lesson / Activity
                </h4>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Course Name
                  </label>
                  <input
                    type="text"
                    required
                    value={mapCourseName}
                    onChange={(e) => setMapCourseName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Lesson Title
                    </label>
                    <input
                      type="text"
                      required
                      value={mapLessonTitle}
                      onChange={(e) => setMapLessonTitle(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Activity Title
                    </label>
                    <input
                      type="text"
                      required
                      value={mapActivityTitle}
                      onChange={(e) => setMapActivityTitle(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Outcome Weight (%):
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={mapWeight}
                      onChange={(e) => setMapWeight(e.target.value)}
                      className="w-20 px-2 py-1 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Confirm Mapping
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

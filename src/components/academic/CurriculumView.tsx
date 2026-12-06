import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  Layers,
  Sparkles,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronDown,
  Edit2,
  Trash2,
  Download,
  Upload,
  Archive,
  RefreshCw,
  Eye,
  FileSpreadsheet,
  AlertTriangle,
  FolderPlus,
  ListTree,
  Tag,
  GraduationCap,
  Copy,
  Check,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useToast } from '../ui/Toast';
import { UserSession } from '../../types/auth';
import {
  CurriculumModel,
  CurriculumUnitModel,
  CurriculumChapterModel,
  CurriculumTopicModel,
  LearningObjectiveModel,
  CurriculumStatus,
  BloomTaxonomyLevel,
  TeachingProgressStatus,
  ClassModel,
  SubjectModel,
  AcademicYearModel,
} from '../../types/academic';
import { curriculumService } from '../../services/academic/curriculumService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { academicYearService } from '../../services/academic/academicYearService';

interface CurriculumViewProps {
  session: UserSession;
  initialClassId?: string;
  initialSubjectId?: string;
}

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  session,
  initialClassId,
  initialSubjectId,
}) => {
  const toast = useToast();
  const [curricula, setCurricula] = useState<CurriculumModel[]>([]);
  const [selectedCurriculum, setSelectedCurriculum] = useState<CurriculumModel | null>(null);
  const [academicYears, setAcademicYears] = useState<AcademicYearModel[]>([]);
  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [subjects, setSubjects] = useState<SubjectModel[]>([]);

  // Filters
  const [selectedYearId, setSelectedYearId] = useState<string>('ay_2026_2027');
  const [selectedCampusId, setSelectedCampusId] = useState<string>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>(initialClassId || 'all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialSubjectId || 'all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Tree Expansion state
  const [expandedUnits, setExpandedUnits] = useState<{ [unitId: string]: boolean }>({});
  const [expandedChapters, setExpandedChapters] = useState<{ [chapId: string]: boolean }>({});

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAddUnitModalOpen, setIsAddUnitModalOpen] = useState(false);
  const [isAddChapterModalOpen, setIsAddChapterModalOpen] = useState(false);
  const [isAddTopicModalOpen, setIsAddTopicModalOpen] = useState(false);
  const [isAddLOModalOpen, setIsAddLOModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'publish' | 'archive';
    curriculum: CurriculumModel;
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Target IDs for additions
  const [targetUnitId, setTargetUnitId] = useState<string>('');
  const [targetChapterId, setTargetChapterId] = useState<string>('');
  const [targetTopicId, setTargetTopicId] = useState<string>('');

  // Form states
  const [formClassId, setFormClassId] = useState<string>('cls_g07');
  const [formSubjectId, setFormSubjectId] = useState<string>('sub_math');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');

  // Unit Form
  const [unitTitle, setUnitTitle] = useState<string>('');
  const [unitCode, setUnitCode] = useState<string>('');
  const [unitDesc, setUnitDesc] = useState<string>('');
  const [unitHours, setUnitHours] = useState<number>(20);

  // Chapter Form
  const [chapTitle, setChapTitle] = useState<string>('');
  const [chapDesc, setChapDesc] = useState<string>('');
  const [chapHours, setChapHours] = useState<number>(10);

  // Topic Form
  const [topTitle, setTopTitle] = useState<string>('');
  const [topDesc, setTopDesc] = useState<string>('');
  const [topKeywords, setTopKeywords] = useState<string>('');
  const [topHours, setTopHours] = useState<number>(4);

  // LO Form
  const [loCode, setLoCode] = useState<string>('');
  const [loDesc, setLoDesc] = useState<string>('');
  const [loBloom, setLoBloom] = useState<BloomTaxonomyLevel>('Understand');

  // Import State
  const [importJsonText, setImportJsonText] = useState<string>('');
  const [importValidationResult, setImportValidationResult] = useState<any>(null);

  const reloadData = () => {
    const orgId = session?.organizationId || 'org_the_great_garden';
    const ayList = academicYearService.getAcademicYears(orgId);
    setAcademicYears(ayList);

    const activeAy = ayList.find((y) => y.isCurrent) || ayList[0];
    const effectiveYearId = ayList.some((y) => y.id === selectedYearId)
      ? selectedYearId
      : activeAy?.id || 'ay_2026_2027';
    if (effectiveYearId !== selectedYearId && ayList.length > 0) {
      setSelectedYearId(effectiveYearId);
    }

    const loadedClasses = classSectionService.getClasses();
    const loadedSubjects = subjectService.getSubjects();
    setClasses(loadedClasses);
    setSubjects(loadedSubjects);

    if (loadedClasses.length > 0 && !loadedClasses.some((c) => c.id === formClassId)) {
      setFormClassId(loadedClasses[0].id);
    }
    if (loadedSubjects.length > 0 && !loadedSubjects.some((s) => s.id === formSubjectId)) {
      setFormSubjectId(loadedSubjects[0].id);
    }

    const list = curriculumService.getCurricula({
      organizationId: orgId,
      campusId: selectedCampusId,
      academicYearId: effectiveYearId,
      classId: selectedClassId,
      subjectId: selectedSubjectId,
      status: selectedStatus !== 'all' ? (selectedStatus as CurriculumStatus) : undefined,
      searchQuery,
    });
    setCurricula(list);

    if (list.length > 0) {
      if (!selectedCurriculum || !list.some((c) => c.id === selectedCurriculum.id)) {
        setSelectedCurriculum(list[0]);
        if (list[0]?.units?.[0]) {
          setExpandedUnits({ [list[0].units[0].id]: true });
          if (list[0].units[0]?.chapters?.[0]) {
            setExpandedChapters({ [list[0].units[0].chapters[0].id]: true });
          }
        }
      } else {
        const updated = curriculumService.getCurriculumById(selectedCurriculum.id);
        if (updated) setSelectedCurriculum(updated);
      }
    } else {
      setSelectedCurriculum(null);
    }
  };

  useEffect(() => {
    if (initialClassId) setSelectedClassId(initialClassId);
  }, [initialClassId]);

  useEffect(() => {
    if (initialSubjectId) setSelectedSubjectId(initialSubjectId);
  }, [initialSubjectId]);

  useEffect(() => {
    reloadData();
    const unsub = curriculumService.subscribe(reloadData);
    return () => unsub();
  }, [selectedYearId, selectedCampusId, selectedClassId, selectedSubjectId, selectedStatus, searchQuery]);

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const toggleChapter = (chapId: string) => {
    setExpandedChapters((prev) => ({ ...prev, [chapId]: !prev[chapId] }));
  };

  const handleCreateCurriculum = () => {
    setModalError(null);
    if (!formTitle.trim()) {
      setModalError('Please enter a curriculum title.');
      return;
    }
    if (!formClassId || !formSubjectId) {
      setModalError('Please choose both a class and a subject.');
      return;
    }

    const res = curriculumService.createCurriculum(
      {
        campusId: selectedCampusId !== 'all' ? selectedCampusId : 'campus_tgg_main',
        academicYearId: selectedYearId,
        classId: formClassId,
        subjectId: formSubjectId,
        title: formTitle.trim(),
        description: formDescription.trim(),
      },
      session
    );

    if (res.success && res.curriculum) {
      setIsCreateModalOpen(false);
      setFormTitle('');
      setFormDescription('');
      setSelectedCurriculum(res.curriculum);
      toast.success('Curriculum Draft Created', `"${res.curriculum.title}" added.`);
    } else {
      setModalError(res.errors?.join(' • ') || 'Failed to create curriculum framework.');
    }
  };

  const handleConfirmCurriculumAction = () => {
    if (!confirmAction) return;
    const { type, curriculum } = confirmAction;
    if (type === 'publish') {
      const ok = curriculumService.publishCurriculum(curriculum.id, session);
      if (ok) {
        toast.success('Curriculum Published', `"${curriculum.title}" is now the active standard syllabus.`);
      } else {
        toast.error('Publish Failed', 'Could not publish this curriculum version.');
      }
    } else if (type === 'archive') {
      const ok = curriculumService.archiveCurriculum(curriculum.id, session);
      if (ok) {
        toast.success('Curriculum Archived', `"${curriculum.title}" moved to archive reference.`);
      } else {
        toast.error('Archive Failed', 'Could not archive this curriculum.');
      }
    }
    setConfirmAction(null);
    reloadData();
  };

  const handleForkNewVersion = (curriculumId: string) => {
    const res = curriculumService.createNewVersion(curriculumId, session);
    if (res.success && res.curriculum) {
      setSelectedCurriculum(res.curriculum);
      toast.success('Draft Version Forked', `Created ${res.curriculum.versionLabel} as a writable draft.`);
    } else {
      toast.error('Fork Failed', 'Unable to create a new draft version.');
    }
  };

  const handleAddUnitSubmit = () => {
    setModalError(null);
    if (!selectedCurriculum || !unitTitle.trim()) {
      setModalError('Please enter a unit title.');
      return;
    }
    const unit = curriculumService.addUnit(
      selectedCurriculum.id,
      {
        title: unitTitle.trim(),
        code: unitCode.trim(),
        description: unitDesc.trim(),
        estimatedTeachingHours: Number(unitHours) || 10,
      },
      session
    );
    if (unit) {
      setExpandedUnits((prev) => ({ ...prev, [unit.id]: true }));
      toast.success('Unit Added', `"${unit.title}" added to curriculum.`);
    }
    setIsAddUnitModalOpen(false);
    setUnitTitle('');
    setUnitCode('');
    setUnitDesc('');
  };

  const handleAddChapterSubmit = () => {
    setModalError(null);
    if (!selectedCurriculum || !targetUnitId || !chapTitle.trim()) {
      setModalError('Please enter a chapter title.');
      return;
    }
    const chap = curriculumService.addChapter(
      selectedCurriculum.id,
      targetUnitId,
      {
        title: chapTitle.trim(),
        description: chapDesc.trim(),
        estimatedTeachingHours: Number(chapHours) || 5,
      },
      session
    );
    if (chap) {
      setExpandedUnits((prev) => ({ ...prev, [targetUnitId]: true }));
      setExpandedChapters((prev) => ({ ...prev, [chap.id]: true }));
      toast.success('Chapter Added', `"${chap.title}" added.`);
    }
    setIsAddChapterModalOpen(false);
    setChapTitle('');
    setChapDesc('');
  };

  const handleAddTopicSubmit = () => {
    setModalError(null);
    if (!selectedCurriculum || !targetUnitId || !targetChapterId || !topTitle.trim()) {
      setModalError('Please enter a topic title.');
      return;
    }
    curriculumService.addTopic(
      selectedCurriculum.id,
      targetUnitId,
      targetChapterId,
      {
        title: topTitle.trim(),
        description: topDesc.trim(),
        keywords: topKeywords.split(',').map((k) => k.trim()).filter(Boolean),
        estimatedTeachingHours: Number(topHours) || 2,
      },
      session
    );
    toast.success('Topic Added', `"${topTitle.trim()}" added.`);
    setIsAddTopicModalOpen(false);
    setTopTitle('');
    setTopDesc('');
    setTopKeywords('');
  };

  const handleAddLOSubmit = () => {
    setModalError(null);
    if (!selectedCurriculum || !targetUnitId || !targetChapterId || !targetTopicId || !loDesc.trim()) {
      setModalError('Please enter a measurable competency statement.');
      return;
    }
    curriculumService.addLearningObjective(
      selectedCurriculum.id,
      targetUnitId,
      targetChapterId,
      targetTopicId,
      {
        code: loCode.trim(),
        description: loDesc.trim(),
        bloomLevel: loBloom,
      },
      session
    );
    toast.success('Learning Objective Saved', 'Added competency objective to topic.');
    setIsAddLOModalOpen(false);
    setLoCode('');
    setLoDesc('');
  };

  const handleTopicProgressChange = (topicId: string, progress: TeachingProgressStatus) => {
    if (!selectedCurriculum) return;
    curriculumService.updateTopicProgress(selectedCurriculum.id, topicId, progress, session);
  };

  const handleValidateImport = () => {
    const res = curriculumService.parseAndValidateImport(importJsonText, session);
    setImportValidationResult(res);
  };

  const handleExecuteImport = () => {
    if (importValidationResult?.curriculaToImport) {
      curriculumService.executeImport(importValidationResult.curriculaToImport, session);
      setIsImportModalOpen(false);
      setImportJsonText('');
      setImportValidationResult(null);
    }
  };

  const getBloomBadgeColor = (level: BloomTaxonomyLevel) => {
    switch (level) {
      case 'Remember':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'Understand':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Apply':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Analyze':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Evaluate':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Create':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-extrabold uppercase tracking-wider">
              Phase 7C Curriculum Engine
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-600">Bloom&apos;s Taxonomy &amp; Hierarchical Frameworks</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-purple-600" />
            Curriculum &amp; Syllabus Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Hierarchical course frameworks: Units, Chapters, Topics, and structured Learning Objectives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setImportJsonText('');
              setImportValidationResult(null);
              setIsImportModalOpen(true);
            }}
            leftIcon={<Upload className="w-4 h-4 text-purple-600" />}
          >
            Import JSON
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormTitle('');
              setFormDescription('');
              setModalError(null);
              if (classes.length > 0 && !classes.some((c) => c.id === formClassId)) {
                setFormClassId(classes[0].id);
              }
              if (subjects.length > 0 && !subjects.some((s) => s.id === formSubjectId)) {
                setFormSubjectId(subjects[0].id);
              }
              setIsCreateModalOpen(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Curriculum
          </Button>
        </div>
      </div>

      {/* Global Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
        <Select
          value={selectedYearId}
          onChange={(e) => setSelectedYearId(e.target.value)}
          className="text-xs font-bold w-36"
        >
          {academicYears.map((ay) => (
            <option key={ay.id} value={ay.id}>
              {ay.name} {ay.isCurrent ? '(Active)' : ''}
            </option>
          ))}
        </Select>

        <Select
          value={selectedCampusId}
          onChange={(e) => setSelectedCampusId(e.target.value)}
          className="text-xs font-semibold w-36"
        >
          <option value="all">All Campuses</option>
          <option value="campus_tgg_main">Main Campus</option>
          <option value="campus_tgg_junior">Junior Campus</option>
        </Select>

        <Select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="text-xs font-semibold w-36"
        >
          <option value="all">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <Select
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value)}
          className="text-xs font-semibold w-40"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>

        <Select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="text-xs font-semibold w-32"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search objectives, topics, keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Main Split Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Curriculum Frameworks List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold uppercase text-slate-500 tracking-wider">
              Frameworks ({curricula.length})
            </span>
            <span className="text-[11px] text-slate-400">Select to inspect</span>
          </div>

          {curricula.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">No Curricula Found</p>
              <p className="text-[11px] text-slate-400 mt-1">Try adjusting the filter scope or create a new syllabus.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[75vh] overflow-y-auto pr-1">
              {curricula.map((curr) => {
                const isSelected = selectedCurriculum?.id === curr.id;

                return (
                  <div
                    key={curr.id}
                    onClick={() => setSelectedCurriculum(curr)}
                    className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-purple-50/50 border-purple-500 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-2xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Badge
                          variant={
                            curr.status === 'published'
                              ? 'emerald'
                              : curr.status === 'draft'
                              ? 'amber'
                              : 'slate'
                          }
                        >
                          {curr.status.toUpperCase()} • {curr.versionLabel}
                        </Badge>

                        <span className="text-[11px] font-bold text-slate-400">
                          {curr.estimatedTotalHours || 0} hrs
                        </span>
                      </div>

                      <h3 className="font-extrabold text-sm text-slate-900 mt-2 leading-snug">
                        {curr.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {curr.description || 'Comprehensive syllabus modules and learning competencies.'}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span className="text-purple-700 font-bold">
                        {curr.className} • {curr.subjectName}
                      </span>
                      <span>
                        {curr.totalUnitsCount} Units • {curr.totalObjectivesCount} LOs
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Detailed Curriculum Tree Inspector */}
        <div className="lg:col-span-8 space-y-4">
          {selectedCurriculum ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5">
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-purple-100 text-purple-800">
                      {selectedCurriculum.className} • {selectedCurriculum.subjectName} ({selectedCurriculum.subjectCode})
                    </span>
                    <Badge
                      variant={
                        selectedCurriculum.status === 'published'
                          ? 'emerald'
                          : selectedCurriculum.status === 'draft'
                          ? 'amber'
                          : 'slate'
                      }
                    >
                      {selectedCurriculum.versionLabel}
                    </Badge>
                  </div>
                  <h2 className="text-xl font-black text-slate-900 mt-1.5">{selectedCurriculum.title}</h2>
                  <p className="text-xs text-slate-500 mt-1">{selectedCurriculum.description}</p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedCurriculum.status === 'draft' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setConfirmAction({ type: 'publish', curriculum: selectedCurriculum })}
                      leftIcon={<Check className="w-3.5 h-3.5" />}
                      className="text-xs"
                    >
                      Publish Version
                    </Button>
                  )}

                  {selectedCurriculum.status === 'published' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleForkNewVersion(selectedCurriculum.id)}
                      leftIcon={<Copy className="w-3.5 h-3.5" />}
                      className="text-xs"
                    >
                      Fork New Version
                    </Button>
                  )}

                  {selectedCurriculum.status !== 'archived' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmAction({ type: 'archive', curriculum: selectedCurriculum })}
                      leftIcon={<Archive className="w-3.5 h-3.5 text-slate-500" />}
                      className="text-xs"
                    >
                      Archive
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setModalError(null);
                      setIsAddUnitModalOpen(true);
                    }}
                    leftIcon={<FolderPlus className="w-3.5 h-3.5 text-purple-600" />}
                    className="text-xs"
                  >
                    + Add Unit
                  </Button>
                </div>
              </div>

              {/* Hierarchy Metric Counts Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Units</span>
                  <p className="text-base font-black text-slate-900 mt-0.5">{selectedCurriculum.totalUnitsCount}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Chapters</span>
                  <p className="text-base font-black text-slate-900 mt-0.5">{selectedCurriculum.totalChaptersCount}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Topics</span>
                  <p className="text-base font-black text-slate-900 mt-0.5">{selectedCurriculum.totalTopicsCount}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Learning Objectives</span>
                  <p className="text-base font-black text-purple-700 mt-0.5">{selectedCurriculum.totalObjectivesCount}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Est. Hours</span>
                  <p className="text-base font-black text-emerald-700 mt-0.5">{selectedCurriculum.estimatedTotalHours} hrs</p>
                </div>
              </div>

              {/* Units & Nested Hierarchy Tree */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                    <ListTree className="w-4 h-4 text-purple-600" />
                    Curriculum Framework Tree
                  </h3>
                  <span className="text-xs text-slate-400">Click headers to expand/collapse</span>
                </div>

                {selectedCurriculum.units.length === 0 ? (
                  <div className="p-8 border border-dashed border-slate-200 rounded-2xl text-center">
                    <FolderPlus className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-700">No Units Defined Yet</p>
                    <p className="text-[11px] text-slate-400 mt-1">Start by creating the first unit module in this syllabus.</p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setModalError(null);
                        setIsAddUnitModalOpen(true);
                      }}
                      className="mt-3 text-xs"
                    >
                      + Add First Unit
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedCurriculum.units.map((unit) => {
                      const isUnitOpen = Boolean(expandedUnits[unit.id]);

                      return (
                        <div
                          key={unit.id}
                          className="rounded-xl border border-slate-200 overflow-hidden shadow-2xs transition"
                        >
                          {/* Unit Header */}
                          <div
                            onClick={() => toggleUnit(unit.id)}
                            className="p-3.5 bg-slate-50 hover:bg-slate-100/80 cursor-pointer flex items-center justify-between gap-3 select-none"
                          >
                            <div className="flex items-center gap-2.5">
                              {isUnitOpen ? (
                                <ChevronDown className="w-4 h-4 text-purple-600" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-400" />
                              )}
                              <div>
                                <span className="font-extrabold text-xs text-slate-900">{unit.title}</span>
                                <span className="text-[11px] text-slate-400 ml-2">
                                  ({unit.code} • {unit.estimatedTeachingHours} hrs)
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <span className="text-[11px] font-bold text-slate-500">
                                {unit.chapters.length} chapter{unit.chapters.length === 1 ? '' : 's'}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setModalError(null);
                                  setTargetUnitId(unit.id);
                                  setIsAddChapterModalOpen(true);
                                }}
                                className="text-xs h-6 px-2"
                              >
                                + Chapter
                              </Button>
                            </div>
                          </div>

                          {/* Unit Contents (Chapters) */}
                          {isUnitOpen && (
                            <div className="p-3.5 bg-white space-y-3 border-t border-slate-100">
                              {unit.description && (
                                <p className="text-xs text-slate-500 italic pb-1">{unit.description}</p>
                              )}

                              {unit.chapters.length === 0 ? (
                                <div className="p-4 rounded-lg bg-slate-50 text-center text-xs text-slate-400">
                                  No chapters added yet in this unit.
                                </div>
                              ) : (
                                <div className="space-y-3 pl-2 border-l-2 border-purple-200">
                                  {unit.chapters.map((chap) => {
                                    const isChapOpen = Boolean(expandedChapters[chap.id]);

                                    return (
                                      <div
                                        key={chap.id}
                                        className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-2xs"
                                      >
                                        {/* Chapter Header */}
                                        <div
                                          onClick={() => toggleChapter(chap.id)}
                                          className="p-3 bg-slate-50/60 hover:bg-slate-100/60 cursor-pointer flex items-center justify-between gap-3 select-none"
                                        >
                                          <div className="flex items-center gap-2">
                                            {isChapOpen ? (
                                              <ChevronDown className="w-3.5 h-3.5 text-purple-600" />
                                            ) : (
                                              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                            )}
                                            <span className="font-extrabold text-xs text-slate-800">
                                              {chap.title}
                                            </span>
                                            <span className="text-[11px] text-slate-400">
                                              ({chap.estimatedTeachingHours} hrs)
                                            </span>
                                          </div>

                                          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                            <span className="text-[11px] text-slate-500 font-medium">
                                              {chap.topics.length} topic{chap.topics.length === 1 ? '' : 's'}
                                            </span>
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() => {
                                                setModalError(null);
                                                setTargetUnitId(unit.id);
                                                setTargetChapterId(chap.id);
                                                setIsAddTopicModalOpen(true);
                                              }}
                                              className="text-xs h-6 px-2"
                                            >
                                              + Topic
                                            </Button>
                                          </div>
                                        </div>

                                        {/* Chapter Topics */}
                                        {isChapOpen && (
                                          <div className="p-3 space-y-3 border-t border-slate-100">
                                            {chap.topics.length === 0 ? (
                                              <p className="text-xs text-slate-400 italic">No topics created.</p>
                                            ) : (
                                              <div className="space-y-3">
                                                {chap.topics.map((tp) => (
                                                  <div
                                                    key={tp.id}
                                                    className="p-3 rounded-xl bg-slate-50/70 border border-slate-200 space-y-2.5"
                                                  >
                                                    {/* Topic Header & Progress State */}
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                      <div>
                                                        <h4 className="font-extrabold text-xs text-slate-900">
                                                          {tp.title}
                                                        </h4>
                                                        <p className="text-[11px] text-slate-500">{tp.description}</p>
                                                      </div>

                                                      <div className="flex items-center gap-2 shrink-0">
                                                        <Select
                                                          value={tp.progressStatus || 'planned'}
                                                          onChange={(e) =>
                                                            handleTopicProgressChange(
                                                              tp.id,
                                                              e.target.value as TeachingProgressStatus
                                                            )
                                                          }
                                                          className="text-[11px] h-6 font-bold w-28"
                                                        >
                                                          <option value="planned">Planned</option>
                                                          <option value="in_progress">In Progress</option>
                                                          <option value="completed">Completed</option>
                                                          <option value="reviewed">Reviewed</option>
                                                        </Select>

                                                        <Button
                                                          variant="outline"
                                                          size="sm"
                                                          onClick={() => {
                                                            setModalError(null);
                                                            setTargetUnitId(unit.id);
                                                            setTargetChapterId(chap.id);
                                                            setTargetTopicId(tp.id);
                                                            setIsAddLOModalOpen(true);
                                                          }}
                                                          className="text-[11px] h-6 px-2"
                                                        >
                                                          + LO
                                                        </Button>
                                                      </div>
                                                    </div>

                                                    {/* Keywords */}
                                                    {tp.keywords.length > 0 && (
                                                      <div className="flex flex-wrap gap-1">
                                                        {tp.keywords.map((k, i) => (
                                                          <span
                                                            key={i}
                                                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] bg-slate-200/60 text-slate-600 font-semibold"
                                                          >
                                                            <Tag className="w-2.5 h-2.5 text-slate-400" />
                                                            {k}
                                                          </span>
                                                        ))}
                                                      </div>
                                                    )}

                                                    {/* Learning Objectives List */}
                                                    <div className="space-y-1.5 pt-1">
                                                      <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
                                                        Structured Learning Objectives ({tp.learningObjectives.length})
                                                      </span>

                                                      {tp.learningObjectives.length === 0 ? (
                                                        <p className="text-[11px] text-slate-400 italic">
                                                          No competencies defined yet. Click + LO to add.
                                                        </p>
                                                      ) : (
                                                        <div className="space-y-1.5">
                                                          {tp.learningObjectives.map((lo) => (
                                                            <div
                                                              key={lo.id}
                                                              className="p-2 rounded-lg bg-white border border-slate-200 flex items-start justify-between gap-3 text-xs"
                                                            >
                                                              <div className="space-y-0.5">
                                                                <div className="flex items-center gap-2">
                                                                  <span className="font-extrabold text-slate-800 text-[11px]">
                                                                    {lo.code}
                                                                  </span>
                                                                  <span
                                                                    className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${getBloomBadgeColor(
                                                                      lo.bloomLevel
                                                                    )}`}
                                                                  >
                                                                    {lo.bloomLevel}
                                                                  </span>
                                                                </div>
                                                                <p className="text-slate-600 text-[11px]">{lo.description}</p>
                                                              </div>
                                                            </div>
                                                          ))}
                                                        </div>
                                                      )}
                                                    </div>
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-slate-800 text-base">Select a Curriculum</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Choose a course framework from the left list to review its hierarchical unit structure, competencies, and learning objectives.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ==========================================
          MODAL 1: CREATE MASTER CURRICULUM
         ========================================== */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setModalError(null);
          setIsCreateModalOpen(false);
        }}
        title="Create New Curriculum Framework"
        size="md"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{modalError}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Class / Grade <span className="text-rose-500">*</span>
              </label>
              <Select
                value={formClassId}
                onChange={(e) => setFormClassId(e.target.value)}
                className="w-full text-xs font-bold"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Subject <span className="text-rose-500">*</span>
              </label>
              <Select
                value={formSubjectId}
                onChange={(e) => setFormSubjectId(e.target.value)}
                className="w-full text-xs font-bold"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Curriculum Title <span className="text-rose-500">*</span>
            </label>
            <Input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Grade 10 AP Biology: Molecular Genetics & Inquiry"
              className="w-full text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Scope & Overview Description</label>
            <textarea
              rows={3}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Describe pedagogical goals, prerequisite mastery, laboratory integrations..."
              className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateCurriculum}>
              Create Framework Draft
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 2: ADD UNIT
         ========================================== */}
      <Modal
        isOpen={isAddUnitModalOpen}
        onClose={() => {
          setModalError(null);
          setIsAddUnitModalOpen(false);
        }}
        title="Add Curriculum Unit Module"
        size="md"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{modalError}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Unit Title <span className="text-rose-500">*</span>
            </label>
            <Input
              type="text"
              value={unitTitle}
              onChange={(e) => setUnitTitle(e.target.value)}
              placeholder="e.g. Unit 3: Cellular Respiration & Photosynthesis"
              className="w-full text-xs font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit Code</label>
              <Input
                type="text"
                value={unitCode}
                onChange={(e) => setUnitCode(e.target.value)}
                placeholder="e.g. UNIT-BIO-03"
                className="w-full text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Hours</label>
              <Input
                type="number"
                value={unitHours}
                onChange={(e) => setUnitHours(Number(e.target.value))}
                className="w-full text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Unit Description</label>
            <textarea
              rows={2}
              value={unitDesc}
              onChange={(e) => setUnitDesc(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsAddUnitModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddUnitSubmit}>
              Add Unit
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 3: ADD CHAPTER
         ========================================== */}
      <Modal
        isOpen={isAddChapterModalOpen}
        onClose={() => {
          setModalError(null);
          setIsAddChapterModalOpen(false);
        }}
        title="Add Chapter to Unit"
        size="md"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{modalError}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Chapter Title <span className="text-rose-500">*</span>
            </label>
            <Input
              type="text"
              value={chapTitle}
              onChange={(e) => setChapTitle(e.target.value)}
              placeholder="e.g. Chapter 2: The Krebs Cycle & ATP Synthesis"
              className="w-full text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Hours</label>
            <Input
              type="number"
              value={chapHours}
              onChange={(e) => setChapHours(Number(e.target.value))}
              className="w-full text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Chapter Description</label>
            <textarea
              rows={2}
              value={chapDesc}
              onChange={(e) => setChapDesc(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsAddChapterModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddChapterSubmit}>
              Add Chapter
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 4: ADD TOPIC
         ========================================== */}
      <Modal
        isOpen={isAddTopicModalOpen}
        onClose={() => {
          setModalError(null);
          setIsAddTopicModalOpen(false);
        }}
        title="Add Topic to Chapter"
        size="md"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{modalError}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Topic Title <span className="text-rose-500">*</span>
            </label>
            <Input
              type="text"
              value={topTitle}
              onChange={(e) => setTopTitle(e.target.value)}
              placeholder="e.g. Topic 2.1: Mitochondrial Electron Transport Chain"
              className="w-full text-xs font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Keywords (comma-separated)
            </label>
            <Input
              type="text"
              value={topKeywords}
              onChange={(e) => setTopKeywords(e.target.value)}
              placeholder="e.g. ATP, chemiosmosis, gradient, NADH"
              className="w-full text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Hours</label>
            <Input
              type="number"
              value={topHours}
              onChange={(e) => setTopHours(Number(e.target.value))}
              className="w-full text-xs"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsAddTopicModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddTopicSubmit}>
              Add Topic
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 5: ADD LEARNING OBJECTIVE
         ========================================== */}
      <Modal
        isOpen={isAddLOModalOpen}
        onClose={() => {
          setModalError(null);
          setIsAddLOModalOpen(false);
        }}
        title="Add Structured Learning Objective"
        size="md"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{modalError}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Objective Code</label>
              <Input
                type="text"
                value={loCode}
                onChange={(e) => setLoCode(e.target.value)}
                placeholder="e.g. LO-BIO-10.2.1"
                className="w-full text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Bloom&apos;s Taxonomy Level <span className="text-rose-500">*</span>
              </label>
              <Select
                value={loBloom}
                onChange={(e) => setLoBloom(e.target.value as BloomTaxonomyLevel)}
                className="w-full text-xs font-bold"
              >
                <option value="Remember">1. Remember (Recall)</option>
                <option value="Understand">2. Understand (Explain)</option>
                <option value="Apply">3. Apply (Execute)</option>
                <option value="Analyze">4. Analyze (Differentiate)</option>
                <option value="Evaluate">5. Evaluate (Judge/Verify)</option>
                <option value="Create">6. Create (Design/Formulate)</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Measurable Competency Statement <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={loDesc}
              onChange={(e) => setLoDesc(e.target.value)}
              placeholder="e.g. Explain how the proton gradient across the inner mitochondrial membrane drives ATP synthase..."
              className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsAddLOModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddLOSubmit}>
              Save Objective
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 6: BULK JSON IMPORT WITH PREVIEW
         ========================================== */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Bulk Import Curriculum JSON"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Paste structured JSON containing curriculum modules, units, chapters, topics, and Bloom&apos;s learning objectives.
          </p>

          <textarea
            rows={8}
            value={importJsonText}
            onChange={(e) => setImportJsonText(e.target.value)}
            placeholder={`[
  {
    "classId": "cls_g07",
    "subjectId": "sub_math",
    "title": "Grade 7 Foundations of Algebra",
    "units": [
      {
        "title": "Unit 1: Linear Equations",
        "chapters": [
          {
            "title": "Chapter 1: One-Step Equations",
            "topics": [
              {
                "title": "Topic 1.1: Inverse Operations",
                "keywords": ["variable", "balance"],
                "learningObjectives": [
                  {
                    "code": "LO-MATH-7.1.1",
                    "description": "Solve one-step linear equations.",
                    "bloomLevel": "Apply"
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
]`}
            className="w-full p-3 font-mono text-xs border border-slate-200 rounded-xl bg-slate-50 focus:ring-2 focus:ring-purple-500 focus:outline-none"
          />

          {importValidationResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs ${
                importValidationResult.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="font-bold mb-1">
                {importValidationResult.valid ? 'Validation Passed' : 'Validation Errors'}
              </div>
              {importValidationResult.errors?.length > 0 && (
                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                  {importValidationResult.errors.map((err: string, i: number) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
              {importValidationResult.valid && (
                <div className="text-[11px] space-y-0.5">
                  <p>Ready to import {importValidationResult.summary?.totalRecords} curriculum record(s).</p>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={handleValidateImport}>
              Validate Dry Run
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsImportModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={!importValidationResult?.valid}
                onClick={handleExecuteImport}
              >
                Execute Import
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 7: IN-APP PUBLISH / ARCHIVE CONFIRMATION
         ========================================== */}
      <Modal
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.type === 'publish' ? 'Publish Curriculum Version' : 'Archive Curriculum Framework'}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            {confirmAction?.type === 'publish' ? (
              <>
                Publish <strong className="text-slate-900">&quot;{confirmAction.curriculum.title}&quot;</strong>? This
                will designate it as the active standard syllabus for teachers and timetable planning.
              </>
            ) : (
              <>
                Archive <strong className="text-slate-900">&quot;{confirmAction?.curriculum.title}&quot;</strong>? It will
                remain preserved in institutional history as a read-only reference.
              </>
            )}
          </p>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmAction?.type === 'publish' ? 'primary' : 'danger'}
              size="sm"
              onClick={handleConfirmCurriculumAction}
            >
              {confirmAction?.type === 'publish' ? 'Confirm & Publish' : 'Confirm Archive'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

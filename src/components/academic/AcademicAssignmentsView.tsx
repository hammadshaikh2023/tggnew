import React, { useState, useEffect, useMemo } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  BookOpen,
  School,
  ArrowRight,
  RefreshCw,
  Edit2,
  Trash2,
  Download,
  Upload,
  Clock,
  ChevronRight,
  ChevronDown,
  UserX,
  ShieldAlert,
  HelpCircle,
  X,
  History,
  FileSpreadsheet,
  Check,
  AlertCircle,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useToast } from '../ui/Toast';
import { UserSession } from '../../types/auth';
import {
  TeacherAcademicAssignmentModel,
  TeacherAcademicAssignmentType,
  TeacherWorkloadSummary,
  ClassCoverageItem,
  SubjectCoverageSummary,
  AssignmentConflict,
  ClassModel,
  SectionModel,
  SubjectModel,
  AcademicYearModel,
} from '../../types/academic';
import { Teacher } from '../../types/teacher';
import { academicAssignmentService } from '../../services/academic/academicAssignmentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { teacherService } from '../../services/teachers/teacherService';

interface BulkSubjectConfigState {
  selected: boolean;
  isRequired: boolean;
  weeklyPeriods: number;
  maxMarks: number;
  passMarks: number;
  creditWeight: number;
  gradingMethod: 'percentage' | 'gpa' | 'letter_grade' | 'pass_fail';
}

interface AcademicAssignmentsViewProps {
  session: UserSession;
  onNavigateToCurriculum?: (classId?: string, subjectId?: string) => void;
  onNavigateToClasses?: () => void;
}

type AssignmentTab = 'workload' | 'coverage' | 'subjects' | 'conflicts' | 'history';

export const AcademicAssignmentsView: React.FC<AcademicAssignmentsViewProps> = ({
  session,
  onNavigateToCurriculum,
  onNavigateToClasses,
}) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<AssignmentTab>('workload');
  const [assignments, setAssignments] = useState<TeacherAcademicAssignmentModel[]>([]);
  const [workloads, setWorkloads] = useState<TeacherWorkloadSummary[]>([]);
  const [subjectCoverages, setSubjectCoverages] = useState<SubjectCoverageSummary[]>([]);
  const [conflicts, setConflicts] = useState<AssignmentConflict[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYearModel[]>([]);
  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [sections, setSections] = useState<SectionModel[]>([]);
  const [subjects, setSubjects] = useState<SubjectModel[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  // Filters
  const [selectedYearId, setSelectedYearId] = useState<string>('ay_2026_2027');
  const [selectedCampusId, setSelectedCampusId] = useState<string>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('cls_g10');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec_10a');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals state
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isChangeModalOpen, setIsChangeModalOpen] = useState(false);
  const [isBulkConfigModalOpen, setIsBulkConfigModalOpen] = useState(false);
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<TeacherAcademicAssignmentModel | null>(null);

  // Assignment Form State
  const [formTeacherId, setFormTeacherId] = useState<string>('');
  const [formClassId, setFormClassId] = useState<string>('cls_g10');
  const [formSectionId, setFormSectionId] = useState<string>('sec_10a');
  const [formSubjectId, setFormSubjectId] = useState<string>('sub_math');
  const [formAssignmentType, setFormAssignmentType] = useState<TeacherAcademicAssignmentType>('subject_teacher');
  const [formWeeklyPeriods, setFormWeeklyPeriods] = useState<number>(5);
  const [formNotes, setFormNotes] = useState<string>('');
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [formWarnings, setFormWarnings] = useState<string[]>([]);

  // Change Assignment State
  const [changeNewTeacherId, setChangeNewTeacherId] = useState<string>('');
  const [changeEffectiveDate, setChangeEffectiveDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [changeReason, setChangeReason] = useState<string>('Faculty reassignment & scheduling adjustment');
  const [changeError, setChangeError] = useState<string | null>(null);

  // End Assignment State
  const [endReason, setEndReason] = useState<string>('Term completed / Schedule reallocated');

  // Bulk Config State
  const [bulkClassId, setBulkClassId] = useState<string>('cls_g10');
  const [bulkSelectedSubjects, setBulkSelectedSubjects] = useState<Record<string, BulkSubjectConfigState>>({});
  const [bulkError, setBulkError] = useState<string | null>(null);

  const reloadData = () => {
    const orgId = session?.organizationId || 'org_the_great_garden';
    const ayList = academicYearService.getAcademicYears(orgId);
    setAcademicYears(ayList);

    const activeAy = ayList.find((y) => y.isCurrent) || ayList[0];
    const validSelectedYear = ayList.some((y) => y.id === selectedYearId)
      ? selectedYearId
      : activeAy?.id || 'ay_2026_2027';
    if (validSelectedYear !== selectedYearId && ayList.length > 0) {
      setSelectedYearId(validSelectedYear);
    }

    const asgs = academicAssignmentService.getAssignments({
      organizationId: orgId,
      campusId: selectedCampusId,
      academicYearId: validSelectedYear,
      searchQuery,
    });
    setAssignments(asgs);

    const wloads = academicAssignmentService.getTeacherWorkloadSummaries(
      validSelectedYear,
      selectedCampusId !== 'all' ? selectedCampusId : undefined
    );
    setWorkloads(wloads);

    const subCov = academicAssignmentService.getSubjectCoverageSummaries(
      validSelectedYear,
      selectedCampusId !== 'all' ? selectedCampusId : undefined
    );
    setSubjectCoverages(subCov);

    const confList = academicAssignmentService.getAllConflicts(
      validSelectedYear,
      selectedCampusId !== 'all' ? selectedCampusId : undefined
    );
    setConflicts(confList);

    const loadedClasses = classSectionService.getClasses();
    const loadedSections = classSectionService.getSections();
    const loadedSubjects = subjectService.getSubjects();
    setClasses(loadedClasses);
    setSections(loadedSections);
    setSubjects(loadedSubjects);
    setTeachers(teacherService.getAllTeachers());

    if (loadedClasses.length > 0 && !loadedClasses.some((c) => c.id === selectedClassId)) {
      const nextClsId = loadedClasses[0].id;
      setSelectedClassId(nextClsId);
      const firstSec = loadedSections.find((s) => s.classId === nextClsId);
      setSelectedSectionId(firstSec?.id || '');
    } else if (loadedSections.length > 0 && selectedSectionId) {
      const belongs = loadedSections.some((s) => s.id === selectedSectionId && s.classId === selectedClassId);
      if (!belongs) {
        const firstSec = loadedSections.find((s) => s.classId === selectedClassId);
        setSelectedSectionId(firstSec?.id || '');
      }
    }

    if (loadedClasses.length > 0 && !loadedClasses.some((c) => c.id === formClassId)) {
      const nextClsId = loadedClasses[0].id;
      setFormClassId(nextClsId);
      const firstSec = loadedSections.find((s) => s.classId === nextClsId);
      setFormSectionId(firstSec?.id || '');
    } else if (loadedSections.length > 0 && formSectionId) {
      const belongs = loadedSections.some((s) => s.id === formSectionId && s.classId === formClassId);
      if (!belongs) {
        const firstSec = loadedSections.find((s) => s.classId === formClassId);
        setFormSectionId(firstSec?.id || '');
      }
    }

    if (loadedSubjects.length > 0 && !loadedSubjects.some((s) => s.id === formSubjectId)) {
      setFormSubjectId(loadedSubjects[0].id);
    }
  };

  useEffect(() => {
    reloadData();
    const unsubscribeAsg = academicAssignmentService.subscribe(reloadData);
    const unsubscribeClass = classSectionService.subscribe(reloadData);
    const unsubscribeSub = subjectService.subscribe(reloadData);

    return () => {
      unsubscribeAsg();
      unsubscribeClass();
      unsubscribeSub();
    };
  }, [selectedYearId, selectedCampusId, searchQuery]);

  // Active AY info
  const currentAcademicYear = useMemo(() => {
    return academicYears.find((y) => y.id === selectedYearId) || academicYears.find((y) => y.isCurrent) || academicYears[0];
  }, [academicYears, selectedYearId]);

  // Selected Class Sections
  const availableSectionsForClass = useMemo(() => {
    return sections.filter((s) => s.classId === selectedClassId);
  }, [sections, selectedClassId]);

  // Class Coverage calculation
  const classCoverageList: ClassCoverageItem[] = useMemo(() => {
    if (!selectedClassId || !selectedSectionId) return [];
    return academicAssignmentService.getClassCoverage(
      selectedYearId || 'ay_2026_2027',
      selectedCampusId !== 'all' ? selectedCampusId : 'campus_tgg_main',
      selectedClassId,
      selectedSectionId
    );
  }, [selectedYearId, selectedCampusId, selectedClassId, selectedSectionId, assignments]);

  // Selected Section Object
  const currentSection = useMemo(() => {
    return sections.find((s) => s.id === selectedSectionId);
  }, [sections, selectedSectionId]);

  // Initialize Bulk Config options
  const handleOpenBulkConfig = (classId?: string) => {
    const targetClassId = classId || selectedClassId || (classes[0]?.id ?? 'cls_g10');
    setBulkClassId(targetClassId);
    setBulkError(null);

    const existingConfigs = subjectService.getClassSubjectConfigs({
      academicYearId: selectedYearId,
      classId: targetClassId,
    });

    const initMap: { [id: string]: BulkSubjectConfigState } = {};
    subjects.forEach((s) => {
      const existing = existingConfigs.find((c) => c.subjectId === s.id);
      initMap[s.id] = {
        selected: Boolean(existing),
        isRequired: existing ? existing.isRequired : true,
        weeklyPeriods: existing ? existing.weeklyPeriods : s.defaultWeeklyPeriods || 4,
        maxMarks: existing ? existing.maxMarks : s.defaultMaxMarks || 100,
        passMarks: existing ? existing.passMarks : s.defaultPassMarks || 40,
        creditWeight: existing ? existing.creditWeight : s.defaultCreditWeight || 3.0,
        gradingMethod: existing ? existing.gradingMethod : s.gradingMethod || 'percentage',
      };
    });
    setBulkSelectedSubjects(initMap);
    setIsBulkConfigModalOpen(true);
  };

  const handleSaveBulkConfig = () => {
    setBulkError(null);
    const subjectsToSave = (Object.entries(bulkSelectedSubjects) as [string, BulkSubjectConfigState][])
      .filter(([_, data]) => data.selected)
      .map(([subjectId, data]) => ({
        subjectId,
        isRequired: data.isRequired,
        weeklyPeriods: Number(data.weeklyPeriods),
        maxMarks: Number(data.maxMarks),
        passMarks: Number(data.passMarks),
        creditWeight: Number(data.creditWeight),
        gradingMethod: data.gradingMethod,
      }));

    if (subjectsToSave.length === 0) {
      setBulkError('Please select at least one subject to configure for this grade.');
      return;
    }

    const result = academicAssignmentService.bulkConfigureClassSubjects(
      {
        campusId: selectedCampusId !== 'all' ? selectedCampusId : 'campus_tgg_main',
        academicYearId: selectedYearId,
        classId: bulkClassId,
        subjects: subjectsToSave,
      },
      session
    );

    if (result.success) {
      setIsBulkConfigModalOpen(false);
      toast.success('Subjects Configured', `${result.configuredCount} class-subject mapping(s) saved.`);
      reloadData();
    } else {
      const msg = result.errors?.join(' • ') || 'Unable to save class configuration.';
      setBulkError(msg);
      toast.error('Configuration Error', msg);
    }
  };

  // Handle Form Submission
  const handleCreateAssignment = (overrideWarning = false) => {
    setFormErrors([]);
    setFormWarnings([]);

    if (!formTeacherId) {
      setFormErrors(['Please select a faculty member.']);
      return;
    }
    if (!formClassId) {
      setFormErrors(['Please select a target class.']);
      return;
    }
    if (!formSectionId) {
      setFormErrors(['Please select a section. Add a section to this grade first if none exist.']);
      return;
    }
    if (formAssignmentType === 'subject_teacher' && !formSubjectId) {
      setFormErrors(['Please select a subject for subject teacher assignment.']);
      return;
    }

    const sec = sections.find((s) => s.id === formSectionId);
    const campusId = sec?.campusId || 'campus_tgg_main';

    const result = academicAssignmentService.createAssignment(
      {
        campusId,
        academicYearId: selectedYearId,
        classId: formClassId,
        sectionId: formSectionId,
        subjectId: formAssignmentType === 'subject_teacher' ? formSubjectId : undefined,
        teacherId: formTeacherId,
        assignmentType: formAssignmentType,
        weeklyPeriods: Number(formWeeklyPeriods),
        notes: formNotes,
      },
      session,
      overrideWarning
    );

    if (result.success) {
      setIsAssignModalOpen(false);
      setFormNotes('');
      toast.success('Faculty Assigned', `${result.assignment?.teacherName || 'Teacher'} has been allocated.`);
      reloadData();
    } else {
      if (result.errors && result.errors.length > 0) {
        setFormErrors(result.errors);
      }
      if (result.warnings && result.warnings.length > 0) {
        setFormWarnings(result.warnings);
      }
    }
  };

  const handleChangeTeacherSubmit = () => {
    setChangeError(null);
    if (!selectedAssignment) return;
    if (!changeNewTeacherId) {
      setChangeError('Please select a replacement teacher.');
      return;
    }
    if (!changeReason.trim()) {
      setChangeError('Please enter a reason for reassignment.');
      return;
    }

    const result = academicAssignmentService.changeTeacherAssignment(
      selectedAssignment.id,
      {
        newTeacherId: changeNewTeacherId,
        effectiveDate: changeEffectiveDate,
        reason: changeReason,
      },
      session
    );

    if (result.success) {
      setIsChangeModalOpen(false);
      setSelectedAssignment(null);
      toast.success('Faculty Reassigned', `Updated teacher to ${result.newAssignment?.teacherName || 'new instructor'}.`);
      reloadData();
    } else {
      const msg = result.errors?.join(' • ') || 'Unable to replace faculty.';
      setChangeError(msg);
      toast.error('Reassignment Blocked', msg);
    }
  };

  const handleEndAssignmentSubmit = () => {
    if (!selectedAssignment) return;

    const ok = academicAssignmentService.endAssignment(selectedAssignment.id, endReason, session);
    if (ok) {
      setIsEndModalOpen(false);
      setSelectedAssignment(null);
      toast.success('Assignment Ended', 'The historical allocation has been marked as concluded.');
      reloadData();
    }
  };

  // Dashboard Stats Calculations
  const stats = useMemo(() => {
    const activeFacultyCount = teachers.filter((t) => t.employmentStatus === 'Active').length;
    const assignedTeacherIds = new Set(assignments.filter((a) => a.status === 'active').map((a) => a.teacherId));
    const assignedFacultyCount = assignedTeacherIds.size;
    const unassignedFacultyCount = Math.max(0, activeFacultyCount - assignedFacultyCount);

    const totalClassesCount = classes.length;
    const totalSectionsCount = sections.length;
    const totalSubjectsCount = subjects.length;

    // Subject configs count
    const allConfigs = subjectService.getClassSubjectConfigs({ academicYearId: selectedYearId });
    const configuredClassIds = new Set(allConfigs.map((c) => c.classId));
    const classesCompleteCount = configuredClassIds.size;
    const classesMissingCount = Math.max(0, totalClassesCount - classesCompleteCount);

    // Unassigned sections
    const activeClassTeacherSecIds = new Set(
      assignments.filter((a) => a.status === 'active' && a.assignmentType === 'class_teacher').map((a) => a.sectionId)
    );
    const unassignedSectionsCount = sections.filter((s) => !activeClassTeacherSecIds.has(s.id)).length;

    return {
      activeFacultyCount,
      assignedFacultyCount,
      unassignedFacultyCount,
      totalClassesCount,
      totalSectionsCount,
      totalSubjectsCount,
      classesCompleteCount,
      classesMissingCount,
      unassignedSectionsCount,
      conflictsCount: conflicts.length,
    };
  }, [teachers, assignments, classes, sections, subjects, conflicts, selectedYearId]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header & Scope Ribbon */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold uppercase tracking-wider">
              Phase 7C Active
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-600">
              {currentAcademicYear?.name || '2026–2027'} Academic Allocation
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-emerald-600" />
            Faculty Academic & Homeroom Assignments
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Contextual subject allocations, class teachers, weekly teaching loads, and conflict protection.
          </p>
        </div>

        {/* Global Controls & Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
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

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleOpenBulkConfig()}
            leftIcon={<Layers className="w-4 h-4 text-emerald-600" />}
          >
            Configure Subjects
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormErrors([]);
              setFormWarnings([]);
              setIsAssignModalOpen(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Assign Teacher
          </Button>
        </div>
      </div>

      {/* KPI Stats Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Faculty</span>
            <span className="p-1 rounded-md bg-blue-50 text-blue-600">
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-black text-slate-900 mt-1">{stats.activeFacultyCount}</p>
          <div className="flex items-center gap-1.5 mt-1 text-[11px] font-medium text-emerald-600">
            <span>{stats.assignedFacultyCount} allocated</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-400">{stats.unassignedFacultyCount} idle</span>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Classes & Secs</span>
            <span className="p-1 rounded-md bg-emerald-50 text-emerald-600">
              <School className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-black text-slate-900 mt-1">
            {stats.totalClassesCount} / {stats.totalSectionsCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {stats.unassignedSectionsCount > 0 ? (
              <span className="text-amber-600 font-bold">{stats.unassignedSectionsCount} missing class teacher</span>
            ) : (
              <span className="text-emerald-600 font-bold">100% homerooms assigned</span>
            )}
          </p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Master Subjects</span>
            <span className="p-1 rounded-md bg-purple-50 text-purple-600">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-black text-slate-900 mt-1">{stats.totalSubjectsCount}</p>
          <p className="text-[11px] text-purple-700 font-semibold mt-1">Universal Catalog</p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Subject Config</span>
            <span className="p-1 rounded-md bg-teal-50 text-teal-600">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-black text-slate-900 mt-1">
            {stats.classesCompleteCount} <span className="text-xs font-normal text-slate-400">/ {stats.totalClassesCount}</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {stats.classesMissingCount > 0 ? (
              <span className="text-amber-600 font-bold">{stats.classesMissingCount} classes pending</span>
            ) : (
              <span className="text-emerald-600 font-bold">All classes mapped</span>
            )}
          </p>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Allocations</span>
            <span className="p-1 rounded-md bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-black text-slate-900 mt-1">
            {assignments.filter((a) => a.status === 'active').length}
          </p>
          <p className="text-[11px] text-indigo-700 font-semibold mt-1">Active Roles</p>
        </div>

        <div className={`p-3.5 rounded-xl border shadow-2xs ${stats.conflictsCount > 0 ? 'bg-rose-50/70 border-rose-200' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Conflicts</span>
            <span className={`p-1 rounded-md ${stats.conflictsCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'}`}>
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className={`text-xl font-black mt-1 ${stats.conflictsCount > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
            {stats.conflictsCount}
          </p>
          <p className="text-[11px] mt-1 font-semibold">
            {stats.conflictsCount > 0 ? (
              <button
                onClick={() => setActiveTab('conflicts')}
                className="text-rose-700 hover:underline flex items-center gap-1"
              >
                Review alerts <ArrowRight className="w-3 h-3" />
              </button>
            ) : (
              <span className="text-emerald-600">Clean Schedule</span>
            )}
          </p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-px">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('workload')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-xl transition border-b-2 -mb-px ${
              activeTab === 'workload'
                ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50 shadow-2xs'
                : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Faculty Workload & Roster ({workloads.length})
          </button>

          <button
            onClick={() => setActiveTab('coverage')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-xl transition border-b-2 -mb-px ${
              activeTab === 'coverage'
                ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50 shadow-2xs'
                : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <School className="w-4 h-4" />
            Class & Homeroom Coverage
          </button>

          <button
            onClick={() => setActiveTab('subjects')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-xl transition border-b-2 -mb-px ${
              activeTab === 'subjects'
                ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50 shadow-2xs'
                : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Subject Coverage Matrix ({subjectCoverages.length})
          </button>

          <button
            onClick={() => setActiveTab('conflicts')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-xl transition border-b-2 -mb-px ${
              activeTab === 'conflicts'
                ? 'border-rose-600 text-rose-900 bg-rose-50/50 shadow-2xs'
                : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className={`w-4 h-4 ${conflicts.length > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
            Conflicts & Verification ({conflicts.length})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-xl transition border-b-2 -mb-px ${
              activeTab === 'history'
                ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50 shadow-2xs'
                : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <History className="w-4 h-4" />
            Assignment History Log
          </button>
        </div>

        {/* Quick Search */}
        <div className="relative w-full sm:w-64 pb-2 sm:pb-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search faculty, subjects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* ==========================================
          TAB 1: FACULTY WORKLOAD & ROSTER
         ========================================== */}
      {activeTab === 'workload' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="text-xs text-slate-600">
              Showing total weekly teaching periods, primary class teacher roles, and assigned subjects for{' '}
              <span className="font-bold text-slate-900">{workloads.length} faculty members</span>.
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Optimal (≤ 24 p/w)
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Heavy (25–28 p/w)
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Overload (&gt; 28 p/w)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {workloads.map((w) => {
              const isOverloaded = w.totalWeeklyPeriods > 28;
              const isHeavy = w.totalWeeklyPeriods >= 25 && w.totalWeeklyPeriods <= 28;

              return (
                <div
                  key={w.teacherId}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {w.avatarUrl ? (
                          <img
                            src={w.avatarUrl}
                            alt={w.teacherName}
                            className="w-11 h-11 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
                            {w.teacherName.substring(0, 2)}
                          </div>
                        )}
                        <div>
                          <h3 className="font-extrabold text-sm text-slate-900 leading-snug">{w.teacherName}</h3>
                          <p className="text-[11px] text-slate-500">{w.teacherCode} • {w.departmentName || 'General Faculty'}</p>
                        </div>
                      </div>

                      <Badge
                        variant={
                          w.status === 'Active'
                            ? 'emerald'
                            : w.status === 'On Leave'
                            ? 'amber'
                            : 'slate'
                        }
                      >
                        {w.status}
                      </Badge>
                    </div>

                    {/* Workload Metric Bar */}
                    <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-slate-700">Weekly Teaching Load</span>
                        <span
                          className={`font-black ${
                            isOverloaded
                              ? 'text-rose-600'
                              : isHeavy
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {w.totalWeeklyPeriods} periods / week
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isOverloaded
                              ? 'bg-rose-500'
                              : isHeavy
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, (w.totalWeeklyPeriods / 30) * 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Class Teacher Badge if assigned */}
                    {w.classTeacherSections.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {w.classTeacherSections.map((sec) => (
                          <span
                            key={sec.sectionId}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200"
                          >
                            <School className="w-3 h-3 text-purple-600" />
                            {sec.role} Class Teacher: {sec.className} ({sec.sectionName})
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Assigned Subjects & Sections List */}
                    <div className="mt-3 space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Assigned Subjects</p>
                      {w.assignedSubjects.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {w.assignedSubjects.map((sub) => (
                            <span
                              key={sub.subjectId}
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold"
                            >
                              {sub.subjectName}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No subject allocations in this term.</p>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 font-medium">
                      {w.totalAssignmentsCount} active role{w.totalAssignmentsCount === 1 ? '' : 's'}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFormTeacherId(w.teacherId);
                        setIsAssignModalOpen(true);
                      }}
                      className="text-xs h-7 px-2.5"
                    >
                      + Add Assignment
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 2: CLASS & HOMEROOM COVERAGE
         ========================================== */}
      {activeTab === 'coverage' && (
        <div className="space-y-5">
          {/* Class and Section Pickers */}
          <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Class:</span>
              <Select
                value={selectedClassId}
                onChange={(e) => {
                  const nextClassId = e.target.value;
                  setSelectedClassId(nextClassId);
                  const firstSec = sections.find((s) => s.classId === nextClassId);
                  setSelectedSectionId(firstSec ? firstSec.id : '');
                }}
                className="text-xs font-bold w-44"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Section:</span>
              <Select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                className="text-xs font-bold w-56"
              >
                {availableSectionsForClass.length === 0 ? (
                  <option value="">No sections configured</option>
                ) : (
                  availableSectionsForClass.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))
                )}
              </Select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenBulkConfig(selectedClassId)}
              leftIcon={<Edit2 className="w-3.5 h-3.5" />}
              className="text-xs"
            >
              Edit Class Subjects
            </Button>
          </div>

          {availableSectionsForClass.length === 0 ? (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
              <h3 className="text-sm font-bold text-amber-950">No Sections Found for Selected Grade</h3>
              <p className="text-xs text-amber-800 max-w-md mx-auto">
                This grade level does not have active sections configured for the current academic session yet.
              </p>
              {onNavigateToClasses && (
                <Button variant="outline" size="sm" onClick={onNavigateToClasses} className="mt-2 text-xs">
                  Open Classes &amp; Sections
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Section Leadership Banner */}
              {currentSection && (() => {
                const activePrimaryHomeroom = assignments.find(
                  (a) =>
                    a.sectionId === currentSection.id &&
                    a.assignmentType === 'class_teacher' &&
                    a.status === 'active'
                );
                const activeAsstHomeroom = assignments.find(
                  (a) =>
                    a.sectionId === currentSection.id &&
                    a.assignmentType === 'assistant_class_teacher' &&
                    a.status === 'active'
                );
                const primaryName =
                  activePrimaryHomeroom?.teacherName || currentSection.primaryClassTeacherName || 'Unassigned';
                const assistantName =
                  activeAsstHomeroom?.teacherName || currentSection.assistantClassTeacherName || 'None';

                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gradient-to-br from-slate-900 to-slate-800 p-5 rounded-2xl text-white shadow-sm">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">Class Section</span>
                      <h2 className="text-xl font-black mt-0.5">
                        {currentSection.className || 'Class'} - {currentSection.name}
                      </h2>
                      <p className="text-xs text-slate-300 mt-1">
                        Room: {currentSection.roomNumber || 'TBD'} • Building: {currentSection.building || 'Main Block'} • Capacity: {currentSection.capacity || 30}
                      </p>
                    </div>

                    <div className="bg-white/10 p-3.5 rounded-xl border border-white/10 flex flex-col justify-between">
                      <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Primary Homeroom Teacher</span>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="font-extrabold text-sm text-emerald-300 truncate">
                          {primaryName}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setFormErrors([]);
                            setFormWarnings([]);
                            setFormClassId(selectedClassId);
                            setFormSectionId(selectedSectionId);
                            setFormAssignmentType('class_teacher');
                            setIsAssignModalOpen(true);
                          }}
                          className="text-xs h-6 px-2 bg-white/15 text-white border-white/30 hover:bg-white/25 shrink-0"
                        >
                          {primaryName !== 'Unassigned' ? 'Assign / Update' : 'Assign'}
                        </Button>
                      </div>
                    </div>

                    <div className="bg-white/10 p-3.5 rounded-xl border border-white/10 flex flex-col justify-between">
                      <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Assistant Class Teacher</span>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="font-extrabold text-sm text-teal-300 truncate">
                          {assistantName}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setFormErrors([]);
                            setFormWarnings([]);
                            setFormClassId(selectedClassId);
                            setFormSectionId(selectedSectionId);
                            setFormAssignmentType('assistant_class_teacher');
                            setIsAssignModalOpen(true);
                          }}
                          className="text-xs h-6 px-2 bg-white/15 text-white border-white/30 hover:bg-white/25 shrink-0"
                        >
                          {assistantName !== 'None' ? 'Update' : 'Assign'}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })()}

          {/* Subject Coverage Matrix Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">Configured Subject Offerings & Faculty Coverage</h3>
                <p className="text-xs text-slate-500">
                  Real-time status of academic subjects configured for this class section.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setFormClassId(selectedClassId);
                  setFormSectionId(selectedSectionId);
                  setFormAssignmentType('subject_teacher');
                  setIsAssignModalOpen(true);
                }}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                className="text-xs"
              >
                Assign Subject Faculty
              </Button>
            </div>

            {classCoverageList.length === 0 ? (
              <div className="p-12 text-center">
                <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="font-bold text-slate-800 text-sm">No Subjects Configured for this Class</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  This grade level does not currently have class-subject parameters defined. Click below to map curriculum subjects.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleOpenBulkConfig(selectedClassId)}
                  className="mt-4"
                  leftIcon={<Layers className="w-4 h-4" />}
                >
                  Configure Class Subjects
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[11px] tracking-wider">
                      <th className="py-3 px-4">Subject</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Periods/Wk</th>
                      <th className="py-3 px-3">Grading Parameters</th>
                      <th className="py-3 px-4">Assigned Faculty</th>
                      <th className="py-3 px-3">Coverage Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {classCoverageList.map((item) => (
                      <tr key={item.configId} className="hover:bg-slate-50/50 transition">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 text-xs">{item.subjectName}</div>
                          <div className="text-[11px] text-slate-400">{item.subjectCode} • {item.departmentName || 'General'}</div>
                        </td>

                        <td className="py-3.5 px-3">
                          <Badge variant={item.isRequired ? 'blue' : 'slate'}>
                            {item.isRequired ? 'Core / Required' : 'Elective / Optional'}
                          </Badge>
                        </td>

                        <td className="py-3.5 px-3 font-extrabold text-slate-700">
                          {item.weeklyPeriods} periods
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="text-slate-800 font-semibold">Max {item.maxMarks} / Pass {item.passMarks}</div>
                          <div className="text-[11px] text-slate-400 capitalize">{item.gradingMethod} • {item.creditWeight} Credits</div>
                        </td>

                        <td className="py-3.5 px-4">
                          {item.isAssigned ? (
                            <div>
                              <div className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                                {item.teacherName}
                              </div>
                              <div className="text-[11px] text-slate-400">{item.teacherCode}</div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-600 font-bold text-xs">
                              <AlertCircle className="w-3.5 h-3.5" /> Unassigned
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3">
                          {item.hasConflict ? (
                            <Badge variant="rose" icon={<AlertTriangle className="w-3 h-3" />}>
                              Conflict
                            </Badge>
                          ) : item.isAssigned ? (
                            <Badge variant="emerald" icon={<Check className="w-3 h-3" />}>
                              Covered
                            </Badge>
                          ) : (
                            <Badge variant="amber">
                              Missing Teacher
                            </Badge>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.isAssigned && item.assignmentId ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const asg = academicAssignmentService.getAssignmentById(item.assignmentId!);
                                    if (asg) {
                                      setSelectedAssignment(asg);
                                      setChangeNewTeacherId('');
                                      setIsChangeModalOpen(true);
                                    }
                                  }}
                                  className="text-xs h-7 px-2.5"
                                >
                                  Reassign
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const asg = academicAssignmentService.getAssignmentById(item.assignmentId!);
                                    if (asg) {
                                      setSelectedAssignment(asg);
                                      setIsEndModalOpen(true);
                                    }
                                  }}
                                  className="text-xs h-7 px-2 text-rose-600 hover:bg-rose-50"
                                >
                                  End
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                  setFormClassId(selectedClassId);
                                  setFormSectionId(selectedSectionId);
                                  setFormSubjectId(item.subjectId);
                                  setFormAssignmentType('subject_teacher');
                                  setFormWeeklyPeriods(item.weeklyPeriods);
                                  setIsAssignModalOpen(true);
                                }}
                                className="text-xs h-7 px-2.5"
                              >
                                Assign
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
            </>
          )}
        </div>
      )}

      {/* ==========================================
          TAB 3: SUBJECT COVERAGE BREAKDOWN
         ========================================== */}
      {activeTab === 'subjects' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>
              Institution-wide subject coverage across all grade levels and sections for{' '}
              <span className="font-bold text-slate-900">{currentAcademicYear?.name}</span>.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectCoverages.map((sub) => {
              const isFullyCovered = sub.unassignedSectionsCount === 0 && sub.totalSectionsCount > 0;

              return (
                <div
                  key={sub.subjectId}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-extrabold text-sm text-slate-900">{sub.subjectName}</h3>
                        <p className="text-[11px] text-slate-500">{sub.subjectCode} • {sub.departmentName || 'General'}</p>
                      </div>
                      <Badge variant={isFullyCovered ? 'emerald' : sub.assignedSectionsCount > 0 ? 'amber' : 'slate'}>
                        {isFullyCovered ? '100% Covered' : `${sub.assignedSectionsCount}/${sub.totalSectionsCount} Sections`}
                      </Badge>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400">Offered In</span>
                        <p className="text-sm font-black text-slate-800 mt-0.5">{sub.totalClassesCount} Classes</p>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400">Target Sections</span>
                        <p className="text-sm font-black text-slate-800 mt-0.5">{sub.totalSectionsCount} Sections</p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Allocated Faculty</p>
                      {sub.assignedTeachers.length > 0 ? (
                        <div className="space-y-1">
                          {sub.assignedTeachers.map((t) => (
                            <div
                              key={t.teacherId}
                              className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 text-xs font-semibold text-slate-700"
                            >
                              <span className="flex items-center gap-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                                {t.teacherName}
                              </span>
                              <span className="text-[11px] text-slate-400">{t.sectionCount} section(s)</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No teachers assigned yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      {sub.unassignedSectionsCount > 0 ? (
                        <span className="text-amber-600">{sub.unassignedSectionsCount} unassigned sections</span>
                      ) : (
                        <span className="text-emerald-600">All sections staffed</span>
                      )}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFormSubjectId(sub.subjectId);
                        setIsAssignModalOpen(true);
                      }}
                      className="text-xs h-7 px-2.5"
                    >
                      Assign Section
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 4: CONFLICTS & VERIFICATION
         ========================================== */}
      {activeTab === 'conflicts' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
            <div className="text-xs text-slate-600">
              Automated scheduler conflict checks: detects multiple homeroom teachers, inactive faculty assignments, and excessive teaching loads.
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={reloadData}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="text-xs"
            >
              Re-Scan Schedule
            </Button>
          </div>

          {conflicts.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-base">Zero Assignment Conflicts</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                All teacher allocations, classroom sections, subject requirements, and faculty teaching load limits are completely verified.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 bg-rose-50/50 border-b border-rose-100 flex items-center justify-between">
                <span className="font-extrabold text-sm text-rose-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  {conflicts.length} Active System Conflict{conflicts.length === 1 ? '' : 's'} Requiring Resolution
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {conflicts.map((conf) => (
                  <div key={conf.id} className="p-4 flex items-start justify-between gap-4 hover:bg-slate-50/60 transition">
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-xl mt-0.5 ${
                          conf.severity === 'error'
                            ? 'bg-rose-100 text-rose-700'
                            : conf.severity === 'warning'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-xs text-slate-900">{conf.message}</span>
                          <Badge
                            variant={
                              conf.severity === 'error'
                                ? 'rose'
                                : conf.severity === 'warning'
                                ? 'amber'
                                : 'blue'
                            }
                          >
                            {conf.severity.toUpperCase()}
                          </Badge>
                        </div>
                        {conf.details && <p className="text-xs text-slate-500 mt-0.5">{conf.details}</p>}
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                          <span>Type: {conf.type.replace(/_/g, ' ')}</span>
                          {conf.sectionName && <span>• Target: {conf.sectionName}</span>}
                          {conf.teacherName && <span>• Faculty: {conf.teacherName}</span>}
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (conf.sectionId) {
                          setSelectedSectionId(conf.sectionId);
                          setActiveTab('coverage');
                        }
                      }}
                      className="text-xs shrink-0"
                    >
                      Resolve in Coverage
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          TAB 5: ASSIGNMENT HISTORY
         ========================================== */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Historical Assignment Timeline</h3>
              <p className="text-xs text-slate-500">
                Complete audit ledger of historical, ended, and currently active faculty assignments across academic sessions.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-400">{assignments.length} total records</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[11px] tracking-wider">
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-3">Session & Scope</th>
                  <th className="py-3 px-3">Class & Section</th>
                  <th className="py-3 px-3">Subject / Role</th>
                  <th className="py-3 px-3">Period</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4">Change Reason / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((asg) => (
                  <tr key={asg.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 font-extrabold text-slate-900">
                      <div>{asg.teacherName}</div>
                      <div className="text-[11px] text-slate-400">{asg.teacherCode}</div>
                    </td>

                    <td className="py-3.5 px-3 text-slate-600 font-semibold">
                      <div>{asg.academicYearName}</div>
                      <div className="text-[11px] text-slate-400">{asg.campusName}</div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-800">{asg.className}</div>
                      <div className="text-[11px] text-slate-500">{asg.sectionName}</div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="font-bold text-slate-900 capitalize">
                        {asg.subjectName || asg.assignmentType.replace(/_/g, ' ')}
                      </div>
                      <div className="text-[11px] text-slate-400 capitalize">
                        {asg.assignmentType.replace(/_/g, ' ')}
                        {asg.weeklyPeriods ? ` (${asg.weeklyPeriods} p/w)` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-slate-600 text-[11px]">
                      <div>Start: {asg.startDate}</div>
                      {asg.endDate && <div className="text-slate-400">End: {asg.endDate}</div>}
                    </td>

                    <td className="py-3.5 px-3">
                      <Badge
                        variant={
                          asg.status === 'active'
                            ? 'emerald'
                            : asg.status === 'ended'
                            ? 'slate'
                            : 'amber'
                        }
                      >
                        {asg.status.toUpperCase()}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 text-xs">
                      {asg.changeReason || asg.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 1: CREATE / ASSIGN TEACHER
         ========================================== */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign Faculty Member"
        size="lg"
      >
        <div className="space-y-4">
          {formErrors.length > 0 && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
              <span className="font-bold flex items-center gap-1">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Please correct the following errors:
              </span>
              <ul className="list-disc list-inside pl-1 space-y-0.5">
                {formErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {formWarnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
              <span className="font-bold flex items-center gap-1">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                Schedule Warning:
              </span>
              <ul className="list-disc list-inside pl-1 space-y-0.5">
                {formWarnings.map((warn, i) => (
                  <li key={i}>{warn}</li>
                ))}
              </ul>
              <div className="pt-2 flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleCreateAssignment(true)}
                  className="text-xs bg-amber-600 hover:bg-amber-700"
                >
                  Acknowledge & Confirm Assignment
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select Teacher <span className="text-rose-500">*</span>
              </label>
              <Select
                value={formTeacherId}
                onChange={(e) => setFormTeacherId(e.target.value)}
                className="w-full text-xs font-bold"
              >
                <option value="">-- Choose Faculty Member --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.employeeId}) • {t.departmentName || 'General'}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assignment Type <span className="text-rose-500">*</span>
              </label>
              <Select
                value={formAssignmentType}
                onChange={(e) => setFormAssignmentType(e.target.value as any)}
                className="w-full text-xs font-bold"
              >
                <option value="subject_teacher">Subject Teacher</option>
                <option value="class_teacher">Primary Class Teacher (Homeroom)</option>
                <option value="assistant_class_teacher">Assistant Class Teacher</option>
                <option value="substitute_teacher">Substitute Teacher</option>
                <option value="coordinator">Academic Coordinator</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Target Class <span className="text-rose-500">*</span>
              </label>
              <Select
                value={formClassId}
                onChange={(e) => {
                  const nextClassId = e.target.value;
                  setFormClassId(nextClassId);
                  const firstSec = sections.find((s) => s.classId === nextClassId);
                  setFormSectionId(firstSec ? firstSec.id : '');
                }}
                className="w-full text-xs"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Target Section <span className="text-rose-500">*</span>
              </label>
              <Select
                value={formSectionId}
                onChange={(e) => setFormSectionId(e.target.value)}
                className="w-full text-xs"
              >
                {sections.filter((s) => s.classId === formClassId).length === 0 ? (
                  <option value="">No sections available for this grade</option>
                ) : (
                  sections
                    .filter((s) => s.classId === formClassId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))
                )}
              </Select>
            </div>
          </div>

          {formAssignmentType === 'subject_teacher' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subject Offering <span className="text-rose-500">*</span>
                </label>
                <Select
                  value={formSubjectId}
                  onChange={(e) => setFormSubjectId(e.target.value)}
                  className="w-full text-xs font-semibold"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.code})
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Weekly Teaching Periods
                </label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={formWeeklyPeriods}
                  onChange={(e) => setFormWeeklyPeriods(Number(e.target.value))}
                  className="w-full text-xs"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Assignment Notes & Special Directives (Optional)
            </label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              placeholder="e.g. Lead instructor for honors section, responsible for lab prep..."
              className="w-full p-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAssignModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleCreateAssignment(false)}
            >
              Confirm Assignment
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 2: CHANGE / REASSIGN TEACHER
         ========================================== */}
      <Modal
        isOpen={isChangeModalOpen}
        onClose={() => setIsChangeModalOpen(false)}
        title="Reassign Faculty Member"
        size="md"
      >
        <div className="space-y-4">
          {changeError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{changeError}</span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-bold text-slate-700">Current Assignment:</span>
            <div className="mt-1 text-slate-900 font-extrabold">{selectedAssignment?.teacherName}</div>
            <div className="text-slate-500">
              {selectedAssignment?.className} {selectedAssignment?.sectionName} • {selectedAssignment?.subjectName || selectedAssignment?.assignmentType}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Replacement Teacher <span className="text-rose-500">*</span>
            </label>
            <Select
              value={changeNewTeacherId}
              onChange={(e) => setChangeNewTeacherId(e.target.value)}
              className="w-full text-xs font-bold"
            >
              <option value="">-- Choose New Teacher --</option>
              {teachers
                .filter((t) => t.id !== selectedAssignment?.teacherId)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.employeeId})
                  </option>
                ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Effective Date <span className="text-rose-500">*</span>
            </label>
            <Input
              type="date"
              value={changeEffectiveDate}
              onChange={(e) => setChangeEffectiveDate(e.target.value)}
              className="w-full text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reason for Change <span className="text-rose-500">*</span>
            </label>
            <Input
              type="text"
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder="e.g. Schedule adjustment, medical leave replacement"
              className="w-full text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsChangeModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleChangeTeacherSubmit}
            >
              Apply Reassignment
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 3: END ASSIGNMENT
         ========================================== */}
      <Modal
        isOpen={isEndModalOpen}
        onClose={() => setIsEndModalOpen(false)}
        title="End Faculty Assignment"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to end the assignment for{' '}
            <strong className="text-slate-900">{selectedAssignment?.teacherName}</strong> in{' '}
            <strong className="text-slate-900">
              {selectedAssignment?.className} {selectedAssignment?.sectionName}
            </strong>
            ? This will preserve the historical record and mark it as concluded.
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Conclude Reason</label>
            <Input
              type="text"
              value={endReason}
              onChange={(e) => setEndReason(e.target.value)}
              className="w-full text-xs"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsEndModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleEndAssignmentSubmit}>
              End Assignment
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==========================================
          MODAL 4: BULK CLASS SUBJECT CONFIGURATION
         ========================================== */}
      <Modal
        isOpen={isBulkConfigModalOpen}
        onClose={() => setIsBulkConfigModalOpen(false)}
        title="Configure Class-Subject Offerings"
        size="xl"
      >
        <div className="space-y-4">
          {bulkError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{bulkError}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-700">Target Grade Level:</span>
              <Select
                value={bulkClassId}
                onChange={(e) => handleOpenBulkConfig(e.target.value)}
                className="text-xs font-bold w-44"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </Select>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Academic Session: <strong className="text-slate-900">{currentAcademicYear?.name}</strong>
            </span>
          </div>

          <div className="max-h-[50vh] overflow-y-auto space-y-2 pr-1">
            {subjects.map((sub) => {
              const state = bulkSelectedSubjects[sub.id] || {
                selected: false,
                isRequired: true,
                weeklyPeriods: 4,
                maxMarks: 100,
                passMarks: 40,
                creditWeight: 3.0,
                gradingMethod: 'percentage',
              };

              return (
                <div
                  key={sub.id}
                  className={`p-3.5 rounded-xl border transition ${
                    state.selected ? 'bg-emerald-50/30 border-emerald-300' : 'bg-white border-slate-200 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={state.selected}
                        onChange={(e) =>
                          setBulkSelectedSubjects({
                            ...bulkSelectedSubjects,
                            [sub.id]: { ...state, selected: e.target.checked },
                          })
                        }
                        className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                      />
                      <div>
                        <span className="font-bold text-xs text-slate-900">{sub.name}</span>
                        <span className="text-[11px] text-slate-400 ml-2">
                          ({sub.code} • {sub.departmentName || 'General'})
                        </span>
                      </div>
                    </label>

                    {state.selected && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded">
                        Active Offering
                      </span>
                    )}
                  </div>

                  {state.selected && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-3 pt-3 border-t border-emerald-100">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Core / Elective</span>
                        <Select
                          value={state.isRequired ? 'core' : 'elective'}
                          onChange={(e) =>
                            setBulkSelectedSubjects({
                              ...bulkSelectedSubjects,
                              [sub.id]: { ...state, isRequired: e.target.value === 'core' },
                            })
                          }
                          className="w-full text-xs h-7 mt-0.5"
                        >
                          <option value="core">Core (Required)</option>
                          <option value="elective">Elective (Optional)</option>
                        </Select>
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Periods/Wk</span>
                        <Input
                          type="number"
                          min={1}
                          max={15}
                          value={state.weeklyPeriods}
                          onChange={(e) =>
                            setBulkSelectedSubjects({
                              ...bulkSelectedSubjects,
                              [sub.id]: { ...state, weeklyPeriods: Number(e.target.value) },
                            })
                          }
                          className="w-full text-xs h-7 mt-0.5"
                        />
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Max Marks</span>
                        <Input
                          type="number"
                          min={10}
                          max={500}
                          value={state.maxMarks}
                          onChange={(e) =>
                            setBulkSelectedSubjects({
                              ...bulkSelectedSubjects,
                              [sub.id]: { ...state, maxMarks: Number(e.target.value) },
                            })
                          }
                          className="w-full text-xs h-7 mt-0.5"
                        />
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Pass Marks</span>
                        <Input
                          type="number"
                          min={1}
                          max={500}
                          value={state.passMarks}
                          onChange={(e) =>
                            setBulkSelectedSubjects({
                              ...bulkSelectedSubjects,
                              [sub.id]: { ...state, passMarks: Number(e.target.value) },
                            })
                          }
                          className="w-full text-xs h-7 mt-0.5"
                        />
                      </div>

                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500">Credits</span>
                        <Input
                          type="number"
                          step="0.5"
                          min={0.5}
                          max={10}
                          value={state.creditWeight}
                          onChange={(e) =>
                            setBulkSelectedSubjects({
                              ...bulkSelectedSubjects,
                              [sub.id]: { ...state, creditWeight: Number(e.target.value) },
                            })
                          }
                          className="w-full text-xs h-7 mt-0.5"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              {(Object.values(bulkSelectedSubjects) as BulkSubjectConfigState[]).filter((s) => s.selected).length} subjects selected
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsBulkConfigModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveBulkConfig}>
                Save Class Configuration
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

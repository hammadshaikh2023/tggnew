import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Edit2,
  Archive,
  RotateCcw,
  Trash2,
  Download,
  Upload,
  Layers,
  GraduationCap,
  Sparkles,
  Building,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
  Clock,
  Award,
  Filter,
  Eye,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { UserSession } from '../../types/auth';
import {
  SubjectModel,
  ClassSubjectConfigModel,
  CreateSubjectPayload,
  UpdateSubjectPayload,
  CreateClassSubjectConfigPayload,
  UpdateClassSubjectConfigPayload,
  GradingMethod,
} from '../../types/academic';
import { subjectService } from '../../services/academic/subjectService';
import { teacherService } from '../../services/teachers/teacherService';
import { classSectionService } from '../../services/academic/classSectionService';
import { academicYearService } from '../../services/academic/academicYearService';
import { useToast } from '../ui/Toast';

interface SubjectsViewProps {
  session: UserSession;
  initialClassId?: string;
  initialDepartmentId?: string;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  session,
  initialClassId,
  initialDepartmentId,
}) => {
  const [activeTab, setActiveTab] = useState<'master' | 'configs'>(initialClassId ? 'configs' : 'master');
  const [subjects, setSubjects] = useState<SubjectModel[]>([]);
  const [configs, setConfigs] = useState<ClassSubjectConfigModel[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [academicYears, setAcademicYears] = useState<any[]>([]);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>(initialDepartmentId || 'all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>(initialClassId || 'all');
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>('ay_2026_2027');
  const [selectedCampusFilter, setSelectedCampusFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals
  const [isCreateSubjectModalOpen, setIsCreateSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectModel | null>(null);
  const [isCreateConfigModalOpen, setIsCreateConfigModalOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<ClassSubjectConfigModel | null>(null);
  const [inspectingSubject, setInspectingSubject] = useState<SubjectModel | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const { toast } = useToast();
  const [confirmDeleteConfig, setConfirmDeleteConfig] = useState<ClassSubjectConfigModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [importJsonText, setImportJsonText] = useState('');

  // Forms
  const [subjectForm, setSubjectForm] = useState<CreateSubjectPayload>({
    name: '',
    shortName: '',
    code: '',
    departmentId: '',
    subjectType: 'Core',
    description: '',
    gradingMethod: 'percentage',
    defaultMaxMarks: 100,
    defaultPassMarks: 40,
    defaultWeeklyPeriods: 4,
    defaultCreditWeight: 3.0,
    isLabRequired: false,
  });

  const [configForm, setConfigForm] = useState<CreateClassSubjectConfigPayload>({
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    classId: '',
    subjectId: '',
    isRequired: true,
    weeklyPeriods: 4,
    maxMarks: 100,
    passMarks: 40,
    gradingMethod: 'percentage',
    creditWeight: 3.0,
  });

  const loadData = () => {
    setSubjects(subjectService.getSubjects());
    setConfigs(subjectService.getClassSubjectConfigs());
    setDepartments(teacherService.getDepartments());
    setClasses(classSectionService.getClasses());
    setAcademicYears(academicYearService.getAcademicYears(session?.organizationId || 'org_the_great_garden'));
  };

  useEffect(() => {
    loadData();
    const unsubSub = subjectService.subscribe(() => loadData());
    const unsubClass = classSectionService.subscribe(() => loadData());
    const unsubTeacher = teacherService.subscribe(() => loadData());
    return () => {
      unsubSub();
      unsubClass();
      unsubTeacher();
    };
  }, []);

  // Set default class & subject in config form
  useEffect(() => {
    if (classes.length > 0 && !configForm.classId) {
      setConfigForm((prev) => ({ ...prev, classId: classes[0].id }));
    }
    if (subjects.length > 0 && !configForm.subjectId) {
      setConfigForm((prev) => ({ ...prev, subjectId: subjects[0].id }));
    }
  }, [classes, subjects]);

  // Subject Modal Handlers
  const handleOpenCreateSubject = () => {
    setError(null);
    setSubjectForm({
      name: '',
      shortName: '',
      code: '',
      departmentId: departments[0]?.id || '',
      subjectType: 'Core',
      description: '',
      gradingMethod: 'percentage',
      defaultMaxMarks: 100,
      defaultPassMarks: 40,
      defaultWeeklyPeriods: 4,
      defaultCreditWeight: 3.0,
      isLabRequired: false,
    });
    setIsCreateSubjectModalOpen(true);
  };

  const handleOpenEditSubject = (sub: SubjectModel) => {
    setError(null);
    setEditingSubject(sub);
    setSubjectForm({
      name: sub.name,
      shortName: sub.shortName,
      code: sub.code,
      departmentId: sub.departmentId || '',
      subjectType: sub.subjectType,
      description: sub.description || '',
      gradingMethod: sub.gradingMethod,
      defaultMaxMarks: sub.defaultMaxMarks,
      defaultPassMarks: sub.defaultPassMarks,
      defaultWeeklyPeriods: sub.defaultWeeklyPeriods,
      defaultCreditWeight: sub.defaultCreditWeight,
      isLabRequired: sub.isLabRequired,
    });
  };

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingSubject) {
        subjectService.updateSubject(
          editingSubject.id,
          {
            ...subjectForm,
            departmentId: subjectForm.departmentId || undefined,
          },
          session
        );
        setSuccessMessage(`Subject "${subjectForm.name}" updated successfully.`);
        setEditingSubject(null);
      } else {
        subjectService.createSubject(
          {
            ...subjectForm,
            departmentId: subjectForm.departmentId || undefined,
          },
          session
        );
        setSuccessMessage(`Subject "${subjectForm.name}" created successfully.`);
        setIsCreateSubjectModalOpen(false);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  // Class Config Modal Handlers
  const handleOpenCreateConfig = (preselectedClassId?: string) => {
    setError(null);
    const targetClassId = preselectedClassId || selectedClassFilter !== 'all' ? (preselectedClassId || selectedClassFilter) : (classes[0]?.id || '');
    const firstSub = subjects[0];

    setConfigForm({
      campusId: selectedCampusFilter !== 'all' ? selectedCampusFilter : 'campus_tgg_main',
      academicYearId: selectedYearFilter !== 'all' ? selectedYearFilter : 'ay_2026_2027',
      classId: targetClassId,
      subjectId: firstSub?.id || '',
      isRequired: true,
      weeklyPeriods: firstSub?.defaultWeeklyPeriods || 4,
      maxMarks: firstSub?.defaultMaxMarks || 100,
      passMarks: firstSub?.defaultPassMarks || 40,
      gradingMethod: firstSub?.gradingMethod || 'percentage',
      creditWeight: firstSub?.defaultCreditWeight || 3.0,
    });
    setIsCreateConfigModalOpen(true);
  };

  const handleSubjectSelectInConfig = (subId: string) => {
    const sub = subjects.find((s) => s.id === subId);
    if (sub) {
      setConfigForm((prev) => ({
        ...prev,
        subjectId: subId,
        weeklyPeriods: sub.defaultWeeklyPeriods,
        maxMarks: sub.defaultMaxMarks,
        passMarks: sub.defaultPassMarks,
        gradingMethod: sub.gradingMethod,
        creditWeight: sub.defaultCreditWeight,
      }));
    } else {
      setConfigForm((prev) => ({ ...prev, subjectId: subId }));
    }
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingConfig) {
        subjectService.updateClassSubjectConfig(
          editingConfig.id,
          {
            isRequired: configForm.isRequired,
            weeklyPeriods: Number(configForm.weeklyPeriods),
            maxMarks: Number(configForm.maxMarks),
            passMarks: Number(configForm.passMarks),
            gradingMethod: configForm.gradingMethod,
            creditWeight: Number(configForm.creditWeight),
          },
          session
        );
        setSuccessMessage(`Class-Subject configuration updated.`);
        setEditingConfig(null);
      } else {
        subjectService.createClassSubjectConfig(configForm, session);
        setSuccessMessage(`Subject configured for class successfully.`);
        setIsCreateConfigModalOpen(false);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  const handleDeleteConfig = (config: ClassSubjectConfigModel) => {
    setConfirmDeleteConfig(config);
  };

  const handleConfirmDeleteConfig = () => {
    if (!confirmDeleteConfig) return;
    try {
      subjectService.deleteClassSubjectConfig(confirmDeleteConfig.id, session);
      setSuccessMessage(`Removed ${confirmDeleteConfig.subjectName} from ${confirmDeleteConfig.className}.`);
      toast.success(
        'Subject Config Removed',
        `Removed ${confirmDeleteConfig.subjectName} from ${confirmDeleteConfig.className}.`
      );
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      toast.error('Remove Failed', err.message || 'Could not remove subject configuration.');
    } finally {
      setConfirmDeleteConfig(null);
    }
  };

  const handleExportJSON = () => {
    const json = subjectService.exportSubjectsJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tgg_subjects_export_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const parsed = JSON.parse(importJsonText);
      const items = Array.isArray(parsed) ? parsed : parsed.subjects;
      if (!Array.isArray(items)) {
        throw new Error('JSON must contain an array of subject objects.');
      }
      const res = subjectService.importSubjectsBatch(items, session);
      if (res.errors.length > 0) {
        setError(`Imported ${res.successCount} subjects with errors: ${res.errors.join('; ')}`);
      } else {
        setSuccessMessage(`Imported ${res.successCount} subjects successfully!`);
        setIsImportModalOpen(false);
        setImportJsonText('');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid JSON format.');
    }
  };

  // Filtered Master Subjects
  const filteredSubjects = useMemo(() => {
    return subjects.filter((s) => {
      const matchesDept = selectedDeptFilter === 'all' || s.departmentId === selectedDeptFilter;
      const matchesType = selectedTypeFilter === 'all' || s.subjectType === selectedTypeFilter;
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchesSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.shortName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.departmentName && s.departmentName.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesDept && matchesType && matchesStatus && matchesSearch;
    });
  }, [subjects, selectedDeptFilter, selectedTypeFilter, statusFilter, searchTerm]);

  // Filtered Class-Subject Configurations
  const filteredConfigs = useMemo(() => {
    return configs.filter((c) => {
      const matchesYear = selectedYearFilter === 'all' || c.academicYearId === selectedYearFilter;
      const matchesCampus = selectedCampusFilter === 'all' || c.campusId === selectedCampusFilter;
      const matchesClass = selectedClassFilter === 'all' || c.classId === selectedClassFilter;
      const matchesDept = selectedDeptFilter === 'all' || c.departmentId === selectedDeptFilter;
      const matchesSearch =
        c.subjectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.subjectCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.className.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesYear && matchesCampus && matchesClass && matchesDept && matchesSearch;
    });
  }, [configs, selectedYearFilter, selectedCampusFilter, selectedClassFilter, selectedDeptFilter, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            {successMessage}
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-800 text-xs font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Header & Main Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" />
            Subjects & Curriculum Configurations
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Master subject repository and contextual class-specific subject configurations with custom marks and periods.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExportJSON} className="font-semibold text-xs h-9">
            <Download className="w-4 h-4 mr-1.5 text-slate-500" />
            Export JSON
          </Button>
          <Button variant="outline" onClick={() => setIsImportModalOpen(true)} className="font-semibold text-xs h-9">
            <Upload className="w-4 h-4 mr-1.5 text-slate-500" />
            Bulk Import
          </Button>
          {activeTab === 'master' ? (
            <Button onClick={handleOpenCreateSubject} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Subject
            </Button>
          ) : (
            <Button onClick={() => handleOpenCreateConfig()} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9">
              <Plus className="w-4 h-4 mr-1.5" />
              Assign Subject to Class
            </Button>
          )}
        </div>
      </div>

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('master')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'master'
              ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Master Subject Catalog ({subjects.length})
        </button>
        <button
          onClick={() => setActiveTab('configs')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'configs'
              ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          Class-Subject Configurations Matrix ({configs.length})
        </button>
      </div>

      {/* Filter Bar */}
      <Card className="bg-white border-slate-200 shadow-xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search by subject name, code, department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 bg-slate-50 border-slate-200"
              />
            </div>

            <div className="md:col-span-3">
              <Select
                value={selectedDeptFilter}
                onChange={(e) => setSelectedDeptFilter(e.target.value)}
                className="bg-slate-50 border-slate-200"
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </Select>
            </div>

            {activeTab === 'master' ? (
              <div className="md:col-span-3">
                <Select
                  value={selectedTypeFilter}
                  onChange={(e) => setSelectedTypeFilter(e.target.value)}
                  className="bg-slate-50 border-slate-200"
                >
                  <option value="all">All Subject Types</option>
                  <option value="Core">Core</option>
                  <option value="Elective">Elective</option>
                  <option value="Language">Language</option>
                  <option value="Activity">Activity / Arts</option>
                  <option value="Sports">Sports / PE</option>
                  <option value="Religious Studies">Religious Studies</option>
                </Select>
              </div>
            ) : (
              <>
                <div className="md:col-span-3">
                  <Select
                    value={selectedClassFilter}
                    onChange={(e) => setSelectedClassFilter(e.target.value)}
                    className="bg-slate-50 border-slate-200"
                  >
                    <option value="all">All Classes</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} ({cls.code})
                      </option>
                    ))}
                  </Select>
                </div>
              </>
            )}

            <div className="md:col-span-2">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ============================================================ */}
      {/* TAB 1: MASTER SUBJECT CATALOG */}
      {/* ============================================================ */}
      {activeTab === 'master' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSubjects.map((sub) => (
            <Card
              key={sub.id}
              className={`border transition-all duration-200 shadow-2xs hover:shadow-md ${
                sub.status === 'archived' ? 'opacity-70 bg-slate-50 border-slate-300' : 'bg-white border-slate-200'
              }`}
            >
              <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-sm shadow-2xs border border-emerald-200">
                    {sub.code}
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-slate-900">
                      {sub.name}
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded text-[11px]">
                        {sub.departmentName || 'General Faculty'}
                      </span>
                    </CardDescription>
                  </div>
                </div>
                <Badge variant={sub.subjectType === 'Core' ? 'success' : 'neutral'}>
                  {sub.subjectType}
                </Badge>
              </CardHeader>

              <CardContent className="pt-4 pb-4 space-y-3.5">
                <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px] leading-relaxed">
                  {sub.description || 'Academic course of study.'}
                </p>

                {/* Course Metadata Specs */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-slate-400 font-medium text-[11px]">Max Marks</div>
                    <div className="text-base font-black text-slate-800 mt-0.5">
                      {sub.defaultMaxMarks}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-slate-400 font-medium text-[11px]">Pass Marks</div>
                    <div className="text-base font-black text-slate-800 mt-0.5">
                      {sub.defaultPassMarks}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-slate-400 font-medium text-[11px]">Weekly Periods</div>
                    <div className="text-base font-black text-slate-800 mt-0.5">
                      {sub.defaultWeeklyPeriods}/wk
                    </div>
                  </div>
                </div>

                {/* Badges footer */}
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                    Weight: {sub.defaultCreditWeight} cr
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium uppercase">
                    {sub.gradingMethod.replace('_', ' ')}
                  </span>
                  {sub.isLabRequired && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold flex items-center gap-1">
                      <FlaskConical className="w-3 h-3" />
                      Lab Req.
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setInspectingSubject(sub)}
                    className="h-8 px-2.5 text-xs text-emerald-700 hover:bg-emerald-50 font-semibold"
                  >
                    <Eye className="w-3.5 h-3.5 mr-1" />
                    Details
                  </Button>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenEditSubject(sub)}
                      className="h-8 px-2.5 text-xs font-semibold"
                    >
                      <Edit2 className="w-3.5 h-3.5 mr-1" />
                      Edit
                    </Button>
                    {sub.status === 'active' ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          subjectService.archiveSubject(sub.id, session);
                          setSuccessMessage(`Subject ${sub.name} archived.`);
                          setTimeout(() => setSuccessMessage(null), 4000);
                        }}
                        className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50"
                        title="Archive Subject"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          subjectService.restoreSubject(sub.id, session);
                          setSuccessMessage(`Subject ${sub.name} restored.`);
                          setTimeout(() => setSuccessMessage(null), 4000);
                        }}
                        className="h-8 px-2 text-xs text-emerald-600 hover:bg-emerald-50"
                        title="Restore Subject"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: CLASS-SUBJECT CONFIGURATIONS MATRIX */}
      {/* ============================================================ */}
      {activeTab === 'configs' && (
        <div className="space-y-4">
          <div className="overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-2xs">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Class</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Max Marks</th>
                  <th className="py-3.5 px-4">Pass Marks</th>
                  <th className="py-3.5 px-4">Weekly Periods</th>
                  <th className="py-3.5 px-4">Weight</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredConfigs.map((cfg) => (
                  <tr key={cfg.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {cfg.className}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-emerald-800">{cfg.subjectName}</div>
                      <div className="text-[11px] text-slate-400 font-mono font-semibold">{cfg.subjectCode}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {cfg.departmentName || 'General'}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={cfg.isRequired ? 'success' : 'neutral'}>
                        {cfg.isRequired ? 'Core / Required' : 'Elective'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                      {cfg.maxMarks}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-600 font-mono">
                      {cfg.passMarks}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">
                      {cfg.weeklyPeriods} / week
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {cfg.creditWeight} cr
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingConfig(cfg);
                            setConfigForm({
                              campusId: cfg.campusId,
                              academicYearId: cfg.academicYearId,
                              classId: cfg.classId,
                              subjectId: cfg.subjectId,
                              isRequired: cfg.isRequired,
                              weeklyPeriods: cfg.weeklyPeriods,
                              maxMarks: cfg.maxMarks,
                              passMarks: cfg.passMarks,
                              gradingMethod: cfg.gradingMethod,
                              creditWeight: cfg.creditWeight,
                            });
                          }}
                          className="h-7 px-2 text-xs font-semibold"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteConfig(cfg)}
                          className="h-7 px-2 text-xs text-rose-600 hover:bg-rose-50"
                          title="Remove Configuration"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredConfigs.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
              <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Subject Configurations Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Click "Assign Subject to Class" to map subjects to classes and define contextual max marks.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: CREATE / EDIT SUBJECT */}
      {/* ============================================================ */}
      {(isCreateSubjectModalOpen || editingSubject) && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsCreateSubjectModalOpen(false);
            setEditingSubject(null);
          }}
          title={editingSubject ? `Edit Subject: ${editingSubject.name}` : 'Add Master Subject'}
        >
          <form onSubmit={handleSaveSubject} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Subject Name *
              </label>
              <Input
                required
                placeholder="e.g. English Literature, Advanced Biology, Pure Mathematics"
                value={subjectForm.name}
                onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Subject Code * (Unique)
                </label>
                <Input
                  required
                  placeholder="e.g. ENG, MATH, BIO, CS-101"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Short Name
                </label>
                <Input
                  placeholder="e.g. Adv Bio"
                  value={subjectForm.shortName}
                  onChange={(e) => setSubjectForm({ ...subjectForm, shortName: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Academic Department
                </label>
                <Select
                  value={subjectForm.departmentId}
                  onChange={(e) => setSubjectForm({ ...subjectForm, departmentId: e.target.value })}
                >
                  <option value="">-- General / No Department --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Subject Classification
                </label>
                <Select
                  value={subjectForm.subjectType}
                  onChange={(e) => setSubjectForm({ ...subjectForm, subjectType: e.target.value as any })}
                >
                  <option value="Core">Core</option>
                  <option value="Elective">Elective</option>
                  <option value="Optional">Optional</option>
                  <option value="Language">Language</option>
                  <option value="Practical">Practical</option>
                  <option value="Lab">Lab</option>
                  <option value="Activity">Activity / Arts</option>
                  <option value="Sports">Sports</option>
                  <option value="Religious Studies">Religious Studies</option>
                  <option value="Computer">Computer</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Max Marks *
                </label>
                <Input
                  type="number"
                  required
                  value={subjectForm.defaultMaxMarks}
                  onChange={(e) => setSubjectForm({ ...subjectForm, defaultMaxMarks: parseInt(e.target.value) || 100 })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Pass Marks *
                </label>
                <Input
                  type="number"
                  required
                  value={subjectForm.defaultPassMarks}
                  onChange={(e) => setSubjectForm({ ...subjectForm, defaultPassMarks: parseInt(e.target.value) || 40 })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Periods/Wk
                </label>
                <Input
                  type="number"
                  required
                  value={subjectForm.defaultWeeklyPeriods}
                  onChange={(e) => setSubjectForm({ ...subjectForm, defaultWeeklyPeriods: parseInt(e.target.value) || 4 })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Credits
                </label>
                <Input
                  type="number"
                  step="0.5"
                  required
                  value={subjectForm.defaultCreditWeight}
                  onChange={(e) => setSubjectForm({ ...subjectForm, defaultCreditWeight: parseFloat(e.target.value) || 3.0 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Grading Method
                </label>
                <Select
                  value={subjectForm.gradingMethod}
                  onChange={(e) => setSubjectForm({ ...subjectForm, gradingMethod: e.target.value as GradingMethod })}
                >
                  <option value="percentage">Percentage (0–100%)</option>
                  <option value="gpa">GPA Scale (4.0 / 5.0)</option>
                  <option value="letter_grade">Letter Grade (A+, A, B...)</option>
                  <option value="pass_fail">Pass / Fail</option>
                </Select>
              </div>
              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="labReq"
                  checked={subjectForm.isLabRequired}
                  onChange={(e) => setSubjectForm({ ...subjectForm, isLabRequired: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <label htmlFor="labReq" className="text-xs font-bold text-slate-700">
                  Laboratory / Practical Facility Required
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Description & Course Scope
              </label>
              <textarea
                rows={3}
                placeholder="Course outline, learning outcomes, textbook references..."
                value={subjectForm.description}
                onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateSubjectModalOpen(false);
                  setEditingSubject(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {editingSubject ? 'Save Changes' : 'Create Subject'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL: ASSIGN / CONFIGURE SUBJECT FOR CLASS */}
      {/* ============================================================ */}
      {(isCreateConfigModalOpen || editingConfig) && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsCreateConfigModalOpen(false);
            setEditingConfig(null);
          }}
          title={editingConfig ? `Edit Class Subject Config: ${editingConfig.subjectName}` : 'Assign Subject to Class'}
        >
          <form onSubmit={handleSaveConfig} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!editingConfig && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Class *
                  </label>
                  <Select
                    required
                    value={configForm.classId}
                    onChange={(e) => setConfigForm({ ...configForm, classId: e.target.value })}
                  >
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} ({cls.code})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Subject *
                  </label>
                  <Select
                    required
                    value={configForm.subjectId}
                    onChange={(e) => handleSubjectSelectInConfig(e.target.value)}
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} ({sub.code})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Contextual Max Marks *
                </label>
                <Input
                  type="number"
                  required
                  value={configForm.maxMarks}
                  onChange={(e) => setConfigForm({ ...configForm, maxMarks: parseInt(e.target.value) || 100 })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Passing Marks *
                </label>
                <Input
                  type="number"
                  required
                  value={configForm.passMarks}
                  onChange={(e) => setConfigForm({ ...configForm, passMarks: parseInt(e.target.value) || 40 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Weekly Periods Allocated
                </label>
                <Input
                  type="number"
                  required
                  value={configForm.weeklyPeriods}
                  onChange={(e) => setConfigForm({ ...configForm, weeklyPeriods: parseInt(e.target.value) || 4 })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Credit Weight
                </label>
                <Input
                  type="number"
                  step="0.5"
                  required
                  value={configForm.creditWeight}
                  onChange={(e) => setConfigForm({ ...configForm, creditWeight: parseFloat(e.target.value) || 3.0 })}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="reqCheck"
                checked={configForm.isRequired}
                onChange={(e) => setConfigForm({ ...configForm, isRequired: e.target.checked })}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <label htmlFor="reqCheck" className="text-xs font-bold text-slate-700">
                Compulsory / Core Subject for this Grade
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateConfigModalOpen(false);
                  setEditingConfig(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {editingConfig ? 'Save Changes' : 'Confirm Assignment'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* DRAWER / MODAL: SUBJECT INSPECTION */}
      {/* ============================================================ */}
      {inspectingSubject && (
        <Modal
          isOpen={true}
          onClose={() => setInspectingSubject(null)}
          title={`Subject Profile: ${inspectingSubject.name} (${inspectingSubject.code})`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Department:</span>
                <span className="font-bold text-slate-900">{inspectingSubject.departmentName || 'General'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Subject Classification:</span>
                <Badge variant="neutral">{inspectingSubject.subjectType}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Grading Standard:</span>
                <span className="font-bold text-slate-900 uppercase font-mono">{inspectingSubject.gradingMethod}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Default Max / Pass Marks:</span>
                <span className="font-bold text-slate-900">{inspectingSubject.defaultMaxMarks} (Pass: {inspectingSubject.defaultPassMarks})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Lab Practical Facility:</span>
                <span className="font-bold text-slate-900">{inspectingSubject.isLabRequired ? 'Mandatory' : 'Not Required'}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Classes Where Configured ({configs.filter((c) => c.subjectId === inspectingSubject.id).length})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {configs
                  .filter((c) => c.subjectId === inspectingSubject.id)
                  .map((c) => (
                    <div key={c.id} className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-between">
                      <span className="font-bold text-slate-900">{c.className}</span>
                      <span className="text-slate-500">{c.weeklyPeriods} periods/wk • Max {c.maxMarks} pts</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-200">
              <Button variant="outline" onClick={() => setInspectingSubject(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL: BULK IMPORT */}
      {/* ============================================================ */}
      {isImportModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsImportModalOpen(false)}
          title="Bulk Import Subjects (JSON)"
        >
          <form onSubmit={handleImportJSON} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <p className="text-xs text-slate-600">
              Paste a JSON array of subject specifications. Each object must include <code>name</code> and <code>code</code>.
            </p>

            <textarea
              rows={8}
              required
              placeholder={`[\n  {\n    "name": "Robotics & AI",\n    "code": "ROB-101",\n    "subjectType": "Elective",\n    "defaultMaxMarks": 100,\n    "defaultPassMarks": 40,\n    "defaultWeeklyPeriods": 4\n  }\n]`}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              className="w-full font-mono text-xs p-3 bg-slate-900 text-emerald-400 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => setIsImportModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                Run Bulk Import
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {confirmDeleteConfig && (
        <Modal
          isOpen={Boolean(confirmDeleteConfig)}
          onClose={() => setConfirmDeleteConfig(null)}
          title="Remove Class-Subject Mapping"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Remove <strong className="text-slate-900">&quot;{confirmDeleteConfig.subjectName}&quot;</strong> from{' '}
              <strong className="text-slate-900">&quot;{confirmDeleteConfig.className}&quot;</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDeleteConfig(null)}>
                Cancel
              </Button>
              <Button type="button" variant="danger" size="sm" onClick={handleConfirmDeleteConfig}>
                Confirm Remove
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

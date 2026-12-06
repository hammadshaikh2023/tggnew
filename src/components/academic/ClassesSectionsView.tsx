import React, { useState, useEffect, useMemo } from 'react';
import {
  School,
  Plus,
  Search,
  Edit2,
  Archive,
  RotateCcw,
  Users,
  Building,
  GraduationCap,
  Download,
  Upload,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Layers,
  DoorClosed,
  ChevronRight,
  Filter,
  UserCheck,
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
  AcademicLevelModel,
  ClassModel,
  SectionModel,
  CreateClassPayload,
  UpdateClassPayload,
  CreateSectionPayload,
  UpdateSectionPayload,
} from '../../types/academic';
import { classSectionService } from '../../services/academic/classSectionService';
import { teacherService } from '../../services/teachers/teacherService';
import { academicYearService } from '../../services/academic/academicYearService';
import { useToast } from '../ui/Toast';

interface ClassesSectionsViewProps {
  session: UserSession;
  initialLevelId?: string;
  onNavigateToSubjects?: (classId: string) => void;
}

export const ClassesSectionsView: React.FC<ClassesSectionsViewProps> = ({
  session,
  initialLevelId,
  onNavigateToSubjects,
}) => {
  const [activeTab, setActiveTab] = useState<'classes' | 'sections'>('classes');
  const [levels, setLevels] = useState<AcademicLevelModel[]>([]);
  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [sections, setSections] = useState<SectionModel[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [academicYears, setAcademicYears] = useState<any[]>([]);

  // Filter States
  const [selectedCampus, setSelectedCampus] = useState<string>('all');
  const [selectedYearId, setSelectedYearId] = useState<string>('ay_2026_2027');
  const [selectedLevelId, setSelectedLevelId] = useState<string>(initialLevelId || 'all');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modals
  const [isCreateClassModalOpen, setIsCreateClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassModel | null>(null);
  const [isCreateSectionModalOpen, setIsCreateSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<SectionModel | null>(null);
  const [inspectingClass, setInspectingClass] = useState<ClassModel | null>(null);
  const [inspectingSection, setInspectingSection] = useState<SectionModel | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const { toast } = useToast();
  const [confirmArchiveTarget, setConfirmArchiveTarget] = useState<
    | { kind: 'class'; item: ClassModel }
    | { kind: 'section'; item: SectionModel }
    | null
  >(null);

  // Notifications & Errors
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Forms
  const [classForm, setClassForm] = useState<CreateClassPayload>({
    name: '',
    shortName: '',
    code: '',
    academicLevelId: '',
    sequence: 1,
    description: '',
    campusScope: 'all',
  });

  const [sectionForm, setSectionForm] = useState<CreateSectionPayload>({
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    classId: '',
    name: '',
    code: '',
    roomNumber: '',
    roomName: '',
    building: '',
    floor: '',
    capacity: 35,
    primaryClassTeacherId: '',
    assistantClassTeacherId: '',
  });

  const [importJsonText, setImportJsonText] = useState('');

  const loadData = () => {
    setLevels(classSectionService.getAcademicLevels());
    setClasses(classSectionService.getClasses());
    setSections(classSectionService.getSections());
    setTeachers(teacherService.getAllTeachers());
    setAcademicYears(academicYearService.getAcademicYears(session?.organizationId || 'org_the_great_garden'));
  };

  useEffect(() => {
    loadData();
    const unsubClass = classSectionService.subscribe(() => loadData());
    const unsubTeacher = teacherService.subscribe(() => loadData());
    return () => {
      unsubClass();
      unsubTeacher();
    };
  }, []);

  // Set default level when levels load
  useEffect(() => {
    if (levels.length > 0 && !classForm.academicLevelId) {
      setClassForm((prev) => ({ ...prev, academicLevelId: levels[0].id }));
    }
  }, [levels]);

  // Set default class when classes load
  useEffect(() => {
    if (classes.length > 0 && !sectionForm.classId) {
      setSectionForm((prev) => ({ ...prev, classId: classes[0].id }));
    }
  }, [classes]);

  // Handle Create/Edit Class
  const handleOpenCreateClass = () => {
    setError(null);
    setClassForm({
      name: '',
      shortName: '',
      code: '',
      academicLevelId: levels[0]?.id || '',
      sequence: classes.length + 1,
      description: '',
      campusScope: 'all',
    });
    setIsCreateClassModalOpen(true);
  };

  const handleOpenEditClass = (cls: ClassModel) => {
    setError(null);
    setEditingClass(cls);
    setClassForm({
      name: cls.name,
      shortName: cls.shortName,
      code: cls.code,
      academicLevelId: cls.academicLevelId,
      sequence: cls.sequence,
      description: cls.description || '',
      campusScope: cls.campusScope,
      campusId: cls.campusId,
    });
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingClass) {
        classSectionService.updateClass(
          editingClass.id,
          {
            ...classForm,
            sequence: Number(classForm.sequence),
          },
          session
        );
        setSuccessMessage(`Class "${classForm.name}" updated successfully.`);
        setEditingClass(null);
      } else {
        classSectionService.createClass(
          {
            ...classForm,
            sequence: Number(classForm.sequence),
          },
          session
        );
        setSuccessMessage(`Class "${classForm.name}" created successfully.`);
        setIsCreateClassModalOpen(false);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  // Handle Create/Edit Section
  const handleOpenCreateSection = (preselectedClassId?: string) => {
    setError(null);
    setSectionForm({
      campusId: selectedCampus !== 'all' ? selectedCampus : 'campus_tgg_main',
      academicYearId: selectedYearId !== 'all' ? selectedYearId : 'ay_2026_2027',
      classId: preselectedClassId || classes[0]?.id || '',
      name: '',
      code: '',
      roomNumber: '',
      roomName: '',
      building: '',
      floor: '',
      capacity: 35,
      primaryClassTeacherId: '',
      assistantClassTeacherId: '',
    });
    setIsCreateSectionModalOpen(true);
  };

  const handleOpenEditSection = (sec: SectionModel) => {
    setError(null);
    setEditingSection(sec);
    setSectionForm({
      campusId: sec.campusId,
      academicYearId: sec.academicYearId,
      classId: sec.classId,
      name: sec.name,
      code: sec.code,
      roomNumber: sec.roomNumber || '',
      roomName: sec.roomName || '',
      building: sec.building || '',
      floor: sec.floor || '',
      capacity: sec.capacity,
      primaryClassTeacherId: sec.primaryClassTeacherId || '',
      assistantClassTeacherId: sec.assistantClassTeacherId || '',
    });
  };

  const handleSaveSection = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingSection) {
        classSectionService.updateSection(
          editingSection.id,
          {
            name: sectionForm.name,
            code: sectionForm.code,
            roomNumber: sectionForm.roomNumber,
            roomName: sectionForm.roomName,
            building: sectionForm.building,
            floor: sectionForm.floor,
            capacity: Number(sectionForm.capacity),
            primaryClassTeacherId: sectionForm.primaryClassTeacherId || undefined,
            assistantClassTeacherId: sectionForm.assistantClassTeacherId || undefined,
          },
          session
        );
        setSuccessMessage(`Section "${sectionForm.code}" updated successfully.`);
        setEditingSection(null);
      } else {
        classSectionService.createSection(
          {
            ...sectionForm,
            capacity: Number(sectionForm.capacity),
            primaryClassTeacherId: sectionForm.primaryClassTeacherId || undefined,
            assistantClassTeacherId: sectionForm.assistantClassTeacherId || undefined,
          },
          session
        );
        setSuccessMessage(`Section created successfully.`);
        setIsCreateSectionModalOpen(false);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  const handleArchiveClass = (cls: ClassModel) => {
    setConfirmArchiveTarget({ kind: 'class', item: cls });
  };

  const handleRestoreClass = (cls: ClassModel) => {
    try {
      classSectionService.restoreClass(cls.id, session);
      setSuccessMessage(`Class "${cls.name}" restored.`);
      toast.success('Class Restored', `"${cls.name}" is active again.`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      toast.error('Restore Failed', err.message || 'Could not restore class.');
    }
  };

  const handleArchiveSection = (sec: SectionModel) => {
    setConfirmArchiveTarget({ kind: 'section', item: sec });
  };

  const handleConfirmArchiveTarget = () => {
    if (!confirmArchiveTarget) return;
    try {
      if (confirmArchiveTarget.kind === 'class') {
        classSectionService.archiveClass(confirmArchiveTarget.item.id, session);
        setSuccessMessage(`Class "${confirmArchiveTarget.item.name}" archived.`);
        toast.success('Class Archived', `"${confirmArchiveTarget.item.name}" moved to archive.`);
      } else {
        classSectionService.archiveSection(confirmArchiveTarget.item.id, session);
        setSuccessMessage(`Section "${confirmArchiveTarget.item.fullCode}" archived.`);
        toast.success('Section Archived', `"${confirmArchiveTarget.item.fullCode}" moved to archive.`);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      toast.error('Archive Failed', err.message || 'Could not archive item.');
    } finally {
      setConfirmArchiveTarget(null);
    }
  };

  const handleExportJSON = () => {
    const json = classSectionService.exportClassesAndSectionsJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tgg_classes_sections_export_${new Date().toISOString().substring(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const parsed = JSON.parse(importJsonText);
      const items = Array.isArray(parsed) ? parsed : parsed.classes;
      if (!Array.isArray(items)) {
        throw new Error('JSON must contain an array of class objects or a "classes" property.');
      }
      const res = classSectionService.importClassesBatch(items, session);
      if (res.errors.length > 0) {
        setError(`Imported ${res.successCount} items with issues: ${res.errors.join('; ')}`);
      } else {
        setSuccessMessage(`Imported ${res.successCount} classes successfully!`);
        setIsImportModalOpen(false);
        setImportJsonText('');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid JSON format.');
    }
  };

  // Filtered Classes
  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      const matchesLevel = selectedLevelId === 'all' || c.academicLevelId === selectedLevelId;
      const matchesCampus = selectedCampus === 'all' || c.campusScope === 'all' || c.campusId === selectedCampus;
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesSearch =
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.academicLevelName && c.academicLevelName.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesLevel && matchesCampus && matchesStatus && matchesSearch;
    });
  }, [classes, selectedLevelId, selectedCampus, statusFilter, searchTerm]);

  // Filtered Sections
  const filteredSections = useMemo(() => {
    return sections.filter((s) => {
      const matchesYear = selectedYearId === 'all' || s.academicYearId === selectedYearId;
      const matchesCampus = selectedCampus === 'all' || s.campusId === selectedCampus;
      const matchesClass = selectedClassFilter === 'all' || s.classId === selectedClassFilter;
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchesSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.fullCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.className.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.roomNumber && s.roomNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (s.primaryClassTeacherName && s.primaryClassTeacherName.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesYear && matchesCampus && matchesClass && matchesStatus && matchesSearch;
    });
  }, [sections, selectedYearId, selectedCampus, selectedClassFilter, statusFilter, searchTerm]);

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
            <School className="w-6 h-6 text-emerald-600" />
            Classes & Sections Management
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage grade levels, class rosters, room allocations, homeroom faculty, and student capacity limits.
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
          {activeTab === 'classes' ? (
            <Button onClick={handleOpenCreateClass} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Class
            </Button>
          ) : (
            <Button onClick={() => handleOpenCreateSection()} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-9">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Section
            </Button>
          )}
        </div>
      </div>

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('classes')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'classes'
              ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <School className="w-4 h-4" />
          Classes Hierarchy ({classes.length})
        </button>
        <button
          onClick={() => setActiveTab('sections')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'sections'
              ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <DoorClosed className="w-4 h-4" />
          Sections & Room Rosters ({sections.length})
        </button>
      </div>

      {/* Global Filter Bar */}
      <Card className="bg-white border-slate-200 shadow-xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search by name, code, room, teacher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 bg-slate-50 border-slate-200"
              />
            </div>

            <div className="md:col-span-2">
              <Select
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="bg-slate-50 border-slate-200"
              >
                <option value="all">All Campuses</option>
                <option value="campus_tgg_main">Main Campus</option>
                <option value="campus_tgg_junior">Junior Campus</option>
              </Select>
            </div>

            {activeTab === 'classes' ? (
              <div className="md:col-span-3">
                <Select
                  value={selectedLevelId}
                  onChange={(e) => setSelectedLevelId(e.target.value)}
                  className="bg-slate-50 border-slate-200"
                >
                  <option value="all">All Academic Levels</option>
                  {levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.name} ({lvl.code})
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <>
                <div className="md:col-span-2">
                  <Select
                    value={selectedYearId}
                    onChange={(e) => setSelectedYearId(e.target.value)}
                    className="bg-slate-50 border-slate-200"
                  >
                    <option value="all">All Academic Years</option>
                    {academicYears.map((ay) => (
                      <option key={ay.id} value={ay.id}>
                        {ay.name} {ay.isCurrent ? '★ (Current)' : ''}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="md:col-span-2">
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

            <div className={activeTab === 'classes' ? 'md:col-span-3' : 'md:col-span-2'}>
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
      {/* TAB 1: CLASSES HIERARCHY */}
      {/* ============================================================ */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredClasses.map((cls) => {
              const classSectionsList = sections.filter((s) => s.classId === cls.id && s.status !== 'archived');
              const totalCapacity = classSectionsList.reduce((acc, s) => acc + (s.capacity || 0), 0);
              const totalEnrolled = classSectionsList.reduce((acc, s) => acc + (s.enrolledCount || 0), 0);
              const utilizationPercent = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;

              return (
                <Card
                  key={cls.id}
                  className={`border transition-all duration-200 shadow-2xs hover:shadow-md ${
                    cls.status === 'archived' ? 'opacity-70 bg-slate-50 border-slate-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-sm shadow-2xs border border-emerald-200">
                        {cls.code}
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                          {cls.name}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded text-[11px]">
                            {cls.academicLevelName || 'Tier'}
                          </span>
                          <span>•</span>
                          <span>Seq #{cls.sequence}</span>
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant={cls.status === 'active' ? 'success' : 'neutral'}>
                      {cls.status.toUpperCase()}
                    </Badge>
                  </CardHeader>

                  <CardContent className="pt-4 pb-4 space-y-4">
                    <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px] leading-relaxed">
                      {cls.description || 'General curriculum cohort.'}
                    </p>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-slate-400 font-medium text-[11px]">Sections</div>
                        <div className="text-base font-black text-slate-800 mt-0.5">
                          {classSectionsList.length}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-slate-400 font-medium text-[11px]">Enrolled</div>
                        <div className="text-base font-black text-slate-800 mt-0.5">
                          {totalEnrolled}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-slate-400 font-medium text-[11px]">Capacity</div>
                        <div className="text-base font-black text-slate-800 mt-0.5">
                          {totalCapacity || 35}
                        </div>
                      </div>
                    </div>

                    {/* Capacity Utilization Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                        <span>Cohort Utilization</span>
                        <span className="font-bold text-slate-700">{utilizationPercent}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            utilizationPercent > 95
                              ? 'bg-rose-500'
                              : utilizationPercent > 80
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(utilizationPercent, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setInspectingClass(cls)}
                          className="h-8 px-2.5 text-xs text-emerald-700 hover:bg-emerald-50 font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          Details
                        </Button>
                        {onNavigateToSubjects && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onNavigateToSubjects(cls.id)}
                            className="h-8 px-2 text-xs text-slate-600 hover:bg-slate-100"
                            title="Configure Class Subjects"
                          >
                            <BookOpen className="w-3.5 h-3.5 mr-1" />
                            Subjects
                          </Button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenEditClass(cls)}
                          className="h-8 px-2.5 text-xs font-semibold"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1" />
                          Edit
                        </Button>
                        {cls.status === 'active' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleArchiveClass(cls)}
                            className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50"
                            title="Archive Class"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRestoreClass(cls)}
                            className="h-8 px-2 text-xs text-emerald-600 hover:bg-emerald-50"
                            title="Restore Class"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredClasses.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
              <School className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Classes Matching Filters</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try adjusting your search criteria or click "Add Class" to create grade levels.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: SECTIONS & ROOM ROSTERS */}
      {/* ============================================================ */}
      {activeTab === 'sections' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSections.map((sec) => {
              const capacityWarning = sec.enrolledCount >= sec.capacity;
              const isNearCapacity = sec.enrolledCount >= sec.capacity * 0.85;

              return (
                <Card
                  key={sec.id}
                  className={`border transition-all duration-200 shadow-2xs hover:shadow-md ${
                    sec.status === 'archived' ? 'opacity-70 bg-slate-50 border-slate-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold font-mono">
                          {sec.fullCode}
                        </span>
                        <Badge variant={sec.status === 'active' ? 'success' : 'neutral'}>
                          {sec.status.toUpperCase()}
                        </Badge>
                      </div>
                      <CardTitle className="text-base font-bold text-slate-900 mt-1.5">
                        {sec.name}
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-500 mt-0.5">
                        {sec.className} • {sec.campusName || 'Main Campus'}
                      </CardDescription>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-4 pb-4 space-y-3">
                    {/* Faculty Assignments */}
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-medium flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Homeroom Teacher:
                        </span>
                        <span className="font-bold text-slate-800 text-right">
                          {sec.primaryClassTeacherName || 'Not Assigned'}
                        </span>
                      </div>
                      {sec.assistantClassTeacherName && (
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/50">
                          <span className="text-slate-400 font-medium">Assistant Teacher:</span>
                          <span className="font-semibold text-slate-700 text-right">
                            {sec.assistantClassTeacherName}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Room & Facility Specs */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-slate-400 font-medium flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-slate-400" />
                          Room Number
                        </div>
                        <div className="font-bold text-slate-800 mt-0.5">
                          {sec.roomNumber || 'Room TBD'}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-slate-400 font-medium flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          Capacity Limit
                        </div>
                        <div className="font-bold text-slate-800 mt-0.5 flex items-center justify-between">
                          <span>{sec.enrolledCount} / {sec.capacity}</span>
                          {capacityWarning && (
                            <span className="text-[10px] text-rose-600 font-bold uppercase">Full</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setInspectingSection(sec)}
                        className="h-8 px-2.5 text-xs text-emerald-700 hover:bg-emerald-50 font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Room Details
                      </Button>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenEditSection(sec)}
                          className="h-8 px-2.5 text-xs font-semibold"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1" />
                          Edit
                        </Button>
                        {sec.status === 'active' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleArchiveSection(sec)}
                            className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50"
                            title="Archive Section"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              classSectionService.restoreSection(sec.id, session);
                              setSuccessMessage(`Section ${sec.fullCode} restored.`);
                              setTimeout(() => setSuccessMessage(null), 4000);
                            }}
                            className="h-8 px-2 text-xs text-emerald-600 hover:bg-emerald-50"
                            title="Restore Section"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredSections.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
              <DoorClosed className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Sections Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try selecting a different academic year or class filter, or click "Add Section" to create one.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: CREATE / EDIT CLASS */}
      {/* ============================================================ */}
      {(isCreateClassModalOpen || editingClass) && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsCreateClassModalOpen(false);
            setEditingClass(null);
          }}
          title={editingClass ? `Edit Class: ${editingClass.name}` : 'Add Class / Grade Level'}
        >
          <form onSubmit={handleSaveClass} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Class Name * (e.g. Grade 10, Pre-Nursery)
              </label>
              <Input
                required
                placeholder="e.g. Grade 10"
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Code * (Unique)
                </label>
                <Input
                  required
                  placeholder="e.g. G10, PNUR, KG"
                  value={classForm.code}
                  onChange={(e) => setClassForm({ ...classForm, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Short Name
                </label>
                <Input
                  placeholder="e.g. Gr 10"
                  value={classForm.shortName}
                  onChange={(e) => setClassForm({ ...classForm, shortName: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Academic Level / Tier *
                </label>
                <Select
                  required
                  value={classForm.academicLevelId}
                  onChange={(e) => setClassForm({ ...classForm, academicLevelId: e.target.value })}
                >
                  {levels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.name} ({lvl.code})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Sort Order / Sequence *
                </label>
                <Input
                  type="number"
                  min="1"
                  required
                  value={classForm.sequence}
                  onChange={(e) => setClassForm({ ...classForm, sequence: parseInt(e.target.value) || 1 })}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Campus Scope
              </label>
              <Select
                value={classForm.campusScope}
                onChange={(e) => setClassForm({ ...classForm, campusScope: e.target.value as any })}
              >
                <option value="all">All Campuses</option>
                <option value="specific">Specific Campus</option>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Description / Educational Pathway
              </label>
              <textarea
                rows={3}
                placeholder="Overview of curriculum, examination board affiliation (e.g. Cambridge IGCSE, O-Level, Matric)..."
                value={classForm.description}
                onChange={(e) => setClassForm({ ...classForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateClassModalOpen(false);
                  setEditingClass(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {editingClass ? 'Save Changes' : 'Create Class'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* MODAL: CREATE / EDIT SECTION */}
      {/* ============================================================ */}
      {(isCreateSectionModalOpen || editingSection) && (
        <Modal
          isOpen={true}
          onClose={() => {
            setIsCreateSectionModalOpen(false);
            setEditingSection(null);
          }}
          title={editingSection ? `Edit Section: ${editingSection.fullCode}` : 'Add Class Section'}
        >
          <form onSubmit={handleSaveSection} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!editingSection && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Academic Year *
                  </label>
                  <Select
                    required
                    value={sectionForm.academicYearId}
                    onChange={(e) => setSectionForm({ ...sectionForm, academicYearId: e.target.value })}
                  >
                    {academicYears.map((ay) => (
                      <option key={ay.id} value={ay.id}>
                        {ay.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Campus *
                  </label>
                  <Select
                    required
                    value={sectionForm.campusId}
                    onChange={(e) => setSectionForm({ ...sectionForm, campusId: e.target.value })}
                  >
                    <option value="campus_tgg_main">Main Campus</option>
                    <option value="campus_tgg_junior">Junior Campus</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Class *
                  </label>
                  <Select
                    required
                    value={sectionForm.classId}
                    onChange={(e) => setSectionForm({ ...sectionForm, classId: e.target.value })}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Section Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Section 10-A (Honors & STEM)"
                  value={sectionForm.name}
                  onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Section Code * (e.g. A, 10-A, B)
                </label>
                <Input
                  required
                  placeholder="e.g. 10-A"
                  value={sectionForm.code}
                  onChange={(e) => setSectionForm({ ...sectionForm, code: e.target.value.toUpperCase() })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Room Number
                </label>
                <Input
                  placeholder="e.g. B-204"
                  value={sectionForm.roomNumber}
                  onChange={(e) => setSectionForm({ ...sectionForm, roomNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Building / Wing
                </label>
                <Input
                  placeholder="e.g. Science Block"
                  value={sectionForm.building}
                  onChange={(e) => setSectionForm({ ...sectionForm, building: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Capacity Limit *
                </label>
                <Input
                  type="number"
                  min="5"
                  max="100"
                  required
                  value={sectionForm.capacity}
                  onChange={(e) => setSectionForm({ ...sectionForm, capacity: parseInt(e.target.value) || 35 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Primary Homeroom Teacher
                </label>
                <Select
                  value={sectionForm.primaryClassTeacherId}
                  onChange={(e) => setSectionForm({ ...sectionForm, primaryClassTeacherId: e.target.value })}
                >
                  <option value="">-- Unassigned --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.departmentName || 'Faculty'})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Assistant Homeroom Teacher
                </label>
                <Select
                  value={sectionForm.assistantClassTeacherId}
                  onChange={(e) => setSectionForm({ ...sectionForm, assistantClassTeacherId: e.target.value })}
                >
                  <option value="">-- Unassigned --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.departmentName || 'Faculty'})
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateSectionModalOpen(false);
                  setEditingSection(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                {editingSection ? 'Save Changes' : 'Create Section'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* DRAWER / MODAL: CLASS INSPECTION */}
      {/* ============================================================ */}
      {inspectingClass && (
        <Modal
          isOpen={true}
          onClose={() => setInspectingClass(null)}
          title={`Class Overview: ${inspectingClass.name} (${inspectingClass.code})`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Academic Tier:</span>
                <span className="font-bold text-slate-900">{inspectingClass.academicLevelName}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Sequence / Order:</span>
                <span className="font-bold text-slate-900">Rank #{inspectingClass.sequence}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Campus Policy:</span>
                <span className="font-bold text-slate-900">
                  {inspectingClass.campusScope === 'all' ? 'All Campuses (Universal)' : inspectingClass.campusName || 'Specific'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Status:</span>
                <Badge variant={inspectingClass.status === 'active' ? 'success' : 'neutral'}>
                  {inspectingClass.status.toUpperCase()}
                </Badge>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Associated Sections ({sections.filter((s) => s.classId === inspectingClass.id).length})
                </h4>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setInspectingClass(null);
                    handleOpenCreateSection(inspectingClass.id);
                  }}
                  className="h-7 px-2 text-xs"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add Section
                </Button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {sections
                  .filter((s) => s.classId === inspectingClass.id)
                  .map((s) => (
                    <div key={s.id} className="p-3 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{s.name} ({s.fullCode})</div>
                        <div className="text-slate-500 mt-0.5">
                          Room: {s.roomNumber || 'TBD'} • Homeroom: {s.primaryClassTeacherName || 'Unassigned'}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                          {s.enrolledCount} / {s.capacity}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-200">
              <Button variant="outline" onClick={() => setInspectingClass(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ============================================================ */}
      {/* DRAWER / MODAL: SECTION INSPECTION */}
      {/* ============================================================ */}
      {inspectingSection && (
        <Modal
          isOpen={true}
          onClose={() => setInspectingSection(null)}
          title={`Section Details: ${inspectingSection.fullCode}`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Class & Cohort:</span>
                <span className="font-bold text-slate-900">{inspectingSection.className}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Campus:</span>
                <span className="font-bold text-slate-900">{inspectingSection.campusName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Academic Year:</span>
                <span className="font-bold text-slate-900">{inspectingSection.academicYearName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Room Allocation:</span>
                <span className="font-bold text-slate-900">
                  {inspectingSection.roomNumber || 'None'} ({inspectingSection.building || 'General Wing'})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Student Capacity:</span>
                <span className="font-bold text-slate-900">
                  {inspectingSection.enrolledCount} Enrolled / {inspectingSection.capacity} Max Seats
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Lead Homeroom Faculty:</span>
                <span className="font-bold text-emerald-700">
                  {inspectingSection.primaryClassTeacherName || 'Unassigned'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-200">
              <Button variant="outline" onClick={() => setInspectingSection(null)}>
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
          title="Bulk Import Classes & Grades (JSON Foundation)"
        >
          <form onSubmit={handleImportJSON} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <p className="text-xs text-slate-600">
              Paste a JSON array of class specifications. Each object must include <code>name</code>, <code>code</code>, and <code>academicLevelId</code>.
            </p>

            <textarea
              rows={8}
              required
              placeholder={`[\n  {\n    "name": "Grade 10",\n    "code": "G10",\n    "academicLevelId": "lev_sec",\n    "sequence": 13\n  }\n]`}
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

      {confirmArchiveTarget && (
        <Modal
          isOpen={Boolean(confirmArchiveTarget)}
          onClose={() => setConfirmArchiveTarget(null)}
          title={confirmArchiveTarget.kind === 'class' ? 'Archive Class' : 'Archive Section'}
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Archive{' '}
              <strong className="text-slate-900">
                &quot;{confirmArchiveTarget.kind === 'class' ? confirmArchiveTarget.item.name : confirmArchiveTarget.item.fullCode}&quot;
              </strong>
              ?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirmArchiveTarget(null)}>
                Cancel
              </Button>
              <Button type="button" variant="danger" size="sm" onClick={handleConfirmArchiveTarget}>
                Confirm Archive
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
